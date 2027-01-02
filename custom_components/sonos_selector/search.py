"""Search the music services through Sonos, as the Sonos app does (blocking, run in an executor).

Every service has a search of its own that Sonos players and apps use. Radio services answer
anybody, and so does YouSee Musik, but only who has it wants that, so it is turned on by the user.
Spotify needs a login.
"""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor, wait
import logging
import re
import threading
import time
from urllib.parse import parse_qs, quote, unquote
from xml.sax.saxutils import escape

_LOGGER = logging.getLogger(__name__)

SPOTIFY = "Spotify"
RADIO = ("DR LYD", "Sonos Radio", "TuneIn")  # the first one wins when several have the same station
YOUSEE = "YouSee Musik"
# Services to connect: name and Sonos' number for it, by the name of the step in Configure.
LOGINS = {"spotify": (SPOTIFY, "9"), "yousee": (YOUSEE, "50")}
# No login, just on or off. YouSee's search is open. With a login of our own (v0.28 to v0.31)
# Sonos' login stopped working, and then it couldn't play.
OPEN = ("yousee",)
TYPES = {"playlists": "playlist", "tracks": "track", "albums": "album"}
COUNT = 20
PATIENCE = 8  # seconds; a service that is slower is left out


class Tokens:
    """The logins, in the form SoCo wants them. Kept by Home Assistant: changed() must store data."""

    def __init__(self, data: dict | None = None, changed: Callable[[], None] = lambda: None) -> None:
        self.data: dict[str, list[str]] = dict(data or {})
        self._changed = changed
        for login in OPEN:  # drop a login from before; it stays on
            number = LOGINS[login][1] + "#"
            if old := [k for k in self.data if k.startswith(number) and k != number]:
                for k in old:
                    del self.data[k]
                self.turn_on(login)

    def on_change(self, changed: Callable[[], None]) -> None:
        self._changed = changed

    def turn_on(self, login: str) -> None:
        """Search a service without a login. SoCo doesn't see this key: it has no household."""
        self.data[LOGINS[login][1] + "#"] = ["on", ""]
        self._changed()

    def save_token_pair(self, music_service_id, household_id, token_pair) -> None:
        self.data[f"{music_service_id}#{household_id}"] = list(token_pair)
        self._changed()

    def load_token_pair(self, music_service_id, household_id):
        return self.data[f"{music_service_id}#{household_id}"]

    def has_token(self, music_service_id, household_id) -> bool:
        return f"{music_service_id}#{household_id}" in self.data

    def connected(self, login: str) -> bool:
        return any(k.startswith(LOGINS[login][1] + "#") for k in self.data)

    def disconnect(self, login: str) -> None:
        self.replace({k: v for k, v in self.data.items() if not k.startswith(LOGINS[login][1] + "#")})

    def replace(self, data: dict) -> None:
        self.data = dict(data)
        forget()
        self._changed()


# Setting up a service asks the speaker and the service a few things, so they are kept.
_services: dict[tuple[str, str], object] = {}
_lock = threading.Lock()
_setup: dict[tuple[str, str], threading.Lock] = defaultdict(threading.Lock)
_renewing = threading.Lock()
# What was found lately by id, for the preview: name, details and picture.
_found: dict[str, dict] = {}


def forget() -> None:
    """Drop the services: they remember the login they started with."""
    with _lock:
        _services.clear()


def _connect(ip: str, name: str, tokens: Tokens):
    import soco
    from soco.music_services import MusicService

    return MusicService(name, token_store=tokens, device=soco.SoCo(ip))


def _service(ip: str, name: str, tokens: Tokens):
    with _setup[ip, name]:  # SoCo can't be asked for more things at once until it has the categories
        if not (service := _services.get((ip, name))):
            service = _connect(ip, name, tokens)
            service.available_search_categories  # noqa: B018 - loads them
            with _lock:
                _services[ip, name] = service
        return service


def _metadata(item_id: str, title: str, desc: str, prefix: str = "10092020", kind: str = "item.audioItem.audioBroadcast") -> str:
    return (
        '<DIDL-Lite xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:upnp="urn:schemas-upnp-org:metadata-1-0/upnp/"'
        ' xmlns:r="urn:schemas-rinconnetworks-com:metadata-1-0/" xmlns="urn:schemas-upnp-org:metadata-1-0/DIDL-Lite/">'
        f'<item id="{prefix}{quote(item_id, safe="")}" parentID="-1" restricted="true"><dc:title>{escape(title)}</dc:title>'
        f"<upnp:class>object.{kind}</upnp:class>"
        f'<desc id="cdudn" nameSpace="urn:schemas-rinconnetworks-com:metadata-1-0/">{escape(desc)}</desc></item></DIDL-Lite>'
    )


