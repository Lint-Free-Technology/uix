"""Theme font lifecycle using the browser's real CSS Font Loading API."""

import json
import subprocess
from pathlib import Path

import pytest


ROOT = Path(__file__).resolve().parents[2]
FONT = ROOT / 'docs/source/assets/fonts/Beon-Regular.woff2'
# Use a separate origin so HA's service worker cannot bypass Playwright's routes.
FONT_ORIGIN = 'https://uix-test-fonts.invalid'
FONT_HEADERS = {'Access-Control-Allow-Origin': '*'}


@pytest.fixture
def font_page(ha_page, ha_url, ha_lovelace_url_path):
    script = subprocess.check_output([
        str(ROOT / 'node_modules/.bin/esbuild'), 'tests/fixtures/theme-fonts-browser.ts',
        '--bundle', '--platform=browser', '--format=iife', '--global-name=UixFontTest',
    ], cwd=ROOT, text=True)
    pending = []
    warnings = []
    ha_page.route(f'{FONT_ORIGIN}/**', lambda route: pending.append(route))
    ha_page.on('console', lambda message: warnings.append(message.text) if message.type == 'warning' and message.text.startswith('UIX:') else None)
    ha_page.goto(f'{ha_url}/{ha_lovelace_url_path}')
    ha_page.wait_for_function("() => !!document.querySelector('home-assistant')?.hass?.themes && window.uixCoordinator?.ready", timeout=15000)
    ha_page.add_script_tag(content=script)
    ha_page.evaluate('window.fontLoader = new UixFontTest.ThemeFonts()')
    yield ha_page, pending, warnings
    ha_page.evaluate("window.fontLoader?.update({theme: 'default', themes: {}})")
    for route in pending:
        try:
            route.abort()
        except Exception:
            pass
    ha_page.unroute(f'{FONT_ORIGIN}/**')


def _wait_requests(page, pending, count):
    for _ in range(100):
        if len(pending) >= count:
            return
        page.wait_for_timeout(50)
    state = page.evaluate("() => ({haReady: !!document.querySelector('home-assistant')?.hass?.themes, uixReady: !!window.uixCoordinator?.ready, fonts: [...document.fonts].filter(face => face.family.startsWith('UIXTest')).map(face => ({family: face.family, status: face.status})), serviceWorker: !!navigator.serviceWorker?.controller})")
    raise AssertionError(f'Expected {count} font requests, got {len(pending)}; browser state: {state}')


def _faces(page):
    return page.evaluate("""() => [...document.fonts].filter(face => face.family.startsWith('UIXTest')).map(face => ({family: face.family, weight: face.weight, status: face.status}))""")


def _theme(entries):
    return {'theme': 'Test', 'themes': {'Test': {'uix-fonts': json.dumps(entries)}}}


def _font(family):
    return {'family': family, 'source': f'url("{FONT_ORIGIN}/{family}.woff2")'}


def test_fonts_parse_yaml_and_deduplicate_variants(font_page):
    page, pending, warnings = font_page
    yaml = '''
UIXTestDashboard:
  source: url("https://uix-test-fonts.invalid/regular.woff2") format("woff2")
  descriptors: {weight: 400, style: normal}
regular-duplicate:
  family: UIXTestDashboard
  source: url("https://uix-test-fonts.invalid/regular.woff2") format("woff2")
  descriptors: {style: normal, weight: "400"}
bold:
  family: UIXTestDashboard
  source: url("https://uix-test-fonts.invalid/bold.woff2")
  descriptors: {weight: "700"}
'''
    config = {'theme': 'Test', 'themes': {'Test': {'uix-fonts': yaml}}}
    page.evaluate('config => {fontLoader.update(config); fontLoader.update(config); fontLoader.update(config, true);}', config)
    _wait_requests(page, pending, 2)
    assert [(face['family'], face['weight']) for face in _faces(page)] == [('UIXTestDashboard', '400'), ('UIXTestDashboard', '700')]
    assert len(pending) == 2
    for route in pending[:]:
        route.fulfill(body=FONT.read_bytes(), content_type='font/woff2', headers=FONT_HEADERS)
    pending.clear()
    page.wait_for_function("() => [...document.fonts].filter(f => f.family === 'UIXTestDashboard').every(f => f.status === 'loaded')")
    assert not warnings


