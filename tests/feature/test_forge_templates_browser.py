"""Forge template and layered configuration regressions in Home Assistant."""

import json

from ha_testcontainer.visual.scenario_runner import clear_scenario, push_scenario


def test_layered_templates_compose_and_release_bindings_on_mode_change(ha, ha_page, ha_url, ha_lovelace_url_path):
    scenario = {'id':'forge_layered_real', 'view_path':'forge-layered-real', 'card': {
        'type':'custom:uix-forge', 'entity':'light.bed_light', 'forge':{'mold':'card'},
        'element_base':{'type':'markdown', 'content':"## {{ states('sensor.kitchen_sensor') }}"},
        'element':{'title':'{{ config.entity }}'},
    }}
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/{scenario['view_path']}")
        forge = ha_page.locator('uix-forge').first
        forge.wait_for(state='attached', timeout=15000)
        ha_page.wait_for_function("el => el.templatesReady && el.forgedElementConfig?.title === 'light.bed_light'", arg=forge.element_handle(), timeout=15000)
        assert forge.evaluate('el => el.forgedElementConfig') == {'type':'markdown', 'content':"## {{ states('sensor.kitchen_sensor') }}", 'title':'light.bed_light'}
        assert forge.evaluate('el => el._layeredOverridesConfig.bindings().size') > 0
        result = forge.evaluate("""el => {
          const badge = document.createElement('uix-forge');
          let badgeError = null, delayedError = null, overlayError = null, refreshError = null;
          try {badge.setConfig({type:'custom:uix-forge',forge:{mold:'badge'}});} catch(e) {badgeError=e.message;}
          try {document.createElement('uix-forge').setConfig({type:'custom:uix-forge',forge:{mold:'card',delayed_hass:'false'},element:{type:'markdown'}});} catch(e) {delayedError=e.message;}
          const originalOverlay = el._layeredElementOverlaySource;
          el._layeredElementOverlaySource = [];
          try {el._validateLayeredConfig({type:'markdown'},true);} catch(e) {overlayError=e.message;}
          el._layeredElementOverlaySource = originalOverlay;
          const originalConfig = el.config;
          el.config = {...originalConfig, element:{}, element_disabled_paths:[['title']]};
          try {el.refreshForgeTemplates();} catch(e) {refreshError=e.message;}
          const refreshInFlight = el._refreshForgeTemplatesInFlight;
          el.setConfig({type:'custom:uix-forge', forge:{mold:'card'}, element:{type:'markdown',content:'Plain'}});
          return {badgeError, delayedError, overlayError, refreshError, refreshInFlight,
            layeredBindings:el._layeredOverridesConfig.bindings().size, baseCleared:el._layeredElementBaseConfig === undefined};
        }""")
        assert result == {'badgeError':None, 'delayedError':'uix-forge: forge delayed_hass must be a boolean',
                          'overlayError':'uix-forge: layered element must be a mapping',
                          'refreshError':'uix-forge: disabled element path title does not exist in the resolved element overlay',
                          'refreshInFlight':False, 'layeredBindings':0, 'baseCleared':True}
        forge.evaluate("""el => el.setConfig({type:'custom:uix-forge', entity:'light.bed_light', forge:{mold:'card'},
          element:{type:'markdown', title:'{{ config.entity }}'}})""")
        ha_page.wait_for_function("el => el.templatesReady && el._forgedElementConfig.bindings().size > 0", arg=forge.element_handle(), timeout=15000)
        forge.evaluate("""el => el.setConfig({type:'custom:uix-forge', entity:'light.bed_light', forge:{mold:'card'},
          element_base:{type:'markdown'}, element:{title:'{{ config.entity }}'}})""")
        ha_page.wait_for_function("el => el.templatesReady && el.forgedElementConfig?.title === 'light.bed_light'", arg=forge.element_handle(), timeout=15000)
        assert forge.evaluate('el => el._forgedElementConfig.bindings().size') == 0
    finally:
        clear_scenario(ha, ha_lovelace_url_path)


