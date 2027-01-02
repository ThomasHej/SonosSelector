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
    from . import lists
    from .const import PLAYLIST_PREFIX
    from .search import artwork, found, note, queued, unnamed
except ImportError:  # imported as a flat module when testing without HA
    import lists
    from const import PLAYLIST_PREFIX
    from search import artwork, found, note, queued, unnamed

SIZE = 300
AGAIN_AFTER = 2  # seconds before a playlist that can't be read is tried once more
SETTLE = 5  # seconds for the speakers to tell each other what changed; takes about 0.8 s
TRIES = 3  # before a track counts as gone
NOTHING = "Sonos couldn't load any tracks from it."

_locks: dict[str, threading.Lock] = defaultdict(threading.Lock)  # per speaker, to change its queue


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


def _copy(c, uri: str, meta: str, title: str) -> tuple:
    """Put a playlist or album in a new Sonos playlist; the queue isn't touched. Returns it and its tracks."""
    made = c.create_sonos_playlist(title)
    try:
        c.avTransport.AddURIToSavedQueue(
            [
                ("InstanceID", 0),
                ("UpdateID", 0),
                ("ObjectID", made.item_id),
                ("EnqueuedURI", uri),
                ("EnqueuedURIMetaData", meta),
                ("AddAtIndex", 4294967295),
            ]
        )
        return made, _tracks(c, made)
    except Exception:
        c.remove_sonos_playlist(made)
        raise


def _expand(c, uri: str, meta: str) -> list:
    """Tracks of a music service playlist or album. Only Sonos can list them."""
    temp, tracks = _copy(c, uri, meta, f"{PLAYLIST_PREFIX}temp {uuid4().hex[:8]}")
    c.remove_sonos_playlist(temp)
    return tracks


def _origin(c, kind: str, ref: str, meta: str) -> tuple[str, str]:
    """The uri and metadata of a playlist or album, as Sonos wants them."""
    if kind == "link":
        return _link_source(spotify_link(ref))
    if kind == "playlist":
        from soco.data_structures import to_didl_string

        saved = _saved_playlist(c, ref)
        return _uri(saved), to_didl_string(saved)
    return ref, meta


def readable(ip: str, kind: str, ref: str, meta: str) -> bool:
    """Whether the original is still there. Raises when it isn't."""
    c = _coordinator(ip)
    if not (_tracks(c, _saved_playlist(c, ref)) if kind == "playlist" else _expand(c, *_origin(c, kind, ref, meta))):
        raise ValueError(NOTHING)
    return True


def freeze(ip: str, kind: str, ref: str, meta: str, name: str) -> dict:
    """Copy a playlist as it is now to a Sonos playlist of our own."""
    c = _coordinator(ip)
    made, tracks = _copy(c, *_origin(c, kind, ref, meta), _new_title(c, name))
    if not tracks:
        c.remove_sonos_playlist(made)
        raise ValueError(NOTHING)
    return {"copy": made.title, "last": _listed(tracks)}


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
    full = _new_title(c, name)
    c.create_sonos_playlist_from_queue(full)
    return {"id": full, "type": "playlist"}


def _new_title(c, name: str) -> str:
    title = _clean_title(name)
    taken = {p.title for p in c.get_sonos_playlists(complete_result=True)}
    full = PLAYLIST_PREFIX + title
    n = 2
    while full in taken:
        full = f"{PLAYLIST_PREFIX}{title} ({n})"
        n += 1
    return full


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


def _plan(tracks: list[dict], changes: dict) -> tuple[list[int], list[dict]]:
    """Which tracks (index) come in the queue, in which order, and the hidden ones."""
    keys = [track_key(t["uri"]) for t in tracks]
    names = lists.ids(keys)
    order = lists.arrange(keys, changes)
    if not order:
        raise ValueError("You deleted all tracks of this playlist. Undo my changes in Edit Options brings them back.")
    hidden = [i for i in order if i in set(changes["hidden"])]
    if len(hidden) == len(order):  # the others were taken out of the playlist
        hidden = []
    place = {name: i for i, name in enumerate(names)}
    ghosts = lists.ghosts(order, hidden, {i: tracks[place[i]] for i in hidden})
    return [place[i] for i in order if i not in set(hidden)], ghosts


def _arrange(c, size: int, target: list[int]) -> None:
    """Change the queue, which holds a playlist of this size, to these tracks in this order."""
    now = list(range(size))
    for i in sorted(set(now) - set(target), reverse=True):
        c.remove_from_queue(i)
        now.pop(i)
    stay = lists.steady(target)
    for p, i in enumerate(target):
        if i in stay:
            continue
        source = now.index(i)
        now.pop(source)
        to = now.index(target[p - 1]) + 1 if p else 0
        now.insert(to, i)
        _move(c, source, to)


