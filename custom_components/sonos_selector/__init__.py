"""Sonos Selector: Sonos card with preset buttons plus the capture and play commands behind it."""

from __future__ import annotations

import logging
from pathlib import Path
from urllib.parse import urlparse

import voluptuous as vol

from homeassistant.auth.permissions.const import POLICY_CONTROL, POLICY_READ
from homeassistant.components import frontend, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import device_registry as dr, entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_connect, async_dispatcher_send
from homeassistant.helpers.storage import Store
from homeassistant.helpers.typing import ConfigType

from . import capture, lists, search
from .const import DOMAIN, FRONTEND_URL, SIGNAL_CHANGED, VERSION
from .setups import Conflict, NotAllowed, Setups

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
        ws_queue,
        ws_covers,
        ws_ahead,
        ws_jump,
        ws_edit,
        ws_list,
        ws_search,
        ws_about,
        ws_login,
        ws_group,
        ws_watch,
        ws_get,
        ws_save,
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
_LISTS = ["playlist", "container", "link"]  # kinds with several tracks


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
            ["playlist", "track", "radio", "input", "favorite", "saved", "link", "station"]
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
        vol.Optional("button", default=""): str,
        vol.Optional("title", default=""): str,  # of something played from a search
        vol.Optional("name", default=""): str,  # of the button
        vol.Required("preset_id"): str,  # playlist title, or the uri/link for the other kinds
        vol.Optional("meta", default=""): str,
        vol.Optional("shuffle", default=True): bool,
        vol.Optional("repeat", default=True): bool,
    }
)
@websocket_api.async_response
async def ws_play(hass: HomeAssistant, connection, msg) -> None:
    """Play a preset, with the changes made to it when it is on a button."""
    setups, preset, user = hass.data.get(DOMAIN), msg["preset_id"], connection.user
    memo = None
    if setups and msg["button"] and msg["kind"] in _LISTS:
        memo = setups.memo(user.id, preset) or {"order": setups.old_order(preset)}
        memo["name"] = msg["name"]
    args = (msg["kind"], preset, msg["meta"], msg["shuffle"], msg["repeat"], memo)
    if (result := await _run(hass, connection, msg, capture.play, *args)) is None:
        return
    event = None
    if memo:
        event, unused = setups.loaded(user.id, preset, result)
        async_remove_playlists(hass, msg["entity_id"], unused)
    playing = {"id": preset, "button": msg["button"], "title": msg["title"], "print": None, "ghosts": result["ghosts"]}
    if memo:
        playing["owner"] = setups.owner(user.id)
    try:
        ip = _speaker_ip(hass, msg["entity_id"])
        playing["print"] = await hass.async_add_executor_job(capture.fingerprint, ip)
    except Exception as err:  # noqa: BLE001 - the music plays; the button just isn't marked
        _LOGGER.warning("Can't tell what %s plays: %r", msg["entity_id"], err)
    if setups:
        setups.set_playing(msg["entity_id"], playing)
    connection.send_result(msg["id"], {"original": event})
    if memo and result["rest"] is not None:
        try:
            await _put_together(hass, setups, msg, user.id, playing, result)
        except Exception as err:  # noqa: BLE001 - the music already plays
            _LOGGER.warning("Could not get all of %s back: %r", preset, err)


