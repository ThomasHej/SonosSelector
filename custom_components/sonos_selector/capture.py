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


def preview(ip: str, kind: str, name_hint: str) -> dict:
    """Name, picture and replay data for the capture dialog. Changes nothing on the speaker."""
    c = _coordinator(ip)
    playing, uri, meta = _media(c)
    if playing != kind and not (kind == "track" and playing == "playlist"):
        raise ValueError("Something else is playing now. Please try again.")
    if kind == "playlist":
        arts = [getattr(t, "album_art_uri", None) for t in c.get_queue(max_items=4)]
        return {
            "title": _clean_title(name_hint),
            "count": c.queue_size,
            "image": build_image(c.ip_address, arts),
        }
    track = c.get_current_track_info()
    image = build_image(c.ip_address, [track.get("album_art")])
    if kind == "track":
        if not track.get("uri"):
            raise ValueError("This track can't be captured.")
        return {
            "title": track.get("title") or name_hint or "Track",
            "artist": track.get("artist") or "",
            "uri": track["uri"],
            "meta": track.get("metadata") or "",
            "image": image,
        }
    title = _didl_title(meta) or name_hint or ("Radio" if kind == "radio" else "Input")
    return {"title": title, "uri": uri, "meta": meta, "image": image}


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


def play_playlist(ip: str, playlist: str, shuffle: bool, repeat: bool):
    """Play a Sonos playlist by title. Returns (track uris, function that queues the rest or None).

    Shuffle: the tracks are queued in random order and played straight through, because with
    Sonos' own shuffle the queue position jumps around instead of counting 1, 2, 3...
    """
    c = _coordinator(ip)
    item = next(
        (p for p in c.get_sonos_playlists(complete_result=True) if p.title == playlist), None
    )
    tracks = _tracks(c, item) if item else []
    if not tracks:
        raise ValueError(f'The Sonos playlist "{playlist}" is missing or empty.')
    uris = [_uri(t) for t in tracks]
    with _locks[c.uid]:
        _latest[c.uid] += 1
        token = _latest[c.uid]
        c.clear_queue()
        if shuffle:
            random.shuffle(tracks)
            try:
                c.add_multiple_to_queue(tracks[:BATCH])
            except Exception:  # noqa: BLE001 - e.g. a service refusing it: use Sonos' shuffle
                c.clear_queue()
                c.add_to_queue(item)
                _start(c, "SHUFFLE" if repeat else "SHUFFLE_NOREPEAT")
                return uris, None
        else:
            c.add_to_queue(item)
        _start(c, "REPEAT_ALL" if repeat else "NORMAL")
        size = c.queue_size
    rest = tracks[BATCH:] if shuffle else []
    return uris, partial(_fill, c, token, rest, size) if rest else None


def play_uri(ip: str, kind: str, uri: str, meta: str):
    """Play a captured track, radio station or input. Same return value as play_playlist."""
    c = _coordinator(ip)
    with _locks[c.uid]:
        _latest[c.uid] += 1
        if kind == "track":
            c.clear_queue()
            c.avTransport.AddURIToQueue(
                [
                    ("InstanceID", 0),
                    ("EnqueuedURI", uri),
                    ("EnqueuedURIMetaData", meta),
                    ("DesiredFirstTrackNumberEnqueued", 0),
                    ("EnqueueAsNext", 0),
                ]
            )
            _start(c, "NORMAL")
        else:
            c.play_uri(uri, meta)
    return [uri], None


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
