"""Fast Camera Card's own update entity: the update dialog gets the "Create backup" switch, like add-ons have.

Install = (switch on) a Home Assistant backup first, then the new version:
- through HACS when HACS manages the integration (HACS stays in step and shows nothing extra; its own update entity is
  hidden so the update is not listed twice);
- otherwise straight from the GitHub release (fast_camera.zip), with a "restart" repair.
The backup is HA's own (Settings → System → Backups): Home Assistant settings without the database and without
add-ons, so it is quick; the last one made this way is kept, older ones are deleted.
"""

from __future__ import annotations

import asyncio
import io
import json
import logging
import os
import re
import shutil
import zipfile
from datetime import timedelta
from typing import Any

from homeassistant.components.update import UpdateEntity, UpdateEntityFeature
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import Event, HomeAssistant, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.aiohttp_client import async_get_clientsession
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.event import async_track_state_change_event

from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)
REPO = "daimonkor/fast-camera-card"
REPO_ID = "1482321144"           # GitHub's id of the repo = the unique_id of HACS's update entity for it
HACS_DOMAINS = ("hacs", "marketplace")   # HACS registers its entities under "marketplace" in newer releases


def hacs_entity_id(hass: HomeAssistant) -> str | None:
    """HACS's own update entity for this repo, whatever name HACS's integration has."""
    reg = er.async_get(hass)
    for dom in HACS_DOMAINS:
        if eid := reg.async_get_entity_id("update", dom, REPO_ID):
            return eid
    return None
SCAN_INTERVAL = timedelta(hours=1)
BACKUP_TAG = "fast_camera_update"
HERE = os.path.dirname(os.path.abspath(__file__))


def _read_version(folder: str) -> str | None:
    try:
        with open(os.path.join(folder, "manifest.json"), encoding="utf-8") as f:
            return str(json.load(f).get("version") or "") or None
    except (OSError, ValueError):
        return None
RESTART_ISSUE = "restart_required"


def _plain(v: str | None) -> str | None:
    return v[1:] if v and v[:1] in "vV" and v[1:2].isdigit() else v


def _newer(a: str | None, b: str | None) -> bool:
    """a > b for versions like 1.33.18."""
    def key(v: str) -> tuple:
        return tuple(int(x) if x.isdigit() else -1 for x in re.split(r"[.\-+]", v))
    try:
        return bool(a and b) and key(a) > key(b)
    except ValueError:
        return a != b


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry, async_add_entities) -> None:
    async_add_entities([FastCameraUpdate(hass, entry)], update_before_add=True)


class FastCameraUpdate(UpdateEntity):
    _attr_has_entity_name = True
    _attr_name = None
    _attr_unique_id = "fast_camera_update"
    _attr_title = "Fast Camera Card"
    _attr_supported_features = (
        UpdateEntityFeature.INSTALL | UpdateEntityFeature.BACKUP | UpdateEntityFeature.PROGRESS | UpdateEntityFeature.RELEASE_NOTES
    )
    _attr_should_poll = True

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        self.hass = hass
        self._entry = entry
        self._attr_device_info = DeviceInfo(identifiers={(DOMAIN, "fast_camera")}, name="Fast Camera Card", manufacturer="daimonkor",
                                            entry_type=DeviceEntryType.SERVICE, configuration_url=f"https://github.com/{REPO}")
        self._gh: dict[str, Any] = {}     # the latest GitHub release (used when HACS does not manage the integration)
        self._installed: str | None = None
        self._attr_in_progress = False
        self._attr_update_percentage = None

    # ── where updates come from ──
    def _hacs_entity_id(self) -> str | None:
        return hacs_entity_id(self.hass)

    def _hacs_state(self):
        eid = self._hacs_entity_id()
        return self.hass.states.get(eid) if eid else None

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        eid = self._hacs_entity_id()
        if eid:
            reg = er.async_get(self.hass)
            ent = reg.async_get(eid)
            if ent and ent.hidden_by is None:   # one entry in Settings → Updates: ours (with the backup switch)
                reg.async_update_entity(eid, hidden_by=er.RegistryEntryHider.INTEGRATION)

            @callback
            def _hacs_changed(_: Event) -> None:
                self.async_write_ha_state()

            self.async_on_remove(async_track_state_change_event(self.hass, [eid], _hacs_changed))

    async def async_update(self) -> None:
        self._installed = await self.hass.async_add_executor_job(_read_version, HERE)
        if self._hacs_state() is not None:
            return
        try:
            async with asyncio.timeout(20):
                r = await async_get_clientsession(self.hass).get(f"https://api.github.com/repos/{REPO}/releases/latest",
                                                                 headers={"Accept": "application/vnd.github+json"})
                if r.status != 200:
                    raise RuntimeError(f"HTTP {r.status}")
                self._gh = await r.json()
        except Exception as err:  # noqa: BLE001 — offline / HA still starting: keep the last answer, ask again in a minute
            _LOGGER.debug("GitHub release check failed: %r", err)
            if not self._gh:
                self.hass.loop.call_later(60, lambda: self.async_schedule_update_ha_state(True))

    @property
    def installed_version(self) -> str | None:
        return self._installed

    @property
    def latest_version(self) -> str | None:
        st = self._hacs_state()
        if st is not None:
            latest = _plain(st.attributes.get("latest_version"))
        else:
            latest = _plain(self._gh.get("tag_name"))
        if not latest or not _newer(latest, self._installed):
            return self._installed
        return latest

    @property
    def release_url(self) -> str | None:
        v = self.latest_version
        return f"https://github.com/{REPO}/releases/tag/v{v}" if v else None

    async def async_release_notes(self) -> str | None:
        eid = self._hacs_entity_id()
        if eid and (comp := self.hass.data.get("entity_components", {}).get("update")):
            if (ent := comp.get_entity(eid)) is not None:
                try:
                    return await ent.async_release_notes()
                except Exception:  # noqa: BLE001
                    pass
        return self._gh.get("body")

    # ── install ──
    def _progress(self, pct: int | None, busy: bool = True) -> None:
        self._attr_in_progress = busy
        self._attr_update_percentage = pct if busy else None
        self.async_write_ha_state()

    async def async_install(self, version: str | None, backup: bool, **kwargs: Any) -> None:
        target = version or self.latest_version
        old = self._installed
        try:
            self._progress(None)
            if backup:
                self._progress(5)
                await _ha_backup(self.hass, old)
            self._progress(40)
            if (eid := self._hacs_entity_id()) and self.hass.states.get(eid) is not None:
                await self.hass.services.async_call("update", "install", {"entity_id": eid}, blocking=True)
            else:
                await self._from_github(target)
                _restart_issue(self.hass, old, target)
            self._progress(100)
        finally:
            self._installed = await self.hass.async_add_executor_job(_read_version, HERE)
            self._progress(None, busy=False)

    async def _from_github(self, version: str | None) -> None:
        tag = f"v{_plain(version)}" if version else None
        session = async_get_clientsession(self.hass)
        api = f"https://api.github.com/repos/{REPO}/releases/" + (f"tags/{tag}" if tag else "latest")
        async with asyncio.timeout(30):
            r = await session.get(api, headers={"Accept": "application/vnd.github+json"})
            if r.status != 200:
                raise HomeAssistantError(f"GitHub: release {tag or 'latest'} not found ({r.status})")
            rel = await r.json()
        url = next((a["browser_download_url"] for a in rel.get("assets", []) if a.get("name") == "fast_camera.zip"), None)
        if not url:
            raise HomeAssistantError(f"release {rel.get('tag_name')} has no fast_camera.zip")
        async with asyncio.timeout(180):
            r = await session.get(url)
            if r.status != 200:
                raise HomeAssistantError(f"download failed ({r.status})")
            data = await r.read()
        self._progress(80)
        await self.hass.async_add_executor_job(_put_in_place, self.hass.config.path(".fast_camera_update"), data, _plain(rel.get("tag_name")))


