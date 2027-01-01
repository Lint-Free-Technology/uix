"""Lock overlay refreshes in the real Home Assistant frontend."""

import subprocess
from pathlib import Path

import pytest


ROOT = Path(__file__).resolve().parents[2]


@pytest.fixture
def overlay_page(ha_page, ha_url, ha_lovelace_url_path):
    script = subprocess.check_output([
        str(ROOT / 'node_modules/.bin/esbuild'), 'tests/fixtures/lock-overlay-browser.ts',
        '--bundle', '--platform=browser', '--format=iife', '--global-name=UixOverlayTest',
    ], cwd=ROOT, text=True)
    ha_page.goto(f'{ha_url}/home')
    ha_page.wait_for_function("() => !!document.querySelector('home-assistant')?.hass?.user && !!customElements.get('action-handler')", timeout=15000)
    ha_page.add_script_tag(content=script)
    ha_page.evaluate("""() => {
      const base = document.querySelector('home-assistant');
      const target = document.createElement('div');
      target.style.cssText = 'position:fixed;top:100px;left:100px;width:100px;height:100px;z-index:10';
      base.shadowRoot.append(target);
      const overlay = new UixOverlayTest.UixLockOverlay({id:'browser-lock-test', getUser:() => base.hass.user});
      window.overlayTest = {base, target, overlay};
      overlay.attach(target);
    }""")
    yield ha_page
    ha_page.evaluate("() => { const t=window.overlayTest; if (t) {t.overlay.detach(); t.target.remove(); if (t.original) t.hass.callWS=t.original;} }")


def test_overlay_style_and_retry_state_survive_only_cosmetic_config_changes(overlay_page):
    result = overlay_page.evaluate("""() => {
      const lock = window.overlayTest.overlay;
      const element = lock.element;
      lock.configure({locks:[{admins:true, code:'1234', confirmation:'before'}]});
      lock.retryState.retryCount = 1;
      lock.retryState.retryUntil = 12345;
      lock.configure({locks:[{admins:true, code:'1234', confirmation:'after', retry_action:{action:'test'}}]});
      const retained = {...lock.retryState};
      lock.configure({locks:null});
      return {touch: element.style.getPropertyValue('touch-action'), zIndex: element.style.getPropertyValue('z-index'),
        retained, reset: {...lock.retryState}};
    }""")
    assert result == {'touch': '', 'zIndex': 'var(--uix-lock-z-index, 3)',
                      'retained': {'retryCount': 1, 'retryUntil': 12345}, 'reset': {'retryCount': 0, 'retryUntil': 0}}


@pytest.mark.usefixtures('ha_lock_file')
def test_dynamic_refresh_keeps_unchanged_code_challenge_valid(ha, overlay_page):
    assert ha.api('POST', 'services/input_boolean/turn_on', json={'entity_id': 'input_boolean.test_boolean'}).ok
    try:
        overlay_page.wait_for_function("() => window.overlayTest.base.hass.states['input_boolean.test_boolean']?.state === 'on'", timeout=15000)
        overlay_page.evaluate("window.overlayTest.overlay.configure({secure_locks:['test_first'], duration:'10s'})")
        overlay_page.wait_for_function("() => window.overlayTest.overlay.access.dynamic && window.overlayTest.overlay.access.requiresUnlock", timeout=15000)
        overlay_page.evaluate("""() => {
          const lock = window.overlayTest.overlay;
          window.overlayTest.generation = lock.challengeGeneration;
          window.overlayTest.attempt = lock.handleUnlockAttempt();
        }""")
        overlay_page.get_by_role('textbox', name='Code').wait_for(timeout=10000)
        overlay_page.evaluate('window.overlayTest.overlay.refreshDynamic()')
        overlay_page.wait_for_function("() => window.overlayTest.overlay.dynamicTimer === null", timeout=10000)
        assert overlay_page.evaluate('window.overlayTest.overlay.challengeGeneration === window.overlayTest.generation')
        for digit in '1234':
            overlay_page.get_by_role('button', name=digit, exact=True).click()
        overlay_page.get_by_role('button', name='Submit', exact=True).click()
        overlay_page.get_by_role('button', name='OK', exact=True).wait_for(timeout=15000)
        assert 'First Lock' in overlay_page.get_by_role('dialog').last.aria_snapshot()
        overlay_page.get_by_role('button', name='OK', exact=True).click()
        overlay_page.evaluate('window.overlayTest.attempt')
        assert overlay_page.evaluate('window.overlayTest.overlay.unlocked') is True
        assert overlay_page.evaluate("getComputedStyle(window.overlayTest.overlay.element).pointerEvents") == 'none'
    finally:
        ha.api('POST', 'services/input_boolean/turn_off', json={'entity_id': 'input_boolean.test_boolean'})


