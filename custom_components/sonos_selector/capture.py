"""Blocking SoCo helpers: capture and replay what a Sonos group plays (run in an executor)."""

from __future__ import annotations

import base64
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor, as_completed
from functools import partial
import hashlib
import io
import random
import re
import threading
import time
from types import SimpleNamespace
from urllib.parse import parse_qs, quote, unquote, urljoin, urlsplit
from uuid import uuid4
from xml.etree import ElementTree

import requests

try:
    from .const import PLAYLIST_PREFIX
    from .search import artwork, found, note, unnamed
except ImportError:  # imported as a flat module when testing without HA
    from const import PLAYLIST_PREFIX
    from search import artwork, found, note, unnamed

SIZE = 300
HEAD_START = 10  # tracks to shuffle before the music starts; about 30 ms each

# Which play request is the latest per speaker, so an older one stops shuffling the queue.
_latest: dict[str, int] = defaultdict(int)
_locks: dict[str, threading.Lock] = defaultdict(threading.Lock)
_shuffling: dict[str, int] = {}  # the play request whose queue is still being shuffled


def _fetch(base: str, uri: str | None):
    from PIL import Image

    if not uri:
        return None
    try:
        url = urljoin(base, uri)
        parts = urlsplit(url)
        if parts.path == "/getaa" and (track := parse_qs(parts.query).get("u")):
            url = artwork(parts.hostname, track[0], 300) or url
        r = requests.get(url, timeout=20)  # speakers can take seconds per cover
        r.raise_for_status()
        return Image.open(io.BytesIO(r.content)).convert("RGB")
    except Exception:  # noqa: BLE001 - artwork is best effort
        return None


def _silent(fraction: float) -> None:
    """Default for the report argument: nobody wants to know the progress."""


def build_image(ip: str, uris: list[str], report=_silent, done: float = 0.05) -> str | None:
    """Single cover, or a 2x2 collage when at least 4 covers are available.

    Progress is reported from done up to 1, one step per cover.
    """
    from PIL import Image

    base = f"http://{ip}:1400/"
    report(done)
    with ThreadPoolExecutor(4) as pool:
        jobs = [pool.submit(_fetch, base, u) for u in uris]
        for n, _ in enumerate(as_completed(jobs), 1):
            report(done + (1 - done) * n / len(jobs))
    imgs = [i for i in (job.result() for job in jobs) if i]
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


def _saved_playlist(c, ref: str):
    """Find a Sonos playlist by title, or by id ("SQ:3")."""
    for p in c.get_sonos_playlists(complete_result=True):
        if ref in (p.title, p.item_id):
            return p
    raise ValueError(f'The Sonos playlist "{ref}" no longer exists.')


def _link_source(link: str) -> tuple[str, str]:
    """The uri and metadata SoCo would queue for a Spotify link."""
    from soco.plugins.sharelink import ShareLinkPlugin

    sent: dict = {}

    def record(args, **_):
        sent.update(args)
        return {"FirstTrackNumberEnqueued": 1}

    recorder = SimpleNamespace(avTransport=SimpleNamespace(AddURIToQueue=record))
    ShareLinkPlugin(recorder).add_share_link_to_queue(link)
    return sent["EnqueuedURI"], sent["EnqueuedURIMetaData"]


def _expand(c, uri: str, meta: str) -> list:
    """Tracks of a music service playlist or album.

    Only Sonos can list them, so load it into a temporary playlist; the queue isn't touched.
    """
    temp = c.create_sonos_playlist(f"{PLAYLIST_PREFIX}temp {uuid4().hex[:8]}")
    try:
        c.avTransport.AddURIToSavedQueue(
            [
                ("InstanceID", 0),
                ("UpdateID", 0),
                ("ObjectID", temp.item_id),
                ("EnqueuedURI", uri),
                ("EnqueuedURIMetaData", meta),
                ("AddAtIndex", 4294967295),
            ]
        )
        return _tracks(c, temp)
    finally:
        c.remove_sonos_playlist(temp)


