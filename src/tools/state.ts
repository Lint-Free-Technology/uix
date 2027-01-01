// Adapted from Home Assistant Frontend, Apache-2.0: 20261125.7 tools-state.ts.
import { mdiContentCopy, mdiRefresh } from "@mdi/js";
import { consume } from "@lit/context";
import { addHours } from "date-fns";
import { LitElement, css, html, nothing } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import memoizeOne from "memoize-one";
import { apiContext, configContext, internationalizationContext, registriesContext, statesContext, formattersContext, computeAreaName, computeDeviceName, localize, copyToClipboard, escapeRegExp, formatDateTimeWithSeconds, haStyle, showAlertDialog, showToast } from "./support";
import "./renderer";
type HassEntities = Record<string, HassEntity>; type HassEntity = any; type HassEntityAttributeBase = any; type CSSResultGroup = any; type HomeAssistant = any; type HomeAssistantRegistries = any; type HaYamlEditor = any; type HaInput = any; type HaInputSearch = any; type HASSDomTargetEvent<T> = any; type ContextType<T> = any;
// Use virtualizer after threshold to avoid performance issues
// NOTE: If virtualizer is used when filtered entity state
// array size is 1, the virtualizer will scroll up the page on
// render updates until the view matches to near the top of the
// virtualized list, an undesirable effect.
const VIRTUALIZE_THRESHOLD = 100;

@customElement("uix-tools-state")
class HaPanelDevState extends LitElement {
  @property({ attribute: false }) public hass!: HomeAssistant;

  @state() private _error = "";

  @state() private _entityId = "";

  @state() private _entityFilter = "";

  @state() private _stateFilter = "";

  @state() private _attributeFilter = "";

  @state() private _deviceFilter = "";

  @state() private _areaFilter = "";

  @state() private _entity?: HassEntity;

  @state() private _state = "";

  @state() private _stateAttributes: HassEntityAttributeBase &
    Record<string, any> = {};

  @state() private _expanded = false;

  @state() private _validJSON = true;

  @state()
  private _showAttributes = localStorage.getItem("devToolsShowAttributes") !== "false";

  @state() private _showDevice = localStorage.getItem("devToolsShowDevice") !== "false";

  @state() private _showArea = localStorage.getItem("devToolsShowArea") !== "false";

  @property({ type: Boolean, reflect: true }) public narrow = false;

  @state()
  @consume({ context: apiContext, subscribe: true })
  private _api!: ContextType<typeof apiContext>;

  @state()
  @consume({ context: configContext, subscribe: true })
  private _config!: ContextType<typeof configContext>;

  @state()
  @consume({ context: internationalizationContext, subscribe: true })
  private _i18n!: ContextType<typeof internationalizationContext>;

  @state()
  @consume({ context: registriesContext, subscribe: true })
  private _registries!: ContextType<typeof registriesContext>;

  @state()
  @consume({ context: statesContext, subscribe: true })
  private _states!: ContextType<typeof statesContext>;

  @state()
  @consume({ context: formattersContext, subscribe: true })
  private _formatters: any;

  @query("ha-yaml-editor") private _yamlEditor?: HaYamlEditor;

  private _filteredEntities = memoizeOne(
    (
      entityFilter: string,
      stateFilter: string,
      attributeFilter: string,
      deviceFilter: string,
      areaFilter: string,
      deviceColumnShown: boolean,
      states: HassEntities,
      entities: HomeAssistantRegistries["entities"],
      devices: HomeAssistantRegistries["devices"],
      areas: HomeAssistantRegistries["areas"]
    ): HassEntity[] =>
      this._applyFiltersOnEntities(
        entityFilter,
        stateFilter,
        attributeFilter,
        deviceFilter,
        areaFilter,
        deviceColumnShown,
        states,
        entities,
        devices,
        areas
      )
  );