def _text(value) -> str:
    """Services may send a text with attributes, which arrives as a dict."""
    if isinstance(value, dict):
        value = value.get("#text")
    return value.strip() if isinstance(value, str) else ""


def _details(item, key: str) -> dict:
    """The track or stream part of a result."""
    part = item.metadata.get(key)
    return getattr(part, "metadata", part) or {}


def _picture(*values) -> str:
    url = next((u for u in map(_text, values) if u.startswith("http")), "")
    if url.startswith("http://"):
        url = "https://" + url[7:]
    return url.replace("/image?w=60&", "/image?w=300&")  # Sonos Radio


def _station(service, item) -> dict | None:
    item_id, title = _text(item.metadata.get("id")), _text(item.metadata.get("title"))
    how = {"stream": ("x-sonosapi-stream", 8224), "program": ("x-sonosapi-radio", 8296)}.get(item.metadata.get("item_type"))
    if not (item_id and title and how):
        return None
    logo = _picture(_details(item, "stream_metadata").get("logo"), item.metadata.get("album_art_uri"))
    return {
        "type": "station",
        "kind": "radio",
        "id": f"{how[0]}:{quote(item_id, safe='')}?sid={service.service_id}&flags={how[1]}&sn=0",
        "meta": _metadata(item_id, title, service.desc),
        "title": title,
        "sub": "",
        "by": service.service_name,
        "thumb": logo,
    }


def _spotify(service, item) -> dict | None:
    parts = _text(item.metadata.get("id")).split(":")
    if len(parts) < 3 or parts[-2] not in TYPES.values() or not (title := _text(item.metadata.get("title"))):
        return None
    track = _details(item, "track_metadata")
    return {
        "type": parts[-2],
        "kind": "link",
        "id": f"https://open.spotify.com/{parts[-2]}/{parts[-1]}",
        "meta": "",
        "title": title,
        "sub": _text(track.get("artist")) or _text(item.metadata.get("artist")),
        "by": service.service_name,
        "thumb": _picture(item.metadata.get("album_art_uri"), track.get("album_art_uri")),
    }


_QUEUED = {  # how Sonos wants what goes in the queue: id prefix and class
    "track": ("10032020", "item.audioItem.musicTrack"),
    "album": ("1004206c", "container.album.musicAlbum"),
    "playlist": ("1006206c", "container.playlistContainer"),
}


def queued(uri: str, title: str) -> tuple[str, str]:
    """The uri and metadata to put a track back in the queue that was there before.

    Sonos only plays it when the metadata names the account's service; it finds the account itself.
    """
    desc = "RINCON_AssociatedZPUDN"
    if m := re.search(r"[?&]sid=(\d+)", uri):
        number = int(m[1]) * 256 + 7
        desc = f"SA_RINCON{number}_X_#Svc{number}-0-Token"
        uri = re.sub(r"([?&]sn=)\d+", r"\g<1>0", uri)
    item_id = re.sub(r"\.\w+$", "", unquote(uri.split("?")[0].split(":", 1)[-1]))
    return uri, _metadata(item_id, title, desc, *_QUEUED["track"])


def _yousee(service, item) -> dict | None:
    item_id, title, what = (_text(item.metadata.get(k)) for k in ("id", "title", "item_type"))
    track = _details(item, "track_metadata")
    if not item_id or not title or what not in _QUEUED or str(track.get("can_play", True)).lower() == "false":
        return None
    prefix, upnp = _QUEUED[what]
    quoted = quote(item_id, safe="")
    if what == "track":
        ending = {"audio/mpeg": "mp3", "audio/flac": "flac"}.get(_text(item.metadata.get("mime_type")), "mp4")
        uri = f"x-sonos-http:{quoted}.{ending}?sid={service.service_id}&flags=8232&sn=0"
    else:
        uri = f"x-rincon-cpcontainer:{prefix}{quoted}?sid={service.service_id}&flags=8300&sn=0"
    thumb = _picture(track.get("album_art_uri"), item.metadata.get("album_art_uri"))
    if what == "track" and thumb and (number := _yousee_number(uri)):
        if len(_artwork) > 5000:
            _artwork.clear()
        _artwork[number] = thumb
    # Sonos finds the account itself: the one added in its app.
    desc = f"SA_RINCON{service.service_type}_X_#Svc{service.service_type}-0-Token"
    return {
        "type": what,
        "kind": "track" if what == "track" else "container",
        "id": uri,
        "meta": _metadata(item_id, title, desc, prefix, upnp),
        "title": title,
        "sub": _text(track.get("artist")) or _text(item.metadata.get("artist")),
        "by": service.service_name,
        "thumb": thumb,
    }


