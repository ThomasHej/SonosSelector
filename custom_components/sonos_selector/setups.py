"""Who has which buttons: one shared setup for everyone, or one per user."""

from __future__ import annotations

import logging
import re
import time

from homeassistant.components.frontend.storage import async_user_store
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.storage import Store

from .const import DOMAIN, SIGNAL_CHANGED

_LOGGER = logging.getLogger(__name__)

BIG = ((0, 0), (2, 0), (0, 2), (2, 2))


class Conflict(Exception):
    """The setup was changed since the card read it."""


class NotAllowed(Exception):
    """Only administrators may change the buttons."""


def _old_setup(user_data: dict, entity_id: str) -> dict | None:
    """The setup that cards up to v0.12 kept in the user's frontend data."""
    slug = re.sub(r"[^A-Za-z0-9_]", "_", entity_id)
    new = user_data.get(f"sonos_selector2_{slug}")
    if isinstance(new, dict) and isinstance(new.get("buttons"), list):
        return {"rev": new.get("rev") or 0, "buttons": new["buttons"]}
    old = user_data.get(f"sonos_selector_{slug}")
    if isinstance(old, list):  # up to v0.10: four presets
        old = [*old, None, None, None, None]
        return {
            "rev": 0,
            "buttons": [
                {"id": f"b{i + 1}", "x": x, "y": y, "w": 2, "h": 2, "p": old[i]}
                for i, (x, y) in enumerate(BIG)
            ],
        }
    return None


def _own_playlists(setup: dict | None) -> set[str]:
    """Sonos playlists captured for the buttons of a setup."""
    return {
        p["id"]
        for b in (setup or {}).get("buttons", [])
        if (p := b.get("p")) and p.get("own") and p.get("id")
    }