  protected render() {
    if (!this._states || !this._registries || !this._i18n || !this._api || !this._config || !this._formatters) return nothing;
    const entities = this._filteredEntities(
      this._entityFilter,
      this._stateFilter,
      this._attributeFilter,
      this._deviceFilter,
      this._areaFilter,
      !this.narrow && this._showDevice,
      this._states,
      this._registries.entities,
      this._registries.devices,
      this._registries.areas
    );

    return html`
      <div class="heading">
        <h1>
          ${localize(this._i18n, 
            "ui.panel.config.tools.tabs.states.current_entities"
          )}
        </h1>
        ${
          !this.narrow
            ? html`
                <div class="filters-toggles">
                  <ha-checkbox
                    .checked=${this._showDevice}
                    @change=${this._saveDeviceCheckboxState}
                  >
                    ${localize(this._i18n, 
                      "ui.panel.config.entities.picker.headers.device"
                    )}
                  </ha-checkbox>
                  <ha-checkbox
                    .checked=${this._showArea}
                    @change=${this._saveAreaCheckboxState}
                  >
                    ${localize(this._i18n, "ui.panel.config.generic.headers.area")}
                  </ha-checkbox>
                </div>
                <ha-checkbox
                  .checked=${this._showAttributes}
                  @change=${this._saveAttributeCheckboxState}
                >
                  ${localize(this._i18n, 
                    "ui.panel.config.tools.tabs.states.attributes"
                  )}
                </ha-checkbox>
              `
            : nothing
        }
      </div>
      <ha-expansion-panel
        .header=${localize(this._i18n, 
          "ui.panel.config.tools.tabs.states.set_state"
        )}
        outlined
        .expanded=${this._expanded}
        @expanded-changed=${this._expandedChanged}
      >
        <p>
          ${localize(this._i18n, 
            "ui.panel.config.tools.tabs.states.description1"
          )}<br />
          ${localize(this._i18n, 
            "ui.panel.config.tools.tabs.states.description2"
          )}
        </p>
        ${
          this._error
            ? html`<ha-alert alert-type="error">${this._error}</ha-alert>`
            : nothing
        }
        <div class="state-wrapper flex-horizontal">
          <div class="inputs">
            <ha-entity-picker
              autofocus
              .value=${this._entityId}
              @value-changed=${this._entityIdChanged}
              show-entity-id
            ></ha-entity-picker>
            ${
              this._entityId
                ? html`
                    <div class="entity-id">
                      <span>${this._entityId}</span>
                      <ha-icon-button
                        .path=${mdiContentCopy}
                        @click=${this._copyStateEntity}
                        .label=${localize(this._i18n, 
                          "ui.panel.config.tools.tabs.states.copy_id"
                        )}
                      ></ha-icon-button>
                    </div>
                  `
                : nothing
            }
            <ha-input
              .label=${localize(this._i18n, 
                "ui.panel.config.tools.tabs.states.state"
              )}
              required
              autocapitalize="none"
              autocomplete="off"
              .autocorrect=${false}
              .spellcheck=${false}
              .value=${this._state}
              @change=${this._stateChanged}
              class="state-input"
            ></ha-input>
            <p>
              ${localize(this._i18n, 
                "ui.panel.config.tools.tabs.states.state_attributes"
              )}
            </p>
            <ha-yaml-editor
              .value=${this._stateAttributes}
              .error=${!this._validJSON}
              @value-changed=${this._yamlChanged}
              dir="ltr"
            ></ha-yaml-editor>
            <div class="button-row">
              <ha-button
                @click=${this._handleSetState}
                .disabled=${!this._validJSON}
                raised
                >${localize(this._i18n, 
                  "ui.panel.config.tools.tabs.states.set_state"
                )}</ha-button
              >
              <ha-icon-button
                @click=${this._updateEntity}
                .label=${localize(this._i18n, "ui.common.refresh")}
                .path=${mdiRefresh}
              ></ha-icon-button>
            </div>
          </div>
          <div class="info">
            ${
              this._entity
                ? html`<p>
                      <b
                        >${localize(this._i18n, 
                          "ui.panel.config.tools.tabs.states.last_changed"
                        )}:</b
                      ><br />
                      <a href=${this._historyFromLastChanged(this._entity)}
                        >${this._lastChangedString(this._entity)}</a
                      >
                    </p>
                    <p>
                      <b
                        >${localize(this._i18n, 
                          "ui.panel.config.tools.tabs.states.last_updated"
                        )}:</b
                      ><br />
                      <a href=${this._historyFromLastUpdated(this._entity)}
                        >${this._lastUpdatedString(this._entity)}</a
                      >
                    </p>`
                : nothing
            }
          </div>
        </div>
      </ha-expansion-panel>
      <uix-tools-state-renderer
        .narrow=${this.narrow}
        .entities=${entities}
        .virtualize=${entities.length > VIRTUALIZE_THRESHOLD}
        .showAttributes=${this._showAttributes}
        .showDevice=${this._showDevice}
        .showArea=${this._showArea}
        @states-tool-entity-selected=${this._entitySelected}
      >
        <ha-input-search
          slot="filter-entities"
          .label=${localize(this._i18n, 
            "ui.panel.config.tools.tabs.states.filter_entities"
          )}
          .value=${this._entityFilter}
          @input=${this._entityFilterChanged}
        ></ha-input-search>
        <ha-input-search
          slot="filter-states"
          .label=${localize(this._i18n, 
            "ui.panel.config.tools.tabs.states.filter_states"
          )}
          type="search"
          .value=${this._stateFilter}
          @input=${this._stateFilterChanged}
        ></ha-input-search>
        <ha-input-search
          slot="filter-devices"
          .label=${localize(this._i18n, 
            "ui.panel.config.entities.picker.headers.device"
          )}
          type="search"
          .value=${this._deviceFilter}
          @input=${this._deviceFilterChanged}
        ></ha-input-search>
        <ha-input-search
          slot="filter-areas"
          .label=${localize(this._i18n, "ui.panel.config.generic.headers.area")}
          type="search"
          .value=${this._areaFilter}
          @input=${this._areaFilterChanged}
        ></ha-input-search>
        <ha-input-search
          slot="filter-attributes"
          .label=${localize(this._i18n, 
            "ui.panel.config.tools.tabs.states.filter_attributes"
          )}
          type="search"
          .value=${this._attributeFilter}
          @input=${this._attributeFilterChanged}
        ></ha-input-search>
      </uix-tools-state-renderer>
    `;
  }