async def _put_together(hass: HomeAssistant, setups: Setups, msg, user_id: str, playing: dict, result: dict) -> None:
    """The original is gone and so far only its first tracks play: add the others, then make a copy."""
    entity_id, preset, rest = msg["entity_id"], msg["preset_id"], result["rest"]
    ip, run = _speaker_ip(hass, entity_id), hass.async_add_executor_job
    while rest:
        async with setups.editing:
            if setups.playing(entity_id) is not playing or await run(capture.fingerprint, ip) != playing["print"]:
                break  # something else plays now
            await run(capture.put, ip, rest[:4])
            del rest[:4]
            playing["print"] = await run(capture.fingerprint, ip)
    if (user_id, preset) in setups.copying:
        return
    setups.copying.add((user_id, preset))
    try:
        copy = await run(capture.rebuild, ip, result["last"], msg["name"])
    finally:
        setups.copying.discard((user_id, preset))
    known = setups.memo(user_id, preset)
    if known and not known["copy"] and (known["failed"] or not known["live"]):
        setups.remember(user_id, preset, copy=copy)
    else:  # the original is back
        async_remove_playlists(hass, entity_id, {copy})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "sonos_selector/queue",
        **_ENTITY,
        vol.Optional("hidden", default=False): bool,  # cards up to v0.47 don't know hidden tracks
    }
)
@websocket_api.async_response
async def ws_queue(hass: HomeAssistant, connection, msg) -> None:
    """List the tracks in the queue, and the hidden ones in between."""
    setups = hass.data.get(DOMAIN)
    ghosts = setups.ghosts() if setups and msg["hidden"] else None
    if (result := await _run(hass, connection, msg, capture.queue, ghosts)) is not None:
        connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "sonos_selector/covers",
        **_ENTITY,
        vol.Required("uris"): vol.All([str], vol.Length(max=20)),
    }
)
@websocket_api.async_response
async def ws_covers(hass: HomeAssistant, connection, msg) -> None:
    """Small covers for the track list."""
    if (result := await _run(hass, connection, msg, capture.covers, msg["uris"])) is not None:
        connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "sonos_selector/ahead",
        **_ENTITY,
        vol.Required("position"): vol.All(int, vol.Range(min=1)),
    }
)
@websocket_api.async_response
async def ws_ahead(hass: HomeAssistant, connection, msg) -> None:
    """Covers of the tracks around the current one, so the card has them in time."""
    if (result := await _run(hass, connection, msg, capture.ahead, msg["position"])) is not None:
        connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "sonos_selector/jump",
        **_ENTITY,
        vol.Required("index"): vol.All(int, vol.Range(min=0)),
        vol.Required("uri"): str,
    }
)
@websocket_api.async_response
async def ws_jump(hass: HomeAssistant, connection, msg) -> None:
    """Play a track of the queue."""
    if (result := await _run(hass, connection, msg, capture.jump, msg["index"], msg["uri"])) is not None:
        connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "sonos_selector/edit",
        **_ENTITY,
        vol.Required("action"): vol.In(["move", "next", "skip", "delete", "hide", "unhide"]),
        vol.Required("index"): vol.All(int, vol.Range(min=0)),
        vol.Required("uri"): str,
        vol.Optional("to", default=0): vol.All(int, vol.Range(min=0)),
        vol.Optional("hidden", default=False): bool,  # whether the card shows the hidden ones
    }
)
@websocket_api.async_response
async def ws_edit(hass: HomeAssistant, connection, msg) -> None:
    """Change the queue.

    Delete, hide and unhide also count for the button's playlist, and so does a move when it isn't
    shuffled. Play next only counts for now. The original playlist is never changed.
    """
    if (setups := hass.data.get(DOMAIN)) is None:
        connection.send_error(msg["id"], "not_loaded", "Sonos Selector isn't running.")
        return
    async with setups.editing:
        if (before := await _run(hass, connection, msg, capture.fingerprint)) is None:
            return
        action, user = msg["action"], connection.user
        playing = next((p for p in setups.all_playing(msg["entity_id"]) if p["print"] == before), None)
        keep, memo = setups.may_keep(user, playing), None
        if keep and (memo := setups.memo(user.id, playing["id"])):
            keys = [capture.track_key(t["uri"]) for t in memo["last"]]
        order = [i.split("\n")[0] for i in lists.arrange(keys, memo)] if memo else []
        args = (action, msg["index"], msg["uri"], msg["to"], setups.ghosts().get(before, []), order)
        if (result := await _run(hass, connection, msg, capture.edit, *args)) is None:
            return
        after = before
        if action in ("delete", "hide", "unhide"):
            try:
                after = await hass.async_add_executor_job(capture.fingerprint, _speaker_ip(hass, msg["entity_id"]))
            except Exception as err:  # noqa: BLE001 - the button just isn't marked any more
                _LOGGER.debug("Can't tell what %s plays: %r", msg["entity_id"], err)
        kept = False
        if memo and (action in ("delete", "hide", "unhide") or action == "move" and not result["shuffled"]):
            key, at, shown, to, ghost = result["record"]
            if kept := lists.record(keys, memo, action, key, at, shown, to, ghost) is not None:
                setups.remember(user.id, playing["id"], **{k: memo[k] for k in lists.empty()})
        setups.edited(before, after, result["ghosts"])
    tracks = [t for t in result["tracks"] if msg["hidden"] or not t.get("hidden")]
    connection.send_result(msg["id"], {"tracks": tracks, "at": result["at"], "kept": kept, "problem": result["problem"]})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "sonos_selector/list",
        **_ENTITY,
        vol.Required("preset_id"): str,
        vol.Optional("action", default="get"): vol.In(["get", "live", "local", "undo"]),
        vol.Optional("kind", default="playlist"): vol.In(_LISTS),
        vol.Optional("meta", default=""): str,
        vol.Optional("name", default=""): str,
    }
)
@websocket_api.async_response
async def ws_list(hass: HomeAssistant, connection, msg) -> None:
    """Whether a button follows the original playlist, and the changes made to it.

    live: follow it. local: copy it as it is now and play the copy. undo: forget the changes.
    """
    if not connection.user.permissions.check_entity(msg["entity_id"], POLICY_READ):
        connection.send_error(msg["id"], websocket_api.ERR_UNAUTHORIZED, "Unauthorized")
        return
    if (setups := hass.data.get(DOMAIN)) is None:
        connection.send_error(msg["id"], "not_loaded", "Sonos Selector isn't running.")
        return
    user, preset, action = connection.user, msg["preset_id"], msg["action"]
    if action != "get" and not setups.can_edit(user):
        connection.send_error(msg["id"], websocket_api.ERR_UNAUTHORIZED, "Only administrators can change the buttons.")
        return
    memo = setups.memo(user.id, preset) or capture.new_memo()
    what = None
    if action == "undo":
        what = lists.empty()
    elif action == "live" and not memo["live"]:
        if await _run(hass, connection, msg, capture.readable, msg["kind"], preset, msg["meta"]) is None:
            return
        what = {"live": True, "copy": None, "failed": None}
    elif action == "local" and memo["live"]:
        what = {"live": False, "failed": None}
        if not memo["copy"]:  # there is one when the original can't be read just now
            args = (msg["kind"], preset, msg["meta"], msg["name"])
            if (made := await _run(hass, connection, msg, capture.freeze, *args)) is None:
                return
            what |= made
            if not setups.memo(user.id, preset) and (order := setups.old_order(preset)):
                what |= lists.from_order([capture.track_key(t["uri"]) for t in made["last"]], order)
    if what:
        async_remove_playlists(hass, msg["entity_id"], setups.remember(user.id, preset, **what))
        memo = setups.memo(user.id, preset)
    changed = any(memo[k] for k in lists.empty()) or not setups.memo(user.id, preset) and bool(setups.old_order(preset))
    connection.send_result(msg["id"], {"live": memo["live"], "changed": changed})


