# Sonos Selector

A Home Assistant integration with a dashboard card for everyday Sonos use: **preset buttons** in any size and
order, what is playing now, play/pause and a volume slider. Play something in the Sonos app, long-press a button, and it is saved there.

## Install

1. Marketplace (HACS) → ⋮ → *Custom repositories* → add `ThomasHej/SonosSelector` as type **Integration** → download → restart HA.
2. *Settings → Devices & services → Add integration → Sonos Selector* (the Sonos integration must already be set up).
3. Hard-refresh the browser, then add the **Sonos Selector** card to a dashboard (the card is loaded by the integration, no resource needed).

```yaml
type: custom:sonos-selector-card
entity: media_player.living_room
title: Living room   # optional
```

**As a button:** switch on *Show as button* in the card editor (`button: true`) for a small square button with a symbol, title and
state, for example in a grid card. **Tap** opens the player on the whole screen, with an arrow at the top left to go back. You can also slide it away sideways (the phone's back
button works too). **Hold** plays or pauses. It shows moving bars while music plays and a pause sign when not. You can choose an icon
instead, or show the cover while music plays. It uses the same buttons as
your other cards with the same first speaker.

## Who has which buttons

*Settings → Devices & services → Sonos Selector → Configure → Who has which buttons* (administrators only):

- **Buttons** - *The same for everyone* (default for new installations) or *Each user has their own*.
  - From shared to own: every user starts with a copy of the shared buttons.
  - From own to shared: after a warning, the buttons you have become the shared ones, and everyone else's are deleted.
- **Only administrators can change the buttons** - others can still play them.

## Search

Tap the magnifying glass at the top to search playlists, tracks, albums and radio stations in one go. **Tap** a result to play it
on the chosen speaker. **Hold** it, or tap **+**, to put it on a button. When you set up a button, *Search Music* does the same for that button.

Radio stations (DR LYD, Sonos Radio, TuneIn, as far as Sonos offers them in your country) work right away. An administrator adds more with the cog in the search
window (or *Settings → Devices & services → Sonos Selector → Configure*). The service must also be added in the Sonos app, because that is what plays the music.

- **Spotify** needs a login, once. Everyone who uses the card searches with this account. It stays in Home Assistant, and *Disconnect* in the same place deletes it.
- **YouSee Musik** needs no login, just turn it on.

## Use

- **Tap** a button to play it. An empty button opens the picker.
- **Long press** for the menu:
  - **Capture Playlist / Capture Track** (or **Capture Radio**) - shows the name and picture of what is playing. Change the
    name, choose shuffle and repeat (playlists, both on by default) and press **Save**. A playlist is saved on Sonos as
    `HA: <name>` (numbered if the name is taken); its picture is a 2x2 collage of the first four covers.
  - **Search Music** - see above.
  - **Select from Library** - paste a Spotify link (*Share > Copy link* on a playlist, album or track), or pick one of your
    Sonos favorites or playlists. *More sources in Home Assistant* opens HA's media browser (radio, local music, ...).
  - **Delete current picture**, **Upload new picture**, **Edit Options** (name, show name, picture, shuffle, repeat, live playlist) or **Clear button**.
  - Under the picture, **Generate new** makes a 2x2 collage from four other random covers, and **Restore original** goes back
    to the picture the button had first.
- **Move and resize buttons** (in the long-press menu, or in the card editor when you edit the dashboard): drag a button to
  move it, drag its corner to change its size. The buttons share a 4x4 grid: 4 large ones, 16 small ones, or any mix.
  The others make room, and shrink if they have to when a button grows. What is saved on a button follows it. **✕** deletes
  what is on a button, to make room for others. Nothing changes until you press **Save**; **Cancel** forgets it all.
- The button whose music is playing has a glowing yellow frame and moving bars in the corner. When paused, the frame stays
  with a pause icon, because play continues the same music. It goes away when the queue or station is changed
  elsewhere, for example in the Sonos app (checked every 10 seconds while playing).
- **Several speakers:** all your Sonos speakers are in the list at the top right, also new ones. To leave some out, edit the
  card, switch on *Only show the speakers I choose* and pick them. They all use the buttons of the card's own speaker. Tap the room name at the top right to choose which one the card controls; every device remembers its own choice.
  The list shows what each one plays: the playlist or station, and the track. Tap the bars or the pause symbol on the right to
  pause or continue one of them without choosing it. *Pause All* pauses all speakers in the list, and nothing else in Home Assistant.
