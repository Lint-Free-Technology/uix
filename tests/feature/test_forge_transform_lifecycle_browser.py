"""Forge transform lifecycle against actual Home Assistant and Forge elements."""

import pytest


@pytest.mark.parametrize('mold,element', [
    ('card', {'type': 'tile', 'entity': 'light.bed_light'}),
    ('badge', {'type': 'entity', 'entity': 'light.bed_light'}),
    ('row', {'type': 'section', 'label': 'Original'}),
    ('picture-element', {'type': 'icon', 'icon': 'mdi:home'}),
    ('section', {'type': 'grid', 'cards': []}),
])
def test_invalid_transform_is_visible_in_each_real_mold(ha_page, ha_url, mold, element):
    ha_page.goto(f'{ha_url}/home')
    ha_page.wait_for_function("() => window.uixCoordinator?.ready && !!document.querySelector('home-assistant')?.hass && !!customElements.get('uix-forge')", timeout=15000)
    ha_page.evaluate("""({mold, element}) => {
      const root = document.querySelector('home-assistant');
      const forge = window.transformTestForge = document.createElement('uix-forge');
      forge.hass = root.hass; root.shadowRoot.append(forge);
      forge.setConfig({type:'custom:uix-forge', forge:{mold, sparks:[{type:'config', patches:[{op:'remove', path:'/missing'}]}]}, element});
    }""", {'mold': mold, 'element': element})
    try:
        ha_page.wait_for_function("() => window.transformTestForge.templatesReady", timeout=15000)
        result = ha_page.evaluate("() => {const f=window.transformTestForge; return {config:f.forgedElementConfig, hidden:f.hidden, mold:f._mold.type, error:f._transformError};}")
        assert result['error'], result
        assert result['hidden'] is False
        config = result['config']
        if mold == 'card':
            assert config['type'] == 'markdown' and result['error'] in config['content']
            assert 'entity' not in config
        elif mold == 'badge':
            assert config == {'type': 'error', 'error': result['error'], 'origConfig': element}
        elif mold == 'row':
            assert config == {'type': 'section', 'label': f"UIX Forge: {result['error']}"}
        elif mold == 'picture-element':
            assert config == {'type': 'icon', 'icon': 'mdi:alert-circle', 'title': f"UIX Forge: {result['error']}"}
        else:
            assert config['type'] == 'grid' and result['error'] in config['cards'][0]['content']
    finally:
        ha_page.evaluate('() => window.transformTestForge.remove()')


def test_non_transform_spark_refresh_keeps_real_badge(ha_page, ha_url):
    ha_page.goto(f'{ha_url}/home')
    ha_page.wait_for_function("() => window.uixCoordinator?.ready && !!document.querySelector('home-assistant')?.hass && !!customElements.get('uix-forge')", timeout=15000)
    ha_page.evaluate("""() => {
      const root = document.querySelector('home-assistant'), f=window.badgeSparkTest=document.createElement('uix-forge');
      f.hass=root.hass; root.shadowRoot.append(f);
      f.setConfig({type:'custom:uix-forge', forge:{mold:'badge', sparks:[
        {type:'search',actions:{replace_text:{find:'LookForThis',replace:'21'}}},
        {type:'search',actions:{replace_text:{find:'LookForThis',replace:'KMI'}}}
      ]},element:{type:'entity',entity:'light.bed_light'}});
    }""")
    try:
        ha_page.wait_for_function('() => window.badgeSparkTest.templatesReady && !!window.badgeSparkTest.forgedElement', timeout=15000)
        result = ha_page.evaluate("""() => {
          const f=window.badgeSparkTest, original=f.refreshForgedElement, before=f.forgedElement;
          let reloads=0; f.refreshForgedElement=function(...args) {reloads++; return original.apply(this,args)};
          try {f.refreshForge(['sparks','0','actions','replace_text','replace']);}
          finally {f.refreshForgedElement=original;}
          return {reloads, same:before===f.forgedElement, values:f.forgeConfig.sparks.map(s => s.actions.replace_text.replace)};
        }""")
        assert result == {'reloads': 0, 'same': True, 'values': ['21', 'KMI']}
    finally:
        ha_page.evaluate('() => window.badgeSparkTest.remove()')


