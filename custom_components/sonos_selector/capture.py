"""Blocking SoCo helpers: capture and replay what a Sonos group plays (run in an executor)."""

from __future__ import annotations

import base64
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from functools import partial
import io
import random
import re
import threading
from urllib.parse import urljoin
from xml.etree import ElementTree

import requests

try:
    from .const import PLAYLIST_PREFIX
except ImportError:  # imported as a flat module when testing without HA
    from const import PLAYLIST_PREFIX

SIZE = 300
BATCH = 16  # most tracks Sonos accepts in one AddMultipleURIsToQueue call

# Which play request is the latest per speaker, so an older one stops filling the queue.
_latest: dict[str, int] = defaultdict(int)
_locks: dict[str, threading.Lock] = defaultdict(threading.Lock)


def _fetch(base: str, uri: str | None):
    from PIL import Image

    if not uri:
        return None
    try:
        r = requests.get(urljoin(base, uri), timeout=20)  # speakers can take seconds per cover
        r.raise_for_status()
        return Image.open(io.BytesIO(r.content)).convert("RGB")
    except Exception:  # noqa: BLE001 - artwork is best effort
        return None


def build_image(ip: str, uris: list[str]) -> str | None:
    """Single cover, or a 2x2 collage when at least 4 covers are available."""
    from PIL import Image

    base = f"http://{ip}:1400/"
    with ThreadPoolExecutor(4) as pool:
        imgs = [i for i in pool.map(lambda u: _fetch(base, u), uris) if i]
    if not imgs:
        return None
    if len(imgs) >= 4:
        half = SIZE // 2
        out = Image.new("RGB", (SIZE, SIZE))
        for n, im in enumerate(imgs[:4]):
            out.paste(im.resize((half, half)), ((n % 2) * half, (n // 2) * half))
    else:
        out = imgs[0]
        out.thumbnail((SIZE, SIZE))
    buf = io.BytesIO()
    out.save(buf, "JPEG", quality=80)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()


def _coordinator(ip: str):
    import soco

    speaker = soco.SoCo(ip)
    return speaker.group.coordinator if speaker.group else speaker


def _clean_title(name_hint: str) -> str:
    """Turn the playing name into a title, undoing our own naming ("HA: Jazz (2)")."""
    title = re.sub(r"\s+", " ", name_hint or "").strip()
    if title.startswith(PLAYLIST_PREFIX):
        title = re.sub(r" \(\d+\)$", "", title[len(PLAYLIST_PREFIX) :])
    return title.strip() or "Queue"


def _media(c) -> tuple[str, str, str]:
    """What the group plays: (kind, uri, metadata). Kind is playlist, track, radio, input or none."""
    info = c.avTransport.GetMediaInfo([("InstanceID", 0)])
    uri, meta = info["CurrentURI"] or "", info["CurrentURIMetaData"] or ""
    if uri.startswith("x-rincon-queue:"):
        return ("playlist" if c.queue_size else "none"), uri, meta
    if uri.startswith("x-sonos-vli:"):  # Spotify Connect, AirPlay: there is no Sonos queue to read
        return "track", uri, meta
    if uri.startswith(("x-rincon-stream:", "x-sonos-htastream:")):
        return "input", uri, meta
    return ("radio" if uri else "none"), uri, meta


def _didl_title(meta: str) -> str:
    try:
        return ElementTree.fromstring(meta).findtext(
            ".//{http://purl.org/dc/elements/1.1/}title", ""
        ).strip()
    except ElementTree.ParseError:
        return ""


def now(ip: str) -> dict:
    """What can be captured right now."""
    return {"kind": _media(_coordinator(ip))[0]}


def _pick_arts(tracks: list, exclude: list[str] = (), shuffled: bool = False) -> list[str]:
    """Up to 4 cover uris from different albums, avoiding the excluded ones when possible."""
    by_album: dict[str, str] = {}
    for t in tracks:
        if art := getattr(t, "album_art_uri", None):
            by_album.setdefault(getattr(t, "album", None) or art, art)
    arts = list(by_album.values())
    if shuffled:
        random.shuffle(arts)
        arts.sort(key=lambda a: a in exclude)  # stable: new covers first
    return arts[:4]


def _saved_playlist(c, title: str):
    for p in c.get_sonos_playlists(complete_result=True):
        if p.title == title:
            return p
    raise ValueError(f'The Sonos playlist "{title}" no longer exists.')


def picture(ip: str, playlist: str, exclude: list[str]) -> dict:
    """Another random collage, from a saved Sonos playlist or (no name) the current queue."""
    c = _coordinator(ip)
    if playlist:
        tracks = _tracks(c, _saved_playlist(c, playlist))
    elif _media(c)[0] == "playlist":
        tracks = _queue(c)
    else:
        raise ValueError("The playlist is no longer playing.")
    arts = _pick_arts(tracks, exclude, shuffled=True)
    return {"image": build_image(c.ip_address, arts), "arts": arts}


RADIO = ("x-sonosapi-stream:", "x-sonosapi-radio:", "x-sonosapi-hls:", "x-rincon-mp3radio:", "hls-radio:", "aac:")


def _favorite_kind(fav) -> str | None:
    """How to play a favorite; None for shortcuts that can't be played (e.g. an artist page)."""
    uri = _uri(fav)
    if not uri:
        return None
    if uri.startswith(RADIO):
        return "radio"
    if uri.startswith(("x-rincon-cpcontainer:", "x-rincon-playlist:", "file:")):
        return "container"
    if uri.startswith(("x-rincon-stream:", "x-sonos-htastream:")):
        return "input"
    return "container" if "object.container" in (_meta(fav) or "") else "track"


def _meta(fav) -> str:
    return getattr(fav, "resource_meta_data", None) or ""


def library(ip: str) -> list[dict]:
    """Sonos favorites and the user's own Sonos playlists, for the picker."""
    c = _coordinator(ip)
    out = []
    for f in c.music_library.get_sonos_favorites(complete_result=True):
        if kind := _favorite_kind(f):
            art = getattr(f, "album_art_uri", None) or ""
            out.append(
                {
                    "source": "favorite",
                    "ref": f.item_id,
                    "title": f.title,
                    "sub": getattr(f, "description", None) or "",
                    "kind": kind,
                    # Pictures on the speaker itself may be out of reach for the browser.
                    "thumb": art if art.startswith("https://") else "",
                }
            )
    for p in c.get_sonos_playlists(complete_result=True):
        if not p.title.startswith(PLAYLIST_PREFIX):  # those belong to a button
            out.append(
                {"source": "saved", "ref": p.title, "title": p.title, "sub": "Sonos", "kind": "playlist", "thumb": ""}
            )
    return out


def spotify_link(text: str) -> str:
    """Clean link for a pasted Spotify share link or spotify: uri (drops tracking parameters)."""
    m = re.search(
        r"(?:open\.spotify\.com/(?:intl-[\w-]+/)?|spotify:)(playlist|album|track|episode|show)[/:](\w+)",
        text,
    )
    if not m:
        raise ValueError("That is not a Spotify link. In Spotify, use Share > Copy link.")
    return f"https://open.spotify.com/{m[1]}/{m[2]}"


def _spotify_info(link: str) -> dict:
    """Name and cover from Spotify's public oEmbed API (no login needed)."""
    r = requests.get("https://open.spotify.com/oembed", params={"url": link}, timeout=10)
    if r.status_code in (400, 404):
        raise ValueError("Spotify can't find that link. Is the playlist private?")
    r.raise_for_status()
    return r.json()


def preview(ip: str, kind: str, name_hint: str, ref: str = "") -> dict:
    """Name, picture and replay data for the dialog. Changes nothing on the speaker.

    Kind is what is playing (playlist, track, radio, input) or what was picked in the
    library (favorite, saved, link), which ref identifies. The result has the kind to store.
    """
    c = _coordinator(ip)
    if kind == "favorite":
        fav = next(
            (f for f in c.music_library.get_sonos_favorites(complete_result=True) if f.item_id == ref),
            None,
        )
        if not fav:
            raise ValueError("That favorite no longer exists.")
        return {
            "kind": _favorite_kind(fav),
            "title": fav.title,
            "sub": getattr(fav, "description", None) or "",
            "uri": _uri(fav),
            "meta": _meta(fav),
            "image": build_image(c.ip_address, [getattr(fav, "album_art_uri", None)]),
        }
    if kind == "saved":
        tracks = _tracks(c, _saved_playlist(c, ref))
        arts = _pick_arts(tracks)
        return {
            "kind": "playlist",
            "title": ref,
            "uri": ref,
            "count": len(tracks),
            "arts": arts,
            "image": build_image(c.ip_address, arts),
        }
    if kind == "link":
        link = spotify_link(ref)
        info = _spotify_info(link)
        return {
            "kind": "link",
            "title": info.get("title") or "Spotify",
            "sub": "Spotify " + link.split("/")[-2],
            "uri": link,
            "image": build_image(c.ip_address, [info.get("thumbnail_url")]),
        }

    playing, uri, meta = _media(c)
    if playing != kind and not (kind == "track" and playing == "playlist"):
        raise ValueError("Something else is playing now. Please try again.")
    if kind == "playlist":
        arts = _pick_arts(c.get_queue(max_items=40))
        return {
            "kind": kind,
            "title": _clean_title(name_hint),
            "count": c.queue_size,
            "arts": arts,
            "image": build_image(c.ip_address, arts),
        }
    track = c.get_current_track_info()
    image = build_image(c.ip_address, [track.get("album_art")])
    if kind == "track":
        if not track.get("uri"):
            raise ValueError("This track can't be captured.")
        return {
            "kind": kind,
            "title": track.get("title") or name_hint or "Track",
            "sub": track.get("artist") or "",
            "uri": track["uri"],
            "meta": track.get("metadata") or "",
            "image": image,
        }
    title = _didl_title(meta) or name_hint or ("Radio" if kind == "radio" else "Input")
    return {"kind": kind, "title": title, "uri": uri, "meta": meta, "image": image}


def capture(ip: str, name: str) -> dict:
    """Save the queue as a new Sonos playlist "HA: <name>", numbered if that name is taken.

    Nothing is overwritten; the card calls remove() for the old one once the new preset is stored.
    """
    c = _coordinator(ip)
    if _media(c)[0] != "playlist":
        raise ValueError("The playlist is no longer playing.")
    title = _clean_title(name)
    taken = {p.title for p in c.get_sonos_playlists(complete_result=True)}
    full = PLAYLIST_PREFIX + title
    n = 2
    while full in taken:
        full = f"{PLAYLIST_PREFIX}{title} ({n})"
        n += 1
    c.create_sonos_playlist_from_queue(full)
    return {"id": full, "type": "playlist"}


def _start(c, mode: str) -> None:
    """Play the queue from the top. The mode can only be set once the queue is selected."""
    c.play_from_queue(0, start=False)
    c.play_mode = mode
    c.play()


def _tracks(c, playlist) -> list:
    out: list = []
    while True:
        page = c.music_library.browse(playlist, start=len(out), max_items=100)
        out.extend(page)
        if not len(page) or len(out) >= page.total_matches:
            return out


def _queue(c, start: int = 0) -> list:
    out: list = []
    while True:
        page = c.get_queue(start=start + len(out), max_items=100)
        out.extend(page)
        if not len(page) or start + len(out) >= page.total_matches:
            return out


def _uri(item) -> str:
    return item.resources[0].uri if item.resources else ""


def _fill(c, token: int, tracks: list, size: int) -> None:
    """Append the rest of a shuffled playlist, unless something else took over the queue."""
    for i in range(0, len(tracks), BATCH):
        batch = tracks[i : i + BATCH]
        with _locks[c.uid]:
            if _latest[c.uid] != token or c.queue_size != size:
                return
            c.add_multiple_to_queue(batch)
        size += len(batch)


def _add_uri(c, uri: str, meta: str) -> None:
    c.avTransport.AddURIToQueue(
        [
            ("InstanceID", 0),
            ("EnqueuedURI", uri),
            ("EnqueuedURIMetaData", meta),
            ("DesiredFirstTrackNumberEnqueued", 0),
            ("EnqueueAsNext", 0),
        ]
    )


def play(ip: str, kind: str, ref: str, meta: str, shuffle: bool, repeat: bool):
    """Play a preset. Returns (track uris, function that queues the rest or None).

    Kinds: playlist (saved Sonos playlist, ref is its title), container (album or playlist of
    a music service), link (Spotify link), track, and radio/input (played without a queue).

    Shuffle: the tracks are queued in random order and played straight through, because with
    Sonos' own shuffle the queue position jumps around instead of counting 1, 2, 3...
    """
    c = _coordinator(ip)
    tracks: list = []
    if kind == "playlist":
        item = _saved_playlist(c, ref)
        tracks = _tracks(c, item)
        if not tracks:
            raise ValueError(f'The Sonos playlist "{ref}" is empty.')
        add = partial(c.add_to_queue, item)
    elif kind == "link":
        from soco.plugins.sharelink import ShareLinkPlugin

        add = partial(ShareLinkPlugin(c).add_share_link_to_queue, spotify_link(ref))
    else:
        add = partial(_add_uri, c, ref, meta)

    with _locks[c.uid]:
        _latest[c.uid] += 1
        token = _latest[c.uid]
        if kind in ("radio", "input"):
            c.play_uri(ref, meta)
            return [ref], None
        c.clear_queue()
        if not tracks:  # only Sonos can expand these: queue them once to read the tracks
            add()
            tracks = _queue(c)
            if not tracks:
                raise ValueError("Sonos couldn't load any tracks from it.")
            if shuffle and len(tracks) > 1:
                c.clear_queue()
        elif not shuffle:
            add()
        uris = [_uri(t) for t in tracks]
        shuffle = shuffle and len(tracks) > 1
        if shuffle:
            random.shuffle(tracks)
            try:
                c.add_multiple_to_queue(tracks[:BATCH])
            except Exception:  # noqa: BLE001 - e.g. a service refusing it: use Sonos' shuffle
                c.clear_queue()
                add()
                _start(c, "SHUFFLE" if repeat else "SHUFFLE_NOREPEAT")
                return uris, None
        elif c.queue_size == 0:
            add()
        _start(c, "REPEAT_ALL" if repeat else "NORMAL")
        size = c.queue_size
    rest = tracks[BATCH:] if shuffle else []
    return uris, partial(_fill, c, token, rest, size) if rest else None


def remove(ip: str, playlist: str) -> bool:
    """Delete one of our own playlists. Returns False if it no longer exists."""
    if not playlist.startswith(PLAYLIST_PREFIX):
        raise ValueError(f"{playlist} was not created by Sonos Selector")
    c = _coordinator(ip)
    for p in c.get_sonos_playlists(complete_result=True):
        if p.title == playlist:
            c.remove_sonos_playlist(p)
            return True
    return False