def test_cancelled_real_template_refresh_does_not_block_queued_refresh(ha_page, ha_url):
    ha_page.goto(f'{ha_url}/home')
    ha_page.wait_for_function("() => window.uixCoordinator?.ready && !!document.querySelector('home-assistant')?.hass?.connection && !!customElements.get('uix-forge')", timeout=15000)
    ha_page.evaluate("""() => {
      const base = document.querySelector('home-assistant');
      const connection = base.hass.connection, original = connection.subscribeMessage;
      const t = window.forgeRefreshTest = {connection, original, pending: []};
      connection.subscribeMessage = function(callback, message, ...args) {
        if (message.type !== 'render_template' || !message.template.includes('uix_refresh_queue_probe')) return original.call(this, callback, message, ...args);
        const slot = {received:false, template:message.template};
        t.pending.push(slot);
        return original.call(this, result => {slot.received=true; slot.release=() => callback(result);}, message, ...args);
      };
      t.forge = document.createElement('uix-forge'); t.forge.hass = base.hass;
      base.shadowRoot.append(t.forge);
      t.forge.setConfig({type:'custom:uix-forge',forge:{mold:'card',hidden:'{{ false }}{#uix_refresh_queue_probe_first#}'},element:{type:'markdown',content:'Ready'}});
    }""")
    try:
        ha_page.wait_for_function("() => window.forgeRefreshTest.pending.some(slot => slot.received && slot.template.includes('probe_first'))", timeout=15000)
        ha_page.evaluate("""() => {
          const forge=window.forgeRefreshTest.forge;
          forge.config = {...forge.config, forge:{...forge.config.forge, hidden:'{{ false }}{#uix_refresh_queue_probe_second#}'}};
          forge.refreshForgeTemplates();
        }""")
        ha_page.wait_for_function("() => window.forgeRefreshTest.pending.some(slot => slot.received && slot.template.includes('probe_second'))", timeout=15000)
        assert ha_page.evaluate('window.forgeRefreshTest.forge._refreshForgeTemplatesInFlight') is True
        assert ha_page.evaluate('window.forgeRefreshTest.forge.templatesReady') is False
        ha_page.evaluate("window.forgeRefreshTest.pending.filter(slot => slot.received && slot.template.includes('probe_first')).forEach(slot => slot.release())")
        ha_page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
        assert ha_page.evaluate('window.forgeRefreshTest.forge.templatesReady') is False
        ha_page.evaluate("window.forgeRefreshTest.pending.filter(slot => slot.received && slot.template.includes('probe_second')).forEach(slot => slot.release())")
        ha_page.wait_for_function('() => window.forgeRefreshTest.forge.templatesReady && !window.forgeRefreshTest.forge._refreshForgeTemplatesInFlight', timeout=15000)
    finally:
        ha_page.evaluate("""() => {const t=window.forgeRefreshTest; if (t) {t.connection.subscribeMessage=t.original; t.forge.remove();}}""")


def test_spark_template_parses_structural_json_but_ordinary_template_stays_text(ha_page, ha_url):
    # HA normally returns native lists; exercise its supported string-result edge
    # with the same real subscription and change only the response representation.
    ha_page.goto(f"{ha_url}/home")
    ha_page.wait_for_function("() => window.uixCoordinator?.ready && !!document.querySelector('home-assistant')?.hass?.connection && !!customElements.get('uix-forge')", timeout=15000)
    ha_page.evaluate("""() => {
      const root = document.querySelector('home-assistant');
      const connection = root.hass.connection, original = connection.subscribeMessage;
      const t = window.structuralSparkTest = {connection, original};
      connection.subscribeMessage = function(callback, message, ...args) {
        if (message.type !== 'render_template' || !message.template.includes('structural_result_probe')) return original.call(this, callback, message, ...args);
        return original.call(this, result => callback({...result, result: JSON.stringify(result.result)}), message, ...args);
      };
      const template = "{{ [{'type':'tile','entity':'light.bed_light'}] | tojson }}{#structural_result_probe#}";
      t.forge = document.createElement('uix-forge'); t.forge.hass = root.hass; root.shadowRoot.append(t.forge);
      t.forge.setConfig({type:'custom:uix-forge', forge:{mold:'card', sparks:[{type:'config', patches:[{op:'replace', path:'/cards', value:template}]}]}, element:{type:'vertical-stack', cards:[], name:template}});
    }""")
    try:
        ha_page.wait_for_function("() => {const el=window.structuralSparkTest.forge; return el.templatesReady && Array.isArray(el.forgeConfig.sparks?.[0]?.patches?.[0]?.value) && typeof el._forgedElementConfig.config.name === 'string' && el._forgedElementConfig.config.name.startsWith('[');}", timeout=15000)
        result = ha_page.evaluate("() => {const el=window.structuralSparkTest.forge; return {spark:el.forgeConfig.sparks[0].patches[0].value, ordinary:el._forgedElementConfig.config.name};}")
        assert result['spark'] == [{'type':'tile','entity':'light.bed_light'}]
        assert json.loads(result['ordinary']) == [{'type':'tile','entity':'light.bed_light'}]
    finally:
        ha_page.evaluate("() => {const t=window.structuralSparkTest; t.connection.subscribeMessage=t.original; t.forge.remove();}")