def picture(ip: str, kind: str, ref: str, meta: str, exclude: list[str], report=_silent) -> dict:
    """Another random collage, from the current queue or from a preset's tracks."""
    report(0.05)
    c = _coordinator(ip)
    if kind == "playlist":
        tracks = _tracks(c, _saved_playlist(c, ref))
    elif kind == "container":
        tracks = _expand(c, ref, meta)
    elif kind == "link":
        tracks = _expand(c, *_link_source(spotify_link(ref)))
    elif _media(c)[0] == "playlist":
        tracks = _queue(c)
    else:
        raise ValueError("The playlist is no longer playing.")
    arts = _pick_arts(tracks, exclude, shuffled=True)
    return {"image": build_image(c.ip_address, arts, report, 0.3), "arts": arts}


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


def preview(ip: str, kind: str, name_hint: str, ref: str = "", report=_silent) -> dict:
    """Name, picture and replay data for the dialog. Changes nothing on the speaker.

    Kind is what is playing (playlist, track, radio, input) or what was picked in the
    library or a search (favorite, saved, link, station), which ref identifies. The result has
    the kind to store.
    """
    report(0.05)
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
            "image": build_image(c.ip_address, [getattr(fav, "album_art_uri", None)], report, 0.3),
        }
    if kind == "saved":
        playlist = _saved_playlist(c, ref)
        tracks = _tracks(c, playlist)
        arts = _pick_arts(tracks)
        return {
            "kind": "playlist",
            "title": playlist.title,
            "uri": playlist.title,
            "count": len(tracks),
            "arts": arts,
            "image": build_image(c.ip_address, arts, report, 0.3),
        }
    if kind == "station":  # or anything else from a search, except Spotify links
        if not (it := found(ref)):
            raise ValueError("Please search for that again.")
        return {
            "kind": it["kind"],
            "title": it["title"],
            "sub": {"radio": it["by"], "track": it["sub"]}.get(it["kind"]) or f"{it['by']} {it['type']}",
            "uri": it["id"],
            "meta": it["meta"],
            "image": build_image(c.ip_address, [it["thumb"]], report, 0.3),
        }
    if kind == "link":
        link = spotify_link(ref)
        if known := found(link):  # a search also finds what oEmbed doesn't know
            info = {"title": known["title"], "thumbnail_url": known["thumb"]}
        else:
            info = _spotify_info(link)
        return {
            "kind": "link",
            "title": info.get("title") or "Spotify",
            "sub": "Spotify " + link.split("/")[-2],
            "uri": link,
            "image": build_image(c.ip_address, [info.get("thumbnail_url")], report, 0.3),
        }

    playing, uri, meta = _media(c)
    if playing != kind and not (kind == "track" and playing == "playlist"):
        raise ValueError("Something else is playing now. Please try again.")
    if kind == "playlist":
        arts = _pick_arts(_noted(c.get_queue(max_items=40)))
        return {
            "kind": kind,
            "title": _clean_title(name_hint),
            "count": c.queue_size,
            "arts": arts,
            "image": build_image(c.ip_address, arts, report, 0.3),
        }
    track = c.get_current_track_info()
    note(track.get("uri"), track.get("title"), track.get("artist"), track.get("album"))
    image = build_image(c.ip_address, [track.get("album_art")], report, 0.3)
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
        page = _noted(c.music_library.browse(playlist, start=len(out), max_items=100))
        out.extend(page)
        if not len(page) or len(out) >= page.total_matches:
            return out


def _queue(c, start: int = 0) -> list:
    out: list = []
    while True:
        page = _noted(c.get_queue(start=start + len(out), max_items=100))
        out.extend(page)
        if not len(page) or start + len(out) >= page.total_matches:
            return out


def _noted(tracks):
    """The same tracks, with their names remembered for finding covers."""
    for t in tracks:
        note(_uri(t), getattr(t, "title", ""), getattr(t, "creator", ""), getattr(t, "album", ""))
    return tracks


def _uri(item) -> str:
    return item.resources[0].uri if item.resources else ""


