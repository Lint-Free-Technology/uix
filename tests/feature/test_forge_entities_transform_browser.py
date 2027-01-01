"""Forge entity transformations using Home Assistant's live state and registries."""

import subprocess
from pathlib import Path
from uuid import uuid4

import pytest


ROOT = Path(__file__).resolve().parents[2]


@pytest.fixture
def entity_transform_page(ha_page, ha_url, ha_lovelace_url_path):
    script = subprocess.check_output([
        str(ROOT / 'node_modules/.bin/esbuild'), 'tests/fixtures/forge-entity-selection-browser.ts',
        '--bundle', '--platform=browser', '--format=iife', '--global-name=UixEntitySelectionTest',
    ], cwd=ROOT, text=True)
    ha_page.goto(f'{ha_url}/{ha_lovelace_url_path}')
    ha_page.wait_for_function("() => !!document.querySelector('home-assistant')?.hass?.entities", timeout=15000)
    ha_page.add_script_tag(content=script)
    return ha_page


def test_query_only_entities_filter_generated_and_nested_configs(entity_transform_page):
    page = entity_transform_page
    label_name = 'UIX config filter ' + uuid4().hex
    try:
        info = page.evaluate("""async name => {
          const hass = document.querySelector('home-assistant').hass;
          const t = window.configFilterTest = {hass, originals: []};
          t.label = await hass.callWS({type:'config/label_registry/create', name});
          for (const entity_id of ['light.bed_light', 'light.ceiling_lights']) {
            const entry = await hass.callWS({type:'config/entity_registry/get', entity_id});
            t.originals.push(entry);
            await hass.callWS({type:'config/entity_registry/update', entity_id, labels:[...new Set([...(entry.labels ?? []), t.label.label_id])]});
          }
          return {label: t.label.label_id};
        }""", label_name)
        page.wait_for_function("label => {const e=document.querySelector('home-assistant').hass.entities; return ['light.bed_light','light.ceiling_lights'].every(id => e[id].labels.includes(label));}", arg=info['label'], timeout=15000)
        result = page.evaluate("""async label => {
          const api = UixEntitySelectionTest;
          const real = document.querySelector('home-assistant').hass;
          await api.loadSelectionRegistries(real, ['label']);
          const hass = api.entitySelectionHass(real);
          const sparks = [{type:'entities', id:'no_favs', filter:{include:[{label}]}},
            {type:'config', patches:[{op:'remove_matching', select:{in:'/sections', match:{cards:{$contains:[{type:'heading',heading:'Favorites'}]}}, path:'/cards'}, where:{entity:{$in_entities:'no_favs'}}}]}];
          const source = {sections:[{type:'grid', cards:[{type:'heading',heading:'Favorites'}, {type:'tile',entity:'light.bed_light'}, {type:'tile',entity:'light.kitchen_lights'}, {type:'custom:other-card',entity:'light.ceiling_lights'}]}]};
          const sets = api.entitiesSparkSets(sparks, hass);
          const transformed = api.applyConfigSparks(api.applyEntitiesSparks(source, sparks, hass), sparks, sets);
          const nested = {cards:[{type:'tile',entity:'light.bed_light'}, {type:'vertical-stack',cards:[{type:'tile',entity:'light.ceiling_lights'}, {type:'tile',entity:'light.kitchen_lights'}]}], entities:['light.bed_light','light.kitchen_lights']};
          const allCards = api.applyConfigPatches(nested, [{op:'remove_matching', all:'cards', where:{entity:{$in_entities:'no_favs'}}}], sets);
          const allEntities = api.applyConfigPatches(nested, [{op:'remove_matching', all:'entities', where:{$in_entities:'no_favs'}}], sets);
          const templateSets = api.queryOnlyEntitiesSparkSets([{type:'entities',id:'no_favs',entities:['light.bed_light']}, {type:'entities',id:'path_backed',path:'/entities',entities:['light.kitchen_lights']}], hass);
          const duplicates = api.queryOnlyEntitiesSparkSets([{type:'entities',id:'duplicate',entities:['light.bed_light']}, {type:'entities',id:'duplicate',entities:['light.ceiling_lights']}], hass);
          const proto = api.entitiesSparkSets([{type:'entities',id:'__proto__',entities:['light.kitchen_lights']}], hass);
          let unknown, invalidAll, multipleTargets, queryPath;
          try { api.applyConfigPatches({cards:[]}, [{op:'remove_matching',path:'/cards',where:{entity:{$in_entities:'missing'}}}], sets); } catch(e) {unknown=e.message;}
          try { api.applyConfigPatches({cards:[]}, [{op:'append',all:'cards',value:{type:'tile'}}], sets); } catch(e) {invalidAll=e.message;}
          try { api.applyConfigPatches({cards:[]}, [{op:'remove_matching',path:'/cards',all:'cards',where:{}}], sets); } catch(e) {multipleTargets=e.message;}
          try { api.applyEntitiesSpark({}, {type:'entities',filter:{include:[{}]}}, hass); } catch(e) {queryPath=e.message;}
          return {source, sets, transformed, allCards, allEntities, templateSets,
            duplicateUnavailable: Object.prototype.hasOwnProperty.call(duplicates,'duplicate') && duplicates.duplicate === undefined,
            protoOwn: Object.prototype.hasOwnProperty.call(proto,'__proto__'), prototypePolluted: ({}).light === 'light.kitchen_lights',
            unknown, invalidAll, multipleTargets, queryPath};
        }""", info['label'])
        assert result['source']['sections'][0]['cards'] == [
            {'type': 'heading', 'heading': 'Favorites'}, {'type': 'tile', 'entity': 'light.bed_light'},
            {'type': 'tile', 'entity': 'light.kitchen_lights'}, {'type': 'custom:other-card', 'entity': 'light.ceiling_lights'},
        ]
        assert result['sets'] == {'no_favs': ['light.bed_light', 'light.ceiling_lights']}
        assert result['transformed']['sections'][0]['cards'] == [{'type': 'heading', 'heading': 'Favorites'}, {'type': 'tile', 'entity': 'light.kitchen_lights'}]
        assert result['allCards'] == {'cards': [{'type': 'vertical-stack', 'cards': [{'type': 'tile', 'entity': 'light.kitchen_lights'}]}], 'entities': ['light.bed_light', 'light.kitchen_lights']}
        assert result['allEntities'] == {'cards': [{'type': 'tile', 'entity': 'light.bed_light'}, {'type': 'vertical-stack', 'cards': [{'type': 'tile', 'entity': 'light.ceiling_lights'}, {'type': 'tile', 'entity': 'light.kitchen_lights'}]}], 'entities': ['light.kitchen_lights']}
        assert result['templateSets'] == {'no_favs': ['light.bed_light']}
        assert result['duplicateUnavailable'] and result['protoOwn'] and not result['prototypePolluted']
        assert 'unknown or ambiguous' in result['unknown']
        assert 'only valid with remove_matching' in result['invalidAll']
        assert 'exactly one of path, select, or all' in result['multipleTargets']
        assert 'requires id or spark_id' in result['queryPath']
    finally:
        page.evaluate("""async () => {
          const t=window.configFilterTest;
          if (!t) return;
          for (const entry of t.originals) await t.hass.callWS({type:'config/entity_registry/update', entity_id:entry.entity_id, labels:entry.labels ?? []});
          if (t.label) await t.hass.callWS({type:'config/label_registry/delete', label_id:t.label.label_id});
        }""")


