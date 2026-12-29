# Notes: design decisions and findings

Background for anyone (including future you) picking up this project.

## Architecture

One repo, installed in Home Assistant's Marketplace (the former HACS, built into HA from 2026.11) as an **Integration**:

- `custom_components/sonos_selector/` - Python integration. It serves the card JS itself (static path + `add_extra_js_url`), so no Lovelace resource is needed. It exposes websocket commands `sonos_selector/` `now`, `library`, `preview`, `picture`, `capture`, `remove`, `play` and `active`. Never name a field `id`: HA uses it for the message number.
- `custom_components/sonos_selector/www/sonos-selector-card.js` - the dashboard card (presets, now playing, play/pause, volume).
- `capture.py` - blocking SoCo + Pillow code, run in an executor. Deliberately free of HA imports so it can be tested standalone against a speaker.

History: the first version was an integration (speaker grouping card), then a pure frontend plugin (v0.1-v0.4), then an integration again (v0.5) because capturing a playlist needs server-side access to the speakers. A frontend-only card cannot create Sonos playlists or reliably fetch artwork (the phone may not reach the speakers; HA always can).

## Findings about Sonos / HA

- `media_content_id` on the player is only the **current track** (`x-sonos-spotify:spotify:track:...`), never the playlist. `media_playlist` holds only the playlist *name*. Sonos does not expose the Spotify playlist identity, and HA has no Spotify integration here.
- HA's Sonos integration has no action to save a queue as a playlist (only `get_queue`, `play_queue`, `snapshot`, `restore`, ...). SoCo's `create_sonos_playlist_from_queue` does it instantly, so **capture = save the queue as a Sonos playlist**, **activate = our own `play` command** (see the shuffle finding below). Presets picked from the library still use `media_player.play_media`.
- Our playlists are named `HA: <name>`, numbered (`HA: <name> (2)`) if taken. Capture never overwrites. Captured presets are marked `own: true`; when one is replaced or cleared, the card first stores the presets and then removes the old playlist, unless another button on the card uses it. Only playlists with the `HA: ` prefix can be removed, so the user's own Sonos playlists are safe.
- Up to v0.5 the prefix was `SS: `. Those presets still play, but their playlists are never deleted automatically.
- Radio/line-in has no queue (`CurrentURI` is not `x-rincon-queue:...`). We store `CurrentURI` and `CurrentURIMetaData` from `GetMediaInfo` and replay them with `SetAVTransportURI`. A track stores its uri and metadata the same way.
- With Sonos' own shuffle the queue position is the track's place in the *original* order. To count 1, 2, 3... `play` queues the playlist normally and then moves tracks around with `ReorderTracksInQueue` (about 30 ms per move): 10 moves, start playing, then the rest in the background. Sonos shuffle stays off. The integration remembers which preset it started (`active`, in memory only).
- **Never re-queue tracks one by one from their DIDL** (v0.7-v0.9 did): SoCo's items have an empty `desc`, so the music service account (`SA_RINCON2311_X_#Svc2311-0-Token` for Spotify) is lost and Sonos shows blank titles and stops. `TrackMetaData` lacks it as well, so a Spotify track is replayed as a share link.
- Preset kinds: `playlist` (saved Sonos playlist), `container` (favorite playlist/album: uri + `resource_meta_data`), `link` (Spotify, via SoCo's `ShareLinkPlugin`), `track`, `radio`, `input`. Without a kind it is a plain `play_media` pick from HA's media browser.
- To read the tracks of a container or link without touching the queue, load it into a temporary Sonos playlist (`AddURIToSavedQueue`) and delete that again (measured 81 tracks in 1.3 s, 223 in 2.3 s).
- A preset keeps its first picture in `orig` once `img` is something else, for *Restore original*.
- Spotify names and covers come from `open.spotify.com/oembed`, which needs no login but doesn't know private playlists.
- Copying a cross-origin picture through a canvas needs `crossOrigin = "anonymous"` on the image; without it the canvas is tainted and the picture is lost.
- Long press: Android fires `contextmenu` (with a vibration) after about 500 ms and then `pointercancel`; iOS has no `contextmenu`. The card handles both: that event, or its own 600 ms timer.
- Speakers are slow at serving covers (measured about 2 s each), hence the progress bar. With `progress: true`, `preview` and `picture` are subscriptions: `{progress}` events, then `{result}` or `{error}`.
- DR radio: the speaker gets `/ Artist - Title` during songs and `description - program` otherwise. HA splits it into `media_artist` (with the slash) and `media_title`. HA reports queue 1/1 for radio, so the card hides the counter.
- In dashboard edit mode HA puts an overlay on the cards, so the layout is edited in the card editor (which embeds the card in arrange mode) or from the long-press menu.
- Browsing: the *Favorites* folder has an **empty** `media_content_id`. Code must test for the type, not for a truthy id, or it re-browses the root.
- Artwork: every queue item has its own cover at `http://<speaker>:1400/getaa?...`. Sonos playlists have **no** cover and Spotify's playlist cover is not available. So the picture is a 2x2 collage of the first 4 covers (single cover for non-queue), built server-side, stored on the button as a ~30 kB base64 JPEG. Signed/proxy URLs expire, so the card never stores URLs, only data URLs.
- The speaker IP is read from the Sonos device's `configuration_url` in the device registry.

## Conventions

- After each push, cut a GitHub release and bump the **minor** version (v0.5 -> v0.6). Bump major only when the owner says so. Keep `manifest.json` `version` and `const.py` `VERSION` in sync with the tag.
- Presets are stored per HA user via `frontend/set_user_data` (key `sonos_selector2_<entity>`) with a localStorage fallback: `{rev, buttons: [{id, x, y, w, h, p}]}`, where `p` is the preset or null.
- Up to v0.10 it was a plain list of 4 under `sonos_selector_<entity>`. That is read when the new key is empty, and never written, so an old cached card can't destroy the new layout.
- Layout: the buttons always fill a 4x4 grid; holes become small empty buttons. `arrange()` first moves only what is in the way, then repacks everything, then (only when a button grows) shrinks others, and gives up (null) rather than dropping a button with something on it.
- Moving buttons edits a draft. The menu saves it with the presets. The dashboard editor puts it in the card configuration as `layout: {rev, buttons, removed}`, so HA's own Save and Cancel work. The newest `rev` of the two counts (`_resolve`). A layout holds positions only; contents are matched by id and deletions by id + `mark`, so a layout never deletes something newer or another user's buttons.
- A layout from the configuration is only shown, not written, until the next change to a button; a card can't reliably tell whether it is the preview in the editor. So the captured Sonos playlist of a button deleted there is also removed at that next change.

## Testing without HA

SoCo can be driven straight against a speaker (`pip install soco pillow requests`, then import `capture.py` as a flat module from its folder). Test playlists should be named so they are clearly temporary and deleted afterwards.

## Ideas not done

- Per-button volume or target-group preset.
- Browsing the user's own Spotify playlists. Needs a login: either HA's Spotify integration (its folder then appears under *More sources*, and picks are converted to share links) or linking Sonos' Spotify service through SoCo (`MusicService`, AppLink).