def _move(c, source: int, target: int) -> None:
    """Move one queue track (0-based) to another place. Target is where it ends up."""
    if source != target:
        c.avTransport.ReorderTracksInQueue(
            [
                ("InstanceID", 0),
                ("StartingIndex", source + 1),
                ("NumberOfTracks", 1),
                ("InsertBefore", target + 1 + (target > source)),  # counted before the move
                ("UpdateID", 0),
            ]
        )


def _shuffle_rest(c, token: int, size: int) -> None:
    """Shuffle the queue behind the head start, unless something else took over the queue."""
    try:
        for i in range(HEAD_START, size - 1):
            with _locks[c.uid]:
                if _latest[c.uid] != token or (i % 5 == 0 and c.queue_size != size):
                    return
                _move(c, random.randrange(i, size), i)
    finally:
        if _shuffling.get(c.uid) == token:
            del _shuffling[c.uid]


def wanted(keys: list[str], order: list[str]) -> list[int]:
    """Which track (index in keys) comes where, to follow a saved order.

    Tracks that are gone are skipped. New ones come after the track they follow in the playlist.
    """
    places = defaultdict(list)
    for i, key in enumerate(keys):
        places[key].append(i)
    result = [places[key].pop(0) for key in order if places.get(key)]
    for i in sorted(i for rest in places.values() for i in rest):
        result.insert(result.index(i - 1) + 1 if i else 0, i)
    return result


def _arrange(c, keys: list[str], order: list[str]) -> list[int]:
    """Put the queue in a saved order with as few moves as possible. Returns wanted()."""
    target = wanted(keys, order)
    # The longest row of tracks that already follow each other can stay where it is.
    best: list[tuple[int, int]] = []  # length and previous place, for each place
    for p, i in enumerate(target):
        length, prev = max(((best[q][0], q) for q in range(p) if target[q] < i), default=(0, -1))
        best.append((length + 1, prev))
    stay, p = set(), max(range(len(best)), key=lambda q: best[q][0], default=-1)
    while p >= 0:
        stay.add(target[p])
        p = best[p][1]
    now = list(range(len(keys)))
    for p, i in enumerate(target):
        if i in stay:
            continue
        source = now.index(i)
        now.pop(source)
        place = now.index(target[p - 1]) + 1 if p else 0
        now.insert(place, i)
        _move(c, source, place)
    return target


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


def play(ip: str, kind: str, ref: str, meta: str, shuffle: bool, repeat: bool, order: list[str] | None = None):
    """Play a preset. Returns (track uris, function that shuffles the rest or None).

    Order: the tracks as somebody arranged them (see move_in), when it isn't shuffled.

    Kinds: playlist (saved Sonos playlist, ref is its title), container (album or playlist of
    a music service), link (Spotify link), track, and radio/input (played without a queue).

    Shuffle: the queue itself is put in random order and played straight through, because with
    Sonos' own shuffle the queue position jumps around instead of counting 1, 2, 3...
    The tracks are moved, not queued one by one: that loses the music service account and
    then Sonos can't play them.
    """
    c = _coordinator(ip)
    if kind == "playlist":
        add = partial(c.add_to_queue, _saved_playlist(c, ref))
    elif kind == "link":
        add = partial(_add_uri, c, *_link_source(spotify_link(ref)))
    elif kind == "track" and (m := re.search(r"spotify:track:(\w+)", unquote(ref))):
        # The metadata of a playing track has no account either; a link does.
        add = partial(_add_uri, c, *_link_source(f"https://open.spotify.com/track/{m[1]}"))
    else:
        add = partial(_add_uri, c, ref, meta)

    with _locks[c.uid]:
        _latest[c.uid] += 1
        token = _latest[c.uid]
        _shuffling.pop(c.uid, None)
        if kind in ("radio", "input"):
            c.play_uri(ref, meta)
            return [ref], None
        c.clear_queue()
        add()
        uris = [_uri(t) for t in _queue(c)]
        size = len(uris)
        if not size:
            raise ValueError("Sonos couldn't load any tracks from it.")
        mode = "REPEAT_ALL" if repeat else "NORMAL"
        if shuffle:
            try:
                for i in range(min(HEAD_START, size - 1)):
                    _move(c, random.randrange(i, size), i)
            except Exception:  # noqa: BLE001 - use Sonos' own shuffle instead
                mode = "SHUFFLE" if repeat else "SHUFFLE_NOREPEAT"
        elif order:
            try:
                uris = [uris[i] for i in _arrange(c, [track_key(u) for u in uris], order)]
            except Exception:  # noqa: BLE001 - then in the playlist's own order
                uris = [_uri(t) for t in _queue(c)]
        _start(c, mode)
        more = shuffle and not mode.startswith("SHUFFLE") and size - 1 > HEAD_START
        if more:
            _shuffling[c.uid] = token
    return uris, partial(_shuffle_rest, c, token, size) if more else None


