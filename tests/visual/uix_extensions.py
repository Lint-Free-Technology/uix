"""UIX-specific extensions for the ha-tests scenario runner.

Importing this module registers the UIX interaction types
(``add_foundry``, ``delete_foundry``, ``assert_path``, ``playwright_click``, ``accept_marketplace_warning``, ``entity_registry_labels``, ``add_foundry_file``,
``remove_foundry_file``, ``reload_foundry_files``, ``add_broker_file``,
``remove_broker_file``, ``reload_broker_files``, ``set_theme_file``) with
:mod:`scenario_runner` so they can be used in scenario YAML files.

This module is imported by ``tests/conftest.py`` at session start, which
ensures the handlers are registered before pytest collects and parametrises
tests.

Interaction types registered
-----------------------------
add_foundry
    Create or update a named UIX foundry via ``uix/set_foundry``.

    .. code-block:: yaml

        - type: add_foundry
          name: my-foundry
          config:
            forge:
              mold: card
            element:
              type: tile
              entity: light.bed_light

delete_foundry
    Delete a named UIX foundry via ``uix/delete_foundry``.

    .. code-block:: yaml

        - type: delete_foundry
          name: my-foundry

assert_path
    Assert the current browser path after an interaction that changes routes.

playwright_click
    Click an open-shadow-DOM selector using Playwright actionability checks. Set `occurrence` when a responsive layout renders multiple matching targets.

accept_marketplace_warning
    Accept the Home Assistant Marketplace warning when it is displayed.

add_foundry_file
    Register a YAML foundry file with UIX via ``uix/add_foundry_file``.
    The file must already exist in the HA config directory.

    .. code-block:: yaml

        - type: add_foundry_file
          file_path: uix_test_foundries.yaml

remove_foundry_file
    Deregister a foundry YAML file via ``uix/remove_foundry_file``.

    .. code-block:: yaml

        - type: remove_foundry_file
          file_path: uix_test_foundries.yaml

reload_foundry_files
    Re-read all registered foundry files via ``uix/reload_foundry_files``.

    .. code-block:: yaml

        - type: reload_foundry_files

add_broker_file
    Register a YAML Broker file with UIX via ``uix/add_broker_file``.
    The file must already exist in the HA config directory.

    .. code-block:: yaml

        - type: add_broker_file
          file_path: uix_test_broker.yaml

remove_broker_file
    Deregister a Broker YAML file via ``uix/remove_broker_file``.

    .. code-block:: yaml

        - type: remove_broker_file
          file_path: uix_test_broker.yaml

reload_broker_files
    Re-read all registered Broker files via ``uix/reload_broker_files``.

    .. code-block:: yaml

        - type: reload_broker_files

entity_registry_labels
    Create any named labels that are missing, then replace one entity's labels.

    .. code-block:: yaml

        - type: entity_registry_labels
          entity_id: binary_sensor.test_binary_sensor
          labels:
            - excluded_from_maintenance
          label_names:
            excluded_from_maintenance: Excluded from maintenance

set_theme_file
    Write Home Assistant ``themes.yaml`` for scenario setup/interactions.
    Can either write full file content directly, or update a single theme
    from the base ``themes.yaml``.

    .. code-block:: yaml

        - type: set_theme_file
          theme: uix-local-orange
          values:
            primary-color: "#ff00ff"
"""

from __future__ import annotations

import io
import os
import tarfile
from pathlib import Path, PurePosixPath
from typing import TYPE_CHECKING, Any
from uuid import uuid4

import yaml
from ha_testcontainer.visual.scenario_runner import (
    _write_config_file,
    register_assertion_type,
    register_interaction_type,
)

if TYPE_CHECKING:
    from playwright.sync_api import Page


# ---------------------------------------------------------------------------
# Handler implementations
# ---------------------------------------------------------------------------


def _add_foundry(page: "Page | None", interaction: dict[str, Any], ha: Any = None) -> None:
    """Create or update a UIX foundry via the WebSocket API (``uix/set_foundry``)."""
    if ha is None:
        raise ValueError(
            "add_foundry interaction requires the ha container — "
            "pass ha= to run_interactions()"
        )
    name: str = interaction["name"]
    config: dict[str, Any] = dict(interaction["config"])
    result = ha._ws_call(
        {
            "id": 1,
            "type": "uix/set_foundry",
            "name": name,
            "config": config,
        }
    )
    if not result.get("success"):
        raise RuntimeError(f"uix/set_foundry failed for {name!r}: {result}")


