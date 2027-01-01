"""Lock access failures and policy selection in Home Assistant's frontend."""

import pytest
from ha_testcontainer.visual.scenario_runner import clear_scenario, goto_scenario, push_scenario


@pytest.mark.usefixtures("ha_lock_file")
@pytest.mark.parametrize("role", ["admin", "user"])
@pytest.mark.parametrize("lock", [
    {"secure_locks": "missing_lock"},
    {"secure_locks": "test_pin", "locks": []},
    {"backend_locks": "test_pin"},
    {"locks": [{"admins": True, "code": None}], "permissive": True},
    {"locks": [{"admins": True, "pin": None}], "permissive": True},
])
def test_invalid_lock_shows_role_specific_error(ha, ha_scenario_page, ha_url, ha_lovelace_url_path, role, lock):
    scenario = {"id": "invalid_lock_real", "view_path": "invalid-lock-real", "user": role, "card": {
        "type": "custom:uix-forge", "forge": {"mold": "card", "sparks": [{"type": "lock", "for": "hui-tile-card $ ha-card", **lock}]},
        "element": {"type": "tile", "entity": "light.bed_light"},
    }}
    push_scenario(ha, ha_lovelace_url_path, scenario)
    try:
        with ha_scenario_page(scenario) as page:
            goto_scenario(page, ha_url, ha_lovelace_url_path, scenario["view_path"])
            overlay = page.locator("[data-uix-forge-lock-id]").first
            overlay.wait_for(state="visible", timeout=15000)
            overlay.click()
            if role == "admin":
                page.get_by_text("Check the lock configuration and connection to Home Assistant. If a Foundry or Broker lock uses !secret, move it to a secure lock.", exact=True).wait_for(timeout=15000)
            else:
                page.get_by_text("Contact your administrator.", exact=True).wait_for(timeout=15000)
    finally:
        clear_scenario(ha, ha_lovelace_url_path)



@pytest.fixture
def lock_browser(ha_page, ha_url, ha_lovelace_url_path):
    import subprocess
    from pathlib import Path
    root = Path(__file__).resolve().parents[2]
    script = subprocess.check_output([str(root / 'node_modules/.bin/esbuild'), 'tests/fixtures/lock-access-browser.ts', '--bundle', '--platform=browser', '--format=iife', '--global-name=UixLockTest'], cwd=root, text=True)
    ha_page.goto(f'{ha_url}/{ha_lovelace_url_path}')
    ha_page.wait_for_function("() => !!document.querySelector('home-assistant')?.hass?.user", timeout=15000)
    ha_page.add_script_tag(content=script)
    ha_page.evaluate("""() => {
      const anchor = document.createElement('div'); document.querySelector('home-assistant').appendChild(anchor);
      const hass = document.querySelector('home-assistant').hass;
      const callWS = hass.callWS;
      const t = window.lockBrowserTest = {anchor, hass, callWS, requests: [], actions: [], retry: UixLockTest.createLockRetryState()};
      anchor.addEventListener('hass-action', event => t.actions.push(event.detail));
      hass.callWS = function(message, ...args) {
        if (message.type?.startsWith('uix/lock/')) t.requests.push(message);
        return callWS.call(this, message, ...args);
      };
      t.request = (config, templateVariables = {}) => {
        t.result = undefined;
        UixLockTest.requestLockAccess({config, anchor, user: hass.user, retryState: t.retry, templateVariables})
          .then(result => {t.result = result;}, error => {t.error = error.message;});
      };
    }""")
    yield ha_page
    ha_page.evaluate("() => { const t=window.lockBrowserTest; t.restoreSend?.(); t.hass.callWS=t.callWS; t.anchor.remove(); }")


def _enter_code(page, code):
    for digit in code:
        page.get_by_role('button', name=digit, exact=True).click()
    page.get_by_role('button', name='Submit', exact=True).click()


