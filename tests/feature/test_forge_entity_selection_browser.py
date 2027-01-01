"""Entity selection against Home Assistant's actual registries."""

import subprocess
from pathlib import Path
from uuid import uuid4


ROOT = Path(__file__).resolve().parents[2]


def test_registry_cache_shares_requests_and_observes_real_label_rename(ha_page, ha_url, ha_lovelace_url_path):
    script = subprocess.check_output([
        str(ROOT / 'node_modules/.bin/esbuild'), 'tests/fixtures/forge-entity-selection-browser.ts',
        '--bundle', '--platform=browser', '--format=iife', '--global-name=UixEntitySelectionTest',
    ], cwd=ROOT, text=True)
    ha_page.goto(f'{ha_url}/{ha_lovelace_url_path}')
    ha_page.wait_for_function("() => !!document.querySelector('home-assistant')?.hass?.connection", timeout=15000)
    ha_page.add_script_tag(content=script)
    name = 'UIX selection ' + uuid4().hex
    setup = ha_page.evaluate("""async name => {
      const hass = document.querySelector('home-assistant').hass;
      const label = await hass.callWS({type: 'config/label_registry/create', name});
      const original = await hass.callWS({type: 'config/entity_registry/get', entity_id: 'light.bed_light'});
      window.uixSelectionTest = {hass, label: label.label_id, original: original.labels ?? [], name};
      try {
        await hass.callWS({type: 'config/entity_registry/update', entity_id: 'light.bed_light', labels: [...new Set([...(original.labels ?? []), label.label_id])]});
      } catch (error) {
        await hass.callWS({type: 'config/label_registry/delete', label_id: label.label_id});
        throw error;
      }
      return {label: label.label_id};
    }""", name)
    try:
        ha_page.wait_for_function("id => document.querySelector('home-assistant').hass.entities?.['light.bed_light']?.labels?.includes(id)", arg=setup['label'], timeout=15000)
        before = ha_page.evaluate("""async () => {
          const t = window.uixSelectionTest;
          t.hass = document.querySelector('home-assistant').hass;
          const connection = t.hass.connection;
          t.originalSend = connection.sendMessagePromise;
          t.requests = [];
          connection.sendMessagePromise = function(message, ...args) {
            if (message.type === 'config/label_registry/list') t.requests.push(message.type);
            return t.originalSend.call(this, message, ...args);
          };
          t.spark = {type: 'entities', filter: {include: [{and: [{label: t.name}]}]}};
          t.kinds = UixEntitySelectionTest.selectionRegistryKinds([t.spark]);
          const beforeLabels = Object.hasOwn(t.hass, 'labels');
          await UixEntitySelectionTest.loadSelectionRegistries(t.hass, UixEntitySelectionTest.selectionRegistryKinds([{type:'entities', filter:{include:[{domain:'light'}]}}]));
          await Promise.all([UixEntitySelectionTest.loadSelectionRegistries(t.hass, t.kinds), UixEntitySelectionTest.loadSelectionRegistries(t.hass, t.kinds)]);
          t.updated = 0;
          t.stop = UixEntitySelectionTest.watchSelectionRegistries(t.hass, t.kinds, () => t.updated++);
          return {kinds: t.kinds, ids: UixEntitySelectionTest.selectEntities(t.spark, UixEntitySelectionTest.entitySelectionHass(t.hass)).ids,
            count: t.requests.length, unchanged: beforeLabels === Object.hasOwn(t.hass, 'labels')};
        }""")
        assert before == {'kinds': ['label'], 'ids': ['light.bed_light'], 'count': 1, 'unchanged': True}
        ha_page.evaluate("""async () => {
          const t = window.uixSelectionTest;
          await t.hass.callWS({type: 'config/label_registry/update', label_id: t.label, name: t.name + ' renamed'});
        }""")
        ha_page.wait_for_function("() => window.uixSelectionTest.updated > 0", timeout=15000)
        after = ha_page.evaluate("""() => {
          const t = window.uixSelectionTest;
          return {ids: UixEntitySelectionTest.selectEntities(t.spark, UixEntitySelectionTest.entitySelectionHass(t.hass)).ids, count: t.requests.length};
        }""")
        assert after == {'ids': [], 'count': 2}
    finally:
        ha_page.evaluate("""async () => {
          const t = window.uixSelectionTest;
          t.stop?.();
          if (t.originalSend) t.hass.connection.sendMessagePromise = t.originalSend;
          await t.hass.callWS({type: 'config/entity_registry/update', entity_id: 'light.bed_light', labels: t.original});
          await t.hass.callWS({type: 'config/label_registry/delete', label_id: t.label});
        }""")


