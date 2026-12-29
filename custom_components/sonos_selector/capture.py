"""Blocking SoCo helpers: capture what a Sonos group is playing (run in an executor)."""

from __future__ import annotations

import base64
import io
import re
from urllib.parse import urljoin

import requests

try:
    from .const import PLAYLIST_PREFIX
except ImportError:  # imported as a flat module when testing without HA
    from const import PLAYLIST_PREFIX

SIZE = 300


def _fetch(base: str, uri: str | None):
    from PIL import Image

    if not uri:
        return None
    try:
        r = requests.get(urljoin(base, uri), timeout=8)
        r.raise_for_status()
        return Image.open(io.BytesIO(r.content)).convert("RGB")
    except Exception:  # noqa: BLE001 - artwork is best effort
        return None


def build_image(ip: str, uris: list[str]) -> str | None:
    """Single cover, or a 2x2 collage when at least 4 covers are available."""
    from PIL import Image

    base = f"http://{ip}:1400/"
    imgs = [i for i in (_fetch(base, u) for u in uris) if i]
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


def capture(ip: str, name_hint: str) -> dict:
    """Snapshot the group's playback.

    Queue based (playlist/album): save the queue as a new Sonos playlist "HA: <name>",
    numbered if that name is taken, so it can be replayed with one call. Nothing is
    overwritten; the card calls remove() for the old one once the new preset is stored.
    Anything else (radio, line-in): report queue=False; the card stores the stream itself.
    """
    c = _coordinator(ip)
    uri = c.avTransport.GetMediaInfo([("InstanceID", 0)])["CurrentURI"] or ""
    if not uri.startswith("x-rincon-queue:"):
        track = c.get_current_track_info()
        return {"queue": False, "image": build_image(c.ip_address, [track.get("album_art")])}

    title = _clean_title(name_hint)
    taken = {p.title for p in c.get_sonos_playlists(complete_result=True)}
    full = PLAYLIST_PREFIX + title
    n = 2
    while full in taken:
        full = f"{PLAYLIST_PREFIX}{title} ({n})"
        n += 1
    c.create_sonos_playlist_from_queue(full)
    try:
        arts = [getattr(t, "album_art_uri", None) for t in c.get_queue(max_items=4)]
        image = build_image(c.ip_address, arts)
    except Exception:  # noqa: BLE001 - artwork is best effort, the playlist is saved
        image = None
    return {"queue": True, "id": full, "type": "playlist", "title": title, "image": image}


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
