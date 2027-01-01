"""One-shot templates through Home Assistant's real template service."""

import subprocess
from pathlib import Path

import pytest


ROOT = Path(__file__).resolve().parents[2]


@pytest.fixture
def template_browser(ha_page, ha_url, ha_lovelace_url_path):
    script = subprocess.check_output([
        str(ROOT / "node_modules" / ".bin" / "esbuild"), "tests/fixtures/template-browser.ts",
        "--bundle", "--platform=browser", "--format=iife", "--global-name=UixTemplateTest",
    ], cwd=ROOT, text=True)
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    ha_page.wait_for_function("() => !!document.querySelector('home-assistant')?.hass?.user", timeout=15000)
    ha_page.add_script_tag(content=script)
    return ha_page


def test_one_shot_template_uses_real_backend_and_standard_context(template_browser):
    result = template_browser.evaluate("""async () => {
      const variables = {config: {element: {entity: 'input_boolean.test_boolean'}}};
      return await UixTemplateTest.render_template('{{ entity_name(config.element.entity) }}', variables, true);
    }""")
    assert result == "Test Boolean"


def test_one_shot_template_rejects_real_template_error(template_browser):
    error = template_browser.evaluate("""async () => {
      const connection = document.querySelector('home-assistant').hass.connection;
      const original = connection.subscribeMessage;
      window.testErrorUnsubscribed = 0;
      connection.subscribeMessage = function(callback, message, ...args) {
        const subscription = original.call(this, callback, message, ...args);
        if (message.type !== 'render_template' || message.template !== '{{ missing.value }}') return subscription;
        return subscription.then(unsubscribe => async () => { window.testErrorUnsubscribed++; return unsubscribe(); });
      };
      try { await UixTemplateTest.render_template('{{ missing.value }}'); return null; }
      catch (error) { return error.message; }
      finally { connection.subscribeMessage = original; }
    }""")
    assert "missing" in error
    template_browser.wait_for_function("() => window.testErrorUnsubscribed === 1")


@pytest.mark.parametrize(("template", "expected"), [
    ("{{ 1 }}", 1), ("{{ true }}", True), ("{{ none }}", None),
    ("{{ {'key': [1, 2]} }}", {"key": [1, 2]}), ("{{ ['a', 'b'] }}", ["a", "b"]),
])
def test_one_shot_template_preserves_native_results(template_browser, template, expected):
    actual = template_browser.evaluate("template => UixTemplateTest.render_template(template, {}, false, {nativeResult: true, strict: false})", template)
    assert actual == expected


def test_template_result_text_representation(template_browser):
    values = template_browser.evaluate("""() => [1, true, null, {key: [1, 2]}].map(UixTemplateTest.templateResultAsText)""")
    assert values == ["1", "True", "None", '{"key":[1,2]}']


def test_result_before_subscription_acknowledgement_still_unsubscribes(template_browser):
    template_browser.evaluate("""() => {
      const connection = document.querySelector('home-assistant').hass.connection;
      const original = connection.subscribeMessage;
      window.testTemplate = {connection, original, unsubscribed: 0};
      connection.subscribeMessage = function(callback, message, ...args) {
        if (message.type !== 'render_template' || !message.template.includes('uix_ack_probe')) {
          return original.call(this, callback, message, ...args);
        }
        window.testTemplate.request = message;
        return original.call(this, callback, message, ...args).then(unsubscribe => new Promise(resolve => {
          window.testTemplate.release = () => resolve(async () => {
            window.testTemplate.unsubscribed++;
            return unsubscribe();
          });
        }));
      };
      UixTemplateTest.render_template("{{ entity_name(config.element.entity) }}{#uix_ack_probe#}",
        {config: {element: {entity: 'input_boolean.test_boolean'}}}, true)
        .then(value => { window.testTemplate.result = value; }, error => { window.testTemplate.error = error.message; });
    }""")
    try:
        template_browser.wait_for_function("() => window.testTemplate.result !== undefined && !!window.testTemplate.release", timeout=15000)
        assert template_browser.evaluate("window.testTemplate.result") == "Test Boolean"
        request = template_browser.evaluate("window.testTemplate.request")
        assert request["variables"]["config"]["element"]["entity"] == "input_boolean.test_boolean"
        assert request["variables"]["user"]
        assert "browser" in request["variables"] and "panel" in request["variables"] and "hash" in request["variables"]
        assert request["strict"] is True and request["report_errors"] is True
        assert template_browser.evaluate("window.testTemplate.unsubscribed") == 0
        template_browser.evaluate("window.testTemplate.release()")
        template_browser.wait_for_function("() => window.testTemplate.unsubscribed === 1")
    finally:
        template_browser.evaluate("() => { window.testTemplate.connection.subscribeMessage = window.testTemplate.original; }")