def test_invalidated_real_bindings_ignore_late_results_and_row_helpers(ha_page, ha_url):
    ha_page.goto(f'{ha_url}/home')
    ha_page.wait_for_function("() => window.uixCoordinator?.ready && !!document.querySelector('home-assistant')?.hass?.connection && !!customElements.get('uix-forge')", timeout=15000)
    ha_page.evaluate("""() => {
      const root=document.querySelector('home-assistant'), connection=root.hass.connection, original=connection.subscribeMessage;
      const t=window.staleForgeTest={connection,original,pending:[]};
      connection.subscribeMessage=function(callback,message,...args) {
        if (message.type!=='render_template' || !message.template.includes('stale_binding_probe')) return original.call(this,callback,message,...args);
        return original.call(this,result => t.pending.push(() => callback(result)),message,...args);
      };
      t.forge=document.createElement('uix-forge'); t.forge.hass=root.hass; root.shadowRoot.append(t.forge);
      t.forge.setConfig({type:'custom:uix-forge',forge:{mold:'card'},element:{type:'markdown',content:"{{ states('light.bed_light') }}{#stale_binding_probe#}"}});
    }""")
    try:
        ha_page.wait_for_function("() => window.staleForgeTest.pending.length > 0 && window.staleForgeTest.forge._forgedElementConfig.bindings().size > 0", timeout=15000)
        ha_page.evaluate("""() => {
          const t=window.staleForgeTest;
          t.forge.setConfig({type:'custom:uix-forge',forge:{mold:'card'},element:{type:'markdown',content:'Replacement'}});
          t.pending.forEach(release => release());
        }""")
        ha_page.wait_for_function("() => window.staleForgeTest.forge.templatesReady && window.staleForgeTest.forge.forgedElementConfig?.content === 'Replacement'", timeout=15000)
        assert ha_page.evaluate('window.staleForgeTest.forge._forgedElementConfig.bindings().size') == 0
        ha_page.evaluate("""() => {
          const t=window.staleForgeTest, root=document.querySelector('home-assistant');
          t.row=document.createElement('uix-forge'); t.row.hass=root.hass; root.shadowRoot.append(t.row);
          t.row.setConfig({type:'custom:uix-forge',forge:{mold:'row'},element:{type:'section',label:'Original'}});
        }""")
        ha_page.wait_for_function('() => window.staleForgeTest.row.templatesReady && !!window.staleForgeTest.row.forgedElement', timeout=15000)
        ha_page.evaluate("""() => {
          const t=window.staleForgeTest, f=t.row, mold=f._mold, original=mold.cardHelpers.bind(mold);
          f.forgedElement.remove(); f.forgedElement=undefined;
          t.created=0; mold.cardHelpers=async () => {
            const helpers=await original();
            await new Promise(resolve => {t.releaseHelpers=resolve});
            return {...helpers, createRowElement: (...args) => {t.created++; return helpers.createRowElement(...args)}};
          };
          f.forgeElement();
        }""")
        ha_page.wait_for_function('() => !!window.staleForgeTest.releaseHelpers', timeout=15000)
        ha_page.evaluate('() => {const t=window.staleForgeTest; t.row.invalidateTemplates(); t.releaseHelpers();}')
        ha_page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
        assert ha_page.evaluate('window.staleForgeTest.created') == 0
        assert ha_page.evaluate('!!window.staleForgeTest.row.forgedElement') is False
    finally:
        ha_page.evaluate("() => {const t=window.staleForgeTest; t.connection.subscribeMessage=t.original; t.forge?.remove(); t.row?.remove();}")
