"""Config Spark transformations in the Home Assistant browser."""

import subprocess
from pathlib import Path

import pytest


ROOT = Path(__file__).resolve().parents[2]


@pytest.fixture
def config_transforms(ha_page, ha_url, ha_lovelace_url_path):
    script = subprocess.check_output([
        str(ROOT / "node_modules" / ".bin" / "esbuild"), "tests/fixtures/forge-config-transforms.ts",
        "--bundle", "--platform=browser", "--format=iife", "--global-name=UixConfigTransforms",
    ], cwd=ROOT, text=True)
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    ha_page.add_script_tag(content=script)
    return ha_page


def test_config_spark_applies_ordered_patches_without_mutating_source(config_transforms):
    source = {"sections": [{"type": "grid", "cards": [{"type": "home-summary", "summary": "favorites"}]}], "title": "Base"}
    patches = [
        {"op": "append", "select": {"in": "/sections", "match": {"cards": {"$contains": [{"type": "home-summary", "summary": "favorites"}]}}, "path": "/cards"}, "value": {"type": "tile", "entity": "light.kitchen", "name": "Kitchen"}},
        {"op": "insert_after", "select": {"in": "/sections", "match": {"type": "grid"}}, "value": {"type": "grid", "cards": []}},
        {"op": "replace", "select": {"in": "/sections", "match": {"cards": {"$contains": [{"entity": "light.kitchen"}]}}, "path": "/cards/1/entity"}, "value": "light.dining_room"},
        {"op": "remove", "select": {"in": "/sections", "match": {"cards": {"$contains": [{"entity": "light.dining_room"}]}}, "path": "/cards/1/name"}},
        {"op": "merge", "path": "", "value": {"title": "Kitchen"}},
    ]
    result = config_transforms.evaluate("""({source, patches}) => {
      const transformed = UixConfigTransforms.applyConfigSparks(source, [{type: 'config', patches}]);
      let ambiguous;
      try { UixConfigTransforms.applyConfigPatches({sections: [{}, {}]}, [{op: 'remove', select: {in: '/sections', match: {}}}]); }
      catch (error) { ambiguous = error.message; }
      return {source, transformed, ambiguous};
    }""", {"source": source, "patches": patches})
    assert result["source"] == source
    assert result["transformed"] == {"sections": [{"type": "grid", "cards": [
        {"type": "home-summary", "summary": "favorites"}, {"type": "tile", "entity": "light.dining_room"},
    ]}, {"type": "grid", "cards": []}], "title": "Kitchen"}
    assert "exactly one" in result["ambiguous"]


def test_config_spark_matching_and_copying_are_safe(config_transforms):
    result = config_transforms.evaluate("""() => {
      const apply = UixConfigTransforms.applyConfigPatches;
      const selected = apply({sections: [{cards: [{type: 'tile', entity: 'light.kitchen'}, {type: 'tile', entity: 'light.bedroom'}]}]},
        [{op: 'append', select: {in: '/sections', match: {cards: {$contains: [{type: 'tile'}, {entity: 'light.kitchen'}]}}, path: '/cards'}, value: {type: 'tile', entity: 'light.selected'}}]);
      let duplicate;
      try { apply({cards: [{type: 'tile'}]}, [{op: 'remove', select: {in: '/cards', match: {$contains: [{type: 'tile'}, {type: 'tile'}]}}}]); }
      catch (error) { duplicate = error.message; }
      const polluted = apply({}, [{op: 'merge', path: '', value: JSON.parse('{"__proto__":{"uix_polluted":true}}')}]);
      return {selected, duplicate, pollutedOwn: Object.prototype.hasOwnProperty.call(polluted, '__proto__'), prototypePolluted: ({}).uix_polluted === true};
    }""")
    assert result["selected"]["sections"][0]["cards"][-1]["entity"] == "light.selected"
    assert "exactly one" in result["duplicate"]
    assert result["pollutedOwn"] is True
    assert result["prototypePolluted"] is False


