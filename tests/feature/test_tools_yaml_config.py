import pytest

@pytest.mark.parametrize("name", ["foundries", "broker", "locks"])
def test_yaml_reload_buttons_reach_home_assistant(ha_page, ha_url, name):
    ha_page.goto(f"{ha_url}/developer-tools/yaml")
    button = ha_page.locator(f"#uix-reload-{name}-btn")
    button.wait_for(state="visible", timeout=20000)
    ha_page.evaluate("""() => {
      const connection = document.querySelector('home-assistant').hass.connection;
      const original = connection.sendMessagePromise.bind(connection);
      window.uixReloadMessages = [];
      connection.sendMessagePromise = async (message, ...args) => {
        const result = await original(message, ...args);
        window.uixReloadMessages.push(message.type);
        return result;
      };
    }""")
    button.click()
    suffix = {"foundries": "foundry", "broker": "broker", "locks": "lock"}[name]
    expected = [f"uix/reload_{suffix}_files", f"uix/check_{suffix}_files"]
    ha_page.wait_for_function("expected => expected.every(type => window.uixReloadMessages.includes(type))", arg=expected)
    assert ha_page.evaluate("expected => window.uixReloadMessages.filter(type => expected.includes(type))", expected) == expected


def test_yaml_reload_reports_backend_error(ha_page, ha_url):
    ha_page.goto(f"{ha_url}/developer-tools/yaml")
    button = ha_page.locator("#uix-reload-foundries-btn")
    button.wait_for(state="visible", timeout=20000)
    button.evaluate("""button => {
      window.uixReloadError = null;
      button.addEventListener('hass-notification', event => { window.uixReloadError = event.detail.message; });
      document.querySelector('home-assistant').hass.connection.sendMessagePromise = async () => {
        throw new Error('Connection failed');
      };
    }""")
    button.click()
    ha_page.wait_for_function("() => window.uixReloadError !== null")
    assert "Connection failed" in ha_page.evaluate("window.uixReloadError")


def test_lock_reload_button_requires_admin_and_connected_panel(ha_page, ha_url):
    ha_page.goto(f"{ha_url}/developer-tools/yaml")
    panel = ha_page.locator("tools-yaml-config")
    panel.locator("#uix-reload-locks-btn").wait_for(state="visible", timeout=20000)
    panel.evaluate("""panel => {
      const user = document.querySelector('home-assistant').hass.user;
      window.uixOriginalAdmin = user.is_admin;
      user.is_admin = false;
      panel._uixEnsureReloadBtn();
    }""")
    panel.locator("#uix-reload-locks-btn").wait_for(state="detached")
    assert panel.locator("#uix-reload-locks-btn").count() == 0
    assert panel.evaluate("""async panel => {
      const user = document.querySelector('home-assistant').hass.user;
      user.is_admin = window.uixOriginalAdmin;
      panel._uixEnsureReloadBtn();
      panel.remove();
      await new Promise(resolve => setTimeout(resolve, 0));
      return panel.shadowRoot.querySelector('#uix-reload-locks-btn') === null;
    }""")