def _add_uri(c, uri: str, meta: str, place: int = 0) -> None:
    c.avTransport.AddURIToQueue(
        [
            ("InstanceID", 0),
            ("EnqueuedURI", uri),
            ("EnqueuedURIMetaData", meta),
            ("DesiredFirstTrackNumberEnqueued", place),  # 0: last
            ("EnqueueAsNext", 0),
        ]
    )


def _again(track: dict) -> tuple[str, str]:
    """The uri and metadata to queue a track that was in the queue before."""
    if m := re.search(r"spotify:track:(\w+)", unquote(track["uri"])):
        return _link_source(f"https://open.spotify.com/track/{m[1]}")
    return queued(track["uri"], track["title"])


def _fill(c, source, memo: dict) -> list[dict] | None:
    """Put the playlist in the queue and return its tracks.

    None when neither the original nor the copy is there, but memo["last"] is known. Then nothing
    was changed: the old queue only goes once the new one is behind it.
    """
    from soco.exceptions import SoCoException

    paused = _media_uri(c).startswith("x-rincon-queue:") and _is_playing(c)
    if paused:  # Sonos adds tracks twice as fast then
        c.pause()

    def load(add) -> list[dict]:
        old = c.queue_size
        add()
        if c.queue_size == old:
            raise ValueError(NOTHING)
        # A shuffled queue gets them mixed in between the old ones. In its own order they are last.
        _select(c)
        if old:
            c.avTransport.RemoveTrackRangeFromQueue(
                [("InstanceID", 0), ("UpdateID", 0), ("StartingIndex", 1), ("NumberOfTracks", old)]
            )
        return _listed(_queue(c))

    if memo["live"] or not memo["last"]:
        try:
            return load(source())
        except (SoCoException, ValueError):
            if not memo["last"]:
                if paused:
                    c.play()
                raise
        time.sleep(AGAIN_AFTER)  # it may only have been out of reach for a moment
        try:
            return load(source())
        except (SoCoException, ValueError):
            pass
    if memo["copy"]:
        try:
            tracks = load(partial(c.add_to_queue, _saved_playlist(c, memo["copy"])))
            memo["live"] = False
            return tracks
        except (SoCoException, ValueError):
            memo["copy"] = None
    if paused:
        c.play()
    return None


def _is_playing(c) -> bool:
    return c.get_current_transport_info()["current_transport_state"] == "PLAYING"


def _others(c) -> list:
    """All speakers that can do something for all, like making a Sonos playlist. Those that don't play are faster."""
    idle, busy = [], []
    for group in c.all_groups:
        try:
            if group.coordinator.is_visible:
                (busy if _is_playing(group.coordinator) else idle).append(group.coordinator)
        except Exception:  # noqa: BLE001 - it is off
            continue
    return idle + busy or [c]


def rebuild(ip: str, tracks: list[dict], name: str, report=_silent, stop=lambda: False) -> dict:
    """Make a Sonos playlist of our own from these tracks. Sonos takes about 0.8 s for each.

    It may take long but must be complete, so a track is tried again, and another speaker goes on
    when this one is gone. Report gets the number of tracks done. Returns the title ("copy"), and
    the names of the tracks that the music service doesn't have any more ("missed").
    """
    from soco.exceptions import SoCoException

    speakers = _others(_coordinator(ip))
    made = speakers[0].create_sonos_playlist(_new_title(speakers[0], name))
    update, added, missed = 0, 0, []

    def check() -> None:
        if stop():
            raise InterruptedError("Home Assistant is stopping.")

    def resume() -> bool:
        """Find a speaker that answers, and whether the track got in after all."""
        nonlocal update
        for _ in range(TRIES * 10):
            for speaker in speakers:
                check()
                try:
                    page = speaker.music_library.browse(made, max_items=1)
                except (requests.RequestException, OSError):
                    continue
                if page.total_matches < added:  # it hasn't heard of the last ones yet
                    continue
                speakers.remove(speaker)
                speakers.insert(0, speaker)
                update = page.update_id
                return page.total_matches > added
            time.sleep(AGAIN_AFTER)
        raise ConnectionError("No speaker answers.")

    try:
        for n, track in enumerate(tracks, 1):
            uri, meta = _again(track)
            refused = 0
            while True:
                check()
                try:
                    update = speakers[0].avTransport.AddURIToSavedQueue(
                        [
                            ("InstanceID", 0),
                            ("UpdateID", update),
                            ("ObjectID", made.item_id),
                            ("EnqueuedURI", uri),
                            ("EnqueuedURIMetaData", meta),
                            ("AddAtIndex", 4294967295),
                        ]
                    )["NewUpdateID"]
                    added += 1
                    break
                except SoCoException:
                    refused += 1
                    time.sleep(AGAIN_AFTER)
                except (requests.RequestException, OSError):
                    time.sleep(SETTLE)
                if resume():
                    added += 1
                    break
                if refused == TRIES:
                    missed.append(track["title"] or "Unknown track")
                    break
            report(n)
        if not added:
            raise ValueError(NOTHING)
    except Exception:
        for speaker in speakers:
            try:
                speaker.remove_sonos_playlist(made)
                break
            except Exception:  # noqa: BLE001 - another one may still answer
                continue
        raise
    return {"copy": made.title, "missed": missed}