def _delete_foundry(page: "Page | None", interaction: dict[str, Any], ha: Any = None) -> None:
    """Delete a UIX foundry via the WebSocket API (``uix/delete_foundry``)."""
    if ha is None:
        raise ValueError(
            "delete_foundry interaction requires the ha container — "
            "pass ha= to run_interactions()"
        )
    name: str = interaction["name"]
    result = ha._ws_call(
        {
            "id": 1,
            "type": "uix/delete_foundry",
            "name": name,
        }
    )
    if not result.get("success"):
        raise RuntimeError(f"uix/delete_foundry failed for {name!r}: {result}")


def _assert_path(page: "Page | None", interaction: dict[str, Any], ha: Any = None) -> None:
    """Assert the current browser path after a routed interaction."""
    if page is None:
        raise ValueError("assert_path requires the browser page")
    expected = interaction["path"]
    actual = "/" + page.url.split("/", 3)[3] if len(page.url.split("/", 3)) > 3 else "/"
    if actual != expected:
        raise AssertionError(f"Expected browser path {expected!r}, got {actual!r}")


def _playwright_click(page: "Page | None", interaction: dict[str, Any], ha: Any = None) -> None:
    """Click an open-shadow-DOM selector with Playwright's actionability checks."""
    if page is None:
        raise ValueError("playwright_click requires the browser page")
    page.locator(interaction["selector"]).nth(interaction.get("occurrence", 0)).click(no_wait_after=True, timeout=interaction.get("timeout_ms", 5000))
    page.wait_for_timeout(interaction.get("settle_ms", 500))


def _accept_marketplace_warning(page: "Page | None", interaction: dict[str, Any], ha: Any = None) -> None:
    """Accept the warning in a fresh browser context, if shown."""
    if page is None:
        raise ValueError("accept_marketplace_warning requires the browser page")
    page.locator("ha-marketplace-router").wait_for(state="attached")
    warning = page.locator("ha-marketplace-warning ha-dialog[open]")
    if warning.count():
        warning.locator("ha-checkbox").click()
        warning.locator('ha-button[slot="primaryAction"]').click()
        warning.wait_for(state="detached")
    page.wait_for_timeout(interaction.get("settle_ms", 500))


def _set_entity_registry_labels(
    page: "Page | None", interaction: dict[str, Any], ha: Any = None
) -> None:
    """Create requested labels and replace one entity registry entry's labels."""
    if ha is None:
        raise ValueError(
            "entity_registry_labels interaction requires the ha container — "
            "pass ha= to run_interactions()"
        )
    entity_id = interaction["entity_id"]
    labels = interaction.get("labels", [])
    if not isinstance(labels, list) or not all(
        isinstance(label, str) and label for label in labels
    ):
        raise ValueError(
            "entity_registry_labels requires labels as a list of non-empty label IDs"
        )
    label_names = interaction.get("label_names", {})
    listed = ha._ws_call({"id": 1, "type": "config/label_registry/list"})
    if not listed.get("success"):
        raise RuntimeError(f"Could not list labels: {listed}")
    existing = {label["label_id"] for label in listed.get("result", [])}
    for label_id in labels:
        if label_id in existing:
            continue
        name = label_names.get(label_id, label_id.replace("_", " ").capitalize())
        created = ha._ws_call(
            {"id": 2, "type": "config/label_registry/create", "name": name}
        )
        if not created.get("success"):
            raise RuntimeError(f"Could not create label {label_id!r}: {created}")
        actual_id = created.get("result", {}).get("label_id")
        if actual_id != label_id:
            raise RuntimeError(
                f"Label {name!r} received ID {actual_id!r}, expected {label_id!r}"
            )
        existing.add(label_id)
    updated = ha._ws_call(
        {
            "id": 3,
            "type": "config/entity_registry/update",
            "entity_id": entity_id,
            "labels": labels,
        }
    )
    if not updated.get("success"):
        raise RuntimeError(f"Could not update labels for {entity_id!r}: {updated}")