class Setups:
    """The stored buttons of all speakers.

    speakers: {entity_id: {"shared": setup or None, "users": {user_id: setup}}}, where a setup
    is {"v", "rev", "buttons"}. v changes with every save, rev only with the layout.

    When everyone has their own, a user without a setup sees the shared one. So switching from
    shared to per user gives everybody a copy, also users who are created later.
    """

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass
        self._store: Store[dict] = Store(hass, 1, DOMAIN)
        self._data: dict = {}
        self.tokens = None  # the logins for searching, see search.py
        self.played = 0  # how many times a button was tapped
        self.started: dict[str, list[str]] = {}  # playlists as they were when played unshuffled
        self.pending: dict[str, tuple] = {}  # logins begun in the card: speaker and two codes

    async def async_load(self, shared: bool) -> None:
        """Load; shared is the default when nothing was stored yet."""
        self._data = await self._store.async_load() or {
            "shared": shared,
            "admin_only": False,
            "v": 0,
            "old_read": shared,  # buttons from before v0.13 were per user
            "speakers": {},
            "playing": {},
        }
        # Up to v0.35 a group was only the list of its speakers.
        self._data["groups"] = [
            g if isinstance(g, dict) else {"members": g, "name": ""} for g in self._data.get("groups", [])
        ]

    @property
    def shared(self) -> bool:
        return self._data["shared"]

    @property
    def admin_only(self) -> bool:
        return self._data["admin_only"]

    def can_edit(self, user) -> bool:
        return user.is_admin or not self.admin_only

    def _speaker(self, entity_id: str) -> dict:
        return self._data["speakers"].setdefault(entity_id, {"shared": None, "users": {}})

    def _next(self) -> int:
        self._data["v"] += 1
        return self._data["v"]

    @callback
    def _changed(self) -> None:
        """Tell the cards on all devices."""
        async_dispatcher_send(self._hass, SIGNAL_CHANGED)

    async def _save(self) -> None:
        self._changed()
        await self._store.async_save(self._data)

    async def _import_old(self, entity_id: str, user_id: str) -> None:
        """Take over what the user had before v0.13."""
        speaker = self._speaker(entity_id)
        if self._data["old_read"] or speaker["shared"] or user_id in speaker["users"]:
            return
        user_data = (await async_user_store(self._hass, user_id)).data
        if (old := _old_setup(user_data, entity_id)) and user_id not in speaker["users"]:
            speaker["users"][user_id] = {"v": self._next(), **old}
            await self._save()

    @callback
    def current(self, entity_id: str, user_id: str) -> dict | None:
        """The setup this user sees."""
        speaker = self._data["speakers"].get(entity_id) or {"shared": None, "users": {}}
        if self.shared:
            return speaker["shared"]
        return speaker["users"].get(user_id) or speaker["shared"]

    async def async_get(self, entity_id: str, user) -> dict:
        """What the card needs to know."""
        await self._import_old(entity_id, user.id)
        return {
            "shared": self.shared,
            "can_edit": self.can_edit(user),
            "setup": self.current(entity_id, user.id),
        }

    def _all_playlists(self) -> set[str]:
        return {
            name
            for speaker in self._data["speakers"].values()
            for setup in (speaker["shared"], *speaker["users"].values())
            for name in _own_playlists(setup)
        }

    async def async_save(
        self, entity_id: str, user, base: int | None, rev: int, buttons: list[dict]
    ) -> tuple[dict, set[str]]:
        """Store the user's buttons. Returns the setup and the captured playlists no button uses now."""
        if not self.can_edit(user):
            raise NotAllowed("Only administrators can change the buttons.")
        now = self.current(entity_id, user.id)
        if (now["v"] if now else None) != base:
            raise Conflict("The buttons were changed on another device.")
        before = self._all_playlists()
        setup = {"v": self._next(), "rev": rev, "buttons": buttons}
        speaker = self._speaker(entity_id)
        if self.shared:
            speaker["shared"] = setup
        else:
            speaker["users"][user.id] = setup
        await self._save()
        return setup, before - self._all_playlists()

    async def async_set_admin_only(self, admin_only: bool) -> None:
        self._data["admin_only"] = admin_only
        await self._save()

    async def async_set_shared(self, shared: bool, user_id: str) -> dict[str, set[str]]:
        """Switch between shared and per user.

        To per user: everybody starts with a copy of the shared setup.
        To shared: this user's setup becomes the shared one and all others are deleted.
        Returns the captured playlists that no button uses any more, per speaker.
        """
        if shared == self.shared:
            return {}
        gone: dict[str, set[str]] = {}
        if shared:
            for entry in er.async_get(self._hass).entities.values():
                if entry.platform == "sonos" and entry.domain == "media_player":
                    await self._import_old(entry.entity_id, user_id)
            before = {
                entity_id: set().union(*(_own_playlists(s) for s in (sp["shared"], *sp["users"].values())))
                for entity_id, sp in self._data["speakers"].items()
            }
            for entity_id, speaker in self._data["speakers"].items():
                setup = self.current(entity_id, user_id)
                # A layout that someone else saved in a dashboard must not count as newer.
                # rev 0 came from an old version, whose layout may still be waiting in the dashboard.
                if setup:
                    rev = setup["rev"] and max(setup["rev"], int(time.time() * 1000))
                    speaker["shared"] = {**setup, "v": self._next(), "rev": rev}
                speaker["users"] = {}
            self._data["old_read"] = True
        self._data["shared"] = shared
        await self._save()
        if shared:
            used = self._all_playlists()
            gone = {entity_id: left for entity_id, names in before.items() if (left := names - used)}
        return gone

    # ---- groups one can choose as if they were a speaker: {"members": entities, the leading one first, "name"} ----

    @property
    def choices(self) -> list[dict]:
        return self._data["groups"]

    @property
    def groups(self) -> list[list[str]]:
        """As cards up to v0.35 want them. They may still be open on a device."""
        return [g["members"] for g in self.choices]

    async def async_set_group(
        self, user, members: list[str], keep: bool, name: str | None = None, old: list[str] | None = None
    ) -> None:
        """Keep a group or forget it. Old is the group that was edited, if it had other speakers.

        There is only one group of the same speakers, so it also replaces one of those.
        """
        if not self.can_edit(user):
            raise NotAllowed("Only administrators can change the groups.")
        gone = [set(members), set(old or members)]
        before = [g for g in self.choices if set(g["members"]) in gone]
        edited = next((g for g in before if set(g["members"]) == gone[1]), None)
        left = [g for g in self.choices if g not in before]
        if keep:
            if name is None:
                name = before[0]["name"] if before else ""
            at = len(left)
            if edited:  # it stays where it was in the list
                at = sum(g in left for g in self.choices[: self.choices.index(edited)])
            left.insert(at, {"members": members, "name": name.strip()})
        self._data["groups"] = left
        await self._save()

    # ---- playlists somebody put in another order ----

    def order(self, preset: str) -> list[str] | None:
        return self._data.get("orders", {}).get(preset)

    @callback
    def set_order(self, preset: str, order: list[str]) -> None:
        orders = self._data.setdefault("orders", {})
        orders.pop(preset, None)
        orders[preset] = order
        for old in list(orders)[:-50]:  # those changed longest ago
            del orders[old]
        self._store.async_delay_save(lambda: self._data, 5)

    @callback
    def edited(self, before: str, after: str) -> None:
        """The queue was changed here, so it is still the music of the button that started it."""
        for playing in self._data["playing"].values():
            if playing and playing["print"] == before:
                playing["print"] = after
        self.played += 1
        self._changed()
        self._store.async_delay_save(lambda: self._data, 5)

    # ---- what the last tapped button started, so every device can mark it ----

    @callback
    def playing(self, entity_id: str) -> dict | None:
        return self._data["playing"].get(entity_id)

    def all_playing(self, first: str) -> list[dict]:
        """What buttons started on all speakers, this one first."""
        everything = self._data["playing"]
        found = [everything.get(first), *(p for e, p in everything.items() if e != first)]
        return [p for p in found if p and p["print"]]

    @callback
    def set_playing(self, entity_id: str, playing: dict | None) -> None:
        self._data["playing"][entity_id] = playing
        self.played += 1
        self._changed()
        self._store.async_delay_save(lambda: self._data, 5)