def test_theme_switch_removes_pending_fonts_without_removing_external_faces(font_page):
    page, pending, _ = font_page
    page.evaluate("""() => { window.externalFont = new FontFace('UIXTestExternal', 'local(Arial)'); document.fonts.add(externalFont); }""")
    page.evaluate('config => fontLoader.update(config)', _theme({'old': _font('UIXTestOld'), 'shared': _font('UIXTestShared')}))
    _wait_requests(page, pending, 2)
    page.evaluate('config => fontLoader.update(config)', _theme({'new': _font('UIXTestNew'), 'shared': _font('UIXTestShared')}))
    _wait_requests(page, pending, 3)
    assert [face['family'] for face in _faces(page)] == ['UIXTestExternal', 'UIXTestShared', 'UIXTestNew']
    for route in pending[:]:
        route.fulfill(body=FONT.read_bytes(), content_type='font/woff2', headers=FONT_HEADERS)
    pending.clear()
    page.evaluate("fontLoader.update({theme:'default',themes:{}})")
    assert [face['family'] for face in _faces(page)] == ['UIXTestExternal']
    page.evaluate('document.fonts.delete(window.externalFont)')


def test_invalid_entries_failed_download_and_retry(font_page):
    page, pending, warnings = font_page
    entries = {'null': None, 'missing': {'family': 'Missing source'}, 'badsource': {'family': 'UIXTestBadSource', 'source': 'invalid'}, 'invalid': _font('UIXTestBroken'),
               'unknown': {**_font('UIXTestUnknown'), 'descriptors': {'unknown': 'value'}},
               'badweight': {**_font('UIXTestBadWeight'), 'descriptors': {'weight': True}},
               'good': _font('UIXTestGood')}
    config = _theme(entries)
    page.evaluate('config => fontLoader.update(config)', config)
    _wait_requests(page, pending, 2)
    for route in pending[:]:
        if 'UIXTestBroken' in route.request.url:
            route.abort('failed')
        else:
            route.fulfill(body=FONT.read_bytes(), content_type='font/woff2', headers=FONT_HEADERS)
    pending.clear()
    page.wait_for_function("() => [...document.fonts].filter(f => f.family === 'UIXTestGood').every(f => f.status === 'loaded') && ![...document.fonts].some(f => f.family === 'UIXTestBroken')")
    assert [face['family'] for face in _faces(page)] == ['UIXTestGood']
    assert len(warnings) == 6
    page.evaluate('config => fontLoader.update(config)', config)
    assert len(pending) == 0
    page.evaluate('config => fontLoader.update(config, true)', config)
    _wait_requests(page, pending, 1)
    pending.pop().fulfill(body=FONT.read_bytes(), content_type='font/woff2', headers=FONT_HEADERS)
    page.wait_for_function("() => [...document.fonts].some(f => f.family === 'UIXTestBroken' && f.status === 'loaded')")
    assert len(_faces(page)) == 2
    page.evaluate("fontLoader.update({theme:'Test',themes:{Test:{'uix-fonts':'['}}})")
    assert _faces(page) == []
    page.evaluate("fontLoader.update({theme:'Test',themes:{Test:{'uix-fonts':'- family: Wrong'}}})")
    assert _faces(page) == []