def test_frontend_lock_retries_and_action_data_use_real_dialog(lock_browser):
    page = lock_browser
    config = {'locks': [{'admins': True, 'code': '1234', 'retry_action': {'action': 'perform-action', 'data': {'attempt': '$uix.retry'}}}]}
    page.evaluate('config => window.lockBrowserTest.request(config)', config)
    _enter_code(page, '0000')
    page.get_by_role('dialog', name='Wrong code').wait_for(timeout=10000)
    assert page.evaluate("window.lockBrowserTest.actions[0].config.tap_action.data.attempt") == 1
    page.get_by_role('button', name='OK', exact=True).click()
    page.wait_for_function("() => window.lockBrowserTest.result === false")
    assert page.evaluate('window.lockBrowserTest.retry.retryCount') == 1
    page.evaluate('config => window.lockBrowserTest.request(config)', config)
    _enter_code(page, '1234')
    page.wait_for_function("() => window.lockBrowserTest.result === true")
    assert page.evaluate('window.lockBrowserTest.retry.retryCount') == 0
    assert page.evaluate('window.lockBrowserTest.requests') == []


@pytest.mark.usefixtures('ha_lock_file')
def test_secure_lock_status_and_verification_use_real_backend(lock_browser):
    page = lock_browser
    page.evaluate("window.lockBrowserTest.request({secure_locks:'test_pin'})")
    _enter_code(page, '1234')
    page.wait_for_function("() => window.lockBrowserTest.result === true", timeout=10000)
    requests = page.evaluate('window.lockBrowserTest.requests')
    assert [request['type'] for request in requests] == ['uix/lock/status', 'uix/lock/verify']
    assert requests[0]['locks'] == ['test_pin']
    assert requests[1]['locks'] == ['test_pin'] and requests[1]['password'] == '1234'
    assert isinstance(requests[1]['browser_id'], str)


def test_lock_state_fails_closed_when_backend_unavailable(lock_browser):
    result = lock_browser.evaluate("""async () => {
      const t = window.lockBrowserTest;
      const invalid = await UixLockTest.getLockAccessState({locks:'bad'}, t.hass.user);
      t.hass.callWS = message => message.type === 'uix/lock/status' ? Promise.reject(new Error('offline')) : t.callWS.call(t.hass, message);
      try { return {invalid, offline: await UixLockTest.getLockAccessState({secure_locks:'test_pin'}, t.hass.user)}; }
      finally { t.hass.callWS = t.callWS; }
    }""")
    assert result['invalid']['blocked'] is True and result['invalid']['invalid'] is True
    assert result['offline']['blocked'] is True and result['offline']['invalid'] is True


def test_frontend_policy_matches_users_inactive_and_permissive_rules(lock_browser):
    result = lock_browser.evaluate("""async () => {
      const admin = window.lockBrowserTest.hass.user;
      const user = {...admin, is_admin: false};
      const state = (config, identity = user) => UixLockTest.getLockAccessState(config, identity);
      const matching = await state({locks:[{active:false, users:[user.name]}, {code:'1234'}]});
      const inactive = await state({locks:[{active:false, users:[user.name]}]});
      const permissive = await state({locks:[{users:['not this user']}], permissive:true});
      return {matching, inactive, permissive, noLocksUser: await state({}), noLocksAdmin: await state({}, admin),
        noLocksPermissive: await state({permissive:true}), mixed: await state({locks:[], secure_locks:'test_pin'}),
        formerKey: await state({backend_locks:'test_pin'})};
    }""")
    assert result['matching']['requiresUnlock'] is True and result['matching']['lock']['code'] == '1234'
    assert result['inactive']['blocked'] is False and result['inactive']['requiresUnlock'] is False
    assert result['permissive']['blocked'] is False
    assert result['noLocksUser']['blocked'] is True
    assert result['noLocksAdmin']['blocked'] is False
    assert result['noLocksPermissive']['blocked'] is False
    assert result['mixed']['invalid'] is True and result['formerKey']['invalid'] is True


