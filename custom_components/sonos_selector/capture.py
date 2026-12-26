"""Blocking SoCo helpers: capture what a Sonos group is playing (run in an executor)."""

from __future__ import annotations

import base64
import io
import re
from urllib.parse import urljoin

import requests

from .const import PLAYLIST_PREFIX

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


def capture(ip: str, name_hint: str) -> dict:
    """Snapshot the group's playback.

    Queue based (playlist/album): save the queue as a Sonos playlist "SS: <name>"
    (replacing our previous snapshot of that name) so it can be replayed with one call.
    Anything else (radio, line-in): report queue=False; the card stores the stream itself.
    """
    import soco

    c = soco.SoCo(ip).group.coordinator
    uri = c.avTransport.GetMediaInfo([("InstanceID", 0)])["CurrentURI"]
    track = c.get_current_track_info()
    if not uri.startswith("x-rincon-queue:"):
        return {"queue": False, "image": build_image(c.ip_address, [track.get("album_art")])}

    title = re.sub(r"\s+", " ", name_hint or "").strip() or "Queue"
    full = PLAYLIST_PREFIX + title
    for p in c.get_sonos_playlists():
        if p.title == full:
            c.remove_sonos_playlist(p)
    c.create_sonos_playlist_from_queue(full)
    arts = [t.album_art_uri for t in c.get_queue(max_items=4)]
    return {
        "queue": True,
        "id": full,
        "type": "playlist",
        "title": title,
        "image": build_image(c.ip_address, arts),
    }