def _ask(ip: str, name: str, category: str, text: str, tokens: Tokens) -> list[dict]:
    from soco.exceptions import MusicServiceException

    make = {SPOTIFY: _spotify, YOUSEE: _yousee}.get(name, _station)

    def ask() -> list[dict]:
        service = _service(ip, name, tokens)
        return [x for item in service.search(category, text, count=COUNT) if (x := make(service, item))]

    try:
        return ask()
    except MusicServiceException:
        if name != SPOTIFY:
            raise
    # Another search may have renewed the login meanwhile. Start over with that one, in turn.
    with _renewing:
        forget()
        return ask()


def _rank(text: str, title: str) -> int:
    text, title = text.lower(), title.lower()
    return 0 if title == text else 1 if f" {text}" in f" {title}" else 2 if text in title else 3


def search(ip: str, text: str, tokens: Tokens) -> dict:
    """Search all services at once.

    Gives the results in the order to show them, which services failed, and for each that needs a
    login whether it is on, off (not connected) or expired (connect it again). A service that
    fails or is slow doesn't hold back the others.
    """
    import soco
    from soco.exceptions import MusicServiceAuthException
    from soco.music_services import MusicService

    text = text.strip()
    known = MusicService.get_all_music_services_names()  # depends on the country
    speaker = soco.SoCo(ip)
    logins = {
        name: "on"
        if (tokens.connected(x) if x in OPEN else tokens.has_token(MusicService.get_data_for_name(name)["Id"], speaker.household_id))
        else "off"
        for x, (name, _) in LOGINS.items()
        if name in known
    }
    todo = [(name, "stations") for name in RADIO if name in known]
    todo += [(name, category) for name, state in logins.items() if state == "on" for category in TYPES]
    pool = ThreadPoolExecutor(max(1, len(todo)))
    jobs = [pool.submit(_ask, ip, name, category, text, tokens) for name, category in todo]
    wait(jobs, PATIENCE)
    pool.shutdown(wait=False, cancel_futures=True)

    places: list[tuple[int, dict]] = []
    failed: list[str] = []
    for (name, category), job in zip(todo, jobs):
        if not job.done() or job.cancelled() or job.exception():
            _LOGGER.debug("Searching %s in %s failed: %r", category, name, job.exception() if job.done() and not job.cancelled() else "slow")
            if name == SPOTIFY and job.done() and not job.cancelled() and isinstance(job.exception(), MusicServiceAuthException):
                logins[name] = "expired"
            else:
                failed.append(name)
        else:
            places += enumerate(job.result())

    names: set[str] = set()
    stations = []
    items = [x for _, x in places]
    for x in items:
        if x["type"] == "station" and x["title"].lower() not in names:
            names.add(x["title"].lower())
            stations.append(x)
    stations.sort(key=lambda x: _rank(text, x["title"]))  # stable: otherwise as the services had it
    if len(_found) > 500:
        _found.clear()
    # The best of every service first, then the second best...
    items = [x for _, x in sorted(places, key=lambda p: p[0]) if x["type"] != "station"] + stations
    _found.update({x["id"]: x for x in items})
    return {"items": items, "failed": list(dict.fromkeys(failed)), "logins": logins}


def found(ref: str) -> dict | None:
    """Something from a recent search."""
    return _found.get(ref)


def offered(country: str | None) -> list[str]:
    """The services one can connect. YouSee only exists in Denmark."""
    return [x for x in LOGINS if x != "yousee" or country in (None, "DK")]


def begin_login(ip: str, login: str) -> tuple[str, str, str | None]:
    """Start connecting a service: (page to open, and two codes for finish_login)."""
    service = _connect(ip, LOGINS[login][0], Tokens())  # without the old login, if any
    url = service.begin_authentication()
    return url, service.link_code, service.link_device_id


def finish_login(ip: str, login: str, code: str, device: str | None, tokens: Tokens) -> bool:
    """Fetch the login once the user has agreed on the service's page. False: not yet."""
    from soco.exceptions import MusicServiceException

    fresh = Tokens()
    try:
        _connect(ip, LOGINS[login][0], fresh).complete_authentication(code, device)
    except MusicServiceException as err:
        if "NOT_LINKED" in str(err).upper():
            return False
        raise
    tokens.replace({**tokens.data, **fresh.data})
    return True


# YouSee tracks by number: what they are called, and the web address of their cover.
_names: dict[str, tuple[str, str, str]] = {}
_artwork: dict[str, str] = {}
_nothing: dict[str, float] = {}  # not found: when to try again


def _yousee_number(uri: str) -> str | None:
    head, _, query = uri.partition("?")
    if not head.startswith("x-sonos-http:") or parse_qs(query).get("sid") != [LOGINS["yousee"][1]]:
        return None
    m = re.search(r"/tracks/(\d+)", unquote(head))
    return m[1] if m else None


