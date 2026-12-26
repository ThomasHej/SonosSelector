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
const SLOTS = 4;
const LONG_MS = 600;

class SonosSelectorCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._presets = Array(SLOTS).fill(null);
    this._loaded = false;
    this._dialog = null; // {slot, stack:[{id,type,title}], items, loading, error}
    this._drag = false;
  }

  static getConfigElement() { return document.createElement("sonos-selector-card-editor"); }
  static getStubConfig(hass) {
    const e = Object.keys(hass.states).find((k) => k.startsWith("media_player."));
    return { entity: e || "" };
  }
  setConfig(config) {
    if (!config.entity) throw new Error("Set 'entity' to a media_player");
    this._config = config;
    this._loaded = false;
  }
  getCardSize() { return 5; }

  set hass(hass) {
    this._hass = hass;
    if (!this._loaded) { this._loaded = true; this._loadPresets(); }
    if (!this._drag && !this._pressing && !this._dialog) this._render();
  }

  get _key() { return "sonos_selector_" + this._config.entity.replace(/\W/g, "_"); }
  get _state() { return this._hass.states[this._config.entity]; }

  async _loadPresets() {
    try {
      const r = await this._hass.callWS({ type: "frontend/get_user_data", key: this._key });
      if (r?.value) this._presets = r.value;
    } catch (e) {
      try { this._presets = JSON.parse(localStorage.getItem(this._key)) || this._presets; } catch (_) {}
    }
    this._render();
  }
  async _savePresets() {
    localStorage.setItem(this._key, JSON.stringify(this._presets));
    try { await this._hass.callWS({ type: "frontend/set_user_data", key: this._key, value: this._presets }); } catch (_) {}
  }

  _play(p) {
    this._hass.callService("media_player", "play_media", {
      entity_id: this._config.entity,
      media_content_id: p.id,
      media_content_type: p.type,
    });
  }
  _isActive(p) {
    const a = this._state?.attributes;
    return !!p && !!a && this._state.state === "playing" && a.media_content_id === p.id;
  }

  // ---- dialog / browsing ----
  _openDialog(slot) {
    this._dialog = { slot, stack: [], items: [], loading: true };
    this._browse();
    this._render();
  }
  async _browse() {
    const d = this._dialog;
    const top = d.stack[d.stack.length - 1];
    d.loading = true; d.error = null;
    this._render();
    try {
      const msg = { type: "media_player/browse_media", entity_id: this._config.entity };
      if (top) { msg.media_content_id = top.id; msg.media_content_type = top.type; }
      const r = await this._hass.callWS(msg);
      d.items = r.children || [];
      d.title = r.title;
      for (const it of d.items) this._thumb(it);
    } catch (e) { d.error = e.message || String(e); d.items = []; }
    d.loading = false;
    this._render();
  }
  async _thumb(it) {
    let t = it.thumbnail;
    if (!t) return;
    try {
      if (t.startsWith("/")) t = (await this._hass.callWS({ type: "auth/sign_path", path: t })).path;
      it._img = t.startsWith("/") ? this._hass.hassUrl(t) : t;
      if (this._dialog) this._render();
    } catch (_) {}
  }
  async _toData(url, size = 300) {
    if (!url) return null;
    if (url.startsWith("data:")) return url;
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const k = Math.min(1, size / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", 0.8);
    } catch (_) { return null; }
  }
  async _choose(p) {
    if (p && p.img) p = { ...p, img: await this._toData(p.img) };
    this._presets[this._dialog.slot] = p;
    this._dialog = null;
    this._savePresets();
    this._render();
  }
  // The player's media_content_id is only the current *track*. To save the whole
  // playlist / radio station, find the matching Sonos favorite or playlist by name.
  async _useCurrent() {
    const d = this._dialog, a = this._state.attributes;
    d.loading = true; d.note = null; d.capErr = null; this._render();
    let cap = null;
    try {
      cap = await this._hass.callWS({ type: "sonos_selector/capture", entity_id: this._config.entity, name: a.media_playlist || a.source || "" });
    } catch (e) { d.capErr = e.message || String(e); }
    if (cap?.queue) {
      this._choose({ id: cap.id, type: cap.type, title: cap.title, cls: "playlist", sub: "", img: cap.image });
      return;
    }
    // Radio / line-in / no backend: match a favorite, else offer the stream/track itself.
    d.capImg = cap?.image || null;
    const names = [a.source, a.media_playlist, a.media_channel, a.media_album_name]
      .filter((x) => x && typeof x === "string").map((x) => x.trim().toLowerCase());
    let hit = null;
    try { hit = await this._findContainer(names); } catch (_) {}
    if (hit) {
      this._choose({ id: hit.media_content_id, type: hit.media_content_type, title: hit.title, cls: hit.media_class, sub: "",
        img: hit.thumbnail ? await this._signed(hit.thumbnail) : d.capImg });
      return;
    }
    d.loading = false;
    d.note = (d.capErr ? "Capture unavailable (" + d.capErr + "). " : "") +
      "Couldn't save it as a whole. You can save just what is playing right now:";
    d.canTrack = true;
    this._render();
  }
  async _signed(t) {
    try {
      if (t.startsWith("/")) t = (await this._hass.callWS({ type: "auth/sign_path", path: t })).path;
      return t.startsWith("/") ? this._hass.hassUrl(t) : t;
    } catch (_) { return null; }
  }
  async _findContainer(names) {
    if (!names.length) return null;
    const browse = (id, type) => {
      const m = { type: "media_player/browse_media", entity_id: this._config.entity };
      if (type) { m.media_content_id = id || ""; m.media_content_type = type; } // Sonos "Favorites" has an empty id
      return this._hass.callWS(m);
    };
    const root = await browse();
    const queue = (root.children || []).filter((c) => /favorit|playlist|librar/i.test(c.title + " " + c.media_content_id));
    const norm = (x) => (x || "").trim().toLowerCase();
    const matches = (t) => names.some((n) => t === n || (n.length > 3 && (t.includes(n) || n.includes(t)) && t.length > 3));
    let best = null;
    for (let depth = 0; queue.length && depth < 40; depth++) {
      const n = queue.shift();
      if (n.can_expand) {
        let r; try { r = await browse(n.media_content_id, n.media_content_type); } catch (_) { continue; }
        for (const c of r.children || []) {
          const t = norm(c.title);
          if (c.can_play && names.includes(t)) return c;
          if (c.can_play && !best && matches(t)) best = c;
          if (c.can_expand && (!/librar/i.test(n.title + n.media_content_id) || /playlist/i.test(c.title + c.media_content_id))) queue.push(c);
        }
      }
    }
    return best;
  }
  _useTrack() {
    const a = this._state.attributes;
    this._choose({
      id: a.media_content_id,
      type: a.media_content_type || "music",
      cls: "track",
      title: a.media_channel || a.media_title || a.friendly_name,
      sub: a.media_artist || "",
      img: this._dialog?.capImg || (a.entity_picture ? this._hass.hassUrl(a.entity_picture) : null),
    });
  }

  // ---- render ----
  _render() {
    if (!this._hass || !this._config) return;
    const s = this._state;
    if (!s) { this.shadowRoot.innerHTML = `<ha-card><div style="padding:16px">Entity not found: ${esc(this._config.entity)}</div></ha-card>`; return; }
    const playing = s.state === "playing";
    const vol = Math.round((s.attributes.volume_level || 0) * 100);
    const btns = this._presets.map((p, i) => `
      <div class="slot ${p ? "" : "empty"} ${p && p.gfx === false ? "txt" : ""} ${this._isActive(p) ? "active" : ""}" data-i="${i}">
        ${p && p.gfx !== false ? (p.img ? `<img src="${esc(p.img)}" alt="">` : `<div class="bigic">${icon(kindIcon(p.cls, p.type, p.title), 64)}</div>`) : ""}
        <div class="lbl">${p ? `<b>${esc(p.title)}</b><span>${esc(p.sub)}</span>` : icon(ICONS.plus, 32) + "<span>Hold to set</span>"}</div>
      </div>`).join("");

    this.shadowRoot.innerHTML = `
      <style>
        ha-card { padding: 12px; }
        .title { font-size: 1.1em; font-weight: 500; margin: 0 4px 10px; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        .slot { position: relative; aspect-ratio: 1; border-radius: 16px; overflow: hidden; cursor: pointer; user-select: none;
          -webkit-user-select: none; touch-action: manipulation; display: flex; align-items: flex-end;
          background: var(--secondary-background-color); border: 2px solid transparent; box-sizing: border-box; }
        .slot.active { border-color: var(--primary-color); }
        .bigic { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding-bottom: 28px; color: var(--secondary-text-color); }
        .slot.txt { align-items: center; justify-content: center; text-align: center; background: var(--primary-color); color: var(--text-primary-color, #fff); }
        .slot.txt .lbl { align-items: center; background: none; }
        .slot.txt .lbl b { white-space: normal; font-size: 1.15em; }
        .edit { display: flex; flex-direction: column; gap: 8px; padding: 12px 16px; border-bottom: 1px solid var(--divider-color); }
        .edit input[type=text] { padding: 8px; border-radius: 8px; border: 1px solid var(--divider-color); background: transparent; color: var(--primary-text-color); font-size: 1em; }
        .edit label { display: flex; align-items: center; gap: 8px; }
        .slot.empty { align-items: center; justify-content: center; color: var(--secondary-text-color); border: 2px dashed var(--divider-color); }
        .slot img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
        .lbl { position: relative; width: 100%; padding: 8px; box-sizing: border-box; display: flex; flex-direction: column; }
        .slot:not(.empty) .lbl { background: linear-gradient(transparent, rgba(0,0,0,.75)); color: #fff; }
        .slot.empty .lbl { align-items: center; }
        .lbl b { font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .lbl span { font-size: .75em; opacity: .8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .ctl { display: flex; align-items: center; gap: 14px; margin-top: 14px; padding: 0 4px; }
        .pp { width: 48px; height: 48px; border-radius: 50%; border: none; cursor: pointer; flex: none;
          background: var(--primary-color); color: var(--text-primary-color, #fff); display: flex; align-items: center; justify-content: center; }
        .vol { flex: 1; display: flex; align-items: center; gap: 8px; color: var(--secondary-text-color); }
        input[type=range] { -webkit-appearance: none; appearance: none; flex: 1; height: 36px; border-radius: 18px; margin: 0;
          background: linear-gradient(to right, var(--primary-color) ${vol}%, var(--disabled-color, #bbb) ${vol}%); outline: none; cursor: pointer; }
        input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 28px; height: 28px; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,.4); }
        input[type=range]::-moz-range-thumb { width: 28px; height: 28px; border: none; border-radius: 50%; background: #fff; box-shadow: 0 1px 4px rgba(0,0,0,.4); }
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
        button.b.pri { background: var(--primary-color); color: var(--text-primary-color, #fff); border: none; }
        .msg { padding: 16px; color: var(--secondary-text-color); }
        .err { color: var(--error-color); }
        .df { display: flex; gap: 8px; padding: 10px 16px; border-top: 1px solid var(--divider-color); }
      </style>
      <ha-card>
        ${this._config.title ? `<div class="title">${esc(this._config.title)}</div>` : ""}
        <div class="grid">${btns}</div>
        <div class="ctl">
          <button class="pp" id="pp" title="Play/Pause">${icon(playing ? ICONS.pause : ICONS.play, 28)}</button>
          <div class="vol">${icon(ICONS.vol, 20)}<input id="vol" type="range" min="0" max="100" value="${vol}"></div>
        </div>
      </ha-card>
      ${this._dialog ? this._dialogHtml() : ""}`;
    this._bind();
  }

  _editHtml() {
    const d = this._dialog, p = this._presets[d.slot];
    const label = d.label ?? p.title, gfx = d.gfx ?? p.gfx !== false;
    return `<div class="edit"><b>Current: ${esc(p.title)}</b>
      <input type="text" id="lbl" value="${esc(label)}" placeholder="Button text">
      <label><input type="checkbox" id="gfx" ${gfx ? "checked" : ""}> Show picture/icon (otherwise text only)</label>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
        <label class="b" style="cursor:pointer">Own picture…<input type="file" id="pic" accept="image/*" hidden></label>
        <button class="b" id="nopic">Remove picture</button>
        <span style="font-size:.8em;color:var(--secondary-text-color)">${d.img === undefined ? "" : d.img ? "new picture chosen" : "picture removed"}</span>
      </div>
      <button class="b pri" id="saveapp">Save text &amp; style</button></div>`;
  }
  _dialogHtml() {
    const d = this._dialog;
    const s = this._state;
    const canCur = s.attributes.media_content_id && s.state !== "off" && s.state !== "idle";
    let list;
    if (d.loading) list = `<div class="msg">Loading…</div>`;
    else if (d.error) list = `<div class="msg err">${esc(d.error)}</div>`;
    else list = d.items.map((it, i) => `
      <div class="row" data-k="${i}">
        ${it._img ? `<img class="th" src="${esc(it._img)}" alt="">` : `<div class="th">${icon(it.can_expand ? ICONS.folder : ICONS.music, 22)}</div>`}
        <div class="n">${esc(it.title)}</div>
        ${it.can_play ? `<button class="b pri" data-pick="${i}">Select</button>` : ""}
      </div>`).join("") || `<div class="msg">Nothing here.</div>`;
    return `<div class="ov" id="ov"><div class="dlg">
      <div class="dh">
        ${d.stack.length ? `<button class="b" id="back">${icon(ICONS.back, 18)}</button>` : ""}
        <div class="t">Slot ${d.slot + 1}${d.stack.length ? " · " + esc(d.stack[d.stack.length - 1].title) : ""}</div>
        <button class="b" id="close">✕</button>
      </div>
      <div class="dl">
        ${!d.stack.length && this._presets[d.slot] ? this._editHtml() : ""}
        ${!d.stack.length && canCur ? `<div class="row" id="cur"><div class="th">${icon(ICONS.play, 22)}</div>
          <div class="n"><b>Use what's playing now</b><br><small>${esc(s.attributes.media_title || "")}</small></div></div>` : ""}
        ${d.note && !d.stack.length ? `<div class="msg">${esc(d.note)}</div>` + (d.canTrack ? `<div class="row" id="track"><div class="th">${icon(ICONS.music, 22)}</div><div class="n">Save current track only</div></div>` : "") : ""}
        ${list}
      </div>
      <div class="df">${this._presets[d.slot] ? `<button class="b" id="clear">Clear slot</button>` : ""}</div>
    </div></div>`;
  }

  _bind() {
    const r = this.shadowRoot;
    r.querySelectorAll(".slot").forEach((el) => {
      const i = +el.dataset.i;
      let timer = null, long = false;
      const start = (e) => {
        if (e.button) return;
        long = false; this._pressing = true;
        timer = setTimeout(() => { long = true; this._pressing = false; this._openDialog(i); }, LONG_MS);
      };
      const end = () => { clearTimeout(timer); this._pressing = false; };
      el.addEventListener("pointerdown", start);
      el.addEventListener("pointerup", () => { end(); if (!long) { const p = this._presets[i]; p ? this._play(p) : this._openDialog(i); } });
      ["pointerleave", "pointercancel"].forEach((ev) => el.addEventListener(ev, end));
      el.addEventListener("contextmenu", (e) => e.preventDefault());
    });
    r.getElementById("pp").addEventListener("click", () =>
      this._hass.callService("media_player", "media_play_pause", { entity_id: this._config.entity }));
    const v = r.getElementById("vol");
    v.addEventListener("pointerdown", () => (this._drag = true));
    v.addEventListener("input", () => {
      v.style.background = `linear-gradient(to right, var(--primary-color) ${v.value}%, var(--disabled-color, #bbb) ${v.value}%)`;
    });
    v.addEventListener("change", () => {
      this._hass.callService("media_player", "volume_set", { entity_id: this._config.entity, volume_level: v.value / 100 });
      this._drag = false;
    });

    if (!this._dialog) return;
    const d = this._dialog;
    r.getElementById("close").onclick = () => { this._dialog = null; this._render(); };
    r.getElementById("ov").onclick = (e) => { if (e.target.id === "ov") { this._dialog = null; this._render(); } };
    const back = r.getElementById("back");
    if (back) back.onclick = () => { d.stack.pop(); this._browse(); };
    const lbl = r.getElementById("lbl");
    if (lbl) {
      lbl.oninput = () => (d.label = lbl.value);
      r.getElementById("gfx").onchange = (e) => (d.gfx = e.target.checked);
      r.getElementById("pic").onchange = (e) => {
        const f = e.target.files[0]; if (!f) return;
        const fr = new FileReader();
        fr.onload = async () => { d.img = await this._toData(fr.result); this._render(); };
        fr.readAsDataURL(f);
      };
      r.getElementById("nopic").onclick = () => { d.img = null; this._render(); };
      r.getElementById("saveapp").onclick = () => {
        const p = this._presets[d.slot];
        this._choose({ ...p, img: d.img === undefined ? p.img : d.img, title: (d.label ?? p.title).trim() || p.title, gfx: d.gfx ?? p.gfx !== false });
      };
    }
    const trk = r.getElementById("track");
    if (trk) trk.onclick = () => this._useTrack();
    const cur = r.getElementById("cur");
    if (cur) cur.onclick = () => this._useCurrent();
    const clr = r.getElementById("clear");
    if (clr) clr.onclick = () => this._choose(null);
    r.querySelectorAll(".row[data-k]").forEach((row) => {
      row.onclick = (e) => {
        const it = d.items[+row.dataset.k];
        const pick = e.target.closest("[data-pick]");
        if (pick || (it.can_play && !it.can_expand)) {
          this._choose({ id: it.media_content_id, type: it.media_content_type, title: it.title, cls: it.media_class, sub: "", img: it._img || null });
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