  private async _copyStateEntity(ev) {
    ev.preventDefault();
    await copyToClipboard(this._entityId);
    showToast(this, {
      message: localize(this._i18n, "ui.common.copied_clipboard"),
    });
  }

  private _entitySelected(ev) {
    const entityState: HassEntity = ev.detail.entity;
    this._entityId = entityState.entity_id;
    this._entity = entityState;
    this._state = entityState.state;
    this._stateAttributes = entityState.attributes;
    this._updateEditor();
    this._expanded = true;
    ev.preventDefault();
    window.scrollTo({ top: 0 });
  }

  private _updateEditor() {
    this._yamlEditor?.setValue(this._stateAttributes);
  }

  private _entityIdChanged(ev: CustomEvent) {
    this._entityId = ev.detail.value;
    this._updateEntity();
  }

  private _updateEntity() {
    const entityState = this._entityId
      ? this._states[this._entityId]
      : undefined;
    if (!entityState) {
      this._entity = undefined;
      this._state = "";
      this._stateAttributes = {};
      this._updateEditor();
      return;
    }
    this._entity = entityState;
    this._state = entityState.state;
    this._stateAttributes = entityState.attributes;
    this._updateEditor();
    this._expanded = true;
  }

  private _stateChanged(ev: HASSDomTargetEvent<HaInput>) {
    this._state = ev.target.value ?? "";
  }

  private _entityFilterChanged(ev: HASSDomTargetEvent<HaInputSearch>) {
    this._entityFilter = ev.target.value ?? "";
  }

  private _stateFilterChanged(ev: HASSDomTargetEvent<HaInputSearch>) {
    this._stateFilter = ev.target.value ?? "";
  }

  private _attributeFilterChanged(ev: HASSDomTargetEvent<HaInputSearch>) {
    this._attributeFilter = ev.target.value ?? "";
  }

  private _deviceFilterChanged(ev: HASSDomTargetEvent<HaInputSearch>) {
    this._deviceFilter = ev.target.value ?? "";
  }

  private _areaFilterChanged(ev: HASSDomTargetEvent<HaInputSearch>) {
    this._areaFilter = ev.target.value ?? "";
  }

