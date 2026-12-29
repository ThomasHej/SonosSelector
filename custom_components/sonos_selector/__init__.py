"""Sonos Selector: Sonos card with preset buttons plus the capture and play commands behind it."""

from __future__ import annotations

import logging
from pathlib import Path
from urllib.parse import unquote, urlparse

import voluptuous as vol

from homeassistant.auth.permissions.const import POLICY_CONTROL, POLICY_READ
from homeassistant.components import frontend, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.helpers.typing import ConfigType

from . import capture
from .const import DOMAIN, FRONTEND_URL, VERSION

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
    for command in (
        ws_now,
        ws_library,
        ws_preview,
        ws_picture,
        ws_capture,
        ws_remove,
        ws_play,
        ws_active,
    ):
        websocket_api.async_register_command(hass, command)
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


_ENTITY = {vol.Required("entity_id"): str}


def _track_key(uri: str | None) -> str:
    return unquote(uri or "").split("?")[0]


async def _run(hass: HomeAssistant, connection, msg, func, *args):
    """Run a blocking capture.py helper for the speaker. Returns None after reporting an error."""
    if not connection.user.permissions.check_entity(msg["entity_id"], POLICY_CONTROL):
        connection.send_error(msg["id"], websocket_api.ERR_UNAUTHORIZED, "Unauthorized")
        return None
    try:
        ip = _speaker_ip(hass, msg["entity_id"])
        return await hass.async_add_executor_job(func, ip, *args)
    except Exception as err:  # noqa: BLE001 - report anything to the card
        _LOGGER.warning("%s failed for %s: %r", msg["type"], msg["entity_id"], err)
        connection.send_error(msg["id"], "failed", str(err) or type(err).__name__)
        return None


async def _run_reported(hass: HomeAssistant, connection, msg, func, *args) -> None:
    """Like _run, but also tells how far it is when the card asks for that.

    The card then subscribes: it gets {"progress": 0..1} events and at last {"result"} or {"error"}.
    """
    if not msg["progress"]:
        if (result := await _run(hass, connection, msg, func, *args)) is not None:
            connection.send_result(msg["id"], result)
        return
    if not connection.user.permissions.check_entity(msg["entity_id"], POLICY_CONTROL):
        connection.send_error(msg["id"], websocket_api.ERR_UNAUTHORIZED, "Unauthorized")
        return

    @callback
    def send(event: dict) -> None:
        if msg["id"] in connection.subscriptions:  # the card may have gone away
            connection.send_message(websocket_api.event_message(msg["id"], event))

    def report(fraction: float) -> None:  # called from worker threads
        hass.loop.call_soon_threadsafe(send, {"progress": round(fraction, 2)})

    connection.subscriptions[msg["id"]] = lambda: None
    connection.send_result(msg["id"])
    try:
        ip = _speaker_ip(hass, msg["entity_id"])
        send({"result": await hass.async_add_executor_job(func, ip, *args, report)})
    except Exception as err:  # noqa: BLE001 - report anything to the card
        _LOGGER.warning("%s failed for %s: %r", msg["type"], msg["entity_id"], err)
        send({"error": str(err) or type(err).__name__})


@websocket_api.websocket_command({vol.Required("type"): "sonos_selector/now", **_ENTITY})
@websocket_api.async_response
async def ws_now(hass: HomeAssistant, connection, msg) -> None:
    """Tell what kind of playback can be captured."""
    if (result := await _run(hass, connection, msg, capture.now)) is not None:
        connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "sonos_selector/preview",
        **_ENTITY,
        vol.Required("kind"): vol.In(
            ["playlist", "track", "radio", "input", "favorite", "saved", "link"]
        ),
        vol.Optional("name", default=""): str,
        vol.Optional("ref", default=""): str,
        vol.Optional("progress", default=False): bool,
    }
)
@websocket_api.async_response
async def ws_preview(hass: HomeAssistant, connection, msg) -> None:
    """Get the name and picture for the capture dialog."""
    args = (msg["kind"], msg["name"], msg["ref"])
    await _run_reported(hass, connection, msg, capture.preview, *args)