def test_stale_font_failure_does_not_remove_replacement(font_page):
    page, pending, warnings = font_page
    config = _theme({'same': _font('UIXTestSame')})
    page.evaluate("""config => {
      const load = FontFace.prototype.load;
      FontFace.prototype.load = function() {
        FontFace.prototype.load = load;
        return new Promise((resolve, reject) => load.call(this).then(resolve, error => { window.releaseOldFontFailure = () => reject(error); }));
      };
      fontLoader.update(config);
    }""", config)
    _wait_requests(page, pending, 1)
    pending.pop().abort('failed')
    page.wait_for_function("() => !!window.releaseOldFontFailure")
    page.evaluate("config => { fontLoader.update({theme: 'default', themes: {}}); fontLoader.update(config); }", config)
    _wait_requests(page, pending, 1)
    pending.pop().fulfill(body=FONT.read_bytes(), content_type='font/woff2', headers=FONT_HEADERS)
    page.evaluate("window.releaseOldFontFailure()")
    page.wait_for_function("() => [...document.fonts].some(f => f.family === 'UIXTestSame' && f.status === 'loaded')")
    assert [face['family'] for face in _faces(page)] == ['UIXTestSame']
    assert warnings == []


def test_theme_aliases_modes_reload_and_default(font_page):
    page, pending, _ = font_page
    config = {'theme': 'Selected', 'darkMode': False, 'default_theme': 'Selected', 'themes': {
        'Selected': {'uix-theme': 'Fonts'}, 'Legacy': {'card-mod-theme': 'Fonts'},
        'Fonts': {'uix-fonts': json.dumps({'light': _font('UIXTestLight')}),
                  'modes': {'dark': {'uix-fonts': json.dumps({'dark': _font('UIXTestDark')})}}},
    }}
    page.evaluate('config => { window.fontConfig = config; fontLoader.update(config); }', config)
    _wait_requests(page, pending, 1)
    page.evaluate("fontConfig.theme = 'Legacy'; fontLoader.update(fontConfig)")
    assert [face['family'] for face in _faces(page)] == ['UIXTestLight']
    assert len(pending) == 1
    page.evaluate("fontConfig.darkMode = true; fontLoader.update(fontConfig)")
    _wait_requests(page, pending, 2)
    assert [face['family'] for face in _faces(page)] == ['UIXTestDark']
    replacement = json.dumps({'new': _font('UIXTestReloaded')})
    page.evaluate("value => { fontConfig.themes.Fonts.modes.dark['uix-fonts'] = value; fontLoader.update(fontConfig); }", replacement)
    _wait_requests(page, pending, 3)
    assert [face['family'] for face in _faces(page)] == ['UIXTestReloaded']
    page.evaluate("fontConfig.themes.Fonts.modes.dark['uix-fonts'] = '{}'; fontLoader.update(fontConfig)")
    assert _faces(page) == []
    page.evaluate("fontConfig.darkMode = false; fontConfig.theme = 'default'; fontLoader.update(fontConfig)")
    assert [face['family'] for face in _faces(page)] == ['UIXTestLight']
    for route in pending[:]:
        route.fulfill(body=FONT.read_bytes(), content_type='font/woff2', headers=FONT_HEADERS)
    pending.clear()


