# Notes: design decisions and findings

Background for anyone (including future you) picking up this project.

## Architecture

One repo, installed in Home Assistant's Marketplace (the former HACS, built into HA from 2026.11) as an **Integration**:

- `custom_components/sonos_selector/` - Python integration. It serves the card JS itself (static path + `add_extra_js_url`), so no Lovelace resource is needed. It exposes websocket commands `sonos_selector/` `now`, `library`, `preview`, `picture`, `capture`, `remove`, `play`, `active`, `search`, `get` and `save` (and a few for the track list and covers). Never name a field `id`: HA uses it for the message number.
- `custom_components/sonos_selector/www/sonos-selector-card.js` - the dashboard card (presets, now playing, play/pause, volume).
- `capture.py` - blocking SoCo + Pillow code, run in an executor. Deliberately free of HA imports so it can be tested standalone against a speaker.

History: the first version was an integration (speaker grouping card), then a pure frontend plugin (v0.1-v0.4), then an integration again (v0.5) because capturing a playlist needs server-side access to the speakers. A frontend-only card cannot create Sonos playlists or reliably fetch artwork (the phone may not reach the speakers; HA always can).

## Findings about Sonos / HA

- `media_content_id` on the player is only the **current track** (`x-sonos-spotify:spotify:track:...`), never the playlist. `media_playlist` holds only the playlist *name*. Sonos does not expose the Spotify playlist identity, and HA has no Spotify integration here.
- HA's Sonos integration has no action to save a queue as a playlist (only `get_queue`, `play_queue`, `snapshot`, `restore`, ...). SoCo's `create_sonos_playlist_from_queue` does it instantly, so **capture = save the queue as a Sonos playlist**, **activate = our own `play` command** (see the shuffle finding below). Presets picked from the library still use `media_player.play_media`.
- Our playlists are named `HA: <name>`, numbered (`HA: <name> (2)`) if taken. Capture never overwrites. Captured presets are marked `own: true`; when one is replaced or cleared, the card first stores the presets and then removes the old playlist, unless another button on the card uses it. Only playlists with the `HA: ` prefix can be removed, so the user's own Sonos playlists are safe.
- Up to v0.5 the prefix was `SS: `. Those presets still play, but their playlists are never deleted automatically.
- Radio/line-in has no queue (`CurrentURI` is not `x-rincon-queue:...`). We store `CurrentURI` and `CurrentURIMetaData` from `GetMediaInfo` and replay them with `SetAVTransportURI`. A track stores its uri and metadata the same way.
- With Sonos' own shuffle the queue position is the track's place in the *original* order. To count 1, 2, 3... `play` queues the playlist normally and then moves tracks around with `ReorderTracksInQueue` (about 30 ms per move): 10 moves, start playing, then the rest in the background. Sonos shuffle stays off. The integration remembers which button it started and a fingerprint of the queue (all track uris, sorted, so shuffling doesn't matter) or station. `active` compares that with what the speaker has now; the queue is only read again when its update id changed.
- `sonos_selector/edit` changes the queue. `InsertBefore` counts before the move, so moving down needs one more (checked on a Play:5). It waits until `_shuffle_rest` is done. Its answer is the new list; the card shows its own guess until then, and `d.at` bridges the moment Home Assistant still reports the old position.
- A dragged order of a playlist that isn't shuffled is kept in `.storage` (`orders`: track keys by preset id, at most 50), not in the playlist: most buttons are a live link to Spotify or YouSee, which we can't change, and new tracks there should still come along (`capture.wanted`). `play` puts the queue in that order with as few moves as possible.
- **Never re-queue tracks one by one from their DIDL** (v0.7-v0.9 did): SoCo's items have an empty `desc`, so the music service account (`SA_RINCON2311_X_#Svc2311-0-Token` for Spotify) is lost and Sonos shows blank titles and stops. `TrackMetaData` lacks it as well, so a Spotify track is replayed as a share link.
- Preset kinds: `playlist` (saved Sonos playlist), `container` (favorite playlist/album: uri + `resource_meta_data`), `link` (Spotify, via SoCo's `ShareLinkPlugin`), `track`, `radio`, `input`. Without a kind it is a plain `play_media` pick from HA's media browser.
- To read the tracks of a container or link without touching the queue, load it into a temporary Sonos playlist (`AddURIToSavedQueue`) and delete that again (measured 81 tracks in 1.3 s, 223 in 2.3 s).
- A preset keeps its first picture in `orig` once `img` is something else, for *Restore original*.
- Spotify names and covers come from `open.spotify.com/oembed`, which needs no login but doesn't know private playlists.
- Copying a cross-origin picture through a canvas needs `crossOrigin = "anonymous"` on the image; without it the canvas is tainted and the picture is lost.
- Long press: Android fires `contextmenu` (with a vibration) after about 500 ms and then `pointercancel`; iOS has no `contextmenu`. The card handles both: that event, or its own 600 ms timer.
- Speakers are slow at serving covers (measured about 2 s each), hence the progress bar. With `progress: true`, `preview` and `picture` are subscriptions: `{progress}` events, then `{result}` or `{error}`.
- DR radio: the speaker gets `/ Artist - Title` during songs and `description - program` otherwise. HA splits it into `media_artist` (with the slash) and `media_title`. HA reports queue 1/1 for radio, so the card hides the counter.
- The program's name in HA comes from the speaker's `radioShowMd`, which HA cuts at the first comma (written `\,`, so a backslash is left). `search.about` asks the service instead (`getMediaMetadata`): DR gives `currentShow`, `description` and `secondsRemaining`, TuneIn sometimes `currentShow`, Sonos Radio nothing.
- In dashboard edit mode HA puts an overlay on the cards, so the layout is edited in the card editor (which embeds the card in arrange mode) or from the long-press menu.
- `button: true` draws a tile instead. It opens a second card element in a fixed layer on `document.body`, because the dashboard may clip a layer inside a card. Opening adds a history step so the back button closes it. HA's grid card stretches its children, so the tile is `height: 100%` with `aspect-ratio: 1` for places without a fixed height. With `preview` true (dashboard being edited) it doesn't react.
- Covers in the track list: a speaker serves about one cover per 1.8 s however many are asked at once (measured 12 in 21 s), Spotify's oembed 8 in 0.9 s. So Spotify tracks use oembed's `thumbnail_url`, which the browser loads itself. Only rows in view are asked for.
- Between tracks `entity_picture` changes or is missing for a moment. `_cover()` keeps the last one until the next is loaded. Usually the next one is there already: `ahead` gives the covers around the current track (640 px straight from Spotify's CDN, about 0.1 s), and `_readAhead()` loads them.
- Browsing: the *Favorites* folder has an **empty** `media_content_id`. Code must test for the type, not for a truthy id, or it re-browses the root.
- Artwork: every queue item has its own cover at `http://<speaker>:1400/getaa?...`. Sonos playlists have **no** cover and Spotify's playlist cover is not available. So the picture is a 2x2 collage of the first 4 covers (single cover for non-queue), built server-side, stored on the button as a ~30 kB base64 JPEG. Signed/proxy URLs expire, so the card never stores URLs, only data URLs.
- Search (`search.py`) uses SoCo's `MusicService`, i.e. the search each service offers to Sonos. DR LYD, Sonos Radio and TuneIn are anonymous. Spotify is "AppLink": Sonos' own login can't be reused, so the options dialog gets one of its own (`begin_authentication`, the user agrees on Spotify's page, `complete_authentication`). It is kept in `.storage/sonos_selector.login`. Services renew it by themselves; SoCo then calls `save_token_pair`.
- SoCo up to at least 0.32.5 (what HA 2026.12 has) isn't thread safe while it loads a service's search categories: parallel searches then say "does not support". So `_service()` loads them first, one at a time.
- A found station is played with `x-sonosapi-stream:<id>?sid=&flags=8224&sn=0`, or `x-sonosapi-radio:` with flags 8296 when its type is `program` (Sonos Radio), plus DIDL with the service's `desc`. `sn=0` works for these services. Spotify results become share links, like everything else from Spotify.
- YouSee Musik (service 50) is AppLink, but its `search` answers without any login, so we use none. `getMediaMetadata` and `getMetadata` do need one. v0.28 to v0.31 had a login of their own; within a day Sonos' login was no longer valid (the Sonos app asked to authorize again) and nothing from YouSee played. Cause not proven, but don't bring it back. Results are queued with `x-sonos-http:<id>.mp4?sid=50&flags=8232&sn=0` (track) or `x-rincon-cpcontainer:<prefix><id>?sid=50&flags=8300&sn=0` (album, playlist) and `SA_RINCON12807_X_#Svc12807-0-Token`; Sonos puts in the real account number itself. The kind `station` in `preview` covers these as well.
- Connecting from the card (`sonos_selector/login`, administrators only): the codes stay in `setups.pending`, only the page's address is sent to the card. The link is a plain `<a target=_blank>`, so apps open it in a browser. When the window gets focus again the card tries to finish by itself.
- Speakers answer 404 to `/getaa` for every YouSee track (and so HA has no picture either). `search.artwork` searches YouSee for title and artist and takes the result with the same track number. Additions such as "- Remastered 2009" must be left out of the text or nothing is found. Otherwise the album's cover, or the same song by the same artist. And the card falls back on the covers from `ahead` (`_rescue`).
- `sonos_selector/watch` tells every open card at once about changed groups, buttons, rights and tapped buttons (dispatcher signal, sent by `Setups`). The card subscribes again itself after a lost connection, since Home Assistant may not have loaded the integration yet; `active` is still polled as a fallback. `groups` in the answers is for cards up to v0.35 still open somewhere; `choices` has the names.
- After `unjoin`, wait until the speakers left behind no longer list the one that left, not only until that one is alone (the leader noticed up to 0.7 s later). HA's `join` starts from the leader's old list, and would wait 30 s for a group that never comes ("Timeout while waiting for Sonos player to join the group").
- `_regroup(list, old)`: `old` is the group whose music goes on, `null` for none. If none of `old` is in the new group, all are joined first and the old ones then leave, so the music never stops. It is a move, not a copy: streaming accounts often allow one stream only, and two copies wouldn't be in sync. The order of the members no longer says who leads (`_music` decides whose music it is).
- `_turn(e)` plays or pauses a speaker that isn't the chosen one; *Pause All* calls it for each leading speaker in the list, never `entity_id: all`.
- Editing a group that plays: those who leave are unjoined first, so the music stays with the rest even when the leader leaves.
- The card finds the speakers itself (`hass.entities`, platform `sonos`; not hidden or only `restored`) after those in `entity` and `others`. `pick: true` limits it to those two.
- Groups are kept in `.storage/sonos_selector` (`groups`: lists of entities, leader first) and come with `active`. The card does the (un)joining itself through HA's services (`_regroup`): first everybody leaves who must, then the rest joins the leader. A speaker in a group is never controlled alone: `_player` is the leader. Only a tap in the list changes groups, never the remembered choice.
- What is played from a search belongs to no button (`button: ""`); its title is kept with it to show above the track, as Sonos doesn't know the name.
- The speaker IP is read from the Sonos device's `configuration_url` in the device registry.

## Conventions

- After each push, cut a GitHub release and bump the **minor** version (v0.5 -> v0.6). Bump major only when the owner says so. Keep `manifest.json` `version` and `const.py` `VERSION` in sync with the tag.
- The buttons are stored by the integration (`setups.py`, HA's `.storage/sonos_selector`): per speaker a shared setup and one per user, each `{v, rev, buttons: [{id, x, y, w, h, p}]}`, where `p` is the preset or null. `v` changes with every save (a save based on an old `v` is refused and the card retries), `rev` only with the layout.
- Shared or per user, and administrators only, are options of the integration, enforced in `save`. When per user, someone without a setup sees the shared one, so nothing needs copying. Entries from before v0.13 start as per user; new ones as shared.
- Captured playlists are deleted by the integration when no button of any user uses them.
- Up to v0.12 the card kept them in the user's frontend data (`sonos_selector2_<entity>`, and up to v0.10 a list of 4 in `sonos_selector_<entity>`). `setups.py` takes that over when a user has nothing stored yet.
- Layout: the buttons always fill a 4x4 grid; holes become small empty buttons. `arrange()` first moves only what is in the way, then repacks everything, then (only when a button grows) shrinks others, and gives up (null) rather than dropping a button with something on it.
- Moving buttons edits a draft. The menu saves it with the presets. The dashboard editor puts it in the card configuration as `layout: {rev, buttons, removed}`, so HA's own Save and Cancel work. The newest `rev` of the two counts (`_resolve`). A layout holds positions only; contents are matched by id and deletions by id + `mark`, so a layout never deletes something newer or another user's buttons.
- A layout from the configuration is only shown while the dashboard is edited (it can still be cancelled); HA sets `preview` on every card. When `preview` is false, the card stores it (`_adopt`). When per user, it only counts for the user who made it (`layout.user`).

## Testing without HA

SoCo can be driven straight against a speaker (`pip install soco pillow requests`, then import `capture.py` as a flat module from its folder). `setups.py` and `config_flow.py` can be tested with the `homeassistant` package from PyPI (on Windows `lru-dict` needs a stub). Test playlists should be named so they are clearly temporary and deleted afterwards.

## Ideas not done

- Per-button volume or target-group preset.
- Browsing the user's own Spotify playlists, with the login the search has. Artists and podcasts in the search.