@websocket_api.websocket_command({vol.Required("type"): "sonos_selector/library", **_ENTITY})
@websocket_api.async_response
async def ws_library(hass: HomeAssistant, connection, msg) -> None:
    """List Sonos favorites and playlists."""
    if (result := await _run(hass, connection, msg, capture.library)) is not None:
        connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "sonos_selector/picture",
        **_ENTITY,
        vol.Required("kind"): vol.In(["queue", "playlist", "container", "link"]),
        vol.Optional("ref", default=""): str,
        vol.Optional("meta", default=""): str,
        vol.Optional("exclude", default=[]): [str],
        vol.Optional("progress", default=False): bool,
    }
)
@websocket_api.async_response
async def ws_picture(hass: HomeAssistant, connection, msg) -> None:
    """Make another random collage."""
    args = (msg["kind"], msg["ref"], msg["meta"], msg["exclude"])
    await _run_reported(hass, connection, msg, capture.picture, *args)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "sonos_selector/capture",
        **_ENTITY,
        vol.Optional("name", default=""): str,
    }
)
@websocket_api.async_response
async def ws_capture(hass: HomeAssistant, connection, msg) -> None:
    """Save the queue as a Sonos playlist."""
    if (result := await _run(hass, connection, msg, capture.capture, msg["name"])) is not None:
        connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {vol.Required("type"): "sonos_selector/remove", **_ENTITY, vol.Required("playlist"): str}
)
@websocket_api.async_response
async def ws_remove(hass: HomeAssistant, connection, msg) -> None:
    """Delete a playlist created by capture."""
    if (result := await _run(hass, connection, msg, capture.remove, msg["playlist"])) is not None:
        connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "sonos_selector/play",
        **_ENTITY,
        vol.Required("kind"): vol.In(
            ["playlist", "container", "link", "track", "radio", "input"]
        ),
        vol.Required("preset_id"): str,  # playlist title, or the uri/link for the other kinds
        vol.Optional("meta", default=""): str,
        vol.Optional("shuffle", default=True): bool,
        vol.Optional("repeat", default=True): bool,
    }
)
@websocket_api.async_response
async def ws_play(hass: HomeAssistant, connection, msg) -> None:
    """Play a captured preset. Answers once music starts; the rest of a long queue is shuffled after that."""
    args = (msg["kind"], msg["preset_id"], msg["meta"], msg["shuffle"], msg["repeat"])
    if (result := await _run(hass, connection, msg, capture.play, *args)) is None:
        return
    uris, shuffle_rest = result
    hass.data.setdefault(DOMAIN, {})[msg["entity_id"]] = (
        msg["preset_id"],
        {_track_key(u) for u in uris},
    )
    connection.send_result(msg["id"])
    if shuffle_rest:
        try:
            await hass.async_add_executor_job(shuffle_rest)
        except Exception as err:  # noqa: BLE001 - the music already plays
            _LOGGER.warning("Could not shuffle all of %s: %r", msg["preset_id"], err)


@websocket_api.websocket_command({vol.Required("type"): "sonos_selector/active", **_ENTITY})
@callback
def ws_active(hass: HomeAssistant, connection, msg) -> None:
    """Which captured preset is playing (remembered from the last play, so any device can show it)."""
    if not connection.user.permissions.check_entity(msg["entity_id"], POLICY_READ):
        connection.send_error(msg["id"], websocket_api.ERR_UNAUTHORIZED, "Unauthorized")
        return
    preset, uris = hass.data.get(DOMAIN, {}).get(msg["entity_id"], (None, set()))
    state = hass.states.get(msg["entity_id"])
    current = _track_key(state.attributes.get("media_content_id")) if state else ""
    connection.send_result(msg["id"], {"id": preset if current and current in uris else None})


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    return True