def adopt(ip: str, name: str) -> dict:
    """Save a queue that we didn't start, before it is changed. Returns the copy and its tracks."""
    c = _coordinator(ip)
    with _locks[c.uid]:
        title = _new_title(c, name)
        c.create_sonos_playlist_from_queue(title)
        return {"copy": title, "last": _listed(_queue(c))}


def _select(c) -> None:
    """Select the queue, in its own order. The play mode can only be set after that."""
    c.play_from_queue(0, start=False)
    c.play_mode = "NORMAL"


def new_memo() -> dict:
    """What is known about a playlist.

    live: follow the original, otherwise play the copy. copy: a Sonos playlist of our own. last: its
    tracks when it was read, without our changes.
    """
    return {**lists.empty(), "live": True, "copy": None, "last": []}


def play(ip: str, kind: str, ref: str, meta: str, shuffle: bool, repeat: bool, memo: dict | None = None) -> dict:
    """Play a preset.

    Kinds: playlist (saved Sonos playlist, ref is its title), container (album or playlist of
    a music service), link (Spotify link), track, and radio/input (played without a queue).

    Memo: see new_memo(), with order from up to v0.47. Returns it as it is now, with the hidden
    tracks ("ghosts"). Live becomes false when the original is gone. Played is false when there is
    no copy either: then nothing was changed, and rebuild() can make one from memo["last"].

    Shuffle is Sonos' own, which starts with the track that is selected. So that is any of them.
    """
    c = _coordinator(ip)
    memo = {"order": None, **new_memo(), **(memo or {}), "played": True, "ghosts": []}
    if kind in ("radio", "input"):
        with _locks[c.uid]:
            c.play_uri(ref, meta)
        return memo

    def source():
        """What puts it in the queue."""
        if kind == "playlist":
            return partial(c.add_to_queue, _saved_playlist(c, ref))
        if kind == "track" and (m := re.search(r"spotify:track:(\w+)", unquote(ref))):
            # The metadata of a playing track has no account either; a link does.
            return partial(_add_uri, c, *_link_source(f"https://open.spotify.com/track/{m[1]}"))
        return partial(_add_uri, c, *_origin(c, kind, ref, meta))

    with _locks[c.uid]:
        if (tracks := _fill(c, source, memo)) is None:
            return memo | {"played": False}
        memo["last"] = tracks
        if memo["order"]:
            memo |= lists.from_order([track_key(t["uri"]) for t in memo["last"]], memo["order"])
        target, memo["ghosts"] = _plan(memo["last"], memo)
        _arrange(c, len(tracks), target)
        if shuffle:
            c.play_from_queue(random.randrange(c.queue_size), start=False)
            c.play_mode = "SHUFFLE" if repeat else "SHUFFLE_NOREPEAT"
        else:
            c.play_from_queue(0, start=False)
            c.play_mode = "REPEAT_ALL" if repeat else "NORMAL"
        c.play()
    return memo


def queue(ip: str, ghosts: dict[str, list[dict]] | None = None) -> list[dict]:
    """The tracks in the queue. Ghosts: the hidden tracks to show in it, by fingerprint."""
    hidden = ghosts.get(fingerprint(ip), []) if ghosts else []
    c = _coordinator(ip)
    with _locks[c.uid]:  # not while tracks are being moved
        tracks = _listed(_queue(c))
        return [_row(tracks, hidden, x) for x in _shown(tracks, hidden, bool(hidden) and _is_shuffled(c))]


def _is_shuffled(c) -> bool:
    return c.play_mode.startswith("SHUFFLE")


def _shown(tracks: list[dict], ghosts: list[dict], shuffled: bool) -> list[tuple[bool, int]]:
    return lists.show([track_key(t["uri"]) for t in tracks], ghosts, shuffled)