def _add_foundry_file(page: "Page | None", interaction: dict[str, Any], ha: Any = None) -> None:
    """Register a foundry YAML file via ``uix/add_foundry_file``.

    The file must already exist in the HA config directory.
    """
    if ha is None:
        raise ValueError(
            "add_foundry_file interaction requires the ha container — "
            "pass ha= to run_interactions()"
        )
    file_path: str = interaction["file_path"]
    result = ha._ws_call(
        {
            "id": 1,
            "type": "uix/add_foundry_file",
            "file_path": file_path,
        }
    )
    if not result.get("success"):
        raise RuntimeError(f"uix/add_foundry_file failed for {file_path!r}: {result}")


def _remove_foundry_file(page: "Page | None", interaction: dict[str, Any], ha: Any = None) -> None:
    """Deregister a foundry YAML file via ``uix/remove_foundry_file``.

    The file itself is not deleted; only its path is removed from the UIX
    config entry.
    """
    if ha is None:
        raise ValueError(
            "remove_foundry_file interaction requires the ha container — "
            "pass ha= to run_interactions()"
        )
    file_path: str = interaction["file_path"]
    result = ha._ws_call(
        {
            "id": 1,
            "type": "uix/remove_foundry_file",
            "file_path": file_path,
        }
    )
    if not result.get("success"):
        raise RuntimeError(f"uix/remove_foundry_file failed for {file_path!r}: {result}")


def _reload_foundry_files(page: "Page | None", interaction: dict[str, Any], ha: Any = None) -> None:
    """Trigger a re-read of all registered foundry files via ``uix/reload_foundry_files``."""
    if ha is None:
        raise ValueError(
            "reload_foundry_files interaction requires the ha container — "
            "pass ha= to run_interactions()"
        )
    result = ha._ws_call(
        {
            "id": 1,
            "type": "uix/reload_foundry_files",
        }
    )
    if not result.get("success"):
        raise RuntimeError(f"uix/reload_foundry_files failed: {result}")


def _add_broker_file(page: "Page | None", interaction: dict[str, Any], ha: Any = None) -> None:
    """Register a Broker YAML file via ``uix/add_broker_file``.

    The file must already exist in the HA config directory.
    """
    if ha is None:
        raise ValueError(
            "add_broker_file interaction requires the ha container — "
            "pass ha= to run_interactions()"
        )
    file_path: str = interaction["file_path"]
    result = ha._ws_call(
        {
            "id": 1,
            "type": "uix/add_broker_file",
            "file_path": file_path,
        }
    )
    if not result.get("success"):
        raise RuntimeError(f"uix/add_broker_file failed for {file_path!r}: {result}")


def _remove_broker_file(page: "Page | None", interaction: dict[str, Any], ha: Any = None) -> None:
    """Deregister a Broker YAML file via ``uix/remove_broker_file``.

    The file itself is not deleted; only its path is removed from the UIX
    config entry.
    """
    if ha is None:
        raise ValueError(
            "remove_broker_file interaction requires the ha container — "
            "pass ha= to run_interactions()"
        )
    file_path: str = interaction["file_path"]
    result = ha._ws_call(
        {
            "id": 1,
            "type": "uix/remove_broker_file",
            "file_path": file_path,
        }
    )
    if not result.get("success"):
        raise RuntimeError(f"uix/remove_broker_file failed for {file_path!r}: {result}")


def _reload_broker_files(page: "Page | None", interaction: dict[str, Any], ha: Any = None) -> None:
    """Trigger a re-read of all registered Broker files via ``uix/reload_broker_files``."""
    if ha is None:
        raise ValueError(
            "reload_broker_files interaction requires the ha container — "
            "pass ha= to run_interactions()"
        )
    result = ha._ws_call(
        {
            "id": 1,
            "type": "uix/reload_broker_files",
        }
    )
    if not result.get("success"):
        raise RuntimeError(f"uix/reload_broker_files failed: {result}")