def test_entities_spark_generates_appends_and_sections_with_live_states(ha, entity_transform_page):
    page = entity_transform_page
    entities = {'browser_mod.uix_kiosk': ('on', {'friendly_name': 'Kiosk'}), 'sensor.uix_indoor_temperature': ('21', {'friendly_name': 'Indoor temperature'})}
    originals = {entity: ha.api('GET', f'states/{entity}').json()['state'] for entity in ['light.bed_light', 'light.ceiling_lights']}
    label_name = 'UIX generated cards ' + uuid4().hex
    try:
        for entity, (state, attributes) in entities.items():
            assert ha.api('POST', f'states/{entity}', json={'state': state, 'attributes': attributes}).ok
        assert ha.api('POST', 'services/light/turn_on', json={'entity_id': 'light.bed_light'}).ok
        assert ha.api('POST', 'services/light/turn_off', json={'entity_id': 'light.ceiling_lights'}).ok
        label = page.evaluate("""async name => {
          const hass = document.querySelector('home-assistant').hass;
          const t = window.generatedEntitiesTest = {hass, originals: []};
          t.label = await hass.callWS({type:'config/label_registry/create', name});
          for (const entity_id of ['light.bed_light', 'light.ceiling_lights']) {
            const entry = await hass.callWS({type:'config/entity_registry/get', entity_id});
            t.originals.push(entry);
            await hass.callWS({type:'config/entity_registry/update', entity_id, labels:[...new Set([...(entry.labels ?? []), t.label.label_id])]});
          }
          return t.label.label_id;
        }""", label_name)
        page.wait_for_function("label => { const h=document.querySelector('home-assistant').hass; return h.states['light.bed_light']?.state === 'on' && h.states['light.ceiling_lights']?.state === 'off' && h.states['sensor.uix_indoor_temperature'] && h.states['browser_mod.uix_kiosk'] && ['light.bed_light','light.ceiling_lights'].every(id => h.entities[id].labels.includes(label)); }", arg=label, timeout=15000)
        result = page.evaluate("""async label => {
          const api = UixEntitySelectionTest;
          const real = document.querySelector('home-assistant').hass;
          await api.loadSelectionRegistries(real, ['label']);
          const hass = api.entitySelectionHass(real);
          const maintenance = {type:'home', maintenance_hidden_entities:['sensor.keep_visible_elsewhere']};
          const maintenanceResult = api.applyEntitiesSpark(maintenance, {type:'entities', path:'/maintenance_hidden_entities', filter:{include:[{entity_id:'browser_mod.uix_kiosk'}]}}, hass);
          const gridResult = api.applyEntitiesSpark({type:'grid',cards:[]}, {type:'entities', path:'/cards', element:{type:'tile'}, filter:{include:[{label}],exclude:[{state:'off'}]}}, hass);
          const rowsResult = api.applyEntitiesSpark({type:'custom:fold-entity-row',entities:[{type:'divider'}]}, {type:'entities', path:'/entities', filter:{include:[{entity_id:'light.bed_light'}, {entity_id:'light.ceiling_lights'}, {entity_id:'sensor.uix_indoor_temperature'}]}, sort:[{method:'domain',divider:true}, {method:'entity_id'}]}, hass);
          const sectionsResult = api.applyEntitiesSpark({type:'entities',entities:[{type:'divider'}]}, {type:'entities', path:'/entities', entities:['sensor.uix_indoor_temperature','light.bed_light'], sort:[{method:'domain',divider:true,section:true,label:[{type:'text',text:'Group'},'entity']}]}, hass);
          const nestedTargetResult = api.applyEntitiesSpark({sections:[{cards:[]}]}, {type:'entities',path:'/sections/0/cards',element:{type:'tile',target:{entities:[{}]}},entity_path:'/target/entities/0/entity_id',entities:['light.bed_light']}, hass);
          let elementRowsError;
          try {api.applyEntitiesSpark({type:'grid',cards:[]},{type:'entities',path:'/cards',element:{type:'tile'},entities:['light.bed_light'],sort:{method:'domain',section:true}},hass);} catch(e) {elementRowsError=e.message;}
          return {maintenance,maintenanceResult,gridResult,rowsResult,sectionsResult,nestedTargetResult,elementRowsError};
        }""", label)
        assert result['maintenance'] == {'type': 'home', 'maintenance_hidden_entities': ['sensor.keep_visible_elsewhere']}
        assert result['maintenanceResult']['maintenance_hidden_entities'] == ['sensor.keep_visible_elsewhere', 'browser_mod.uix_kiosk']
        assert result['gridResult']['cards'] == [{'type': 'tile', 'entity': 'light.bed_light'}]
        assert result['rowsResult']['entities'] == ['light.bed_light', 'light.ceiling_lights', {'type': 'divider'}, 'sensor.uix_indoor_temperature']
        assert result['sectionsResult']['entities'] == [{'type': 'section', 'label': 'Group Bed Light'}, 'light.bed_light', {'type': 'section', 'label': 'Group Indoor temperature'}, 'sensor.uix_indoor_temperature']
        assert result['nestedTargetResult']['sections'][0]['cards'] == [{'type': 'tile', 'target': {'entities': [{'entity_id': 'light.bed_light'}]}}]
        assert 'cannot use element' in result['elementRowsError']
    finally:
        page.evaluate("""async () => {
          const t=window.generatedEntitiesTest;
          if (!t) return;
          for (const entry of t.originals) await t.hass.callWS({type:'config/entity_registry/update', entity_id:entry.entity_id, labels:entry.labels ?? []});
          if (t.label) await t.hass.callWS({type:'config/label_registry/delete', label_id:t.label.label_id});
        }""")
        for entity in entities:
            ha.api('DELETE', f'states/{entity}')
        for entity, state in originals.items():
            if state in ('on', 'off'):
                ha.api('POST', f'services/light/turn_{state}', json={'entity_id': entity})


