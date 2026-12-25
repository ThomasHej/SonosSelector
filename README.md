# Sonos Selector

A Home Assistant dashboard card for everyday Sonos use: **4 preset buttons**, play/pause and a volume slider.

## Install (HACS)

HACS → ⋮ → *Custom repositories* → add this repo as type **Dashboard** → install → reload the browser.

## Use

Add the card via the dashboard editor (*Sonos Selector*) or YAML:

```yaml
type: custom:sonos-selector-card
entity: media_player.living_room
title: Living room   # optional
```

- **Tap** a button to play its source. An empty button opens the picker.
- **Long press** a button to configure it:
  - *Use what's playing now* captures the current source, or
  - browse your Sonos library (favorites, playlists, radio, ...) and press **Select**.
  - Change the button text and choose *picture/icon* or *text only*.
  - *Clear slot* empties it.
- Play/pause and the volume slider control the chosen player.

Presets are saved per HA user (via HA's frontend storage, with a browser fallback), so they follow you across devices.
Sources are started with `media_player.play_media`, so what you pick must be playable by your Sonos integration.
