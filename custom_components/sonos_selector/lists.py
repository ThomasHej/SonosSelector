"""What somebody changed in a playlist, and how that fits the playlist as it is now.

A live playlist is read again every time, so a change can't be a place in it. It is kept by the
tracks around it. Tracks are known by key (see capture.track_key). The id of a track is its key,
with a number when the same track is in the list more than once.

changes: {"deleted": ids, "hidden": ids, "moved": [{"id", "after", "before"}]}. After and before
are the ids next to it, nearest first.

A ghost is a hidden track of the queue that plays. Sonos can't skip a track, so it isn't in the
queue, only shown in the list: {"uri", "title", "artist", "now", "home"}. Now and home are its
places while shuffled and not, as {"at", "after", "before"}: keys of the tracks around it.
"""

from __future__ import annotations

from collections import Counter, defaultdict
from itertools import zip_longest

NEAR = 10  # how many neighbours to remember


def empty() -> dict:
    return {"deleted": [], "hidden": [], "moved": []}


def ids(keys: list[str]) -> list[str]:
    seen: Counter = Counter()
    out = []
    for key in keys:
        seen[key] += 1
        out.append(key if seen[key] == 1 else f"{key}\n{seen[key]}")
    return out


def _key(track_id: str) -> str:
    return track_id.split("\n")[0]


def nearest(items: list, item, index: int) -> int | None:
    """Where this is in the list, closest to the index."""
    return min((i for i, x in enumerate(items) if x == item), key=lambda i: abs(i - index), default=None)


def near(items: list, at: int) -> dict:
    return {"after": items[max(0, at - NEAR) : at][::-1], "before": items[at + 1 : at + 1 + NEAR]}


def _place(items: list, neighbours: dict) -> int:
    """Behind the one it followed, else before the one it preceded, else further out, else last."""
    for after, before in zip_longest(neighbours["after"], neighbours["before"]):
        if after is not None and after in items:
            return items.index(after) + 1
        if before is not None and before in items:
            return items.index(before)
    return len(items)


def arrange(keys: list[str], changes: dict) -> list[str]:
    """The ids in the order to show them, without the deleted ones."""
    known = [i for i in ids(keys) if i not in set(changes["deleted"])]
    there = set(known)
    moved = [m for m in changes["moved"] if m["id"] in there]
    out = [i for i in known if i not in {m["id"] for m in moved}]
    for m in moved:  # kept from the top down, so what one follows is already in its place
        out.insert(_place(out, m), m["id"])
    return out


def _moved(order: list[str], which: set[str], changes: dict) -> None:
    """Remember where these are in the order. Those not in the playlist now may come back."""
    gone = [m for m in changes["moved"] if m["id"] not in order and m["id"] in which]
    changes["moved"] = [{"id": x, **near(order, i)} for i, x in enumerate(order) if x in which] + gone


def record(keys: list[str], changes: dict, action: str, key: str, at: int, shown: list[str], to: int, ghost: bool = False) -> str | None:
    """Add a change. At is where the track was in the list, shown the keys after it, to where it is then.

    Ghost: it was hidden, which tells two equal tracks apart.
    The list may have been changed for now only (play next), so a moved track is put behind the
    one it follows now. Returns the id of the track, None if it isn't from this playlist.
    """
    order = arrange(keys, changes)
    names = [_key(i) for i in order]
    place = nearest([(k, i in changes["hidden"]) for k, i in zip(names, order)], (key, ghost), at)
    if place is None:
        place = nearest(names, key, at)
    if place is None:
        return None
    track = order.pop(place)
    which = {m["id"] for m in changes["moved"]}
    if action in ("delete", "unhide"):
        changes["hidden"] = [i for i in changes["hidden"] if i != track]
    if action == "delete":
        changes["deleted"].append(track)
        which.discard(track)
    elif action == "move":
        plain = [_key(i) for i in order]
        behind = next((p for k in reversed(range(to)) if (p := nearest(plain, shown[k], k)) is not None), -1)
        order.insert(behind + 1, track)
        which.add(track)
    else:
        order.insert(place, track)
        if action == "hide" and track not in changes["hidden"]:
            changes["hidden"].append(track)
    _moved(order, which, changes)
    return track


def steady(target: list[int]) -> set[int]:
    """The longest row of tracks that already follow each other, so only the others must move."""
    best: list[tuple[int, int]] = []  # length and previous place, for each place
    for p, i in enumerate(target):
        length, prev = max(((best[q][0], q) for q in range(p) if target[q] < i), default=(0, -1))
        best.append((length + 1, prev))
    stay, p = set(), max(range(len(best)), key=lambda q: best[q][0], default=-1)
    while p >= 0:
        stay.add(target[p])
        p = best[p][1]
    return stay


def from_order(keys: list[str], order: list[str]) -> dict:
    """The changes that give this order. Up to v0.47 the whole order was kept."""
    places = defaultdict(list)
    for i, key in enumerate(keys):
        places[key].append(i)
    target = [places[key].pop(0) for key in order if places.get(key)]
    for i in sorted(i for rest in places.values() for i in rest):
        target.insert(target.index(i - 1) + 1 if i else 0, i)
    stay, names, changes = steady(target), ids(keys), empty()
    _moved([names[i] for i in target], {names[i] for i in target if i not in stay}, changes)
    return changes


def ghosts(order: list[str], hidden: list[str], tracks: dict[str, dict]) -> list[dict]:
    """The hidden tracks of a list that starts. Tracks: {id: {"uri", "title", "artist"}}."""
    hide, out = set(hidden), []
    for i, x in enumerate(order):
        if x in hide:
            around = around_ghost([_key(y) for y in order], [y not in hide for y in order], i)
            out.append({**tracks[x], "now": around, "home": around})
    return out


def around_ghost(keys: list[str], real: list[bool], at: int) -> dict:
    return {
        "at": at,
        "after": [k for k, r in zip(keys[:at][::-1], real[:at][::-1]) if r][:NEAR],
        "before": [k for k, r in zip(keys[at + 1 :], real[at + 1 :]) if r][:NEAR],
    }


def show(keys: list[str], ghost: list[dict], shuffled: bool) -> list[tuple[bool, int]]:
    """The queue with the ghosts in between: (True, place in the queue) or (False, which ghost)."""
    out = [(True, i) for i in range(len(keys))]
    for g, around in sorted(((g, x["now" if shuffled else "home"]) for g, x in enumerate(ghost)), key=lambda x: x[1]["at"]):
        names = [keys[i] if real else None for real, i in out]
        place = _place(names, around)
        if not around["after"]:  # it was the first
            place = 0
        while place < len(out) and not out[place][0]:  # behind the ghosts that are there already
            place += 1
        out.insert(place, (False, g))
    return out