def test_query_consumers_are_detected_from_real_forge_config(ha_page, ha_url):
    ha_page.goto(f'{ha_url}/home')
    ha_page.wait_for_function("() => window.uixCoordinator?.ready && !!customElements.get('uix-forge')", timeout=15000)
    results = ha_page.evaluate("""() => {
      const f=document.createElement('uix-forge');
      const cases=[
        {element:{name:"{{ uixForge['entities']['selected'] | count }}"}},
        {element:{name:'{{ selected_count() }}'},forge:{macros:{selected_count:{template:'{{ uixForge.entities.selected | count }}'}}}},
        {element:{name:'{{ selected_count() }}'},forge:{macros:{selected_count:'external.jinja'}}},
        {element:{name:'{{ selected }}'},forge:{billets:{selected:'{{ uixForge.entities.selected }}'}}},
        {element:{name:'{{ states("light.bed_light") }}'}}
      ];
      return cases.map(config => {f.config=config; return f.hasQueryOnlyEntityTemplateReference();});
    }""")
    assert results == [True, True, True, True, False]


def test_invalid_query_is_visible_and_can_be_replaced(ha_page, ha_url):
    ha_page.goto(f'{ha_url}/home')
    ha_page.wait_for_function("() => window.uixCoordinator?.ready && !!document.querySelector('home-assistant')?.hass && !!customElements.get('uix-forge')", timeout=15000)
    ha_page.evaluate("""() => {
      const root=document.querySelector('home-assistant'), f=window.querySparkTest=document.createElement('uix-forge');
      f.hass=root.hass; root.shadowRoot.append(f);
      f.setConfig({type:'custom:uix-forge',forge:{mold:'card',sparks:[{type:'entities'}]},element:{type:'markdown',content:'{{ uixForge.entities.selected | default([]) | count }}'}});
    }""")
    try:
        ha_page.wait_for_function("() => window.querySparkTest.templatesReady && !!window.querySparkTest.forgedElementConfig", timeout=15000)
        invalid = ha_page.evaluate("() => {const f=window.querySparkTest; return {config:f.forgedElementConfig, hidden:f.hidden, variables:f._sparkController.templateVariables(), source:f._sparkController.templateVariables(false)};}")
        assert invalid['config']['type'] == 'markdown'
        assert 'requires id or spark_id' in invalid['config']['content']
        assert invalid['hidden'] is False
        assert invalid['variables']['entities'] == {}
        assert 'entities' not in invalid['source']
        ha_page.evaluate("""() => {
          const f=window.querySparkTest;
          const sparks=[{type:'entities',id:'selected',entities:['light.bed_light']}];
          f.config={...f.config,forge:{...f.config.forge,sparks}}; f.forgeConfig={...f.forgeConfig,sparks};
          f.refreshForge(['sparks']);
        }""")
        ha_page.wait_for_function("() => {const f=window.querySparkTest; const config=f.forgedElementConfig; return f.templatesReady && f._sparkController.templateVariables().entities?.selected?.includes('light.bed_light') && config?.type === 'markdown' && !f._transformError;}", timeout=15000)
        assert ha_page.evaluate("window.querySparkTest.forgedElementConfig.type") == 'markdown'
    finally:
        ha_page.evaluate('() => window.querySparkTest.remove()')


