"""Theme media sources through Home Assistant templates and media resolution."""

import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]


def test_theme_media_source_rejects_stale_resolutions_and_retries(ha, ha_page, ha_url, ha_lovelace_url_path):
    script = subprocess.check_output([
        str(ROOT / 'node_modules/.bin/esbuild'), 'tests/fixtures/theme-media-source-browser.ts',
        '--bundle', '--platform=browser', '--format=iife', '--global-name=UixMediaTest',
    ], cwd=ROOT, text=True)
    entity = 'sensor.uix_media_test_source'
    first = 'media-source://media_source/local/birthday.jpg'
    second = 'media-source://media_source/local/kitchen.jpg'
    try:
        assert ha.api('POST', f'states/{entity}', json={'state': first}).ok
        ha_page.goto(f'{ha_url}/{ha_lovelace_url_path}')
        ha_page.wait_for_function("id => !!document.querySelector('home-assistant')?.hass?.states?.[id] && !!document.querySelector('home-assistant')?.hass?.user && !!window.uixCoordinator?.ready", arg=entity, timeout=15000)
        ha_page.add_script_tag(content=script)
        ha_page.evaluate("""entity => {
          const hass = document.querySelector('home-assistant').hass;
          const connection = hass.connection, original = connection.sendMessagePromise;
          window.mediaTest = {connection, original, pending: [], events: 0, timers: new Map(), setTimeout: window.setTimeout};
          window.setTimeout = function(callback, delay, ...args) {
            const id = window.mediaTest.setTimeout.call(window, callback, delay, ...args);
            window.mediaTest.timers.set(id, delay);
            return id;
          };
          window.addEventListener('uix-media-source-update', () => window.mediaTest.events++);
          connection.sendMessagePromise = function(message, ...args) {
            const actual = original.call(this, message, ...args);
            if (message.type !== 'media_source/resolve_media') return actual;
            return actual.then(result => new Promise((resolve, reject) => {
              window.mediaTest.pending.push({source: message.media_content_id, resolve: () => resolve(result), reject: () => reject(new Error('temporary failure'))});
            }));
          };
          const registry = window.mediaTest.registry = new UixMediaTest.ThemeMediaSource();
          registry.update({theme:'Test', themes:{Test:{'uix-media-source': `person:\\n  template: "{{ states('${entity}') }}"\\n  refresh: 6h`}}});
        }""", entity)
        ha_page.wait_for_function("source => window.mediaTest.pending.some(p => p.source === source)", arg=first, timeout=15000)
        assert ha.api('POST', f'states/{entity}', json={'state': second}).ok
        ha_page.wait_for_function("source => window.mediaTest.pending.some(p => p.source === source)", arg=second, timeout=15000)
        ha_page.evaluate("source => window.mediaTest.pending.filter(p => p.source === source).slice(-1)[0].resolve()", second)
        ha_page.wait_for_function("() => document.documentElement.style.getPropertyValue('--uix-media-source-person').includes('kitchen.jpg')", timeout=15000)
        current = ha_page.evaluate("""() => ({plain: UixMediaTest.readMediaSourceCssValue(document.documentElement.style.getPropertyValue('--uix-media-source-person')),
          image: document.documentElement.style.getPropertyValue('--uix-media-source-person-url')})""")
        assert 'kitchen.jpg' in current['plain']
        assert current['image'].startswith('url(') and 'kitchen.jpg' in current['image']
        assert ha_page.evaluate("window.mediaTest.timers.get(window.mediaTest.registry.entries.get('person').timer)") == 21600000
        ha_page.evaluate("source => window.mediaTest.pending.filter(p => p.source === source).forEach(p => p.resolve())", first)
        ha_page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
        assert 'kitchen.jpg' in ha_page.evaluate("document.documentElement.style.getPropertyValue('--uix-media-source-person')")
        assert ha.api('POST', f'states/{entity}', json={'state': ''}).ok
        ha_page.wait_for_function("() => !document.documentElement.style.getPropertyValue('--uix-media-source-person')", timeout=15000)
        assert ha_page.evaluate("document.documentElement.style.getPropertyValue('--uix-media-source-person-url')") == ''
        ha_page.evaluate("window.mediaTest.previousCount = window.mediaTest.pending.length")
        assert ha.api('POST', f'states/{entity}', json={'state': first}).ok
        ha_page.wait_for_function("() => window.mediaTest.pending.length > window.mediaTest.previousCount", timeout=15000)
        ha_page.evaluate("window.mediaTest.pending[window.mediaTest.pending.length - 1].reject()")
        ha_page.wait_for_function("() => !!window.mediaTest.registry.entries.get('person').timer", timeout=15000)
        assert ha_page.evaluate("window.mediaTest.timers.get(window.mediaTest.registry.entries.get('person').timer)") == 60000
        assert ha_page.evaluate("document.documentElement.style.getPropertyValue('--uix-media-source-person')") == ''
        ha_page.evaluate("() => {window.mediaTest.previousCount = window.mediaTest.pending.length; window.mediaTest.registry.refresh();}")
        ha_page.wait_for_function("() => window.mediaTest.pending.length > window.mediaTest.previousCount", timeout=15000)
        ha_page.evaluate("window.mediaTest.pending[window.mediaTest.pending.length - 1].resolve()")
        ha_page.wait_for_function("() => document.documentElement.style.getPropertyValue('--uix-media-source-person').includes('birthday.jpg')", timeout=15000)
        ha_page.evaluate("() => {window.mediaTest.previousCount = window.mediaTest.pending.length; window.mediaTest.registry.refresh();}")
        ha_page.wait_for_function("() => window.mediaTest.pending.length > window.mediaTest.previousCount", timeout=15000)
        ha_page.evaluate("window.mediaTest.registry.update({theme:'Test', themes:{Test:{'uix-media-source':'{}'}}})")
        ha_page.evaluate("window.mediaTest.pending[window.mediaTest.pending.length - 1].resolve()")
        ha_page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
        assert ha_page.evaluate("document.documentElement.style.getPropertyValue('--uix-media-source-person')") == ''
        assert ha_page.evaluate("window.mediaTest.registry.entries.size") == 0
        assert ha_page.evaluate("window.mediaTest.events") >= 4
    finally:
        ha_page.evaluate("""() => { const t = window.mediaTest; if (t) {t.registry?.update({theme:'Test', themes:{Test:{'uix-media-source':'{}'}}}); t.connection.sendMessagePromise = t.original; window.setTimeout = t.setTimeout;} }""")
        ha.api('DELETE', f'states/{entity}')


