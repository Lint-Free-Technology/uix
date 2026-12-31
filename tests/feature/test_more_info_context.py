from __future__ import annotations

import subprocess
from functools import lru_cache
from pathlib import Path

from playwright.sync_api import Page

REPO_ROOT = Path(__file__).resolve().parent.parent.parent


@lru_cache(maxsize=1)
def _context_script() -> str:
    return subprocess.check_output(
        [
            "node",
            "-e",
            r"""
            const esbuild = require('esbuild');
            (async () => {
            const result = await esbuild.build({
              stdin: {
                contents: `
                  import { LitElement, html } from 'lit';
                  import { ContextConsumer, ContextProvider, createContext } from '@lit/context';
                  import { applyDirectContext, applyThemeContext, disconnectThemeContext, reconnectThemeContext, inspectUixContext } from './src/context/uix-context';
                  class TimestampDisplay extends HTMLElement {
                    get _format() { return this.format || 'relative'; }
                    _startInterval() { this.renderedFormat = this._format; }
                    requestUpdate() { this.renderedFormat = this._format; }
                  }
                  customElements.define('hui-timestamp-display', TimestampDisplay);
                  class Dialog extends LitElement {
                    get entry() { return this._entry; }
                    set entry(value) { this._entry = value; this.requestUpdate(); }
                  }
                  class Info extends LitElement {
                    get hass() { return this._hass; }
                    set hass(value) { this._hass = value; this.requestUpdate(); }
                    get entry() { return this._entry; }
                    set entry(value) { this._entry = value; this.requestUpdate(); }
                    render() { return html\`<name-probe></name-probe>\`; }
                  }
                  class ContextOnly extends LitElement {
                    constructor() { super(); new ContextConsumer(this, {context: createContext('hassFormatters'), subscribe: true, callback: value => { this.formatters = value; }}); }
                    render() { return html\`<slot></slot>\`; }
                  }
                  customElements.define('context-only', ContextOnly);
                  class Probe extends LitElement {
                    constructor() {
                      super();
                      new ContextConsumer(this, {
                        context: createContext('hassFormatters'), subscribe: true,
                        callback: value => { this.formatters = value; },
                      });
                    }
                  }
                  class TestUix extends LitElement {
                    connectedCallback() { super.connectedCallback(); reconnectThemeContext(this); }
                    disconnectedCallback() { super.disconnectedCallback(); disconnectThemeContext(this); }
                  }
                  customElements.define('ha-more-info-info', Info);
                  customElements.define('name-probe', Probe);
                  customElements.define('test-dialog', Dialog);
                  customElements.define('test-uix', TestUix);
                  window.applyThemeContext = applyThemeContext;
                  window.applyDirectContext = applyDirectContext;
                  window.inspectUixContext = inspectUixContext;
                  window.ContextProvider = ContextProvider;
                  window.formattersContext = createContext('hassFormatters');
                `,
                resolveDir: process.cwd(), loader: 'ts',
              },
              bundle: true, write: false, platform: 'browser', format: 'iife',
              plugins: [{
                name: 'theme-stub', setup(build) {
                  build.onResolve({ filter: /helpers\/themes$/ }, () => ({ path: 'themes', namespace: 'stub' }));
                  build.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({
                    contents: 'export async function get_theme_context() { return window.contextBindings; }',
                  }));
                },
              }],
            });
            process.stdout.write(result.outputFiles[0].text);
            })().catch(error => { console.error(error); process.exitCode = 1; });
            """,
        ],
        cwd=REPO_ROOT,
        text=True,
    )

def _load_context(page: Page) -> None:
    page.set_content("<!doctype html><html><body></body></html>")
    page.add_script_tag(content=_context_script())