def note(uri: str, title: str, artist: str, album: str) -> None:
    """Remember what a track is called: needed to find its cover."""
    if title and (number := _yousee_number(uri or "")):
        if len(_names) > 5000:
            _names.clear()
        _names[number] = (title, artist or "", album or "")


def unnamed(uri: str) -> bool:
    number = _yousee_number(uri)
    return number is not None and number not in _names and number not in _artwork


def _bare(title: str) -> str:
    """Without what comes after: "Help! - Remastered 2009", "Jolene (Live)". YouSee finds nothing with it."""
    return re.split(r"\s+[-–]\s+|\s*[(\[]", title, maxsplit=1)[0].strip() or title


def _look_up(ip: str, number: str) -> str | None:
    """Search YouSee for the cover of a track by its name."""
    title, artist, album = _names[number]
    service = _service(ip, YOUSEE, Tokens())

    def ask(category: str, text: str) -> list[dict]:
        return [x for i in service.search(category, text.strip()[:100], count=50) if (x := _yousee(service, i))]

    def same(a: str, b: str) -> bool:
        return a.casefold() == b.casefold()

    songs: list[dict] = []
    for text in dict.fromkeys((f"{_bare(title)} {artist}", f"{title} {artist}", f"{_bare(title)} {_bare(album)}")):
        songs += ask("tracks", text)  # _yousee keeps the covers of all it finds
        if number in _artwork:
            return _artwork[number]
    # Not every track can be found. Its album has the same cover.
    if album:
        for x in ask("albums", f"{_bare(album)} {artist}"):
            if same(x["title"], album) and (same(x["sub"], artist) or "various" in x["sub"].lower() or not x["sub"]) and x["thumb"]:
                return x["thumb"]
    # The same song by the same artist, from another edition.
    return next((x["thumb"] for x in songs if x["thumb"] and artist and same(x["sub"], artist) and same(_bare(x["title"]), _bare(title))), None)


def artwork(ip: str, uri: str, size: int) -> str | None:
    """Web address of a track's cover, for tracks whose cover the speakers can't give (YouSee: always 404).

    Asking YouSee about a track needs a login, searching doesn't. So search for it by name.
    """
    if (number := _yousee_number(uri)) is None:
        return None
    if number not in _artwork and number in _names and _nothing.get(number, 0) < time.monotonic():
        try:
            if url := _look_up(ip, number):
                _artwork[number] = url
            else:
                _nothing[number] = time.monotonic() + 3600
        except Exception as err:  # noqa: BLE001 - then without a picture
            _LOGGER.debug("No cover for %s: %s", _names[number][0], type(err).__name__)
    url = _artwork.get(number)
    return url.replace("/256x256", f"/{size}x{size}") if url else None


# What radio services told about their stations: when to ask again, and the answer.
_programs: dict[str, tuple[float, dict]] = {}
ASK_AGAIN = 300  # seconds


def about(ip: str, tokens: Tokens) -> dict:
    """Tell which program the radio station sends now: show, text, and again (seconds until it may change).

    Home Assistant only has what the speaker says, cut at the first comma. The service itself has
    the whole name and a description. Empty when it isn't a station from a service that tells.
    """
    import soco
    from soco.music_services import MusicService

    speaker = soco.SoCo(ip)
    speaker = speaker.group.coordinator if speaker.group else speaker
    uri = speaker.avTransport.GetMediaInfo([("InstanceID", 0)])["CurrentURI"] or ""
    scheme, _, rest = uri.partition(":")
    item, _, query = rest.partition("?")
    if not scheme.startswith("x-sonosapi-") or not item:
        return {}
    key = f"{item}?{(sid := parse_qs(query).get('sid', [''])[0])}"
    until, result = _programs.get(key, (0, {}))
    if until <= time.monotonic():
        result, wait_for = {}, ASK_AGAIN
        try:
            known = MusicService.get_all_music_services_names()
            name = next((n for n in RADIO if n in known and str(MusicService.get_data_for_name(n)["Id"]) == sid), None)
            if name:
                data = _service(ip, name, tokens).get_media_metadata(unquote(item)) or {}
                stream = data.get("streamMetadata") or {}
                place = " • ".join(filter(None, (_text(data.get("genre")), _text(stream.get("subtitle")))))
                result = {"show": _text(stream.get("currentShow")), "text": _text(stream.get("description")) or place}
                left = _text(stream.get("secondsRemaining"))
                if left.isdigit():  # a program may end a little later than planned
                    wait_for = min(max(int(left) + 5, 30), ASK_AGAIN)
        except Exception as err:  # noqa: BLE001 - the card then shows what Home Assistant knows
            _LOGGER.debug("No program for %s: %r", uri, err)
        until = time.monotonic() + wait_for
        if len(_programs) > 200:
            _programs.clear()
        _programs[key] = (until, result)
    return {**result, "again": max(1, round(until - time.monotonic()))}