- **Groups:** *Edit Groups* at the bottom of that list shows your groups. *Create new group* makes one: choose at least two speakers, and under
  *Copy music from* what the group shall play, or *[None]*. The music goes on without a break. Speakers it came from that aren't in the group
  become silent, as the music moves along. Give the group a name such as *Party* if you like. It then stays in the list, for example *A*, *B* and *A + B*.
  Choosing a group makes its speakers play together, with the music shown on the card if one of them plays it, or else what one of them plays.
  A speaker in a group is gray, at the end of the list. Choosing it ends the group: the music goes on there, and the others become silent.
  Tap a group there to change its name and speakers, set the volume of each one, or delete it. The music goes on
  while you change a group that plays. The volume slider on the card changes all of them. The arrow next to it opens the volume of each speaker; the slider shows their average.
  A group made in the Sonos app shows up too, as a *Temporary group* that is gone when its speakers part. Tap it in *Edit Groups* and then *Keep group* to make it stay. The groups are the same for everyone.
- **Several devices:** changes to buttons and groups show up at once on all devices that have the card open.
- After a tap, the button shows a spinner and play/pause is gray until the new music plays.
- Above the buttons, on a faded large version of the cover:
  - The title, and the room. Tap the room to choose another speaker or group.
  - What is playing: the playlist or station, cover, title and artist. Tap the cover to see it large. The small slider below
    the names follows the track; drag it to move in the track.
    Tap the position in the queue (`3/10`) for the whole list, and tap a track there to play it.
    Drag a track to another place: by its number, anywhere with a mouse, or after holding it a moment with a finger. The three dots give
    *Play*, *Play next*, *Hide track* and *Delete*. A hidden track stays in the list, in gray, and is passed over until you
    choose *Unhide track*. Hidden and deleted tracks are remembered for the button, and so is a dragged track when shuffle is
    off. *Play next*, and dragging while shuffled, only count for now. So do all changes when you may not change the buttons,
    or when somebody else started their own button. The playlist itself, on Spotify, YouSee
    Musik or Sonos, is never changed. The arrows skip back and forward.
    Radio shows the current song when the station sends it, otherwise the program and what it is about, if the radio service
    tells (DR LYD does). Tap the cover to read all of it.
  - Play/pause and volume. The icon shows the state: a yellow play icon while playing, a blue pause icon when paused. After a
    press it is gray until the speaker has done it. If a speaker was muted elsewhere, using any of these unmutes it.

Shuffle is Sonos' own: every tap on a button starts with a random track, and you can turn shuffle on and off in the Sonos app
while it plays.

### Live playlists

A button with a playlist from Spotify, YouSee Musik or Sonos follows the original: tracks the originator adds or removes come
along, and your own order, hidden and deleted tracks stay as you left them. In *Edit Options*:

- **Use live playlist** off keeps the playlist as it is now, as a local copy. A captured playlist is always local.
- **Undo my changes** brings back the original order and all tracks. It says what you changed, and can't be undone itself.

If the original is gone, the button turns gray while a local copy of the last known contents is made, and a window shows how
far it is. Sonos needs about a second per track. Music on any speaker just goes on, and you can play whatever you like meanwhile. Then the button uses the local copy. You can turn *Use live playlist* on
again at any time; if the original is back, your changes are applied to it.

### Playlists that aren't on a button

You can also change a playlist you found with a search, or started in the Sonos app. It is remembered, also after a restart,
but only until something else is started. While it has changes that aren't on a button, the position (`3/10`) is red, and you
are asked before something else plays. *Put on a button*, or *Capture Playlist* on a button, takes your changes along.

Pictures are stored as small copies, so they keep working when Sonos is off.
The integration (not your phone) talks to the speakers, so only Home Assistant needs to reach them.
Playlists created by this integration are always prefixed `HA: `; your own Sonos playlists are never touched.
When you clear a button or save something else on it, the playlist captured for it is deleted.

Capturing a playlist needs the music to be in the Sonos queue. Music started from another app (e.g. Spotify Connect) may
not be; then only the track can be captured.

Keyboard: Enter/Space plays a button, Shift+Enter configures it.
