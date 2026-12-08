"""Fast Camera Card — a guard that keeps the integration working after a bad update.

The working code is in core.py. This file stays small and only does this:
- after each start that works, it saves a copy of the whole integration folder (the card inside included) to
  <config>/.fast_camera_backup/<version>/, the last KEEP working versions. HACS replaces custom_components/fast_camera on
  an update, so the copies live outside it;
- if the installed version does not start (import error, setup error, files of different versions), it puts the newest
  saved working version back into custom_components/fast_camera, runs it at once (no restart needed when possible) and
  says so in a notification;
- services fast_camera.backup (save the running version now) and fast_camera.rollback (go back to the previous saved
  version by hand, when an update starts but works badly).
Only the standard library and core HA here: this file has to work even when the rest of the update is broken.
"""

from __future__ import annotations

import importlib
import json
import logging
import os
import re
import shutil
import sys
import time
import traceback
import types
from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, ServiceCall
from homeassistant.exceptions import ConfigEntryNotReady

DOMAIN = "fast_camera"
HERE = os.path.dirname(os.path.abspath(__file__))
KEEP = 2                     # working versions kept
BACKUP = ".fast_camera_backup"
STATE = "state.json"
NOTE_ID = "fast_camera_rollback"

_LOGGER = logging.getLogger(__name__)

try:   # the package import runs in HA's import executor, so this import does too
    from . import core as _core
    _IMPORT_ERR: str | None = None
except Exception:  # noqa: BLE001 — any error of the new code (syntax, a missing name…) means: roll back
    _core = None
    _IMPORT_ERR = traceback.format_exc()

_active: types.ModuleType | None = None   # the code that runs now: core, or a saved version's core after a rollback
_fallback: types.ModuleType | None = None  # a saved version started in place in this HA run (a reload keeps using it)


# ── files (executor) ────────────────────────────────────────────────────────────────────────────────────────────

def _bdir(hass: HomeAssistant) -> str:
    return hass.config.path(BACKUP)


def _safe(ver: str) -> str:
    return re.sub(r"[^0-9A-Za-z._-]", "_", ver) or "unknown"


def _read_version(folder: str) -> str | None:
    try:
        with open(os.path.join(folder, "manifest.json"), encoding="utf-8") as f:
            return str(json.load(f).get("version") or "") or None
    except (OSError, ValueError):
        return None


def _load_state(bdir: str) -> dict[str, Any]:
    try:
        with open(os.path.join(bdir, STATE), encoding="utf-8") as f:
            st = json.load(f)
    except (OSError, ValueError):
        st = {}
    st.setdefault("good", [])
    st.setdefault("bad", {})
    st["good"] = [v for v in st["good"] if os.path.isfile(os.path.join(bdir, _safe(v), "manifest.json"))]
    return st