def test_hass_facade_survives_legacy_row_handoff(page: Page) -> None:
    _load_context(page)
    result = page.evaluate(
        """async () => {
          let reads = 0;
          const inherited = {callService: (domain, service) => `${domain}.${service}`};
          const base = Object.assign(Object.create(inherited), {
            localize: key => `localized:${key}`,
            formatEntityName: (_state, parts) => parts ? parts.map(part => part.type).join(' ') : 'default',
          });
          Object.defineProperty(base, 'states', {configurable: true, enumerable: true, get() { reads++; return {original: true}; }});
          Object.defineProperty(base, 'lazy', {configurable: true, enumerable: true, get() { reads++; return 'lazy value'; }});
          const outer = document.createElement('ha-more-info-info');
          const inner = document.createElement('ha-more-info-info');
          outer.hass = base;
          document.body.append(outer, inner);
          const rules = (...entries) => ({entity_name: {rules: entries.map(([request, use]) => ({when: {request}, use: [use]}))}});
          window.applyDirectContext(outer, rules(['default', 'device'], [['entity'], 'floor']), 'card');
          inner.hass = Object.defineProperties({}, Object.getOwnPropertyDescriptors(outer.hass));
          window.applyDirectContext(inner, rules([['device', 'entity'], 'entity'], ['default', 'entity']), 'card');
          const scoped = inner.hass;
          const handed = Object.defineProperties({}, {
            ...Object.getOwnPropertyDescriptors(scoped),
            states: {value: {fixed: true}, enumerable: true, writable: true, configurable: true},
          });
          const beforeRead = reads;
          return {
            beforeRead, localize: handed.localize('key'), service: handed.callService('light', 'turn_on'),
            states: handed.states, lazy: handed.lazy, afterRead: reads,
            defaultName: handed.formatEntityName({}),
            innerName: handed.formatEntityName({}, [{type: 'device'}, {type: 'entity'}]),
            originalName: base.formatEntityName({}),
            lazyGetterPreserved: Object.getOwnPropertyDescriptor(handed, 'lazy').get === Object.getOwnPropertyDescriptor(base, 'lazy').get,
          };
        }"""
    )
    assert result == {
        "beforeRead": 0,
        "localize": "localized:key",
        "service": "light.turn_on",
        "states": {"fixed": True},
        "lazy": "lazy value",
        "afterRead": 1,
        "defaultName": "entity",
        "innerName": "entity",
        "originalName": "default",
        "lazyGetterPreserved": True,
    }


def test_relative_time_context_matches_inherited_and_explicit_styles(page: Page) -> None:
    _load_context(page)
    result = page.evaluate(
        """async () => {
          await customElements.whenDefined('hui-timestamp-display');
          await Promise.resolve();
          const host = document.createElement('ha-more-info-info');
          host.hass = {};
          document.body.append(host);
          await host.updateComplete;
          const node = document.createElement('uix-node');
          host.shadowRoot.append(node);
          const inner = document.createElement('div');
          host.shadowRoot.append(inner);
          const display = document.createElement('hui-timestamp-display');
          inner.append(display);
          const rules = (...entries) => ({relative_time: {rules: entries.map(([request, use]) => ({when: {request}, use}))}});
          window.contextBindings = [{anchor: '&ha-more-info-info', ...rules(['default', 'short'])}];
          await window.applyThemeContext(host, node);
          const results = [display._format, display.renderedFormat];
          display.format = {type: 'relative', style: 'long'};
          results.push(display._format);
          window.applyDirectContext(inner, rules(['long', 'short']), 'card');
          results.push(display._format, display.renderedFormat);
          display.format = 'relative';
          results.push(display._format);
          display.format = {type: 'datetime', style: 'long'};
          results.push(display._format);
          display.format = 'relative';
          display.dateOnly = true;
          results.push(display._format);
          display.dateOnly = false;
          window.applyDirectContext(inner, undefined, 'card');
          window.contextBindings = [];
          await window.applyThemeContext(host, node);
          results.push(display._format, display.renderedFormat);
          return results;
        }"""
    )
    assert result == [
        {"type": "relative", "style": "short"},
        {"type": "relative", "style": "short"},
        {"type": "relative", "style": "long"},
        {"type": "relative", "style": "short"},
        {"type": "relative", "style": "short"},
        {"type": "relative", "style": "short"},
        {"type": "datetime", "style": "long"},
        "relative",
        "relative",
        "relative",
    ]