def test_entity_spark_metadata_and_signature_follow_real_registry(ha, entity_transform_page):
    page = entity_transform_page
    group = 'group.uix_selection_office'
    extra = 'sensor.uix_unrelated_signature'
    try:
        assert ha.api('POST', f'states/{group}', json={'state': 'on', 'attributes': {'entity_id': ['light.bed_light']}}).ok
        info = page.evaluate("""async () => {
          const hass = document.querySelector('home-assistant').hass;
          const entity = await hass.callWS({type:'config/entity_registry/get', entity_id:'light.bed_light'});
          const device = hass.devices[entity.device_id];
          window.deviceSelectionTest = {hass, entity, device};
          await hass.callWS({type:'config/device_registry/update', device_id:device.id, name_by_user:'UIX Office desk', area_id:null});
          await hass.callWS({type:'config/entity_registry/update', entity_id:entity.entity_id, area_id:null});
          return {device:device.id, originalName:device.name};
        }""")
        page.wait_for_function("device => {const h=document.querySelector('home-assistant').hass; return h.states['group.uix_selection_office'] && h.devices[device]?.name_by_user === 'UIX Office desk' && h.entities['light.bed_light'].area_id == null;}", arg=info['device'], timeout=15000)
        result = page.evaluate("""() => {
          const api = UixEntitySelectionTest;
          const hass = document.querySelector('home-assistant').hass;
          const id = 'light.bed_light';
          const device = hass.devices[hass.entities[id].device_id];
          const select = filter => api.selectEntities({type:'entities', path:'/entities', filter:{include:[{entity_id:id,...filter}]}},hass).ids;
          const spark = {type:'entities',path:'/entities',filter:{include:[{entity_id:id}]}};
          window.deviceSelectionTest.hassBefore = hass;
          window.deviceSelectionTest.spark = spark;
          let groupOwnKeys = 0;
          const tracked = Object.create(hass);
          Object.defineProperty(tracked, 'states', {value:new Proxy(hass.states,{ownKeys(target) {groupOwnKeys++; return Reflect.ownKeys(target);}})});
          const grouped = api.selectEntities({type:'entities',path:'/entities',filter:{include:[{group:'group.uix_selection_office'}]}},tracked);
          let dividerError;
          try { api.entitiesSparkEntries({type:'entities',path:'/entities',element:{type:'tile'},sort:{method:'domain',divider:true},filter:{include:[{entity_id:id}]}},hass); } catch(e) {dividerError=e.message;}
          return {wildcardArea:select({area:'*'}), renamedDevice:select({device:'UIX Office desk'}), originalDevice:select({device:device.name}),
            deviceId:select({device:device.id}), groupMembers:select({group:'group.uix_selection_office'}), grouped, groupOwnKeys, dividerError,
            integrationHidden:select({hidden_by:'integration'})};
        }""")
        assert result == {'wildcardArea': [], 'renamedDevice': ['light.bed_light'], 'originalDevice': ['light.bed_light'],
                          'deviceId': ['light.bed_light'], 'groupMembers': ['light.bed_light'],
                          'grouped': {'ids': ['light.bed_light'], 'included': ['light.bed_light'], 'excluded': [], 'counts': [1]},
                          'groupOwnKeys': 1, 'dividerError': 'uix-forge: entities Spark divider or section sorting cannot use element', 'integrationHidden': []}
        assert ha.api('POST', f'states/{extra}', json={'state':'on'}).ok
        page.wait_for_function("id => !!document.querySelector('home-assistant').hass.states[id]", arg=extra, timeout=15000)
        assert page.evaluate("""() => {
          const t=window.deviceSelectionTest, api=UixEntitySelectionTest;
          return api.entitiesSparkSignature([t.spark],t.hassBefore) === api.entitiesSparkSignature([t.spark],document.querySelector('home-assistant').hass);
        }""") is True
    finally:
        page.evaluate("""async () => { const t=window.deviceSelectionTest; if (!t) return;
          await t.hass.callWS({type:'config/device_registry/update',device_id:t.device.id,name_by_user:t.device.name_by_user,area_id:t.device.area_id});
          await t.hass.callWS({type:'config/entity_registry/update',entity_id:t.entity.entity_id,area_id:t.entity.area_id});
        }""")
        ha.api('DELETE', f'states/{group}')
        ha.api('DELETE', f'states/{extra}')