def queue(ip: str) -> list[dict]:
    """The tracks in the queue."""
    c = _coordinator(ip)
    with _locks[c.uid]:  # not while tracks are being moved
        return _listed(_queue(c))


def _listed(tracks: list) -> list[dict]:
    return [{"title": t.title or "", "artist": getattr(t, "creator", "") or "", "uri": _uri(t)} for t in tracks]


def _nearest(items: list[str], item: str, index: int) -> int | None:
    """Where this is in the list, closest to the index."""
    return min((i for i, x in enumerate(items) if x == item), key=lambda i: abs(i - index), default=None)


def move_in(order: list[str], tracks: list[str], at: int) -> list[str]:
    """The order, with the track that is now at this place in the queue moved there as well.

    The queue may have been changed for this time only, so the track is put behind the one it
    follows now.
    """
    key = tracks[at]
    if (source := _nearest(order, key, at)) is None:
        return order
    rest = order[:source] + order[source + 1 :]
    for before in reversed(range(at)):
        if (place := _nearest(rest, tracks[before], before)) is not None:
            return [*rest[: place + 1], key, *rest[place + 1 :]]
    return [key, *rest]


def edit(ip: str, action: str, index: int, uri: str, to: int = 0) -> dict:
    """Change the queue. Returns its tracks, their keys, and where the track is now.

    move: to this place. next: right after the track that plays. skip: just before it, so it is
    passed over. delete: out of the queue. The music goes on in all cases.
    """
    c = _coordinator(ip)
    for _ in range(300):  # a track that is moved now would be shuffled away again
        if c.uid not in _shuffling:
            break
        time.sleep(0.1)
    with _locks[c.uid]:
        uris = [_uri(t) for t in _queue(c)]
        at = _nearest(uris, uri, index)
        if at is None:
            raise ValueError("That track is no longer in the queue.")
        before = [track_key(u) for u in uris]
        if action != "delete" and c.play_mode.startswith("SHUFFLE"):
            raise ValueError("Shuffle is on in the Sonos app. Turn it off there to change the order.")
        now = -1
        if (_media_uri(c)).startswith("x-rincon-queue:"):
            now = int(c.avTransport.GetPositionInfo([("InstanceID", 0), ("Channel", "Master")])["Track"]) - 1
        if action == "delete":
            if at == now and len(uris) > 1 and c.get_current_transport_info()["current_transport_state"] == "PLAYING":
                try:
                    c.next()
                except Exception:  # noqa: BLE001 - it is the last one
                    pass
            c.remove_from_queue(at)
        else:
            if action == "move":
                to = max(0, min(to, len(uris) - 1))
            elif now < 0:
                raise ValueError("The queue isn't playing.")
            elif at == now:
                to = at
            else:  # the track that plays moves up one when this one was above it
                to = now - (at < now) + (action == "next")
            _move(c, at, to)
            at = to
        tracks = _queue(c)
    return {"tracks": _listed(tracks), "at": at, "before": before, "after": [track_key(_uri(t)) for t in tracks]}