@websocket_api.websocket_command(
    {
        vol.Required("type"): "sonos_selector/search",
        **_ENTITY,
        vol.Required("text"): vol.All(str, vol.Strip, vol.Length(min=2, max=100)),
    }
)
@websocket_api.async_response
async def ws_search(hass: HomeAssistant, connection, msg) -> None:
    """Search all music services."""
    if (setups := hass.data.get(DOMAIN)) is None:
        connection.send_error(msg["id"], "not_loaded", "Sonos Selector isn't running.")
        return
    args = (msg["text"], setups.tokens)
    if (result := await _run(hass, connection, msg, search.search, *args)) is not None:
        connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "sonos_selector/login",
        **_ENTITY,
        vol.Optional("action", default="status"): vol.In(["status", "begin", "finish", "disconnect"]),
        vol.Optional("service", default="spotify"): vol.In(list(search.LOGINS)),
    }
)
@websocket_api.async_response
async def ws_login(hass: HomeAssistant, connection, msg) -> None:
    """Connect a music service for searching, from the card. The login itself never leaves Home Assistant."""
    if not connection.user.is_admin:
        connection.send_error(msg["id"], websocket_api.ERR_UNAUTHORIZED, "Only administrators can do this.")
        return
    if (setups := hass.data.get(DOMAIN)) is None:
        connection.send_error(msg["id"], "not_loaded", "Sonos Selector isn't running.")
        return
    service, action, result = msg["service"], msg["action"], {}
    try:
        if action == "begin" and service in search.OPEN:
            setups.tokens.turn_on(service)
            result["done"] = True
        elif action == "begin":
            ip = _speaker_ip(hass, msg["entity_id"])
            url, code, device = await hass.async_add_executor_job(search.begin_login, ip, service)
            setups.pending[service] = (ip, code, device)
            result["url"] = url
        elif action == "finish":
            if (begun := setups.pending.get(service)) is None:
                raise ValueError("not begun")
            ip, code, device = begun
            result["done"] = await hass.async_add_executor_job(
                search.finish_login, ip, service, code, device, setups.tokens
            )
            if result["done"]:
                setups.pending.pop(service, None)
        elif action == "disconnect":
            setups.tokens.disconnect(service)
    except Exception as err:  # noqa: BLE001 - only the type: the text could hold a code
        setups.pending.pop(service, None)
        name = search.LOGINS[service][0]
        _LOGGER.warning("Connecting %s failed: %s", name, type(err).__name__)
        connection.send_error(msg["id"], "failed", f"Couldn't connect {name}. Please start again.")
        return
    offered = search.offered(hass.config.country)
    result["services"] = [
        {"id": x, "name": name, "on": setups.tokens.connected(x), "pending": x in setups.pending, "login": x not in search.OPEN}
        for x, (name, _) in search.LOGINS.items()
        if x in offered or setups.tokens.connected(x)
    ]
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command({vol.Required("type"): "sonos_selector/about", **_ENTITY})
@websocket_api.async_response
async def ws_about(hass: HomeAssistant, connection, msg) -> None:
    """Tell which program the radio sends."""
    if (setups := hass.data.get(DOMAIN)) is None:
        connection.send_error(msg["id"], "not_loaded", "Sonos Selector isn't running.")
        return
    if (result := await _run(hass, connection, msg, search.about, setups.tokens)) is not None:
        connection.send_result(msg["id"], result)