def test_config_spark_wraps_a_generated_child_strategy(config_transforms):
    result = config_transforms.evaluate("""() => {
      const apply = UixConfigTransforms.applyConfigPatches;
      const sourceConfig = {views: [{path: 'overview', strategy: {type: 'home-overview', favorite_entities: ['light.kitchen'], home_panel: true}}, {path: 'areas-kitchen', strategy: {type: 'home-area', area: 'kitchen'}}]};
      const patch = {op: 'wrap_strategy', select: {in: '/views', match: {strategy: {type: 'home-overview'}}, path: '/strategy'}, value: {forge: {mold: 'strategy', sparks: [{type: 'config', patches: []}]}, element: {hide_suggested_entities: true}}};
      const wrapped = apply(sourceConfig, [patch]);
      let root, wrongMold, recursive;
      try { apply({type: 'home-overview'}, [{op: 'wrap_strategy', path: '', value: {forge: {mold: 'strategy'}}}]); } catch (error) { root = error.message; }
      try { apply({strategy: {type: 'home-overview'}}, [{op: 'wrap_strategy', path: '/strategy', value: {forge: {mold: 'card'}}}]); } catch (error) { wrongMold = error.message; }
      try { apply({strategy: {type: 'custom:uix-forge'}}, [{op: 'wrap_strategy', path: '/strategy', value: {forge: {mold: 'strategy'}}}]); } catch (error) { recursive = error.message; }
      return {sourceConfig, wrapped, root, wrongMold, recursive};
    }""")
    assert result["sourceConfig"] == {"views": [
        {"path": "overview", "strategy": {"type": "home-overview", "favorite_entities": ["light.kitchen"], "home_panel": True}},
        {"path": "areas-kitchen", "strategy": {"type": "home-area", "area": "kitchen"}},
    ]}
    assert result["wrapped"] == {"views": [
        {"path": "overview", "strategy": {"type": "custom:uix-forge", "forge": {"mold": "strategy", "sparks": [{"type": "config", "patches": []}]},
         "element": {"hide_suggested_entities": True}, "element_base": {"type": "home-overview", "favorite_entities": ["light.kitchen"], "home_panel": True}}},
        {"path": "areas-kitchen", "strategy": {"type": "home-area", "area": "kitchen"}},
    ]}
    assert "non-root strategy mapping" in result["root"]
    assert "forge.mold must be strategy" in result["wrongMold"]
    assert "cannot wrap custom:uix-forge" in result["recursive"]


def test_config_spark_wraps_generated_cards_in_every_cards_list(config_transforms):
    result = config_transforms.evaluate("""() => {
      const apply = UixConfigTransforms.applyConfigPatches;
      const sourceConfig = {sections: [{cards: [{type: 'home-summary', summary: 'maintenance'}, {type: 'home-summary', summary: 'light'}]}], sidebar: {sections: [{cards: [{type: 'home-summary', summary: 'maintenance'}]}]}};
      const patch = {op: 'wrap_card', all: 'cards', where: {type: 'home-summary', summary: 'maintenance'}, value: {forge: {mold: 'card', sparks: [{type: 'tooltip', selector: 'ha-card', content: 'Maintenance'}]}}};
      const wrapped = apply(sourceConfig, [patch]);
      const noMatch = apply({cards: [{type: 'tile'}]}, [{...patch, required: false}]);
      let wrongMold;
      try { apply({cards: [{type: 'home-summary', summary: 'maintenance'}]}, [{...patch, value: {forge: {mold: 'strategy'}}}]); } catch (error) { wrongMold = error.message; }
      return {sourceConfig, wrapped, noMatch, wrongMold};
    }""")
    assert result["sourceConfig"]["sections"][0]["cards"][0] == {"type": "home-summary", "summary": "maintenance"}
    main_cards = result["wrapped"]["sections"][0]["cards"]
    sidebar_cards = result["wrapped"]["sidebar"]["sections"][0]["cards"]
    assert main_cards[0] == {"type": "custom:uix-forge", "forge": {"mold": "card", "sparks": [{"type": "tooltip", "selector": "ha-card", "content": "Maintenance"}]}, "element_base": {"type": "home-summary", "summary": "maintenance"}}
    assert main_cards[1] == {"type": "home-summary", "summary": "light"}
    assert sidebar_cards[0]["element_base"] == {"type": "home-summary", "summary": "maintenance"}
    assert result["noMatch"] == {"cards": [{"type": "tile"}]}
    assert "forge.mold must be card" in result["wrongMold"]


def test_config_builder_strips_nested_marker_on_initial_assignment(config_transforms):
    result = config_transforms.evaluate("""async () => {
      const {UixForgeConfigBuilder, UIX_FORGE_NESTED_TEMPLATE_MARKER: marker} = UixConfigTransforms;
      const builder = new UixForgeConfigBuilder(() => {});
      builder.config = {plain: 'value', withMarker: `a${marker}b`, nested: {list: [`x${marker}y`, 'z']}};
      const opaque = new UixForgeConfigBuilder(() => {});
      opaque.config = {generated: '{{ forge_result }}'};
      const ready = opaque.configIsReady().then(() => true);
      opaque.nested = {keys: ['generated'], value: {content: "{{ states('sensor.kitchen') }}"}, opaque: true};
      return {config: builder._config, opaqueReady: await ready};
    }""")
    assert result["config"]["plain"] == "value"
    assert result["config"]["withMarker"] == "ab"
    assert result["config"]["nested"]["list"] == ["xy", "z"]
    assert result["opaqueReady"] is True