def test_context_inspection_follows_slotted_relative_time(page: Page) -> None:
    _load_context(page)
    result = page.evaluate(
        """async () => {
          await customElements.whenDefined('hui-timestamp-display');
          await Promise.resolve();
          const host = document.createElement('div');
          const shadow = host.attachShadow({mode: 'open'});
          const scope = document.createElement('div');
          scope.append(document.createElement('slot'));
          shadow.append(scope);
          const display = document.createElement('hui-timestamp-display');
          host.append(display);
          document.body.append(host);
          window.applyDirectContext(scope, {
            relative_time: {rules: [{when: {request: 'default'}, use: 'short'}]}
          }, 'card');
          return {
            format: display._format,
            scopes: window.inspectUixContext(display).scopes.map(entry => ({
              isScope: entry.host === scope,
              rules: entry.effective.relative_time,
            })),
          };
        }"""
    )
    assert result == {
        "format": {"type": "relative", "style": "short"},
        "scopes": [{"isScope": True, "rules": [{"request": "default", "use": "short"}]}],
    }


def test_more_info_context_reaches_formatters_and_replaced_info(page: Page) -> None:
    _load_context(page)
    page.evaluate(
        """async () => {
          window.contextBindings = [{ anchor: "&{.parentNode.host._entry.platform='group'} ha-more-info-info $", entity_name: { rules: [
            { when: [{ request: 'default' }, { request: ['device', 'entity'] }], use: ['entity'] }
          ] } }];
          window.baseHass = { formatEntityName: (_state, parts) =>
            parts ? parts.map(part => part.type).join(' ') : 'default' };
          window.dialog = document.createElement('test-dialog');
          document.body.append(window.dialog);
          await window.dialog.updateComplete;
          new window.ContextProvider(window.dialog, {context: window.formattersContext, initialValue: window.baseHass});
          window.host = document.createElement('div');
          window.dialog.shadowRoot.append(window.host);
          window.uix = document.createElement('uix-node');
          window.host.append(window.uix);
          window.applyThemeContext(window.host, window.uix);
          window.addInfo = (entry) => {
            const info = document.createElement('ha-more-info-info');
            info.hass = window.baseHass;
            window.host.append(info);
            window.info = info;
          };
          window.addInfo();
        }"""
    )
    page.wait_for_function("window.info.shadowRoot?.querySelector('name-probe')")
    assert page.evaluate("window.inspectUixContext(window.info).scopes.length") == 0
    page.evaluate("window.dialog.entry = {platform: 'group'}")
    page.wait_for_function("window.info.shadowRoot?.querySelector('name-probe')?.formatters?.formatEntityName({}, [{type: 'device'}, {type: 'entity'}]) === 'entity'")
    assert page.evaluate(
        """() => {
          const probe = window.info.shadowRoot.querySelector('name-probe');
          const request = [{ type: 'device' }, { type: 'entity' }];
          return [window.info.hass.formatEntityName({}, request),
            probe.formatters.formatEntityName({}, request),
            window.inspectUixContext(probe).scopes.length];
        }"""
    ) == ["entity", "entity", 1]

    page.evaluate("window.dialog.entry = {platform: 'other'}")
    page.wait_for_function(
        "window.info.shadowRoot.querySelector('name-probe').formatters.formatEntityName({}, [{type: 'device'}, {type: 'entity'}]) === 'device entity'"
    )
    page.evaluate("window.dialog.entry = {platform: 'group'}")
    page.wait_for_function(
        "window.info.shadowRoot.querySelector('name-probe').formatters.formatEntityName({}, [{type: 'device'}, {type: 'entity'}]) === 'entity'"
    )

    page.evaluate("window.info.remove(); window.addInfo()")
    page.wait_for_function("window.info.shadowRoot?.querySelector('name-probe')?.formatters?.formatEntityName({}, [{type: 'device'}, {type: 'entity'}]) === 'entity'")
    assert page.evaluate(
        "window.info.shadowRoot.querySelector('name-probe').formatters.formatEntityName({}, [{type: 'device'}, {type: 'entity'}])"
    ) == "entity"

    page.evaluate("window.contextBindings = []; window.applyThemeContext(window.host, window.uix)")
    page.wait_for_function(
        "window.info.shadowRoot.querySelector('name-probe').formatters.formatEntityName({}, [{type: 'device'}, {type: 'entity'}]) === 'device entity'"
    )
    assert page.evaluate(
        """async () => {
          const host = document.createElement('ha-more-info-info');
          host.hass = window.baseHass;
          document.body.append(host);
          await host.updateComplete;
          const node = document.createElement('uix-node');
          host.shadowRoot.append(node);
          window.contextBindings = [
            {anchor: '&ha-more-info-info', entity_name: {rules: [{when: {request: 'default'}, use: ['entity']}]}},
            {anchor: '&ha-more-info-info', entity_name: {rules: [{when: {request: 'default'}, use: ['device']}]}},
          ];
          await window.applyThemeContext(host, node);
          return host.hass.formatEntityName({});
        }"""
    ) == "entity"


