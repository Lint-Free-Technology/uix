from __future__ import annotations

import subprocess

from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parent.parent.parent
FORGE_TYPES_TS = REPO_ROOT / "src" / "forge" / "uix-forge-types.ts"
FORGE_TS = REPO_ROOT / "src" / "forge" / "uix-forge.ts"
FORGE_EDITOR_TS = REPO_ROOT / "src" / "forge" / "uix-forge-editor.ts"
MAP_SPARK_TS = REPO_ROOT / "src" / "forge" / "sparks" / "uix-spark-map.ts"
CARD_EDITOR_PATCH_TS = REPO_ROOT / "src" / "patch" / "hui-card-element-editor.ts"
BADGE_EDITOR_PATCH_TS = REPO_ROOT / "src" / "patch" / "hui-badge-element-editor.ts"
BADGE_PICKER_PATCH_TS = REPO_ROOT / "src" / "patch" / "hui-badge-picker.ts"
BLANK_BADGE_TS = REPO_ROOT / "src" / "cards" / "uix-forge-blank-badge.ts"
CONFIG_TRANSFORM_TS = REPO_ROOT / "src" / "forge" / "config-transform.ts"
ENTITIES_TRANSFORM_TS = REPO_ROOT / "src" / "forge" / "entities-transform.ts"
FORGE_STRATEGY_TS = REPO_ROOT / "src" / "forge" / "uix-forge-strategy.ts"
ENSURE_ELEMENT_TS = REPO_ROOT / "src" / "helpers" / "dom" / "ensure-element.ts"


def test_map_spark_editor_options_exclude_map_card_fields() -> None:
    source = MAP_SPARK_TS.read_text()
    options = source.split("static readonly editorOptions = ", 1)[1].split(";", 1)[0]
    assert '"show_all"' not in options
    assert '"entities"' not in options


def test_blank_badge_uses_ha_badge_and_empty_guidance() -> None:
    source = BLANK_BADGE_TS.read_text()
    forge_source = FORGE_TS.read_text()
    spark_source = MAP_SPARK_TS.parent / "uix-spark-base.ts"

    assert '<ha-badge' in source
    assert '.iconOnly=${Boolean(icon && !label && !hasSparks)}' in source
    assert '.label=${emptyLabel}' in source
    assert '<div class="content"></div>' in source
    assert 'uix-forge-blank-badge. Add element.icon, element.label or forge.sparks.' in source
    assert '"custom:uix-forge-blank-badge": "uix-forge-blank-badge $ div.content"' in spark_source.read_text()
    assert 'elementConfig.type = "custom:uix-forge-blank-badge";' in forge_source
    assert 'elementConfig.has_sparks = true;' in forge_source
    assert 'return this.forgedElementConfig ?? { type: "custom:uix-forge-blank-badge" };' in forge_source


def test_editor_treats_blank_badges_as_unselected_native_elements() -> None:
    source = FORGE_EDITOR_TS.read_text()

    assert '"custom:uix-forge-blank-badge"' in source
    assert '.includes(this._config?.element_base?.type)' in source


def test_template_editor_updates_explicitly_without_a_cancel_action() -> None:
    source = FORGE_EDITOR_TS.read_text()

    assert '>Apply</ha-button>' in source
    assert 'Apply & exit' in source
    assert '>Exit</ha-button>' in source
    assert 'title: "Are you sure?"' in source
    assert 'this._confirmDestructive("There are unapplied changes", "Exit")' in source
    assert 'destructive: true' in source
    assert 'Made a mistake? Use editor undo/redo toolbar buttons and Apply.' in source
    assert 'this._confirmDestructive(`Remove ${path.join(".")}`, "Remove")' in source
    assert 'this._confirmDestructive(`Remove ${key}`, "Remove")' in source
    assert 'this._confirmDestructive(`Remove ${label}`, "Remove")' in source
    assert '_navigateWithUnappliedEdits' in source
    assert '"Unapplied edits exist on this tab which will be lost.", "Continue"' in source
    assert '_cancelTemplateEditor' not in source
    assert '_previewTemplateDraft' not in source