def test_registry_loads_without_from_entries_and_preserves_special_keys(ha_page, ha_url, ha_lovelace_url_path):
    # HA normally generates label IDs, so append this unusual key to its real registry response.
    script = subprocess.check_output([
        str(ROOT / 'node_modules/.bin/esbuild'), 'tests/fixtures/forge-entity-selection-browser.ts',
        '--bundle', '--platform=browser', '--format=iife', '--global-name=UixEntitySelectionTest',
    ], cwd=ROOT, text=True)
    ha_page.goto(f'{ha_url}/{ha_lovelace_url_path}')
    ha_page.wait_for_function("() => !!document.querySelector('home-assistant')?.hass?.connection", timeout=15000)
    ha_page.add_script_tag(content=script)
    result = ha_page.evaluate("""async () => {
      const hass = document.querySelector('home-assistant').hass;
      const connection = hass.connection;
      const send = connection.sendMessagePromise;
      const fromEntries = Object.fromEntries;
      let actualEntity;
      connection.sendMessagePromise = async function(message, ...args) {
        const entries = await send.call(this, message, ...args);
        if (message.type === 'config/entity_registry/list') actualEntity = entries.find(entry => entry.entity_id === 'light.bed_light');
        if (message.type === 'config/label_registry/list') return [...entries, {label_id: '__proto__', name: 'Special label'}];
        return entries;
      };
      try {
        Object.fromEntries = undefined;
        await UixEntitySelectionTest.loadSelectionRegistries(hass, ['entity', 'label']);
        const {entity, label} = UixEntitySelectionTest.selectionRegistries(hass);
        return {entity: entity?.['light.bed_light'], expected: {config_entry_id: actualEntity.config_entry_id, hidden_by: actualEntity.hidden_by},
          label: label?.['__proto__'], ownsLabel: Object.prototype.hasOwnProperty.call(label, '__proto__'),
          normalPrototype: Object.getPrototypeOf(label) === Object.prototype};
      } finally {
        Object.fromEntries = fromEntries;
        connection.sendMessagePromise = send;
      }
    }""")
    assert result['entity'] == result['expected']
    assert result['label'] == {'name': 'Special label'}
    assert result['ownsLabel'] is True
    assert result['normalPrototype'] is True


def test_entity_filters_and_sort_against_home_assistant_states(ha, ha_page, ha_url, ha_lovelace_url_path):
    states = {
        'sensor.uix_probe_bed': ('8', {'friendly_name': 'Bedroom', 'flags': ['a', 'b']}),
        'sensor.uix_probe_hall': ('21', {}),
        'sensor.uix_probe_limit': ('20', {}),
        'sensor.uix_probe_other': ('unavailable', {}),
        'group.uix_probe_downstairs': ('on', {'entity_id': ['sensor.uix_probe_hall', 'group.uix_probe_house']}),
        'group.uix_probe_house': ('on', {'entity_id': ['sensor.uix_probe_bed', 'group.uix_probe_downstairs']}),
    }
    script = subprocess.check_output([
        str(ROOT / 'node_modules/.bin/esbuild'), 'tests/fixtures/forge-entity-selection-browser.ts',
        '--bundle', '--platform=browser', '--format=iife', '--global-name=UixEntitySelectionTest',
    ], cwd=ROOT, text=True)
    try:
        for entity_id, (state, attrs) in states.items():
            assert ha.api('POST', f'states/{entity_id}', json={'state': state, 'attributes': attrs}).ok
        ha_page.goto(f'{ha_url}/{ha_lovelace_url_path}')
        ha_page.wait_for_function("ids => { const states = document.querySelector('home-assistant')?.hass?.states; return !!states && ids.every(id => !!states[id]); }", arg=list(states), timeout=15000)
        ha_page.add_script_tag(content=script)
        result = ha_page.evaluate("""() => {
          const hass = document.querySelector('home-assistant').hass;
          const prefix = {entity_id: 'sensor.uix_probe_*'};
          const ids = filter => UixEntitySelectionTest.selectEntities({type:'entities', filter:{include:[filter]}}, hass, Date.now()).ids;
          const unavailable = hass.formatEntityState(hass.states['sensor.uix_probe_other']);
          return {
            nested: ids({group_expanded: {active_choice: 'group', group: 'group.uix_probe_house'}}),
            direct: ids({group: 'group.uix_probe_house'}),
            state: ids({...prefix, state: [{operator:'<', entity_id:'sensor.uix_probe_limit'}, '>= 8']}),
            translated: ids({...prefix, state_translated: unavailable}),
            attrs: ids({...prefix, attributes: {flags: '$$["a","b"]'}, last_updated: '< 2 m ago'}),
            page: UixEntitySelectionTest.entitiesSparkEntries({type:'entities', filter:{include:[prefix]}, sort:{method:'state', numeric:'nan_first', reverse:true, first:1, count:2}}, hass, Date.now()).entries,
          };
        }""")
        assert result == {
            'nested': ['sensor.uix_probe_bed', 'sensor.uix_probe_hall'],
            'direct': ['group.uix_probe_downstairs', 'sensor.uix_probe_bed'],
            'state': ['sensor.uix_probe_bed'],
            'translated': ['sensor.uix_probe_other'],
            'attrs': ['sensor.uix_probe_bed'],
            'page': ['sensor.uix_probe_hall', 'sensor.uix_probe_limit'],
        }
    finally:
        for entity_id in states:
            ha.api('DELETE', f'states/{entity_id}')



