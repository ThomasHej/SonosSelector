/* Sonos Selector card: 4 preset buttons + play/pause + volume for one Sonos player. */
const ICONS = {
  play: "M8 5v14l11-7z",
  pause: "M6 19h4V5H6v14zm8-14v14h4V5h-4z",
  back: "M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z",
  plus: "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z",
  folder: "M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z",
  music: "M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z",
  playlist: "M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18c-.31-.11-.65-.18-1-.18-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3V8h3V6h-5z",
  radio: "M3.24 6.15C2.51 6.43 2 7.17 2 8v12c0 1.1.89 2 2 2h16c1.11 0 2-.9 2-2V8c0-1.11-.89-2-2-2H8.3l8.26-3.34L15.88 1 3.24 6.15zM7 20c-1.66 0-3-1.34-3-3s1.34-3 3-3 3 1.34 3 3-1.34 3-3 3zm13-8h-2v-2h-2v2H4V8h16v4z",
  album: "M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14.5c-2.49 0-4.5-2.01-4.5-4.5S9.51 7.5 12 7.5s4.5 2.01 4.5 4.5-2.01 4.5-4.5 4.5zm0-5.5c-.55 0-1 .45-1 1s.45 1 1 1 1-.45 1-1-.45-1-1-1z",
  artist: "M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z",
  next: "M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z",
  vol: "M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4z",
};
const icon = (p, s = 24) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><path fill="currentColor" d="${p}"/></svg>`;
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
const SLOTS = 4;
const LONG_MS = 600;

class SonosSelectorCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._presets = Array(SLOTS).fill(null);
    this._loaded = false;
    this._dialog = null; // {slot, view: menu|form|browse, now, form, stack, items, loading, error}
    this._drag = false;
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
      this._presets = Array(SLOTS).fill(null); // never show or save another speaker's presets
      this._dialog = null;
      this._err = null;
    }
    this._config = config;
    this._loaded = false;
    this._shown = this._playingKey = undefined;
    this._activeId = null;
  }
  connectedCallback() { this._loaded = false; } // pick up changes made on other devices
  disconnectedCallback() { this._drag = this._pressing = false; }
  getCardSize() { return 5; }

  set hass(hass) {
    this._hass = hass;
    if (!this._loaded) { this._loaded = true; this._loadPresets(); }
    const a = this._state?.attributes, playing = `${this._state?.state}|${a?.media_content_id}`;
    if (playing !== this._playingKey) { this._playingKey = playing; this._refreshActive(); }
    // hass changes on every state update in the house; only redraw when our speaker changed.
    if (!this._drag && !this._pressing && !this._dialog && (!this._shown || this._shown !== this._state)) this._render();
  }

  get _key() { return "sonos_selector_" + this._config.entity.replace(/\W/g, "_"); }
  get _state() { return this._hass.states[this._config.entity]; }

  async _fetchPresets(key) {
    const r = await this._hass.callWS({ type: "frontend/get_user_data", key });
    return Array.isArray(r?.value) ? Array.from({ length: SLOTS }, (_, i) => r.value[i] || null) : null;
  }
  async _loadPresets() {
    const key = this._key, n = this._storeN;
    let presets = null;
    try { presets = await this._fetchPresets(key); } catch (e) {
      try { presets = JSON.parse(localStorage.getItem(key)); } catch (_) {}
    }
    if (key !== this._key || n !== this._storeN) return; // entity changed or a preset was saved meanwhile
    if (presets) this._presets = presets;
    if (!this._drag && !this._pressing && !this._dialog) this._render();
  }
  // Saves are queued so two quick changes can't overwrite each other.
  _store(slot, p) {
    const key = this._key, entity = this._config.entity, n = ++this._storeN;
    this._presets = this._presets.map((x, i) => (i === slot ? p : x));
    this._err = null;
    this._render();
    const local = this._presets;
    return (this._saving = this._saving.then(() => this._save(key, entity, slot, p, local, n)));
  }
  async _save(key, entity, slot, p, local, n) {
    let all = local, old;
    try {
      // Start from what HA has now: another device may have changed the other slots.
      const latest = await this._fetchPresets(key);
      if (latest) { old = latest[slot]; all = latest.map((x, i) => (i === slot ? p : x)); }
      await this._hass.callWS({ type: "frontend/set_user_data", key, value: all });
    } catch (e) {
      if (key === this._key) {
        this._err = "Couldn't save the button to Home Assistant: " + (e.message || e);
        if (this._dialog?.view !== "form") this._render();
      }
      return;
    }
    try { localStorage.setItem(key, JSON.stringify(all)); } catch (_) {}
    if (key === this._key && n === this._storeN) {
      this._presets = all;
      if (!this._dialog && !this._drag && !this._pressing) this._render();
    }
    // The new preset is safely stored, so the playlist captured for the old one can go.
    if (old?.own && !all.some((x) => x?.id === old.id)) this._removePlaylist(entity, old.id);
  }
  async _removePlaylist(entity, id) {
    try { await this._hass.callWS({ type: "sonos_selector/remove", entity_id: entity, playlist: id }); }
    catch (e) { console.warn("Sonos Selector: couldn't delete playlist", id, e); }
  }

  _ws(cmd, data = {}, entity = this._config.entity) {
    return this._hass.callWS({ type: "sonos_selector/" + cmd, entity_id: entity, ...data });
  }
  async _play(p, slot) {
    const kind = kindOf(p);
    this._err = null;
    if (!kind) {
      this._hass.callService("media_player", "play_media", {
        entity_id: this._config.entity, media_content_id: p.id, media_content_type: p.type,
      })?.catch(() => this._loadPresets()); // HA shows the error; the preset may have changed on another device
      return;
    }
    const n = (this._playN = (this._playN || 0) + 1);
    this._starting = slot;
    this._render();
    let err = null;
    try {
      await this._ws("play", { kind, preset_id: p.id, meta: p.meta || "", shuffle: p.shuffle !== false, repeat: p.repeat !== false });
    } catch (e) { err = "Couldn't play: " + (e.message || e); }
    if (n !== this._playN) return; // another button was tapped meanwhile
    this._starting = null;
    this._err = err;
    if (err) this._loadPresets();
    this._refreshActive();
    if (!this._dialog && !this._drag && !this._pressing) this._render();
  }
  async _refreshActive() {
    const n = (this._activeN = (this._activeN || 0) + 1);
    let id = null;
    try { id = (await this._ws("active"))?.id || null; } catch (_) {}
    if (n !== this._activeN || id === this._activeId) return;
    this._activeId = id;
    if (!this._dialog && !this._drag && !this._pressing) this._render();
  }
  _isActive(p) {
    const a = this._state?.attributes;
    if (!p || !a || this._state.state !== "playing") return false;
    if (this._activeId) return p.id === this._activeId;
    if (a.media_content_id === p.id || (!!a.media_playlist && a.media_playlist === p.id)) return true;
    if (kindOf(p) === "radio") return !!a.media_channel && a.media_channel === p.name;
    return !p.own && !!a.media_playlist && a.media_playlist === p.name;
  }

  // ---- dialog / browsing ----
  async _openDialog(slot) {
    const d = (this._dialog = { slot, view: "menu", now: null, stack: [], items: [], loading: true });
    this._render();
    try { d.now = await this._ws("now"); } catch (e) { d.now = { kind: "none", error: e.message || String(e) }; }
    if (this._dialog === d && d.view === "menu") this._render();
  }
  _closeDialog() { this._dialog = null; this._render(); }
  _setView(view) {
    const d = this._dialog;
    d.view = view; d.form = null;
    this._render();
    if (view === "browse") { d.stack = []; this._browse(); }
  }
  async _browse() {
    const d = this._dialog;
    const top = d.stack[d.stack.length - 1];
    const seq = (d.seq = (d.seq || 0) + 1);
    d.loading = true; d.error = null;
    this._render();
    let items = [], error = null;
    try {
      const msg = { type: "media_player/browse_media", entity_id: this._config.entity };
      if (top) { msg.media_content_id = top.id; msg.media_content_type = top.type; }
      items = (await this._hass.callWS(msg)).children || [];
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
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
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
  async _openCapture(kind) {
    const d = this._dialog, a = this._state.attributes;
    const f = (d.form = { kind, loading: true, name: "", shuffle: true, repeat: true, gfx: true });
    d.view = "form";
    this._render();
    const active = this._presets.find((p) => p && this._isActive(p));
    const hint = kind === "playlist" ? a.media_playlist || active?.title : kind === "track" ? a.media_title : a.media_channel || a.source;
    try {
      f.data = await this._ws("preview", { kind, name: hint || "" });
      f.name = f.data.title;
      f.img = f.data.image;
    } catch (e) { f.error = e.message || String(e); }
    f.loading = false;
    if (this._dialog === d && d.form === f) this._render();
  }
  _openEdit() {
    const d = this._dialog, p = this._presets[d.slot];
    d.view = "form";
    d.form = { edit: true, kind: kindOf(p), name: p.title, img: p.img, sub: p.sub,
      shuffle: p.shuffle !== false, repeat: p.repeat !== false, gfx: p.gfx !== false };
    this._render();
  }
  async _saveForm() {
    const d = this._dialog, f = d.form, entity = this._config.entity;
    if (f.saving || f.loading || !f.name.trim()) return;
    const title = f.name.trim(), play = f.kind === "playlist" ? { shuffle: f.shuffle, repeat: f.repeat } : {};
    if (f.edit) { await this._choose(d, { ...this._presets[d.slot], title, gfx: f.gfx, ...play }); return; }
    if (f.kind !== "playlist") {
      await this._choose(d, { kind: f.kind, id: f.data.uri, meta: f.data.meta, type: "music", title, name: f.data.title,
        cls: f.kind === "radio" ? "radio" : "track", sub: f.data.artist || "", img: f.img, gfx: f.gfx });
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
    await this._choose(d, { kind: "playlist", own: true, id: cap.id, type: cap.type, cls: "playlist", title, sub: "", img: f.img, gfx: f.gfx, ...play });
  }
  // Picture changes in the menu are saved right away.
  _setPicture(img) {
    const slot = this._dialog.slot, p = this._presets[slot];
    this._store(slot, { ...p, img, gfx: img ? true : p.gfx });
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
  async _chooseItem(d, it) {
    const img = it._img || (it.thumbnail ? await this._signed(it.thumbnail) : null) || null;
    await this._choose(d, { id: it.media_content_id, type: it.media_content_type, title: it.title, name: it.title, cls: it.media_class, sub: "", img });
  }
  async _signed(t) {
    try {
      if (t.startsWith("/")) t = (await this._hass.callWS({ type: "auth/sign_path", path: t })).path;
      return t.startsWith("/") ? this._hass.hassUrl(t) : t;
    } catch (_) { return null; }
  }
  // ---- render ----
  _render() {
    if (!this._hass || !this._config) return;
    const s = this._state;
    if (!s) { this.shadowRoot.innerHTML = `<ha-card><div style="padding:16px">Entity not found: ${esc(this._config.entity)}</div></ha-card>`; return; }
    const playing = s.state === "playing";
    const vol = Math.round((s.attributes.volume_level || 0) * 100);
    const at = s.attributes, inQueue = at.queue_position > 0 && at.queue_size > 0;
    const live = playing || s.state === "paused";
    const btns = this._presets.map((p, i) => `
      <div class="slot ${p ? "" : "empty"} ${p && p.gfx === false ? "txt" : ""} ${this._isActive(p) ? "active" : ""} ${this._starting === i ? "wait" : ""}" data-i="${i}"
        role="button" tabindex="0" aria-label="${esc(p ? p.title : `Empty button ${i + 1}`)}" title="${p ? "" : "Hold to set"}">
        ${p && p.gfx !== false ? (p.img ? `<img src="${esc(p.img)}" alt="">` : `<div class="bigic">${icon(kindIcon(p.cls, p.type, p.title), 64)}</div>`) : ""}
        <div class="lbl">${p ? `<b>${esc(p.title)}</b><span>${esc(p.sub)}</span>` : icon(ICONS.plus, 32) + "<span>Hold to set</span>"}</div>
      </div>`).join("");

    // Rebuilding the DOM loses focus and scroll position; put them back afterwards.
    const root = this.shadowRoot, act = root.activeElement;
    const focus = act && (act.id ? "#" + act.id : act.dataset.i ? `.slot[data-i="${act.dataset.i}"]` : null);
    const sel = act?.id === "lbl" ? [act.selectionStart, act.selectionEnd] : null;
    const scroll = root.querySelector(".dl")?.scrollTop;
    this._shown = s;
    root.innerHTML = `
      <style>
        ha-card { padding: 12px; }
        .title { font-size: 1.1em; font-weight: 500; margin: 0 4px 10px; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .slot { position: relative; aspect-ratio: 1; border-radius: 16px; overflow: hidden; cursor: pointer; user-select: none;
          -webkit-user-select: none; touch-action: manipulation; display: flex; align-items: flex-end;
          background: var(--secondary-background-color); border: 2px solid transparent; box-sizing: border-box; }
        .slot:focus-visible { outline: 3px solid var(--primary-color); outline-offset: 2px; }
        .slot.active { border-color: var(--primary-color); }
        .bigic { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding-bottom: 28px; color: var(--secondary-text-color); }
        .slot.txt { align-items: center; justify-content: center; text-align: center; background: var(--primary-color); color: var(--text-primary-color, #fff); }
        .slot.txt .lbl { align-items: center; background: none; }
        .slot.txt .lbl b { white-space: normal; font-size: 1.15em; }
        .slot.empty { align-items: center; justify-content: center; color: var(--secondary-text-color); border: 2px dashed var(--divider-color); }
        .slot img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
        .lbl { position: relative; width: 100%; padding: 8px; box-sizing: border-box; display: flex; flex-direction: column; }
        .slot:not(.empty) .lbl { background: linear-gradient(transparent, rgba(0,0,0,.75)); color: #fff; }
        .slot.empty .lbl { align-items: center; }
        .lbl b { font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .lbl span { font-size: .75em; opacity: .8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .slot.wait::after { content: ""; position: absolute; inset: 0; margin: auto; width: 44px; height: 44px; border-radius: 50%; box-sizing: border-box;
          border: 4px solid rgba(255,255,255,.35); border-top-color: #fff; background: rgba(0,0,0,.35); animation: spin .8s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .np { display: flex; align-items: baseline; gap: 10px; margin: 14px 4px 0; min-height: 1.4em; }
        .np .tt { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: .95em; }
        .np .tt span, .np .cnt { color: var(--secondary-text-color); }
        .np .cnt { flex: none; font-size: .85em; font-variant-numeric: tabular-nums; }
        .ctl { display: flex; align-items: center; gap: 6px; margin-top: 8px; padding: 0 4px; }
        .ctl button { border: none; border-radius: 50%; cursor: pointer; flex: none; padding: 0; display: flex; align-items: center; justify-content: center;
          -webkit-tap-highlight-color: transparent; transition: transform .12s, background .2s; }
        .ctl button:active { transform: scale(.92); }
        .ctl button:focus-visible, .b:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
        .pp { width: 52px; height: 52px; background: var(--primary-color); color: var(--text-primary-color, #fff); box-shadow: 0 2px 8px rgba(0,0,0,.25); }
        .nx { width: 44px; height: 44px; background: transparent; color: var(--primary-text-color); }
        .nx:hover { background: var(--secondary-background-color); }
        .nx:disabled { opacity: .3; cursor: default; background: none; }
        .vol { flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; margin-left: 8px; color: var(--secondary-text-color); }
        .vol svg { flex: none; }
        #vol { --v: 0%; -webkit-appearance: none; appearance: none; flex: 1; min-width: 0; height: 44px; margin: 0; background: transparent; outline: none; cursor: pointer; }
        #vol::-webkit-slider-runnable-track { height: 6px; border-radius: 3px;
          background: linear-gradient(to right, var(--primary-color) var(--v), var(--divider-color, #ccc) var(--v)); }
        #vol::-webkit-slider-thumb { -webkit-appearance: none; width: 20px; height: 20px; margin-top: -7px; border-radius: 50%; border: none; background: var(--primary-color);
          box-shadow: 0 1px 4px rgba(0,0,0,.35); transition: transform .12s; }
        #vol:active::-webkit-slider-thumb { transform: scale(1.25); }
        #vol::-moz-range-track { height: 6px; border-radius: 3px; background: var(--divider-color, #ccc); }
        #vol::-moz-range-progress { height: 6px; border-radius: 3px; background: var(--primary-color); }
        #vol::-moz-range-thumb { width: 20px; height: 20px; border: none; border-radius: 50%; background: var(--primary-color); box-shadow: 0 1px 4px rgba(0,0,0,.35); }
        #vol:focus-visible::-webkit-slider-thumb { outline: 2px solid var(--primary-color); outline-offset: 3px; }
        .sec { padding: 16px; display: flex; flex-direction: column; gap: 12px; }
        .sec + .sec { border-top: 1px solid var(--divider-color); }
        .btns { display: flex; flex-wrap: wrap; gap: 8px; }
        .btns .b { flex: 1 1 130px; padding: 12px; }
        .mini { width: 32px; height: 32px; border-radius: 6px; object-fit: cover; }
        .cover { width: 140px; height: 140px; border-radius: 12px; object-fit: cover; align-self: center; display: flex; align-items: center; justify-content: center;
          background: var(--secondary-background-color); color: var(--secondary-text-color); }
        .hint { color: var(--secondary-text-color); font-size: .9em; }
        .center { text-align: center; }
        .fld { display: flex; flex-direction: column; gap: 4px; }
        .fld input { padding: 12px; border-radius: 8px; border: 1px solid var(--divider-color); background: transparent; color: var(--primary-text-color); font: inherit; }
        .tog { display: flex; align-items: center; justify-content: space-between; min-height: 36px; cursor: pointer; }
        .tog input { width: 22px; height: 22px; margin: 0; accent-color: var(--primary-color); }
        .bar { height: 4px; border-radius: 2px; overflow: hidden; background: var(--divider-color); }
        .bar::after { content: ""; display: block; height: 100%; width: 40%; border-radius: 2px; background: var(--primary-color); animation: slide 1.1s ease-in-out infinite; }
        @keyframes slide { from { transform: translateX(-100%); } to { transform: translateX(250%); } }
        .ov { position: fixed; inset: 0; background: rgba(0,0,0,.6); z-index: 9; display: flex; align-items: center; justify-content: center; }
        .dlg { background: var(--card-background-color, #fff); color: var(--primary-text-color); width: min(480px, 94vw); max-height: 85vh;
          border-radius: 16px; display: flex; flex-direction: column; overflow: hidden; }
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
        .df { display: flex; gap: 8px; padding: 10px 16px; border-top: 1px solid var(--divider-color); }
      </style>
      <ha-card>
        ${this._config.title ? `<div class="title">${esc(this._config.title)}</div>` : ""}
        <div class="grid">${btns}</div>
        <div class="np">
          <div class="tt">${live && at.media_title ? `${esc(at.media_title)}${at.media_artist ? ` <span>· ${esc(at.media_artist)}</span>` : ""}` : ""}</div>
          ${live && inQueue ? `<div class="cnt" title="Track ${at.queue_position} of ${at.queue_size}">${at.queue_position}/${at.queue_size}</div>` : ""}
        </div>
        <div class="ctl">
          <button class="pp" id="pp" title="${playing ? "Pause" : "Play"}" aria-label="${playing ? "Pause" : "Play"}">${icon(playing ? ICONS.pause : ICONS.play, 30)}</button>
          <button class="nx" id="nx" title="Next track" aria-label="Next track" ${live && (inQueue || at.media_duration) ? "" : "disabled"}>${icon(ICONS.next, 28)}</button>
          <div class="vol">${icon(ICONS.vol, 20)}<input id="vol" type="range" min="0" max="100" value="${vol}" style="--v:${vol}%" aria-label="Volume"></div>
        </div>
        ${this._err ? `<div class="msg err">${esc(this._err)}</div>` : ""}
      </ha-card>
      ${this._dialog ? this._dialogHtml() : ""}`;
    this._bind();
    if (scroll) { const dl = root.querySelector(".dl"); if (dl) dl.scrollTop = scroll; }
    if (focus) {
      const el = root.querySelector(focus);
      el?.focus({ preventScroll: true });
      if (el && sel) el.setSelectionRange(...sel);
    }
  }

  _menuHtml() {
    const d = this._dialog, p = this._presets[d.slot], k = d.now?.kind;
    const cap = (kind, label) => `<button class="b pri" data-cap="${kind}">${label}</button>`;
    const buttons = { playlist: cap("playlist", "Capture Playlist") + cap("track", "Capture Track"), track: cap("track", "Capture Track"),
      radio: cap("radio", "Capture Radio"), input: cap("input", "Capture Input") }[k];
    return `
      <div class="sec"><b>Capture what is playing now into this button</b>
        ${!d.now ? `<div class="bar"></div>` : buttons ? `<div class="btns">${buttons}</div>`
          : d.now.error ? `<div class="err">${esc(d.now.error)}</div>` : `<div class="hint">Nothing is playing. Start some music, then hold the button again.</div>`}
      </div>
      ${p ? `<div class="sec"><b>Change options for button</b>
        <div class="btns">
          <button class="b" id="delpic" ${p.img ? "" : "disabled"}>Delete current picture</button>
          <button class="b" id="uppic">Upload new picture</button>
          <button class="b" id="edit">Edit Options</button>
        </div>
        <input type="file" id="pic" accept="image/*" hidden>
        ${d.picErr ? `<div class="err">Couldn't read that picture.</div>` : ""}
        ${this._err ? `<div class="err">${esc(this._err)}</div>` : ""}
      </div>` : ""}
      <div class="sec"><div class="btns">
        <button class="b" id="browse">Choose from library</button>
        ${p ? `<button class="b" id="clear">Clear button</button>` : ""}
      </div></div>`;
  }
  _formHtml() {
    const f = this._dialog.form;
    if (f.loading) return `<div class="sec"><div>Loading…</div><div class="bar"></div><div class="btns"><button class="b" id="cancel">Cancel</button></div></div>`;
    if (!f.edit && !f.data) return `<div class="sec"><div class="err">${esc(f.error)}</div><div class="btns"><button class="b" id="cancel">Back</button></div></div>`;
    const tog = (id, label) => `<label class="tog">${label}<input type="checkbox" id="${id}" ${f[id] ? "checked" : ""}></label>`;
    const sub = f.data?.count ? `${f.data.count} track${f.data.count === 1 ? "" : "s"}` : f.data?.artist || f.sub;
    return `<div class="sec">
      ${f.img ? `<img class="cover" src="${esc(f.img)}" alt="">` : `<div class="cover">${icon(kindIcon(f.kind, "", f.name), 64)}</div>`}
      ${sub ? `<div class="hint center">${esc(sub)}</div>` : ""}
      <label class="fld"><span class="hint">Name</span><input type="text" id="lbl" value="${esc(f.name)}" autocomplete="off"></label>
      <div>${f.kind === "playlist" ? tog("shuffle", "Shuffle") + tog("repeat", "Repeat") : ""}${tog("gfx", "Show picture on button")}</div>
      ${f.error ? `<div class="err">${esc(f.error)}</div>` : ""}
      ${f.saving ? `<div class="bar"></div>` : ""}
      <div class="btns">
        <button class="b pri" id="save" ${f.saving || !f.name.trim() ? "disabled" : ""}>${f.saving ? "Saving…" : "Save"}</button>
        <button class="b" id="cancel" ${f.saving ? "disabled" : ""}>Cancel</button>
      </div></div>`;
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
    const d = this._dialog, p = this._presets[d.slot], f = d.form;
    const title = d.view === "browse" ? d.stack[d.stack.length - 1]?.title || "Choose from library"
      : d.view === "form" ? (f.edit ? "Edit Options" : { playlist: "Capture Playlist", track: "Capture Track", radio: "Capture Radio", input: "Capture Input" }[f.kind])
      : `Button ${d.slot + 1}${p ? " · " + p.title : ""}`;
    return `<div class="ov" id="ov"><div class="dlg" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="dh">
        ${d.view === "browse" ? `<button class="b" id="back" aria-label="Back">${icon(ICONS.back, 18)}</button>` : ""}
        ${d.view === "menu" && p?.img ? `<img class="mini" src="${esc(p.img)}" alt="">` : ""}
        <div class="t">${esc(title)}</div>
        <button class="b" id="close" aria-label="Close">✕</button>
      </div>
      <div class="dl">${d.view === "menu" ? this._menuHtml() : d.view === "form" ? this._formHtml() : this._browseHtml()}</div>
    </div></div>`;
  }

  _bind() {
    const r = this.shadowRoot;
    r.querySelectorAll(".slot").forEach((el) => {
      const i = +el.dataset.i;
      let timer = null, down = false;
      const start = (e) => {
        if (e.button) return;
        down = true; this._pressing = true;
        timer = setTimeout(() => { down = false; this._pressing = false; this._openDialog(i); }, LONG_MS);
      };
      const end = () => { clearTimeout(timer); down = this._pressing = false; };
      const tap = () => { const p = this._presets[i]; p ? this._play(p, i) : this._openDialog(i); };
      el.addEventListener("pointerdown", start);
      el.addEventListener("pointerup", () => { const tapped = down; end(); if (tapped) tap(); });
      el.addEventListener("keydown", (e) => { // Enter/Space plays, Shift+Enter or the menu key configures
        if (e.repeat) return;
        if (e.key === "ContextMenu" || (e.key === "Enter" && e.shiftKey)) { e.preventDefault(); this._openDialog(i); }
        else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tap(); }
      });
      ["pointerleave", "pointercancel"].forEach((ev) => el.addEventListener(ev, end));
      el.addEventListener("contextmenu", (e) => e.preventDefault());
    });
    r.getElementById("pp").addEventListener("click", () =>
      this._hass.callService("media_player", "media_play_pause", { entity_id: this._config.entity }));
    r.getElementById("nx").addEventListener("click", () =>
      this._hass.callService("media_player", "media_next_track", { entity_id: this._config.entity }));
    const v = r.getElementById("vol");
    v.addEventListener("pointerdown", () => (this._drag = true));
    // "change" doesn't fire when the value ends up unchanged, so release on pointer end too.
    ["pointerup", "pointercancel"].forEach((ev) => v.addEventListener(ev, () => setTimeout(() => (this._drag = false))));
    v.addEventListener("input", () => {
      v.style.setProperty("--v", v.value + "%");
    });
    v.addEventListener("change", () => {
      this._hass.callService("media_player", "volume_set", { entity_id: this._config.entity, volume_level: v.value / 100 });
      this._drag = false;
    });

    if (!this._dialog) return;
    const d = this._dialog;
    const on = (id, fn, ev = "onclick") => { const el = r.getElementById(id); if (el) el[ev] = fn; };
    on("close", () => this._closeDialog());
    on("ov", (e) => { if (e.target.id === "ov") this._closeDialog(); });
    on("ov", (e) => { if (e.key === "Escape") this._closeDialog(); }, "onkeydown");
    // menu
    r.querySelectorAll("[data-cap]").forEach((el) => (el.onclick = () => this._openCapture(el.dataset.cap)));
    on("delpic", () => this._setPicture(null));
    on("uppic", () => r.getElementById("pic").click());
    on("pic", (e) => this._upload(e.target.files[0]), "onchange");
    on("edit", () => this._openEdit());
    on("browse", () => this._setView("browse"));
    on("clear", () => this._choose(d, null));
    // capture / edit form
    on("lbl", (e) => { d.form.name = e.target.value; r.getElementById("save").disabled = !d.form.name.trim() || !!d.form.saving; }, "oninput");
    on("lbl", (e) => { if (e.key === "Enter") this._saveForm(); }, "onkeydown");
    ["shuffle", "repeat", "gfx"].forEach((id) => on(id, (e) => (d.form[id] = e.target.checked), "onchange"));
    on("save", () => this._saveForm());
    on("cancel", () => this._setView("menu"));
    // library
    on("back", () => { if (d.stack.length) { d.stack.pop(); this._browse(); } else this._setView("menu"); });
    r.querySelectorAll(".row[data-k]").forEach((row) => {
      row.onclick = (e) => {
        const it = d.items[+row.dataset.k];
        const pick = e.target.closest("[data-pick]");
        if (pick || (it.can_play && !it.can_expand)) {
          this._chooseItem(d, it);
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
  set hass(h) { this._hass = h; if (this._form) this._form.hass = h; }
  _draw() {
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (s) => ({ entity: "Sonos player", title: "Title (optional)" }[s.name]);
      this._form.schema = [
        { name: "entity", required: true, selector: { entity: { domain: "media_player", integration: "sonos" } } },
        { name: "title", selector: { text: {} } },
      ];
      this._form.addEventListener("value-changed", (e) =>
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: e.detail.value }, bubbles: true, composed: true })));
      this.appendChild(this._form);
    }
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
  description: "4 preset sources, play/pause and volume for a Sonos player.",
});
