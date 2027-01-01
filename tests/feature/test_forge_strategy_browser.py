"""Forge strategies against Home Assistant's real registries and template service."""

import subprocess
from pathlib import Path

import pytest


ROOT = Path(__file__).resolve().parents[2]


@pytest.fixture
def strategy_page(ha_page, ha_url):
    script = subprocess.check_output([
        str(ROOT / 'node_modules/.bin/esbuild'), 'tests/fixtures/forge-strategy-browser.ts',
        '--bundle', '--platform=browser', '--format=iife', '--global-name=UixStrategyTest',
    ], cwd=ROOT, text=True)
    ha_page.goto(f'{ha_url}/home')
    ha_page.wait_for_function("() => window.uixCoordinator?.ready && !!document.querySelector('home-assistant')?.hass?.user", timeout=15000)
    ha_page.locator('hui-root').first.wait_for(state='attached', timeout=15000)
    ha_page.add_script_tag(content=script)
    return ha_page


def test_static_strategy_ignores_unrelated_hass_snapshots(strategy_page):
    result = strategy_page.evaluate("""() => {
      const hass = document.querySelector('home-assistant').hass;
      const changed = {...hass, states:{...hass.states}, entities:{...hass.entities}, devices:{...hass.devices}, areas:{...hass.areas}, floors:{...hass.floors}};
      return UixStrategyTest.UixForgeViewStrategy.shouldRegenerate({}, hass, changed);
    }""")
    assert result is False


def test_delegated_strategy_observes_declared_registry_dependencies(strategy_page):
    result = strategy_page.evaluate("""async () => {
      class TestAreaStrategy extends HTMLElement {
        static registryDependencies = ['areas'];
        static async generate(config) { return {title: config.type}; }
      }
      if (!customElements.get('ll-strategy-dashboard-uix-test-area')) customElements.define('ll-strategy-dashboard-uix-test-area', TestAreaStrategy);
      const hass = document.querySelector('home-assistant').hass;
      const config = {forge:{mold:'strategy'}, element:{type:'custom:uix-test-area'}};
      const generated = await UixStrategyTest.UixForgeDashboardStrategy.generate(config,hass);
      return {generated,
        areas:UixStrategyTest.UixForgeDashboardStrategy.shouldRegenerate(config,hass,{...hass,areas:{...hass.areas}}),
        states:UixStrategyTest.UixForgeDashboardStrategy.shouldRegenerate(config,hass,{...hass,states:{...hass.states}})};
    }""")
    assert result == {'generated': {'title': 'custom:uix-test-area'}, 'areas': True, 'states': False}


def test_strategy_waits_for_foundries_and_renders_layered_templates(strategy_page):
    page = strategy_page
    page.evaluate("""() => {
      const coordinator = window.uixCoordinator;
      const t = window.strategyFoundryTest = {coordinator, ready:coordinator.ready, foundries:coordinator._foundries, settled:false};
      coordinator.ready = false; coordinator._foundries = {};
      const source = {forge:{mold:'strategy',template_nesting:'<<>>',sparks:[{type:'entities',id:'selected',entities:['light.bed_light']}]},
        element_base:{cards:[{type:'markdown',content:'Base'}],title:'Base'}, element_disabled_paths:[['broken']],
        element:{cards:"{{ [{'type':'tile','entity':'light.bed_light'}] | tojson }}", title:"{{ uixForge.entities.selected | join(',') }}", nested:'<< 1 >>', broken:'{{ invalid }}'}};
      const proto = {...source, forge:{...source.forge,sparks:[{type:'entities',path:'/entities',filter:JSON.parse('{"__proto__":{"uix_polluted":true}}')}]}};
      const hass = document.querySelector('home-assistant').hass;
      t.pending = Promise.all([UixStrategyTest.resolveStrategyConfig(source,'view',hass), UixStrategyTest.resolveStrategyEntitiesSparks(proto)]);
      t.pending.then(() => {t.settled=true;}, error => {t.settled=true; t.error=error.message;});
    }""")
    try:
        page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
        assert page.evaluate('window.strategyFoundryTest.settled') is False
        page.evaluate("""() => {
          const t=window.strategyFoundryTest;
          t.coordinator._foundries=t.foundries; t.coordinator.ready=true;
          window.dispatchEvent(new Event('uix-ready'));
        }""")
        result = page.evaluate("""async () => {
          const [resolved, sparks] = await window.strategyFoundryTest.pending;
          return {resolved, protoOwn:Object.prototype.hasOwnProperty.call(sparks[0].filter,'__proto__'), prototypePolluted:({}).uix_polluted === true};
        }""")
        assert result == {'resolved': {'cards': [{'type': 'tile', 'entity': 'light.bed_light'}], 'title': 'light.bed_light', 'nested': '{#uix#}{{ 1 }}{#uix#}'}, 'protoOwn': True, 'prototypePolluted': False}
    finally:
        page.evaluate("""() => {const t=window.strategyFoundryTest; t.coordinator._foundries=t.foundries; t.coordinator.ready=t.ready; window.dispatchEvent(new Event('uix-ready'));}""")


def test_native_home_assistant_strategy_loaders_generate_real_configs(strategy_page):
    result = strategy_page.evaluate("""async () => {
      const hass = document.querySelector('home-assistant').hass;
      const root = document.querySelector('home-assistant').shadowRoot;
      const append = root.append;
      const loaders = [];
      root.append = function(...nodes) {
        for (const node of nodes) if (node.localName === 'hui-section') loaders.push({hidden:node.getAttribute('aria-hidden'), display:node.style.display, config:node.config});
        return append.apply(this,nodes);
      };
      const before = {section:!!customElements.get('entities-section-strategy'), dashboard:!!customElements.get('home-dashboard-strategy')};
      try {
      const section = await UixStrategyTest.generateBaseStrategy('section', {type:'entities',entities:['light.bed_light']}, hass);
      const dashboard = await UixStrategyTest.generateBaseStrategy('dashboard', {type:'home'}, hass);
      return {before, loaders, section, dashboard, sectionRegistered:!!customElements.get('entities-section-strategy'),
        dashboardRegistered:!!customElements.get('home-dashboard-strategy'),
        hiddenLoaders:document.querySelector('home-assistant').shadowRoot.querySelectorAll('hui-section[aria-hidden="true"]').length};
      } finally {root.append=append;}
    }""")
    assert result['section']['type'] == 'grid'
    assert result['section']['cards'][0]['type'] == 'markdown'
    assert result['dashboard']['views'][0]['strategy']['type'] == 'home-overview'
    assert result['sectionRegistered'] and result['dashboardRegistered']
    assert result['hiddenLoaders'] == 0
    assert strategy_page.get_by_role('dialog').count() == 0
    if not result['before']['section']:
        assert result['loaders'] == [{'hidden': 'true', 'display': 'none', 'config': {'strategy': {'type': 'entities'}}}]
