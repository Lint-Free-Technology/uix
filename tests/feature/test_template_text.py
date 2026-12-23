"""Template rendering for Forge strategies and Broker directives."""

import pytest
from ha_testcontainer.visual.scenario_runner import clear_scenario, goto_scenario, push_scenario

from test_broker_lock_migration import _registered_broker_file


@pytest.mark.parametrize("role", ["admin", "user"])
def test_forge_strategy_templates_for_each_role(ha, ha_scenario_page, ha_url, ha_lovelace_url_path, role):
    scenario = {
        "id": "strategy_template_roles",
        "view_path": "strategy-template-roles",
        "user": role,
        "dashboard": {"title": "Template strategy", "views": [{
            "path": "strategy-template-roles",
            "strategy": {"type": "custom:uix-forge", "forge": {"mold": "strategy"}, "element": {
                "title": "{{ 'Strategy' }}",
                "cards": "{{ [{'type': 'markdown', 'content': 'Strategy template result'}] }}",
            }},
        }]},
    }
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        with ha_scenario_page(scenario) as page:
            goto_scenario(page, ha_url, ha_lovelace_url_path, scenario["view_path"])
            page.get_by_text("Strategy template result", exact=True).wait_for(timeout=15000)
    finally:
        clear_scenario(ha, ha_lovelace_url_path)


@pytest.mark.parametrize("role", ["admin", "user"])
def test_broker_template_for_each_role(ha, ha_scenario_page, ha_url, ha_lovelace_url_path, role):
    scenario = {"id": "broker_template_roles", "view_path": "broker-template-roles", "user": role,
                "card": {"type": "heading", "heading": "Broker template test"}}
    directives = [
        {"type": "template", "id": "first", "template": "{{ '1.00' }}", "cache": 5000},
        {"type": "template", "id": "second", "template": "Broker value {{ directive.first }}"},
        {"type": "text-content", "anchor": "$ div.panels-list div.wrapper ha-list-nav slot ha-list-item-button#sidebar-panel-home span.item-text", "content": "@second"},
    ]
    with _registered_broker_file(ha, directives):
        push_scenario(ha, ha_lovelace_url_path, scenario)
        try:
            with ha_scenario_page(scenario) as page:
                goto_scenario(page, ha_url, ha_lovelace_url_path, scenario["view_path"])
                page.get_by_text("Broker value 1", exact=True).wait_for(state="attached", timeout=15000)
        finally:
            clear_scenario(ha, ha_lovelace_url_path)
