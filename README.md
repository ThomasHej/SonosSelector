# Sonos Selector

Home Assistant custom integration with a dashboard card that makes the core **Sonos** integration easy to
control: tick the speakers you want, then group, ungroup, play/pause, set volume and pick a favorite.

## Install

- **Manual:** copy `custom_components/sonos_selector` into `config/custom_components/`, restart HA.
- **HACS:** add this repo as a custom repository (type *Integration*), install, restart.

Then *Settings → Devices & services → Add integration → Sonos Selector* and choose the speakers the card may
control (change later via **Configure**). The Sonos integration must already be set up.

## Card

```yaml
type: custom:sonos-selector-card
title: Sonos        # optional
columns: 2          # tiles per row
```

- **Tap a tile** to select/deselect a speaker. Tiles show state, now-playing and which group the speaker is in.
- **Group** - joins the selected speakers (the first selected becomes the leader).
- **Ungroup** - removes the selected speakers from their groups.
- **Party** - groups every speaker.
- **Play/Pause, Prev, Next** - act on the selected speakers (grouped speakers only once per group).
- **Volume** - slider sets the volume on all selected speakers; each tile also has its own slider.
- **Favorite** - picks a Sonos favorite/source on the leader of each selected group.

Only standard `media_player` services are used (`join`, `unjoin`, `volume_set`, `select_source`, ...), so it
works with anything the Sonos integration exposes.