def test_media_subscription_retry_does_not_orphan_shared_template_consumer(ha, ha_page, ha_url, ha_lovelace_url_path):
    script = subprocess.check_output([
        str(ROOT / 'node_modules/.bin/esbuild'), 'tests/fixtures/theme-media-source-browser.ts',
        '--bundle', '--platform=browser', '--format=iife', '--global-name=UixMediaTest',
    ], cwd=ROOT, text=True)
    entity = 'sensor.uix_media_shared_source'
    first = 'media-source://media_source/local/birthday.jpg'
    second = 'media-source://media_source/local/kitchen.jpg'
    try:
        assert ha.api('POST', f'states/{entity}', json={'state': first}).ok
        ha_page.goto(f'{ha_url}/{ha_lovelace_url_path}')
        ha_page.wait_for_function("id => !!document.querySelector('home-assistant')?.hass?.states?.[id] && !!document.querySelector('home-assistant')?.hass?.user && !!window.uixCoordinator?.ready", arg=entity, timeout=15000)
        ha_page.add_script_tag(content=script)
        ha_page.evaluate("""async entity => {
          const hass = document.querySelector('home-assistant').hass;
          const connection = hass.connection;
          const original = connection.subscribeMessage;
          const t = window.sharedMedia = {connection, original, attempts: 0, unsubscribed: 0, values: []};
          t.template = `{{ states('${entity}') }}{#uix_media_shared_probe#}`;
          t.consumer = value => t.values.push(value);
          connection.subscribeMessage = function(callback, message, ...args) {
            if (message.type !== 'render_template' || !message.template.includes('uix_media_shared_probe')) return original.call(this, callback, message, ...args);
            t.attempts++;
            if (t.attempts === 2) return Promise.reject(new Error('temporary subscription failure'));
            return original.call(this, callback, message, ...args).then(unsubscribe => async () => { t.unsubscribed++; return unsubscribe(); });
          };
          await UixMediaTest.bind_template(t.consumer, t.template, {});
          t.registry = new UixMediaTest.ThemeMediaSource();
          t.registry.update({theme:'Test', themes:{Test:{'uix-media-source': JSON.stringify({person: t.template})}}});
        }""", entity)
        ha_page.wait_for_function("() => window.sharedMedia.attempts === 2 && !!window.sharedMedia.registry.entries.get('person').subscriptionRetry", timeout=15000)
        ha_page.wait_for_function("value => window.sharedMedia.values.includes(value)", arg=first, timeout=15000)
        assert ha.api('POST', f'states/{entity}', json={'state': second}).ok
        ha_page.wait_for_function("value => window.sharedMedia.values.includes(value)", arg=second, timeout=15000)
        ha_page.evaluate("window.sharedMedia.registry.refresh()")
        ha_page.wait_for_function("() => window.sharedMedia.attempts === 3 && document.documentElement.style.getPropertyValue('--uix-media-source-person').includes('kitchen.jpg')", timeout=15000)
        ha_page.evaluate("document.dispatchEvent(new CustomEvent('uix-update', {detail: {variablesChanged: true}}))")
        ha_page.wait_for_function("() => window.sharedMedia.attempts === 4 && window.sharedMedia.unsubscribed >= 1 && document.documentElement.style.getPropertyValue('--uix-media-source-person').includes('kitchen.jpg')", timeout=15000)
        ha_page.evaluate("window.sharedMedia.registry.update({theme:'Test', themes:{Test:{'uix-media-source':'{}'}}})")
        ha_page.wait_for_function("() => window.sharedMedia.unsubscribed >= 2", timeout=15000)
        assert ha.api('POST', f'states/{entity}', json={'state': first}).ok
        ha_page.wait_for_function("value => window.sharedMedia.values[window.sharedMedia.values.length - 1] === value", arg=first, timeout=15000)
        assert ha_page.evaluate("document.documentElement.style.getPropertyValue('--uix-media-source-person')") == ''
        ha_page.evaluate("UixMediaTest.unbind_template(window.sharedMedia.consumer, true)")
        ha_page.wait_for_function("() => window.sharedMedia.unsubscribed === 3", timeout=15000)
    finally:
        ha_page.evaluate("""() => { const t=window.sharedMedia; if (t) {t.registry?.update({theme:'Test',themes:{Test:{'uix-media-source':'{}'}}}); UixMediaTest.unbind_template(t.consumer, true); t.connection.subscribeMessage = t.original;} }""")
        ha.api('DELETE', f'states/{entity}')