@pytest.mark.parametrize('confirmation', [
    {'title': '{{ user }}', 'text': '{{ entity_name(config.element.entity) }}'},
    '{{ entity_name(config.element.entity) }}',
    'Updated policy',
])
def test_backend_confirmation_uses_verify_response_and_real_template_context(ha, lock_browser, confirmation):
    from uuid import uuid4
    from test_lock_options import _create_lock, _delete_lock, _open, _step

    page = lock_browser
    name = 'uix_confirmation_' + uuid4().hex
    _create_lock(ha, name, {'admins': True, 'code': '1234', 'confirmation': False})
    try:
        page.evaluate("""name => window.lockBrowserTest.request({secure_locks:name}, {config:{element:{entity:'input_boolean.test_boolean'}}})""", name)
        page.get_by_role('textbox', name='Code').wait_for(timeout=10000)
        flow_id, _ = _open(ha, 'lock_menu', 'edit_lock')
        assert _step(ha, flow_id, {'name': name})['step_id'] == 'edit_lock_config'
        assert _step(ha, flow_id, {'config': {'admins': True, 'code': '1234', 'confirmation': confirmation}})['type'] == 'create_entry'
        _enter_code(page, '1234')
        expected = 'Updated policy' if confirmation == 'Updated policy' else 'Test Boolean'
        page.get_by_role('button', name='OK', exact=True).wait_for(timeout=15000)
        assert expected in page.get_by_role('dialog').last.aria_snapshot()
        if isinstance(confirmation, dict):
            user = page.evaluate("document.querySelector('home-assistant').hass.user.name")
            page.get_by_text(user, exact=True).last.wait_for(timeout=10000)
        page.get_by_role('button', name='OK', exact=True).click()
        page.wait_for_function("() => window.lockBrowserTest.result === true", timeout=10000)
    finally:
        _delete_lock(ha, name)


def test_deleted_secure_lock_during_challenge_shows_configuration_error(ha, lock_browser):
    from uuid import uuid4
    from test_lock_options import _create_lock, _delete_lock

    page = lock_browser
    name = 'uix_deleted_lock_' + uuid4().hex
    messages = []
    page.on('console', lambda message: messages.append(message.text))
    _create_lock(ha, name, {'admins': True, 'code': '1234'})
    deleted = False
    try:
        page.evaluate("name => window.lockBrowserTest.request({secure_locks:name})", name)
        page.get_by_role('textbox', name='Code').wait_for(timeout=10000)
        _delete_lock(ha, name)
        deleted = True
        _enter_code(page, '1234')
        page.get_by_text('Check the lock configuration and connection to Home Assistant. If a Foundry or Broker lock uses !secret, move it to a secure lock.', exact=True).wait_for(timeout=10000)
        page.get_by_role('button', name='OK', exact=True).click()
        page.wait_for_function('() => window.lockBrowserTest.result === false')
        assert all('1234' not in message for message in messages)
    finally:
        if not deleted:
            _delete_lock(ha, name)


def test_backend_blocked_policy_does_not_open_dialog(ha, ha_scenario_page, ha_url, ha_lovelace_url_path):
    import subprocess
    from pathlib import Path
    from uuid import uuid4
    from test_lock_options import _create_lock, _delete_lock

    root = Path(__file__).resolve().parents[2]
    script = subprocess.check_output([str(root / 'node_modules/.bin/esbuild'), 'tests/fixtures/lock-access-browser.ts', '--bundle', '--platform=browser', '--format=iife', '--global-name=UixLockTest'], cwd=root, text=True)
    name = 'uix_blocked_lock_' + uuid4().hex
    admin_name = ha._ws_call({'id': 1, 'type': 'auth/current_user'})['result']['name']
    _create_lock(ha, name, {'users': [admin_name], 'admins': False, 'code': '1234'})
    try:
        with ha_scenario_page({'user': 'user'}) as page:
            page.goto(f'{ha_url}/{ha_lovelace_url_path}')
            page.wait_for_function("() => !!document.querySelector('home-assistant')?.hass?.user", timeout=15000)
            page.add_script_tag(content=script)
            page.evaluate("""name => {
              const anchor = document.createElement('div'); document.querySelector('home-assistant').appendChild(anchor);
              UixLockTest.requestLockAccess({config:{secure_locks:name}, anchor, user:document.querySelector('home-assistant').hass.user})
                .then(value => {window.blockedLockResult = value;});
            }""", name)
            page.wait_for_function('() => window.blockedLockResult === false', timeout=10000)
            assert page.get_by_role('dialog').count() == 0
    finally:
        _delete_lock(ha, name)