def test_template_timeout_cleans_up_real_subscription(template_browser):
    template_browser.evaluate("""() => {
      const connection = document.querySelector('home-assistant').hass.connection;
      const original = connection.subscribeMessage;
      window.testTimeout = {connection, original, unsubscribed: 0};
      connection.subscribeMessage = function(callback, message, ...args) {
        if (message.type !== 'render_template' || !message.template.includes('uix_timeout_probe')) {
          return original.call(this, callback, message, ...args);
        }
        return original.call(this, () => {}, message, ...args).then(unsubscribe => new Promise(resolve => {
          window.testTimeout.release = () => resolve(async () => {
            window.testTimeout.unsubscribed++;
            return unsubscribe();
          });
        }));
      };
      UixTemplateTest.render_template('{{ 1 }}{#uix_timeout_probe#}')
        .then(value => { window.testTimeout.value = value; }, error => { window.testTimeout.error = error.message; });
    }""")
    try:
        template_browser.wait_for_function("() => !!window.testTimeout.error && !!window.testTimeout.release", timeout=20000)
        assert "Timed out" in template_browser.evaluate("window.testTimeout.error")
        assert template_browser.evaluate("window.testTimeout.unsubscribed") == 0
        template_browser.evaluate("window.testTimeout.release()")
        template_browser.wait_for_function("() => window.testTimeout.unsubscribed === 1")
    finally:
        template_browser.evaluate("() => { window.testTimeout.connection.subscribeMessage = window.testTimeout.original; }")


def test_template_subscription_rejection_is_reported(template_browser):
    error = template_browser.evaluate("""async () => {
      const connection = document.querySelector('home-assistant').hass.connection;
      const original = connection.subscribeMessage;
      connection.subscribeMessage = function(callback, message, ...args) {
        if (message.type === 'render_template' && message.template.includes('uix_reject_probe')) {
          return Promise.reject(new Error('connection lost'));
        }
        return original.call(this, callback, message, ...args);
      };
      try { await UixTemplateTest.render_template('{{ 1 }}{#uix_reject_probe#}'); return null; }
      catch (error) { return error.message; }
      finally { connection.subscribeMessage = original; }
    }""")
    assert "connection lost" in error


def test_template_warning_does_not_prevent_real_result(template_browser):
    warnings = []
    template_browser.on("console", lambda message: warnings.append(message.text) if message.type == "warning" else None)
    result = template_browser.evaluate("""async () => {
      const connection = document.querySelector('home-assistant').hass.connection;
      const original = connection.subscribeMessage;
      connection.subscribeMessage = function(callback, message, ...args) {
        if (message.type === 'render_template' && message.template.includes('uix_warning_probe')) {
          return original.call(this, event => { callback({level: 'WARNING', error: 'test warning'}); callback(event); }, message, ...args);
        }
        return original.call(this, callback, message, ...args);
      };
      try { return await UixTemplateTest.render_template('{{ 1 }}{#uix_warning_probe#}'); }
      finally { connection.subscribeMessage = original; }
    }""")
    assert result == "1"
    assert any("test warning" in warning for warning in warnings)


