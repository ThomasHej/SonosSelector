"""Sonos Selector: a card to pick, group and control Sonos speakers."""

from __future__ import annotations

from pathlib import Path

import voluptuous as vol

from homeassistant.components import frontend, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry, ConfigEntryState
from homeassistant.core import HomeAssistant
from homeassistant.helpers.typing import ConfigType

from .const import CONF_ENTITIES, DOMAIN, FRONTEND_URL, VERSION


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register the frontend card and websocket API (once)."""
    await hass.http.async_register_static_paths(
        [
            StaticPathConfig(
                FRONTEND_URL,
                str(Path(__file__).parent / "www" / "sonos-selector-card.js"),
                False,
            )
        ]
    )
    frontend.add_extra_js_url(hass, f"{FRONTEND_URL}?v={VERSION}")
    websocket_api.async_register_command(hass, ws_list)
    return True


@websocket_api.websocket_command({vol.Required("type"): "sonos_selector/list"})
@websocket_api.async_response
async def ws_list(hass: HomeAssistant, connection, msg) -> None:
    """Return the allowed speaker list to the card."""
    for entry in hass.config_entries.async_entries(DOMAIN):
        if entry.state is ConfigEntryState.LOADED:
            connection.send_result(
                msg["id"], {"allowed": entry.options.get(CONF_ENTITIES, [])}
            )
            return
    connection.send_error(msg["id"], "not_loaded", "Sonos Selector is not set up")


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    entry.async_on_unload(entry.add_update_listener(_async_reload))
    return True


async def _async_reload(hass: HomeAssistant, entry: ConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    return True
