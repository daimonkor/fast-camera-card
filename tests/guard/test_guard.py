"""The integration's guard (custom_components/fast_camera/__init__.py): a copy after a working start, a rollback
after a broken update. Run: pip install pytest-homeassistant-custom-component && pytest tests/guard
Each test installs a copy of the integration into a temp custom_components/ (the guard moves folders around)."""

import json
import os
import re
import shutil
import sys

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from homeassistant.config_entries import ConfigEntryState

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(REPO, "custom_components", "fast_camera")
CARD = os.path.join(REPO, "fast-camera-card.js")


def _set_version(folder, ver):
    m = os.path.join(folder, "manifest.json")
    d = json.load(open(m))
    d["version"] = ver
    json.dump(d, open(m, "w"))
    c = os.path.join(folder, "const.py")
    t = re.sub(r'VERSION = "[^"]+"', f'VERSION = "{ver}"', open(c).read())
    open(c, "w").write(t)
    w = os.path.join(folder, "www", "fast-camera-card.js")
    t = re.sub(r"FCC_VERSION = '[^']+'", f"FCC_VERSION = '{ver}'", open(w).read())
    open(w, "w").write(t)


def _make(folder, ver):
    """A release-like copy of the integration (card in www/) with version ver."""
    shutil.rmtree(folder, ignore_errors=True)
    shutil.copytree(SRC, folder, ignore=shutil.ignore_patterns("__pycache__"))
    os.makedirs(os.path.join(folder, "www"), exist_ok=True)
    shutil.copy(CARD, os.path.join(folder, "www", "fast-camera-card.js"))
    _set_version(folder, ver)


@pytest.fixture
def inst(hass, tmp_path, monkeypatch, enable_custom_integrations):
    # no real web server / frontend in tests: the guard is what is tested here
    from unittest.mock import AsyncMock, MagicMock
    import homeassistant.components.frontend as frontend
    monkeypatch.setattr(frontend, "add_extra_js_url", lambda *a, **k: None)
    hass.http = MagicMock(async_register_static_paths=AsyncMock())
    (tmp_path / "config").mkdir()
    hass.config.config_dir = str(tmp_path / "config")   # the copies go to <config>/.fast_camera_backup
    hass.config.components.update({"http", "websocket_api", "frontend", "ffmpeg"})
    root = tmp_path / "root"
    folder = root / "custom_components" / "fast_camera"
    (root / "custom_components").mkdir(parents=True)
    (root / "custom_components" / "__init__.py").write_text("")
    for k in [k for k in sys.modules if k == "custom_components" or k.startswith("custom_components.")]:
        monkeypatch.delitem(sys.modules, k)
    monkeypatch.syspath_prepend(str(root))
    return str(folder)


def _seed_backup(hass, ver):
    """A copy that an earlier working start of ver would have left."""
    bdir = hass.config.path(".fast_camera_backup")
    _make(os.path.join(bdir, ver), ver)
    shutil.rmtree(os.path.join(bdir, ver, "www"))   # keep the copy light; the source checkout check is skipped without www/
    json.dump({"good": [ver], "bad": {}}, open(os.path.join(bdir, "state.json"), "w"))
    return bdir


async def _setup(hass):
    entry = MockConfigEntry(domain="fast_camera", data={})
    entry.add_to_hass(hass)
    await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done(wait_background_tasks=True)
    return entry


def _notes(hass):
    from homeassistant.components import persistent_notification
    return [n["message"] for n in persistent_notification._async_get_or_create_notifications(hass).values()]