def test_entity_spark_coalesces_real_state_changes_and_resumes_on_reconnect(ha, ha_page, ha_url):
    entity = 'sensor.uix_migration_refresh_probe'
    try:
        assert ha.api('POST', f'states/{entity}', json={'state': 'off', 'attributes': {}}).ok
        ha_page.goto(f'{ha_url}/home')
        ha_page.wait_for_function("entity => window.uixCoordinator?.ready && !!customElements.get('uix-forge') && document.querySelector('home-assistant')?.hass?.states[entity]?.state === 'off'", arg=entity, timeout=15000)
        ha_page.evaluate("""entity => {
          const root=document.querySelector('home-assistant'), f=document.createElement('uix-forge');
          const t=window.entityRefreshTest={root,forge:f,old:{...root.hass,states:{...root.hass.states}},calls:0};
          f.hass=root.hass; root.shadowRoot.append(f);
          f.setConfig({type:'custom:uix-forge',forge:{mold:'card',sparks:[{type:'entities',id:'selected',filter:{include:[{entity_id:entity,state:'on'}]}}]},element:{type:'markdown',content:'Entities'}});
        }""", entity)
        ha_page.wait_for_function('() => window.entityRefreshTest.forge.templatesReady', timeout=15000)
        ha_page.evaluate("""() => {const t=window.entityRefreshTest, f=t.forge, original=f.refreshForgeTemplates;
          f.refreshForgeTemplates=function(...args) {t.calls++; return original.apply(this,args);};
        }""")
        assert ha.api('POST', f'states/{entity}', json={'state': 'on', 'attributes': {}}).ok
        ha_page.wait_for_function("entity => document.querySelector('home-assistant').hass.states[entity]?.state === 'on'", arg=entity, timeout=15000)
        ha_page.evaluate("""() => {const t=window.entityRefreshTest, current=t.root.hass; t.forge.hass=current;
          t.forge._sparkController.hassChanged(t.old,current); t.forge._sparkController.hassChanged(t.old,current); t.old={...current,states:{...current.states}};
        }""")
        ha_page.wait_for_function('() => window.entityRefreshTest.calls === 1 && window.entityRefreshTest.forge.templatesReady', timeout=15000)
        assert ha_page.evaluate('window.entityRefreshTest.forge._sparkController.templateVariables().entities.selected') == [entity]
        assert ha.api('POST', f'states/{entity}', json={'state': 'off', 'attributes': {}}).ok
        ha_page.wait_for_function("entity => document.querySelector('home-assistant').hass.states[entity]?.state === 'off'", arg=entity, timeout=15000)
        ha_page.evaluate("""() => {const t=window.entityRefreshTest, current=t.root.hass; t.forge.hass=current;
          t.forge._sparkController.hassChanged(t.old,current); t.forge.remove(); t.root.shadowRoot.append(t.forge);
        }""")
        ha_page.wait_for_function('() => window.entityRefreshTest.calls === 2 && window.entityRefreshTest.forge.templatesReady', timeout=15000)
        assert ha_page.evaluate('window.entityRefreshTest.forge._sparkController.templateVariables().entities.selected') == []
        ha_page.evaluate("""entity => {const t=window.entityRefreshTest, f=t.forge;
          f.setConfig({type:'custom:uix-forge',forge:{mold:'card',sparks:[{type:'entities',path:'/entities',filter:{include:[{entity_id:entity,state:'on'}]}}]},element:{type:'entities',entities:[]}});
          t.old={...t.root.hass,states:{...t.root.hass.states}};
          const original=f.refreshForge; t.pathCalls=0;
          f.refreshForge=function(path) {if (path?.length===1 && path[0]==='sparks') t.pathCalls++; return original.call(this,path);};
        }""", entity)
        ha_page.wait_for_function('() => window.entityRefreshTest.forge.templatesReady', timeout=15000)
        assert ha.api('POST', f'states/{entity}', json={'state': 'on', 'attributes': {}}).ok
        ha_page.wait_for_function("entity => document.querySelector('home-assistant').hass.states[entity]?.state === 'on'", arg=entity, timeout=15000)
        ha_page.evaluate("""() => {const t=window.entityRefreshTest,current=t.root.hass;
          t.forge.hass=current; t.forge._sparkController.hassChanged(t.old,current);
        }""")
        ha_page.wait_for_function('() => window.entityRefreshTest.pathCalls === 1', timeout=15000)
        assert ha_page.evaluate('window.entityRefreshTest.forge.forgedElementConfig.entities') == [entity]
    finally:
        ha_page.evaluate('() => window.entityRefreshTest?.forge.remove()')
        ha.api('DELETE', f'states/{entity}')