def test_macro_changes_rebind_media_template_and_ignore_old_results(ha_page, ha_url, ha_lovelace_url_path):
    logs = []
    ha_page.on('console', lambda message: logs.append(message.text))
    script = subprocess.check_output([
        str(ROOT / 'node_modules/.bin/esbuild'), 'tests/fixtures/theme-media-source-browser.ts',
        '--bundle', '--platform=browser', '--format=iife', '--global-name=UixMediaTest',
    ], cwd=ROOT, text=True)
    ha_page.goto(f'{ha_url}/{ha_lovelace_url_path}')
    ha_page.wait_for_function("() => !!document.querySelector('home-assistant')?.hass?.connection && !!document.querySelector('home-assistant')?.hass?.user && !!window.uixCoordinator?.ready", timeout=15000)
    ha_page.add_script_tag(content=script)
    ha_page.evaluate("""() => {
      const connection = document.querySelector('home-assistant').hass.connection;
      const original = connection.subscribeMessage;
      const t = window.macroMedia = {connection, original, messages: [], callbacks: [], unsubscribed: 0};
      connection.subscribeMessage = function(callback, message, ...args) {
        if (message.type !== 'render_template' || !message.template.includes('uix_media_macro_probe')) return original.call(this, callback, message, ...args);
        t.messages.push(message); t.callbacks.push(callback);
        return original.call(this, callback, message, ...args).then(unsubscribe => async () => {t.unsubscribed++; return unsubscribe();});
      };
      t.registry = new UixMediaTest.ThemeMediaSource();
      t.config = `person: "{{ picture() }} {# uix.debug uix_media_macro_probe #}"`;
      t.update = file => t.registry.update({theme:'Test', themes:{Test:{'uix-media-source':t.config,
        'uix-macros-yaml': `picture:\\n  template: media-source://media_source/local/${file}`}}});
      t.update('birthday.jpg');
    }""")
    try:
        ha_page.wait_for_function("() => window.macroMedia.messages.length >= 1 && document.documentElement.style.getPropertyValue('--uix-media-source-person').includes('birthday.jpg')", timeout=15000)
        ha_page.evaluate("() => {const t=window.macroMedia; t.previousCallback=t.callbacks[t.callbacks.length-1]; t.previousCount=t.messages.length; t.previousUnsubscribed=t.unsubscribed;}")
        message = ha_page.evaluate("window.macroMedia.messages[window.macroMedia.previousCount - 1]")
        assert 'macro picture' in message['template'] and 'birthday.jpg' in message['template']
        assert message['report_errors'] is True
        assert 'UIX: Binding template' in logs
        assert 'UIX: Template updated' in logs
        ha_page.evaluate("window.macroMedia.update('kitchen.jpg')")
        ha_page.wait_for_function("() => window.macroMedia.messages.length > window.macroMedia.previousCount && document.documentElement.style.getPropertyValue('--uix-media-source-person').includes('kitchen.jpg')", timeout=15000)
        assert 'kitchen.jpg' in ha_page.evaluate("window.macroMedia.messages[window.macroMedia.messages.length - 1].template")
        ha_page.evaluate("window.macroMedia.previousCallback({result:'media-source://media_source/local/birthday.jpg'})")
        ha_page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
        assert 'kitchen.jpg' in ha_page.evaluate("document.documentElement.style.getPropertyValue('--uix-media-source-person')")
        ha_page.evaluate("window.macroMedia.registry.update({theme:'Test',themes:{Test:{'uix-media-source':'{}'}}})")
        ha_page.wait_for_function("() => window.macroMedia.unsubscribed >= window.macroMedia.previousUnsubscribed + 2", timeout=15000)
        assert ha_page.evaluate("document.documentElement.style.getPropertyValue('--uix-media-source-person')") == ''
    finally:
        ha_page.evaluate("""() => { const t=window.macroMedia; if (t) {t.registry.update({theme:'Test',themes:{Test:{'uix-media-source':'{}'}}}); t.connection.subscribeMessage=t.original;} }""")
