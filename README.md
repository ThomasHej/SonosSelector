# Sonos Selector

A Home Assistant integration with a dashboard card for everyday Sonos use: **4 preset buttons**, play/pause and a
volume slider. Play something in the Sonos app, long-press a button, and it is saved there.

## Install

1. Marketplace (HACS) → ⋮ → *Custom repositories* → add `ThomasHej/SonosSelector` as type **Integration** → download → restart HA.
2. *Settings → Devices & services → Add integration → Sonos Selector* (the Sonos integration must already be set up).
3. Hard-refresh the browser, then add the **Sonos Selector** card to a dashboard (the card is loaded by the integration, no resource needed).

```yaml
type: custom:sonos-selector-card
entity: media_player.living_room
title: Living room   # optional
```

## Use

- **Tap** a button to play it. An empty button opens the picker.
- **Long press** to configure:
  - **Use what's playing now** - captures the whole playlist/album queue as a Sonos playlist named `HA: <name>`
    (numbered if the name is taken), or the station for radio. The picture is a 2×2 collage of the first four covers.
  - Or browse your Sonos favorites and library and press **Select**.
  - Edit the button text, choose picture/icon or text only, upload your own picture, or clear the slot.

Presets are stored per HA user. Pictures are stored as small copies, so they keep working when Sonos is off.
The integration (not your phone) talks to the speakers, so only Home Assistant needs to reach them.
Playlists created by this integration are always prefixed `HA: `; your own Sonos playlists are never touched.
When you clear a button or save something else on it, the playlist captured for it is deleted.

Capturing needs the music to be in the Sonos queue. Music started from another app (e.g. Spotify Connect) may not be;
the card then offers a matching favorite or just the current track.

Keyboard: Enter/Space plays a button, Shift+Enter configures it.