def test_shared_template_subscribers_recover_after_transient_failures(ha, template_browser):
    assert ha.api("POST", "services/input_boolean/turn_off", json={"entity_id": "input_boolean.test_boolean"}).ok
    template_browser.evaluate("""async () => {
      const connection = document.querySelector('home-assistant').hass.connection;
      const original = connection.subscribeMessage;
      window.testRecovery = {connection, original, attempts: 0, callbacks: [], unsubscribed: 0, values: [[], [], []]};
      const state = window.testRecovery;
      connection.subscribeMessage = function(callback, message, ...args) {
        if (message.type !== 'render_template' || !message.template.includes('uix_recovery_probe')) {
          return original.call(this, callback, message, ...args);
        }
        state.attempts++; state.callbacks.push(callback);
        if (state.attempts <= 2) return Promise.reject(new Error('injected connection failure'));
        return original.call(this, callback, message, ...args).then(unsubscribe => async () => {
          state.unsubscribed++; return unsubscribe();
        });
      };
      state.consumers = state.values.map(values => value => values.push(value));
      const template = "{{ states('input_boolean.test_boolean') }}{#uix_recovery_probe#}";
      for (const consumer of state.consumers) await UixTemplateTest.bind_template(consumer, template, {});
    }""")
    try:
        template_browser.wait_for_function("() => window.testRecovery.attempts === 1")
        template_browser.wait_for_function("() => window.testRecovery.attempts >= 3 && window.testRecovery.values.every(values => values.includes('off'))", timeout=22000)
        assert template_browser.evaluate("window.testRecovery.attempts") == 3
        template_browser.evaluate("""() => {
          window.testRecovery.callbacks[0]({result: 'stale'});
          window.testRecovery.callbacks[1]({result: 'stale'});
        }""")
        assert all("stale" not in values for values in template_browser.evaluate("window.testRecovery.values"))
        assert ha.api("POST", "services/input_boolean/turn_on", json={"entity_id": "input_boolean.test_boolean"}).ok
        template_browser.wait_for_function("() => window.testRecovery.values.every(values => values.includes('on'))", timeout=15000)
        template_browser.evaluate("window.testRecovery.consumers.forEach(consumer => UixTemplateTest.unbind_template(consumer, true))")
        template_browser.wait_for_function("() => window.testRecovery.unsubscribed === 1", timeout=15000)
    finally:
        template_browser.evaluate("""() => {
          window.testRecovery.consumers.forEach(consumer => UixTemplateTest.unbind_template(consumer, true));
          window.testRecovery.connection.subscribeMessage = window.testRecovery.original;
        }""")
        ha.api("POST", "services/input_boolean/turn_off", json={"entity_id": "input_boolean.test_boolean"})


def test_template_retry_stops_when_consumer_leaves_and_resumes_on_return(template_browser):
    template_browser.evaluate("""async () => {
      const connection = document.querySelector('home-assistant').hass.connection;
      const original = connection.subscribeMessage;
      window.testReturning = {connection, original, consumer: () => {}};
      connection.subscribeMessage = function(callback, message, ...args) {
        if (message.type === 'render_template' && message.template.includes('uix_return_probe')) return Promise.reject(new Error('connection lost'));
        return original.call(this, callback, message, ...args);
      };
      await UixTemplateTest.bind_template(window.testReturning.consumer, '{{ 2 }}{#uix_return_probe#}', {});
    }""")
    try:
        template_browser.wait_for_function("() => Object.values(window.uix_template_cache).some(entry => entry.template?.includes('uix_return_probe') && entry.retryTimeoutID !== undefined)")
        template_browser.evaluate("UixTemplateTest.unbind_template(window.testReturning.consumer)")
        state = template_browser.evaluate("""() => {
          const entry = Object.values(window.uix_template_cache).find(entry => entry.template?.includes('uix_return_probe'));
          return {retry: entry.retryTimeoutID !== undefined, cooldown: entry.cooldownTimeoutID !== undefined};
        }""")
        assert state == {"retry": False, "cooldown": True}
        template_browser.evaluate("() => UixTemplateTest.bind_template(window.testReturning.consumer, '{{ 2 }}{#uix_return_probe#}', {})")
        state = template_browser.evaluate("""() => {
          const entry = Object.values(window.uix_template_cache).find(entry => entry.template?.includes('uix_return_probe'));
          return {retry: entry.retryTimeoutID !== undefined, cooldown: entry.cooldownTimeoutID !== undefined};
        }""")
        assert state == {"retry": True, "cooldown": False}
        template_browser.evaluate("UixTemplateTest.unbind_template(window.testReturning.consumer, true)")
        assert template_browser.evaluate("() => Object.values(window.uix_template_cache).some(entry => entry.template?.includes('uix_return_probe'))") is False
    finally:
        template_browser.evaluate("() => { UixTemplateTest.unbind_template(window.testReturning.consumer, true); window.testReturning.connection.subscribeMessage = window.testReturning.original; }")