  private _getHistoryURL(entityId, inputDate) {
    const date = new Date(inputDate);
    const hourBefore = addHours(date, -1).toISOString();
    return `/history?entity_id=${entityId}&start_date=${hourBefore}`;
  }

  private _historyFromLastChanged(entity) {
    return this._getHistoryURL(entity.entity_id, entity.last_changed);
  }

  private _historyFromLastUpdated(entity) {
    return this._getHistoryURL(entity.entity_id, entity.last_updated);
  }

  private _expandedChanged(ev) {
    this._expanded = ev.detail.expanded;
    if (!ev.detail.expanded) {
      // uix-tools-virtualizer in state renderer will not show items
      // if none were in view when panel was expanded
      // so we fire scroll event to trigger a re-render
      setTimeout(() => {
        window.dispatchEvent(new Event("scroll"));
      }, 100);
    }
  }

  private async _handleSetState() {
    this._error = "";
    if (!this._entityId) {
      showAlertDialog(this, {
        text: localize(this._i18n, 
          "ui.panel.config.tools.tabs.states.alert_entity_field"
        ),
      });
      return;
    }
    this._updateEditor();
    try {
      await this._api.callApi("POST", "states/" + this._entityId, {
        state: this._state,
        attributes: this._stateAttributes,
      });
    } catch (e: any) {
      this._error = e.body?.message || "Unknown error";
    }
  }

  private _applyFiltersOnEntities(
    entityFilter: string,
    stateFilter: string,
    attributeFilter: string,
    deviceFilter: string,
    areaFilter: string,
    deviceColumnShown: boolean,
    states: HassEntities,
    entities: HomeAssistantRegistries["entities"],
    devices: HomeAssistantRegistries["devices"],
    areas: HomeAssistantRegistries["areas"]
  ) {
    const entityFilterRegExp =
      entityFilter &&
      RegExp(escapeRegExp(entityFilter).replace(/\\\*/g, ".*"), "i");

    const stateFilterRegExp =
      stateFilter &&
      RegExp(escapeRegExp(stateFilter).replace(/\\\*/g, ".*"), "i");

    const deviceFilterRegExp =
      deviceFilter &&
      RegExp(escapeRegExp(deviceFilter).replace(/\\\*/g, ".*"), "i");

    const areaFilterRegExp =
      areaFilter &&
      RegExp(escapeRegExp(areaFilter).replace(/\\\*/g, ".*"), "i");

    let keyFilterRegExp;
    let valueFilterRegExp;
    let multiMode = false;

    if (attributeFilter) {
      const colonIndex = attributeFilter.indexOf(":");
      multiMode = colonIndex !== -1;

      const keyFilter = multiMode
        ? attributeFilter.substring(0, colonIndex).trim()
        : attributeFilter;
      const valueFilter = multiMode
        ? attributeFilter.substring(colonIndex + 1).trim()
        : attributeFilter;

      keyFilterRegExp = RegExp(
        escapeRegExp(keyFilter).replace(/\\\*/g, ".*"),
        "i"
      );
      valueFilterRegExp = multiMode
        ? RegExp(escapeRegExp(valueFilter).replace(/\\\*/g, ".*"), "i")
        : keyFilterRegExp;
    }

    return Object.values(states)
      .filter((value) => {
        // Match the entity column's name; without the device column, match
        // the full name.
        if (
          entityFilterRegExp &&
          !entityFilterRegExp.test(value.entity_id) &&
          !entityFilterRegExp.test(
            this._formatters.formatEntityName(
              value,
              deviceColumnShown ? { type: "entity" } : undefined
            )
          )
        ) {
          return false;
        }

        if (stateFilterRegExp && !stateFilterRegExp.test(value.state)) {
          return false;
        }

        if (deviceFilterRegExp) {
          const entry = entities[value.entity_id];
          const device = entry?.device_id
            ? devices[entry.device_id]
            : undefined;
          const deviceName = device ? computeDeviceName(device) : undefined;
          if (!deviceName || !deviceFilterRegExp.test(deviceName)) {
            return false;
          }
        }

        if (areaFilterRegExp) {
          const entry = entities[value.entity_id];
          const device = entry?.device_id
            ? devices[entry.device_id]
            : undefined;
          const areaId = entry?.area_id || device?.area_id;
          const area = areaId ? areas[areaId] : undefined;
          const areaName = area ? computeAreaName(area) : undefined;
          if (!areaName || !areaFilterRegExp.test(areaName)) {
            return false;
          }
        }

        if (keyFilterRegExp && valueFilterRegExp) {
          for (const [key, attributeValue] of Object.entries(
            value.attributes
          )) {
            const match = keyFilterRegExp.test(key);
            if (match && !multiMode) {
              return true; // in single mode we're already satisfied with this match
            }
            if (!match && multiMode) {
              continue;
            }

            if (
              attributeValue !== undefined &&
              valueFilterRegExp.test(JSON.stringify(attributeValue))
            ) {
              return true;
            }
          }

          // there are no attributes where the key and/or value can be matched
          return false;
        }

        return true;
      })
      .sort((entityA, entityB) => {
        if (entityA.entity_id < entityB.entity_id) {
          return -1;
        }
        if (entityA.entity_id > entityB.entity_id) {
          return 1;
        }
        return 0;
      });
  }