@websocket_api.websocket_command({vol.Required("type"): "sonos_selector/active", vol.Optional("buttons"): str, **_ENTITY})
@websocket_api.async_response
async def ws_active(hass: HomeAssistant, connection, msg) -> None:
    """Which button's music the speaker plays, and the version of the buttons.

    Started tells whether a button started something here at all. If it did but the queue is
    another one now, id is None. Buttons is the speaker whose buttons the card shows, if another.
    """
    entity_id = msg["entity_id"]
    if not connection.user.permissions.check_entity(entity_id, POLICY_READ):
        connection.send_error(msg["id"], websocket_api.ERR_UNAUTHORIZED, "Unauthorized")
        return
    if (setups := hass.data.get(DOMAIN)) is None:
        connection.send_error(msg["id"], "not_loaded", "Sonos Selector isn't running.")
        return
    setup = setups.current(msg.get("buttons", entity_id), connection.user.id)
    result = {"id": None, "button": None, "title": "", "started": False, "v": setup["v"] if setup else None, "groups": setups.groups, "choices": setups.choices}
    if started := setups.all_playing(entity_id):
        result["started"] = True
        try:
            now = await hass.async_add_executor_job(capture.fingerprint, _speaker_ip(hass, entity_id))
            # In a group, the button may have been tapped while another speaker was chosen.
            if playing := next((p for p in started if p["print"] == now), None):
                result |= {"id": playing["id"], "button": playing["button"], "title": playing.get("title", "")}
        except Exception as err:  # noqa: BLE001 - speaker is off or busy
            _LOGGER.debug("Can't tell what %s plays: %r", entity_id, err)
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "sonos_selector/group",
        **_ENTITY,
        vol.Required("members"): vol.All([str], vol.Length(min=2, max=32), vol.Unique()),
        vol.Required("keep"): bool,
        vol.Optional("name"): vol.All(str, vol.Length(max=60)),
        vol.Optional("old"): [str],
    }
)
@websocket_api.async_response
async def ws_group(hass: HomeAssistant, connection, msg) -> None:
    """Keep a group of speakers as a choice, or forget it. Doesn't change how they play."""
    if not all(connection.user.permissions.check_entity(e, POLICY_CONTROL) for e in msg["members"]):
        connection.send_error(msg["id"], websocket_api.ERR_UNAUTHORIZED, "Unauthorized")
        return
    if (setups := hass.data.get(DOMAIN)) is None:
        connection.send_error(msg["id"], "not_loaded", "Sonos Selector isn't running.")
        return
    try:
        await setups.async_set_group(connection.user, msg["members"], msg["keep"], msg.get("name"), msg.get("old"))
    except NotAllowed as err:
        connection.send_error(msg["id"], websocket_api.ERR_UNAUTHORIZED, str(err))
        return
    connection.send_result(msg["id"], {"groups": setups.groups, "choices": setups.choices})


@websocket_api.websocket_command({vol.Required("type"): "sonos_selector/watch", **_ENTITY})
@callback
def ws_watch(hass: HomeAssistant, connection, msg) -> None:
    """Tell the card at once when something was changed on another device.

    Sends the groups, the version of the buttons of entity_id, who may edit, and a number that
    changes when a button is tapped. First as it is now, then whenever one of them changes.
    """
    entity_id, sent = msg["entity_id"], None
    if not connection.user.permissions.check_entity(entity_id, POLICY_READ):
        connection.send_error(msg["id"], websocket_api.ERR_UNAUTHORIZED, "Unauthorized")
        return

    @callback
    def send() -> None:
        nonlocal sent
        if (setups := hass.data.get(DOMAIN)) is None:  # being reloaded; comes again when loaded
            return
        setup = setups.current(entity_id, connection.user.id)
        now = {
            "choices": setups.choices,
            "v": setup["v"] if setup else None,
            "shared": setups.shared,
            "can_edit": setups.can_edit(connection.user),
            "played": setups.played,
        }
        if now != sent:
            sent = now
            connection.send_message(websocket_api.event_message(msg["id"], now))

    connection.subscriptions[msg["id"]] = async_dispatcher_connect(hass, SIGNAL_CHANGED, send)
    connection.send_result(msg["id"])
    send()


