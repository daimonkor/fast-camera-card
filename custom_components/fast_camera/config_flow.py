"""Config flow: one entry, nothing to configure."""

from __future__ import annotations

from homeassistant.config_entries import ConfigFlow, ConfigFlowResult

DOMAIN = "fast_camera"   # not from const.py: HA imports this file before the entry starts, so a broken update
                        # elsewhere must not break it (the guard in __init__.py rolls such an update back)


class FastCameraConfigFlow(ConfigFlow, domain=DOMAIN):
    """Add the Fast Camera Card server part."""

    VERSION = 1

    async def async_step_user(self, user_input=None) -> ConfigFlowResult:
        if self._async_current_entries():
            return self.async_abort(reason="single_instance_allowed")
        if user_input is not None:
            return self.async_create_entry(title="Fast Camera Card", data={})
        return self.async_show_form(step_id="user")
