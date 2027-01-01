// The test intentionally exercises private editor methods through the registered custom element.
type ForgeEditorTestElement = HTMLElement & Record<string, any>;

function inspectForgeEditor(source) {
  var _a;
  const coordinator = (window as any).uixCoordinator;
  const originalFoundries = coordinator._foundries;
  coordinator._foundries = {
    card_tile_base: { forge: { mold: "card" }, element: { type: "tile", name: "Foundry name" } },
    compatible: { foundry: "card_tile_base" },
    wrong_type: { forge: { mold: "card" }, element: { type: "markdown" } },
    wrong_mold: { forge: { mold: "badge" } },
    unconstrained: { forge: {}, element: {} },
    dynamic_type: { forge: { mold: "card" }, element: { type: "{{ config.type }}" } },
    invalid_type: { forge: { mold: "card" }, element: { type: null } },
    foundry_native_base: { forge: { mold: "card" }, element_base: { type: "tile" } },
    broken: { foundry: "missing" }
  };
  const emitted = [];
  const makeEditor = () => {
    const editor = document.createElement("uix-forge-editor") as ForgeEditorTestElement;
    editor.hass = (document.querySelector("home-assistant") as any).hass;
    return editor;
  };
  try {
    const editor = makeEditor();
    editor.addEventListener("config-changed", (event) => emitted.push((event as CustomEvent).detail.config));
    editor.setConfig({ type: "custom:uix-forge", forge: { mold: "card" }, element_base: { type: "tile", entity: "light.kitchen" }, element: { name: "Kitchen" } });
    const options = editor._foundryOptions();
    editor._selectFoundry({ detail: { value: "compatible" } });
    const resolvedFoundry = editor._resolvedSelectedFoundryConfig();
    editor._selectFoundry({ detail: { value: void 0 } });
    editor._selectFoundry({ detail: { value: "wrong_type" } });
    const pending = (_a = editor._pendingFoundry) == null ? void 0 : _a.name;
    editor._applyFoundry(editor._pendingFoundry, true);
    const exportedFoundry = editor._exportFoundryConfig();
    const emittedBeforeDynamic = emitted.length;
    editor._selectFoundry({ detail: { value: "dynamic_type" } });
    const dynamicSelectionBlocked = emitted.length === emittedBeforeDynamic;
    editor._selectFoundry({ detail: { value: "invalid_type" } });
    const invalidSelectionBlocked = emitted.length === emittedBeforeDynamic;
    const brokenEditor = makeEditor();
    brokenEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card" }, foundry: "broken" });
    const brokenFoundrySafe = brokenEditor._resolvedSelectedFoundryConfig() === void 0 && brokenEditor._exportFoundryConfig().element && Object.keys(brokenEditor._exportFoundryConfig().element).length === 0;
    const emptySparksEditor = makeEditor();
    emptySparksEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card", sparks: [] } });
    const emptySparksExport = emptySparksEditor._exportFoundryConfig();
    const anchoredEditor = makeEditor();
    let anchoredConfig;
    anchoredEditor.addEventListener("config-changed", (event) => {
      anchoredConfig = (event as CustomEvent).detail.config;
    });
    anchoredEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card" } });
    anchoredEditor._selectFoundry({ detail: { value: "compatible" } });
    const nativeTypeLocked = anchoredEditor._nativeTypeLocked();
    anchoredEditor._selectFoundry({ detail: { value: "wrong_mold" } });
    const entityEditor = makeEditor();
    let entityConfig;
    entityEditor.addEventListener("config-changed", (event) => {
      entityConfig = (event as CustomEvent).detail.config;
    });
    entityEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card", hidden: "{{ config.entity }}" } });
    const usesGlobalForgeEntity = entityEditor._usesGlobalForgeEntity();
    entityEditor._setGlobalForgeEntity({ detail: { value: "light.kitchen" } });
    const sparkEditor = makeEditor();
    let sparkUpdates = 0;
    const originalUpdate = sparkEditor.requestUpdate.bind(sparkEditor);
    sparkEditor.requestUpdate = (...args) => {
      sparkUpdates++;
      return originalUpdate(...args);
    };
    sparkEditor._sparkDraft = {};
    sparkEditor._setSparkNull();
    const tooltipEditor = makeEditor();
    tooltipEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card", sparks: [{ type: "tooltip" }] } });
    tooltipEditor._addSparkOption(0, { detail: { value: "open" } });
    const sparkModeEditor = makeEditor();
    sparkModeEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card", sparks: [{ type: "tooltip" }] } });
    sparkModeEditor._editingSparkOption = { sparkIndex: 0, key: "content" };
    sparkModeEditor._setForgeEditorMode();
    const finalSparkEditor = makeEditor();
    finalSparkEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card", sparks: [{ type: "tooltip" }] } });
    finalSparkEditor._removeSpark(0);
    const invalidSparkEditor = makeEditor();
    invalidSparkEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card", sparks: [{ type: "tooltip", show_delay: 100 }] } });
    invalidSparkEditor._openSparkOptionEditor(0, "show_delay");
    invalidSparkEditor._setSparkCodeDraft({ detail: { value: "[200" } });
    const updateTemplateEditor = makeEditor();
    let templateUpdateConfig;
    updateTemplateEditor.addEventListener("config-changed", (event) => {
      templateUpdateConfig = (event as CustomEvent).detail.config;
      updateTemplateEditor.setConfig((event as CustomEvent).detail.config);
    });
    updateTemplateEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card" }, element_base: { type: "tile" }, element: { name: "Original" } });
    updateTemplateEditor._openTemplateEditor(["name"]);
    updateTemplateEditor._templateDraft = "Updated";
    updateTemplateEditor._applyTemplateDraftAndStay();
    const templateUpdateStaysOpen = JSON.stringify(updateTemplateEditor._editingPath) === JSON.stringify(["name"]);
    const templateUpdated = updateTemplateEditor._templateUpdated;
    const globalAnchorEditor = makeEditor();
    globalAnchorEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card" }, foundry: "card_tile_base", element: { type: "markdown" } });
    const globalAnchorInitiallyLocked = globalAnchorEditor._nativeTypeLocked();
    const globalAnchorConvertible = globalAnchorEditor._isConvertible();
    globalAnchorEditor._stageNativeCandidate({ type: "markdown" });
    const malformedElementEditor = makeEditor();
    malformedElementEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card" }, element: { type: null } });
    const malformedLayeredEditor = makeEditor();
    malformedLayeredEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card" }, element_base: { type: "tile" }, element: { type: null } });
    const invalidFoundryEditor = makeEditor();
    invalidFoundryEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card" }, foundry: "invalid_type", element_base: { type: "tile" } });
    const dynamicFoundryEditor = makeEditor();
    dynamicFoundryEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card" }, foundry: "dynamic_type", element_base: { type: "tile" } });
    const mismatchedFoundryEditor = makeEditor();
    mismatchedFoundryEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card" }, foundry: "card_tile_base", element_base: { type: "markdown" } });
    const dynamicNativeEditor = makeEditor();
    dynamicNativeEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card" }, element_base: { type: "{{ config.card_type }}" } });
    const emptyTemplateEditor = makeEditor();
    emptyTemplateEditor._templateDraftValid = true;
    emptyTemplateEditor._setTemplateCodeDraft({ detail: { value: { source: "" } } });
    const stylingErrorEditor = makeEditor();
    stylingErrorEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card" }, element_base: { type: "tile" } });
    stylingErrorEditor._setUixStyling("native", { detail: { value: [], isValid: true } });
    const unanchoredEditor = makeEditor();
    let unanchoredEmits = 0;
    unanchoredEditor.addEventListener("config-changed", () => unanchoredEmits++);
    unanchoredEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card" }, element: { name: "Local" } });
    unanchoredEditor._toggleTemplatePath(["name"]);
    const disabledEditor = makeEditor();
    let disabledConfig;
    disabledEditor.addEventListener("config-changed", (event) => {
      disabledConfig = (event as CustomEvent).detail.config;
    });
    disabledEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card" }, foundry: "compatible", element_base: { type: "tile" }, element: { icon: "mdi:one" }, element_disabled_paths: [["name"]] });
    disabledEditor._editingPath = ["icon"];
    disabledEditor._templateDraft = "mdi:two";
    disabledEditor._templateDraftValid = true;
    disabledEditor._applyTemplateDraft();
    const orphanDisabledEditor = makeEditor();
    let orphanDisabledConfig;
    orphanDisabledEditor.addEventListener("config-changed", (event) => {
      orphanDisabledConfig = (event as CustomEvent).detail.config;
    });
    orphanDisabledEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card" }, foundry: "compatible", element_base: { type: "tile" }, element_disabled_paths: [["name"]] });
    orphanDisabledEditor._selectFoundry({ detail: { value: void 0 } });
    const shortcutsEditor = makeEditor();
    shortcutsEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card" }, entities: ["light.kitchen"], element: { type: "entities" } });
    const elementShortcutEditor = makeEditor();
    elementShortcutEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card" }, element: { type: "tile", state_color: true } });
    const dotPathEditor = makeEditor();
    let dotPathConfig;
    dotPathEditor.addEventListener("config-changed", (event) => {
      dotPathConfig = (event as CustomEvent).detail.config;
    });
    dotPathEditor.setConfig({ type: "custom:uix-forge", forge: { mold: "card" }, element_base: { type: "tile", variables: { "room.label": "Kitchen" } } });
    const dotOption = dotPathEditor._templateOptions().find((option) => option.label === "variables.room.label");
    dotPathEditor._addTemplate({ detail: { value: dotOption.value } });
    return JSON.parse(JSON.stringify({
      options,
      pending,
      emitted,
      dynamicSelectionBlocked,
      invalidSelectionBlocked,
      brokenFoundrySafe,
      brokenFoundryVisual: brokenEditor._isDirectVisualConfig(),
      emptySparksExport,
      anchoredConfig,
      nativeTypeLocked,
      resolvedFoundry,
      exportedFoundry,
      usesGlobalForgeEntity,
      entityConfig,
      sparkUpdates,
      sparkDraft: sparkEditor._sparkDraft,
      tooltipOpen: tooltipEditor._config.forge.sparks[0].open,
      sparkMode: sparkModeEditor._forgeEditorMode,
      sparkModeError: sparkModeEditor._forgeError,
      finalSparkConfig: finalSparkEditor._config,
      invalidSparkDraft: invalidSparkEditor._sparkDraft,
      invalidSparkValid: invalidSparkEditor._sparkDraftValid,
      emptyTemplateValid: emptyTemplateEditor._templateDraftValid,
      stylingError: stylingErrorEditor._uixStylingError,
      cancelTemplateConfig: updateTemplateEditor._config,
      templateUpdateStaysOpen,
      templateUpdated,
      globalAnchorInitiallyLocked,
      globalAnchorConvertible,
      globalAnchorError: globalAnchorEditor._pickerError,
      malformedElementVisual: malformedElementEditor._isDirectVisualConfig(),
      malformedLayeredVisual: malformedLayeredEditor._isDirectVisualConfig(),
      invalidFoundryVisual: invalidFoundryEditor._isDirectVisualConfig(),
      dynamicFoundryVisual: dynamicFoundryEditor._isDirectVisualConfig(),
      mismatchedFoundryVisual: mismatchedFoundryEditor._isDirectVisualConfig(),
      dynamicNativeVisual: dynamicNativeEditor._hasNativeElement(),
      dynamicNativeDirectVisual: dynamicNativeEditor._isDirectVisualConfig(),
      unanchoredEmits,
      disabledPathsAfterLocalEdit: disabledConfig.element_disabled_paths,
      orphanDisabledConfig,
      unsafeTemplatePathBlocked: dotPathEditor._templatePath("__proto__.polluted") === void 0,
      topLevelShortcutConvertible: shortcutsEditor._isConvertible(),
      elementShortcutConvertible: elementShortcutEditor._isConvertible(),
      dotPathPickerValue: dotOption.value,
      dotPathConfig,
      hasFoundryTransitionValidation: source.includes("const transitionError = this._foundryTransitionError(next);"),
      hasMalformedSparkFallback: source.includes("sourceSparks.some((spark) => !isMapping(spark))") && source.includes("Use Show code editor to correct it"),
      hasPicker: source.includes("<ha-generic-picker"),
      hasRowRenderer: source.includes(".rowRenderer=${this._renderFoundryPickerRow}"),
      hasButtonRows: source.includes('<ha-combo-box-item type="button"'),
      hasReadOnlyResolvedEditor: source.includes(".readOnly=${true}") && source.includes("Resolved Foundry (mapping)") && source.includes("--code-mirror-max-height: 200px"),
      hasExportTab: source.includes('panel="export"') && source.includes('icon="mdi:export"') && source.includes('aria-label="Export"'),
      hasGlobalForgeEntityPanel: source.includes("Global Forge entity (in use)") && source.includes(".selector=${{ entity: {} }}"),
      hasFoundryInUseNotice: source.includes("Foundry <strong>${this._config.foundry}</strong> is in use. Use Foundry tab to review config."),
      hasWarningContinue: source.includes('variant="warning"') && source.includes("Continue"),
    }));
  } finally {
    coordinator._foundries = originalFoundries;
  }
}
export {
  inspectForgeEditor
};
