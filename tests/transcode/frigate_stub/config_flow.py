from homeassistant.config_entries import ConfigFlow
class F(ConfigFlow, domain="frigate"):
    VERSION = 1
    async def async_step_user(self, user_input=None):
        return self.async_create_entry(title="Frigate stub", data={"url": "http://127.0.0.1:8765"})