  private _lastChangedString(entity) {
    return formatDateTimeWithSeconds(
      new Date(entity.last_changed),
      this._i18n.locale,
      this._config.config
    );
  }

  private _lastUpdatedString(entity) {
    return formatDateTimeWithSeconds(
      new Date(entity.last_updated),
      this._i18n.locale,
      this._config.config
    );
  }

  private _saveAttributeCheckboxState(ev) {
    this._showAttributes = ev.target.checked;
    localStorage.setItem("devToolsShowAttributes", String(this._showAttributes));
  }

  private _saveDeviceCheckboxState(ev) {
    this._showDevice = ev.target.checked;
    localStorage.setItem("devToolsShowDevice", String(this._showDevice));
  }

  private _saveAreaCheckboxState(ev) {
    this._showArea = ev.target.checked;
    localStorage.setItem("devToolsShowArea", String(this._showArea));
  }

  private _yamlChanged(ev) {
    this._stateAttributes = ev.detail.value;
    this._validJSON = ev.detail.isValid;
  }

  static get styles(): CSSResultGroup {
    return [
      haStyle,
      css`
        :host {
          user-select: initial;
          display: block;
          padding: var(--ha-space-4);
        }

        :host ha-input-search {
          width: 100%;
          --ha-input-padding-bottom: 0;
        }

        .heading {
          display: flex;
          justify-content: flex-start;
          align-items: center;
          gap: var(--ha-space-4);
        }

        .heading h1 {
          margin-right: auto;
        }

        .filters-toggles {
          display: flex;
          align-items: center;
          gap: var(--ha-space-4);
        }

        .heading .filters-toggles ha-checkbox {
          margin-right: 0;
          width: max-content;
          display: inline-flex;
        }

        .entity-id {
          display: block;
          font-family: var(--ha-font-family-code);
          color: var(--secondary-text-color);
          padding: 0 var(--ha-space-2);
          margin-bottom: var(--ha-space-2);
          margin-top: var(--ha-space-1);
          font-size: var(--ha-font-size-s);
          --mdc-icon-size: 14px;
          --ha-icon-button-size: 24px;
          display: flex;
          align-items: center;
          gap: var(--ha-space-2);
        }

        .entity-id ha-icon-button {
          flex: none;
        }

        .entity-id span {
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .state-input {
          margin-top: var(--ha-space-4);
        }

        ha-expansion-panel {
          margin: 0 var(--ha-space-2) var(--ha-space-4);
        }

        ha-expansion-panel p {
          padding: 0 var(--ha-space-2);
        }

        .inputs {
          width: 100%;
          max-width: 800px;
        }

        .info {
          padding: 0 var(--ha-space-4);
        }

        .button-row {
          display: flex;
          margin: var(--ha-space-2) 0;
          align-items: center;
          gap: var(--ha-space-2);
        }

        :host([narrow]) .state-wrapper {
          flex-direction: column;
        }

        :host([narrow]) .info {
          padding: 0;
        }

        .flex-horizontal {
          display: flex;
          flex-direction: row;
        }
      `,
    ];
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "uix-tools-state": HaPanelDevState;
  }
}

