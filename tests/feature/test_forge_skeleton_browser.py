"""Forge skeleton loading with Home Assistant template subscriptions."""

import pytest
from ha_testcontainer.visual.scenario_runner import clear_scenario, push_scenario


@pytest.mark.parametrize("mold", ["card", "badge", "badge_as_card", "row_as_card", "card_as_badge", "row_as_badge"])
@pytest.mark.parametrize("hidden", [False, True])
def test_forge_releases_skeleton_after_template_result(ha, ha_page, ha_url, ha_lovelace_url_path, mold, hidden):
    element = {"entity": "light.bed_light", "name": "{{ 'Ready' }}{#uix_skeleton_probe#}"}
    if mold in {"card", "card_as_badge"}:
        element["type"] = "tile"
    elif mold in {"badge", "badge_as_card"}:
        element["type"] = "entity"
    config = {"type": "custom:uix-forge", "forge": {"mold": mold, "hidden": hidden}, "element": element}
    scenario = {"id": "forge_skeleton_real", "view_path": "forge-skeleton-real"}
    if mold in {"badge", "card_as_badge", "row_as_badge"}:
        scenario["dashboard"] = {"views": [{"type": "sections", "path": "forge-skeleton-real", "title": "Skeleton", "badges": [config]}]}
    else:
        scenario["card"] = config
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
        ha_page.wait_for_function("() => window.uixCoordinator?.ready && document.querySelector('home-assistant')?.hass?.connection", timeout=15000)
        ha_page.evaluate("""() => {
          const connection = document.querySelector('home-assistant').hass.connection;
          const subscribe = connection.subscribeMessage.bind(connection);
          window.uixSkeletonPending = [];
          connection.subscribeMessage = (callback, message, ...args) => {
            if (message.type !== 'render_template' || !message.template?.includes('uix_skeleton_probe')) {
              return subscribe(callback, message, ...args);
            }
            return subscribe(result => window.uixSkeletonPending.push(() => callback(result)), message, ...args);
          };
          history.pushState(null, '', '/'+ window.location.pathname.split('/')[1] + '/forge-skeleton-real');
          window.dispatchEvent(new Event('location-changed'));
        }""")
        forge = ha_page.locator("uix-forge").first
        forge.wait_for(state="attached", timeout=15000)
        ha_page.wait_for_function("() => window.uixSkeletonPending.length > 0", timeout=15000)
        if mold == "card" and not hidden:
            lifecycle = forge.evaluate("""el => {
              const wrapper = el.parentElement;
              const before = wrapper._loadingSources.has(el);
              el.remove();
              const detached = wrapper._loadingSources.has(el);
              wrapper.append(el);
              const reconnected = wrapper._loadingSources.has(el);
              return {before, detached, reconnected};
            }""")
            assert lifecycle == {"before": True, "detached": False, "reconnected": True}
        assert forge.evaluate("el => el.isSkeletonLoading") is (not hidden)
        assert forge.evaluate("el => el.hidden") is hidden
        ha_page.evaluate("window.uixSkeletonPending.splice(0).forEach(release => release())")
        ha_page.wait_for_function("el => el.templatesReady && !el.isSkeletonLoading", arg=forge.element_handle(), timeout=15000)
        assert forge.evaluate("el => !!el.forgedElement") is True
        if mold == "card" and not hidden:
            ha_page.wait_for_function("el => !el.parentElement._loadingSources.has(el)", arg=forge.element_handle(), timeout=15000)
    finally:
        clear_scenario(ha, ha_lovelace_url_path)


@pytest.mark.parametrize(("grid", "expected"), [
    ({"rows": "3", "columns": "full"}, {"rows": 3, "columns": "full"}),
    ('{"rows":4,"columns":12}', {"rows": 4, "columns": 12}),
])
def test_forge_grid_options_reach_home_assistant(ha, ha_page, ha_url, ha_lovelace_url_path, grid, expected):
    scenario = {"id": "forge_grid_real", "view_path": "forge-grid-real", "card": {
        "type": "custom:uix-forge", "forge": {"mold": "card", "grid_options": grid},
        "element": {"type": "tile", "entity": "light.bed_light"},
    }}
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/{scenario['view_path']}")
        forge = ha_page.locator("uix-forge").first
        forge.wait_for(state="attached", timeout=15000)
        ha_page.wait_for_function("el => el.templatesReady", arg=forge.element_handle(), timeout=15000)
        assert forge.evaluate("el => el.getGridOptions()") == expected
    finally:
        clear_scenario(ha, ha_lovelace_url_path)


def test_invalid_forge_reconfiguration_does_not_leave_loading_skeleton(ha, ha_page, ha_url, ha_lovelace_url_path):
    scenario = {"id": "forge_error_real", "view_path": "forge-error-real", "card": {
        "type": "custom:uix-forge", "forge": {"mold": "card"},
        "element": {"type": "tile", "entity": "light.bed_light"},
    }}
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/{scenario['view_path']}")
        forge = ha_page.locator("uix-forge").first
        forge.wait_for(state="attached", timeout=15000)
        ha_page.wait_for_function("el => el.templatesReady", arg=forge.element_handle(), timeout=15000)
        result = forge.evaluate("""el => {
          try {
            el.setConfig({type: 'custom:uix-forge', forge: {mold: 'card', macros: 'invalid'}, element: {type: 'tile', entity: 'light.bed_light'}});
            return {error: null, hidden: el.hidden, loading: el.isSkeletonLoading};
          } catch (error) {
            return {error: error.message, hidden: el.hidden, loading: el.isSkeletonLoading};
          }
        }""")
        assert "macros must be an object" in result["error"]
        assert result["hidden"] is True
        assert result["loading"] is False
    finally:
        clear_scenario(ha, ha_lovelace_url_path)