def test_template_retry_backoff_is_capped_and_cancelled(template_browser):
    template_browser.clock.install()
    template_browser.evaluate("""async () => {
      const connection = document.querySelector('home-assistant').hass.connection;
      const original = connection.subscribeMessage;
      window.testBackoff = {connection, original, attempts: 0, consumer: () => {}};
      connection.subscribeMessage = function(callback, message, ...args) {
        if (message.type === 'render_template' && message.template.includes('uix_backoff_probe')) {
          window.testBackoff.attempts++;
          return Promise.reject(new Error('connection lost'));
        }
        return original.call(this, callback, message, ...args);
      };
      await UixTemplateTest.bind_template(window.testBackoff.consumer, '{{ 5 }}{#uix_backoff_probe#}', {});
    }""")
    try:
        template_browser.wait_for_function("() => window.testBackoff.attempts === 1")
        for expected_attempts, delay, expected_next in [(2, 5000, 10000), (3, 10000, 20000), (4, 20000, 40000), (5, 40000, 60000), (6, 60000, 60000), (7, 60000, 60000)]:
            template_browser.clock.fast_forward(delay)
            template_browser.wait_for_function("n => window.testBackoff.attempts === n", arg=expected_attempts)
            assert template_browser.evaluate("() => Object.values(window.uix_template_cache).find(entry => entry.template?.includes('uix_backoff_probe')).retryDelay") == expected_next
        template_browser.evaluate("UixTemplateTest.unbind_template(window.testBackoff.consumer, true)")
        assert template_browser.evaluate("() => Object.values(window.uix_template_cache).some(entry => entry.template?.includes('uix_backoff_probe'))") is False
    finally:
        template_browser.evaluate("() => { UixTemplateTest.unbind_template(window.testBackoff.consumer, true); window.testBackoff.connection.subscribeMessage = window.testBackoff.original; }")


def test_late_failed_subscription_does_not_revive_removed_binding(template_browser):
    template_browser.evaluate("""async () => {
      const connection = document.querySelector('home-assistant').hass.connection;
      const original = connection.subscribeMessage;
      const test = window.testLate = {connection, original, attempts: 0, unsubscribed: 0, old: () => {}, replacement: () => {}};
      connection.subscribeMessage = function(callback, message, ...args) {
        if (message.type !== 'render_template' || !message.template.includes('uix_late_probe')) return original.call(this, callback, message, ...args);
        test.attempts++;
        if (test.attempts === 1) return new Promise((resolve, reject) => { test.rejectOld = reject; });
        return original.call(this, callback, message, ...args).then(unsubscribe => async () => { test.unsubscribed++; return unsubscribe(); });
      };
      const template = '{{ 3 }}{#uix_late_probe#}';
      await UixTemplateTest.bind_template(test.old, template, {});
      UixTemplateTest.unbind_template(test.old, true);
      await UixTemplateTest.bind_template(test.replacement, template, {});
      test.rejectOld(new Error('late failure'));
    }""")
    try:
        template_browser.wait_for_function("() => window.testLate.attempts === 2")
        state = template_browser.evaluate("""() => {
          const entries = Object.values(window.uix_template_cache).filter(entry => entry.template?.includes('uix_late_probe'));
          return {count: entries.length, retry: entries[0]?.retryTimeoutID !== undefined};
        }""")
        assert state == {"count": 1, "retry": False}
        template_browser.evaluate("UixTemplateTest.unbind_template(window.testLate.replacement, true)")
        template_browser.wait_for_function("() => window.testLate.unsubscribed === 1")
    finally:
        template_browser.evaluate("() => { UixTemplateTest.unbind_template(window.testLate.replacement, true); window.testLate.connection.subscribeMessage = window.testLate.original; }")


def test_removed_consumer_releases_pending_retry_subscription(template_browser):
    template_browser.clock.install()
    template_browser.evaluate("""async () => {
      const connection = document.querySelector('home-assistant').hass.connection;
      const original = connection.subscribeMessage;
      const test = window.testPending = {connection, original, attempts: 0, unsubscribed: 0, values: []};
      test.consumer = value => test.values.push(value);
      connection.subscribeMessage = function(callback, message, ...args) {
        if (message.type !== 'render_template' || !message.template.includes('uix_pending_probe')) return original.call(this, callback, message, ...args);
        test.attempts++;
        if (test.attempts === 1) return Promise.reject(new Error('connection lost'));
        test.callback = callback;
        return original.call(this, () => {}, message, ...args).then(unsubscribe => new Promise(resolve => {
          test.release = () => resolve(async () => { test.unsubscribed++; return unsubscribe(); });
        }));
      };
      await UixTemplateTest.bind_template(test.consumer, '{{ 4 }}{#uix_pending_probe#}', {});
    }""")
    try:
        template_browser.wait_for_function("() => window.testPending.attempts === 1")
        template_browser.clock.fast_forward(5000)
        template_browser.wait_for_function("() => window.testPending.attempts === 2 && !!window.testPending.release")
        template_browser.evaluate("UixTemplateTest.unbind_template(window.testPending.consumer, true)")
        template_browser.evaluate("window.testPending.release()")
        template_browser.wait_for_function("() => window.testPending.unsubscribed === 1")
        template_browser.evaluate("window.testPending.callback({result: 'late'})")
        assert template_browser.evaluate("window.testPending.values") == [""]
    finally:
        template_browser.evaluate("() => { UixTemplateTest.unbind_template(window.testPending.consumer, true); window.testPending.connection.subscribeMessage = window.testPending.original; }")


