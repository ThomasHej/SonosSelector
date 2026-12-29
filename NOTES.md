# Notes: design decisions and findings

Background for anyone (including future you) picking up this project.

## Architecture

One repo, installed in Home Assistant's Marketplace (the former HACS, built into HA from 2026.11) as an **Integration**:

- `custom_components/sonos_selector/` - Python integration. It serves the card JS itself (static path + `add_extra_js_url`), so no Lovelace resource is needed. It exposes two websocket commands, `sonos_selector/capture` and `sonos_selector/remove`.
- `custom_components/sonos_selector/www/sonos-selector-card.js` - the dashboard card (4 presets, play/pause, volume).
- `capture.py` - blocking SoCo + Pillow code, run in an executor. Deliberately free of HA imports so it can be tested standalone against a speaker.

History: the first version was an integration (speaker grouping card), then a pure frontend plugin (v0.1-v0.4), then an integration again (v0.5) because capturing a playlist needs server-side access to the speakers. A frontend-only card cannot create Sonos playlists or reliably fetch artwork (the phone may not reach the speakers; HA always can).

## Findings about Sonos / HA

- `media_content_id` on the player is only the **current track** (`x-sonos-spotify:spotify:track:...`), never the playlist. `media_playlist` holds only the playlist *name*. Sonos does not expose the Spotify playlist identity, and HA has no Spotify integration here.
- HA's Sonos integration has no action to save a queue as a playlist (only `get_queue`, `play_queue`, `snapshot`, `restore`, ...). SoCo's `create_sonos_playlist_from_queue` does it instantly, so **capture = save the queue as a Sonos playlist**, **activate = `media_player.play_media` with `media_content_type: playlist` and the playlist title as id**.
- Our playlists are named `HA: <name>`, numbered (`HA: <name> (2)`) if taken. Capture never overwrites. Captured presets are marked `own: true`; when one is replaced or cleared, the card first stores the presets and then removes the old playlist, unless another button on the card uses it. Only playlists with the `HA: ` prefix can be removed, so the user's own Sonos playlists are safe.
- Up to v0.5 the prefix was `SS: `. Those presets still play, but their playlists are never deleted automatically.
- Radio/line-in has no queue (`CurrentURI` is not `x-rincon-queue:...`). The card then matches a Sonos favorite by name or falls back to the stream/track itself.
- Browsing: the *Favorites* folder has an **empty** `media_content_id`. Code must test for the type, not for a truthy id, or it re-browses the root.
- Artwork: every queue item has its own cover at `http://<speaker>:1400/getaa?...`. Sonos playlists have **no** cover and Spotify's playlist cover is not available. So the picture is a 2x2 collage of the first 4 covers (single cover for non-queue), built server-side, stored on the button as a ~30 kB base64 JPEG. Signed/proxy URLs expire, so the card never stores URLs, only data URLs.
- The speaker IP is read from the Sonos device's `configuration_url` in the device registry.

## Conventions

- After each push, cut a GitHub release and bump the **minor** version (v0.5 -> v0.6). Bump major only when the owner says so. Keep `manifest.json` `version` and `const.py` `VERSION` in sync with the tag.
- Presets are stored per HA user via `frontend/set_user_data` (key `sonos_selector_<entity>`) with a localStorage fallback.

## Testing without HA

SoCo can be driven straight against a speaker (`pip install soco pillow requests`, then import `capture.py` as a flat module from its folder). Test playlists should be named so they are clearly temporary and deleted afterwards.

## Ideas not done

- Per-button volume or target-group preset.
- Spotify share-link input (`play_media` with an `open.spotify.com` link) as an alternative to capturing a queue.