def test_forge_editor_has_separate_macro_and_billet_forms() -> None:
    source = FORGE_EDITOR_TS.read_text()

    assert 'type ForgeUiTab = "general" | "billets" | "macros" | "sparks";' in source
    assert 'panel="billets"' in source
    assert 'panel="macros"' in source
    assert 'MACRO_PARAMS_SELECTOR' in source
    assert 'label="Parameters"' in source
    assert 'label="Returns"' in source
    assert 'Foundry billets' in source
    assert 'Foundry macros' in source
    assert 'this._confirmDestructive(`Remove ${name}`, "Remove")' in source


def test_forge_editor_billet_name_picker_offers_selected_foundry_billets() -> None:
    source = FORGE_EDITOR_TS.read_text()

    assert 'private _billetNameOptions(currentName?: string)' in source
    assert 'this._resolvedSelectedFoundryConfig()?.forge?.billets' in source
    assert 'custom_value: true, mode: "dropdown"' in source
    assert 'options: this._billetNameOptions(draft.name)' in source
    assert 'const name = event.detail?.value?.name ?? event.detail?.value;' in source
    assert 'this._forgeEntryDraft.name = name;\n      this.requestUpdate();' in source
    assert '<ha-form class="forge-entry-value"' in source


def test_forge_editor_preserves_scalar_and_macro_override_source() -> None:
    source = FORGE_EDITOR_TS.read_text()

    assert 'typeof value === "string" ? JSON.stringify(value) : String(value)' in source
    assert 'returnsExplicit: Object.prototype.hasOwnProperty.call(value ?? {}, "returns")' in source
    assert 'paramsExplicit: Object.prototype.hasOwnProperty.call(value ?? {}, "params")' in source
    assert '...(macro.paramsExplicit ? { params } : {})' in source
    assert '...(macro.returnsExplicit ? { returns: macro.returns } : {})' in source


def test_forge_editor_guards_non_nullable_spark_options_and_restores_tabs() -> None:
    source = FORGE_EDITOR_TS.read_text()

    assert 'tooltip: ["open"]' in source
    assert 'if (!this._sparkOptionAllowsNull()) return;' in source
    assert 'item.id !== "uix-forge-spark-set-null"' in source
    assert 'import { live } from "lit/directives/live.js";' in source
    assert '.active=${live(this._tab === "native")}' in source
    assert '.active=${live(this._forgeUiTab === "general")}' in source
    assert '.active=${live(index === selected)}' in source


def test_forge_editor_reconciles_disabled_paths_when_adding_element_source() -> None:
    source = FORGE_EDITOR_TS.read_text()

    assert 'private _activeOverlayPath(path: string[], value: any)' in source
    assert 'const next = this._activeOverlayPath(this._editingPath, this._templateDraft);' in source
    assert 'const next = this._activeOverlayPath(path, nativeValue);' in source


def test_forge_editor_keeps_raw_yaml_and_propagates_structural_errors() -> None:
    source = FORGE_EDITOR_TS.read_text()
    card_patch = CARD_EDITOR_PATCH_TS.read_text()
    badge_patch = BADGE_EDITOR_PATCH_TS.read_text()

    assert 'import { keyed } from "lit/directives/keyed.js";' in source
    assert '.defaultValue=${this._forgeValue}' in source
    assert '.autoUpdate=${false}' in source
    assert 'keyed(`forge-${this._sourceRevision}`' in source
    assert 'keyed(`${layer}-${this._sourceRevision}`' in source
    assert 'public get hasError(): boolean' in source
    assert 'this._forgeYamlInvalid || Boolean(this._uixStylingError)' in source
    assert 'if (detail.error)' in source
    assert 'patch_getter(cls.prototype, "hasError"' in card_patch
    assert 'patch_getter(cls.prototype, "hasError"' in badge_patch


def test_forge_editor_preserves_unrepresented_and_optional_source() -> None:
    source = FORGE_EDITOR_TS.read_text()

    assert 'this._templateDraft = value ?? "";' in source
    assert 'template = template ?? ""' in source
    assert 'value = value ?? ""' in source
    assert 'private _hiddenOptionValue(value: any)' in source
    assert 'if (value === "true") return true;' in source
    assert 'if (isMapping(forge.grid_options) || hasGridEdit)' in source
    assert 'forge.sparks !== undefined && !Array.isArray(forge.sparks)' in source
    assert 'hasDefault?: boolean;' in source
    assert 'param.hasDefault ? { name: paramName, default: param.default } : paramName' in source
    assert 'if (!isConcreteElementType(candidate.type))' in source
    assert 'this._reconcileDisabledPaths(next)' in source


