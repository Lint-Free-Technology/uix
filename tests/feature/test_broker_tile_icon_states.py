"""Regression coverage for Broker tile-icon state subscriptions."""

import subprocess
import os
from pathlib import Path
from uuid import uuid4

import yaml
from ha_testcontainer.visual.scenario_runner import _write_config_file, clear_scenario, push_scenario


ROOT = Path(__file__).resolve().parent.parent.parent


def test_tile_icon_state_subscription_reparents_and_unsubscribes(ha_page, ha_url, ha_lovelace_url_path):
    fixture = subprocess.check_output([
        str(ROOT / "node_modules" / ".bin" / "esbuild"), "tests/fixtures/broker-tile-context.ts",
        "--bundle", "--platform=browser", "--format=iife", "--global-name=UixTileContext",
    ], cwd=ROOT, text=True)
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    ha_page.add_script_tag(content=fixture)
    ha_page.evaluate("""() => {
      const {ContextProvider, createContext, subscribeTileIconStates} = window.UixTileContext;
      const context = createContext('states');
      const outer = document.createElement('div');
      const inner = document.createElement('div');
      const icon = document.createElement('ha-tile-icon');
      outer.append(inner); inner.append(icon); document.body.append(outer);
      const oldProvider = new ContextProvider(outer, {context, initialValue: {value: 'old'}});
      window.testContext = {outer, inner, icon, oldProvider, context, values: []};
      window.testContext.stop = subscribeTileIconStates(icon, value => window.testContext.values.push(value.value));
    }""")
    assert ha_page.evaluate("window.testContext.values") == ["old"]
    assert ha_page.evaluate("window.testContext.oldProvider.subscriptions.size") == 1
    ha_page.evaluate("""() => {
      const test = window.testContext;
      test.newProvider = new window.UixTileContext.ContextProvider(test.inner, {context: test.context, initialValue: {value: 'new'}});
      test.newProvider.hostConnected();
    }""")
    assert ha_page.evaluate("window.testContext.values") == ["old", "new"]
    assert ha_page.evaluate("window.testContext.oldProvider.subscriptions.size") == 0
    assert ha_page.evaluate("window.testContext.newProvider.subscriptions.size") == 1
    ha_page.evaluate("""() => {
      const test = window.testContext;
      test.oldProvider.setValue({value: 'stale'});
      test.newProvider.setValue({value: 'updated'});
    }""")
    assert ha_page.evaluate("window.testContext.values") == ["old", "new", "updated"]
    ha_page.evaluate("window.testContext.stop()")
    assert ha_page.evaluate("window.testContext.newProvider.subscriptions.size") == 0
    ha_page.evaluate("window.testContext.newProvider.setValue({value: 'late'})")
    assert ha_page.evaluate("window.testContext.values") == ["old", "new", "updated"]
    ha_page.evaluate("window.testContext.outer.remove()")


def test_real_broker_icon_follows_entity_state_and_active_color(ha, ha_page, ha_url, ha_lovelace_url_path):
    path = f"uix_broker_tile_state_{uuid4().hex}.yaml"
    directives = [{"type": "tile-icon", "entity": "input_boolean.test_boolean", "color": "red",
                   "anchor": "$ div.panels-list div.wrapper ha-list-nav slot ha-list-item-button#sidebar-panel-home $ a#item div.content"}]
    content = yaml.safe_dump({"uix_broker": [{"realm": "browser", "listen": ["uix-broker-ready", "uix-update"],
                         "anchor": "&home-assistant $ home-assistant-main $ ha-sidebar", "directives": directives}]})
    _write_config_file(ha, {"path": path, "content": content})
    scenario = {"id": "broker_tile_state", "view_path": "broker-tile-state", "card": {"type": "heading", "heading": "Broker tile"}}
    added = False
    try:
        response = ha._ws_call({"id": 1, "type": "uix/add_broker_file", "file_path": path})
        assert response["success"], response
        added = True
        assert ha.api("POST", "services/input_boolean/turn_off", json={"entity_id": "input_boolean.test_boolean"}).ok
        push_scenario(ha, ha_lovelace_url_path, scenario)
        try:
            ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/{scenario['view_path']}")
            tile = ha_page.locator("ha-tile-icon[data-uix-broker-tile-icon]").first
            tile.wait_for(state="attached", timeout=15000)
            handle = tile.element_handle()
            ha_page.wait_for_function("el => el.querySelector('ha-state-icon')?.stateObj?.state === 'off'", arg=handle)
            assert tile.evaluate("el => el.style.getPropertyValue('--tile-icon-color')") == ""
            assert ha.api("POST", "services/input_boolean/turn_on", json={"entity_id": "input_boolean.test_boolean"}).ok
            ha_page.wait_for_function("el => el.querySelector('ha-state-icon')?.stateObj?.state === 'on' && el.style.getPropertyValue('--tile-icon-color')", arg=handle)
            assert tile.evaluate("el => el.style.getPropertyValue('--tile-icon-color')") == "var(--red-color)"
            assert ha.api("POST", "states/input_boolean.test_boolean", json={"state": "unavailable", "attributes": {}}).ok
            ha_page.wait_for_function("el => el.querySelector('ha-state-icon')?.stateObj?.state === 'unavailable' && !el.style.getPropertyValue('--tile-icon-color')", arg=handle)
            assert ha.api("POST", "services/input_boolean/turn_off", json={"entity_id": "input_boolean.test_boolean"}).ok
            ha_page.wait_for_function("el => el.querySelector('ha-state-icon')?.stateObj?.state === 'off' && !el.style.getPropertyValue('--tile-icon-color')", arg=handle)
            assert ha.api("DELETE", "states/input_boolean.test_boolean").ok
            ha_page.wait_for_function("el => !el.querySelector('ha-state-icon')?.stateObj && !el.style.getPropertyValue('--tile-icon-color')", arg=handle)
        finally:
            clear_scenario(ha, ha_lovelace_url_path)
    finally:
        if added:
            assert ha._ws_call({"id": 1, "type": "uix/remove_broker_file", "file_path": path})["success"]
        if hasattr(ha, "get_wrapped_container"):
            assert ha.get_wrapped_container().exec_run(["rm", f"/config/{path}"]).exit_code == 0
        else:
            (Path(os.environ["HA_CONFIG_DIR"]) / path).unlink(missing_ok=True)
        ha.api("POST", "services/input_boolean/turn_off", json={"entity_id": "input_boolean.test_boolean"})
