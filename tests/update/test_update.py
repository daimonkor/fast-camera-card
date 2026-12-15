"""The update entity (custom_components/fast_camera/update.py): HA's update dialog with the "Create backup" switch.
Run: pip install pytest-homeassistant-custom-component && pytest tests/update -o asyncio_mode=auto"""

import io
import json
import os
import shutil
import sys
import zipfile
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry

from homeassistant.components.update import UpdateEntityFeature
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers import issue_registry as ir

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(REPO, "custom_components", "fast_camera")
API = "https://api.github.com/repos/daimonkor/fast-camera-card/releases"
ZIP_URL = "https://github.com/daimonkor/fast-camera-card/releases/download/v9.0.1/fast_camera.zip"


def _version(folder, ver):
    m = os.path.join(folder, "manifest.json")
    d = json.load(open(m))
    d["version"] = ver
    json.dump(d, open(m, "w"))


@pytest.fixture
def inst(hass, tmp_path, monkeypatch, enable_custom_integrations):
    import homeassistant.components.frontend as frontend
    monkeypatch.setattr(frontend, "add_extra_js_url", lambda *a, **k: None)
    hass.http = MagicMock(async_register_static_paths=AsyncMock())
    hass.config.components.update({"http", "websocket_api", "frontend", "ffmpeg"})
    (tmp_path / "config").mkdir()
    hass.config.config_dir = str(tmp_path / "config")
    root = tmp_path / "root"
    folder = root / "custom_components" / "fast_camera"
    shutil.copytree(SRC, folder, ignore=shutil.ignore_patterns("__pycache__"))
    (root / "custom_components" / "__init__.py").write_text("")
    _version(folder, "9.0.0")
    for k in [k for k in sys.modules if k == "custom_components" or k.startswith("custom_components.")]:
        monkeypatch.delitem(sys.modules, k)
    monkeypatch.syspath_prepend(str(root))
    return str(folder)


def _release_zip():
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("manifest.json", json.dumps({"domain": "fast_camera", "version": "9.0.1"}))
        z.writestr("__init__.py", "")
    return buf.getvalue()


async def _setup(hass):
    entry = MockConfigEntry(domain="fast_camera", data={})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


async def test_github_update_with_backup(hass, inst, aioclient_mock):
    rel = {"tag_name": "v9.0.1", "body": "notes", "assets": [{"name": "fast_camera.zip", "browser_download_url": ZIP_URL}]}
    aioclient_mock.get(f"{API}/latest", json=rel)
    aioclient_mock.get(f"{API}/tags/v9.0.1", json=rel)
    aioclient_mock.get(ZIP_URL, content=_release_zip())
    await _setup(hass)
    st = hass.states.get("update.fast_camera_card")
    assert st.state == "on"
    assert st.attributes["installed_version"] == "9.0.0" and st.attributes["latest_version"] == "9.0.1"
    assert st.attributes["supported_features"] & UpdateEntityFeature.BACKUP
    manager = MagicMock(backup_agents={"backup.local": None}, async_create_backup=AsyncMock(), async_delete_filtered_backups=AsyncMock())
    manager.config.data.create_backup.agent_ids = []
    with patch("homeassistant.components.backup.async_get_manager", return_value=manager):
        await hass.services.async_call("update", "install", {"entity_id": "update.fast_camera_card", "backup": True}, blocking=True)
    kw = manager.async_create_backup.call_args.kwargs
    assert kw["include_homeassistant"] and not kw["include_database"] and kw["agent_ids"] == ["backup.local"]
    assert kw["name"] == "Fast Camera Card 9.0.0"
    assert json.load(open(os.path.join(inst, "manifest.json")))["version"] == "9.0.1"   # the release is in place
    assert ir.async_get(hass).async_get_issue("fast_camera", "restart_required")
    assert hass.states.get("update.fast_camera_card").state == "off"


async def test_no_backup_when_switch_off(hass, inst, aioclient_mock):
    rel = {"tag_name": "v9.0.1", "assets": [{"name": "fast_camera.zip", "browser_download_url": ZIP_URL}]}
    aioclient_mock.get(f"{API}/latest", json=rel)
    aioclient_mock.get(f"{API}/tags/v9.0.1", json=rel)
    aioclient_mock.get(ZIP_URL, content=_release_zip())
    await _setup(hass)
    with patch("homeassistant.components.backup.async_get_manager") as gm:
        await hass.services.async_call("update", "install", {"entity_id": "update.fast_camera_card"}, blocking=True)
    gm.assert_not_called()


@pytest.mark.parametrize("hacs_domain", ["hacs", "marketplace"])   # newer HACS registers as "marketplace"
async def test_through_hacs_and_hides_its_entity(hass, inst, aioclient_mock, hacs_domain):
    reg = er.async_get(hass)
    hacs = reg.async_get_or_create("update", hacs_domain, "1482321144", suggested_object_id="fast_camera_card_update")
    hass.states.async_set(hacs.entity_id, "on", {"installed_version": "v9.0.0", "latest_version": "v9.0.2"})
    calls = []

    async def install(call):
        calls.append(call.data)
    entry = await _setup(hass)
    hass.services.async_register("update", "install", install)   # stands in for HACS's install
    st = hass.states.get("update.fast_camera_card")
    assert st.attributes["latest_version"] == "9.0.2"
    assert reg.async_get(hacs.entity_id).hidden_by is er.RegistryEntryHider.INTEGRATION   # not listed twice
    ent = hass.data["entity_components"]["update"].get_entity("update.fast_camera_card")
    await ent.async_install(None, False)
    assert calls and calls[0]["entity_id"] == hacs.entity_id
    assert not aioclient_mock.call_count   # HACS manages it: GitHub is not asked
    await hass.config_entries.async_remove(entry.entry_id)
    assert reg.async_get(hacs.entity_id).hidden_by is None   # HACS's entity is back


async def test_old_copies_are_removed(hass, inst, aioclient_mock):
    aioclient_mock.get(f"{API}/latest", status=404)
    old = os.path.join(hass.config.config_dir, ".fast_camera_backup", "1.33.15")
    os.makedirs(old)
    await _setup(hass)
    await hass.async_block_till_done()
    assert not os.path.exists(os.path.dirname(old))