def _media_uri(c) -> str:
    return c.avTransport.GetMediaInfo([("InstanceID", 0)])["CurrentURI"] or ""


# Covers for the track list, by track uri. Spotify tells where a cover is in about 0.1 s; the
# speaker needs about 2 s for each, so it is only asked for other music.
_covers: dict[str, str] = {}


_large_covers: dict[str, str] = {}


def _one_cover(base: str, size: int, uri: str) -> str | None:
    if m := re.search(r"spotify:track:(\w+)", unquote(uri)):
        try:
            if url := _spotify_info(f"https://open.spotify.com/track/{m[1]}").get("thumbnail_url"):
                # The same picture in 640 instead of 300 pixels.
                return url if size <= 300 else url.replace("ab67616d00001e02", "ab67616d0000b273")
        except Exception:  # noqa: BLE001 - ask the speaker
            pass
    if url := artwork(urlsplit(base).hostname, uri, 600 if size > 300 else 256):
        return url
    if not (img := _fetch(base, f"/getaa?s=1&u={quote(uri, safe='')}")):
        return None
    img.thumbnail((size, size))
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=80)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()


def covers(ip: str, uris: list[str], large: bool = False) -> dict[str, str]:
    """Pictures of these tracks: {uri: web address or data url}, without those that have none."""
    known, size, limit = (_large_covers, 640, 60) if large else (_covers, 132, 2000)
    result = {u: known[u] for u in uris if u in known}
    missing = [u for u in dict.fromkeys(uris) if u not in result]
    if any(map(unnamed, missing)):  # the list was read before a restart
        _queue(_coordinator(ip))
    with ThreadPoolExecutor(4) as pool:
        found = zip(missing, pool.map(partial(_one_cover, f"http://{ip}:1400", size), missing))
        new = {u: c for u, c in found if c}
    if len(known) > limit:
        known.clear()
    known.update(new)
    return result | new


def ahead(ip: str, position: int) -> list[dict]:
    """Large covers of the track at this position (from 1), the next two and the one before."""
    c = _coordinator(ip)
    size = c.queue_size
    if not size:
        return []
    uris = []
    for i in dict.fromkeys((position - 1 + step) % size for step in (0, 1, 2, -1)):
        if len(page := _noted(c.get_queue(start=i, max_items=1))):
            uris.append(_uri(page[0]))
    found = covers(ip, [u for u in uris if u], True)
    return [{"uri": u, "cover": found[u]} for u in dict.fromkeys(uris) if u in found]


def jump(ip: str, index: int, uri: str) -> int:
    """Play this track of the queue. Returns where it is: it may have moved since the list was read."""
    c = _coordinator(ip)
    with _locks[c.uid]:
        page = c.get_queue(start=index, max_items=1)
        if not len(page) or _uri(page[0]) != uri:
            uris = [_uri(t) for t in _queue(c)]
            if uri not in uris:
                raise ValueError("That track is no longer in the queue.")
            index = uris.index(uri)
        c.play_from_queue(index)
    return index


# Last seen queue per speaker: (update id, size, fingerprint).
_queues: dict[str, tuple[int, int, str]] = {}


def track_key(uri: str | None) -> str:
    return unquote(uri or "").split("?")[0]


def fingerprint(ip: str) -> str:
    """Identifies what the speaker plays from: the tracks in the queue in any order, or the station.

    Cheap to ask often: the queue is only read again when Sonos says it changed.
    """
    c = _coordinator(ip)
    uri = _media_uri(c)
    if not uri.startswith("x-rincon-queue:"):
        return "uri:" + track_key(uri)
    with _locks[c.uid]:  # not while play() fills or shuffles it
        page = c.get_queue(max_items=1)
        seen = (page.update_id, page.total_matches)
        if (known := _queues.get(c.uid)) and known[:2] == seen:
            return known[2]
        keys = sorted(track_key(_uri(t)) for t in _queue(c))
    result = "queue:" + hashlib.sha1("\n".join(keys).encode()).hexdigest()
    _queues[c.uid] = (*seen, result)
    return result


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
