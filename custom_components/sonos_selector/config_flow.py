"""Set up the integration, choose who shares the buttons and may change them, and connect music services."""

from __future__ import annotations

import logging

import voluptuous as vol

from homeassistant import config_entries
from homeassistant.core import callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.http import current_request
from homeassistant.helpers.selector import BooleanSelector, SelectSelector, SelectSelectorConfig

from . import search
from .const import DOMAIN

_LOGGER = logging.getLogger(__name__)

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
        self._login: tuple | None = None  # speaker, page to open, and two codes

    def _user(self):
        request = current_request.get()
        return request.get("hass_user") if request else None

    async def async_step_init(self, user_input=None):
        if (setups := self.hass.data.get(DOMAIN)) is None:
            return self.async_abort(reason="not_loaded")
        steps = [*search.offered(self.hass.config.country), *(f"{x}_off" for x in search.LOGINS if setups.tokens.connected(x))]
        return self.async_show_menu(step_id="init", menu_options=["settings", *steps])

    def _begin_login(self, login: str, ips: list[str]) -> tuple:
        """Through the first speaker that answers."""
        error = ValueError("No Sonos speaker found.")
        for ip in ips:
            try:
                return ip, *search.begin_login(ip, login)
            except Exception as err:  # noqa: BLE001 - try the next one
                error = err
        raise error

    async def async_step_spotify(self, user_input=None):
        return await self._connect("spotify", user_input)

    async def async_step_yousee(self, user_input=None):
        if (setups := self.hass.data.get(DOMAIN)) is None:
            return self.async_abort(reason="not_loaded")
        if user_input is not None:
            setups.tokens.turn_on("yousee")
            return self.async_create_entry(data={})
        return self.async_show_form(step_id="yousee", data_schema=vol.Schema({}))

    async def _connect(self, login: str, user_input):
        """Let the user agree on the service's own page, then fetch the login."""
        from . import _speaker_ip

        if (setups := self.hass.data.get(DOMAIN)) is None:
            return self.async_abort(reason="not_loaded")
        errors = {}
        try:
            if self._login is None:
                ips = []
                for entry in er.async_get(self.hass).entities.values():
                    state = self.hass.states.get(entry.entity_id)
                    if entry.platform == "sonos" and entry.domain == "media_player" and state and state.state != "unavailable":
                        ips.append(_speaker_ip(self.hass, entry.entity_id))
                self._login = await self.hass.async_add_executor_job(self._begin_login, login, ips)
            elif user_input is not None:
                ip, _, code, device = self._login
                if await self.hass.async_add_executor_job(search.finish_login, ip, login, code, device, setups.tokens):
                    return self.async_create_entry(data={})
                errors["base"] = "not_yet"
        except Exception as err:  # noqa: BLE001 - tell the user, details are in the log
            _LOGGER.warning("Connecting %s failed: %s", search.LOGINS[login][0], type(err).__name__)
            return self.async_abort(reason="login_failed", description_placeholders={"service": search.LOGINS[login][0]})
        return self.async_show_form(
            step_id=login,
            data_schema=vol.Schema({}),
            errors=errors,
            description_placeholders={"url": self._login[1]},
        )

    async def async_step_spotify_off(self, user_input=None):
        return await self._disconnect("spotify", user_input)

    async def async_step_yousee_off(self, user_input=None):
        return await self._disconnect("yousee", user_input)

    async def _disconnect(self, login: str, user_input):
        """Forget the login."""
        if (setups := self.hass.data.get(DOMAIN)) is None:
            return self.async_abort(reason="not_loaded")
        if user_input is not None:
            setups.tokens.disconnect(login)
            return self.async_create_entry(data={})
        return self.async_show_form(step_id=f"{login}_off", data_schema=vol.Schema({}))

    async def async_step_settings(self, user_input=None):
        if (setups := self.hass.data.get(DOMAIN)) is None:
            return self.async_abort(reason="not_loaded")
        if user_input is not None:
            self._input = user_input
            shared = user_input["buttons"] == SHARED
            if shared and not setups.shared:
                return await self.async_step_confirm_shared()
            return await self._finish()
        return self.async_show_form(
            step_id="settings",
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
