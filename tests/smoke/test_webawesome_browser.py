"""Exercise the Web Awesome compatibility build in an actual browser."""

import json
import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]


def test_webawesome_stylesheet_patch_load_orders(tmp_path, ha_page, ha_url, ha_lovelace_url_path):
    source = ROOT / "node_modules/@home-assistant/webawesome/dist/utilities/polyfills/stateset.js"
    config = tmp_path / "rolldown.config.mjs"
    metadata = tmp_path / "transform.json"
    config.write_text(f"""
      import {{ readFileSync, writeFileSync }} from 'node:fs';
      import builds from {json.dumps((ROOT / 'rolldown.config.mjs').as_uri())};
      import compatibility from {json.dumps((ROOT / 'build/webawesome-compatibility.mjs').as_uri())};
      const input = {json.dumps(str(source))};
      const plugin = compatibility();
      const context = {{ error(message) {{ throw new Error(message); }} }};
      const transformed = plugin.transform.call(context, readFileSync(input, 'utf8') + '\\nconst untouchedSelector = ":is(.outside)";', input).code;
      let error = '';
      try {{ plugin.transform.call(context, 'changed source', input); }} catch (e) {{ error = e.message; }}
      writeFileSync({json.dumps(str(metadata))}, JSON.stringify({{ transformed, error }}));
      export default [[], builds[0].plugins, builds[1].plugins].map((plugins, index) => ({{
        input, plugins, platform: 'browser', transform: {{target: 'es2017'}},
        output: {{file: {json.dumps(str(tmp_path))} + '/' + index + '.js', format: 'iife', name: 'states', minify: true}}
      }}));
    """)
    subprocess.run([str(ROOT / "node_modules/.bin/rolldown"), "-c", str(config)], cwd=ROOT, check=True, timeout=60)
    result = json.loads(metadata.read_text())
    assert "typeof CSSStyleSheet" not in result["transformed"]
    assert "Object.defineProperty(CSSStyleSheet.prototype" not in result["transformed"]
    assert '":is(.outside)"' in result["transformed"]
    assert "review the iOS 15 compatibility patch" in result["error"]

    bundles = [(tmp_path / f"{index}.js").read_text() for index in range(3)]
    ha_page.goto(f"{ha_url}/{ha_lovelace_url_path}")
    browser = ha_page.evaluate("""bundles => {
      const make = modern => {
        const frame = document.createElement('iframe');
        document.body.appendChild(frame);
        const win = frame.contentWindow;
        if (!modern) {
          delete win.CSSStyleSheet.prototype.replace;
          delete win.CSSStyleSheet.prototype.replaceSync;
        }
        return {frame, win};
      };
      const load = (win, source) => win.eval(source);
      const descriptor = win => {
        const d = Object.getOwnPropertyDescriptor(win.CSSStyleSheet.prototype, 'replaceSync');
        return d && {configurable: d.configurable, writable: d.writable};
      };
      const old = make(false);
      load(old.win, bundles[0]);
      let repeatedError = '';
      try { load(old.win, bundles[0]); } catch (e) { repeatedError = String(e); }
      old.frame.remove();
      const cases = [];
      for (const patched of bundles.slice(1)) {
        const legacy = make(false);
        load(legacy.win, patched); load(legacy.win, patched);
        const noPatch = !('replaceSync' in legacy.win.CSSStyleSheet.prototype);
        load(legacy.win, bundles[0]);
        const haDescriptor = descriptor(legacy.win);
        legacy.frame.remove();
        const haFirst = make(false);
        load(haFirst.win, bundles[0]);
        const original = haFirst.win.CSSStyleSheet.prototype.replaceSync;
        load(haFirst.win, patched);
        const unchanged = original === haFirst.win.CSSStyleSheet.prototype.replaceSync;
        const element = haFirst.win.document.createElement('div');
        const states = new haFirst.win.states.StateSet(element);
        states.add('active');
        const added = [states.has('active'), element.hasAttribute('state-active')];
        states.delete('active');
        const removed = [states.has('active'), element.hasAttribute('state-active')];
        haFirst.frame.remove();
        const modern = make(true);
        const native = modern.win.CSSStyleSheet.prototype.replaceSync;
        load(modern.win, patched);
        const nativePreserved = native === modern.win.CSSStyleSheet.prototype.replaceSync;
        const modernDescriptor = descriptor(modern.win);
        modern.frame.remove();
        const noCssom = make(true);
        delete noCssom.win.CSSStyleSheet;
        load(noCssom.win, patched);
        const hasStateSetWithoutCssom = typeof noCssom.win.states.StateSet === 'function';
        noCssom.frame.remove();
        const orders = [];
        for (const order of [[patched, bundles[0]], [bundles[0], patched]]) {
          const page = make(true);
          let received;
          Object.defineProperty(page.win.CSSStyleSheet.prototype, 'replaceSync', {
            value(text) { received = text; }, configurable: true, writable: true
          });
          const before = page.win.CSSStyleSheet.prototype.replaceSync;
          for (const code of order) load(page.win, code);
          new page.win.CSSStyleSheet().replaceSync(':state(active) { color: red; }');
          orders.push({received, wrapped: before !== page.win.CSSStyleSheet.prototype.replaceSync, descriptor: descriptor(page.win)});
          page.frame.remove();
        }
        cases.push({noPatch, haDescriptor, unchanged, added, removed, nativePreserved, modernDescriptor, hasStateSetWithoutCssom, orders});
      }
      return {repeatedError, cases};
    }""", bundles)
    assert "redefine" in browser["repeatedError"].lower() or "configur" in browser["repeatedError"].lower()
    for case in browser["cases"]:
        assert case["noPatch"] and case["unchanged"] and case["nativePreserved"] and case["hasStateSetWithoutCssom"]
        assert case["haDescriptor"] == {"configurable": False, "writable": False}
        assert case["modernDescriptor"] == {"configurable": True, "writable": True}
        assert case["added"] == [True, True]
        assert case["removed"] == [False, False]
        for order in case["orders"]:
            assert order == {"received": ":is(:state(active), :--active, [state-active]) { color: red; }", "wrapped": True, "descriptor": {"configurable": True, "writable": True}}