@pytest.mark.usefixtures('ha_lock_file')
def test_inactive_dynamic_lock_stays_hidden_while_status_is_pending(ha, overlay_page):
    assert ha.api('POST', 'services/input_boolean/turn_off', json={'entity_id': 'input_boolean.test_boolean'}).ok
    overlay_page.wait_for_function("() => window.overlayTest.base.hass.states['input_boolean.test_boolean']?.state === 'off'", timeout=15000)
    overlay_page.evaluate("window.overlayTest.overlay.configure({secure_locks:['test_first']})")
    overlay_page.wait_for_function("() => window.overlayTest.overlay.access.dynamic && getComputedStyle(window.overlayTest.overlay.element).display === 'none'", timeout=15000)
    overlay_page.evaluate("""() => {
      const t = window.overlayTest;
      t.hass = t.base.hass; t.original = t.hass.callWS;
      t.hass.callWS = function(message, ...args) {
        const request = t.original.call(this, message, ...args);
        if (message.type !== 'uix/lock/status') return request;
        return request.then(result => new Promise(resolve => {t.releaseStatus = () => resolve(result);}));
      };
      t.overlay.refreshDynamic();
    }""")
    overlay_page.wait_for_function("() => !!window.overlayTest.releaseStatus", timeout=10000)
    assert overlay_page.evaluate("getComputedStyle(window.overlayTest.overlay.element).display") == 'none'
    overlay_page.evaluate('window.overlayTest.releaseStatus()')
    overlay_page.wait_for_function("() => window.overlayTest.overlay.dynamicTimer === null && !window.overlayTest.overlay.access.requiresUnlock", timeout=10000)
    assert overlay_page.evaluate("getComputedStyle(window.overlayTest.overlay.element).display") == 'none'


def test_changed_policy_invalidates_an_open_code_challenge(overlay_page):
    page = overlay_page
    page.evaluate("window.overlayTest.overlay.configure({locks:[{admins:true, code:'1234'}]})")
    page.wait_for_function("() => window.overlayTest.overlay.access.requiresUnlock", timeout=10000)
    page.evaluate("""() => {
      const lock = window.overlayTest.overlay;
      window.overlayTest.oldGeneration = lock.challengeGeneration;
      window.overlayTest.attempt = lock.handleUnlockAttempt();
    }""")
    page.get_by_role('textbox', name='Code').wait_for(timeout=10000)
    page.evaluate("window.overlayTest.overlay.configure({locks:[{admins:true, code:'5678'}]})")
    page.wait_for_function("() => window.overlayTest.overlay.challengeGeneration > window.overlayTest.oldGeneration")
    for digit in '1234':
        page.get_by_role('button', name=digit, exact=True).click()
    page.get_by_role('button', name='Submit', exact=True).click()
    page.evaluate('window.overlayTest.attempt')
    assert page.evaluate('window.overlayTest.overlay.unlocked') is False
    assert page.evaluate("getComputedStyle(window.overlayTest.overlay.element).pointerEvents") == 'all'


@pytest.mark.usefixtures('ha_lock_file')
def test_dynamic_policy_change_invalidates_pending_backend_verification(ha, overlay_page):
    assert ha.api('POST', 'services/input_boolean/turn_on', json={'entity_id': 'input_boolean.test_boolean'}).ok
    try:
        overlay_page.wait_for_function("() => window.overlayTest.base.hass.states['input_boolean.test_boolean']?.state === 'on'", timeout=15000)
        overlay_page.evaluate("""() => {
          const t = window.overlayTest;
          t.hass = t.base.hass; t.original = t.hass.callWS;
          t.hass.callWS = function(message, ...args) {
            const request = t.original.call(this, message, ...args);
            if (message.type !== 'uix/lock/verify') return request;
            return request.then(result => new Promise(resolve => { t.releaseVerify = () => resolve(result); }));
          };
          t.overlay.configure({secure_locks:['test_first']});
        }""")
        overlay_page.wait_for_function("() => window.overlayTest.overlay.access.dynamic && window.overlayTest.overlay.access.requiresUnlock", timeout=15000)
        overlay_page.evaluate("() => { window.overlayTest.attempt = window.overlayTest.overlay.handleUnlockAttempt(); }")
        for digit in '1234':
            overlay_page.get_by_role('button', name=digit, exact=True).click()
        overlay_page.get_by_role('button', name='Submit', exact=True).click()
        overlay_page.wait_for_function("() => !!window.overlayTest.releaseVerify", timeout=10000)
        generation = overlay_page.evaluate('window.overlayTest.overlay.challengeGeneration')
        assert ha.api('POST', 'services/input_boolean/turn_off', json={'entity_id': 'input_boolean.test_boolean'}).ok
        overlay_page.wait_for_function("() => window.overlayTest.base.hass.states['input_boolean.test_boolean']?.state === 'off'", timeout=15000)
        overlay_page.evaluate('window.overlayTest.overlay.refreshAccess(true)')
        overlay_page.wait_for_function("generation => window.overlayTest.overlay.challengeGeneration > generation && !window.overlayTest.overlay.access.requiresUnlock", arg=generation, timeout=15000)
        overlay_page.evaluate('window.overlayTest.releaseVerify()')
        overlay_page.get_by_role('button', name='OK', exact=True).wait_for(timeout=15000)
        overlay_page.get_by_role('button', name='OK', exact=True).click()
        overlay_page.evaluate('window.overlayTest.attempt')
        assert overlay_page.evaluate('window.overlayTest.overlay.unlocked') is False
    finally:
        ha.api('POST', 'services/input_boolean/turn_off', json={'entity_id': 'input_boolean.test_boolean'})
