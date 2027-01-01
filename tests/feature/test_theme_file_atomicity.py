"""Home Assistant can reload themes while the test harness replaces the file."""

import os
import time
from pathlib import Path
from threading import Event, Thread

from uix_extensions import _set_theme_file


def test_theme_file_remains_readable_during_concurrent_reloads(ha):
    if hasattr(ha, 'get_wrapped_container'):
        result = ha.get_wrapped_container().exec_run(['cat', '/config/themes.yaml'])
        assert result.exit_code == 0
        original = result.output.decode()
    else:
        original = (Path(os.environ['HA_CONFIG_DIR']) / 'themes.yaml').read_text()

    # Both versions are valid YAML. Repeatedly replace a large file while HA
    # parses it to exercise the same host/container timing as visual scenarios.
    versions = [original, original + '\n# ' + ('x' * 250000) + '\n']
    stop = Event()
    ready = Event()
    errors = []
    writes = []

    def replace_themes():
        try:
            while not stop.is_set():
                _set_theme_file(None, {'content': versions[len(writes) % 2]}, ha)
                writes.append(1)
                ready.set()
                stop.wait(0.01)
        except Exception as error:
            errors.append(error)
            ready.set()

    writer = Thread(target=replace_themes, daemon=True)
    writer.start()
    try:
        assert ready.wait(15), 'Theme writer did not start'
        assert not errors, errors
        deadline = time.monotonic() + 15
        reloads = 0
        while reloads < 8 or len(writes) < 2:
            assert time.monotonic() < deadline, 'Theme reloads did not overlap file updates'
            response = ha.api('POST', 'services/frontend/reload_themes', json={})
            assert response.ok, response.text
            reloads += 1
        assert not errors, errors
    finally:
        stop.set()
        writer.join(timeout=15)
        assert not writer.is_alive(), 'Theme writer did not stop'
        _set_theme_file(None, {'content': original}, ha)
        assert ha.api('POST', 'services/frontend/reload_themes', json={}).ok
