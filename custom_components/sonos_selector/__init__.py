"""Sonos Selector: 4-preset Sonos card plus a capture service for it."""

from __future__ import annotations

import logging
from pathlib import Path
from urllib.parse import urlparse

import voluptuous as vol

from homeassistant.auth.permissions.const import POLICY_CONTROL
from homeassistant.components import frontend, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.helpers.typing import ConfigType

from .const import FRONTEND_URL, VERSION

_LOGGER = logging.getLogger(__name__)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Serve the card and register the websocket API (once)."""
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
    websocket_api.async_register_command(hass, ws_capture)
    websocket_api.async_register_command(hass, ws_remove)
    return True


def _speaker_ip(hass: HomeAssistant, entity_id: str) -> str:
    ent = er.async_get(hass).async_get(entity_id)
    if ent is None or ent.platform != "sonos" or ent.device_id is None:
        raise ValueError(f"{entity_id} is not a Sonos media player")
    dev = dr.async_get(hass).async_get(ent.device_id)
    host = urlparse(dev.configuration_url or "").hostname if dev else None
    if not host:
        raise ValueError(f"Can't find the IP address of {entity_id}")
    return host


async def _run(hass: HomeAssistant, connection, msg, func, arg: str) -> None:
    """Run a blocking capture.py helper for the speaker and send its result."""
    if not connection.user.permissions.check_entity(msg["entity_id"], POLICY_CONTROL):
        connection.send_error(msg["id"], websocket_api.ERR_UNAUTHORIZED, "Unauthorized")
        return
    try:
        ip = _speaker_ip(hass, msg["entity_id"])
        result = await hass.async_add_executor_job(func, ip, arg)
    except Exception as err:  # noqa: BLE001 - report anything to the card
        _LOGGER.warning("%s failed for %s: %r", msg["type"], msg["entity_id"], err)
        connection.send_error(msg["id"], "failed", str(err) or type(err).__name__)
        return
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "sonos_selector/capture",
        vol.Required("entity_id"): str,
        vol.Optional("name", default=""): str,
    }
)
@websocket_api.async_response
async def ws_capture(hass: HomeAssistant, connection, msg) -> None:
    """Capture the current playback of a speaker (see capture.capture)."""
    from .capture import capture

    await _run(hass, connection, msg, capture, msg["name"])


@websocket_api.websocket_command(
    {
        vol.Required("type"): "sonos_selector/remove",
        vol.Required("entity_id"): str,
        vol.Required("playlist"): str,
    }
)
@websocket_api.async_response
async def ws_remove(hass: HomeAssistant, connection, msg) -> None:
    """Delete a playlist created by capture (see capture.remove)."""
    from .capture import remove

    await _run(hass, connection, msg, remove, msg["playlist"])


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    return True