def test_entity_filters_use_real_device_area_floor_and_registry_metadata(ha_page, ha_url, ha_lovelace_url_path):
    script = subprocess.check_output([
        str(ROOT / 'node_modules/.bin/esbuild'), 'tests/fixtures/forge-entity-selection-browser.ts',
        '--bundle', '--platform=browser', '--format=iife', '--global-name=UixEntitySelectionTest',
    ], cwd=ROOT, text=True)
    ha_page.goto(f'{ha_url}/{ha_lovelace_url_path}')
    ha_page.wait_for_function("() => !!document.querySelector('home-assistant')?.hass?.entities", timeout=15000)
    ha_page.add_script_tag(content=script)
    name = 'UIX metadata ' + uuid4().hex
    try:
        setup = ha_page.evaluate("""async name => {
          const hass = document.querySelector('home-assistant').hass;
          const t = window.uixMetadataTest = {hass};
          t.entity = await hass.callWS({type: 'config/entity_registry/get', entity_id: 'light.bed_light'});
          t.device = hass.devices[t.entity.device_id];
          t.floor = await hass.callWS({type: 'config/floor_registry/create', name, level: 1});
          t.area = await hass.callWS({type: 'config/area_registry/create', name, floor_id: t.floor.floor_id});
          t.label = await hass.callWS({type: 'config/label_registry/create', name});
          await hass.callWS({type: 'config/device_registry/update', device_id: t.device.id, area_id: t.area.area_id,
            labels: [...new Set([...(t.device.labels ?? []), t.label.label_id])]});
          await hass.callWS({type: 'config/entity_registry/update', entity_id: t.entity.entity_id, hidden_by: 'user'});
          return {floor: t.floor.floor_id, area: t.area.area_id, label: t.label.label_id, device: t.device.id};
        }""", name)
        ha_page.wait_for_function("""t => {
          const hass = document.querySelector('home-assistant').hass;
          return hass.devices?.[t.device]?.area_id === t.area && hass.devices[t.device].labels?.includes(t.label)
            && hass.areas?.[t.area]?.floor_id === t.floor && hass.floors?.[t.floor]?.level === 1;
        }""", arg=setup, timeout=15000)
        result = ha_page.evaluate("""async () => {
          const t = window.uixMetadataTest;
          const hass = document.querySelector('home-assistant').hass;
          await UixEntitySelectionTest.loadSelectionRegistries(hass, ['entity', 'label']);
          const augmented = UixEntitySelectionTest.entitySelectionHass(hass);
          const id = t.entity.entity_id;
          const ids = filter => UixEntitySelectionTest.selectEntities({type:'entities', filter:{include:[filter]}}, augmented).ids;
          const byId = {entity_id: id};
          const example = Object.values(hass.entities).find(entry => hass.states[entry.entity_id] && hass.devices?.[entry.device_id]?.manufacturer && hass.devices[entry.device_id].model);
          const device = hass.devices[example.device_id];
          const metadata = ids({entity_id: example.entity_id, device_manufacturer: device.manufacturer, device_model: device.model});
          const registry = UixEntitySelectionTest.selectionRegistries(hass);
          // The user-facing registry API permits 'user' but not 'integration';
          // vary just that field to cover an integration-hidden registry entry.
          const alternate = UixEntitySelectionTest.entitySelectionHass(hass, {entity: {...registry.entity, [id]: {...registry.entity[id], hidden_by: 'integration'}}, label: registry.label});
          const integrationHidden = UixEntitySelectionTest.selectEntities({type:'entities', filter:{include:[{...byId, hidden_by: 'integration'}]}}, alternate).ids;
          return {floor: ids({...byId, level: '>= 1'}), deviceLabel: ids({...byId, label: t.label.label_id}),
            integration: ids({...byId, integration: t.entity.config_entry_id}), hidden: ids({...byId, hidden_by: 'user'}),
            manufacturer: {expected: example.entity_id, ids: metadata}, integrationHidden};
        }""")
        assert result['floor'] == ['light.bed_light']
        assert result['deviceLabel'] == ['light.bed_light']
        assert result['integration'] == ['light.bed_light']
        assert result['hidden'] == ['light.bed_light']
        assert result['integrationHidden'] == ['light.bed_light']
        assert result['manufacturer']['ids'] == [result['manufacturer']['expected']]
    finally:
        ha_page.evaluate("""async () => {
          const t = window.uixMetadataTest;
          if (!t) return;
          if (t.entity) await t.hass.callWS({type: 'config/entity_registry/update', entity_id: t.entity.entity_id, hidden_by: t.entity.hidden_by});
          if (t.device) await t.hass.callWS({type: 'config/device_registry/update', device_id: t.device.id, area_id: t.device.area_id, labels: t.device.labels ?? []});
          if (t.label) await t.hass.callWS({type: 'config/label_registry/delete', label_id: t.label.label_id});
          if (t.area) await t.hass.callWS({type: 'config/area_registry/delete', area_id: t.area.area_id});
          if (t.floor) await t.hass.callWS({type: 'config/floor_registry/delete', floor_id: t.floor.floor_id});
        }""")