async def test_working_start_saves_a_copy(hass, inst):
    _make(inst, "9.0.0")
    entry = await _setup(hass)
    assert entry.state is ConfigEntryState.LOADED
    bdir = hass.config.path(".fast_camera_backup")
    st = json.load(open(os.path.join(bdir, "state.json")))
    assert st["good"] == ["9.0.0"]
    assert os.path.isfile(os.path.join(bdir, "9.0.0", "core.py"))
    assert os.path.isfile(os.path.join(bdir, "9.0.0", "www", "fast-camera-card.js"))
    assert not os.path.exists(os.path.join(bdir, "9.0.0", "__pycache__"))
    assert hass.services.has_service("fast_camera", "rollback")
    assert "fast_camera" in hass.data


async def test_broken_update_rolls_back_and_runs_the_saved_version(hass, inst):
    bdir = _seed_backup(hass, "9.0.0")
    _make(inst, "9.0.1")
    with open(os.path.join(inst, "core.py"), "a") as f:
        f.write("\ndef broken(:\n")   # a syntax error in the update
    entry = await _setup(hass)
    assert entry.state is ConfigEntryState.LOADED          # the saved version runs at once
    assert "fast_camera" in hass.data
    assert json.load(open(os.path.join(inst, "manifest.json")))["version"] == "9.0.0"   # and is back on disk
    st = json.load(open(os.path.join(bdir, "state.json")))
    assert "9.0.1" in st["bad"] and st["good"] == ["9.0.0"]
    assert os.path.isfile(os.path.join(bdir, "replaced", "core.py"))   # the broken files are kept for a look
    assert any("9.0.0" in n and "9.0.1" in n for n in _notes(hass))
    # a reload in the same run keeps using the saved version
    assert await hass.config_entries.async_reload(entry.entry_id)
    assert entry.state is ConfigEntryState.LOADED


async def test_half_installed_update_rolls_back(hass, inst):
    _seed_backup(hass, "9.0.0")
    _make(inst, "9.0.1")
    _set_version(inst, "9.0.1")
    open(os.path.join(inst, "www", "fast-camera-card.js"), "w").write("const FCC_VERSION = '9.0.0';")   # old card left over
    entry = await _setup(hass)
    # the new code registered its views before the check failed: the saved version needs a restart
    assert entry.state is ConfigEntryState.SETUP_ERROR
    assert json.load(open(os.path.join(inst, "manifest.json")))["version"] == "9.0.0"
    assert any("9.0.0" in n for n in _notes(hass))


async def test_broken_update_without_a_saved_copy(hass, inst):
    _make(inst, "9.0.1")
    with open(os.path.join(inst, "core.py"), "a") as f:
        f.write("\nraise RuntimeError('boom')\n")
    entry = await _setup(hass)
    assert entry.state is ConfigEntryState.SETUP_ERROR
    assert json.load(open(os.path.join(inst, "manifest.json")))["version"] == "9.0.1"   # nothing touched
    assert any("HACS" in n for n in _notes(hass))


async def test_rollback_by_hand(hass, inst):
    _seed_backup(hass, "9.0.0")
    _make(inst, "9.0.1")
    entry = await _setup(hass)
    assert entry.state is ConfigEntryState.LOADED
    await hass.services.async_call("fast_camera", "rollback", {}, blocking=True)
    assert json.load(open(os.path.join(inst, "manifest.json")))["version"] == "9.0.0"
    st = json.load(open(hass.config.path(".fast_camera_backup", "state.json")))
    assert st["good"] == ["9.0.0"] and "9.0.1" in st["bad"]
    assert any("9.0.0" in n for n in _notes(hass))


async def test_keeps_two_versions(hass, inst):
    bdir = _seed_backup(hass, "9.0.0")
    _make(os.path.join(bdir, "8.0.0"), "8.0.0")
    json.dump({"good": ["9.0.0", "8.0.0"], "bad": {}}, open(os.path.join(bdir, "state.json"), "w"))
    _make(inst, "9.0.1")
    await _setup(hass)
    st = json.load(open(os.path.join(bdir, "state.json")))
    assert st["good"] == ["9.0.1", "9.0.0"]
    assert not os.path.exists(os.path.join(bdir, "8.0.0"))
