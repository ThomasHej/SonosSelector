/* Sonos Selector card */
class SonosSelectorCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._allowed = null;
    this._selected = new Set();
    this._loading = false;
    this._volDrag = false;
  }

  setConfig(config) {
    this._config = { columns: 2, ...config };
  }

  getCardSize() {
    return 4;
  }

  static getStubConfig() {
    return { title: "Sonos" };
  }

  set hass(hass) {
    this._hass = hass;
    if (this._allowed === null && !this._loading) this._load();
    if (this._volDrag) return;
    this._render();
  }

  async _load() {
    this._loading = true;
    try {
      const r = await this._hass.callWS({ type: "sonos_selector/list" });
      this._allowed = r.allowed;
    } catch (e) {
      this._error = e.message || String(e);
      this._allowed = [];
    }
    this._loading = false;
    this._render();
  }

  _svc(service, data) {
    return this._hass.callService("media_player", service, data);
  }

  _speakers() {
    return (this._allowed || [])
      .map((id) => this._hass.states[id])
      .filter(Boolean)
      .sort((a, b) =>
        (a.attributes.friendly_name || a.entity_id).localeCompare(
          b.attributes.friendly_name || b.entity_id
        )
      );
  }

  _sel() {
    return [...this._selected].filter((id) => this._hass.states[id]);
  }

  // One entity per group (the group leader) among the selection.
  _leaders(ids) {
    const out = new Set();
    for (const id of ids) {
      const members = this._hass.states[id].attributes.group_members || [id];
      out.add(members[0] || id);
    }
    return [...out];
  }

  _act(action) {
    const ids = this._sel();
    if (!ids.length) return;
    switch (action) {
      case "group":
        if (ids.length > 1)
          this._svc("join", { entity_id: ids[0], group_members: ids.slice(1) });
        break;
      case "ungroup":
        this._svc("unjoin", { entity_id: ids });
        break;
      case "party": {
        const all = this._speakers().map((s) => s.entity_id);
        const lead = ids[0] || all[0];
        this._svc("join", { entity_id: lead, group_members: all.filter((e) => e !== lead) });
        break;
      }
      case "play_pause":
        this._svc("media_play_pause", { entity_id: this._leaders(ids) });
        break;
      case "prev":
        this._svc("media_previous_track", { entity_id: this._leaders(ids) });
        break;
      case "next":
        this._svc("media_next_track", { entity_id: this._leaders(ids) });
        break;
    }
  }

  _render() {
    if (!this._hass || !this._config) return;
    const speakers = this._speakers();
    const sel = this._sel();
    const leaders = this._leaders(sel);
    const sources = new Set();
    leaders.forEach((l) =>
      (this._hass.states[l]?.attributes.source_list || []).forEach((s) => sources.add(s))
    );
    const avgVol = sel.length
      ? Math.round(
          (sel.reduce((a, id) => a + (this._hass.states[id].attributes.volume_level || 0), 0) /
            sel.length) *
            100
        )
      : 0;
    const names = (id) => this._hass.states[id]?.attributes.friendly_name || id;

    const tiles = speakers
      .map((s) => {
        const a = s.attributes;
        const grouped = (a.group_members || []).length > 1;
        const isLeader = grouped && a.group_members[0] === s.entity_id;
        const title = a.media_title
          ? `${a.media_artist ? a.media_artist + " – " : ""}${a.media_title}`
          : s.state === "unavailable"
          ? "Unavailable"
          : s.state;
        return `<div class="tile ${this._selected.has(s.entity_id) ? "sel" : ""} ${
          s.state === "playing" ? "playing" : ""
        }" data-id="${s.entity_id}">
          <div class="name">${names(s.entity_id)}</div>
          <div class="sub">${title}</div>
          ${
            grouped
              ? `<div class="grp">${isLeader ? "Leader · " : "Grouped · "}${a.group_members
                  .map(names)
                  .join(", ")}</div>`
              : ""
          }
          <input class="vol" type="range" min="0" max="100" data-id="${s.entity_id}"
            value="${Math.round((a.volume_level || 0) * 100)}" title="Volume">
        </div>`;
      })
      .join("");

    this.shadowRoot.innerHTML = `
      <style>
        ha-card { padding: 12px; }
        .title { font-size: 1.2em; margin-bottom: 8px; }
        .grid { display: grid; grid-template-columns: repeat(${this._config.columns}, 1fr); gap: 8px; }
        .tile { border: 2px solid var(--divider-color); border-radius: 12px; padding: 10px; cursor: pointer;
                background: var(--card-background-color); overflow: hidden; }
        .tile.sel { border-color: var(--primary-color); background: color-mix(in srgb, var(--primary-color) 15%, transparent); }
        .tile.playing .name::before { content: "▶ "; color: var(--primary-color); }
        .name { font-weight: 500; }
        .sub, .grp { font-size: .8em; color: var(--secondary-text-color); white-space: nowrap;
                     text-overflow: ellipsis; overflow: hidden; }
        input[type=range] { width: 100%; margin: 6px 0 0; }
        .bar { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; align-items: center; }
        button, select { padding: 6px 12px; border-radius: 8px; border: 1px solid var(--divider-color);
                         background: var(--card-background-color); color: var(--primary-text-color); cursor: pointer; }
        button:disabled { opacity: .4; cursor: default; }
        .volrow { display: flex; gap: 8px; align-items: center; margin-top: 8px; }
        .volrow input { flex: 1; }
        .err { color: var(--error-color); }
      </style>
      <ha-card>
        ${this._config.title ? `<div class="title">${this._config.title}</div>` : ""}
        ${this._error ? `<div class="err">${this._error}</div>` : ""}
        ${
          this._allowed && !this._allowed.length && !this._error
            ? `<div class="sub">No speakers chosen. Configure the Sonos Selector integration.</div>`
            : ""
        }
        <div class="grid">${tiles}</div>
        <div class="bar">
          <button data-a="group" ${sel.length > 1 ? "" : "disabled"}>Group</button>
          <button data-a="ungroup" ${sel.length ? "" : "disabled"}>Ungroup</button>
          <button data-a="party" ${speakers.length > 1 ? "" : "disabled"}>Party</button>
          <button data-a="prev" ${sel.length ? "" : "disabled"}>⏮</button>
          <button data-a="play_pause" ${sel.length ? "" : "disabled"}>⏯</button>
          <button data-a="next" ${sel.length ? "" : "disabled"}>⏭</button>
          <button data-a="all">All</button>
          <button data-a="none" ${sel.length ? "" : "disabled"}>None</button>
        </div>
        <div class="volrow">
          <span>🔊 ${sel.length ? avgVol : "–"}</span>
          <input id="mainvol" type="range" min="0" max="100" value="${avgVol}" ${sel.length ? "" : "disabled"}>
        </div>
        <div class="bar">
          <select id="fav" ${sources.size && sel.length ? "" : "disabled"}>
            <option value="">Favorite…</option>
            ${[...sources].map((s) => `<option>${s}</option>`).join("")}
          </select>
        </div>
      </ha-card>`;

    const root = this.shadowRoot;
    root.querySelectorAll(".tile").forEach((t) =>
      t.addEventListener("click", (e) => {
        if (e.target.classList.contains("vol")) return;
        const id = t.dataset.id;
        this._selected.has(id) ? this._selected.delete(id) : this._selected.add(id);
        this._render();
      })
    );
    const dragStart = () => (this._volDrag = true);
    const dragEnd = () => {
      this._volDrag = false;
      this._render();
    };
    root.querySelectorAll("input.vol").forEach((r) => {
      r.addEventListener("pointerdown", dragStart);
      r.addEventListener("change", () => {
        this._svc("volume_set", { entity_id: r.dataset.id, volume_level: r.value / 100 });
        dragEnd();
      });
    });
    const mv = root.getElementById("mainvol");
    mv.addEventListener("pointerdown", dragStart);
    mv.addEventListener("change", () => {
      this._svc("volume_set", { entity_id: sel, volume_level: mv.value / 100 });
      dragEnd();
    });
    root.querySelectorAll("button[data-a]").forEach((b) =>
      b.addEventListener("click", () => {
        const a = b.dataset.a;
        if (a === "all") {
          speakers.forEach((s) => this._selected.add(s.entity_id));
          this._render();
        } else if (a === "none") {
          this._selected.clear();
          this._render();
        } else this._act(a);
      })
    );
    root.getElementById("fav").addEventListener("change", (e) => {
      if (e.target.value)
        this._svc("select_source", { entity_id: leaders, source: e.target.value });
      e.target.value = "";
    });
  }
}

customElements.define("sonos-selector-card", SonosSelectorCard);
window.customCards = window.customCards || [];
window.customCards.push({
  type: "sonos-selector-card",
  name: "Sonos Selector",
  description: "Pick, group and control Sonos speakers.",
});