def test_layered_element_composition_preserves_base_and_disabled_source(config_transforms):
    result = config_transforms.evaluate("""() => {
      const base = {type: 'tile', name: '{{ card_owned_name }}', entities: ['light.base'], tap_action: {action: 'toggle', navigation_path: '/base', confirmation: {text: 'Base'}}, metadata: {retained: true}, uix: {style: {'ha-card': 'color: red;', '.base': 'display: block;'}, theme: 'base'}};
      const values = {entities: [], tap_action: {action: 'more-info', navigation_path: null, confirmation: {text: 'Override'}}, metadata: {generated: true}, new_branch: {item: true}, uix: {style: {'ha-card': 'color: blue;', '.overlay': 'opacity: 1;'}, theme: 'overlay'}};
      const result = UixConfigTransforms.composeLayeredElementConfig(base, values, [['tap_action', 'action'], ['new_branch']], new Set([JSON.stringify(['metadata'])]));
      return {result, base, values};
    }""")
    assert result["result"] == {
        "type": "tile", "name": "{{ card_owned_name }}", "entities": [],
        "tap_action": {"action": "toggle", "navigation_path": None, "confirmation": {"text": "Override"}},
        "metadata": {"generated": True},
        "uix": {"style": {"ha-card": "color: blue;", ".base": "display: block;", ".overlay": "opacity: 1;"}, "theme": "overlay"},
    }
    assert result["base"]["name"] == "{{ card_owned_name }}"
    assert result["values"]["tap_action"]["action"] == "more-info"


def test_foundry_sparks_not_duplicated(config_transforms):
    config_transforms.wait_for_function("() => !!customElements.get('uix-forge')", timeout=15000)
    result = config_transforms.evaluate("""() => {
      const {_resolveFoundryAnchor, _resolveFoundryConfig} = UixConfigTransforms;
      const foundries = {
        'cover-tile': {forge: {mold: 'card', sparks: [{type: 'button', icon: 'mdi:arrow-down'}, {type: 'button', icon: 'mdi:arrow-up'}]}, element: {type: 'tile'}},
        inherited_tile: {foundry: 'cover-tile'},
      };
      const config = {foundry: 'cover-tile', element: {entity: 'cover.test'}, element_base: {type: 'tile', entity: 'cover.test'}};
      const resolved = _resolveFoundryConfig(config, foundries);
      const forge = document.createElement('uix-forge');
      forge.config = config;
      const preparedOverlay = forge._prepareLayeredOverlay(resolved.element, resolved.elementBase, resolved.hasElementBase, resolved.foundryElementType, resolved.hasFoundryElementType);
      const foundryNativeBase = _resolveFoundryConfig({foundry: 'native-child'}, {'native-base': {forge: {mold: 'card'}, element_base: {type: 'markdown', content: "{{ states('sensor.title') }}"}}, 'native-child': {foundry: 'native-base'}});
      const globalNativeBase = _resolveFoundryConfig({forge: {mold: 'card'}}, {global: {element_base: {type: 'markdown', content: "{{ states('sensor.global_title') }}"}}});
      let foundryDisabledPathsError;
      try { _resolveFoundryConfig({foundry: 'invalid'}, {invalid: {element_disabled_paths: [['title']]}}); } catch (error) { foundryDisabledPathsError = error.message; }
      return JSON.parse(JSON.stringify({resolved, stub: customElements.get('uix-forge').getStubConfig(), preparedOverlay, foundryNativeBase, globalNativeBase, foundryDisabledPathsError,
        foundryAnchor: _resolveFoundryAnchor('inherited_tile', foundries), invalidFoundryAnchor: _resolveFoundryAnchor('invalid_type', {invalid_type: {element: {type: null}}})}));
    }""")
    resolved = result["resolved"]
    assert [spark["icon"] for spark in resolved["forge"]["sparks"]] == ["mdi:arrow-down", "mdi:arrow-up"]
    assert resolved["elementBase"] == {"type": "tile", "entity": "cover.test"}
    assert resolved["hasElementBase"] is True
    assert resolved["foundryElementType"] == "tile"
    assert resolved["hasFoundryElementType"] is True
    assert result["stub"] == {"type": "custom:uix-forge", "forge": {"mold": "card"}}
    assert result["preparedOverlay"] == {"entity": "cover.test"}
    assert result["foundryNativeBase"]["elementBase"] == {"type": "markdown", "content": "{{ states('sensor.title') }}"}
    assert result["foundryNativeBase"]["hasElementBase"] is True
    assert result["globalNativeBase"]["elementBase"] == {"type": "markdown", "content": "{{ states('sensor.global_title') }}"}
    assert result["globalNativeBase"]["hasElementBase"] is True
    assert result["foundryDisabledPathsError"] == "uix-forge: foundry 'invalid' cannot set element_disabled_paths"
    assert result["foundryAnchor"] == {"mold": "card", "type": "tile"}
    assert result["invalidFoundryAnchor"] == {"hasInvalidElementType": True}
    source = (ROOT / "src/forge/uix-forge.ts").read_text()
    assert "badge.type === UIX_FORGE_TYPE" in source and "type: UIX_FORGE_TYPE" in source


def test_global_mold_foundry_overrides_global_foundry(config_transforms):
    resolved = config_transforms.evaluate("""() => UixConfigTransforms._resolveFoundryConfig(
      {forge: {mold: 'card'}, element: {type: 'tile'}},
      {global: {forge: {uix: {style: {'.': 'global'}}}}, global_card: {forge: {uix: {style: {'.': 'global_card'}}}}}
    )""")
    assert resolved["forge"]["uix"]["style"]["."] == "global_card"