@callback
def async_remove_playlists(hass: HomeAssistant, entity_id: str, names: set[str]) -> None:
    """Delete captured playlists in the background."""

    async def remove() -> None:
        for name in names:
            try:
                await hass.async_add_executor_job(capture.remove, _speaker_ip(hass, entity_id), name)
            except Exception as err:  # noqa: BLE001 - only leaves an unused playlist behind
                _LOGGER.warning("Could not delete the Sonos playlist %s: %r", name, err)

    if names:
        hass.async_create_task(remove())


@websocket_api.websocket_command({vol.Required("type"): "sonos_selector/get", **_ENTITY})
@websocket_api.async_response
async def ws_get(hass: HomeAssistant, connection, msg) -> None:
    """The buttons this user sees."""
    if not connection.user.permissions.check_entity(msg["entity_id"], POLICY_READ):
        connection.send_error(msg["id"], websocket_api.ERR_UNAUTHORIZED, "Unauthorized")
    elif (setups := hass.data.get(DOMAIN)) is None:
        connection.send_error(msg["id"], "not_loaded", "Sonos Selector isn't running.")
    else:
        connection.send_result(msg["id"], await setups.async_get(msg["entity_id"], connection.user))


_SIZE = vol.All(int, vol.Range(min=0, max=4))
_BUTTON = vol.Schema(
    {
        vol.Required("id"): vol.All(str, vol.Length(min=1, max=20)),
        **{vol.Required(k): _SIZE for k in "xywh"},
        vol.Required("p"): vol.Any(None, dict),
    }
)


@websocket_api.websocket_command(
    {
        vol.Required("type"): "sonos_selector/save",
        **_ENTITY,
        vol.Required("base"): vol.Any(None, int),  # the version the card started from
        vol.Required("rev"): int,
        vol.Required("buttons"): vol.All([_BUTTON], vol.Length(max=16)),
    }
)
@websocket_api.async_response
async def ws_save(hass: HomeAssistant, connection, msg) -> None:
    """Store the buttons, for everyone or for this user."""
    entity_id = msg["entity_id"]
    if not connection.user.permissions.check_entity(entity_id, POLICY_CONTROL):
        connection.send_error(msg["id"], websocket_api.ERR_UNAUTHORIZED, "Unauthorized")
        return
    if (setups := hass.data.get(DOMAIN)) is None:
        connection.send_error(msg["id"], "not_loaded", "Sonos Selector isn't running.")
        return
    try:
        setup, unused = await setups.async_save(
            entity_id, connection.user, msg["base"], msg["rev"], msg["buttons"]
        )
    except Conflict as err:
        connection.send_error(msg["id"], "conflict", str(err))
        return
    except NotAllowed as err:
        connection.send_error(msg["id"], websocket_api.ERR_UNAUTHORIZED, str(err))
        return
    async_remove_playlists(hass, entity_id, unused)
    connection.send_result(msg["id"], {"v": setup["v"]})


def _login_store(hass: HomeAssistant) -> Store[dict]:
    """Where the Spotify login is kept: in a file only Home Assistant can read."""
    return Store(hass, 1, f"{DOMAIN}.login", private=True)


async def _async_load_tokens(hass: HomeAssistant) -> search.Tokens:
    store = _login_store(hass)

    def changed() -> None:  # also from worker threads, when a service renews its login
        hass.loop.call_soon_threadsafe(store.async_delay_save, lambda: tokens.data, 1)

    data = await store.async_load()
    tokens = search.Tokens(data)
    tokens.on_change(changed)
    if tokens.data != (data or {}):
        changed()
    search.forget()
    return tokens


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    setups = Setups(hass)
    await setups.async_load(shared=entry.data.get("shared", False))
    setups.tokens = await _async_load_tokens(hass)
    hass.data[DOMAIN] = setups
    async_dispatcher_send(hass, SIGNAL_CHANGED)
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    hass.data.pop(DOMAIN, None)
    return True


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Don't leave the login behind."""
    await _login_store(hass).async_remove()