def _set_theme_file(page: "Page | None", interaction: dict[str, Any], ha: Any = None) -> None:
    """Write ``themes.yaml`` content for a scenario.

    Supported forms:
    1) full file write:
         {type: set_theme_file, content: "...yaml..."}
    2) update one theme from the base themes file:
         {type: set_theme_file, theme: "my-theme", values: {...}}
    """
    if ha is None:
        raise ValueError(
            "set_theme_file interaction requires the ha container — "
            "pass ha= to run_interactions()"
        )

    path = interaction.get("path", "themes.yaml")
    content = interaction.get("content")

    if content is None:
        theme_name = interaction["theme"]
        values = interaction["values"]

        ha_config_path = os.environ.get("HA_CONFIG_PATH")
        if not ha_config_path:
            raise RuntimeError(
                "set_theme_file requires HA_CONFIG_PATH environment variable to locate the base themes.yaml for theme updates"
            )
        themes_path = Path(ha_config_path) / "themes.yaml"
        base_content = themes_path.read_text(encoding="utf-8")
        themes_data = yaml.safe_load(base_content) or {}

        theme_data = themes_data.get(theme_name)
        if theme_data is None:
            theme_data = {}
            themes_data[theme_name] = theme_data
        if not isinstance(theme_data, dict):
            raise ValueError(
                f"Theme {theme_name!r} must be a mapping, got {type(theme_data).__name__}"
            )

        theme_data.update(values)
        content = yaml.safe_dump(themes_data, sort_keys=False)

    # HA may reload themes while a file is being written. Replace the file
    # inside Docker when possible: Docker Desktop's host bind mount can expose
    # a host-side rename to the container before the new file is available.
    destination = PurePosixPath(path)
    temporary = destination.with_name(f".{destination.name}.{uuid4().hex}.tmp")
    container = ha.get_wrapped_container() if hasattr(ha, "get_wrapped_container") else None
    docker_client = None
    if container is None and os.environ.get("HA_CONFIG_DIR"):
        try:
            import docker
        except ImportError:
            docker = None
        if docker is not None:
            try:
                config_dir = Path(os.environ["HA_CONFIG_DIR"]).resolve()
                docker_client = docker.from_env()
                for candidate in docker_client.containers.list():
                    if any(
                        mount.get("Destination") == "/config"
                        and mount.get("Source")
                        and Path(mount["Source"]).resolve() == config_dir
                        for mount in candidate.attrs.get("Mounts", [])
                    ):
                        container = candidate
                        break
            except (docker.errors.DockerException, OSError):
                # A non-Docker external server can use the host filesystem.
                container = None

    try:
        if container is not None:
            archive = io.BytesIO()
            data = content.encode("utf-8")
            with tarfile.open(fileobj=archive, mode="w") as tar:
                entry = tarfile.TarInfo(str(temporary))
                entry.size = len(data)
                entry.mode = 0o644
                tar.addfile(entry, io.BytesIO(data))
            try:
                if not container.put_archive("/config", archive.getvalue()):
                    raise RuntimeError(f"Unable to upload temporary theme file for {path}")
                result = container.exec_run(["mv", "-f", f"/config/{temporary}", f"/config/{destination}"])
                if result.exit_code != 0:
                    raise RuntimeError(f"Unable to replace theme file {path}: {result.output!r}")
            finally:
                container.exec_run(["rm", "-f", f"/config/{temporary}"])
        else:
            try:
                _write_config_file(ha, {"path": str(temporary), "content": content})
                config_dir = Path(os.environ["HA_CONFIG_DIR"])
                os.replace(config_dir / str(temporary), config_dir / str(destination))
            finally:
                (Path(os.environ["HA_CONFIG_DIR"]) / str(temporary)).unlink(missing_ok=True)
    finally:
        if docker_client is not None:
            docker_client.close()


