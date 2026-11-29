from __future__ import annotations

import subprocess
from pathlib import Path

from playwright.sync_api import Page

REPO_ROOT = Path(__file__).resolve().parent.parent


def test_more_info_context_reaches_formatters_and_replaced_info(page: Page) -> None:
    script = subprocess.check_output(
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
                  import { applyThemeContext, inspectUixContext } from './src/context/uix-context';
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
                  class Probe extends LitElement {
                    constructor() {
                      super();
                      new ContextConsumer(this, {
                        context: createContext('hassFormatters'), subscribe: true,
                        callback: value => { this.formatters = value; },
                      });
                    }
                  }
                  customElements.define('ha-more-info-info', Info);
                  customElements.define('name-probe', Probe);
                  customElements.define('test-dialog', Dialog);
                  window.applyThemeContext = applyThemeContext;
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
    page.set_content("<!doctype html><html><body></body></html>")
    page.add_script_tag(content=script)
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
