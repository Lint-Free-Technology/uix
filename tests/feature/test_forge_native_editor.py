"""Regression coverage for the embedded Forge native editor."""

from ha_testcontainer.visual.scenario_runner import clear_scenario, push_scenario
from playwright.sync_api import Page
import pytest


def test_forge_native_editor_dialog(ha, ha_page: Page, ha_url: str, ha_lovelace_url_path: str) -> None:
    scenario = {
        "id": "forge-editor",
        "view_path": "forge-editor",
        "card": {
            "type": "custom:uix-forge",
            "forge": {"mold": "card"},
            "element_base": {"type": "tile", "entity": "sun.sun"},
        },
    }
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/forge-editor")
        ha_page.locator("uix-forge").first.wait_for()
        ha_page.locator("hui-view").evaluate("el => el.dispatchEvent(new CustomEvent('ll-edit-card', { detail: { path: ['views', 0, 'sections', 0, 'cards', 0] }, bubbles: true, composed: true }))")
        ha_page.locator("hui-dialog-edit-card").wait_for(state="attached", timeout=10000)
        nested = ha_page.locator("uix-forge-editor hui-card-element-editor").first
        nested.wait_for(state="attached", timeout=15000)
        assert nested.evaluate("el => ({forge: el._isForgeCard(), host: el.getRootNode().host.localName, type: el.value.type})") == {"forge": True, "host": "uix-forge-editor", "type": "tile"}
        ha_page.locator("hui-dialog-edit-card ha-entity-picker ha-icon-button.clear").click(timeout=15000)
        dialog = ha_page.locator("hui-dialog-edit-card").element_handle()
        ha_page.wait_for_function("el => el._cardConfig.element_base.entity === undefined", arg=dialog, timeout=5000)
        ha_page.get_by_role("button", name="Save", exact=True).click()
        ha_page.locator("hui-dialog-edit-card ha-dialog").wait_for(state="hidden", timeout=10000)
        ha_page.locator("hui-view").evaluate("el => el.dispatchEvent(new CustomEvent('ll-edit-card', { detail: { path: ['views', 0, 'sections', 0, 'cards', 0] }, bubbles: true, composed: true }))")
        ha_page.locator("hui-dialog-edit-card ha-entity-picker").wait_for(state="attached", timeout=10000)
        assert ha_page.locator("hui-dialog-edit-card").evaluate("el => el._cardConfig.element_base.entity") is None
    finally:
        clear_scenario(ha, ha_lovelace_url_path)


def test_forge_badge_embedded_editor_is_identified(ha, ha_page, ha_url, ha_lovelace_url_path):
    scenario = {'id':'forge_badge_editor', 'view_path':'forge-badge-editor', 'dashboard':{'views':[{
        'type':'sections', 'path':'forge-badge-editor', 'title':'Forge badge editor',
        'badges':[{'type':'custom:uix-forge', 'forge':{'mold':'badge'}, 'element_base':{'type':'entity','entity':'light.bed_light'}}],
    }]}}
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/{scenario['view_path']}")
        ha_page.locator('hui-badge uix-forge').first.wait_for(state='attached', timeout=15000)
        ha_page.locator('hui-view').evaluate("""el => el.dispatchEvent(new CustomEvent('ll-edit-badge', {
          detail:{path:['views',0,'badges',0]}, bubbles:true, composed:true
        }))""")
        nested = ha_page.locator('uix-forge-editor hui-badge-element-editor').first
        nested.wait_for(state='attached', timeout=15000)
        ha_page.wait_for_function("el => !!el.value", arg=nested.element_handle(), timeout=15000)
        assert nested.evaluate("el => ({forge:el._isForgeBadge(), host:el.getRootNode().host.localName, type:el.value.type})") == {'forge':True, 'host':'uix-forge-editor', 'type':'entity'}
    finally:
        clear_scenario(ha, ha_lovelace_url_path)


@pytest.mark.parametrize('kind', ['UIX Forge', 'Entity'])
def test_real_badge_picker_preserves_source_and_selects_correct_mold(ha, ha_page, ha_url, ha_lovelace_url_path, kind):
    scenario = {'id':'badge_picker', 'view_path':'badge-picker', 'dashboard':{'views':[{'type':'sections','path':'badge-picker','title':'Badge picker','badges':[],'sections':[]}]}}
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}/badge-picker")
        ha_page.get_by_role('button', name='Open dashboard menu').click()
        ha_page.get_by_role('menuitem', name='Edit dashboard').click()
        ha_page.get_by_role('button', name='Add badge').click()
        ha_page.get_by_role('button', name='Browse all badges').click()
        picker = ha_page.locator('hui-badge-picker').first
        picker.wait_for(state='attached', timeout=15000)
        candidate = picker.locator('.badge').filter(has_text=kind)
        overlay = candidate.locator('.overlay')
        original = overlay.evaluate("el => { window.originalBadgePickerTarget = el; return JSON.parse(JSON.stringify(el.config)); }")
        if kind == 'UIX Forge':
            preview = candidate.locator('uix-forge').first
            ha_page.wait_for_function("el => !!el.config?.forge", arg=preview.element_handle(), timeout=15000)
            assert preview.evaluate('el => el.config.forge.mold') == 'badge'
            assert original == {'type':'custom:uix-forge', 'forge':{'mold':'card'}}
        overlay.click()
        dialog = ha_page.locator('hui-dialog-edit-badge').last
        dialog.wait_for(state='attached', timeout=15000)
        ha_page.wait_for_function("el => !!el._badgeConfig", arg=dialog.element_handle(), timeout=15000)
        picked = dialog.evaluate('el => el._badgeConfig')
        if kind == 'UIX Forge':
            assert picked == {'type':'custom:uix-forge', 'forge':{'mold':'badge'}}
        else:
            assert picked == original
        assert ha_page.evaluate('window.originalBadgePickerTarget.config') == original
    finally:
        clear_scenario(ha, ha_lovelace_url_path)