def _mock_history(page: "Page | None", interaction: dict[str, Any], ha: Any = None) -> None:
    """Inject location history mock script on page load via page.add_init_script."""
    import json
    import time

    if page is None:
        raise ValueError(
            "mock_history interaction requires the playwright page — "
            "make sure it is run in a visual/page test context."
        )

    entity_id: str = interaction["entity_id"]
    points: list[dict[str, Any]] = interaction.get("points", [])

    # Calculate actual epoch timestamps for historical records based on age_hours
    now = time.time()
    mock_points = []
    for p in points:
        lat = p["lat"]
        lng = p["lng"]
        age_hours = p.get("age_hours", 0)
        timestamp = now - (age_hours * 3600)

        mock_points.append({
            "a": {
                "latitude": lat,
                "longitude": lng,
                "source_type": "gps",
                "gps_accuracy": p.get("accuracy", 1),
            },
            "s": p.get("state", "not_home"),
            "lc": timestamp,
            "lu": timestamp
        })

    # JS script generation
    js_script = f"""
    (() => {{
      const entityId = {json.dumps(entity_id)};
      const mockPoints = {json.dumps(mock_points)};

      if (!window.__uixMockHistory) {{
        window.__uixMockHistory = {{}};
      }}
      window.__uixMockHistory[entityId] = mockPoints;

      if (window.__uixWebSocketMocked) {{
        return;
      }}
      window.__uixWebSocketMocked = true;

      const OriginalWS = window.WebSocket;
      window.WebSocket = class extends OriginalWS {{
        constructor(...args) {{
          super(...args);
          
          const originalSend = this.send;
          this.send = (data) => {{
            let parsed;
            try {{
              parsed = JSON.parse(data);
            }} catch (e) {{
              originalSend.call(this, data);
              return;
            }}

            if (parsed && (parsed.type === "history/stream" || parsed.type === "history/history_during_period")) {{
              const subId = parsed.id;
              const entityIds = parsed.entity_ids || [];
              
              const mockedStates = {{}};
              let anyMocked = false;
              
              for (const entId of entityIds) {{
                if (window.__uixMockHistory && window.__uixMockHistory[entId]) {{
                  mockedStates[entId] = window.__uixMockHistory[entId];
                  anyMocked = true;
                }}
              }}

              if (anyMocked) {{
                console.log("[UIX Mock History] Intercepted mock history call:", parsed.type, entityIds);
                const triggerMessage = (payloadStr) => {{
                  const event = new MessageEvent("message", {{ data: payloadStr }});
                  this.dispatchEvent(event);
                  if (typeof this.onmessage === "function") {{
                    this.onmessage(event);
                  }}
                }};

                if (parsed.type === "history/history_during_period") {{
                  setTimeout(() => {{
                    triggerMessage(JSON.stringify({{
                      id: subId,
                      type: "result",
                      success: true,
                      result: mockedStates
                    }}));
                  }}, 15);
                }} else {{
                  // history/stream
                  // 1. Success response
                  setTimeout(() => {{
                    triggerMessage(JSON.stringify({{
                      id: subId,
                      type: "result",
                      success: true,
                      result: null
                    }}));
                  }}, 10);

                  // 2. Data response
                  setTimeout(() => {{
                    const startTimeStr = parsed.start_time || new Date(Date.now() - 24 * 3600 * 1000).toISOString();
                    const endTimeStr = parsed.end_time || new Date().toISOString();
                    
                    triggerMessage(JSON.stringify({{
                      id: subId,
                      type: "event",
                      event: {{
                        states: mockedStates,
                        start_time: startTimeStr,
                        end_time: endTimeStr
                      }}
                    }}));
                  }}, 30);
                }}
                
                return;
              }}
            }}

            originalSend.call(this, data);
          }};
        }}
      }};
    }})();
    """

    page.add_init_script(js_script)


def _webhook(page: "Page | None", interaction: dict[str, Any], ha: Any = None) -> None:
    """Send a webhook via fetch() in the page JavaScript context."""
    if ha is None:
        raise ValueError(
            "webhook interaction requires the ha container — "
            "pass ha= to run_interactions()"
        )
    
    webhook_id: str = interaction["webhook_id"]
    payload: dict[str, Any] = interaction.get("payload", {})

    ha.api(
        "POST",
        f"webhook/{webhook_id}",
        json=payload,
    ).raise_for_status()


def _forge_footer_layout(page: "Page | None", assertion: dict[str, Any]) -> None:
    """Check the footer and any HA skeleton wrapper leave no layout box."""
    if page is None:
        raise ValueError("forge_footer_layout requires a browser page")
    result = page.locator("uix-forge").first.evaluate(
        """(forge) => {
          const card = forge.closest("hui-card");
          const parent = forge.parentElement;
          const overlay = parent?.localName === "ha-skeleton-overlay" ? parent : null;
          return {
            cardHidden: card?.hidden,
            cardDisplay: card && getComputedStyle(card).display,
            forgeDisplay: getComputedStyle(forge).display,
            overlayDisplay: overlay && getComputedStyle(overlay).display,
            overlayRects: overlay && overlay.getClientRects().length,
          };
        }"""
    )
    if assertion.get("expected_hidden", False):
        assert result["cardHidden"] is True, result
        assert result["cardDisplay"] == "none", result
        return
    assert result["cardHidden"] is False, result
    assert result["cardDisplay"] == "contents", result
    assert result["forgeDisplay"] == "contents", result
    if result["overlayDisplay"] is not None:
        assert result["overlayDisplay"] == "contents", result
        assert result["overlayRects"] == 0, result