def _save_state(bdir: str, st: dict[str, Any]) -> None:
    os.makedirs(bdir, exist_ok=True)
    tmp = os.path.join(bdir, STATE + ".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(st, f, indent=1, ensure_ascii=False)
    os.replace(tmp, os.path.join(bdir, STATE))


def _self_check(ver: str | None, mod: types.ModuleType) -> str | None:
    """What is wrong with the installed files, or None. A half-finished update leaves files of different versions."""
    if not ver:
        return "manifest.json has no version"
    const_ver = getattr(sys.modules.get(f"{mod.__package__}.const"), "VERSION", None)
    if const_ver != ver:
        return f"const.py is {const_ver}, manifest.json is {ver}"
    card = os.path.join(os.path.dirname(mod.__file__), "www", "fast-camera-card.js")
    if os.path.isdir(os.path.dirname(card)):   # a release (the card inside); a source checkout has no www/
        try:
            with open(card, encoding="utf-8") as f:
                m = re.search(r"FCC_VERSION = '([^']+)'", f.read())
        except OSError as err:
            return f"card file: {err}"
        if not m or m.group(1) != ver:
            return f"the card is {m.group(1) if m else 'unreadable'}, the integration is {ver}"
    return None


def _backup(bdir: str, ver: str) -> bool:
    """Save the running version (once per version). True when a new copy was made."""
    st = _load_state(bdir)
    st["bad"].pop(ver, None)
    if ver in st["good"]:
        _save_state(bdir, st)
        return False
    os.makedirs(bdir, exist_ok=True)
    dst = os.path.join(bdir, _safe(ver))
    tmp = dst + ".tmp"
    shutil.rmtree(tmp, ignore_errors=True)
    shutil.copytree(HERE, tmp, ignore=shutil.ignore_patterns("__pycache__", "*.pyc"))
    shutil.rmtree(dst, ignore_errors=True)
    os.replace(tmp, dst)
    st["good"] = [ver, *[v for v in st["good"] if v != ver]]
    for old in st["good"][KEEP:]:
        shutil.rmtree(os.path.join(bdir, _safe(old)), ignore_errors=True)
    st["good"] = st["good"][:KEEP]
    st["saved_at"] = {**st.get("saved_at", {}), ver: time.strftime("%Y-%m-%d %H:%M:%S")}
    st["saved_at"] = {v: t for v, t in st["saved_at"].items() if v in st["good"]}
    _save_state(bdir, st)
    return True


def _pick(bdir: str, not_ver: str | None, bad: str | None, why: str) -> str | None:
    """Mark `bad` (when given) and return the newest saved working version other than not_ver."""
    st = _load_state(bdir)
    if bad:
        st["bad"][bad] = why[-500:]
        st["good"] = [v for v in st["good"] if v != bad]
        _save_state(bdir, st)
    return next((v for v in st["good"] if v != not_ver), None)


def _restore(bdir: str, ver: str) -> None:
    """Put the saved copy into custom_components/fast_camera. The replaced files stay in <backup>/replaced/ until the next rollback."""
    src = os.path.join(bdir, _safe(ver))
    tmp = os.path.join(bdir, ".restore")
    old = os.path.join(bdir, "replaced")
    shutil.rmtree(tmp, ignore_errors=True)
    shutil.copytree(src, tmp)
    shutil.rmtree(old, ignore_errors=True)
    shutil.move(HERE, old)
    try:
        shutil.move(tmp, HERE)
    except Exception:
        shutil.move(old, HERE)   # put it back as it was rather than leave no integration at all
        raise


def _load_saved(bdir: str, ver: str) -> types.ModuleType:
    """Import a saved version's core.py under its own package name (the broken one may still sit in sys.modules)."""
    path = os.path.join(bdir, _safe(ver))
    name = f"{__name__}_saved_{re.sub(r'[^0-9A-Za-z]', '_', ver)}"
    if not os.path.isfile(os.path.join(path, "core.py")):
        raise ImportError(f"saved version {ver} has no core.py")
    pkg = types.ModuleType(name)
    pkg.__path__ = [path]
    pkg.__package__ = name
    sys.modules[name] = pkg
    return importlib.import_module(f"{name}.core")


# ── notifications ───────────────────────────────────────────────────────────────────────────────────────────────

def _notify(hass: HomeAssistant, ru: str, en: str) -> None:
    from homeassistant.components import persistent_notification

    ru_lang = str(hass.config.language or "").lower().startswith("ru")
    persistent_notification.async_create(hass, ru if ru_lang else en, "Fast Camera Card", NOTE_ID)


# ── HA entry points ─────────────────────────────────────────────────────────────────────────────────────────────

async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    global _active
    bdir = _bdir(hass)
    ver = await hass.async_add_executor_job(_read_version, HERE)
    mod = _fallback or _core
    why: str | None = None if _fallback else _IMPORT_ERR
    started = False
    if mod is not None:
        try:
            started = bool(await mod.async_setup_entry(hass, entry))
            why = None if started else "setup returned False"
            if started:
                why = await hass.async_add_executor_job(_self_check, ver, mod)
        except ConfigEntryNotReady:
            raise
        except Exception:  # noqa: BLE001
            why = traceback.format_exc()
    _register_services(hass)
    if why is None:
        _active = mod
        entry.async_create_background_task(hass, _save_working(hass, bdir, ver), "fast_camera backup")
        return True

    _LOGGER.error("Fast Camera Card %s does not start: %s", ver, why)
    if started:
        try:
            await mod.async_unload_entry(hass, entry)
        except Exception:  # noqa: BLE001
            _LOGGER.debug("unload after a failed check", exc_info=True)
    return await _rollback_now(hass, entry, bdir, ver, why)


async def _save_working(hass: HomeAssistant, bdir: str, ver: str | None) -> None:
    if not ver:
        return
    try:
        if await hass.async_add_executor_job(_backup, bdir, ver):
            _LOGGER.info("Fast Camera Card %s works: saved a copy in %s", ver, bdir)
    except Exception:  # noqa: BLE001 — a full disk etc. must not break the integration itself
        _LOGGER.warning("could not save a copy of Fast Camera Card %s", ver, exc_info=True)


async def _rollback_now(hass: HomeAssistant, entry: ConfigEntry, bdir: str, bad: str | None, why: str) -> bool:
    """The installed version does not start: back to the newest saved working one, and run it now when possible."""
    global _active, _fallback
    short = why.strip().splitlines()[-1][:300] if why.strip() else "?"
    target = await hass.async_add_executor_job(_pick, bdir, bad, bad, why)
    if not target:
        _notify(hass,
                f"Обновление Fast Camera Card {bad} не запускается ({short}). Сохранённой рабочей версии нет, откатиться не к чему: "
                "переустановите предыдущую версию в HACS (⋮ → Скачать → выбрать версию).",
                f"Fast Camera Card {bad} does not start ({short}). There is no saved working version to go back to: "
                "reinstall the previous version in HACS (⋮ → Redownload → pick a version).")
        return False
    try:
        await hass.async_add_executor_job(_restore, bdir, target)
    except Exception:  # noqa: BLE001
        _LOGGER.error("rollback to %s failed", target, exc_info=True)
        _notify(hass, f"Fast Camera Card {bad} не запускается, а вернуть {target} не удалось — подробности в журнале.",
                f"Fast Camera Card {bad} does not start and putting {target} back failed — see the log.")
        return False
    _LOGGER.warning("Fast Camera Card: rolled back from %s to %s", bad, target)
    running = False
    if not hass.data.get(f"{DOMAIN}_registered"):   # the broken code registered nothing: the saved one can start right now
        try:
            mod = await hass.async_add_import_executor_job(_load_saved, bdir, target)
            running = bool(await mod.async_setup_entry(hass, entry))
            if running:
                _active = _fallback = mod
        except Exception:  # noqa: BLE001
            _LOGGER.error("saved version %s did not start in place", target, exc_info=True)
    tail_ru = "Она уже работает." if running else "Перезапустите Home Assistant, чтобы она заработала."
    tail_en = "It is running now." if running else "Restart Home Assistant to run it."
    _notify(hass,
            f"Обновление Fast Camera Card {bad} не запустилось ({short}). Возвращена сохранённая рабочая версия {target}. {tail_ru} "
            f"HACS снова предложит обновление — ставьте, когда выйдет исправленная версия.",
            f"The Fast Camera Card {bad} update did not start ({short}). The saved working version {target} is back. {tail_en} "
            "HACS will offer the update again — install it once a fixed version is out.")
    return running


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    global _active
    mod, _active = _active, None
    return bool(await mod.async_unload_entry(hass, entry)) if mod else True


def _register_services(hass: HomeAssistant) -> None:
    if hass.services.has_service(DOMAIN, "rollback"):
        return
    from homeassistant.helpers.service import async_register_admin_service
    import voluptuous as vol

    async def backup(call: ServiceCall) -> None:
        ver = await hass.async_add_executor_job(_read_version, HERE)
        made = await hass.async_add_executor_job(_backup, _bdir(hass), ver or "unknown")
        _LOGGER.info("Fast Camera Card %s: %s", ver, "saved" if made else "already saved")

    async def rollback(call: ServiceCall) -> None:
        bdir = _bdir(hass)
        ver = await hass.async_add_executor_job(_read_version, HERE)
        target = await hass.async_add_executor_job(_pick, bdir, ver, ver, "rolled back by hand (fast_camera.rollback)")
        if not target:
            _notify(hass, "Нет сохранённой версии Fast Camera Card старее текущей — откатываться не к чему.",
                    "There is no saved Fast Camera Card version other than the running one to go back to.")
            return
        await hass.async_add_executor_job(_restore, bdir, target)
        _LOGGER.warning("Fast Camera Card: rolled back by hand from %s to %s", ver, target)
        if call.data.get("restart"):
            await hass.services.async_call("homeassistant", "restart")
            return
        _notify(hass, f"Fast Camera Card: вместо {ver} установлена сохранённая версия {target}. Перезапустите Home Assistant.",
                f"Fast Camera Card: saved version {target} is installed in place of {ver}. Restart Home Assistant.")

    async_register_admin_service(hass, DOMAIN, "backup", backup, vol.Schema({}))
    async_register_admin_service(hass, DOMAIN, "rollback", rollback, vol.Schema({vol.Optional("restart", default=False): bool}))