def test_theme_watcher_loads_and_retries_real_home_assistant_themes(ha, font_page):
    from uix_extensions import _set_theme_file
    from ha_testcontainer.visual.scenario_runner import reset_theme, set_theme
    import os

    page, pending, _ = font_page
    theme = 'uix-font-watcher-test'
    if hasattr(ha, 'get_wrapped_container'):
        result = ha.get_wrapped_container().exec_run(['cat', '/config/themes.yaml'])
        assert result.exit_code == 0
        original = result.output.decode()
    else:
        original = (Path(os.environ['HA_CONFIG_DIR']) / 'themes.yaml').read_text()

    def update_theme(family, wait_for_refresh=True):
        start = page.evaluate('window.fontThemeRefreshes.length') if wait_for_refresh else 0
        value = json.dumps({'font': _font(family)})
        _set_theme_file(None, {'theme': theme, 'values': {'uix-fonts': value}}, ha)
        assert ha.api('POST', 'services/frontend/reload_themes', json={}).ok
        if wait_for_refresh:
            # The real themes_updated event schedules a delayed UIX refresh.
            # Let it finish before deliberately failing a font for retry tests.
            page.wait_for_function("arg => window.fontThemeRefreshes.slice(arg.start).some(value => value.includes(arg.family))", arg={'start': start, 'family': family}, timeout=15000)

    try:
        update_theme('UIXTestWatcher', wait_for_refresh=False)
        set_theme(ha, theme)
        page.reload()
        _wait_requests(page, pending, 1)
        pending.pop().fulfill(body=FONT.read_bytes(), content_type='font/woff2', headers=FONT_HEADERS)
        page.wait_for_function("() => [...document.fonts].some(f => f.family === 'UIXTestWatcher' && f.status === 'loaded')", timeout=15000)
        page.evaluate("""theme => {
          window.fontThemeRefreshes = [];
          document.addEventListener('uix-update', event => {
            if (event.detail?.reason !== 'theme') return;
            const value = document.querySelector('home-assistant')?.hass?.themes?.themes?.[theme]?.['uix-fonts'];
            window.fontThemeRefreshes.push(typeof value === 'string' ? value : '');
          });
          window.initialWatcherFont = [...document.fonts].find(f => f.family === 'UIXTestWatcher');
        }""", theme)
        assert ha.api('POST', 'services/input_boolean/turn_on', json={'entity_id': 'input_boolean.test_boolean'}).ok
        page.wait_for_function("() => document.querySelector('home-assistant').hass.states['input_boolean.test_boolean']?.state === 'on'")
        assert page.evaluate("[...document.fonts].find(f => f.family === 'UIXTestWatcher') === window.initialWatcherFont")
        update_theme('UIXTestWatcherNext')
        _wait_requests(page, pending, 1)
        pending.pop().fulfill(body=FONT.read_bytes(), content_type='font/woff2', headers=FONT_HEADERS)
        page.wait_for_function("() => [...document.fonts].some(f => f.family === 'UIXTestWatcherNext' && f.status === 'loaded')", timeout=15000)
        assert not any(face['family'] == 'UIXTestWatcher' for face in _faces(page))
        update_theme('UIXTestWatcherRetry')
        _wait_requests(page, pending, 1)
        pending.pop().abort('failed')
        page.wait_for_function("() => ![...document.fonts].some(f => f.family === 'UIXTestWatcherRetry')", timeout=15000)
        page.evaluate("document.querySelector('home-assistant').dispatchEvent(new Event('settheme'))")
        _wait_requests(page, pending, 1)
        pending.pop().fulfill(body=FONT.read_bytes(), content_type='font/woff2', headers=FONT_HEADERS)
        page.wait_for_function("() => [...document.fonts].some(f => f.family === 'UIXTestWatcherRetry' && f.status === 'loaded')", timeout=15000)
        update_theme('UIXTestWatcherFrame')
        _wait_requests(page, pending, 1)
        pending.pop().abort('failed')
        page.wait_for_function("() => ![...document.fonts].some(f => f.family === 'UIXTestWatcherFrame')", timeout=15000)
        page.evaluate("window.dispatchEvent(new Event('uix-frame-hass-update'))")
        _wait_requests(page, pending, 1)
        pending.pop().fulfill(body=FONT.read_bytes(), content_type='font/woff2', headers=FONT_HEADERS)
        page.wait_for_function("() => [...document.fonts].some(f => f.family === 'UIXTestWatcherFrame' && f.status === 'loaded')", timeout=15000)
        update_theme('UIXTestWatcherReload')
        _wait_requests(page, pending, 1)
        pending.pop().abort('failed')
        page.wait_for_function("() => ![...document.fonts].some(f => f.family === 'UIXTestWatcherReload')", timeout=15000)
        assert ha.api('POST', 'services/frontend/reload_themes', json={}).ok
        _wait_requests(page, pending, 1)
        pending.pop().fulfill(body=FONT.read_bytes(), content_type='font/woff2', headers=FONT_HEADERS)
        page.wait_for_function("() => [...document.fonts].some(f => f.family === 'UIXTestWatcherReload' && f.status === 'loaded')", timeout=15000)
    finally:
        ha.api('POST', 'services/input_boolean/turn_off', json={'entity_id': 'input_boolean.test_boolean'})
        _set_theme_file(None, {'content': original}, ha)
        ha.api('POST', 'services/frontend/reload_themes', json={})
        reset_theme(ha)