def test_context_path_observes_light_dom_hosts_shadow_root(page: Page) -> None:
    _load_context(page)
    page.evaluate(
        """async () => {
          window.contextBindings = [{anchor: '&test-dialog $ ha-more-info-info $',
            entity_name: {rules: [{when: {request: 'default'}, use: ['entity']}]}}];
          window.baseHass = {formatEntityName: (_state, parts) =>
            parts ? parts.map(part => part.type).join(' ') : 'default'};
          window.host = document.createElement('test-dialog');
          document.body.append(window.host);
          await window.host.updateComplete;
          new window.ContextProvider(window.host, {context: window.formattersContext, initialValue: window.baseHass});
          window.uix = document.createElement('test-uix');
          window.host.append(window.uix);
          await window.applyThemeContext(window.host, window.uix);
          window.addInfo = () => {
            const info = document.createElement('ha-more-info-info');
            info.hass = window.baseHass;
            window.host.shadowRoot.append(info);
            window.info = info;
          };
          window.addInfo();
        }"""
    )
    page.wait_for_function("window.info.hass.formatEntityName({}) === 'entity'")
    page.evaluate("window.info.remove(); window.addInfo()")
    page.wait_for_function("window.info.hass.formatEntityName({}) === 'entity'")


def test_context_path_releases_ancestor_controllers_and_reconnects(page: Page) -> None:
    _load_context(page)
    page.evaluate(
        """async () => {
          window.contextBindings = [{anchor: '&div ha-more-info-info $',
            entity_name: {rules: [{when: {request: 'default'}, use: ['entity']}]}}];
          window.baseHass = {formatEntityName: (_state, parts) =>
            parts ? parts.map(part => part.type).join(' ') : 'default'};
          window.dialog = document.createElement('test-dialog');
          document.body.append(window.dialog);
          await window.dialog.updateComplete;
          window.controllers = new Set();
          const add = window.dialog.addController.bind(window.dialog);
          const remove = window.dialog.removeController.bind(window.dialog);
          window.dialog.addController = controller => { window.controllers.add(controller); add(controller); };
          window.dialog.removeController = controller => { window.controllers.delete(controller); remove(controller); };
          window.host = document.createElement('div');
          window.dialog.shadowRoot.append(window.host);
          window.uix = document.createElement('test-uix');
          window.host.append(window.uix);
          window.info = document.createElement('ha-more-info-info');
          window.info.hass = window.baseHass;
          window.host.append(window.info);
          await window.applyThemeContext(window.host, window.uix);
        }"""
    )
    assert page.evaluate("window.controllers.size") == 1
    assert page.evaluate("window.info.hass.formatEntityName({})") == "entity"
    page.evaluate("window.uix.remove()")
    assert page.evaluate("window.controllers.size") == 0
    assert page.evaluate("window.info.hass.formatEntityName({})") == "default"
    page.evaluate("window.host.append(window.uix)")
    page.wait_for_function("window.controllers.size === 1 && window.info.hass.formatEntityName({}) === 'entity'")


