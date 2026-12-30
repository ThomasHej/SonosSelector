"""Set up the integration, and choose who shares the buttons and who may change them."""

from __future__ import annotations

import voluptuous as vol

from homeassistant import config_entries
from homeassistant.core import callback
from homeassistant.helpers.http import current_request
from homeassistant.helpers.selector import BooleanSelector, SelectSelector, SelectSelectorConfig

from .const import DOMAIN

SHARED = "shared"
PER_USER = "per_user"


class SonosSelectorConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    @staticmethod
    @callback
    def async_get_options_flow(config_entry):
        return SonosSelectorOptionsFlow()

    async def async_step_user(self, user_input=None):
        if self._async_current_entries():
            return self.async_abort(reason="single_instance_allowed")
        if user_input is not None:
            # Entries from before v0.13 don't have this: there everyone had their own buttons.
            return self.async_create_entry(title="Sonos Selector", data={"shared": True})
        return self.async_show_form(step_id="user")


class SonosSelectorOptionsFlow(config_entries.OptionsFlow):
    """The Configure button of the integration (administrators only)."""

    def __init__(self) -> None:
        self._input: dict = {}

    def _user(self):
        request = current_request.get()
        return request.get("hass_user") if request else None

    async def async_step_init(self, user_input=None):
        if (setups := self.hass.data.get(DOMAIN)) is None:
            return self.async_abort(reason="not_loaded")
        if user_input is not None:
            self._input = user_input
            shared = user_input["buttons"] == SHARED
            if shared and not setups.shared:
                return await self.async_step_confirm_shared()
            return await self._finish()
        return self.async_show_form(
            step_id="init",
            data_schema=vol.Schema(
                {
                    vol.Required("buttons", default=SHARED if setups.shared else PER_USER): SelectSelector(
                        SelectSelectorConfig(options=[SHARED, PER_USER], translation_key="buttons")
                    ),
                    vol.Required("admin_only", default=setups.admin_only): BooleanSelector(),
                }
            ),
        )

    async def async_step_confirm_shared(self, user_input=None):
        """Warn: everybody else's buttons are deleted."""
        if (user := self._user()) is None:
            return self.async_abort(reason="unknown_user")
        if user_input is not None:
            return await self._finish()
        return self.async_show_form(
            step_id="confirm_shared",
            data_schema=vol.Schema({}),
            description_placeholders={"user": user.name or "you"},
        )

    async def _finish(self):
        from . import async_remove_playlists

        setups = self.hass.data[DOMAIN]
        shared = self._input["buttons"] == SHARED
        if shared != setups.shared:
            user = self._user()
            gone = await setups.async_set_shared(shared, user.id if user else "")
            for entity_id, names in gone.items():
                async_remove_playlists(self.hass, entity_id, names)
        await setups.async_set_admin_only(self._input["admin_only"])
        return self.async_create_entry(data={})