def _shadow_dom_host_property_text_equals(page: "Page | None", assertion: dict[str, Any]) -> None:
    """Assert a nested property on a host found across open shadow roots."""
    if page is None:
        raise ValueError("shadow_dom_host_property_text_equals requires a browser page")
    result = page.evaluate(
        """({ selector, property, occurrence = 0 }) => {
          const matches = [];
          const collect = (root) => {
            matches.push(...root.querySelectorAll(selector));
            for (const child of root.querySelectorAll("*")) {
              if (child.shadowRoot) collect(child.shadowRoot);
            }
          };
          collect(document);
          const element = matches[occurrence];
          if (!element) {
            const tags = new Set();
            const collectTags = (root) => {
              for (const child of root.querySelectorAll("*")) {
                if (child.localName.includes("badge")) tags.add(child.localName);
                if (child.shadowRoot) collectTags(child.shadowRoot);
              }
            };
            collectTags(document);
            return { error: `Element ${occurrence + 1} not found: ${selector}; badge tags: ${[...tags].join(", ") || "none"}` };
          }
          const value = property.split(".").reduce((current, key) => current?.[key], element);
          return { value: value == null ? String(value) : String(value) };
        }""",
        {
            "selector": assertion["selector"],
            "property": assertion["property"],
            "occurrence": assertion.get("occurrence", 0),
        },
    )
    if "error" in result:
        raise AssertionError(result["error"])
    assert result["value"] == str(assertion["expected"]), (
        f"Property {assertion['property']!r} on {assertion['selector']!r}: "
        f"expected {assertion['expected']!r}, got {result['value']!r}"
    )

def _ha_card_entity_name(page: "Page | None", assertion: dict[str, Any]) -> None:
    """Check the formatter consumed by a native HA card for an entity."""
    if page is None:
        raise ValueError("ha_card_entity_name requires a browser page")
    result = page.evaluate(
        """({ selector, entity, occurrence }) => {
          const matches = [];
          const collect = root => {
            matches.push(...root.querySelectorAll(selector));
            for (const child of root.querySelectorAll('*')) {
              if (child.shadowRoot) collect(child.shadowRoot);
            }
          };
          collect(document);
          const card = matches[occurrence];
          const state = card?._stateObjs?.[entity];
          if (!card || !state || !card._formatters?.formatEntityName) return null;
          return card._formatters.formatEntityName(state);
        }""",
        {"selector": assertion["selector"], "entity": assertion["entity"], "occurrence": assertion.get("occurrence", 0)},
    )
    assert result == assertion["expected"]


# ---------------------------------------------------------------------------
# Registration — executed at import time
# ---------------------------------------------------------------------------

register_interaction_type("add_foundry", _add_foundry)
register_interaction_type("delete_foundry", _delete_foundry)
register_interaction_type("assert_path", _assert_path)
register_interaction_type("playwright_click", _playwright_click)
register_interaction_type("accept_marketplace_warning", _accept_marketplace_warning)
register_interaction_type("entity_registry_labels", _set_entity_registry_labels)
register_interaction_type("add_foundry_file", _add_foundry_file)
register_interaction_type("remove_foundry_file", _remove_foundry_file)
register_interaction_type("reload_foundry_files", _reload_foundry_files)
register_interaction_type("add_broker_file", _add_broker_file)
register_interaction_type("remove_broker_file", _remove_broker_file)
register_interaction_type("reload_broker_files", _reload_broker_files)
register_interaction_type("set_theme_file", _set_theme_file)
register_interaction_type("mock_history", _mock_history)
register_interaction_type("webhook", _webhook)
register_assertion_type("forge_footer_layout", _forge_footer_layout)
register_assertion_type("ha_card_entity_name", _ha_card_entity_name)
register_assertion_type("shadow_dom_host_property_text_equals", _shadow_dom_host_property_text_equals)