def _row(tracks: list[dict], ghosts: list[dict], where: tuple[bool, int]) -> dict:
    real, i = where
    return tracks[i] if real else {**{k: ghosts[i][k] for k in ("title", "artist", "uri")}, "hidden": True}


def _listed(tracks: list) -> list[dict]:
    return [{"title": t.title or "", "artist": getattr(t, "creator", "") or "", "uri": _uri(t)} for t in tracks]


def edit(
    ip: str, action: str, index: int, uri: str, to: int = 0, ghosts: list[dict] = (), order: list[str] = ()
) -> dict:
    """Change the queue. Index and to are places in the list as shown, with the hidden tracks.

    move: to this place. next: right after the track that plays. skip: just before it, so it is
    passed over (up to v0.47). delete and hide: out of the queue. unhide: back in it. The music
    goes on in all cases.

    Order: the keys of the playlist unshuffled. Returns the list, the hidden tracks, and what
    lists.record() needs.
    """
    c = _coordinator(ip)
    problem = None
    with _locks[c.uid]:
        tracks = _listed(_queue(c))
        selected = _media_uri(c).startswith("x-rincon-queue:")
        shuffled = _is_shuffled(c)
        ghosts = [dict(g) for g in ghosts]
        shown = _shown(tracks, ghosts, shuffled)
        rows = [{**_row(tracks, ghosts, x), "ghost": None if x[0] else ghosts[x[1]]} for x in shown]
        at = lists.nearest([(r["uri"], r["ghost"] is not None) for r in rows], (uri, action == "unhide"), index)
        if at is None:
            at = lists.nearest([r["uri"] for r in rows], uri, index)
        if at is None:
            raise ValueError("That track is no longer in the queue.")
        row = rows.pop(at)
        ghost, i = row["ghost"], shown[at][1]
        was = ghost is not None
        now = -1
        if selected:
            now = int(c.avTransport.GetPositionInfo([("InstanceID", 0), ("Channel", "Master")])["Track"]) - 1
        if action == "move":
            to = max(0, min(to, len(rows)))
        elif action in ("next", "skip"):
            if now < 0:
                raise ValueError("The queue isn't playing.")
            if ghost:
                raise ValueError("That track is hidden.")
            to = at
            if i != now:
                to = next(k for k, x in enumerate(x for x in shown if x != (True, i)) if x == (True, now)) + (action == "next")
        else:
            to = at
        real = sum(r["ghost"] is None for r in rows[:to])  # its place in the queue
        if action in ("delete", "hide") and not ghost:
            if action == "hide" and len(tracks) < 2:
                raise ValueError("This is the only track left, so it can't be hidden.")
            if i == now and len(tracks) > 1 and _is_playing(c):
                try:
                    c.next()
                except Exception:  # noqa: BLE001 - it is the last one
                    pass
            c.remove_from_queue(i)
            if action == "hide":
                ghost = row["ghost"] = {"title": row["title"], "artist": row["artist"], "uri": row["uri"], "now": None, "home": None}
        elif action == "unhide":
            if ghost:
                try:
                    _add_uri(c, *_again(ghost), real + 1)
                    page = _listed(c.get_queue(start=real, max_items=1))
                    if not page or track_key(page[0]["uri"]) != track_key(uri) or c.queue_size != len(tracks) + 1:
                        raise ValueError(NOTHING)
                except Exception:  # noqa: BLE001 - no reason to keep it hidden
                    problem = "Sonos can't put that track back right now. It is there again the next time the playlist is started."
                row["ghost"] = None
        elif action != "delete" and not ghost:
            _move(c, i, real)
        shown_keys = [track_key(r["uri"]) for r in rows]
        if action != "delete" and not problem:
            rows.insert(to, row)
        keys, is_real = [track_key(r["uri"]) for r in rows], [r["ghost"] is None for r in rows]
        left = []
        for k, r in enumerate(rows):
            if g := r["ghost"]:
                g["now"] = lists.around_ghost(keys, is_real, k)
                if not shuffled:
                    g["home"] = g["now"]
                elif (home := lists.nearest(list(order), keys[k], k)) is not None:
                    g["home"] = lists.around_ghost(order, [True] * len(order), home)
                elif not g["home"]:
                    g["home"] = g["now"]
                left.append(g)
        tracks = _listed(_queue(c))
        result = [_row(tracks, left, x) for x in _shown(tracks, left, shuffled)]
    return {
        "tracks": result,
        "at": to,
        "ghosts": left,
        "shuffled": shuffled,
        "problem": problem,
        "record": (track_key(uri), at, shown_keys, to, was),
    }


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