def test_forge_editor_confirms_destructive_spark_source_conversions() -> None:
    source = FORGE_EDITOR_TS.read_text()

    assert 'private _requestSparkObjectConversion(): void' in source
    assert 'private _requestSparkNullConversion(): void' in source
    assert 'action: () => this._requestSparkObjectConversion()' in source
    assert 'action: () => this._requestSparkNullConversion()' in source
    assert 'This discards the local source draft. Cancel keeps editing it.' in source


def test_forge_editor_foundry_selection_respects_native_compatibility(ha_page, ha_url):
    script = subprocess.check_output([
        str(REPO_ROOT / 'node_modules/.bin/esbuild'), 'tests/fixtures/forge-editor-scenarios.ts',
        '--bundle', '--platform=browser', '--format=iife', '--global-name=UixEditorRegression',
    ], cwd=REPO_ROOT, text=True)
    ha_page.goto(f'{ha_url}/home')
    ha_page.wait_for_function("() => window.uixCoordinator?.ready && !!document.querySelector('home-assistant')?.hass?.user && !!customElements.get('uix-forge-editor')", timeout=15000)
    ha_page.add_script_tag(content=script)
    result = ha_page.evaluate('source => UixEditorRegression.inspectForgeEditor(source)', FORGE_EDITOR_TS.read_text())
    assert {option["name"]: option["compatible"] for option in result["options"]} == {
        "card_tile_base": True,
        "compatible": True,
        "unconstrained": True,
        "wrong_mold": False,
        "wrong_type": False,
        "dynamic_type": False,
        "invalid_type": False,
        "foundry_native_base": False,
    }
    assert [option["name"] for option in result["options"]] == [
        "card_tile_base",
        "compatible",
        "unconstrained",
        "wrong_type",
        "dynamic_type",
        "foundry_native_base",
        "invalid_type",
        "wrong_mold",
    ]
    dynamic_option = next(option for option in result["options"] if option["name"] == "dynamic_type")
    invalid_type_option = next(option for option in result["options"] if option["name"] == "invalid_type")
    foundry_native_base_option = next(option for option in result["options"] if option["name"] == "foundry_native_base")
    assert dynamic_option["dynamicType"] is True
    assert dynamic_option["selectable"] is False
    assert invalid_type_option["invalidType"] is True
    assert invalid_type_option["selectable"] is False
    assert foundry_native_base_option["foundryElementBase"] is True
    assert foundry_native_base_option["selectable"] is False
    assert result["dynamicSelectionBlocked"] is True
    assert result["invalidSelectionBlocked"] is True
    assert result["brokenFoundrySafe"] is True
    assert result["brokenFoundryVisual"] is False
    assert "sparks" not in result["emptySparksExport"]["forge"]
    assert result["pending"] == "wrong_type"
    assert result["hasPicker"] is True
    assert result["hasRowRenderer"] is True
    assert result["hasButtonRows"] is True
    assert result["hasReadOnlyResolvedEditor"] is True
    assert result["hasGlobalForgeEntityPanel"] is True
    assert result["hasFoundryInUseNotice"] is True
    assert result["hasWarningContinue"] is True

    assert result["usesGlobalForgeEntity"] is True
    assert result["sparkUpdates"] >= 1
    assert result["sparkDraft"] is None
    assert result["tooltipOpen"] is False
    assert result["sparkMode"] == "ui"
    assert "Apply & exit or Exit" in result["sparkModeError"]
    assert result["finalSparkConfig"]["forge"]["sparks"] == [{"type": "tooltip"}]
    assert result["invalidSparkDraft"] == "[200"
    assert result["invalidSparkValid"] is False
    assert result["emptyTemplateValid"] is True
    assert result["stylingError"] == {"layer": "native", "message": "UIX styling must be a YAML mapping."}
    assert result["cancelTemplateConfig"]["element"]["name"] == "Updated"
    assert result["templateUpdateStaysOpen"] is True
    assert result["templateUpdated"] is True
    assert result["globalAnchorInitiallyLocked"] is False
    assert result["globalAnchorConvertible"] is False
    assert "incompatible" in result["globalAnchorError"]
    assert result["malformedElementVisual"] is False
    assert result["malformedLayeredVisual"] is False
    assert result["invalidFoundryVisual"] is False
    assert result["dynamicFoundryVisual"] is False
    assert result["mismatchedFoundryVisual"] is False
    assert result["dynamicNativeVisual"] is False
    assert result["dynamicNativeDirectVisual"] is False
    assert result["hasFoundryTransitionValidation"] is True
    assert result["unanchoredEmits"] == 0
    assert result["disabledPathsAfterLocalEdit"] == [["name"]]
    assert result["orphanDisabledConfig"].get("element_disabled_paths") is None
    assert result["unsafeTemplatePathBlocked"] is True
    assert result["hasMalformedSparkFallback"] is True
    assert result["topLevelShortcutConvertible"] is False
    assert result["elementShortcutConvertible"] is False
    assert result["dotPathPickerValue"].startswith("__uix_path__:")
    assert result["dotPathConfig"]["element"] == {"variables": {"room.label": "Kitchen"}}
    assert result["entityConfig"] == {
        "type": "custom:uix-forge",
        "forge": {"mold": "card", "hidden": "{{ config.entity }}"},
        "entity": "light.kitchen",
    }
    assert result["resolvedFoundry"] == {
        "forge": {"mold": "card"},
        "element": {"type": "tile", "name": "Foundry name"},
    }
    assert result["exportedFoundry"] == {
        "foundry": "wrong_type",
        "forge": {"mold": "card"},
        "element_base": {"type": "markdown"},
        "element": {"name": "Kitchen"},
    }
    assert result["anchoredConfig"] == {
        "type": "custom:uix-forge",
        "forge": {"mold": "card"},
        "foundry": "compatible",
        "element_base": {"type": "tile"},
    }
    assert result["nativeTypeLocked"] is True
    assert result["emitted"] == [
        {
            "type": "custom:uix-forge",
            "forge": {"mold": "card"},
            "element_base": {"type": "tile", "entity": "light.kitchen"},
            "element": {"name": "Kitchen"},
            "foundry": "compatible",
        },
        {
            "type": "custom:uix-forge",
            "forge": {"mold": "card"},
            "element_base": {"type": "tile", "entity": "light.kitchen"},
            "element": {"name": "Kitchen"},
        },
        {
            "type": "custom:uix-forge",
            "forge": {"mold": "card"},
            "element": {"name": "Kitchen"},
            "foundry": "wrong_type",
            "element_base": {"type": "markdown"},
        },
    ]