def test_context_only_hosts_inherit_update_and_reconnect(page: Page) -> None:
    _load_context(page)
    result = page.evaluate(
        """async () => {
          const rules = (request, use) => ({entity_name: {rules: [{when: {request}, use: [use]}]}});
          const root = document.createElement('test-dialog');
          document.body.append(root);
          await root.updateComplete;
          const base = suffix => ({formatEntityName: (_state, parts) =>
            (parts ? parts.map(part => part.type).join(' ') : 'default') + suffix});
          const provider = new window.ContextProvider(root, {context: window.formattersContext, initialValue: base('1')});
          const outer = document.createElement('context-only');
          const inner = document.createElement('context-only');
          const probe = document.createElement('name-probe');
          root.shadowRoot.append(outer);
          outer.append(inner);
          inner.append(probe);
          await Promise.all([outer.updateComplete, inner.updateComplete, probe.updateComplete]);
          window.applyDirectContext(outer, rules('default', 'device'), 'card');
          window.applyDirectContext(inner, rules(['device', 'entity'], 'entity'), 'card');
          const request = [{type: 'device'}, {type: 'entity'}];
          const read = () => [probe.formatters.formatEntityName({}), probe.formatters.formatEntityName({}, request)];
          await new Promise(resolve => setTimeout(resolve, 0));
          const values = [read(), [outer.formatters.formatEntityName({}), inner.formatters.formatEntityName({}, request)]];
          provider.setValue(base('2'));
          await new Promise(resolve => setTimeout(resolve, 0));
          values.push(read());
          window.applyDirectContext(inner, undefined, 'card');
          values.push(read());
          outer.remove();
          provider.setValue(base('3'));
          root.shadowRoot.append(outer);
          await Promise.all([outer.updateComplete, inner.updateComplete, probe.updateComplete]);
          await new Promise(resolve => setTimeout(resolve, 0));
          values.push(read());
          return values;
        }"""
    )
    assert result == [
        ["device1", "entity1"],
        ["device1", "entity1"],
        ["device2", "entity2"],
        ["device2", "device entity2"],
        ["device3", "device entity3"],
    ]


def test_theme_context_on_context_only_host(page: Page) -> None:
    _load_context(page)
    result = page.evaluate(
        """async () => {
          const root = document.createElement('test-dialog');
          document.body.append(root);
          await root.updateComplete;
          new window.ContextProvider(root, {context: window.formattersContext,
            initialValue: {formatEntityName: (_state, parts) => parts ? parts.map(part => part.type).join(' ') : 'default'}});
          const host = document.createElement('context-only');
          const probe = document.createElement('name-probe');
          root.shadowRoot.append(host);
          host.append(probe);
          await Promise.all([host.updateComplete, probe.updateComplete]);
          const node = document.createElement('uix-node');
          host.append(node);
          window.contextBindings = [{anchor: '&context-only', entity_name: {rules: [{when: {request: 'default'}, use: ['entity']}]}}];
          await window.applyThemeContext(host, node);
          await new Promise(resolve => setTimeout(resolve, 0));
          const values = [probe.formatters.formatEntityName({})];
          window.contextBindings = [];
          await window.applyThemeContext(host, node);
          values.push(probe.formatters.formatEntityName({}));
          return values;
        }"""
    )
    assert result == ["entity", "default"]