def test_awaited_subscription_failure_preserves_shared_callbacks(template_browser):
    template_browser.evaluate("""async () => {
      const connection = document.querySelector('home-assistant').hass.connection;
      const original = connection.subscribeMessage;
      const t = window.testAwaitedFailure = {connection, original, first: () => {}, second: () => {}};
      connection.subscribeMessage = function(callback, message, ...args) {
        if (message.type !== 'render_template' || !message.template.includes('uix_shared_await_probe')) return original.call(this, callback, message, ...args);
        return original.call(this, callback, message, ...args).then(unsubscribe => new Promise((resolve, reject) => {
          t.fail = async () => { await unsubscribe(); reject(new Error('connection lost')); };
        }));
      };
      t.template = '{{ 1 }}{#uix_shared_await_probe#}';
      await UixTemplateTest.bind_template(t.first, t.template, {});
      UixTemplateTest.bind_template(t.second, t.template, {}, '', false, true)
        .then(() => { t.result = 'unexpected success'; }, error => { t.result = error.message; });
    }""")
    try:
        template_browser.wait_for_function("() => !!window.testAwaitedFailure.fail && Object.values(window.uix_template_cache).some(e => e.template?.includes('uix_shared_await_probe') && e.callbacks.size === 2)")
        template_browser.evaluate("window.testAwaitedFailure.fail()")
        template_browser.wait_for_function("() => !!window.testAwaitedFailure.result")
        assert template_browser.evaluate("window.testAwaitedFailure.result") == 'connection lost'
        assert template_browser.evaluate("() => Object.values(window.uix_template_cache).find(e => e.template?.includes('uix_shared_await_probe'))?.callbacks.size") == 2
        template_browser.evaluate("() => { UixTemplateTest.unbind_template(window.testAwaitedFailure.first, true); UixTemplateTest.unbind_template(window.testAwaitedFailure.second, true); }")
        assert template_browser.evaluate("() => Object.values(window.uix_template_cache).some(e => e.template?.includes('uix_shared_await_probe'))") is False
    finally:
        template_browser.evaluate("() => { const t=window.testAwaitedFailure; UixTemplateTest.unbind_template(t.first, true); UixTemplateTest.unbind_template(t.second, true); t.connection.subscribeMessage=t.original; }")


def test_private_template_bindings_use_distinct_subscriptions(template_browser):
    state = template_browser.evaluate("""async () => {
      const t = window.testPrivateBindings = {first: () => {}, second: () => {}};
      const template = '{{ 2 }}{#uix_private_binding_probe#}';
      await UixTemplateTest.bind_template(t.first, template, {}, '', false, true, true);
      await UixTemplateTest.bind_template(t.second, template, {}, '', false, true, true);
      const keys = Object.getOwnPropertySymbols(window.uix_template_cache).filter(key => window.uix_template_cache[key].template === template);
      return {count: keys.length, distinct: keys[0] !== keys[1]};
    }""")
    try:
        assert state == {'count': 2, 'distinct': True}
        template_browser.evaluate("() => { UixTemplateTest.unbind_template(window.testPrivateBindings.first, true); UixTemplateTest.unbind_template(window.testPrivateBindings.second, true); }")
        assert template_browser.evaluate("() => Object.getOwnPropertySymbols(window.uix_template_cache).some(key => window.uix_template_cache[key].template?.includes('uix_private_binding_probe'))") is False
    finally:
        template_browser.evaluate("() => { UixTemplateTest.unbind_template(window.testPrivateBindings.first, true); UixTemplateTest.unbind_template(window.testPrivateBindings.second, true); }")
