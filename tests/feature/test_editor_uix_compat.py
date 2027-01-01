from ha_testcontainer.visual.scenario_runner import clear_scenario, push_scenario

def test_real_card_editor_preserves_uix_when_reordering_entities(ha, ha_page, ha_url, ha_lovelace_url_path):
    source = {
        "type": "entities", "title": "Before",
        "uix": {"style": "ha-card { color: red; }"},
        "card_mod": {"style": "ha-card { color: blue; }"},
        "entities": [
            {"entity": "light.bed_light", "uix": {"style": "color: red"}},
            {"entity": "light.ceiling_lights", "card_mod": {"style": "color: blue"}},
        ],
    }
    scenario = {"id": "editor_uix_compat", "view_path": "editor-uix-compat", "card": source}
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/{scenario['view_path']}")
        ha_page.locator("hui-entities-card").first.wait_for(timeout=15000)
        ha_page.locator("hui-view").evaluate("""el => el.dispatchEvent(new CustomEvent('ll-edit-card', {
          detail: {path: ['views', 0, 'sections', 0, 'cards', 0]}, bubbles: true, composed: true
        }))""")
        editor = ha_page.locator("hui-dialog-edit-card hui-card-element-editor").first
        editor.wait_for(state="attached", timeout=15000)
        ha_page.wait_for_function("el => el.value && el.value.type === 'entities'", arg=editor.element_handle())
        assert editor.evaluate("el => el._isForgeCard()") is False
        ha_page.wait_for_function("el => el._configElement && el._configElement._uixData", arg=editor.element_handle())
        editor_data = editor.evaluate("el => ({saved: el._configElement._uixData, original: el.value})")
        assert editor_data["saved"]["uix"] == source["uix"]
        assert editor_data["saved"]["card_mod"] == source["card_mod"]
        assert editor_data["original"]["uix"] == source["uix"]
        assert editor_data["original"]["card_mod"] == source["card_mod"]
        updated = editor.evaluate("""editor => {
          const changed = {type: 'entities', title: 'After', entities: [
            {entity: 'light.ceiling_lights'}, {entity: 'light.bed_light'}
          ]};
          editor._handleUIConfigChanged(new CustomEvent('config-changed', {detail: {config: changed}}));
          return changed;
        }""")
        assert updated["title"] == "After"
        assert updated["uix"] == source["uix"]
        assert updated["card_mod"] == source["card_mod"]
        assert updated["entities"][0]["card_mod"] == source["entities"][1]["card_mod"]
        assert updated["entities"][1]["uix"] == source["entities"][0]["uix"]
    finally:
        clear_scenario(ha, ha_lovelace_url_path)


def test_real_badge_editor_preserves_uix_when_config_changes(ha, ha_page, ha_url, ha_lovelace_url_path):
    source = {"type": "entity", "entity": "light.bed_light", "name": "Before",
              "uix": {"style": "ha-badge { color: red; }"}, "card_mod": {"style": "color: blue"}}
    scenario = {"id": "badge_editor_uix_compat", "view_path": "badge-editor-uix-compat",
                "dashboard": {"views": [{"type": "sections", "path": "badge-editor-uix-compat",
                                          "title": "Badge editor", "badges": [source]}]}}
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/{scenario['view_path']}")
        ha_page.locator("hui-badge").first.wait_for(timeout=15000)
        ha_page.locator("hui-view").evaluate("""el => el.dispatchEvent(new CustomEvent('ll-edit-badge', {
          detail: {path: ['views', 0, 'badges', 0]}, bubbles: true, composed: true
        }))""")
        editor = ha_page.locator("hui-dialog-edit-badge hui-badge-element-editor").first
        editor.wait_for(state="attached", timeout=15000)
        ha_page.wait_for_function("el => el.value && el.value.type === 'entity'", arg=editor.element_handle())
        assert editor.evaluate("el => el._isForgeBadge()") is False
        ha_page.wait_for_function("el => el._configElement && el._configElement._uixData", arg=editor.element_handle())
        editor_data = editor.evaluate("el => ({saved: el._configElement._uixData, original: el.value})")
        assert editor_data["saved"]["uix"] == source["uix"]
        assert editor_data["saved"]["card_mod"] == source["card_mod"]
        assert editor_data["original"]["uix"] == source["uix"]
        assert editor_data["original"]["card_mod"] == source["card_mod"]
        updated = editor.evaluate("""editor => {
          const changed = {type: 'entity', entity: 'light.bed_light', name: 'After'};
          editor._handleUIConfigChanged(new CustomEvent('config-changed', {detail: {config: changed}}));
          return changed;
        }""")
        assert updated["name"] == "After"
        assert updated["uix"] == source["uix"]
        assert updated["card_mod"] == source["card_mod"]
    finally:
        clear_scenario(ha, ha_lovelace_url_path)
