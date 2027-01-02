/* Sonos Selector card: preset buttons in a free layout + play/pause + volume for one Sonos player. */
const ICONS = {
  resize: "M22 22h-2v-2h2v2zm0-4h-2v-2h2v2zm-4 4h-2v-2h2v2zm0-4h-2v-2h2v2zm-4 4h-2v-2h2v2zm8-8h-2v-2h2v2z",
  play: "M8 5v14l11-7z",
  pause: "M6 19h4V5H6v14zm8-14v14h4V5h-4z",
  link: "M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z",
  list: "M3 5h2v2H3V5zm4 0h14v2H7V5zM3 11h2v2H3v-2zm4 0h14v2H7v-2zM3 17h2v2H3v-2zm4 0h14v2H7v-2z",
  down: "M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6z",
  dots: "M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z",
  prev: "M6 6h2v12H6V6zm3.5 6l8.5 6V6l-8.5 6z",
  back: "M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z",
  cog: "M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.03 7.03 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87a.48.48 0 0 0 .12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.48.48 0 0 0-.12-.61l-2.01-1.58zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z",
  plus: "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z",
  folder: "M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z",
  music: "M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z",
  playlist: "M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18c-.31-.11-.65-.18-1-.18-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3V8h3V6h-5z",
  radio: "M3.24 6.15C2.51 6.43 2 7.17 2 8v12c0 1.1.89 2 2 2h16c1.11 0 2-.9 2-2V8c0-1.11-.89-2-2-2H8.3l8.26-3.34L15.88 1 3.24 6.15zM7 20c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm13-8h-2v-2h-2v2H4V8h16v4z",
  album: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14.5c-2.49 0-4.5-2.01-4.5-4.5S9.51 7.5 12 7.5s4.5 2.01 4.5 4.5-2.01 4.5-4.5 4.5zm0-5.5c-.55 0-1 .45-1 1s.45 1 1 1 1-.45 1-1-.45-1-1-1z",
  artist: "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z",
  next: "M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z",
  search: "M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z",
};
const ON = "#d98332"; // the button while music plays
const icon = (p, s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><path fill="currentColor" d="${p}"/></svg>`;
const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
// A playlist's name without what was added to the ones made here.
const listName = (s) => (s || "").replace(/^HA: (.*?)( \(\d+\))?$/, "$1");
const isListId = (id) => isList("link", id) || id.startsWith("x-rincon-cpcontainer:");
const BARS = `<div class="eq"><i></i><i></i><i></i></div>`; // moves while music plays
// Bars and how they move. The negative delay keeps them in step when something is drawn again.
const barsCss = () => `
        :host { --t: -${Date.now() % 12000}ms; }
        .eq { display: flex; gap: 2px; }
        .eq i { flex: 1; background: currentColor; border-radius: 1px; transform-origin: bottom; transform: scaleY(.6); animation: eq .8s ease-in-out var(--t) infinite alternate; }
        .eq i:nth-child(2) { animation-duration: .6s; animation-direction: alternate-reverse; }
        .eq i:nth-child(3) { animation-duration: 1s; }
        @keyframes eq { from { transform: scaleY(.25); } to { transform: scaleY(1); } }
        @media (prefers-reduced-motion: reduce) { .eq i { animation: none; } }`;
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const kindIcon = (cls, type, title) => {
  const t = `${cls || ""} ${type || ""} ${title || ""}`.toLowerCase();
  if (/radio|station|channel|tunein|stream/.test(t)) return ICONS.radio;
  if (/playlist/.test(t)) return ICONS.playlist;
  if (/album/.test(t)) return ICONS.album;
  if (/artist|genre|composer/.test(t)) return ICONS.artist;
  return ICONS.music;
};
// Presets captured by v0.6 have no kind; anything else without one was picked from the library.
const kindOf = (p) => p.kind || (p.own ? "playlist" : null);
// Kinds with several tracks, so shuffle and repeat make sense.
// Home Assistant may add the program: "DR P4 • Natradio".
const station = (channel) => (channel || "").split(" • ")[0];
// The same track may have other parameters in the queue than in what plays.
const trackKey = (uri) => { let s = uri || ""; try { s = decodeURIComponent(s); } catch (_) {} return /spotify:track:\w+|^x-sonos-http:[^?]+/.exec(s)?.[0] || s; };
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const isList = (kind, id) => ["playlist", "container"].includes(kind) || (kind === "link" && !/\/(track|episode)\//.test(id || ""));
// Spotify link for an id such as spotify:playlist:x or x-rincon-cpcontainer:...spotify%3aplaylist%3ax
const spotifyLink = (id) => {
  let s = id || "";
  try { s = decodeURIComponent(s); } catch (_) {}
  const m = /spotify(?:\.com)?[:/]+(playlist|album|track)[:/](\w+)/.exec(s);
  return m ? `https://open.spotify.com/${m[1]}/${m[2]}` : null;
};
// Folders in HA's media browser that have no music for Sonos.
const NO_MUSIC = /^media-source:\/\/(ai_task|camera|image|image_upload|shelly|tts)\b/;
const LONG_MS = 600;
// What a search finds, in the order it is shown.
const FOUND = { playlist: ["Playlists", ICONS.playlist], track: ["Tracks", ICONS.music], station: ["Stations", ICONS.radio], album: ["Albums", ICONS.album] };
const YELLOW = "#fdc50a";

// ---- layout: buttons {id, x, y, w, h, p: preset or null} that always fill a 4x4 grid ----
const N = 4, GAP = 10;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inGrid = (b) => b.x >= 0 && b.y >= 0 && b.w >= 1 && b.h >= 1 && b.x + b.w <= N && b.y + b.h <= N;
const area = (b) => b.w * b.h;
// Free places for b, nearest first.
const places = (b, taken) => {
  const out = [];
  for (let y = 0; y + b.h <= N; y++) for (let x = 0; x + b.w <= N; x++) {
    const c = { ...b, x, y };
    if (!taken.some((t) => hits(t, c))) out.push(c);
  }
  const far = (c) => (c.x - b.x) ** 2 + (c.y - b.y) ** 2;
  return out.sort((a, c) => far(a) - far(c));
};
// Fill the holes with small empty buttons.
const fill = (list) => {
  const out = [...list];
  let n = Math.max(0, ...list.map((b) => parseInt(b.id.slice(1), 10) || 0));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = { x, y, w: 1, h: 1 };
    if (!out.some((b) => hits(b, c))) out.push({ id: "b" + ++n, ...c, p: null });
  }
  return out.sort((a, b) => a.y - b.y || a.x - b.x);
};
// Put button id at rect; the others make room. Buttons with something on them are never dropped
// here. When a button grows and there is no room, others shrink, as little as possible. Null means
// it can't be done. Empty buttons count as free space.
const arrange = (all, id, rect) => {
  const me = { ...all.find((b) => b.id === id), ...rect };
  const others = all.filter((b) => b.id !== id), full = others.filter((b) => b.p);
  const bySize = (a, b) => area(b) - area(a);
  let steps = 3000;
  const pack = (todo, done) => {
    if (!todo.length) return done;
    for (const c of places(todo[0], done)) {
      if (--steps < 0) return null;
      const got = pack(todo.slice(1), [...done, c]);
      if (got) return got;
    }
    return null;
  };
  // First move only what is in the way, then try rearranging everything.
  const fit = (list) => {
    steps = 3000;
    const near = pack(list.filter((b) => hits(b, me)).sort(bySize), [me, ...list.filter((b) => !hits(b, me))]);
    steps = 3000;
    return near || pack([...list].sort(bySize), [me]);
  };
  let out = fit(full), list = full;
  const grows = area(me) > area(all.find((b) => b.id === id));
  while (!out && grows) {
    // Shrink the largest one, preferably one that is in the way.
    const big = list.filter((b) => area(b) > 1).sort((a, b) => hits(b, me) - hits(a, me) || bySize(a, b))[0];
    if (!big) break;
    list = list.map((b) => (b !== big ? b : b.w >= b.h ? { ...b, w: b.w - 1 } : { ...b, h: b.h - 1 }));
    out = fit(list);
  }
  if (!out) return null;
  const empty = others.filter((b) => !b.p), stay = empty.filter((b) => !out.some((t) => hits(t, b)));
  out = [...out, ...stay];
  empty.filter((b) => !stay.includes(b)).sort(bySize).forEach((b) => { const c = places(b, out)[0]; if (c) out.push(c); });
  return fill(out);
};
const BIG = [[0, 0], [2, 0], [0, 2], [2, 2]];
const EMPTY = () => BIG.map(([x, y], i) => ({ id: "b" + (i + 1), x, y, w: 2, h: 2, p: null }));
const readButtons = (v) => {
  if (!Array.isArray(v?.buttons)) return null;
  const ok = [];
  v.buttons.forEach((b) => { if (b?.id && inGrid(b) && !ok.some((o) => o.id === b.id || hits(o, b))) ok.push(b); });
  return fill(ok);
};
// What the integration stores: v changes with every save, rev with the layout. Null: nothing yet.
const readData = (v) => ({ v: v?.v ?? null, rev: v?.rev || 0, buttons: readButtons(v) || EMPTY() });
// Recognizes what is on a button, so deleting it never deletes something else saved there since, or another user's.
const mark = (p) => { let h = 0; for (const c of `${p.id}|${p.title}`) h = (h * 31 + c.charCodeAt(0)) | 0; return h; };
const sameLayout = (a, b) => a.length === b.length && a.every((x) => b.some((y) => ["id", "x", "y", "w", "h"].every((k) => x[k] === y[k]) && !x.p === !y.p));
// Apply a layout {rev, buttons: [{id, x, y, w, h}], removed: {id: mark}}; what is on the buttons follows their id.
// Null if a button would be lost.
const applyLayout = (data, layout) => {
  const all = data.buttons.map((b) => (b.p && layout.removed?.[b.id] === mark(b.p) ? { ...b, p: null } : b));
  const out = (readButtons(layout) || []).map((b) => ({ ...b, p: all.find((x) => x.id === b.id)?.p || null }));
  for (const b of all) {
    if (!b.p || out.some((x) => x.id === b.id)) continue;
    const free = out.findIndex((x) => !x.p); // unknown to the layout: give it an empty place
    if (free < 0) return null;
    out[free] = { ...out[free], id: b.id, p: b.p };
  }
  return { ...data, rev: layout.rev, buttons: out };
};
const pos = (b) => { // the grid is square, so percentages work both ways
  const at = (n) => `calc((100% + ${GAP}px) * ${n / N})`, len = (n) => `calc((100% + ${GAP}px) * ${n / N} - ${GAP}px)`;
  return { left: at(b.x), top: at(b.y), width: len(b.w), height: len(b.h) };
};

class SonosSelectorCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._data = readData(null); // as stored
    this._info = null; // {shared, can_edit}
    this._buttons = this._data.buttons; // as shown: with the card's layout, or the one being edited
    this._removed = {}; // deleted while arranging, not saved yet
    this._loaded = false;
    this._dialog = null; // {slot: button id, view: menu|form|browse, now, form, stack, items, loading, error}
    this._drag = false;
    this._arranging = false; // moving and resizing buttons
    this._onSaved = (e) => { if (e.detail.from !== this && this._hass && e.detail.key === this._key) this._loadPresets(); };
    this._onPlayer = (e) => { if (e.detail.from !== this && this._hass && e.detail.key === this._key && e.detail.player !== this._player) { this._chosen = e.detail.player; this._switched(); } };
    this._storeN = 0;
    this._saving = Promise.resolve();
  }

  static getConfigElement() { return document.createElement("sonos-selector-card-editor"); }
  static getStubConfig(hass) {
    const e = Object.keys(hass.states).find((k) => k.startsWith("media_player."));
    return { entity: e || "" };
  }
  setConfig(config) {
    if (!config.entity) throw new Error("Set 'entity' to a media_player");
    if (this._config && this._config.entity !== config.entity) {
      this._data = readData(null); // never show or save another speaker's presets
      this._dialog = this._pic = null;
      this._err = null;
    }
    if (this._config && this._config.entity !== config.entity) { this._chosen = undefined; this._unwatch(); }
    this._endStart();
    this._endPress();
    this._closePage();
    this._config = config;
    this._loaded = false;
    this._shown = this._playingKey = undefined;
    this._active = null;
    if (!this._arranging || this.embedded) this._reset();
    if (this._hass) { this._loaded = true; this._loadPresets(); if (this._isTile) this._render(); }
  }
  // The layout saved with the card (dashboard editor) and the one saved from the menu: the latest counts.
  _resolve(data) {
    let l = this._config.layout;
    // When everyone has their own buttons, a layout only counts for the user who made it.
    if (l?.user && this._info && !this._info.shared && l.user !== this._hass?.user?.id) l = null;
    return (l?.rev > data.rev && applyLayout(data, l)) || data;
  }
  _reset() { this._buttons = this._resolve(this._data).buttons; this._removed = {}; this._dirty = false; }
  connectedCallback() { this._loaded = false; window.addEventListener("sonos-selector-saved", this._onSaved);
    this._onBack = this._onBack || (() => this._backFromLogin());
    document.addEventListener("visibilitychange", this._onBack);
    window.addEventListener("focus", this._onBack);
    this._onKey = this._onKey || ((e) => this._keepIn(e));
    window.addEventListener("keydown", this._onKey, true);
    window.addEventListener("sonos-selector-player", this._onPlayer);
    // The queue can be changed in the Sonos app without the track changing.
    this._watch();
    clearInterval(this._timer);
    clearInterval(this._clock);
    this._clock = setInterval(() => { if (this._hass && !document.hidden) { this._tick(); this._readAhead(); this._checkAbout(); } }, 1000);
    let tick = 0; // less often while nothing plays
    this._timer = setInterval(() => { this._watch(); if (this._hass && !document.hidden && (this._state?.state === "playing" || ++tick % 6 === 0)) this._refreshActive(); }, 10000); } // pick up changes made on other devices
  disconnectedCallback() { this._unwatch(); this._drag = this._pressing = false; clearInterval(this._timer); clearInterval(this._clock); clearTimeout(this._aheadT); this._aheadKey = null; this._endStart(); this._endPress(); this._closePage(false); window.removeEventListener("sonos-selector-saved", this._onSaved); document.removeEventListener("visibilitychange", this._onBack); window.removeEventListener("focus", this._onBack); window.removeEventListener("keydown", this._onKey, true); window.removeEventListener("sonos-selector-player", this._onPlayer); }
  getCardSize() { return this._config?.button ? 2 : 5; }
  getGridOptions() { return this._config?.button ? { columns: 3, rows: 2, min_columns: 2, min_rows: 1 } : {}; }

  set hass(hass) {
    this._hass = hass;
    if (this._page) this._page.card.hass = hass;
    this._watch();
    if (!this._loaded) { this._loaded = true; this._loadPresets(); }
    const a = this._state?.attributes, playing = [this._player, a?.group_members, this._state?.state, a?.media_content_id, a?.queue_size, a?.media_channel].join("|");
    if (playing !== this._playingKey) { this._playingKey = playing; this._refreshActive(); }
    this._checkStart();
    this._checkPress();
    this._checkQueue();
    this._readAhead();
    this._checkAbout();
    // hass changes on every state update in the house; only redraw when our speakers changed.
    const now = this._all.map((e) => hass.states[e]);
    if (!this._drag && !this._pressing && (!this._dialog || this._liveDialog) && !(this._shown?.length === now.length && now.every((s, i) => s === this._shown[i]))) this._render();
  }

  get _key() { return this._config.entity; }
  // The card can control several speakers. They all use the buttons of the first one.
  get _speakers() { return [...new Set([this._config.entity, ...[].concat(this._config.others || []), ...(this._config.pick ? [] : this._found())])].filter((e) => e && this._hass.states[e]); }
  // Every Sonos speaker in Home Assistant, by name. Not those it only remembers: they may be long gone.
  _found() {
    const all = this._hass.entities;
    if (!this._sonos || this._foundIn !== all) { // the list of all entities is long, and only replaced when one of them changes
      this._foundIn = all;
      this._sonos = Object.keys(all || {}).filter((e) => e.startsWith("media_player.") && all[e].platform === "sonos" && !all[e].hidden);
    }
    return this._sonos.filter((e) => this._hass.states[e] && !this._hass.states[e].attributes.restored).sort((a, b) => this._name(a).localeCompare(this._name(b)));
  }
  get _player() {
    const all = this._speakers;
    if (this._chosen === undefined) { try { this._chosen = localStorage.getItem("sonos-selector-player:" + this._config.entity); } catch (_) { this._chosen = null; } }
    const e = all.includes(this._chosen) ? this._chosen : all[0] || this._config.entity, first = this._group(e)[0];
    return all.includes(first) ? first : e; // a group is controlled through its leading speaker
  }
  get _state() { return this._hass.states[this._player]; }
  // The speakers playing together with this one, the leading one first.
  _group(e = this._player) { const g = this._hass.states[e]?.attributes.group_members; return g?.length ? g : [e]; }
  // Also those grouped with ours in the Sonos app.
  get _all() { return [...new Set([...this._speakers, ...this._group()])].filter((e) => this._hass.states[e]); }
  _name(e) { return this._hass.states[e]?.attributes.friendly_name || e.replace("media_player.", ""); }
  // Always in the order of the list, whoever leads.
  _names(list) { const at = (e) => (this._speakers.indexOf(e) + 1 || 1e3); return [...list].sort((a, b) => at(a) - at(b)).map((e) => this._name(e)).join(" + "); }
  // The name given to these speakers as a group, or else their own names.
  _label(list) { return (list.length > 1 && this._groups?.find((g) => sameSet(g.members, list))?.name) || this._names(list); }
  // What can be chosen: every speaker alone, the groups that are kept, and those made elsewhere.
  get _choices() {
    const all = this._speakers, kept = (this._groups || []).map((g) => g.members).filter((g) => g.every((e) => all.includes(e)));
    const now = all.map((e) => this._group(e)).filter((g, i, a) => g.length > 1 && a.findIndex((x) => sameSet(x, g)) === i && !kept.some((k) => sameSet(k, g)));
    return [...all.map((e) => ({ list: [e] })), ...kept.map((list) => ({ list, kept: true })), ...now.map((list) => ({ list }))];
  }
  // The one that leads this speaker's group.
  _lead(e) { const first = this._group(e)[0]; return this._hass.states[first] ? first : e; }
  _plays(e) { return this._hass.states[e]?.state === "playing"; }
  // Everything that plays, by its leading speaker.
  get _sources() { return [...new Set(this._speakers.map((e) => this._lead(e)))].filter((e) => this._plays(e)); }
  // Made in the Sonos app and not saved: gone when the speakers part.
  _isTemporary(list) { return list.length > 1 && !!this._groups && !this._groups.some((g) => sameSet(g.members, list)); }
  _isNow(list) { return sameSet(list, this._group(list[0])); }
  // What a speaker plays, in a few words.
  _what(e) {
    const s = this._hass.states[e], at = s?.attributes;
    if (!["playing", "paused"].includes(s?.state)) return "";
    const radio = !!at.media_channel, title = /^ZPSTR_/.test(at.media_title || "") ? "" : at.media_title || "";
    return [(title || station(at.media_channel)).replace(radio ? /\\+\s*$/ : "", ""), (at.media_artist || "").replace(/^\s*\/\s*/, "")].filter(Boolean).join(" · ");
  }
  // The playlist or station it comes from.
  _from(e) {
    const at = this._hass.states[e]?.attributes || {};
    if (e === this._player) return this._track().from;
    if (at.media_channel) { const ch = station(at.media_channel); return this._what(e).startsWith(ch) ? "" : ch; }
    return this._lists?.[e]?.title || listName(at.media_playlist);
  }
  // Home Assistant doesn't always know the name of a list that a button or a search started. Ask while it is shown.
  _readLists() {
    if (!this._menu) return;
    const lists = (this._lists = this._lists || {});
    for (const e of new Set(this._speakers.map((x) => this._group(x)[0]))) {
      const s = this._hass.states[e], at = s?.attributes;
      if (e === this._player || !["playing", "paused"].includes(s?.state) || at.media_channel) continue;
      const key = [at.media_content_id, at.queue_size, this._played].join("|");
      if (lists[e]?.key === key) continue;
      const w = (lists[e] = { key, title: "" });
      this._ws("active", { buttons: this._config.entity }, e).then((r) => {
        const title = (r.id && (this._buttons.find((b) => b.p?.id === r.id)?.p.title || (isListId(r.id) && r.title))) || "";
        if (lists[e] === w && w.title !== title) { w.title = title; this._redraw(); }
      }).catch(() => {});
    }
  }
  // Name, playlist and track. In the lists, a speaker in a group only says who controls it.
  _whoHtml(list) {
    const off = list.some((e) => !this._hass.states[e] || this._hass.states[e].state === "unavailable"), now = this._isNow(list), many = list.length > 1, lead = this._lead(list[0]);
    const what = now ? [this._what(lead) && this._from(lead), this._what(lead) || "Nothing is playing"] : many ? ["Not active"] : [`Controlled by group ${this._label(this._group(list[0]))}`, "Selecting this speaker will deactivate the group"];
    const lines = [many && this._label(list) !== this._names(list) && this._names(list), this._isTemporary(list) && "Temporary group", ...(off ? ["Not available"] : what)].filter(Boolean);
    return `<span class="who"><b><span>${esc(this._label(list))}</span>${many ? icon(ICONS.link, 18) : ""}</b>${lines.map((t) => `<small>${esc(t)}</small>`).join("")}</span>`;
  }
  // A line in a list, with its own button for play and pause. Key: what a tap on the line does.
  _rowHtml(list, key, sel, off) {
    const now = this._isNow(list), gone = list.some((e) => !this._hass.states[e] || this._hass.states[e].state === "unavailable"), lead = this._lead(list[0]), on = this._plays(lead);
    const turn = now && !gone && (on || this._hass.states[lead].state === "paused"), wait = this._turning(lead), label = `${on ? "Pause" : "Play"} ${this._label(list)}`;
    return `<div class="spr"><button class="sp ${sel ? "me" : ""} ${now || list.length > 1 ? "" : "in"} ${turn ? "tu" : ""}" data-${key}="${esc(list.join())}" aria-pressed="${!!sel}" ${off || gone ? "disabled" : ""}>${this._whoHtml(list)}</button>${turn
      ? `<button class="tg ${on ? "play" : ""}" data-tg="${esc(lead)}" title="${esc(label)}" aria-label="${esc(label)}" ${wait || this._moving ? "disabled" : ""}>${on ? `<div class="on">${BARS}</div>` : icon(ICONS.pause, 22)}</button>` : ""}</div>`;
  }
  // Play or pause any speaker or group, without choosing it. Gray until Home Assistant says it happened.
  _turning(e) { return e === this._player ? !!this._pressed : !!this._turns?.[e]; }
  _turn(e, to = this._plays(e) ? "paused" : "playing") {
    if (e === this._player) { this._press(to); return; }
    const all = (this._turns = this._turns || {}), w = { to };
    const done = () => { if (all[e] === w) { clearTimeout(w.timer); delete all[e]; this._redraw(); } };
    clearTimeout(all[e]?.timer);
    w.timer = setTimeout(done, 15000);
    w.done = done;
    all[e] = w;
    if (to === "playing") this._unmute(this._group(e));
    this._render();
    Promise.resolve(this._hass.callService("media_player", to === "playing" ? "media_play" : "media_pause", { entity_id: e })).catch(done);
  }
  // Only the speakers in the list, one by one. Never all players in Home Assistant.
  _pauseAll() { for (const e of this._sources) if (!this._turning(e)) this._turn(e, "paused"); }
  // A speaker alone or a group. Groups are made when chosen, and split when one of them is chosen alone.
  // From: whose music it plays, null for none. Otherwise what it plays already goes on.
  _select(list, from) {
    if (this._moving) return;
    const now = this._isNow(list), auto = from === undefined;
    this._menu = false;
    if (auto && now && this._lead(list[0]) === this._player) { this._render(); return; }
    if (auto && !now) from = this._music(list);
    const old = from ? this._group(from) : null;
    this._point(now ? this._lead(list[0]) : list.find((e) => old?.includes(e)) || list[0]);
    const done = auto && now ? null : this._regroup(list, old);
    this._switched();
    return done;
  }
  // Whose music these speakers go on with: what is shown now, or else the first of them that plays.
  // Rather one that doesn't take the music from somebody else.
  _music(list) {
    if (this._plays(this._player) && this._group().some((e) => list.includes(e))) return this._player;
    const on = this._byName(list).filter((e) => this._plays(e));
    return on.find((e) => this._group(e).every((x) => list.includes(x))) || on[0] || list[0];
  }
  _byName(list) { return [...list].sort((a, b) => this._name(a).localeCompare(this._name(b))); }
  // Control this speaker from now on, on this device.
  _point(e) {
    this._chosen = e;
    try { localStorage.setItem("sonos-selector-player:" + this._config.entity, e); } catch (_) {}
    window.dispatchEvent(new CustomEvent("sonos-selector-player", { detail: { key: this._key, player: e, from: this } }));
  }
  // Old: the speakers whose music goes on with these. Null: no music.
  _regroup(list, old) {
    const m = (this._moving = { list });
    m.done = this._regroupNow(list, old).catch((x) => x.message || String(x)).then((err) => {
      this._moving = null;
      this._playingKey = undefined;
      if (err) this._err = `Couldn't change the group: ${err}`;
      this.hass = this._hass;
      this._redraw();
    });
    return m.done;
  }
  async _regroupNow(list, old) {
    const call = (what, data) => this._hass.callService("media_player", what, data, undefined, false); // the card shows errors itself
    const until = async (test) => { for (let i = 0; i < 60 && !test(); i++) await new Promise((ok) => setTimeout(ok, 200)); return test(); };
    const alone = (e) => this._group(e).length === 1;
    // Those they left must have noticed too. Otherwise Home Assistant waits for a group with them in it, and fails.
    const leave = async (out) => {
      if (!out.length) return "";
      const seen = [...new Set([...this._speakers, ...out.flatMap((e) => this._group(e)), ...list])], gone = (e) => alone(e) && !seen.some((x) => x !== e && this._group(x).includes(e));
      await call("unjoin", { entity_id: out });
      return (await until(() => out.every(gone))) ? "" : `${this._names(out.filter((e) => !gone(e)))} didn't leave.`;
    };
    const quiet = !old;
    let err = "";
    if (quiet) { // who leaves a group leaves the music there
      const out = list.filter((e) => this._group(e).some((x) => !list.includes(x)));
      if ((err = await leave(out))) return err;
      const lead = out[0] || list.find((e) => this._lead(e) === e && !this._plays(e)) || this._lead(list[0]);
      if (!out.length && this._plays(lead)) {
        await call("media_pause", { entity_id: lead });
        if (!(await until(() => !this._plays(lead)))) return `${this._name(lead)} didn't pause.`;
      }
      old = [lead];
    }
    old = this._group(old[0]);
    // Music from others: they all play together for a moment, so that it never stops.
    if (!old.some((e) => list.includes(e)) && (err = await this._regroupNow([...old, ...list], old))) return err;
    // The music goes on with those who stay, also when the leading speaker leaves.
    const stay = this._group(old[0]).filter((e) => list.includes(e));
    if ((err = await leave(this._group(old[0]).filter((e) => !list.includes(e))))) return err;
    if (!(await until(() => stay.every((e) => sameSet(this._group(e), stay))))) return `${this._names(stay)} didn't stay together.`;
    const first = this._group(stay[0])[0];
    if ((err = await leave(list.filter((e) => !stay.includes(e) && !alone(e))))) return err;
    const join = list.filter((e) => !this._group(first).includes(e));
    if (join.length) { // what counts is that they are together, not what Home Assistant says about it
      let fail = null;
      const asked = call("join", { entity_id: first, group_members: join }).catch((x) => { fail = x; });
      if (!(await Promise.race([asked, until(() => this._isNow(list))]))) await asked;
      if (fail && !this._isNow(list)) throw fail;
    }
    return (await until(() => this._isNow(list))) ? "" : `${this._label(list)} isn't ready. Please try again.`;
  }
  _switched() {
    this._pic = this._sought = null;
    this._menu = false;
    this._endStart();
    this._endPress();
    this._active = this._err = null;
    this._playingKey = undefined;
    this.hass = this._hass;
    this._render();
  }
  // ---- the window with the groups ----
  async _keep(list, keep, more = {}) {
    const d = this._dialog;
    d.busy = true; d.error = null;
    this._render();
    let ok = false;
    try { this._groups = (await this._ws("group", { members: list, keep, ...more })).choices; ok = true; } catch (x) { d.error = x.message || String(x); }
    d.busy = false;
    if (this._dialog === d) this._render();
    return ok;
  }
  _members(m) { return [...new Set([...this._speakers, ...(m.old || [])])].filter((e) => m.on[e]); }
  // Whose music a new group gets: what was chosen, or else what is shown now, or the first of its speakers that plays.
  _copyFrom(m) {
    const all = this._sources, ok = (e) => (all.includes(e) ? e : null);
    if (m.from !== undefined) return ok(m.from);
    return ok(this._lead(this._player)) || ok(this._lead(this._byName(this._members(m)).find((e) => this._plays(e)) || this._player));
  }
  // The window for a new group, or for this one.
  _editGroup(list) {
    const d = (this._dialog = { view: "group" });
    this._menu = false;
    d.make = { old: list || null, on: Object.fromEntries((list || []).map((e) => [e, true])), name: list && this._label(list) !== this._names(list) ? this._label(list) : "" };
    this._err = null;
    this._render();
  }
  // Back to the list of groups.
  _toGroups() { this._dialog = null; this._menu = "groups"; this._render(); }
  async _saveGroup() {
    const d = this._dialog, m = d.make, list = this._members(m), now = m.old && this._isNow(m.old), from = m.old ? null : this._copyFrom(m);
    if (list.length < 2) { d.error = "Choose at least two speakers."; this._render(); return; }
    if (!(await this._keep(list, true, { name: m.name.trim(), ...(m.old ? { old: m.old } : {}) })) || this._dialog !== d) return;
    if (!m.old) {
      this._dialog = null;
      this._select(list, from);
      this._render();
    } else {
      if (now && !sameSet(m.old, list)) {
        if (m.old.includes(this._player) && !list.includes(this._chosen)) this._point(list[0]);
        this._regroup(list, m.old);
      }
      this._toGroups();
    }
  }
  async _deleteGroup() {
    const d = this._dialog, list = d.make.old, now = this._isNow(list), first = this._lead(list[0]);
    if (!(await this._keep(list, false)) || this._dialog !== d) return;
    if (now) {
      if (list.includes(this._player)) this._point(first);
      this._regroup([first], list);
    }
    this._toGroups();
  }

  // ---- changes made on other devices ----
  // Home Assistant tells at once. If that fails, _refreshActive still asks now and then.
  _watch() {
    const conn = this._hass?.connection;
    if (this._watching || !conn?.subscribeMessage || !this.isConnected || Date.now() < (this._watchAt || 0)) return;
    const w = (this._watching = { conn, last: null });
    w.lost = () => { if (this._watching === w) { this._watchAt = Date.now() + 5000; this._unwatch(); } }; // may be restarting
    conn.addEventListener("disconnected", w.lost);
    w.off = conn.subscribeMessage((e) => { if (this._watching === w && e?.choices) this._told(w, e); }, { type: "sonos_selector/watch", entity_id: this._config.entity }, { resubscribe: false });
    w.off.catch(w.lost);
  }
  _unwatch() {
    const w = this._watching;
    if (!w) return;
    this._watching = null;
    w.conn.removeEventListener("disconnected", w.lost);
    w.off?.then((off) => off()).catch(() => {});
  }
  _told(w, e) {
    const last = w.last, i = this._info;
    w.last = e;
    if (JSON.stringify(e.jobs || {}) !== JSON.stringify(this._jobs || {})) {
      this._jobs = e.jobs || {};
      const d = this._dialog;
      if (d?.view === "copying" && !d.done) {
        const job = this._jobs[d.key];
        if (job) d.job = job; else if (d.job) this._copied(d);
        this._render();
      } else this._redraw();
    }
    if (JSON.stringify(e.choices) !== JSON.stringify(this._groups || [])) { this._groups = e.choices; this._redraw(); }
    if (i && !this._unsaved && !this._dirty && ((e.v ?? null) !== this._data.v || e.shared !== i.shared || e.can_edit !== i.can_edit)) this._loadPresets();
    if (last && last.played !== e.played) { this._played = e.played; this._refreshActive(); if (this._dialog?.view === "queue" && this._dialog.tracks && !this._dialog.busyEdit) this._loadQueue(); }
  }

  _b(id) { return this._buttons.find((b) => b.id === id); }
  _p(id) { return this._b(id)?.p || null; }

  get _canEdit() { return this._info?.can_edit !== false; }

  async _fetch(entity) {
    const r = await this._ws("get", {}, entity);
    return { info: { shared: r.shared, can_edit: r.can_edit }, data: readData(r.setup) };
  }
  async _loadPresets() {
    const key = this._key, n = this._storeN;
    let got = null;
    try { got = await this._fetch(key); } catch (e) { console.warn("Sonos Selector: couldn't load the buttons", e); }
    if (key !== this._key || n !== this._storeN) return; // entity changed or a preset was saved meanwhile
    if (got) { this._info = got.info; this._data = got.data; }
    if (!this._dirty && !this._drag) this._reset();
    if (!this._drag && !this._pressing && !this._dialog) this._render();
    if (got) this._adopt();
  }
  // A layout from the dashboard editor is stored once the dashboard is no longer being edited;
  // until then it can still be cancelled. Home Assistant sets preview on every card.
  _adopt() {
    clearTimeout(this._adoptT);
    const pending = () => this.preview === false && !this.embedded && this._canEdit && !this._dirty && this._resolve(this._data) !== this._data;
    if (pending()) this._adoptT = setTimeout(() => { if (this.isConnected && pending()) this._change((data) => data); }, 1000);
  }
  set preview(v) { this._preview = v; if (this._config && this._hass && this._info) this._adopt(); }
  get preview() { return this._preview; }
  _store(id, p) {
    return this._change((data) => {
      // Another device may have rearranged the empty buttons away; any other empty one will do.
      const all = data.buttons, b = all.find((x) => x.id === id) || (p && all.find((x) => !x.p));
      if (!b && p) throw new Error("the buttons were changed on another device. Please try again.");
      return { ...data, buttons: all.map((x) => (x === b ? { ...x, p } : x)) };
    });
  }
  // The layout being edited, without what is on the buttons.
  _draft() {
    const rev = Math.max(Date.now(), this._data.rev + 1, (this._config.layout?.rev || 0) + 1);
    return { rev, user: this._hass?.user?.id, buttons: this._buttons.map(({ id, x, y, w, h }) => ({ id, x, y, w, h })), removed: { ...this._removed } };
  }
  _edited(buttons) {
    this._buttons = buttons;
    this._dirty = !sameLayout(buttons, this._resolve(this._data).buttons);
    this._render();
    this.onLayout?.(); // the dashboard editor saves it with the card
  }
  _delete(id) {
    const p = this._p(id);
    if (!p) return;
    this._removed = { ...this._removed, [id]: mark(p) };
    this._edited(this._buttons.map((b) => (b.id === id ? { ...b, p: null } : b)));
  }
  _endArrange(save) {
    const layout = save && this._dirty && this._draft();
    this._arranging = false;
    this._reset();
    if (!layout) { this._render(); return; }
    return this._change((data) => {
      const next = applyLayout(data, layout);
      if (!next) throw new Error("the buttons were changed on another device. Please try again.");
      return next;
    });
  }
  // Saves are queued so two quick changes can't overwrite each other.
  _change(fn) {
    if (this.preview && this._config.layout?.rev > this._data.rev) { // don't store a layout that may still be cancelled
      this._err = "Save the card and leave edit mode first.";
      this._render();
      return Promise.resolve();
    }
    const key = this._key, entity = this._config.entity, n = ++this._storeN, change = (data) => fn(this._resolve(data));
    let local;
    try { local = change(this._data); } catch (e) { this._err = "Couldn't save: " + e.message; this._render(); return Promise.resolve(); }
    this._data = local;
    this._reset();
    this._err = null;
    this._render();
    this._unsaved = (this._unsaved || 0) + 1;
    return (this._saving = this._saving.then(() => this._save(key, entity, change, local, n)).finally(() => this._unsaved--));
  }
  async _save(key, entity, fn, local, n) {
    let all, latest = null;
    try {
      // Start from what HA has now: another device may have changed the other buttons.
      for (let tries = 0; ; tries++) {
        latest = (await this._fetch(entity)).data;
        all = fn(latest);
        try {
          all = { ...all, v: (await this._ws("save", { base: latest.v, rev: all.rev, buttons: all.buttons }, entity)).v };
          break;
        } catch (e) { if (e.code !== "conflict" || tries > 2) throw e; }
      }
    } catch (e) {
      if (key === this._key) {
        if (latest && n === this._storeN) { this._data = latest; if (!this._dirty && !this._drag) this._reset(); } // show what is really stored
        this._err = "Couldn't save the button to Home Assistant: " + (e.message || e);
        if (this._dialog?.view !== "form" && !this._drag) this._render();
      }
      return;
    }
    if (key === this._key && n === this._storeN) {
      this._data = all;
      if (!this._dirty && !this._drag) this._reset();
      if (!this._drag && !this._dialog && !this._pressing) this._render();
    }
    window.dispatchEvent(new CustomEvent("sonos-selector-saved", { detail: { key, from: this } }));
  }
  async _removePlaylist(entity, id) {
    try { await this._hass.callWS({ type: "sonos_selector/remove", entity_id: entity, playlist: id }); }
    catch (e) { console.warn("Sonos Selector: couldn't delete playlist", id, e); }
  }

  _ws(cmd, data = {}, entity = this._player) {
    return this._hass.callWS({ type: "sonos_selector/" + cmd, entity_id: entity, ...data });
  }
  // For commands that take a while: resolves like _ws, and calls onProgress with 0..1 on the way.
  _wsProgress(cmd, data, onProgress) {
    const conn = this._hass.connection;
    return new Promise((resolve, reject) => {
      const lost = () => finish(reject, new Error("Lost the connection to Home Assistant."));
      let sub;
      const finish = (how, value) => {
        conn.removeEventListener("disconnected", lost);
        sub?.then((off) => off()).catch(() => {});
        how(value);
      };
      conn.addEventListener("disconnected", lost);
      sub = conn.subscribeMessage((e) => {
        if ("result" in e) setTimeout(() => finish(resolve, e.result));
        else if (e.error) setTimeout(() => finish(reject, new Error(e.error)));
        else onProgress(e.progress);
      }, { type: "sonos_selector/" + cmd, entity_id: this._player, progress: true, ...data }, { resubscribe: false });
      sub.catch((e) => finish(reject, e));
    });
  }
  _formWs(f, cmd, data) {
    f.progress = 0;
    return this._wsProgress(cmd, data, (v) => {
      f.progress = Math.max(f.progress, v);
      const el = this._dialog?.form === f && this.shadowRoot.querySelector(".prog i");
      if (el) { el.style.width = f.progress * 100 + "%"; el.parentElement.setAttribute("aria-valuenow", Math.round(f.progress * 100)); }
    });
  }
  // Plays what is on a button. It counts as starting until Home Assistant says the new music plays.
  // Until then nothing else can be started: the speaker would need many seconds for that.
  async _play(p, slot, sure = false) {
    if (slot && this._jobs?.[p.list || p.id]) { this._showCopying(p, slot); return; }
    const lose = this._unsavedList || this._active?.left;
    if (lose && !sure) { this._dialog = { view: "unsaved", why: "play", draft: lose, then: [p, slot] }; this._render(); return; }
    if (this._moving) await this._moving.done; // first the group, then its music
    const kind = kindOf(p);
    this._endStart();
    this._endPress();
    this._err = this._note = null;
    this._unmute(this._group());
    const s = (this._start = { slot, from: this._source, moved: false, answered: false });
    this._checkStart();
    this._render();
    try {
      if (kind) {
        const r = await this._ws("play", { kind, button: slot, title: slot ? "" : p.title, name: p.title || "", preset_id: p.id, list: p.list || "", meta: p.meta || "", shuffle: p.shuffle !== false, repeat: p.repeat !== false });
        if (r?.original === "missing") { // nothing plays until there is a copy
          if (s === this._start) this._endStart();
          if (!this._dialog) this._showCopying(p, slot);
          return;
        }
        if (s === this._start && r?.original === "gone") this._note = `The original of “${p.title}” is gone. The button now uses a local list with the latest known contents.`;
        if (this._note) this._redraw();
      } else await this._hass.callService("media_player", "play_media", {
        entity_id: this._player, media_content_id: p.id, media_content_type: p.type,
      });
    } catch (e) {
      if (s !== this._start) return; // another button was tapped meanwhile
      this._endStart();
      if (kind) this._err = "Couldn't play: " + (e.message || e); // Home Assistant shows the error of its own service
      this._loadPresets(); // the preset may have changed on another device
      this._refreshActive();
      this._redraw();
      return;
    }
    if (s !== this._start) return;
    s.answered = true;
    if (kind) this._active = { ...this._active, id: p.id, button: slot, title: slot ? "" : p.title, started: true };
    this._refreshActive();
    // Starting what already plays may not show in the state at all.
    s.timers = [setTimeout(() => { s.moved = true; this._checkStart(); }, 5000), setTimeout(() => {
      this._endStart();
      this._err = "The speaker hasn't started playing.";
      this._redraw();
    }, 20000)];
    this._checkStart();
  }
  // A playlist that was changed and isn't on a button: starting something else would lose it.
  get _unsavedList() { const x = this._active?.draft; return x?.changed ? x : null; }
  _unsavedHtml() {
    const d = this._dialog, name = `<b>${esc(d.draft.title || "The playlist")}</b>`;
    return `<div class="sec"><div>${{ play: `You have changed ${name}, and it isn't on a button. If you play something else, your changes are lost.`,
      leave: `${name} is only saved temporarily. To keep your changes, put it on a button.`,
      left: `Something else was started on the speaker. Your changed version of ${name} isn't on a button, and will be lost.` }[d.why]}</div>
      ${d.error ? `<div class="err">${esc(d.error)}</div>` : ""}</div>`;
  }
  _unsavedFoot() {
    const d = this._dialog, link = (id, text, red) => `<button class="lk ${red ? "red" : ""}" id="${id}">${text}</button>`;
    return `<div class="df form"><div class="lks">${link("uput", "Put on a button")}${d.why === "play" ? link("ugo", "Play anyway", true) + link("uno", "Cancel") : d.why === "left" ? link("uforget", "Don't keep", true) : link("uno", "Not now")}</div></div>`;
  }
  async _forgetDraft() {
    const d = this._dialog;
    try { await this._ws("draft", { key: d.draft.key, action: "forget" }); } catch (_) {} // gone already
    if (this._dialog === d) this._closeDialog();
    this._refreshActive();
  }
  // The button for it has been chosen: name and picture, as for everything else.
  async _openDraft(draft, from) {
    const d = this._dialog;
    const f = (d.form = { kind: draft.kind, from, pick: true, draft, loading: true, name: draft.title, showname: true, shuffle: !draft.changed, repeat: true, gfx: true,
      data: { title: draft.title, uri: draft.id, meta: draft.meta }, source: { kind: draft.kind, ref: draft.id, meta: draft.meta } });
    d.view = "form";
    this._render();
    try {
      const x = draft.kind === "link" ? await this._formWs(f, "preview", { kind: "link", ref: draft.id }) : await this._formWs(f, "picture", { kind: draft.kind, ref: draft.id, meta: draft.meta });
      f.orig = f.img = x.image; f.arts = x.arts;
      if (x.title) { f.name = f.data.title = x.title; f.data.sub = x.sub; }
    } catch (_) {} // then without a picture
    f.loading = false;
    if (this._dialog === d && d.form === f) this._render();
  }

  // ---- the original is gone: its local copy is being made ----
  _showCopying(p, slot) {
    const key = p.list || p.id;
    this._dialog = { view: "copying", p, play: slot, key, job: this._jobs?.[key] || null };
    this._render();
  }
  async _copied(d) {
    let live = true;
    try { ({ live, missed: d.missed } = await this._ws("list", { preset_id: d.p.id, list: d.p.list || "", kind: d.p.kind, meta: d.p.meta || "" })); } catch (_) {}
    d.done = live ? "failed" : "ok";
    if (this._dialog === d) this._render();
  }
  _missedHtml(list) {
    return !list?.length ? "" : `<div class="hint" role="status">${list.length === 1 ? "One track couldn't be found any more" : `${list.length} tracks couldn't be found any more`}: ${esc(list.slice(0, 5).join(", "))}${list.length > 5 ? ` and ${list.length - 5} more` : ""}.</div>`;
  }
  _copyingHtml() {
    const d = this._dialog, j = d.job, pct = d.done ? 100 : j ? Math.round((100 * j.done) / j.total) : 0, name = `<b>${esc(d.p.title)}</b>`;
    if (d.done === "failed") return `<div class="sec"><div class="err">The local copy of ${name} couldn't be made. Tap the button to try again.</div></div>`;
    const left = !j ? "" : j.left >= 90 ? `about ${Math.round(j.left / 60)} minutes left` : j.left > 50 ? "about a minute left" : j.left > 10 ? `about ${Math.ceil(j.left / 10) * 10} seconds left` : "almost done";
    return `<div class="sec"><div>${d.done ? `${name} now uses a local list with the last known contents. If the original comes back, you can turn on “Use live playlist” again in Edit Options.`
      : `The original of ${name} can't be found. A local copy of the last known contents is being made. You can close this; the button works again when it is done.`}</div>
      <div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>
      <div class="hint">${d.done ? "Done" : j ? `${j.done} of ${j.total} tracks, ${left}` : "Starting…"}</div>${this._missedHtml(d.missed)}
      <div class="btns">${d.done ? `<button class="b pri" id="cplay">Play</button>` : ""}<button class="b" id="cclose">Close</button></div></div>`;
  }
  get _source() { const a = this._state?.attributes; return [a?.media_content_id, a?.media_channel].join("|"); }
  // Changing the music, Home Assistant first still reports the old one as playing, then usually
  // "paused" for a few seconds, then "playing". Sometimes it goes directly to the new one.
  _checkStart() {
    const s = this._start;
    if (!s) return;
    const playing = this._state?.state === "playing";
    if (!playing || this._source !== s.from) s.moved = true;
    if (playing && s.moved && s.answered) { this._endStart(); this._redraw(); }
  }
  _endStart() { this._start?.timers?.forEach(clearTimeout); this._start = null; }
  // Play or pause. The button is gray until Home Assistant says it happened.
  _press(to = this._state?.state === "playing" ? "paused" : "playing") {
    this._endPress();
    const w = (this._pressed = { to, timer: setTimeout(done, 15000) }), self = this;
    this._unmute(this._group());
    function done() { if (self._pressed === w) { self._endPress(); self._redraw(); } }
    this._render();
    Promise.resolve(this._hass.callService("media_player", to === "playing" ? "media_play" : "media_pause", { entity_id: this._player })).catch(done);
  }
  _checkPress() { for (const [e, t] of Object.entries(this._turns || {})) if (this._plays(e) === (t.to === "playing")) t.done(); const w = this._pressed; if (w && (this._state?.state === "playing") === (w.to === "playing")) { this._endPress(); this._redraw(); } }
  _endPress() { clearTimeout(this._pressed?.timer); this._pressed = null; }
  // Draws now, or with the next update when the user is in the middle of something.
  _redraw() { if ((this._dialog && !this._liveDialog) || this._drag || this._pressing) this._shown = null; else this._render(); }
  async _refreshActive() {
    const n = (this._activeN = (this._activeN || 0) + 1);
    let r = null;
    try { r = await this._ws("active", { buttons: this._config.entity }); } catch (_) {}
    if (n !== this._activeN || !r) return;
    // The buttons were changed on another device.
    if (this._info && !this._unsaved && (r.v ?? null) !== this._data.v && !this._dirty) this._loadPresets();
    if (JSON.stringify(r) === JSON.stringify(this._active)) return;
    this._active = r;
    if (r.choices) this._groups = r.choices;
    if (!this._dialog && !this._drag && !this._pressing) this._render();
    this._checkLeft();
  }
  // Something else was started, not with this card, while a changed playlist had no button. Ask once.
  _checkLeft() {
    const x = this._active?.left;
    if (!x || this._leftKey === x.key || this._config.button) return;
    clearTimeout(this._leftT);
    this._leftT = setTimeout(async () => { // not while the music is changing
      await this._refreshActive();
      if (this._active?.left?.key !== x.key || this._dialog || this._menu || this._start || this._moving || this._drag || this._pressing || document.hidden || !this.isConnected) return;
      this._leftKey = x.key;
      this._dialog = { view: "unsaved", why: "left", draft: x };
      this._render();
    }, 3000);
  }
  // The one button whose music plays now, or continues when play is pressed.
  _activeButton() {
    const a = this._state?.attributes, r = this._active, used = this._buttons.filter((b) => b.p);
    if (!a || this._start || ["unavailable", "unknown", "off"].includes(this._state.state)) return null;
    if (r?.id) {
      const same = used.filter((b) => b.p.id === r.id);
      if (same.length) return same.find((b) => b.id === r.button) || same[0];
    }
    if (!["playing", "paused"].includes(this._state.state)) return null; // the rest goes by name
    const radio = (p) => !!a.media_channel && [a.media_channel, station(a.media_channel)].includes(p.name);
    return used.find(({ p }) => {
      const kind = kindOf(p);
      if (kind === "radio") return radio(p); // also when the station was started in the Sonos app
      if (kind) return false; // the integration knows whether the queue is still the button's
      return a.media_content_id === p.id || (!!a.media_playlist && [p.id, p.name].includes(a.media_playlist));
    }) || null;
  }

  // ---- dialog / browsing ----
  async _openDialog(slot) {
    if (!this._canEdit) { this._dialog = { slot, view: "locked" }; this._render(); return; }
    const d = (this._dialog = { slot, view: "menu", now: null, stack: [], items: [], loading: true });
    this._render();
    try { d.now = await this._ws("now"); } catch (e) { d.now = { kind: "none", error: e.message || String(e) }; }
    if (this._dialog === d && d.view === "menu") this._render();
  }
  // What is open on top of the card: a window or one of the lists.
  get _onTop() { return this.shadowRoot.querySelector(this._dialog ? (this._dialog.menu ? ".tmn" : "#ov") : this._menu === "vol" ? ".vp" : this._menu ? ".sps:not([hidden])" : "nothing"); }
  // Tab goes round in it, also when the keyboard was somewhere else on the page.
  _keepIn(e) {
    const top = e.key === "Tab" || e.key === "Escape" ? this._onTop : null, now = this.shadowRoot.activeElement;
    if (!top?.getClientRects().length) return;
    if (e.key === "Escape") { // what is open handles it itself when it has the keyboard
      if (top.contains(now)) return;
      e.stopImmediatePropagation();
      if (this._dialog) this._closeDialog(); else { this._menu = false; this._render(); }
      return;
    }
    const all = [...top.querySelectorAll("button, input, select, a[href], [tabindex='0']")].filter((x) => !x.disabled && x.getClientRects().length);
    if (all.includes(now) && now !== (e.shiftKey ? all[0] : all[all.length - 1])) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    (all[e.shiftKey ? all.length - 1 : 0] || top).focus();
  }
  _closeDialog() {
    const x = this._dialog?.view === "queue" && this._unsavedList, tell = x && this._toldKey !== x.key; // once for each playlist
    if (tell) this._toldKey = x.key;
    this._dialog = tell ? { view: "unsaved", why: "leave", draft: x } : null;
    this._render();
  }
  // These show what plays now, so they are redrawn while open.
  get _liveDialog() { return ["group", "cover", "queue"].includes(this._dialog?.view); }

  // ---- search in all music services ----
  // From the top of the card (tap plays), or to fill a button (then the dialog has a slot).
  _openSearch() {
    const s = (this._search = this._search || { q: "", filter: "all", n: 0 });
    if (this._dialog) { this._dialog.view = "search"; this._dialog.form = null; } else this._dialog = { view: "search", slot: null };
    this._render();
    if (s.stale) { s.stale = false; s.res = null; s.text = null; this._typed(true); } // other services than last time
    else if (!s.res) this.shadowRoot.getElementById("q").focus({ preventScroll: true }); // not over the results of last time
  }
  // ---- connecting music services for the search (administrators) ----
  async _openServices() {
    const d = this._dialog;
    Object.assign(d, { view: "services", services: null, note: null, busy: null, ask: null, urls: {} });
    this._render();
    await this._login("status");
  }
  async _login(action, service, quiet) {
    const d = this._dialog;
    if (d?.view !== "services" || d.busy) return;
    Object.assign(d, { busy: { action, service }, ask: null });
    if (!quiet) { d.note = null; this._render(); }
    let r = null, error = null;
    try { r = await this._ws("login", { action, ...(service ? { service } : {}) }); } catch (e) { error = e.message || String(e); }
    d.busy = null;
    if (r && (r.done || action === "disconnect")) {
      this._search.stale = true;
      const gone = this._search.res?.logins, name = r.services.find((x) => x.id === service)?.name;
      if (gone && name) delete gone[name]; // no longer expired
    }
    if (this._dialog !== d || d.view !== "services") return;
    if (error) { d.note = { service, error: true, text: error }; delete d.urls[service]; d.services?.forEach((x) => { if (x.id === service) x.pending = false; }); }
    if (r) {
      d.services = r.services;
      if (r.url) d.urls[service] = r.url;
      if (r.done) { delete d.urls[service]; d.note = { service, text: "Done. It is searched from now on." }; }
      else if (action === "finish" && !quiet) d.note = { service, error: true, text: "Not confirmed yet. Finish on the service's page first." };
    }
    this._render();
  }
  // Back from the service's page: see by ourselves whether it worked.
  _backFromLogin() {
    const d = this._dialog, x = d?.view === "services" && !document.hidden && d.services?.find((y) => y.pending && d.urls[y.id]);
    if (x) this._login("finish", x.id, true);
  }
  _servicesHtml() {
    const d = this._dialog, old = this._search?.res?.logins || {};
    if (!d.services) return d.note ? `<div class="msg err">${esc(d.note.text)}</div>` : `<div class="sec"><div class="bar"></div></div>`;
    return `<div class="sec"><div class="hint">Radio stations are always searched. Connect a service to find its playlists, tracks and albums too. It must also be added in the Sonos app, because that is what plays the music. Everyone who uses this card searches the same services.</div></div>
      ${d.services.map((x) => {
        const busy = d.busy?.service === x.id, off = d.busy ? "disabled" : "", expired = x.on && old[x.name] === "expired", url = d.urls[x.id], b = (what, text, pri) => `<button class="b ${pri ? "pri" : ""}" data-login="${what}" data-s="${x.id}" ${off}>${text}</button>`;
        return `<div class="sec"><div class="sv"><b>${esc(x.name)}</b><span class="${expired ? "err" : ""}">${expired ? "Login no longer works" : x.login === false ? (x.on ? "On" : "Off") : x.on ? "Connected" : "Not connected"}</span></div>
          ${busy ? `<div class="bar"></div>` : ""}
          ${x.login === false && !x.on ? `<div class="hint">No login needed for searching.</div>` : ""}
          ${x.pending ? `${url ? `<div>1. Log in and agree on the service's own page.</div><div class="btns"><a class="b pri" target="_blank" rel="noopener noreferrer" href="${esc(url)}">Open ${esc(x.name)}</a></div>` : ""}
            <div>${url ? "2. Come back here." : "Have you finished on the service's page?"}</div>
            <div class="btns">${b("finish", "I have logged in", !url)}${b("begin", "Start again")}</div>`
          : d.ask === x.id ? `<div>Stop searching ${esc(x.name)}? Your buttons keep working.</div><div class="btns">${b("disconnect", x.login === false ? "Turn off" : "Disconnect", true)}<button class="b" data-ask="">Cancel</button></div>`
          : `<div class="btns">${!x.on || expired ? b("begin", x.login === false ? "Turn on" : x.on ? "Connect again" : "Connect", true) : ""}${x.on ? `<button class="b" data-ask="${x.id}" ${off}>${x.login === false ? "Turn off" : "Disconnect"}</button>` : ""}</div>`}
          ${d.note?.service === x.id ? `<div class="${d.note.error ? "err" : "good"}" role="status">${esc(d.note.text)}</div>` : ""}</div>`;
      }).join("")}`;
  }
  _typed(now) {
    const s = this._search, text = s.q.trim();
    if (text === s.text && !s.error) { if (now && s.timer) this._runSearch(); return; }
    clearTimeout(s.timer);
    s.timer = null;
    s.n++; // forget what is on its way
    s.text = text; s.error = null;
    s.loading = text.length > 1;
    if (!s.loading) s.res = null;
    this._drawFound();
    if (s.loading) { if (now) this._runSearch(); else s.timer = setTimeout(() => this._runSearch(), 350); }
  }
  async _runSearch() {
    const s = this._search, n = ++s.n;
    clearTimeout(s.timer);
    s.timer = null;
    let res = null, error = null;
    try { res = await this._ws("search", { text: s.text }); } catch (e) { error = e.message || String(e); }
    if (n !== s.n) return; // more was typed
    Object.assign(s, { res, error, loading: false });
    this._drawFound(true);
  }
  // Only the results are drawn again, so typing isn't disturbed.
  _drawFound(top) {
    const el = this.shadowRoot.getElementById("found");
    if (!el) return;
    el.innerHTML = this._foundHtml();
    this.shadowRoot.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", c.dataset.f === this._search.filter));
    if (top) this.shadowRoot.querySelector(".dl").scrollTop = 0;
    this._bindFound();
  }
  _searchHtml() {
    const s = this._search;
    return `<div class="sf"><input type="search" id="q" maxlength="100" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" placeholder="Playlists, tracks, albums, stations" aria-label="Search music" value="${esc(s.q)}">
      <div class="chips">${[["all", "All"], ...Object.entries(FOUND).map(([k, [name]]) => [k, name])].map(([k, name]) => `<button class="chip" data-f="${k}" aria-pressed="${s.filter === k}">${name}</button>`).join("")}</div></div>
      <div id="found" aria-live="polite">${this._foundHtml()}</div>`;
  }
  _foundHtml() {
    const s = this._search, r = s.res, d = this._dialog, bar = s.loading ? `<div class="bar"></div>` : `<div class="nobar"></div>`;
    if (s.error) return `${bar}<div class="msg err">Couldn't search: ${esc(s.error)}</div>`;
    if (!r) return `${bar}${s.loading ? "" : `<div class="msg">${d.slot ? "Tap what you want on the button." : `Tap a result to play it.${this._canEdit ? " Hold it, or tap +, to put it on a button." : ""}`}</div>`}`;
    const row = (it) => `<div class="sr"><button class="go" data-r="${r.items.indexOf(it)}"><span class="th">${icon(FOUND[it.type][1], 22)}${it.thumb ? `<img src="${esc(it.thumb)}" alt="" loading="lazy">` : ""}</span>
      <span class="tn"><b>${esc(it.title)}</b><small>${esc([it.sub, it.by].filter((x, i, a) => x && a.indexOf(x) === i).join(" · "))}</small></span></button>
      ${d.slot || !this._canEdit ? "" : `<button class="ib" data-add="${r.items.indexOf(it)}" title="Put on a button" aria-label="Put ${esc(it.title)} on a button">${icon(ICONS.plus, 22)}</button>`}</div>`;
    const groups = Object.entries(FOUND).map(([k, [name]]) => {
      const all = r.items.filter((x) => x.type === k), some = s.filter === "all" ? all.slice(0, 4) : all;
      if (!all.length || !["all", k].includes(s.filter)) return "";
      return `<div class="gh"><b>${name}</b>${some.length < all.length ? `<button class="more" data-f="${k}">Show all</button>` : ""}</div>${some.map(row).join("")}`;
    }).join("");
    const admin = this._hass.user?.is_admin;
    const logins = Object.entries(r.logins || {}), gone = logins.filter(([, x]) => x === "expired").map(([n]) => n);
    const hint = gone.length ? `The login for ${gone.join(" and ")} no longer works. ${admin ? "Connect" : "An administrator can connect"} it again.`
      : logins.length && logins.every(([, x]) => x === "off") ? `Only radio stations are searched. ${admin ? "Connect" : "An administrator can connect"} ${logins.map(([n]) => n).join(" or ")} to find playlists, tracks and albums too.` : "";
    return `${bar}${groups || `<div class="msg">Nothing found.</div>`}${hint ? `<div class="msg">${esc(hint)}${admin ? `<div><button class="b pri" id="toserv">Music services</button></div>` : ""}</div>` : ""}${r.failed.length ? `<div class="msg">No answer from ${esc(r.failed.join(", "))}.</div>` : ""}`;
  }
  _bindFound() {
    const r = this.shadowRoot, s = this._search;
    r.querySelectorAll("[data-f]").forEach((el) => (el.onclick = () => { s.filter = el.dataset.f; this._drawFound(true); }));
    const serv = r.getElementById("toserv");
    if (serv) serv.onclick = () => this._openServices();
    r.querySelectorAll("[data-add]").forEach((el) => (el.onclick = () => this._chooseSlot(s.res.items[+el.dataset.add])));
    r.querySelectorAll(".sr img").forEach((im) => (im.onerror = () => im.remove()));
    r.querySelectorAll("[data-r]").forEach((el) => {
      const it = s.res.items[+el.dataset.r];
      let timer = null, held = false;
      const end = () => clearTimeout(timer);
      const hold = () => { end(); if (held || this._dialog?.view !== "search" || this._dialog.slot) return; held = true; this._chooseSlot(it); };
      el.onpointerdown = (e) => { held = false; end(); if (!e.button) timer = setTimeout(hold, LONG_MS); };
      el.onpointerup = el.onpointerleave = el.onpointercancel = end;
      el.oncontextmenu = (e) => { e.preventDefault(); hold(); };
      el.onclick = () => { end(); if (!held) this._takeFound(it); };
    });
  }
  // Tapped: play it, or put it on the button this search is for.
  _takeFound(it) {
    if (this._dialog.slot) { this._saveFound(it, "search"); return; }
    if (this._start) return;
    this._dialog = null;
    this._play({ ...it, shuffle: false, repeat: false }, ""); // in its own order and once, as in the Sonos app
  }
  _saveFound(it, from) { this._openCapture(it.kind === "link" ? "link" : "station", it.id, from); }
  _chooseSlot(it) {
    this._dialog = this._canEdit ? { view: "slot", slot: null, item: it } : { view: "locked" };
    this._render();
  }
  _slotHtml() {
    return `<div class="sec"><div>Which button should play <b>${esc(this._dialog.item.title)}</b>?</div>
      <div class="gp">${this._buttons.map((b) => `<button class="slot ${this._look(b.p, b)}" data-to="${b.id}" aria-label="${esc(b.p ? `Replace ${b.p.title}` : "Empty button")}" style="${Object.entries(pos(b)).map(([k, v]) => `${k}:${v}`).join(";")}">${b.p ? this._face(b.p) : icon(ICONS.plus, 28)}</button>`).join("")}</div>
      <div class="hint">It replaces what is on the button. You can change name and picture before it is saved.</div></div>`;
  }

  // ---- the tracks in the queue ----
  async _openQueue() {
    this._dialog = { view: "queue", tracks: null, want: null };
    this._render();
    await this._loadQueue();
    this.shadowRoot.querySelector(".tr.cur")?.scrollIntoView({ block: "center" });
  }
  async _loadQueue() {
    const d = this._dialog, n = (d.n = (d.n || 0) + 1);
    d.size = this._state?.attributes.queue_size;
    let tracks = null, err = null;
    d.shuffle = this._state?.attributes.shuffle;
    try { tracks = await this._ws("queue", { hidden: true }); } catch (e) { err = e.message || String(e); }
    if (this._dialog !== d || n !== d.n) return;
    if (this._drag || d.busyEdit) { d.again = true; return; } // not under the finger
    d.again = false;
    if (tracks) { d.tracks = tracks; d.at = null; d.menu = null; }
    if (err) d.error = err;
    this._redraw();
  }
  // Reads the list again when it no longer fits what the speaker says.
  _checkQueue() {
    const d = this._dialog, a = this._state?.attributes;
    if (d?.view !== "queue" || !d.tracks || !a?.queue_size || d.busyEdit) return;
    if (d.at && d.at.was !== a.queue_position) d.at = null; // Home Assistant has noticed
    const t = d.tracks[this._curTrack()], other = !!a.media_title && t?.title !== a.media_title;
    if (a.queue_size === d.size && a.shuffle === d.shuffle && !(other && d.seen !== a.media_title)) return;
    d.seen = a.media_title;
    this._loadQueue();
  }
  async _jump(i) {
    const d = this._dialog, player = this._player;
    if (d.tracks[i].hidden || this._start) return;
    d.want = i; d.error = null;
    this._render();
    try {
      this._unmute(this._group());
      const place = d.tracks.slice(0, i).filter((t) => !t.hidden).length;
      const at = await this._ws("jump", { index: place, uri: d.tracks[i].uri });
      if (at !== place) await this._loadQueue(); // it had moved
      d.want = this._rowOf(at);
      for (let k = 0; k < 50 && this._dialog === d && !(this._state?.state === "playing" && this._state.attributes.queue_position === at + 1); k++) await new Promise((ok) => setTimeout(ok, 200));
    } catch (e) { d.error = e.message || String(e); if (this._dialog === d) this._loadQueue(); }
    if (this._dialog !== d || player !== this._player) return;
    d.want = null;
    this._redraw();
  }
  // The line of a track, from its place in the queue. Hidden tracks are in the list, but not in the queue.
  _rowOf(place) { let n = -1; return this._dialog.tracks.findIndex((t) => !t.hidden && ++n === place); }
  // The line of the track that plays. Right after a change here, Home Assistant still gives the old place.
  _curTrack() { const at = this._dialog.at, p = this._state?.attributes.queue_position || 0; return this._dialog.tracks ? this._rowOf(at && at.was === p ? at.now : p - 1) : -1; }
  // Changes the queue: move (to a place), next, hide, unhide or delete. Shown at once, then as the speaker says it is.
  async _editQueue(action, i, to) {
    const d = this._dialog, cur = this._curTrack(), t = d.tracks?.[i];
    if (!t || d.busyEdit || this._start) return;
    d.menu = null; d.error = d.hint = null;
    const list = d.tracks.slice(), playing = list[cur];
    list.splice(i, 1);
    if (action === "hide" || action === "unhide") list.splice(i, 0, { ...t, hidden: action === "hide" });
    else if (action !== "delete") list.splice(action === "move" ? to : cur - (i < cur) + (action === "next"), 0, t);
    const place = (l) => { const now = l.filter((x) => !x.hidden).indexOf(playing); d.at = now < 0 ? null : { was: this._state.attributes.queue_position, now }; };
    d.tracks = list;
    place(list);
    d.size = list.filter((x) => !x.hidden).length;
    d.busyEdit = true;
    this._render();
    let r = null;
    try { r = await this._ws("edit", { action, index: i, uri: t.uri, hidden: true, ...(action === "move" ? { to } : {}) }); } catch (e) { d.error = e.message || String(e); }
    d.busyEdit = false;
    this._aheadKey = null; // another track may be the next one
    if (this._dialog !== d) return;
    if (r?.problem) d.error = r.problem;
    else if (r && !r.kept && ["delete", "hide", "unhide"].includes(action)) d.hint = "This only counts until the playlist is started again.";
    this._refreshActive(); // it may be unsaved now
    if (!r || r.tracks.length !== list.length || r.tracks.some((x, k) => x.uri !== list[k].uri || !x.hidden !== !list[k].hidden)) await this._loadQueue();
    else this._redraw();
  }
  _openTrackMenu(i, el) {
    const d = this._dialog, b = el.getBoundingClientRect(), up = b.bottom + 200 > innerHeight;
    d.menu = { i, css: `right:${Math.round(document.documentElement.clientWidth - b.right + 4)}px;${up ? `bottom:${Math.round(innerHeight - b.top)}px` : `top:${Math.round(b.bottom)}px`}` };
    this._render();
    this.shadowRoot.querySelector(".tmn button:not(:disabled)")?.focus({ preventScroll: true });
  }
  _closeTrackMenu() {
    const i = this._dialog.menu?.i;
    this._dialog.menu = null;
    this._render();
    this.shadowRoot.querySelector(`[data-tm="${i}"]`)?.focus({ preventScroll: true });
  }
  _trackMenuHtml() {
    const d = this._dialog, i = d.menu?.i;
    if (d.view !== "queue" || !d.menu || !d.tracks?.[i]) return "";
    const cur = this._curTrack(), hid = d.tracks[i].hidden;
    const item = (act, text, off) => `<button class="${act === "delete" ? "red" : ""}" role="menuitem" data-act="${act}" ${off ? "disabled" : ""}>${text}</button>`;
    return `<div class="tmb" id="tmb"></div><div class="tmn" role="menu" tabindex="-1" aria-label="${esc(d.tracks[i].title)}" style="${d.menu.css}">${item("play", "Play", hid)}${item("next", "Play next", hid || cur < 0 || i === cur || i === cur + 1)}${hid ? item("unhide", "Unhide track") : item("hide", "Hide track", d.tracks.filter((t) => !t.hidden).length < 2)}${item("delete", "Delete")}</div>`;
  }
  // Drag a track to another place; the others make room. By its number at once, with a mouse
  // anywhere, and with a finger elsewhere after holding it, as the list must be able to scroll.
  _bindQueue() {
    const r = this.shadowRoot, d = this._dialog, box = r.querySelector(".trl"), view = r.querySelector(".dl");
    r.querySelectorAll("[data-tm]").forEach((el) => (el.onclick = () => this._openTrackMenu(+el.dataset.tm, el)));
    r.querySelectorAll("[data-act]").forEach((el) => (el.onclick = () => {
      const act = el.dataset.act, i = d.menu.i;
      if (act === "play") { d.menu = null; this._jump(i); }
      else this._editQueue(act, i);
    }));
    const tmb = r.getElementById("tmb");
    if (tmb) tmb.onclick = () => this._closeTrackMenu();
    if (!box) return;
    const rows = [...box.children];
    let drag = null;
    box.oncontextmenu = (e) => { if (drag) e.preventDefault(); };
    box.addEventListener("touchmove", (e) => { if (drag?.on) e.preventDefault(); }, { passive: false }); // or the list would scroll
    box.onkeydown = (e) => { // with the keyboard: Alt and the arrows
      const row = e.target.closest(".trw"), i = rows.indexOf(row), to = i + ({ ArrowUp: -1, ArrowDown: 1 }[e.key] || 0);
      if (!e.altKey || to === i || i < 0 || to < 0 || to >= rows.length) return;
      e.preventDefault();
      if (d.busyEdit || this._drag) return;
      this._editQueue("move", i, to);
      this.shadowRoot.querySelector(`.dlg [data-tr="${to}"]`)?.focus();
    };
    box.onpointerdown = (e) => {
      const row = e.target.closest(".trw");
      if (!row || e.button || drag || d.want !== null || d.busyEdit || e.target.closest("[data-tm]")) return;
      const i = rows.indexOf(row), quick = e.pointerType === "mouse" || !!e.target.closest(".no"), h = row.offsetHeight, top = view.scrollTop;
      let to = i, y = e.clientY, timer = null, frame = 0;
      this._pressing = true;
      const show = () => {
        const dy = y - e.clientY + view.scrollTop - top;
        row.style.transform = `translateY(${clamp(dy, -i * h, (rows.length - 1 - i) * h)}px)`;
        const at = clamp(i + Math.round(dy / h), 0, rows.length - 1);
        if (at === to) return;
        to = at;
        rows.forEach((x, k) => { if (x !== row) x.style.transform = k > i && k <= to ? `translateY(${-h}px)` : k < i && k >= to ? `translateY(${h}px)` : ""; });
      };
      const scroll = () => { // near the edges the list moves along
        const b = view.getBoundingClientRect(), by = y < b.top + 50 ? y - b.top - 50 : y > b.bottom - 50 ? y - b.bottom + 50 : 0;
        if (by) { view.scrollTop += clamp(by / 4, -14, 14); show(); }
        frame = requestAnimationFrame(scroll);
      };
      const start = () => {
        clearTimeout(timer);
        drag.on = this._drag = true;
        try { box.setPointerCapture(e.pointerId); } catch (_) {}
        box.classList.add("dragging");
        row.classList.add("held");
        if (!quick) navigator.vibrate?.(15);
        frame = requestAnimationFrame(scroll);
      };
      const move = (m) => {
        if (m.pointerId !== e.pointerId) return;
        y = m.clientY;
        if (drag.on) show();
        else if (Math.hypot(m.clientX - e.clientX, y - e.clientY) > (quick ? 4 : 10)) { if (quick) { start(); show(); } else end(m, false); }
      };
      const end = (m, keep) => {
        if (m.pointerId !== e.pointerId) return;
        const on = drag.on;
        clearTimeout(timer);
        cancelAnimationFrame(frame);
        ["pointermove", "pointerup", "pointercancel"].forEach((n, k) => window.removeEventListener(n, [move, up, off][k]));
        drag = null;
        this._pressing = false;
        if (on) {
          this._drag = false;
          d.noClick = Date.now() + 300; // letting go isn't a tap
          if (keep && to !== i && this._dialog === d) { this._editQueue("move", i, to); return; }
          if (this._dialog === d) this._render();
        } else if (!this._shown) this._redraw();
        if (d.again && this._dialog === d) this._loadQueue();
      };
      const up = (m) => end(m, true), off = (m) => end(m, false);
      drag = { on: false };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", off);
      if (!quick) timer = setTimeout(start, 350);
    };
  }
  _queueHtml() {
    const d = this._dialog, cur = d.tracks ? this._curTrack() : -1;
    let no = 0;
    return `${d.error ? `<div class="msg err">${esc(d.error)}</div>` : ""}${d.hint ? `<div class="msg" role="status">${esc(d.hint)}</div>` : ""}${!d.tracks ? (d.error ? "" : `<div class="sec"><div class="bar"></div></div>`)
      : !d.tracks.length ? `<div class="msg">The queue is empty.</div>`
      : `<div class="trl">${d.tracks.map((t, i) => `<div class="trw"><button class="tr ${i === cur ? "cur" : ""} ${t.hidden ? "hid" : ""}" data-tr="${i}" ${d.want === null ? "" : "disabled"} ${i === cur ? 'aria-current="true"' : ""} ${t.hidden ? 'aria-disabled="true"' : ""}>
        <span class="no">${t.hidden ? `<i role="img" aria-label="Hidden"></i>` : ++no}</span><span class="th">${icon(ICONS.music, 20)}${this._thumbs?.[t.uri] ? `<img src="${esc(this._thumbs[t.uri])}" alt="">` : ""}</span>
        <span class="tn"><b>${esc(t.title || "Unknown track")}</b><small>${esc(t.artist)}</small></span>
        ${d.want === i ? `<i class="sm"></i>` : i === cur ? `<div class="on">${this._state.state === "playing" ? BARS : icon(ICONS.pause, 18)}</div>` : ""}</button><button class="ib" data-tm="${i}" aria-haspopup="menu" aria-label="More for ${esc(t.title || "this track")}" ${d.want === null ? "" : "disabled"}>${icon(ICONS.dots, 22)}</button></div>`).join("")}</div>`}`;
  }

  // Covers are fetched for the rows in view only, a few at a time.
  _watchThumbs() {
    this._seen?.disconnect();
    const d = this._dialog;
    if (d?.view !== "queue" || !d.tracks) return;
    const all = (this._thumbs = this._thumbs || {}), view = (d.inView = new Set());
    this._seen = new IntersectionObserver((list) => {
      list.forEach((x) => { const u = d.tracks[+x.target.dataset.tr]?.uri; if (x.isIntersecting) view.add(u); else view.delete(u); });
      clearTimeout(d.thumbT);
      d.thumbT = setTimeout(() => this._loadThumbs(d), 100); // not while scrolling fast
    }, { root: this.shadowRoot.querySelector(".dl"), rootMargin: "150px" });
    this.shadowRoot.querySelectorAll("[data-tr]").forEach((el) => { if (!(d.tracks[+el.dataset.tr].uri in all)) this._seen.observe(el); });
  }
  async _loadThumbs(d) {
    if (d.busy) return;
    d.busy = true;
    while (this._dialog === d) {
      const uris = [...d.inView].filter((u) => u && !(u in this._thumbs)).slice(0, 8);
      if (!uris.length) break;
      let got = {};
      try { got = await this._ws("covers", { uris }); } catch (_) {} // the icon stays
      uris.forEach((u) => (this._thumbs[u] = got[u] || ""));
      if (this._dialog !== d) break;
      this.shadowRoot.querySelectorAll("[data-tr]").forEach((el) => {
        const u = d.tracks[+el.dataset.tr]?.uri, th = el.querySelector(".th");
        if (!got[u] || !uris.includes(u) || th.querySelector("img")) return;
        const im = document.createElement("img");
        im.alt = ""; im.src = got[u]; im.onerror = () => im.remove();
        th.appendChild(im);
      });
    }
    d.busy = false;
  }

  // The radio service knows more about the program than Home Assistant does. Asked for a new
  // station, and again when the program may have changed.
  async _checkAbout() {
    const s = this._state, at = s?.attributes, b = this._about;
    if (this._isTile || document.hidden || s?.state !== "playing" || !at.media_channel) return;
    const key = [this._player, this._source].join("|"), same = b?.key === key;
    if (same && Date.now() < b.next) return;
    const w = (this._about = { key, data: same ? b.data : null, next: Date.now() + 300000 });
    let r = {};
    try { r = (await this._ws("about")) || {}; } catch (_) {}
    if (this._about !== w) return;
    w.next = Date.now() + (r.again || 300) * 1000;
    const data = r.show || r.text ? { show: r.show || "", text: r.text || "" } : null;
    if (JSON.stringify(data) === JSON.stringify(w.data)) return;
    w.data = data;
    this._redraw();
  }
  // What plays, as shown on the card.
  _track() {
    const s = this._state, at = s.attributes, live = ["playing", "paused"].includes(s.state), start = this._start, active = this._activeButton();
    // Sonos writes a comma in a program's name as "\,"; Home Assistant cuts at the comma and keeps the backslash.
    const radio = !!at.media_channel, title = /^ZPSTR_/.test(at.media_title || "") ? "" : (at.media_title || station(at.media_channel)).replace(radio ? /\\+\s*$/ : "", "");
    // DR sends "/ Artist - Title"; Home Assistant splits it but keeps the slash.
    const artist = (at.media_artist || "").replace(/^\s*\/\s*/, "");
    const about = radio && this._about?.key === [this._player, this._source].join("|") ? this._about.data : null;
    if (about) {
      const ch = station(at.media_channel), raw = at.media_title || "", { show, text } = about;
      // Without a song Home Assistant gives the station or the program as the title.
      const song = raw && ![at.media_channel, ch].includes(raw) && !(show && raw.toLowerCase().endsWith(show.toLowerCase()));
      return { ...this._pics(live, radio, start, active), live, radio, from: song && show && show !== ch ? `${ch} • ${show}` : ch, title: song ? title : show || ch, artist: song ? artist : text || artist, text: song ? text : "" };
    }
    const from = radio ? (station(at.media_channel) === title ? "" : station(at.media_channel))
      : active?.p.title || (this._active?.id && isListId(this._active.id) && this._active.title) || listName(at.media_playlist);
    return { ...this._pics(live, radio, start, active), live, radio, title, artist, from, text: "" };
  }
  _pics(live, radio, start, active) {
    const at = this._state.attributes;
    const cover = !live ? "" : this._cover(!at.entity_picture ? "" : at.entity_picture.startsWith("/") ? this._hass.hassUrl(at.entity_picture) : at.entity_picture, !radio);
    // Without a picture of its own (radio, often), use the one on the button.
    const own = live ? (start ? this._p(start.slot) : active?.p)?.img : null;
    return { cover, own };
  }
  // The last cover stays until the next one is loaded. Between two tracks Home Assistant may have
  // none for a moment; without this the button's picture would flash by.
  _cover(url, hold) {
    const c = (this._pic = this._pic || { want: null, shown: "" });
    const id = trackKey(this._state.attributes.media_content_id), next = hold && c.id !== id && this._ahead?.[id];
    if (next?.ready) { // read in advance
      clearTimeout(c.timer);
      Object.assign(c, { id, shown: next.url, want: url });
      return c.shown;
    }
    if (url === c.want) return c.shown;
    c.want = url;
    clearTimeout(c.timer);
    const none = () => { if (c.want === url && c.shown && !this._rescue() && this._pic === c) { c.shown = ""; this._redraw(); } };
    const fail = () => { c.bad = url; if (hold && this._rescue()) return; if (hold) c.timer = setTimeout(none, 3000); else none(); };
    if (url) {
      const i = (c.img = new Image());
      i.onload = () => { if (c.want === url && this._pic === c) { c.shown = url; c.id = id; this._redraw(); } };
      i.onerror = () => { if (c.want === url) fail(); };
      i.src = url;
    } else if (hold) fail(); else c.shown = "";
    return c.shown;
  }
  // Home Assistant has no cover for this track (always so with YouSee Musik): use what was read in advance.
  _rescue() {
    const c = this._pic, id = trackKey(this._state?.attributes.media_content_id), x = this._ahead?.[id];
    if (!c || c.want !== c.bad || !x?.ready) return false;
    clearTimeout(c.timer);
    if (c.shown !== x.url) { Object.assign(c, { shown: x.url, id }); setTimeout(() => this._redraw()); } // may be in the middle of drawing
    return true;
  }
  // Seconds into the track now. After moving the slider that counts until Home Assistant reports again.
  _position() {
    const s = this._state, at = s?.attributes, total = at?.media_duration;
    if (!(total > 0) || at.media_position == null || at.media_channel) return null;
    const now = Date.now(), stamp = at.media_position_updated_at, w = this._sought;
    const mine = w && w.stamp === stamp && w.id === at.media_content_id;
    const from = mine ? w.at : new Date(stamp || now).getTime();
    return clamp((mine ? w.value : at.media_position) + (s.state === "playing" ? (now - from) / 1000 : 0), 0, total);
  }
  _seek(value) {
    const at = this._state.attributes, w = (this._sought = { value, at: Date.now(), stamp: at.media_position_updated_at, id: at.media_content_id });
    Promise.resolve(this._hass.callService("media_player", "media_seek", { entity_id: this._player, seek_position: value }))
      .catch(() => { if (this._sought === w) { this._sought = null; this._redraw(); } });
  }
  _seekHtml() {
    const now = this._start ? null : this._position(), total = Math.round(this._state.attributes.media_duration);
    return now === null ? "" : `<input class="rng seek" id="seek" type="range" min="0" max="${total}" value="${Math.round(now)}" style="--v:${(now / total) * 100}%" aria-label="Position in the track" aria-valuetext="${clock(now)} of ${clock(total)}">`;
  }
  // Moves the slider along without drawing the card again.
  _tick() {
    const el = this.shadowRoot.getElementById("seek"), now = el && !this._drag && this._state?.state === "playing" ? this._position() : null;
    if (now === null) return;
    el.value = now;
    el.style.setProperty("--v", (now / el.max) * 100 + "%");
    el.setAttribute("aria-valuetext", `${clock(now)} of ${clock(+el.max)}`);
  }

  // The speaker is slow at serving covers, so those around the current track are fetched in advance.
  _readAhead() {
    const s = this._state, a = s?.attributes;
    if (!a || document.hidden || this._start || !["playing", "paused"].includes(s.state) || a.media_channel || !(a.queue_position > 0) || !(a.queue_size > 0)) return;
    if (this._isTile && !this._config.cover) return;
    const key = [this._player, a.media_content_id, a.queue_position, a.queue_size].join("|");
    if (key === this._aheadKey) return;
    this._aheadKey = key;
    clearTimeout(this._aheadT);
    this._aheadT = setTimeout(async () => { // not in the middle of a change
      let got = null;
      try { got = await this._ws("ahead", { position: a.queue_position }); } catch (_) {} // then as without it
      if (key !== this._aheadKey) return;
      if (!got) { this._aheadKey = null; return; }
      const old = this._ahead || {};
      this._ahead = {};
      got.forEach(({ uri, cover }) => {
        const k = trackKey(uri);
        if (old[k]?.url === cover) { this._ahead[k] = old[k]; return; }
        const x = (this._ahead[k] = { url: cover, img: new Image(), ready: false });
        x.img.onload = () => { x.ready = true; if (k === trackKey(this._state?.attributes.media_content_id)) this._rescue(); };
        x.img.src = cover;
      });
      // Asked too early, or the service didn't answer: a few more times while there is no cover.
      const t = this._aheadTry?.key === key ? this._aheadTry : (this._aheadTry = { key, n: 0 });
      if (!this._ahead[trackKey(a.media_content_id)] && !this._pic?.shown && t.n++ < 4)
        this._aheadT = setTimeout(() => { if (key === this._aheadKey) this._aheadKey = null; }, 3000 * t.n);
    }, this._pic?.shown ? 1500 : 300);
  }
  // Muted elsewhere: whatever is done here to hear something also unmutes.
  _unmute(entities) {
    entities.filter((e) => this._hass.states[e]?.attributes.is_volume_muted).forEach((e) =>
      Promise.resolve(this._hass.callService("media_player", "volume_mute", { entity_id: e, is_volume_muted: false })).catch(() => {}));
  }
  _setView(view) {
    const d = this._dialog;
    d.view = view; d.form = null;
    this._render();
    if (view === "browse") { d.stack = []; this._browse(); }
    if (view === "library") this._loadLibrary();
    if (view === "slot") d.slot = null;
  }
  async _browse() {
    const d = this._dialog;
    const top = d.stack[d.stack.length - 1];
    const seq = (d.seq = (d.seq || 0) + 1);
    d.loading = true; d.error = null;
    this._render();
    let items = [], error = null;
    try {
      const msg = { type: "media_player/browse_media", entity_id: this._player };
      if (top) { msg.media_content_id = top.id; msg.media_content_type = top.type; }
      items = (await this._hass.callWS(msg)).children || [];
      // Favorites have their own page; hide what can't hold music for Sonos.
      if (!top) items = items.filter((x) => x.media_content_type !== "favorites" && !NO_MUSIC.test(x.media_content_id));
    } catch (e) { error = e.message || String(e); }
    if (this._dialog !== d || d.seq !== seq) return; // closed, or another folder was opened
    d.items = items; d.error = error; d.loading = false;
    this._render();
    items.forEach((it, i) => this._thumb(it, i));
  }
  async _thumb(it, i) {
    if (!it.thumbnail) return;
    it._img = await this._signed(it.thumbnail);
    if (!it._img || this._dialog?.items[i] !== it) return;
    // Swap just this picture; a full render per thumbnail is slow.
    const th = this.shadowRoot.querySelector(`.row[data-k="${i}"] .th`);
    if (!th) return;
    const img = document.createElement("img");
    img.className = "th"; img.alt = ""; img.src = it._img;
    th.replaceWith(img);
  }
  async _toData(url, { size = 300, force = false } = {}) {
    if (!url) return null;
    if (url.startsWith("data:") && !force) return url; // already one of our small copies
    try {
      const load = (cors) => new Promise((res, rej) => { const i = new Image(); if (cors) i.crossOrigin = "anonymous"; i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const own = url.startsWith("data:") || new URL(url, location.href).origin === new URL(this._hass.hassUrl("/"), location.href).origin;
      let img;
      try { img = await load(true); } catch (e) {
        if (own) throw e;
        await load(false); // it shows, but the site doesn't allow copying: link to it instead
        return url;
      }
      const k = Math.min(1, size / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const g = c.getContext("2d");
      g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); // JPEG has no transparency
      g.drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", 0.8);
    } catch (_) { return null; }
  }
  async _choose(d, p) {
    if (p?.img) p = { ...p, img: await this._toData(p.img) };
    if (this._dialog !== d) return; // closed meanwhile
    this._dialog = null;
    await this._store(d.slot, p);
  }
  // Capture: load name and picture first; nothing is stored until Save.
  // Back to the picture it had first; favorites and Spotify links can fetch theirs again.
  async _originalPicture() {
    const d = this._dialog, f = d.form;
    f.error = null;
    if (!f.orig) {
      f.picking = true; f.progress = 0;
      this._render();
      try { f.orig = (await this._formWs(f, "preview", { kind: "link", ref: spotifyLink(f.source?.ref) })).image; }
      catch (e) { f.error = e.message || String(e); }
      f.picking = false;
    }
    if (f.orig) { f.img = f.orig; f.arts = []; }
    if (this._dialog === d && d.form === f) this._render();
  }
  // Also used for library picks: ref is then the favorite, playlist or link.
  async _openCapture(kind, ref = "", from = "menu") {
    const d = this._dialog, a = this._state.attributes;
    if (kind === "playlist" && !ref && this._active?.draft) { await this._openDraft(this._active.draft, from); return; } // with its original and changes
    const f = (d.form = { kind, from, pick: !!ref, loading: true, name: "", showname: true, shuffle: true, repeat: true, gfx: true });
    d.view = "form";
    this._render();
    const active = this._activeButton()?.p;
    const hint = kind === "playlist" ? a.media_playlist || active?.title : kind === "track" ? a.media_title : a.media_channel || a.source;
    try {
      f.data = await this._formWs(f, "preview", { kind, name: hint || "", ref });
      f.kind = f.data.kind;
      f.name = f.data.title;
      f.arts = f.data.arts;
      f.orig = f.img = f.data.image;
      if (ref) f.source = { kind: f.kind, ref: f.data.uri, meta: f.data.meta || "" };
    } catch (e) { f.error = e.message || String(e); }
    f.loading = false;
    if (this._dialog === d && d.form === f) this._render();
  }
  // Whether the button follows the original playlist, and the changes made to it.
  _listWs(f, action) { return this._ws("list", { action, preset_id: f.source.ref, list: f.key || "", kind: f.source.kind, meta: f.source.meta, name: f.name.trim() }); }
  _changesText(x) {
    const n = (k, what) => x[k] ? `${x[k]} ${x[k] === 1 ? "track" : "tracks"} ${what}` : "";
    const text = [x.moved ? "order changed" : "", n("deleted", "deleted"), n("hidden", "hidden")].filter(Boolean).join(", ");
    return text && text[0].toUpperCase() + text.slice(1);
  }
  async _undoChanges() {
    const d = this._dialog, f = d.form;
    f.busyUndo = true; f.error = null;
    this._render();
    try { f.list = await this._listWs(f, "undo"); f.undone = true; } catch (e) { f.error = "Couldn't undo: " + (e.message || e); }
    f.busyUndo = f.askUndo = false;
    if (this._dialog === d && d.form === f) this._render();
  }
  async _openEdit() {
    const d = this._dialog, p = this._p(d.slot), kind = kindOf(p);
    if (this._jobs?.[p.list || p.id]) { this._showCopying(p, d.slot); return; }
    const f = (d.form = { edit: true, from: "menu", kind, id: p.id, name: p.title, img: p.img, orig: p.orig || p.img, sub: p.sub,
      shuffle: p.shuffle !== false, repeat: p.repeat !== false, gfx: p.gfx !== false, showname: p.showname !== false,
      source: { kind, ref: p.id, meta: p.meta || "" } });
    d.view = "form";
    if (isList(kind, p.id)) {
      f.own = !!p.own || (kind === "playlist" && p.id.startsWith("HA: ")); // ours, so nobody else changes it
      f.key = p.list;
      this._listWs(f, "get").then((x) => { // without that part until it is known
        f.list = x; f.live = x.live && !f.own;
        if (this._dialog === d && d.form === f && !f.saving) this._render();
      }, () => {});
    }
    // Buttons from older versions don't say what they hold; look it up so they get shuffle, repeat and pictures.
    const link = spotifyLink(p.id);
    const old = kind ? null : /^FV:/.test(p.id) ? ["favorite", p.id] : /^SQ:/.test(p.id) || p.type === "playlist" ? ["saved", p.id] : link ? ["link", link] : null;
    if (!old) { this._render(); return; }
    f.loading = true;
    this._render();
    try {
      const x = await this._formWs(f, "preview", { kind: old[0], ref: old[1] });
      f.upgrade = { kind: x.kind, id: x.uri, meta: x.meta || "", type: "music", name: x.title };
      f.kind = x.kind; f.id = x.uri;
      f.source = { kind: x.kind, ref: x.uri, meta: x.meta || "" };
      f.img = p.img || x.image;
      f.orig = p.orig || x.image || p.img;
    } catch (_) {} // still editable as it is
    f.loading = false;
    if (this._dialog === d && d.form === f) this._render();
  }
  async _saveForm() {
    const d = this._dialog, f = d.form, entity = this._config.entity;
    if (f.saving || f.loading || f.picking || !f.name.trim()) return;
    const title = f.name.trim(), orig = f.orig && f.orig !== f.img ? f.orig : null, play = isList(f.kind, f.id || f.data?.uri) ? { shuffle: f.shuffle, repeat: f.repeat } : {};
    if (f.edit && f.list && !f.own && f.live !== f.list.live) {
      f.saving = true; f.error = null;
      this._render();
      try { f.list = await this._listWs(f, f.live ? "live" : "local"); } catch (e) { f.error = (f.live ? "The original can't be read: " : "Couldn't make a local list: ") + (e.message || e); }
      f.saving = false;
      if (this._dialog !== d) return;
      if (f.error) { this._render(); return; }
    }
    if (f.edit) { await this._choose(d, { ...this._p(d.slot), ...f.upgrade, title, img: f.img, orig, gfx: f.gfx, showname: f.showname, ...play }); return; }
    if (f.pick || f.kind !== "playlist") {
      if (f.draft) {
        f.saving = true; f.error = null;
        this._render();
        try {
          const k = await this._ws("draft", { key: f.draft.key, action: "keep", button: d.slot });
          f.keep = { kind: k.kind, id: k.id, meta: k.meta, list: k.list, ...(k.own ? { own: true } : {}) };
        } catch (e) { f.error = e.message || String(e); }
        f.saving = false;
        if (f.keep && this._active) this._active = { ...this._active, draft: null, left: null };
        if (this._dialog !== d) return;
        if (f.error) { this._render(); return; }
      }
      const x = f.data, cls = x.cls || { radio: "radio", track: "track", input: "radio" }[f.kind] || (/album/i.test(x.sub) ? "album" : "playlist");
      await this._choose(d, { ...(f.kind ? { kind: f.kind, meta: x.meta || "" } : {}), id: x.uri, type: x.type || "music", title, name: x.title,
        cls, sub: f.kind === "track" ? x.sub || "" : "", img: f.img, orig, gfx: f.gfx, showname: f.showname, ...play, ...f.keep });
      if (f.keep) this._refreshActive();
      if (d.then) this._play(...d.then, true);
      return;
    }
    f.saving = true; f.error = null;
    this._render();
    let cap = null;
    try { cap = await this._ws("capture", { name: title }); } catch (e) { f.error = e.message || String(e); }
    if (this._dialog !== d) { // closed while saving: don't leave an unused playlist behind
      if (cap) this._removePlaylist(entity, cap.id);
      return;
    }
    if (!cap) { f.saving = false; this._render(); return; }
    await this._choose(d, { kind: "playlist", own: true, id: cap.id, type: cap.type, cls: "playlist", title, sub: "", img: f.img, orig, gfx: f.gfx, showname: f.showname, ...play });
  }
  // Picture changes in the menu are saved right away.
  _setPicture(img) {
    const slot = this._dialog.slot, p = this._p(slot);
    this._store(slot, { ...p, img, orig: p.orig || p.img || null, gfx: img ? true : p.gfx });
  }
  _upload(file) {
    const d = this._dialog, fr = new FileReader();
    if (!file) return;
    d.picErr = false;
    const done = (img) => {
      if (this._dialog !== d) return;
      if (img) this._setPicture(img); else { d.picErr = true; this._render(); }
    };
    fr.onload = async () => done(await this._toData(fr.result, { force: true })); // shrink: phone photos are far too big to store
    fr.onerror = () => done(null);
    fr.readAsDataURL(file);
  }
  async _loadLibrary() {
    const d = this._dialog;
    if (d.lib) return;
    d.libErr = null;
    try { d.lib = await this._ws("library"); } catch (e) { d.libErr = e.message || String(e); }
    if (this._dialog === d && d.view === "library") this._render();
  }
  // Something picked in HA's own media browser.
  async _pickBrowsed(it) {
    const d = this._dialog, link = spotifyLink(it.media_content_id);
    if (link) { this._openCapture("link", link, "browse"); return; }
    const f = (d.form = { pick: true, kind: null, from: "browse", loading: true, name: it.title, showname: true, gfx: true,
      data: { title: it.title, uri: it.media_content_id, type: it.media_content_type, cls: it.media_class } });
    d.view = "form";
    this._render();
    f.img = await this._toData(it._img || (it.thumbnail ? await this._signed(it.thumbnail) : null));
    f.loading = false;
    if (this._dialog === d && d.form === f) this._render();
  }
  async _newPicture() {
    const d = this._dialog, f = d.form;
    f.picking = true; f.progress = 0; f.error = null;
    this._render();
    try {
      const r = await this._formWs(f, "picture", { ...(f.source || { kind: "queue" }), exclude: f.arts || [] });
      if (r.image) { f.img = r.image; f.arts = r.arts; } else f.error = "Couldn't find any covers.";
    } catch (e) { f.error = e.message || String(e); }
    f.picking = false;
    if (this._dialog === d && d.form === f) this._render();
  }
  async _signed(t) {
    try {
      if (t.startsWith("/")) t = (await this._hass.callWS({ type: "auth/sign_path", path: t })).path;
      return t.startsWith("/") ? this._hass.hassUrl(t) : t;
    } catch (_) { return null; }
  }
  // ---- render ----
  // How a button looks; the dialog uses the same for its preview.
  _look(p, b) { return `${p ? "" : "empty"} ${p && p.gfx === false ? "txt" : ""} ${Math.min(b.w, b.h) === 1 ? "small" : ""}`; }
  _face(p) {
    if (!p) return !this._canEdit ? "" : `<div class="lbl">${icon(ICONS.plus, 32)}<span>Hold to set</span></div>`;
    const pic = p.gfx !== false, name = p.showname !== false || !pic;
    return (pic ? (p.img ? `<img src="${esc(p.img)}" alt="" draggable="false">` : `<div class="bigic ${name ? "" : "mid"}">${icon(kindIcon(p.cls, p.type, p.title), 64)}</div>`) : "")
      + (name ? `<div class="lbl"><b>${esc(p.title)}</b>${p.sub ? `<span>${esc(p.sub)}</span>` : ""}</div>` : "");
  }
  _previewHtml() {
    const f = this._dialog.form, b = this._b(this._dialog.slot) || { w: 2, h: 2 }, k = 160 / Math.max(b.w, b.h);
    const p = { title: f.name.trim(), img: f.img, gfx: f.gfx, showname: f.showname, cls: f.edit ? this._p(this._dialog.slot)?.cls : f.data?.cls, type: f.kind,
      sub: f.edit ? f.sub : f.kind === "track" ? f.data?.sub : "" };
    return `<div class="slot prev ${this._look(p, b)}" id="prev" aria-hidden="true" style="width:${b.w * k}px;height:${b.h * k}px">${this._face(p)}</div>`;
  }
  _updatePreview() { const el = this.shadowRoot.getElementById("prev"); if (el) el.outerHTML = this._previewHtml(); }
  // ---- shown as a button that opens the player on the whole screen ----
  get _isTile() { return !!this._config?.button && !this.embedded; }
  _renderTile(s) {
    const c = this._config, playing = s.state === "playing", wait = this._pressed;
    const now = c.cover && playing ? this._track() : null, pic = now && (now.cover || now.own);
    // A chosen icon stays; otherwise moving bars while playing and a pause sign when not.
    const own = c.icon && c.icon !== "mdi:music" ? `<ha-icon icon="${esc(c.icon)}"></ha-icon>` : null;
    const bars = wait ? wait.to === "playing" : playing;
    const text = this._hass.formatEntityState?.(s) || s.state, name = c.title || "Music";
    const focused = !!this.shadowRoot.activeElement;
    this._shown = this._all.map((e) => this._hass.states[e]);
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; height: 100%; }
        ${barsCss()}
        .i .eq { width: 100%; height: 100%; gap: 3.5cqmin; box-sizing: border-box; padding: 3cqmin 2cqmin; }
        .i .eq i { border-radius: 1cqmin; ${wait ? "animation: none;" : ""} }
        .i svg { width: 100%; height: 100%; display: block; }
        ha-card { display: block; box-sizing: border-box; width: 100%; height: 100%; aspect-ratio: 1; overflow: hidden; cursor: pointer; container-type: size;
          user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
        ha-card:focus-visible { outline: 2px solid var(--primary-color); outline-offset: -2px; }
        .t { height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; box-sizing: border-box; padding: 4%; }
        .i { flex: none; width: 36cqmin; height: 36cqmin; margin-bottom: 5cqmin; color: ${wait ? "var(--disabled-text-color, #9e9e9e)" : playing ? ON : "var(--state-icon-color, #44739e)"}; }
        .off .i { color: var(--state-unavailable-color, #9e9e9e); }
        .i ha-icon { --mdc-icon-size: 36cqmin; display: block; width: 100%; height: 100%; }
        .i img { width: 100%; height: 100%; object-fit: cover; border-radius: 12%; display: block; ${wait ? "opacity: .4;" : ""} }
        .n, .s { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; line-height: 1.2; }
        .n { font-size: clamp(12px, 6.6cqmin, 28px); color: var(--primary-text-color); }
        .s { font-size: clamp(10px, 5.2cqmin, 22px); color: var(--secondary-text-color); }
      </style>
      <ha-card tabindex="0" role="button" aria-label="${esc(name)}, ${esc(text)}"><div class="t ${s.state === "unavailable" ? "off" : ""}">
        <div class="i">${pic ? `<img src="${esc(pic)}" alt="">` : own || (bars ? BARS : icon(ICONS.pause))}</div>
        <div class="n">${esc(name)}</div><div class="s">${esc(text)}</div></div></ha-card>`;
    const el = this.shadowRoot.querySelector("ha-card");
    if (focused) el.focus({ preventScroll: true });
    let timer = null;
    const end = () => { clearTimeout(timer); this._pressing = false; };
    const hold = () => { end(); if (this._held) return; this._held = true; this._toggle(); };
    el.addEventListener("pointerdown", (e) => { this._held = false; if (e.button) return; this._pressing = true; timer = setTimeout(hold, LONG_MS); });
    el.addEventListener("pointerup", () => { clearTimeout(timer); setTimeout(end, 50); }); // the click comes right after
    ["pointerleave", "pointercancel"].forEach((ev) => el.addEventListener(ev, end));
    el.addEventListener("contextmenu", (e) => { e.preventDefault(); hold(); }); // Android's own long press, or a right click
    el.addEventListener("click", () => { end(); if (!this._held) this._openPage(); });
    el.addEventListener("keydown", (e) => {
      if (e.repeat || !["Enter", " "].includes(e.key)) return;
      e.preventDefault();
      if (e.shiftKey) this._toggle(); else this._openPage();
    });
  }
  // Play or pause what is loaded. With nothing loaded there is only the player to go to.
  _toggle() {
    if (this.preview || this._pressed) return;
    if (["playing", "paused"].includes(this._state?.state)) this._press(); else this._openPage();
  }
  _openPage() {
    if (this.preview || this._page || !this._hass) return; // not while the dashboard is edited
    const root = document.createElement("div"), name = this._config.title || "Music";
    root.attachShadow({ mode: "open" }).innerHTML = `
      <style>
        :host { position: fixed; inset: 0; z-index: 7; overflow: hidden auto; touch-action: pan-y; overscroll-behavior: contain; background: var(--primary-background-color, #fafafa); color: var(--primary-text-color);
          padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
          font-family: var(--ha-font-family-body, Roboto, Noto, sans-serif);
          --ha-card-background: var(--primary-background-color, #fafafa); --ha-card-border-width: 0; --ha-card-box-shadow: none; }
        .w { margin: 0 auto; max-width: max(320px, calc(100vh - 304px)); max-width: max(320px, calc(100dvh - 304px)); }
      </style>
      <div class="w" role="dialog" aria-modal="true" aria-label="${esc(name)}"></div>`;
    const card = document.createElement("sonos-selector-card"), { button: _, title: __, ...config } = this._config;
    card.page = { title: name, back: () => this._closePage() };
    card.setConfig(config);
    card.hass = this._hass;
    root.shadowRoot.querySelector(".w").appendChild(card);
    this._swipeAway(root, card);
    const enter = () => history.pushState({ sonosSelector: true }, "");
    // The phone's back button closes what is on top: a dialog, moving buttons, or the player.
    const onPop = () => {
      if (card._menu) { card._menu = false; card._render(); enter(); }
      else if (card._dialog) { card._closeDialog(); enter(); }
      else if (card._arranging) { card._endArrange(false); enter(); }
      else this._closePage(false);
    };
    const onKey = (e) => { if (e.key === "Escape" && !card._menu && !card._dialog && !card._arranging) this._closePage(); };
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey, true); // before a dialog closes itself on the same key
    this._page = { card, root, off: () => { window.removeEventListener("popstate", onPop); window.removeEventListener("keydown", onKey, true); } };
    document.body.appendChild(root); // outside the dashboard, which may clip or cover it
    enter();
    card.shadowRoot.getElementById("leave")?.focus({ preventScroll: true });
  }
  // Slide the player sideways off the screen to close it.
  _swipeAway(root, card) {
    root.addEventListener("touchstart", (e) => {
      const path = e.composedPath(), el = path[0], t0 = e.touches[0];
      // Not on the sliders, nor with more fingers (Home Assistant uses three itself).
      if (e.touches.length > 1 || this._leaving || card._dialog || card._arranging || card._menu || path.some((x) => x.localName === "input")) return;
      let dx = 0, on = false, seen = [[e.timeStamp, 0]];
      const stop = () => { el.removeEventListener("touchmove", move); el.removeEventListener("touchend", end); el.removeEventListener("touchcancel", cancel); };
      const settle = (away) => {
        root.style.transition = "transform .2s ease-out, opacity .2s ease-out";
        root.style.transform = away ? `translateX(${Math.sign(dx) * 100}%)` : "none";
        root.style.opacity = away ? "0" : "1";
        this._leaving = away;
        setTimeout(() => { this._leaving = false; if (away && this._page?.root === root) this._closePage(); else root.style.transition = root.style.transform = root.style.opacity = ""; }, 200);
      };
      const move = (m) => {
        const t = m.touches[0], x = t.clientX - t0.clientX, y = t.clientY - t0.clientY;
        if (m.touches.length > 1 || (!on && card._dialog)) { stop(); if (on) settle(false); return; }
        if (!on) {
          if (Math.hypot(x, y) < 12) return;
          if (Math.abs(x) < Math.abs(y) * 1.5) { stop(); return; } // scrolling
          on = true;
          path.find((p) => p.classList?.contains("slot"))?.dispatchEvent(new PointerEvent("pointercancel")); // neither a tap nor a long press
        }
        if (m.cancelable) m.preventDefault();
        dx = x;
        seen.push([m.timeStamp, x]);
        root.style.transform = `translateX(${dx}px)`;
        root.style.opacity = String(1 - Math.min(1, Math.abs(dx) / root.clientWidth) * 0.5);
      };
      const end = (u) => {
        stop();
        if (!on) return;
        if (u.cancelable) u.preventDefault();
        // Fast during the last tenth of a second, and still away from where it began.
        const [t, x] = seen.filter((p) => u.timeStamp - p[0] > 100).pop() || seen[0], speed = (dx - x) / Math.max(1, u.timeStamp - t);
        const flick = Math.abs(speed) > 0.35 && speed * dx > 0 && Math.abs(dx) > 50;
        settle(flick || Math.abs(dx) > root.clientWidth * 0.35);
      };
      const cancel = () => { stop(); if (on) settle(false); };
      // On the element itself: it still gets them when the card is drawn again meanwhile.
      el.addEventListener("touchmove", move, { passive: false });
      el.addEventListener("touchend", end);
      el.addEventListener("touchcancel", cancel);
    }, { passive: true });
  }
  _closePage(back = true) {
    const p = this._page;
    if (!p) return;
    this._page = null;
    p.off();
    p.root.remove();
    if (back && history.state?.sonosSelector) history.back(); // take away the step the back button would use
    this.shadowRoot.querySelector("ha-card")?.focus({ preventScroll: true });
  }

  _render() {
    if (!this._hass || !this._config) return;
    const s = this._state;
    if (!s) { this.shadowRoot.innerHTML = `<ha-card><div style="padding:16px">Entity not found: ${esc(this._config.entity)}</div></ha-card>`; return; }
    if (this._isTile) { this._renderTile(s); return; }
    const playing = s.state === "playing";
    const at = s.attributes, inQueue = at.queue_position > 0 && at.queue_size > 0 && !at.media_channel;
    const live = playing || s.state === "paused";
    const moving = this._arranging, active = this._activeButton(), start = this._start, pressed = !start && this._pressed;
    const btns = this._buttons.map(({ p, ...b }) => {
      const css = Object.entries(pos(b)).map(([k, v]) => `${k}:${v}`).join(";"), name = p ? p.title : "Empty button";
      return `<div class="slot ${this._look(p, b)} ${active?.id === b.id ? "active" : ""} ${start?.slot === b.id ? "wait" : ""} ${p && this._jobs?.[p.list || p.id] && !moving ? "copying" : ""}" data-i="${b.id}" style="${css}"
        role="button" tabindex="0" aria-label="${esc(moving ? `${name}, column ${b.x + 1}, row ${b.y + 1}, ${b.w} by ${b.h}` : name)}" title="${p || moving ? "" : "Hold to set"}">
        ${this._face(p, b)}${active?.id === b.id ? `<div class="fr"></div><div class="now" title="${playing ? "Playing" : "Paused"}">${playing ? BARS : icon(ICONS.pause, 24)}</div>` : ""}${moving && p ? `<button class="rm" title="Delete" aria-label="Delete ${esc(name)}">✕</button>` : ""}${moving ? `<div class="rz">${icon(ICONS.resize, 18)}</div>` : ""}
      </div>`;
    }).join("");
    const { radio, title, artist, from, cover, own } = this._track();

    const doing = start ? "Starting" : pressed || this._moving ? "Please wait" : playing ? "Pause" : "Play";
    const speakers = this._speakers, me = this._player, group = this._group();
    const many = speakers.length > 1, heading = this.page?.title ?? this._config.title;
    const head = this.embedded || (moving && !(heading || this.page || many)) ? "" : `<div class="hd">
      ${this.page && !moving ? `<button class="ib" id="leave" title="Back" aria-label="Back">${icon(ICONS.back, 26)}</button>` : ""}<div class="title">${esc(heading)}</div>
      ${moving ? "" : `<button class="ib" id="search" title="Search music" aria-label="Search music">${icon(ICONS.search, 24)}</button>`}
      ${many && !moving ? `<button class="room" id="room" aria-haspopup="true" aria-expanded="${!!this._menu && this._menu !== "vol"}" title="Choose speaker"><span>${esc(this._label(this._moving?.list || group))}</span>${this._moving ? `<div class="sm"></div>` : icon(ICONS.down, 24)}</button>` : ""}</div>`;
    const led = ({ list }) => list.length === 1 && !this._isNow(list); // in a group: last in the list
    const line = (key, off) => ({ list }) => this._rowHtml(list, key, list.includes(me) && this._isNow(list), off);
    const edit = this._canEdit, groups = this._choices.filter((x) => x.list.length > 1), wait = this._moving ? "disabled" : "";
    const panel = (title, rows, foot) => `<div class="mh"><button class="ib" id="mback" title="Back" aria-label="Back">${icon(ICONS.back, 24)}</button><span>${title}</span></div>${rows}${foot ? `<div class="mf">${foot}</div>` : ""}`;
    const vols = !moving && group.filter((e) => this._hass.states[e]).length > 1;
    if (this._menu === "vol" && !vols) this._menu = false;
    const volumes = this._menu === "vol" ? `<div class="va"><div class="vp" tabindex="-1">${panel("Speaker volumes", group.filter((e) => this._hass.states[e]).sort((a, b) => speakers.indexOf(a) - speakers.indexOf(b)).map((e) => `<div class="gl"><label class="tog"><span>${esc(this._name(e))}</span></label>
      <div class="vol ${this._hass.states[e].attributes.is_volume_muted ? "mut" : ""}">${this._volHtml(e)}</div></div>`).join(""), "")}</div></div>` : "";
    const menu = many && !moving ? `<div class="sps" tabindex="-1" ${this._menu && this._menu !== "vol" ? "" : "hidden"}>${this._menu === "groups"
      ? panel(edit ? "Select group to edit" : "Select group", groups.map(line("g", wait)).join("") || `<div class="msg">No groups yet.</div>`, edit ? `<button class="lk" id="newgroup" ${wait}>Create new group</button>` : "")
      : panel("Select Player or Group", [...this._choices].sort((a, b) => led(a) - led(b)).map(line("sp")).join(""),
        `<button class="lk" id="group">Edit Groups</button><button class="lk red" id="pauseall" ${wait || !this._sources.some((e) => !this._turning(e)) ? "disabled" : ""}>Pause All</button>`)}</div>` : "";
    const skip = live && (inQueue || at.media_duration);

    // Rebuilding the DOM loses focus and scroll position; put them back afterwards.
    const root = this.shadowRoot, act = root.activeElement;
    const focus = act && (act.id ? "#" + act.id : act.dataset.i ? `.slot[data-i="${act.dataset.i}"]` : ["sp", "g", "tg", "vol", "mem", "tr", "tm", "r"].filter((k) => act.dataset[k]).map((k) => `${act.closest(".dlg") ? ".dlg " : ""}[data-${k}="${act.dataset[k]}"]`)[0] || null);
    const sel = ["lbl", "q", "gname"].includes(act?.id) ? [act.selectionStart, act.selectionEnd] : null;
    const scroll = root.querySelector(".dl")?.scrollTop;
    this._shown = this._all.map((e) => this._hass.states[e]);
    const pics = ["art", "bgart", "bigart"].map((id) => root.getElementById(id));
    root.innerHTML = `
      <style>
        ha-card { padding: 12px; position: relative; }
        .hd { display: flex; align-items: center; gap: 4px; min-height: 40px; margin: -2px 0 8px; }
        .title { flex: 1; min-width: 0; padding: 0 4px; font-size: 1.2em; font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .room, .ib, .cnt { flex: none; border: none; background: none; color: var(--primary-text-color); font: inherit; padding: 0; cursor: pointer; display: flex; align-items: center; justify-content: center; border-radius: 20px;
          -webkit-tap-highlight-color: transparent; }
        .ib { width: 40px; height: 40px; }
        .room { font-size: 1.2em; font-weight: 500; max-width: 60%; height: 40px; padding: 0 4px 0 10px; gap: 4px; }
        .room span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .room svg { flex: none; }
        .room[aria-expanded=true] > svg { transform: rotate(180deg); }
        .room small { font-size: .75em; color: var(--primary-color); }
        .room:focus-visible, .ib:focus-visible, .cnt:focus-visible, .np .art:focus-visible, .tr:focus-visible { outline: 2px solid var(--primary-color); outline-offset: -2px; }
        .grid { position: relative; width: 100%; aspect-ratio: 1; }
        .grid .slot { position: absolute; }
        .slot { position: relative; border-radius: 16px; overflow: hidden; cursor: pointer; user-select: none;
          -webkit-user-select: none; -webkit-touch-callout: none; touch-action: manipulation; display: flex; align-items: flex-end;
          background: var(--secondary-background-color); border: 2px solid transparent; box-sizing: border-box; }
        .slot:focus-visible { outline: 3px solid var(--primary-color); outline-offset: 2px; }
        .bigic { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding-bottom: 28px; color: var(--secondary-text-color); }
        .slot.txt { align-items: center; justify-content: center; text-align: center; background: var(--primary-color); color: var(--text-primary-color, #fff); }
        .slot.txt .lbl { align-items: center; background: none; }
        .slot.txt .lbl b { white-space: normal; font-size: 1.15em; }
        .slot.empty { align-items: center; justify-content: center; color: var(--secondary-text-color); border: 2px dashed var(--divider-color); }
        .slot img { pointer-events: none; -webkit-user-drag: none; -webkit-touch-callout: none; position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
        .bigic.mid { padding-bottom: 0; }
        .slot.small { border-radius: 12px; }
        .slot.small .lbl { padding: 5px 6px; }
        .slot.small .lbl b { font-size: .75em; line-height: 1.2; white-space: normal; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
        .slot.small .lbl span { display: none; }
        .slot.small .bigic { padding-bottom: 16px; }
        .slot.small .bigic.mid { padding-bottom: 0; }
        .slot.small .bigic svg { width: 32px; height: 32px; }
        .slot.small.empty svg { width: 22px; height: 22px; }
        .slot.small.txt .lbl b { font-size: .8em; -webkit-line-clamp: 4; }
        .slot.prev { align-self: center; flex: none; cursor: default; }
        .moving .slot { touch-action: none; cursor: grab; transition: left .18s, top .18s, width .18s, height .18s, opacity .18s; }
        .moving .slot.held { z-index: 2; cursor: grabbing; transition: none; opacity: .85; box-shadow: 0 6px 20px rgba(0,0,0,.4); }
        .moving .slot.held.no { outline: 3px solid var(--error-color); }
        .moving .slot.gone { opacity: 0; }
        .moving .lbl span { visibility: hidden; }
        .rz { position: absolute; right: 0; bottom: 0; width: 34px; height: 34px; border-radius: 12px 0 0 0; cursor: nwse-resize; display: flex; align-items: center; justify-content: center;
          background: rgba(0,0,0,.55); color: #fff; }
        .now { position: absolute; top: 0; right: 0; width: 56px; height: 56px; background: ${YELLOW}; color: #000; clip-path: polygon(0 0, 100% 0, 100% 100%); }
        .now svg { position: absolute; top: 5px; right: 5px; }
        .fr { position: absolute; inset: -2px; border: 5px solid ${YELLOW}; border-radius: 16px; pointer-events: none; }
        .fr::after { content: ""; position: absolute; inset: 0; border-radius: 11px; box-shadow: inset 0 0 22px 5px ${YELLOW}; opacity: 0; }
        .play .fr::after { animation: glow 2.4s ease-in-out var(--t) infinite; }
        ${barsCss()}
        .now .eq { position: absolute; top: 8px; right: 8px; width: 19px; height: 17px; }
        .slot.small .now .eq { top: 6px; right: 6px; width: 14px; height: 12px; }
        .moving .fr::after, .moving .eq i { animation: none; }
        @keyframes glow { 0%, 100% { opacity: .1; } 50% { opacity: .9; } }
        @media (prefers-reduced-motion: reduce) { .play .fr::after { animation: none; } }
        .slot.small .now { width: 40px; height: 40px; }
        .slot.small .now svg { width: 18px; height: 18px; top: 3px; right: 3px; }
        .rm { position: absolute; left: 0; top: 0; width: 34px; height: 34px; border: none; padding: 0; border-radius: 0 0 12px 0; cursor: pointer; display: flex; align-items: center; justify-content: center;
          background: rgba(0,0,0,.55); color: #fff; font-size: 15px; }
        .arr { display: flex; align-items: center; gap: 10px; margin: 0 4px 12px; }
        .arr .hint { flex: 1; }
        .lbl { position: relative; width: 100%; padding: 8px; box-sizing: border-box; display: flex; flex-direction: column; }
        .slot:not(.empty):not(.txt) .lbl { background: linear-gradient(transparent, rgba(0,0,0,.75)); color: #fff; }
        .slot.empty .lbl { align-items: center; }
        .lbl b { font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .lbl span { font-size: .75em; opacity: .8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .slot.wait::after { content: ""; position: absolute; inset: 0; margin: auto; width: 44px; height: 44px; border-radius: 50%; box-sizing: border-box;
          border: 4px solid rgba(255,255,255,.35); border-top-color: #fff; background: rgba(0,0,0,.35); animation: spin .8s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .mb { position: fixed; inset: 0; z-index: 4; }
        .va { position: relative; z-index: 5; height: 0; }
        .ctl .ib { margin: 0 -6px 0 -2px; background: none; border-radius: 20px; }
        .ib[aria-expanded=true] svg { transform: rotate(180deg); }
        .sps, .vp { position: absolute; z-index: 5; top: 52px; right: 12px; width: min(300px, calc(100% - 24px)); box-sizing: border-box; padding: 6px; border-radius: 14px; background: var(--card-background-color, #fff);
          border: 1px solid var(--divider-color); box-shadow: 0 8px 28px rgba(0,0,0,.35); }
        .vp { top: -12px; right: 0; width: min(340px, 100%); }
        .vp .gl { padding: 0 12px; }
        .sps[hidden] { display: none; }
        .sps:focus, .vp:focus { outline: none; }
        .sp { width: 100%; min-height: 48px; padding: 0 12px; display: flex; align-items: center; gap: 10px; border: none; border-radius: 10px; background: none; color: var(--primary-text-color); font: inherit; text-align: left; cursor: pointer;
          -webkit-tap-highlight-color: transparent; }
        .sp span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .sp svg { flex: none; display: block; }
        .sp .on, .tr .on { flex: none; width: 18px; }
        .on .eq { height: 16px; }
        .sp.me { background: var(--secondary-background-color); font-weight: 500; }
        .spr { position: relative; }
        .sp.tu { padding-right: 58px; }
        .sp.in, .sp.in .who small { color: var(--disabled-text-color, #9e9e9e); }
        .sp.in .who small { white-space: normal; }
        .tg { position: absolute; top: 0; bottom: 0; right: 0; width: 52px; border: none; border-radius: 10px; padding: 0; background: none; color: var(--primary-text-color); cursor: pointer; display: flex; align-items: center; justify-content: center;
          -webkit-tap-highlight-color: transparent; }
        .tg.play { color: ${YELLOW}; }
        .tg:disabled { color: var(--disabled-text-color, #9e9e9e); cursor: default; }
        .tg:disabled .eq i { animation: none; }
        .tg .on { width: 20px; }
        .tg:focus-visible { outline: 2px solid var(--primary-color); outline-offset: -2px; }
        .mh { display: flex; align-items: center; gap: 4px; margin-bottom: 6px; padding-bottom: 4px; border-bottom: 1px solid var(--divider-color); font-weight: 500; }
        .mf { display: flex; justify-content: space-between; margin-top: 6px; padding-top: 4px; border-top: 1px solid var(--divider-color); }
        .lk { min-height: 44px; padding: 0 12px; border: none; border-radius: 10px; background: none; color: var(--primary-color); font: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
        .lk.red { color: var(--error-color, #db4437); }
        .lk:disabled { color: var(--disabled-text-color, #9e9e9e); cursor: default; }
        .lk:focus-visible { outline: 2px solid var(--primary-color); outline-offset: -2px; }
        .sp:disabled { opacity: .4; cursor: default; }
        .sp:focus-visible { outline: 2px solid var(--primary-color); outline-offset: -2px; }
        .tr { width: 100%; min-height: 52px; padding: 4px 16px 4px 8px; display: flex; align-items: center; gap: 8px; border: none; background: none; color: var(--primary-text-color); font: inherit; text-align: left; cursor: pointer; }
        .trl { user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
        .trw { position: relative; }
        .trw > .ib { position: absolute; right: 4px; top: 50%; margin-top: -20px; color: var(--secondary-text-color); }
        .trw .tr { padding-right: 48px; }
        .tr .no { align-self: stretch; align-items: center; touch-action: none; cursor: grab; }
        .dragging .trw { transition: transform .15s; }
        .dragging .tr, .dragging .tr .no { cursor: grabbing; }
        .dragging .trw.held { z-index: 1; transition: none; background: var(--card-background-color, #fff); box-shadow: 0 4px 16px rgba(0,0,0,.4); }
        .tmb { position: fixed; inset: 0; }
        .tmn { position: fixed; min-width: 160px; padding: 6px 0; border-radius: 12px; background: var(--card-background-color, #fff); color: var(--primary-text-color); border: 1px solid var(--divider-color); box-shadow: 0 8px 28px rgba(0,0,0,.35); }
        .tmn:focus { outline: none; }
        .tmn button { display: block; width: 100%; min-height: 44px; padding: 0 20px; border: none; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
        .tmn button:hover, .tmn button:focus-visible { background: var(--secondary-background-color); outline: none; }
        .tmn .red { color: var(--error-color, #db4437); }
        .tmn button:disabled { color: var(--disabled-text-color, #9e9e9e); cursor: default; background: none; }
        .tr:hover { background: var(--secondary-background-color); }
        .tr:disabled { cursor: default; }
        .tr .th { position: relative; flex: none; width: 44px; height: 44px; margin-right: 4px; border-radius: 6px; overflow: hidden; display: flex; align-items: center; justify-content: center;
          background: var(--secondary-background-color); color: var(--secondary-text-color); }
        .tr .th img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
        .tr .no { flex: none; width: 30px; display: flex; justify-content: center; font-size: .85em; font-variant-numeric: tabular-nums; color: var(--secondary-text-color); }
        .tr .no i { width: 14px; height: 14px; border-radius: 3px; background: var(--disabled-text-color, #9e9e9e); }
        .tr.hid { color: var(--disabled-text-color, #9e9e9e); cursor: default; }
        .tr.hid small { color: inherit; }
        .tr.hid .th { opacity: .4; filter: grayscale(1); }
        .tr .tn { flex: 1; min-width: 0; }
        .tr b, .tr small { display: block; font-weight: 400; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .tr small { color: var(--secondary-text-color); }
        .tr.cur { box-shadow: inset 4px 0 ${YELLOW}; background: var(--secondary-background-color); }
        .tr.cur b { font-weight: 500; }
        .tr.cur .no { color: var(--primary-text-color); }
        .dlg.tall { height: 85vh; }
        .sf { position: sticky; top: 0; z-index: 1; padding: 12px 16px 8px; background: var(--card-background-color, #fff); }
        .sf input { width: 100%; box-sizing: border-box; padding: 12px; border-radius: 10px; border: 1px solid var(--divider-color); background: var(--secondary-background-color); color: var(--primary-text-color); font: inherit; font-size: 16px; }
        .chips { display: flex; gap: 6px; margin-top: 8px; overflow-x: auto; scrollbar-width: none; }
        .chip { flex: none; height: 34px; padding: 0 12px; border: 1px solid var(--divider-color); border-radius: 17px; background: none; color: var(--primary-text-color); font: inherit; font-size: .9em; cursor: pointer; }
        .chip[aria-pressed=true] { background: var(--primary-color); border-color: var(--primary-color); color: var(--text-primary-color, #fff); }
        .nobar { height: 4px; }
        .gh { display: flex; align-items: center; justify-content: space-between; min-height: 40px; padding: 4px 16px 0; }
        .gh b { font-weight: 500; }
        .more { border: none; background: none; padding: 8px 0 8px 16px; color: var(--primary-color); font: inherit; font-size: .9em; cursor: pointer; }
        .sr { display: flex; align-items: center; padding-right: 8px; }
        .sr:hover { background: var(--secondary-background-color); }
        .go { flex: 1; min-width: 0; min-height: 60px; padding: 5px 8px 5px 16px; display: flex; align-items: center; gap: 12px; border: none; background: none; color: var(--primary-text-color); font: inherit; text-align: left; cursor: pointer;
          user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; touch-action: manipulation; }
        .go .th { position: relative; flex: none; width: 48px; height: 48px; border-radius: 6px; overflow: hidden; display: flex; align-items: center; justify-content: center; background: var(--secondary-background-color); color: var(--secondary-text-color); }
        .go .th img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; pointer-events: none; }
        .go .tn { flex: 1; min-width: 0; }
        .go b, .go small { display: block; font-weight: 400; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .go small { color: var(--secondary-text-color); }
        .go:focus-visible, .chip:focus-visible, .more:focus-visible { outline: 2px solid var(--primary-color); outline-offset: -2px; }
        .gp { position: relative; width: min(100%, 50vh); aspect-ratio: 1; margin: 0 auto; }
        .gp .slot { position: absolute; padding: 0; font: inherit; color: var(--primary-text-color); text-align: left; }
        .sm { flex: none; width: 18px; height: 18px; box-sizing: border-box; border-radius: 50%; border: 3px solid var(--divider-color); border-top-color: var(--primary-color); animation: spin .8s linear infinite; }
        .ov.big { flex-direction: column; gap: 14px; padding: 16px; box-sizing: border-box; background: rgba(0,0,0,.88); color: #fff; text-align: center; cursor: pointer; }
        .big .pi { position: relative; width: min(100%, calc(100vh - 150px)); aspect-ratio: 1; border-radius: 12px; overflow: hidden; display: flex; align-items: center; justify-content: center; background: #333; }
        .big .pi img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; background: #111; }
        .big .cap { max-width: 100%; line-height: 1.4; }
        .big .cap b { font-size: 1.15em; font-weight: 500; }
        .big .cap div { opacity: .75; }
        .big.long .pi { width: min(100%, max(120px, calc(100vh - 330px))); }
        .big.long .cap { max-width: 640px; min-height: 0; overflow-y: auto; }
        .big .cap div { white-space: pre-line; }
        .big .cap div + div { margin-top: 8px; font-size: .95em; }
        .who { flex: 1; min-width: 0; }
        .who b, .who small { display: block; font-weight: inherit; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .who b { display: flex; align-items: center; gap: 6px; }
        .who b > span { flex: 0 1 auto; }
        .who b svg { color: var(--secondary-text-color); }
        .sp .who { padding: 6px 0; }
        .gl { display: flex; align-items: center; gap: 12px; min-height: 48px; }
        .gl .tog { flex: 0 0 45%; min-width: 0; justify-content: flex-start; gap: 12px; }
        .gl .tog span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .gl .vol { margin-left: 0; }
        .gl.no .vol { opacity: .35; }
        .undo { margin-top: 12px; }
        .lks { display: flex; justify-content: space-between; margin: 0 -12px; }
        .who small { font-size: .85em; font-weight: 400; color: var(--secondary-text-color); }
        .room .sm { flex: none; width: 18px; height: 18px; margin: 0 3px; }
        .fld select { padding: 12px; border-radius: 8px; border: 1px solid var(--divider-color); background: var(--card-background-color, #fff); color: var(--primary-text-color); font: inherit; }
        .tog input:disabled { opacity: .5; cursor: default; }
        .top { position: relative; isolation: isolate; }
        /* The picture of what plays, fading from the top right corner to the left and down behind the buttons. */
        .bg { position: absolute; z-index: -1; inset: -12px -12px -48px; overflow: hidden; pointer-events: none; opacity: .6; border-radius: var(--ha-card-border-radius, 12px);
          -webkit-mask-image: radial-gradient(100% 100% at 100% 0, #000 25%, transparent); mask-image: radial-gradient(100% 100% at 100% 0, #000 25%, transparent); }
        .bg img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
        .bg ~ .hd, .bg ~ .l3, .bg ~ .np .tt, .bg ~ .np .cnt { text-shadow: 0 0 3px var(--ha-card-background, var(--card-background-color, #fff)), 0 0 8px var(--ha-card-background, var(--card-background-color, #fff)); }
        .hd + .l3 { margin-top: -8px; }
        .l3 { min-height: 1.3em; margin: 0 4px 10px; font-size: 1.2em; font-weight: 500; line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .np { display: flex; gap: 14px; margin: 0 4px; height: 140px; }
        .np .art { position: relative; flex: none; width: 140px; height: 140px; padding: 0; border: none; border-radius: 12px; overflow: hidden; display: flex; align-items: center; justify-content: center; cursor: pointer;
          background: var(--secondary-background-color); color: var(--secondary-text-color); }
        .np .art:disabled { cursor: default; }
        .np .art img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
        .np .tt { flex: 1; min-width: 0; display: flex; flex-direction: column; }
        .np .l1, .np .l2 { flex: none; overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; overflow-wrap: anywhere; line-height: 1.25; }
        .np .l1 { -webkit-line-clamp: 2; margin-top: -3px; font-size: 1.1em; font-weight: 500; }
        .np .l2 { -webkit-line-clamp: 1; font-size: .95em; color: var(--secondary-text-color); }
        .np .about .l2 { -webkit-line-clamp: 5; }
        .np .about .sk, .np .about .ln { display: none; }
        .np .sk { height: 32px; margin-top: auto; display: flex; align-items: center; }
        .np .ln { height: 40px; margin-bottom: -6px; display: flex; align-items: center; justify-content: center; }
        .cnt.red { color: var(--error-color, #db4437); }
        .frozen .slot { cursor: default; }
        .slot.copying > * { opacity: .35; filter: grayscale(1); }
        .np .cnt { min-width: 48px; gap: 5px; padding: 0 4px; height: 40px; font-size: .95em; font-variant-numeric: tabular-nums; }
        .ctl { display: flex; align-items: center; gap: 6px; margin: 8px 0 14px; padding: 0 4px; }
        .ctl button { border: none; border-radius: 50%; cursor: pointer; flex: none; padding: 0; display: flex; align-items: center; justify-content: center;
          -webkit-tap-highlight-color: transparent; transition: transform .12s, background .2s; }
        .ctl button:active { transform: scale(.92); }
        .ctl button:focus-visible, .b:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
        /* The space to the right of the symbol is only for the bars, so nothing moves when they come and go. */
        .ctl .pp { width: 68px; height: 52px; padding-left: 2px; justify-content: flex-start; border-radius: 26px; background: none; color: var(--primary-color); }
        .pp svg { flex: none; }
        .pp .eq { flex: none; width: 20px; height: 24px; margin-left: -5px; gap: 3px; }
        .pp.on { color: ${YELLOW}; }
        .pp:disabled { color: var(--disabled-text-color, #9e9e9e); cursor: default; }
        .nx { width: 44px; height: 44px; background: transparent; color: var(--primary-text-color); }
        .nx:hover { background: var(--secondary-background-color); }
        .nx:disabled { opacity: .3; cursor: default; background: none; }
        .vol { flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; margin-left: 8px; color: var(--secondary-text-color); }
        .vol.mut .rng { filter: grayscale(1); opacity: .5; }
        .rng { --v: 0%; -webkit-appearance: none; appearance: none; flex: 1; min-width: 0; height: 44px; margin: 0; background: transparent; outline: none; cursor: pointer; }
        .rng::-webkit-slider-runnable-track { height: 6px; border-radius: 3px;
          background: linear-gradient(to right, var(--primary-color) var(--v), var(--divider-color, #ccc) var(--v)); }
        .rng::-webkit-slider-thumb { -webkit-appearance: none; width: 20px; height: 20px; margin-top: -7px; border-radius: 50%; border: none; background: var(--primary-color);
          box-shadow: 0 1px 4px rgba(0,0,0,.35); transition: transform .12s; }
        .rng:active::-webkit-slider-thumb { transform: scale(1.25); }
        .rng.seek { height: 32px; width: 100%; }
        .rng.seek::-webkit-slider-runnable-track { height: 4px; background: linear-gradient(to right, var(--primary-text-color) var(--v), var(--divider-color, #ccc) var(--v)); }
        .rng.seek::-webkit-slider-thumb { width: 8px; height: 8px; margin-top: -2px; background: var(--primary-text-color); box-shadow: none; }
        .rng.seek::-moz-range-track { height: 4px; }
        .rng.seek::-moz-range-progress { height: 4px; background: var(--primary-text-color); }
        .rng.seek::-moz-range-thumb { width: 8px; height: 8px; background: var(--primary-text-color); box-shadow: none; }
        .rng::-moz-range-track { height: 6px; border-radius: 3px; background: var(--divider-color, #ccc); }
        .rng::-moz-range-progress { height: 6px; border-radius: 3px; background: var(--primary-color); }
        .rng::-moz-range-thumb { width: 20px; height: 20px; border: none; border-radius: 50%; background: var(--primary-color); box-shadow: 0 1px 4px rgba(0,0,0,.35); }
        .rng:focus-visible::-webkit-slider-thumb { outline: 2px solid var(--primary-color); outline-offset: 3px; }
        .sec { padding: 16px; display: flex; flex-direction: column; gap: 12px; }
        .sv { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
        .sv b { font-weight: 500; font-size: 1.1em; }
        .sv span:not(.err) { color: var(--secondary-text-color); }
        .good { color: var(--success-color, #43a047); }
        .msg #toserv { margin-top: 12px; }
        a.b { text-align: center; text-decoration: none; border-radius: 8px; box-sizing: border-box; background: var(--primary-color); color: var(--text-primary-color, #fff); }
        .sec + .sec { border-top: 1px solid var(--divider-color); }
        .btns { display: flex; flex-wrap: wrap; gap: 8px; }
        .btns .b { flex: 1 1 130px; padding: 12px; }
        .mini { width: 32px; height: 32px; border-radius: 6px; object-fit: cover; }
        .hint { color: var(--secondary-text-color); font-size: .9em; }
        .center { text-align: center; }
        .fld { display: flex; flex-direction: column; gap: 4px; }
        .fld input { padding: 12px; border-radius: 8px; border: 1px solid var(--divider-color); background: transparent; color: var(--primary-text-color); font: inherit; }
        .tog { display: flex; align-items: center; justify-content: space-between; min-height: 36px; cursor: pointer; }
        .tog input { -webkit-appearance: none; appearance: none; position: relative; flex: none; width: 44px; height: 24px; margin: 0; border-radius: 12px; cursor: pointer;
          background: var(--switch-unchecked-track-color, var(--disabled-color, #bdbdbd)); transition: background .2s; }
        .tog input::before { content: ""; position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%; background: #fff;
          box-shadow: 0 1px 3px rgba(0,0,0,.4); transition: transform .2s; }
        .tog input:checked { background: var(--switch-checked-track-color, var(--primary-color)); }
        .tog input:checked::before { transform: translateX(20px); }
        .tog input:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
        .picbtns { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
        .paste { display: flex; gap: 8px; }
        .paste input { flex: 1; min-width: 0; padding: 12px; border-radius: 8px; border: 1px solid var(--divider-color); background: transparent; color: var(--primary-text-color); font: inherit; }
        .grp { display: flex; flex-direction: column; gap: 8px; }
        .grp > b { font-weight: 500; font-size: .9em; color: var(--secondary-text-color); }
        .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 12px; }
        .tile { display: flex; flex-direction: column; gap: 2px; min-width: 0; padding: 0; border: none; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
        .tile[hidden] { display: none; }
        .tile .pic { position: relative; width: 100%; aspect-ratio: 1; margin-bottom: 4px; border-radius: 10px; overflow: hidden; display: flex; align-items: center; justify-content: center;
          background: var(--secondary-background-color); color: var(--secondary-text-color); }
        .tile .pic img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
        .tile b, .tile span { width: 100%; font-size: .85em; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .tile span { font-weight: 400; color: var(--secondary-text-color); }
        .tile:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 3px; border-radius: 10px; }
        .bar { height: 4px; border-radius: 2px; overflow: hidden; background: var(--divider-color); }
        .bar::after { content: ""; display: block; height: 100%; width: 40%; border-radius: 2px; background: var(--primary-color); animation: slide 1.1s ease-in-out infinite; }
        .prog { height: 6px; border-radius: 3px; overflow: hidden; background: var(--divider-color); }
        .prog i { display: block; height: 100%; border-radius: 3px; background: var(--primary-color); transition: width .6s ease-out; }
        @keyframes slide { from { transform: translateX(-100%); } to { transform: translateX(250%); } }
        .ov { position: fixed; inset: 0; background: rgba(0,0,0,.6); z-index: 9; display: flex; align-items: center; justify-content: center; }
        .dlg { background: var(--card-background-color, #fff); color: var(--primary-text-color); width: min(480px, 94vw); max-height: 85vh;
          border-radius: 16px; display: flex; flex-direction: column; overflow: hidden; }
        .dlg:focus { outline: none; }
        .dh { display: flex; align-items: center; gap: 8px; padding: 12px 16px; border-bottom: 1px solid var(--divider-color); }
        .dh .t { flex: 1; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .dl { overflow: auto; flex: 1; }
        .row { display: flex; align-items: center; gap: 10px; padding: 8px 16px; cursor: pointer; }
        .row:hover { background: var(--secondary-background-color); }
        .row .th { width: 40px; height: 40px; border-radius: 6px; background: var(--secondary-background-color); flex: none; object-fit: cover;
          display: flex; align-items: center; justify-content: center; color: var(--secondary-text-color); }
        .row .n { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        button.b { border: 1px solid var(--divider-color); background: transparent; color: var(--primary-text-color); border-radius: 8px; padding: 6px 12px; cursor: pointer; }
        button.b:disabled { opacity: .5; cursor: default; }
        button.b.pri { background: var(--primary-color); color: var(--text-primary-color, #fff); border: none; }
        .msg { padding: 16px; color: var(--secondary-text-color); }
        .err { color: var(--error-color); }
        .df.form { flex: none; flex-direction: column; }
        .df.form .btns { margin: 0; }
        .df { display: flex; gap: 8px; padding: 10px 16px; border-top: 1px solid var(--divider-color); }
      </style>
      <ha-card ${this._dialog ? "inert" : ""}>
        <div class="top" ${this._menu ? "inert" : ""}>${moving || !(cover || own) ? "" : `<div class="bg" aria-hidden="true"><img id="bgart" src="${esc(cover || own)}" alt="" decoding="sync"></div>`}
        ${head}${moving ? `<div class="arr"><div class="hint">Drag a button to move it. Drag its corner to change the size. ✕ deletes what is on it.${this._info ? ` ${this._info.shared ? "Everyone shares these buttons." : "These are your own buttons; other users have theirs."}` : ""}</div>
          ${this.embedded ? "" : `<button class="b" id="undo">Cancel</button><button class="b pri" id="done" ${this._dirty ? "" : "disabled"}>Save</button>`}</div>` : `<div class="l3">${live ? esc(from) : ""}</div><div class="np">
          <button class="art" id="big" ${cover || own ? "" : "disabled"} title="Show large" aria-label="Show the picture large">${icon(radio ? ICONS.radio : ICONS.music, 44)}${cover || own ? `<img id="art" src="${esc(cover || own)}" alt="" decoding="sync">` : ""}</button>
          <div class="tt ${radio && !skip ? "about" : ""}">${live ? `<div class="l1">${esc(title)}</div><div class="l2">${esc(artist)}</div>` : ""}
          <div class="sk">${live ? this._seekHtml() : ""}</div>
          <div class="ln">${skip ? `<button class="ib" id="pv" ${start ? "disabled" : ""} title="Previous track" aria-label="Previous track">${icon(ICONS.prev, 26)}</button>
              ${inQueue ? `<button class="cnt ${this._unsavedList ? "red" : ""}" id="queue" title="Show all tracks${this._unsavedList ? " (not saved on a button)" : ""}" aria-label="Track ${at.queue_position} of ${at.queue_size}, show all${this._unsavedList ? ". Not saved on a button" : ""}">${at.queue_position}/${at.queue_size}${icon(ICONS.list, 18)}</button>` : ""}
              <button class="ib" id="nx" ${start ? "disabled" : ""} title="Next track" aria-label="Next track">${icon(ICONS.next, 26)}</button>` : ""}</div></div>
        </div>
        <div class="ctl">
          <button class="pp ${playing && !start ? "on" : ""}" id="pp" ${start || pressed || this._moving ? "disabled" : ""} title="${doing}" aria-label="${doing}">${(pressed ? pressed.to === "playing" : playing && !start) ? icon(ICONS.play, 48) : icon(ICONS.pause, 48)}${playing && !start && !pressed && !this._moving ? BARS : ""}</button>
          <div class="vol ${at.is_volume_muted ? "mut" : ""}" ${at.is_volume_muted ? 'title="Muted"' : ""}>${this._mainVolHtml()}</div>${vols ? `<button class="ib" id="vols" aria-haspopup="true" aria-expanded="${this._menu === "vol"}" title="Speaker volumes" aria-label="Speaker volumes">${icon(ICONS.down, 24)}</button>` : ""}
        </div>`}</div>${this._menu ? `<div class="mb" id="mb"></div>` : ""}${volumes}
        <div class="grid ${start ? "frozen" : ""} ${moving ? "moving" : ""} ${playing ? "play" : ""}" ${this._menu ? "inert" : ""}>${btns}</div>
        ${this._err ? `<div class="msg err">${esc(this._err)}</div>` : ""}${this._note ? `<div class="msg" role="status">${esc(this._note)}</div>` : ""}${menu}
      </ha-card>
      ${this._dialog ? this._dialogHtml() : ""}`;
    // The same pictures are put back, so they don't blink.
    pics.forEach((old) => { const now = old && root.getElementById(old.id); if (now && now.getAttribute("src") === old.getAttribute("src")) now.replaceWith(old); });
    this._bind();
    if (scroll) { const dl = root.querySelector(".dl"); if (dl) dl.scrollTop = scroll; }
    if (focus) {
      const el = root.querySelector(focus);
      el?.focus({ preventScroll: true });
      if (el && sel) el.setSelectionRange(...sel);
    }
    // A window keeps the keyboard to itself, and gives it back when it closes.
    const top = this._onTop, now = this._dialog ? "window" : this._menu || "", was = this._modal || "";
    this._modal = now;
    if (now === "window" && was !== now) this._backTo = focus;
    const give = (s) => { if (s && !root.activeElement) root.querySelector(s)?.focus({ preventScroll: true }); };
    if (was === "window" && was !== now) give(this._backTo);
    else if (was && !now) give(was === "vol" ? "#vols" : "#room");
    if (top && !root.activeElement && (was !== now || act || document.activeElement === document.body)) (root.querySelector(".dlg") || top).focus({ preventScroll: true });
  }

  // Follows the slider while it is dragged. One request at a time, so a slow speaker only skips
  // values in between and always ends at the last one.
  async _setVolume(e, value) {
    const all = (this._vols = this._vols || {}), v = (all[e] = all[e] || {});
    v.value = value;
    if (!v.unmuted) { v.unmuted = true; this._unmute([e]); }
    // Show the chosen value until Home Assistant has caught up; it still reports older ones.
    const settle = () => { if (this._drag || v.busy) { v.timer = setTimeout(settle, 500); return; } delete all[e]; this._redraw(); };
    clearTimeout(v.timer);
    v.timer = setTimeout(settle, 2000);
    if (v.busy) return;
    v.busy = true;
    while (v.sent !== v.value) {
      v.sent = v.value;
      try { await this._hass.callService("media_player", "volume_set", { entity_id: e, volume_level: v.sent / 100 }); } catch (_) { break; }
      await new Promise((ok) => setTimeout(ok, 100));
    }
    v.busy = false;
  }
  _volHtml(e, off = false) {
    const vol = this._vols?.[e]?.value ?? Math.round((this._hass.states[e].attributes.volume_level || 0) * 100);
    return `<input class="rng" data-vol="${esc(e)}" type="range" min="0" max="100" value="${vol}" style="--v:${vol}%" aria-label="Volume of ${esc(this._name(e))}" ${off ? "disabled" : ""}>`;
  }
  // Volume of the group: all change, and keep their differences as in the Sonos app.
  _groupVol(group) { return Math.round(group.reduce((n, e) => n + (this._vols?.[e]?.value ?? (this._hass.states[e]?.attributes.volume_level || 0) * 100), 0) / group.length); }
  _setGroupVolume(value) {
    const group = this._group().filter((e) => this._hass.states[e]), busy = group.some((e) => this._vols?.[e]);
    if (!this._gv || !busy || !sameSet(this._gv.group, group))
      this._gv = { group, all: this._groupVol(group), each: group.map((e) => this._vols?.[e]?.value ?? Math.round((this._hass.states[e].attributes.volume_level || 0) * 100)) };
    const { all, each } = this._gv;
    this._gv.value = value;
    group.forEach((e, i) => this._setVolume(e, Math.round(value <= all ? (all ? (each[i] * value) / all : value) : each[i] + ((100 - each[i]) * (value - all)) / (100 - all))));
  }
  _mainVolHtml() {
    const group = this._group().filter((e) => this._hass.states[e]);
    if (group.length < 2) return this._volHtml(this._player);
    const vol = this._gv && group.some((e) => this._vols?.[e]) ? this._gv.value : this._groupVol(group);
    return `<input class="rng" data-vol="*" type="range" min="0" max="100" value="${vol}" style="--v:${vol}%" aria-label="Volume of ${esc(this._label(group))}">`;
  }
  _groupHtml() {
    const m = this._dialog.make, edit = this._canEdit, list = this._members(m), from = m.old ? null : this._copyFrom(m);
    const stops = from && list.length > 1 ? this._group(from).filter((e) => !list.includes(e)) : [];
    const lines = (edit ? this._speakers : list.filter((e) => this._hass.states[e])).map((e) => `<div class="gl ${m.on[e] ? "" : "no"}"><label class="tog">${edit
      ? `<input type="checkbox" role="switch" data-mem="${esc(e)}" aria-label="${esc(this._name(e))}" ${m.on[e] ? "checked" : ""}>` : ""}<span>${esc(this._name(e))}</span></label>
      <div class="vol ${this._hass.states[e].attributes.is_volume_muted ? "mut" : ""}">${this._volHtml(e, !m.on[e])}</div></div>`).join("");
    if (!edit) return `<div class="sec">${lines}</div>`;
    return `<div class="sec"><label class="fld"><span class="hint">Name (optional)</span>
        <input type="text" id="gname" maxlength="60" autocomplete="off" value="${esc(m.name)}" placeholder="${esc(this._names(list))}"></label></div>
      <div class="sec"><div class="hint">Select which speakers you would like to include in the group and set their relative individual volume.</div>${lines}</div>${m.old ? "" : `
      <div class="sec"><label class="fld"><span class="hint">Copy music from</span>
        <select id="from"><option value="">[None]</option>${this._sources.map((e) => `<option value="${esc(e)}" ${e === from ? "selected" : ""}>${esc([this._label(this._group(e)), this._what(e)].filter(Boolean).join(": "))}</option>`).join("")}</select></label>
        ${stops.length ? `<div class="hint">The music moves to the new group, so it stops in ${esc(this._names(stops))}.</div>` : ""}</div>`}`;
  }
  _menuHtml() {
    const d = this._dialog, p = this._p(d.slot), k = d.now?.kind;
    const cap = (kind, label) => `<button class="b pri" data-cap="${kind}">${label}</button>`;
    const buttons = { playlist: cap("playlist", "Capture Playlist") + cap("track", "Capture Track"), track: cap("track", "Capture Track"),
      radio: cap("radio", "Capture Radio"), input: cap("input", "Capture Input") }[k] || "";
    return `
      <div class="sec"><b>Capture what is playing now into this button</b>
        ${!d.now ? `<div class="bar"></div>` : d.now.error ? `<div class="err">${esc(d.now.error)}</div>`
          : buttons ? "" : `<div class="hint">Nothing is playing right now, but you can search, or select from the library.</div>`}
        <div class="btns">${buttons}<button class="b pri" id="find">Search Music</button><button class="b pri" id="library">Select from Library</button></div>
      </div>
      ${p ? `<div class="sec"><b>Change options for button</b>
        <div class="btns">
          <button class="b" id="delpic" ${p.img ? "" : "disabled"}>Delete current picture</button>
          <button class="b" id="uppic">Upload new picture</button>
          <button class="b" id="edit">Edit Options</button>
          <button class="b" id="clear">Clear button</button>
        </div>
        <input type="file" id="pic" accept="image/*" hidden>
        ${d.picErr ? `<div class="err">Couldn't read that picture.</div>` : ""}
        ${this._err ? `<div class="err">${esc(this._err)}</div>` : ""}
      </div>` : ""}
      <div class="sec"><div class="btns"><button class="b" id="arrange">Move and resize buttons</button></div></div>`;
  }
  _formHtml() {
    const f = this._dialog.form, pct = Math.round((f.progress || 0) * 100);
    const prog = `<div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>`;
    if (f.loading) return `<div class="sec"><div>Loading…</div>${f.kind || f.edit ? prog : `<div class="bar"></div>`}<div class="btns"><button class="b" id="cancel">Cancel</button></div></div>`;
    if (!f.edit && !f.data) return `<div class="sec"><div class="err">${esc(f.error)}</div><div class="btns"><button class="b" id="cancel">Back</button></div></div>`;
    const tog = (id, label) => `<label class="tog">${label}<input type="checkbox" role="switch" id="${id}" ${f[id] ? "checked" : ""}></label>`;
    const sub = f.data?.count ? `${f.data.count} track${f.data.count === 1 ? "" : "s"}` : f.data?.sub || f.sub;
    return `<div class="sec">
      ${this._previewHtml()}
      ${isList(f.kind, f.id || f.data?.uri) || (f.orig && f.orig !== f.img) ? `<div class="picbtns">
        ${isList(f.kind, f.id || f.data?.uri) ? `<button class="b" id="newpic" ${f.picking || f.saving ? "disabled" : ""}>Generate new</button>` : ""}
        <button class="b" id="origpic" ${f.picking || f.saving || (f.orig ? f.orig === f.img : !spotifyLink(f.source?.ref)) ? "disabled" : ""}>Restore original</button></div>` : ""}
      ${f.picking ? prog : ""}
      ${sub ? `<div class="hint center">${esc(sub)}</div>` : ""}
      <label class="fld"><span class="hint">Name</span><input type="text" id="lbl" value="${esc(f.name)}" autocomplete="off"></label>
      <div>${tog("showname", "Show name on button")}${isList(f.kind, f.id || f.data?.uri) ? tog("shuffle", "Shuffle") + tog("repeat", "Repeat") : ""}${tog("gfx", "Show picture on button")}</div>
      ${f.list ? `<div><label class="tog">Use live playlist<input type="checkbox" role="switch" id="live" aria-describedby="livetxt" ${f.live ? "checked" : ""} ${f.own || f.saving ? "disabled" : ""}></label>
        <div class="hint" id="livetxt">${f.own ? "This is a local list, so there is no original to follow. You can still reorder, hide and delete tracks."
          : "A live playlist adopts changes from its originator. You can still reorder, hide and delete tracks; your changes are kept locally. If the originator deletes the playlist, it automatically switches to a local list with the latest known contents."}</div>${f.live ? "" : this._missedHtml(f.list.missed)}
        ${f.askUndo ? `<div class="undo"><b>${esc(this._changesText(f.list))}.</b> Undoing this brings back the original order and all tracks. It happens right away and can't be undone, also not with Cancel.</div><div class="lks"><button class="lk red" id="undo2" ${f.busyUndo ? "disabled" : ""}>Undo my changes</button><button class="lk" id="undo0" ${f.busyUndo ? "disabled" : ""}>Keep them</button></div>`
          : f.undone ? `<div class="undo" role="status">Your changes are undone. You hear it the next time you start the playlist.</div>`
          : f.list.changed ? `<div class="lks"><button class="lk" id="undo" ${f.saving ? "disabled" : ""}>Undo my changes</button></div><div class="hint">(${esc(this._changesText(f.list))})</div>` : ""}</div>` : ""}
      </div>`;
  }
  // Below the scrolling part, so Save is always in view.
  _formFoot() {
    if (this._dialog.view === "unsaved") return this._unsavedFoot();
    if (this._dialog.view === "group") {
      const { busy, error, ask, make } = this._dialog, off = busy || this._moving ? "disabled" : "";
      const link = (id, text, red, dis) => `<button class="lk ${red ? "red" : ""}" id="${id}" ${dis || ""}>${text}</button>`;
      const foot = (links) => `<div class="df form">${error ? `<div class="err">${esc(error)}</div>` : ""}${ask ? `<div>${this._isTemporary(make.old) ? "Deleting a temporary group will ungroup the speakers and remove it. If you want to keep the group, select Cancel and then Keep group." : `Are you sure you want to delete group ${esc(this._label(make.old))}? If all you want to do is to have speakers play different things (ungroup), just select one of the speakers, that will deactivate the group but keep it for later selection.`}</div>` : ""}<div class="lks">${links.join("")}</div></div>`;
      if (!this._canEdit) return foot([link("nogroup", "Back")]);
      if (ask) return foot([link("gdel", "Delete Group", true, off), link("gkeep", "Cancel")]);
      return foot([link("create", !make.old ? "Create" : this._isTemporary(make.old) ? "Keep group" : "Save", false, off), ...(make.old ? [link("gask", "Delete Group", true, off)] : []), link("nogroup", "Cancel")]);
    }
    const f = this._dialog.form;
    if (this._dialog.view !== "form" || f.loading || (!f.edit && !f.data)) return "";
    return `<div class="df form">${f.error ? `<div class="err">${esc(f.error)}</div>` : ""}
      ${f.saving ? `<div class="bar"></div>` : ""}
      <div class="btns">
        <button class="b pri" id="save" ${f.saving || f.picking || !f.name.trim() ? "disabled" : ""}>${f.saving ? "Saving…" : "Save"}</button>
        <button class="b" id="cancel" ${f.saving ? "disabled" : ""}>Cancel</button>
      </div></div>`;
  }
  _libraryHtml() {
    const d = this._dialog, q = (d.filter || "").trim().toLowerCase();
    const tile = (it, i) => `<button class="tile" data-lib="${i}" data-name="${esc(it.title.toLowerCase())}" ${q && !it.title.toLowerCase().includes(q) ? "hidden" : ""}>
      <div class="pic">${icon(kindIcon(it.kind === "container" ? it.sub : it.kind, "", ""), 40)}${it.thumb ? `<img src="${esc(it.thumb)}" alt="" loading="lazy">` : ""}</div>
      <b>${esc(it.title)}</b><span>${esc(it.sub)}</span></button>`;
    const group = (name, test) => {
      const tiles = d.lib.map((it, i) => (test(it) ? tile(it, i) : "")).join("");
      return tiles ? `<div class="grp"><b>${name}</b><div class="tiles">${tiles}</div></div>` : "";
    };
    const list = d.libErr ? `<div class="err">${esc(d.libErr)}</div>` : !d.lib ? `<div class="bar"></div>`
      : (d.lib.length > 8 ? `<label class="fld"><input type="search" id="filter" placeholder="Search" aria-label="Search" value="${esc(d.filter || "")}"></label>` : "")
        + (group("Playlists and albums", (x) => ["container", "playlist"].includes(x.kind)) + group("Radio", (x) => ["radio", "input"].includes(x.kind)) + group("Tracks", (x) => x.kind === "track")
          || `<div class="hint">You have no Sonos favorites yet.</div>`);
    return `<div class="sec"><b>From Spotify</b>
        <div class="hint">In Spotify, open a playlist or album, choose Share → Copy link, and paste it here.</div>
        <div class="paste"><input type="text" id="link" inputmode="url" autocomplete="off" aria-label="Spotify link" placeholder="https://open.spotify.com/playlist/…" value="${esc(d.link || "")}">
          <button class="b pri" id="golink">Next</button></div>
        ${d.linkErr ? `<div class="err">${esc(d.linkErr)}</div>` : ""}
      </div>
      <div class="sec"><b>Sonos favorites</b>${list}
        <div class="hint">Playlists you add to favorites in the Sonos app show up here.</div></div>
      <div class="sec"><div class="btns"><button class="b" id="browse">More sources in Home Assistant</button></div></div>`;
  }
  _openLink() {
    const d = this._dialog, t = (d.link || "").trim();
    d.linkErr = /spotify(\.com\/(intl-[\w-]+\/)?|:)(playlist|album|track|episode|show)[/:]\w+/.test(t) ? null : "That doesn't look like a Spotify playlist, album or track link.";
    if (d.linkErr) this._render(); else this._openCapture("link", t, "library");
  }
  _browseHtml() {
    const d = this._dialog;
    if (d.loading) return `<div class="sec"><div class="bar"></div></div>`;
    if (d.error) return `<div class="msg err">${esc(d.error)}</div>`;
    return d.items.map((it, i) => `
      <div class="row" data-k="${i}">
        ${it._img ? `<img class="th" src="${esc(it._img)}" alt="">` : `<div class="th">${icon(it.can_expand ? ICONS.folder : ICONS.music, 22)}</div>`}
        <div class="n">${esc(it.title)}</div>
        ${it.can_play ? `<button class="b pri" data-pick="${i}">Select</button>` : ""}
      </div>`).join("") || `<div class="msg">Nothing here.</div>`;
  }
  _dialogHtml() {
    if (this._dialog.view === "cover") {
      const t = this._track();
      const long = t.radio && (t.text || t.artist.length > 80);
      return `<div class="ov big ${long ? "long" : ""}" id="ov" role="dialog" aria-modal="true" aria-label="${esc(t.title)}, close" tabindex="0"><div class="pi">${icon(ICONS.music, 80)}${t.cover || t.own ? `<img id="bigart" src="${esc(t.cover || t.own)}" alt="" decoding="sync">` : ""}</div>
        <div class="cap"><b>${esc(t.title)}</b><div>${esc(t.artist)}</div>${t.radio && t.from ? `<div>${esc(t.from)}${t.text ? `\n${esc(t.text)}` : ""}</div>` : ""}</div></div>`;
    }
    const d = this._dialog, p = this._p(d.slot), f = d.form;
    const title = d.view === "group" ? (!d.make.old ? "New group" : this._canEdit ? "Edit group" : this._label(d.make.old)) : d.view === "queue" ? `${this._track().from || "Queue"}${d.tracks ? ` (${d.tracks.filter((t) => !t.hidden).length})` : ""}` : d.view === "browse" ? d.stack[d.stack.length - 1]?.title || "More sources"
      : d.view === "library" ? "Select from Library" : d.view === "search" ? "Search" : d.view === "services" ? "Music services" : d.view === "unsaved" ? "Playlist not saved" : d.view === "copying" ? "Making a local copy" : d.view === "slot" || (d.view === "form" && (f.draft || ["search", "slot"].includes(f.from))) ? "Put on a button"
      : d.view === "form" ? (f.edit ? "Edit Options" : f.pick ? "Select from Library" : { playlist: "Capture Playlist", track: "Capture Track", radio: "Capture Radio", input: "Capture Input" }[f.kind])
      : p ? p.title : "Empty button";
    return `<div class="ov" id="ov"><div class="dlg ${d.view === "search" ? "tall" : ""}" tabindex="-1" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="dh">
        ${(["browse", "library", "slot", "services"].includes(d.view) && !d.draft) || (d.view === "search" && d.slot) ? `<button class="b" id="back" aria-label="Back">${icon(ICONS.back, 18)}</button>` : ""}
        ${d.view === "menu" && p?.img ? `<img class="mini" src="${esc(p.img)}" alt="">` : ""}
        <div class="t">${esc(title)}</div>
        ${d.view === "search" && this._hass.user?.is_admin ? `<button class="b" id="services" title="Music services" aria-label="Music services">${icon(ICONS.cog, 18)}</button>` : ""}
        <button class="b" id="close" aria-label="Close">✕</button>
      </div>
      <div class="dl">${d.view === "locked" ? `<div class="sec">Only administrators can change the buttons.</div>` : d.view === "group" ? this._groupHtml() : d.view === "queue" ? this._queueHtml() : d.view === "menu" ? this._menuHtml() : d.view === "form" ? this._formHtml() : d.view === "library" ? this._libraryHtml() : d.view === "search" ? this._searchHtml() : d.view === "slot" ? this._slotHtml() : d.view === "unsaved" ? this._unsavedHtml() : d.view === "copying" ? this._copyingHtml() : d.view === "services" ? this._servicesHtml() : this._browseHtml()}</div>${this._formFoot()}
    </div>${this._trackMenuHtml()}</div>`;
  }

  _bindArrange() {
    const r = this.shadowRoot, grid = r.querySelector(".grid"), els = [...r.querySelectorAll(".grid .slot")];
    const done = r.getElementById("done"), undo = r.getElementById("undo");
    if (done) done.onclick = () => this._endArrange(true);
    if (undo) undo.onclick = () => this._endArrange(false);
    const moveTo = (id, b, dx, dy, resize) => {
      if (!resize) return { x: clamp(b.x + dx, 0, N - b.w), y: clamp(b.y + dy, 0, N - b.h), w: b.w, h: b.h };
      const w = clamp(b.w + dx, 1, N), h = clamp(b.h + dy, 1, N);
      return { x: Math.min(b.x, N - w), y: Math.min(b.y, N - h), w, h };
    };
    const same = (a, b) => ["x", "y", "w", "h"].every((k) => a[k] === b[k]);
    els.forEach((el) => {
      const id = el.dataset.i;
      el.oncontextmenu = (e) => e.preventDefault();
      const rm = el.querySelector(".rm");
      if (rm) rm.onclick = () => this._delete(id);
      el.onpointerdown = (e) => {
        if (e.button || this._drag || e.target.closest(".rm")) return;
        e.preventDefault();
        el.focus({ preventScroll: true });
        const base = this._buttons, b = this._b(id), resize = !!e.target.closest(".rz"), step = (grid.getBoundingClientRect().width + GAP) / N;
        const { offsetWidth: w0, offsetHeight: h0 } = el;
        let rect = b, next = base;
        this._drag = true;
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
        el.classList.add("held");
        el.onpointermove = (m) => {
          if (m.pointerId !== e.pointerId) return;
          const dx = m.clientX - e.clientX, dy = m.clientY - e.clientY;
          if (resize) { el.style.width = Math.max(40, w0 + dx) + "px"; el.style.height = Math.max(40, h0 + dy) + "px"; }
          else el.style.transform = `translate(${dx}px, ${dy}px)`;
          const to = moveTo(id, b, Math.round(dx / step), Math.round(dy / step), resize);
          if (same(to, rect)) return;
          rect = to;
          next = same(to, b) ? base : arrange(base, id, to);
          el.classList.toggle("no", !next);
          // Show the others making room.
          els.forEach((o) => {
            if (o === el) return;
            const at = (next || base).find((x) => x.id === o.dataset.i);
            o.classList.toggle("gone", !at);
            if (at) Object.assign(o.style, pos(at));
          });
        };
        const end = (m, keep) => {
          if (m.pointerId !== e.pointerId) return;
          el.onpointermove = el.onpointerup = el.onpointercancel = null;
          this._drag = false;
          if (keep && next && next !== base) this._edited(next); else this._render();
        };
        el.onpointerup = (m) => end(m, true);
        el.onpointercancel = (m) => end(m, false);
      };
      // Keyboard: arrows move, Shift+arrows resize, Delete deletes.
      el.onkeydown = (e) => {
        if (e.key === "Delete") { this._delete(id); return; }
        const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (!d || this._drag) return;
        e.preventDefault();
        const b = this._b(id), to = moveTo(id, b, ...d, e.shiftKey), next = !same(to, b) && arrange(this._buttons, id, to);
        if (next) this._edited(next);
      };
    });
  }
  _bind() {
    const r = this.shadowRoot;
    if (this._arranging) { this._bindArrange(); return; }
    r.querySelectorAll(".grid .slot").forEach((el) => {
      const i = el.dataset.i;
      let timer = null, down = false;
      const start = (e) => {
        if (e.button) return;
        down = true; this._pressing = true;
        timer = setTimeout(() => { down = false; this._pressing = false; this._openDialog(i); }, LONG_MS);
      };
      const end = () => { clearTimeout(timer); down = this._pressing = false; };
      const tap = () => { const p = this._p(i); if (p && this._start) return; p ? this._play(p, i) : this._openDialog(i); };
      el.addEventListener("pointerdown", start);
      el.addEventListener("pointerup", () => { const tapped = down; end(); if (tapped) tap(); });
      el.addEventListener("keydown", (e) => { // Enter/Space plays, Shift+Enter or the menu key configures
        if (e.repeat) return;
        if (e.key === "ContextMenu" || (e.key === "Enter" && e.shiftKey)) { e.preventDefault(); this._openDialog(i); }
        else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(); }
      });
      ["pointerleave", "pointercancel"].forEach((ev) => el.addEventListener(ev, end));
      // Android's own long press (about 500 ms, with a vibration) cancels the pointer before our timer
      // fires, so open the dialog on that too. A right click on a PC also ends up here.
      el.addEventListener("contextmenu", (e) => { e.preventDefault(); end(); if (!this._dialog) this._openDialog(i); });
    });
    r.getElementById("pp").addEventListener("click", () => this._press());
    const seek = r.getElementById("seek");
    if (seek) {
      seek.addEventListener("pointerdown", () => (this._drag = true));
      ["pointerup", "pointercancel"].forEach((ev) => seek.addEventListener(ev, () => setTimeout(() => (this._drag = false))));
      seek.addEventListener("input", () => { seek.style.setProperty("--v", (seek.value / seek.max) * 100 + "%"); seek.setAttribute("aria-valuetext", `${clock(+seek.value)} of ${clock(+seek.max)}`); });
      seek.addEventListener("change", () => { this._drag = false; this._seek(+seek.value); });
    }
    const click = (id, fn) => { const el = r.getElementById(id); if (el) el.onclick = fn; };
    click("nx", () => this._hass.callService("media_player", "media_next_track", { entity_id: this._player }));
    click("pv", () => this._hass.callService("media_player", "media_previous_track", { entity_id: this._player }));
    click("queue", () => this._openQueue());
    click("big", () => { this._dialog = { view: "cover" }; this._render(); r.getElementById("ov").focus({ preventScroll: true }); });
    click("search", () => this._openSearch());
    click("leave", () => this.page.back());
    click("room", () => { this._menu = !this._menu; this._render(); });
    click("mback", () => { this._menu = this._menu === "groups"; this._render(); });
    click("vols", () => { this._menu = "vol"; this._render(); });
    click("mb", () => { this._menu = false; this._render(); });
    r.querySelector("ha-card").onkeydown = (e) => { if (e.key === "Escape" && this._menu) { this._menu = false; this._render(); } };
    r.querySelectorAll(".tr img").forEach((im) => (im.onerror = () => im.remove()));
    this._watchThumbs();
    r.querySelectorAll("[data-tr]").forEach((el) => (el.onclick = () => { if (!(Date.now() < this._dialog.noClick)) this._jump(+el.dataset.tr); }));
    if (this._dialog?.view === "queue") this._bindQueue();
    r.querySelectorAll("[data-sp]").forEach((el) => (el.onclick = () => this._select(el.dataset.sp.split(","))));
    r.querySelectorAll("input[data-vol]").forEach((v) => {
    const set = () => {
      if (v.dataset.vol === "*") this._setGroupVolume(+v.value);
      else { this._gv = null; this._setVolume(v.dataset.vol, +v.value); } // the group's slider goes on from here
      const group = this._group();
      r.querySelectorAll("input[data-vol]").forEach((x) => { // the others follow at once
        const e = x.dataset.vol, now = x === v ? null : e === "*" ? (v.dataset.vol === "*" ? null : this._groupVol(group.filter((y) => this._hass.states[y]))) : this._vols?.[e]?.value;
        if (now != null) { x.value = now; x.style.setProperty("--v", now + "%"); }
      });
    };
    v.addEventListener("pointerdown", () => (this._drag = true));
    // "change" doesn't fire when the value ends up unchanged, so release on pointer end too.
    ["pointerup", "pointercancel"].forEach((ev) => v.addEventListener(ev, () => setTimeout(() => (this._drag = false))));
    v.addEventListener("input", () => {
      v.style.setProperty("--v", v.value + "%");
      set();
    });
    v.addEventListener("change", () => {
      set();
      this._drag = false;
    });
    });
    click("group", () => { this._menu = "groups"; this._err = null; this._render(); });
    click("newgroup", () => this._editGroup(null));
    r.querySelectorAll("[data-g]").forEach((el) => (el.onclick = () => this._editGroup(el.dataset.g.split(","))));
    click("pauseall", () => this._pauseAll());
    r.querySelectorAll("[data-tg]").forEach((el) => (el.onclick = () => this._turn(el.dataset.tg)));

    this._readLists();
    if (!this._dialog) return;
    const d = this._dialog;
    const on = (id, fn, ev = "onclick") => { const el = r.getElementById(id); if (el) el[ev] = fn; };
    on("close", () => this._closeDialog());
    if (d.view === "cover") on("ov", () => this._closeDialog()); // nothing to lose here
    // Clicking outside does nothing on purpose: it is too easy to lose what you were editing.
    on("ov", (e) => { if (e.key !== "Escape") return; if (d.menu) this._closeTrackMenu(); else this._closeDialog(); }, "onkeydown");
    // menu
    r.querySelectorAll("[data-cap]").forEach((el) => (el.onclick = () => this._openCapture(el.dataset.cap)));
    on("delpic", () => this._setPicture(null));
    on("uppic", () => r.getElementById("pic").click());
    on("pic", (e) => this._upload(e.target.files[0]), "onchange");
    on("edit", () => this._openEdit());
    on("arrange", () => { this._arranging = true; this._closeDialog(); });
    on("find", () => this._openSearch());
    if (d.view === "search") {
      this._bindFound();
      on("q", (e) => { this._search.q = e.target.value; this._typed(); }, "oninput");
      on("q", (e) => { if (e.key === "Enter") { e.target.blur(); this._typed(true); } }, "onkeydown"); // blur: puts the phone's keyboard away
    }
    if (d.view === "group") {
      const at = (key) => r.querySelectorAll(`[data-${key}]`), ask = (v) => () => { d.ask = v; d.error = null; this._render(); };
      on("nogroup", () => this._toGroups());
      on("create", () => this._saveGroup());
      on("gask", ask(true));
      on("gkeep", ask(false));
      on("gdel", () => this._deleteGroup());
      on("gname", (e) => (d.make.name = e.target.value), "oninput");
      at("mem").forEach((el) => (el.onchange = () => { d.make.on[el.dataset.mem] = el.checked; d.error = null; this._render(); }));
      const sel = r.getElementById("from");
      if (sel) { // drawing again would close the list
        sel.onpointerdown = sel.onfocus = () => (this._drag = true);
        sel.onblur = () => { this._drag = false; };
        sel.onchange = () => { this._drag = false; d.make.from = sel.value || null; this._render(); };
      }
    }
    on("services", () => this._openServices());
    r.querySelectorAll("[data-login]").forEach((el) => (el.onclick = () => this._login(el.dataset.login, el.dataset.s)));
    r.querySelectorAll("[data-ask]").forEach((el) => (el.onclick = () => { d.ask = el.dataset.ask || null; d.note = null; this._render(); }));
    r.querySelectorAll("[data-to]").forEach((el) => (el.onclick = () => { d.slot = el.dataset.to; if (d.draft) this._openDraft(d.draft, "slot"); else this._saveFound(d.item, "slot"); }));
    on("library", () => this._setView("library"));
    on("browse", () => this._setView("browse"));
    on("link", (e) => (d.link = e.target.value), "oninput");
    on("link", (e) => { if (e.key === "Enter") this._openLink(); }, "onkeydown");
    on("golink", () => this._openLink());
    on("filter", (e) => {
      d.filter = e.target.value;
      const q = d.filter.trim().toLowerCase();
      r.querySelectorAll(".tile").forEach((t) => (t.hidden = !t.dataset.name.includes(q)));
    }, "oninput");
    r.querySelectorAll(".tile").forEach((el) => {
      const it = d.lib[+el.dataset.lib], im = el.querySelector("img");
      el.onclick = () => this._openCapture(it.source, it.ref, "library");
      if (im) im.onerror = () => im.remove(); // the icon is behind it
    });
    on("clear", () => this._choose(d, null));
    // capture / edit form
    on("lbl", (e) => { d.form.name = e.target.value; this._updatePreview(); r.getElementById("save").disabled = !d.form.name.trim() || !!d.form.saving || !!d.form.picking; }, "oninput");
    on("lbl", (e) => { if (e.key === "Enter") this._saveForm(); }, "onkeydown");
    click("uput", () => { this._dialog = { view: "slot", slot: null, item: { title: d.draft.title || "the playlist" }, draft: d.draft, then: d.then }; this._render(); });
    click("ugo", () => { this._dialog = null; this._play(...d.then, true); });
    click("uno", () => this._closeDialog());
    click("uforget", () => this._forgetDraft());
    click("cclose", () => this._closeDialog());
    click("cplay", () => { this._dialog = null; this._play(d.p, d.play); });
    click("undo", () => { d.form.askUndo = true; this._render(); });
    click("undo0", () => { d.form.askUndo = false; this._render(); });
    click("undo2", () => this._undoChanges());
    ["shuffle", "repeat", "live"].forEach((id) => on(id, (e) => (d.form[id] = e.target.checked), "onchange"));
    // A button needs a name or a picture, so switching one off switches the other on.
    [["showname", "gfx"], ["gfx", "showname"]].forEach(([id, other]) => on(id, (e) => {
      d.form[id] = e.target.checked;
      if (!d.form[id]) d.form[other] = r.getElementById(other).checked = true;
      this._updatePreview();
    }, "onchange"));
    on("save", () => this._saveForm());
    on("cancel", () => { const to = d.form.from; if (to === "browse") { d.view = to; d.form = null; this._render(); } else this._setView(to); });
    on("newpic", () => this._newPicture());
    on("origpic", () => this._originalPicture());
    // HA's media browser
    on("back", () => { if (d.view === "services") this._openSearch(); else if (d.view === "slot") { this._dialog = null; this._openSearch(); } else if (d.stack.length) { d.stack.pop(); this._browse(); } else this._setView(d.view === "browse" ? "library" : "menu"); });
    r.querySelectorAll(".row[data-k]").forEach((row) => {
      row.onclick = (e) => {
        const it = d.items[+row.dataset.k];
        const pick = e.target.closest("[data-pick]");
        if (pick || (it.can_play && !it.can_expand)) {
          this._pickBrowsed(it);
        } else if (it.can_expand) {
          d.stack.push({ id: it.media_content_id, type: it.media_content_type, title: it.title });
          this._browse();
        }
      };
    });
  }
}

class SonosSelectorCardEditor extends HTMLElement {
  setConfig(c) { this._config = c; this._draw(); }
  set hass(h) { this._hass = h; if (this._form) this._form.hass = h; if (this._layout?._config) this._layout.hass = h; }
  _emit(config) { this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true })); }
  _draw() {
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (s) => ({ entity: "Sonos player", pick: "Only show the speakers I choose", others: "More speakers (optional)", title: "Title (optional)",
        button: "Show as button", icon: "Icon (optional)", cover: "Show the cover while music plays" }[s.name]);
      this._form.computeHelper = (s) => ({ pick: "Otherwise all your Sonos speakers are in the list at the top, also new ones. They use the same buttons, and can be grouped.",
        button: "A small button that opens the player on the whole screen. Hold it to play or pause.",
        icon: "Without an icon it shows moving bars while music plays, and a pause sign when not." }[s.name]);
      this._form.addEventListener("value-changed", (e) => {
        const config = { ...e.detail.value };
        if (config.entity !== this._config.entity) delete config.layout; // it was made for the other speaker's buttons
        if (!config.others?.length) delete config.others;
        ["pick", "button", "icon", "cover"].forEach((k) => { if (!config[k]) delete config[k]; });
        this._emit(config);
      });
      this.appendChild(this._form);
      this._layout = document.createElement("sonos-selector-card");
      this._layout.embedded = this._layout._arranging = true;
      // Moving buttons only changes the card's configuration, so Save and Cancel in the dialog work as usual.
      this._layout.onLayout = () => {
        const { layout: _, ...config } = this._config, first = this._first;
        const layout = this._layout._dirty ? this._layout._draft() : first;
        this._sent = layout?.rev;
        this._emit(layout ? { ...config, layout } : config);
      };
      this._layout.style.cssText = "display:block;max-width:420px;margin:16px auto 0";
      this.appendChild(this._layout);
    }
    const tile = !!this._config.button, pick = !!this._config.pick;
    if (this._tile !== tile || this._pick !== pick) {
      this._tile = tile;
      this._pick = pick;
      this._form.schema = [
        { name: "entity", required: true, selector: { entity: { domain: "media_player", integration: "sonos" } } },
        { name: "pick", selector: { boolean: {} } },
        ...(pick ? [{ name: "others", selector: { entity: { domain: "media_player", integration: "sonos", multiple: true } } }] : []),
        { name: "title", selector: { text: {} } },
        { name: "button", selector: { boolean: {} } },
        ...(tile ? [{ name: "icon", selector: { icon: {} } }, { name: "cover", selector: { boolean: {} } }] : []),
      ];
    }
    this._layout.style.display = this._config.entity && !tile ? "block" : "none"; // a button has nothing to arrange
    // Our own changes come back here; only pass on others (another speaker, undo, the code editor).
    const { entity, layout } = this._config;
    if (entity && (this._layout._config?.entity !== entity || layout?.rev !== this._sent)) {
      this._first = layout; this._sent = layout?.rev;
      this._layout.setConfig({ entity, layout });
    }
    if (this._hass && this._layout._config) this._layout.hass = this._hass;
    this._form.hass = this._hass;
    this._form.data = this._config;
  }
}

if (!customElements.get("sonos-selector-card")) {
  customElements.define("sonos-selector-card", SonosSelectorCard);
  customElements.define("sonos-selector-card-editor", SonosSelectorCardEditor);
}
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === "sonos-selector-card")) window.customCards.push({
  type: "sonos-selector-card",
  name: "Sonos Selector",
  description: "Preset buttons in any size, play/pause, volume and grouping for your Sonos players.",
});