def test_forge_editor_uses_text_export_tab() -> None:
    source = FORGE_EDITOR_TS.read_text()

    assert '<ha-tab-group-tab slot="nav" panel="export" .active=${live(this._tab === "export")}>Export</ha-tab-group-tab>' in source


def test_forge_general_exposes_grid_rows_and_columns_as_template_fields() -> None:
    source = FORGE_EDITOR_TS.read_text()

    assert '{ name: "grid_rows", label: "Grid rows", selector: { template: {} } }' in source
    assert '{ name: "grid_columns", label: "Grid columns", selector: { template: {} } }' in source
    assert 'generalData.grid_rows = String(forge.grid_options.rows)' in source
    assert 'generalData.grid_columns = String(forge.grid_options.columns)' in source
    assert 'return typeof parsed === "number" ? parsed : value;' in source


def test_forge_editor_foundry_picker_rows_use_dividers() -> None:
    source = FORGE_EDITOR_TS.read_text()

    assert ".borderTop=${index > 0}" in source


def test_tooltip_popup_styles_cover_old_and_new_web_awesome_part_names() -> None:
    source = (REPO_ROOT / "src" / "helpers" / "dom" / "ha-tooltip.ts").read_text()
    # Web Awesome 3.15 renamed base__popup to tooltip__popup; older Home Assistant still exposes base__popup.
    assert "wa-tooltip::part(tooltip__popup),\n  wa-tooltip::part(base__popup) {" in source