def _put_in_place(work: str, data: bytes, version: str | None) -> None:
    """Unpack the release in a work folder, check it, then swap it with custom_components/fast_camera."""
    inc = os.path.join(work, "new")
    old = os.path.join(work, "old")
    shutil.rmtree(work, ignore_errors=True)
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        for n in z.namelist():
            if n.startswith("/") or ".." in n.split("/"):
                raise HomeAssistantError(f"bad path in the zip: {n}")
        z.extractall(inc)
    try:
        with open(os.path.join(inc, "manifest.json"), encoding="utf-8") as f:
            got = json.load(f).get("version")
    except (OSError, ValueError) as err:
        raise HomeAssistantError(f"not an integration zip: {err}") from err
    if version and got != version:
        raise HomeAssistantError(f"the zip is {got}, expected {version}")
    shutil.move(HERE, old)
    try:
        shutil.move(inc, HERE)
    except Exception:
        shutil.move(old, HERE)
        raise
    shutil.rmtree(work, ignore_errors=True)


async def _ha_backup(hass: HomeAssistant, installed: str | None) -> None:
    """A Home Assistant backup before the update, like add-ons make: HA settings (custom_components included), no
    database, no add-ons. The newest one stays, older ones of ours are deleted."""
    try:
        from homeassistant.components.backup import async_get_manager
    except ImportError as err:
        raise HomeAssistantError("the Backup integration is not available") from err
    try:
        manager = async_get_manager(hass)
    except Exception as err:  # noqa: BLE001
        raise HomeAssistantError(f"backups are not set up: {err}") from err
    agents = list(manager.backup_agents)
    agent = next((a for a in ("hassio.local", "backup.local") if a in agents), agents[0] if agents else None)
    if not agent:
        raise HomeAssistantError("no backup location")
    cfg = manager.config.data.create_backup
    password = cfg.password if cfg.agent_ids else None
    try:
        await manager.async_create_backup(
            agent_ids=[agent], extra_metadata={BACKUP_TAG: DOMAIN}, include_addons=None, include_all_addons=False,
            include_database=False, include_folders=None, include_homeassistant=True,
            name=f"Fast Camera Card {installed or ''}".strip(), password=password)
    except Exception as err:  # noqa: BLE001
        raise HomeAssistantError(f"backup failed: {err}") from err
    try:
        await manager.async_delete_filtered_backups(
            include_filter=lambda b: {k: v for k, v in b.items() if v.extra_metadata.get(BACKUP_TAG) == DOMAIN},
            delete_filter=lambda b: dict(sorted(b.items(), key=lambda i: i[1].date)[:-1]))
    except Exception:  # noqa: BLE001
        _LOGGER.warning("could not delete older Fast Camera Card backups", exc_info=True)


def _restart_issue(hass: HomeAssistant, old: str | None, new: str | None) -> None:
    from homeassistant.helpers import issue_registry as ir

    ir.async_create_issue(hass, DOMAIN, RESTART_ISSUE, is_fixable=True, severity=ir.IssueSeverity.WARNING,
                          translation_key=RESTART_ISSUE, translation_placeholders={"old": old or "?", "new": new or "?"})
