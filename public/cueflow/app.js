/* CueFlow — logica pagine di progetto (vanilla JS, no build) */
'use strict';
const $ = s => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtT = s => { s = Math.max(0, Math.round(s)); const h = String(Math.floor(s / 3600)).padStart(2, '0'), m = String(Math.floor(s % 3600 / 60)).padStart(2, '0'), x = String(s % 60).padStart(2, '0'); return `${h}:${m}:${x}`; };
const fmtTShort = s => { s = Math.max(0, Math.round(s)); const m = String(Math.floor(s / 60)).padStart(2, '0'), x = String(s % 60).padStart(2, '0'); return `${m}:${x}`; };

/* ---- icone SVG (stile stroke, 24x24) ---- */
const ICONS = {
    play: '<polygon points="7 4 20 12 7 20 7 4" fill="currentColor" stroke="none"/>',
    pause: '<rect x="6" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4" width="4" height="16" rx="1" fill="currentColor" stroke="none"/>',
    stop: '<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor" stroke="none"/>',
    skip: '<polygon points="5 4 15 12 5 20 5 4" fill="currentColor" stroke="none"/><rect x="16" y="4" width="3" height="16" fill="currentColor" stroke="none"/>',
    skipback: '<polygon points="19 4 9 12 19 20 19 4" fill="currentColor" stroke="none"/><rect x="5" y="4" width="3" height="16" fill="currentColor" stroke="none"/>',
    blackscreen: '<rect x="3" y="4" width="18" height="14" rx="2"/><line x1="9" y1="21" x2="15" y2="21"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    contrast: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor" stroke="none"/>',
    volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9.5 9.5 0 0 1 0 13"/>',
    mute: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" stroke="none"/><line x1="15" y1="9" x2="21" y2="15"/><line x1="21" y1="9" x2="15" y2="15"/>',
    up: '<polyline points="18 15 12 9 6 15"/>',
    down: '<polyline points="6 9 12 15 18 9"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    minus: '<line x1="5" y1="12" x2="19" y2="12"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
    film: '<rect x="2" y="3" width="20" height="18" rx="2"/><line x1="7" y1="3" x2="7" y2="21"/><line x1="17" y1="3" x2="17" y2="21"/><line x1="2" y1="8" x2="7" y2="8"/><line x1="2" y1="16" x2="7" y2="16"/><line x1="17" y1="8" x2="22" y2="8"/><line x1="17" y1="16" x2="22" y2="16"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
    audio: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    back: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    chevdown: '<polyline points="6 9 12 15 18 9"/>',
};
function icon(n, sz) {
    sz = sz || 14;
    return `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;flex:none">${ICONS[n] || ''}</svg>`;
}

async function api(url, data) {
    const opt = data !== undefined ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) } : undefined;
    const r = await fetch(url, opt);
    return r.json();
}
function toast(msg, err) {
    const t = $('#toast'); t.textContent = msg; t.className = 'toast' + (err ? ' err' : ''); t.style.display = 'block';
    clearTimeout(t._h); t._h = setTimeout(() => t.style.display = 'none', 3500);
}
function modal(html) {
    const root = $('#modalRoot');
    root.innerHTML = `<div class="modal-bg open"><div class="modal">${html}</div></div>`;
    root.querySelector('.modal-bg').addEventListener('mousedown', e => { if (e.target.classList.contains('modal-bg')) closeModal(); });
}
function closeModal() { $('#modalRoot').innerHTML = ''; }
function field(label, inner) { return `<label>${label}</label>${inner}`; }

/* =================== Pagine =================== */
const PAGES = {
    scaletta: initScaletta,
    scene: initScenes,
    library: initLibrary,
    screens: initScreens,
    gobbo: initGobbo,
    regia: initRegia,
    verify: initVerify,
    log: initLog,
    settings: initSettings,
};

async function boot() {
    const fn = PAGES[CF.page];
    if (fn) await fn();
    updateStatusBar();
}

/* ---------- barra di stato comune ---------- */
async function updateStatusBar() {
    const sb = $('#statusbar'); if (!sb) return;
    try {
        const st = await api(`/api/cueflow/execution/state?project_id=${CF.projectId}`);
        const badge = $('#execBadge');
        const s = st.scaletta_stato;
        badge.textContent = s === 'esecuzione' ? 'IN ESECUZIONE' : s === 'pausa' ? 'IN PAUSA' : 'FERMA';
        badge.className = s === 'esecuzione' ? 'on' : s === 'pausa' ? 'pause' : '';
        const missing = document.querySelectorAll('.file-missing').length;
        sb.innerHTML = `<span>Schermi: ${CF.screens.length}</span><span>Audio: ${st.audio?.occupant ? 'in uso' : 'silenzio'}</span><span>Posizione: ${fmtT(st.posizione_sec || 0)}</span>${missing ? `<span class="badge err">${missing} file mancanti</span>` : ''}`;
    } catch (e) { sb.textContent = 'stato non disponibile'; }
}

/* =================== SCALETTA =================== */
let SC_ITEMS = [], SC_SCREENS = [], SC_ZOOM = 60; // px per secondo

async function initScaletta() {
    const page = $('#page');
    page.innerHTML = `
    <div style="display:flex;gap:10px;align-items:center;margin-bottom:14px;flex-wrap:wrap">
        <h2 style="font-size:16px">Scaletta</h2>
        <span id="scDur" class="badge"></span>
        <div class="spacer" style="flex:1"></div>
        <button onclick="scAdd('scene')">+ Scena</button>
        <button onclick="scAddMenu(event)">+ Elemento ${icon('chevdown',12)}</button>
        <button onclick="location.href='/project?id=${CF.projectId}&page=regia'">${icon('play')} Inizia spettacolo</button>
        <button onclick="scSave()" class="primary">Salva</button>
    </div>
    <div id="scAddMenu" class="hidden" style="position:absolute;background:var(--panel);border:1px solid var(--border);border-radius:8px;padding:6px;z-index:20">
        ${['delay','manual_pause','note','screensaver','clock','gobbo'].map(t => `<div style="padding:6px 12px;cursor:pointer" onmouseover="this.style.background='var(--panel2)'" onmouseout="this.style.background=''" onclick="scAdd('${t}')">${({delay:'Ritardo',manual_pause:'Pausa manuale',note:'Nota',screensaver:'Salvaschermo',clock:'Orologio',gobbo:'Gobbo'})[t]}</div>`).join('')}
    </div>
    <div class="card" style="padding:0;overflow:auto">
        <div id="scTimeline" style="position:relative;min-width:100%;height:340px"></div>
    </div>
    <div style="margin-top:10px;color:var(--muted);font-size:12px">Trascina gli elementi per spostarli • doppio clic per modificare • gli elementi si sovrappongono solo se usano risorse diverse</div>`;
    const r = await api(`/api/cueflow/scaletta?project_id=${CF.projectId}`);
    SC_ITEMS = r.data || [];
    renderScaletta();
}

function scEffectiveStart(it, all) {
    let eff = parseFloat(it.inizio_sec || 0);
    if (it.tipo !== 'delay') {
        for (const d of all) {
            if (d.tipo === 'delay' && parseFloat(d.inizio_sec) <= parseFloat(it.inizio_sec)) eff += parseFloat(d.durata_sec || 0);
        }
    }
    return eff;
}

function renderScaletta() {
    const tl = $('#scTimeline'); if (!tl) return;
    const W = Math.max(1200, (Math.max(...SC_ITEMS.map(i => scEffectiveStart(i, SC_ITEMS) + parseFloat(i.durata_sec || 60)), 300)) * SC_ZOOM + 200);
    const sorted = [...SC_ITEMS].sort((a, b) => a.inizio_sec - b.inizio_sec);
    let html = `<div style="position:absolute;top:0;left:0;right:0;height:100%">`;
    // righe orarie
    const total = W / SC_ZOOM;
    for (let t = 0; t <= total; t += 60) {
        html += `<div style="position:absolute;top:0;bottom:0;left:${t * SC_ZOOM}px;border-left:1px solid var(--border);font-size:10px;color:var(--muted);padding-left:4px">${fmtT(t)}</div>`;
    }
    // corsia elementi
    sorted.forEach((it, i) => {
        const eff = scEffectiveStart(it, SC_ITEMS);
        const dur = it.tipo === 'scene' ? sceneDur(it.scene_id) : parseFloat(it.durata_sec || 60);
        const w = Math.max(30, dur * SC_ZOOM);
        const color = it.tipo === 'scene' ? (CF.scenes.find(s => s.id == it.scene_id)?.colore || '#3d8bfd') : '#8a6d3b';
        const label = it.tipo === 'scene' ? (it.scene_nome || CF.scenes.find(s => s.id == it.scene_id)?.nome || '?') : scTipoLabel(it.tipo);
        html += `<div class="sc-item" data-id="${it.id}" style="position:absolute;top:${30 + i * 34}px;left:${eff * SC_ZOOM}px;width:${w}px;height:28px;background:${color};border-radius:5px;padding:3px 7px;font-size:12px;overflow:hidden;white-space:nowrap;cursor:grab;user-select:none;border:1px solid rgba(0,0,0,.3)" title="${esc(label)} • ${fmtT(eff)} → ${fmtT(eff + dur)}">
            ${esc(label)}${it.priorita === 'alta' ? ' ' + icon('up',9) : ''}${it.durata_sec === null && it.tipo !== 'manual_pause' ? ' ∞' : ''}
        </div>`;
    });
    html += `</div>`;
    tl.innerHTML = html;
    tl.style.width = W + 'px';
    // drag
    tl.querySelectorAll('.sc-item').forEach(node => {
        node.addEventListener('pointerdown', e => startDrag(e, node, 'scaletta'));
        node.addEventListener('dblclick', () => scEdit(+node.dataset.id));
    });
    const dur = Math.max(...SC_ITEMS.map(i => scEffectiveStart(i, SC_ITEMS) + parseFloat(i.durata_sec || (i.tipo === 'scene' ? sceneDur(i.scene_id) : 60))), 0);
    $('#scDur').textContent = dur ? 'durata prevista: ' + fmtT(dur) : '';
}

function sceneDur(id) {
    const s = CF.scenes.find(x => x.id == id);
    return s && s.durata != null ? s.durata : 60;
}
function scTipoLabel(t) { return { delay: 'Ritardo', manual_pause: 'Pausa', note: 'Nota', screensaver: 'Salvaschermo', clock: 'Orologio', gobbo: 'Gobbo' }[t] || t; }

let dragState = null;
function startDrag(e, node, kind) {
    if (e.button !== 0) return;
    e.preventDefault();
    const id = +node.dataset.id;
    const it = SC_ITEMS.find(x => x.id === id); if (!it) return;
    const startX = e.clientX, origInizio = parseFloat(it.inizio_sec || 0);
    const tl = node.parentElement;
    dragState = { id, kind, origInizio, moved: false };
    function mv(ev) {
        const dx = ev.clientX - startX;
        if (Math.abs(dx) > 4) dragState.moved = true;
        const dt = dx / SC_ZOOM;
        it.inizio_sec = Math.max(0, Math.round((origInizio + dt) * 2) / 2);
        node.style.left = (scEffectiveStart(it, SC_ITEMS) * SC_ZOOM) + 'px';
    }
    function up() {
        document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up);
        if (dragState.moved) renderScaletta();
        dragState = null;
    }
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
}

function scAddMenu(e) { e.stopPropagation(); $('#scAddMenu').classList.toggle('hidden'); }
document.addEventListener('click', () => $('#scAddMenu')?.classList.add('hidden'));

async function scAdd(tipo) {
    const base = { project_id: CF.projectId, tipo, inizio_sec: 0, config: {} };
    if (tipo === 'scene') {
        if (!CF.scenes.length) return toast('Crea prima una scena nella pagina Scene', true);
        base.tipo = 'scene'; base.scene_id = CF.scenes[0].id;
    }
    if (tipo === 'delay') base.durata_sec = 30;
    if (tipo === 'note') base.config = { text: 'Nota', require_confirm: false };
    if (['screensaver', 'clock', 'gobbo'].includes(tipo)) {
        base.config = { screen_ids: CF.screens.map(s => s.id) };
        if (tipo === 'gobbo') base.config = { text_id: CF.gobboTexts[0]?.id || null, mode: 'overlay' };
        if (tipo === 'screensaver') base.config = { file_path: '', screen_ids: CF.screens.map(s => s.id) };
        base.durata_sec = null;
    }
    const r = await api('/api/cueflow/scaletta/save', base);
    if (r.ok) { const all = await api(`/api/cueflow/scaletta?project_id=${CF.projectId}`); SC_ITEMS = all.data; renderScaletta(); }
    else toast(r.error || 'Errore', true);
}

async function scEdit(id) {
    const it = SC_ITEMS.find(x => x.id === id); if (!it) return;
    const cfg = it.config || {};
    let extra = '';
    if (it.tipo === 'scene') {
        extra = field('Scena', `<select id="mScene">${CF.scenes.map(s => `<option value="${s.id}" ${s.id == it.scene_id ? 'selected' : ''}>${esc(s.nome)}</option>`).join('')}</select>`);
    } else if (it.tipo === 'delay') {
        extra = field('Durata (secondi)', `<input id="mDur" type="number" value="${it.durata_sec ?? 30}">`);
    } else if (it.tipo === 'note') {
        extra = field('Testo', `<input id="mText" value="${esc(cfg.text || '')}" style="width:100%">`) +
                field('Visibile per (s, vuoto = fino a lettura)', `<input id="mTtl" type="number" min="0" value="${cfg.durata_vis ?? ''}">`) +
                field('Richiede conferma', `<input id="mConfirm" type="checkbox" ${cfg.require_confirm ? 'checked' : ''}>`);
    } else if (['screensaver', 'clock', 'gobbo'].includes(it.tipo)) {
        extra = field('Schermi', `<div>${CF.screens.map(s => `<label style="display:inline-block;margin-right:10px"><input type="checkbox" class="mScr" value="${s.id}" ${(cfg.screen_ids || []).includes(s.id) ? 'checked' : ''}> ${esc(s.nome)}</label>`).join('')}</div>`);
        if (it.tipo === 'gobbo') {
            extra += field('Testo gobbo', `<select id="mGobbo">${CF.gobboTexts.map(g => `<option value="${g.id}" ${g.id == cfg.text_id ? 'selected' : ''}>${esc(g.nome)}</option>`).join('')}</select>`) +
                     field('Modalità', `<select id="mMode"><option value="overlay" ${cfg.mode !== 'fullscreen' ? 'selected' : ''}>Sovrapposto</option><option value="fullscreen" ${cfg.mode === 'fullscreen' ? 'selected' : ''}>Schermo intero</option></select>`) +
                     field('Durata (vuoto = fino a disattivazione)', `<input id="mDur" type="number" value="${it.durata_sec ?? ''}">`);
        }
    }
    modal(`
        <h2>${scTipoLabel(it.tipo)} in Scaletta</h2>
        ${field('Inizio (secondi)', `<input id="mInizio" type="number" step="0.5" value="${it.inizio_sec}">`)}
        ${field('Priorità', `<select id="mPrio"><option value="normale" ${it.priorita !== 'alta' ? 'selected' : ''}>Normale</option><option value="alta" ${it.priorita === 'alta' ? 'selected' : ''}>Alta</option></select>`)}
        ${extra}
        <div class="row">
            <button class="danger" onclick="scDelete(${id})">Elimina</button>
            <button onclick="closeModal()">Annulla</button>
            <button class="primary" onclick="scUpdate(${id})">Salva</button>
        </div>`);
    window._scEdit = it;
}

async function scUpdate(id) {
    const it = window._scEdit; if (!it) return;
    const d = { id, project_id: CF.projectId, inizio_sec: parseFloat($('#mInizio').value || 0), priorita: $('#mPrio').value };
    const cfg = { ...(it.config || {}) };
    if (it.tipo === 'scene') d.scene_id = +$('#mScene').value;
    if (it.tipo === 'delay') d.durata_sec = parseFloat($('#mDur').value || 0);
    if (it.tipo === 'note') { cfg.text = $('#mText').value; cfg.durata_vis = $('#mTtl').value === '' ? null : parseFloat($('#mTtl').value); cfg.require_confirm = $('#mConfirm').checked; }
    if (['screensaver', 'clock', 'gobbo'].includes(it.tipo)) {
        cfg.screen_ids = [...document.querySelectorAll('.mScr:checked')].map(c => +c.value);
        if (it.tipo === 'gobbo') { cfg.text_id = +$('#mGobbo').value || null; cfg.mode = $('#mMode').value; d.durata_sec = $('#mDur').value === '' ? null : parseFloat($('#mDur').value); }
        if (it.tipo === 'screensaver') d.durata_sec = it.durata_sec;
    }
    d.config = cfg;
    const r = await api('/api/cueflow/scaletta/save', d);
    if (r.ok) { closeModal(); const all = await api(`/api/cueflow/scaletta?project_id=${CF.projectId}`); SC_ITEMS = all.data; renderScaletta(); }
    else toast(r.error || 'Errore', true);
}

async function scDelete(id) {
    if (!confirm('Eliminare questo elemento dalla Scaletta?')) return;
    await api('/api/cueflow/scaletta/delete', { id });
    closeModal();
    SC_ITEMS = SC_ITEMS.filter(x => x.id !== id); renderScaletta();
}

async function scSave() {
    const items = SC_ITEMS.map((it, i) => ({
        tipo: it.tipo, scene_id: it.scene_id, inizio_sec: it.inizio_sec, durata_sec: it.durata_sec,
        config: it.config, priorita: it.priorita, validita_sec: it.validita_sec, ripresa: it.ripresa, ordine: i,
    }));
    const r = await api('/api/cueflow/scaletta/items-save', { project_id: CF.projectId, items });
    if (r.ok) toast('Scaletta salvata'); else toast(r.error || 'Errore', true);
}

/* =================== SCENE (lista + editor) =================== */
async function initScenes() {
    if (CF.sceneId) return initSceneEditor(CF.sceneId);
    const page = $('#page');
    page.innerHTML = `
    <div style="display:flex;gap:10px;align-items:center;margin-bottom:14px">
        <h2 style="font-size:16px">Scene</h2><div class="spacer" style="flex:1"></div>
        <input id="scSearch" placeholder="Cerca…" oninput="renderSceneList()">
        <button class="primary" onclick="sceneCreate()">+ Nuova scena</button>
    </div><div id="sceneList" class="grid" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr))"></div>`;
    const r = await api(`/api/cueflow/scenes?project_id=${CF.projectId}`);
    window._scenes = r.data || [];
    renderSceneList();
}

function renderSceneList() {
    const q = ($('#scSearch')?.value || '').toLowerCase();
    const list = (window._scenes || []).filter(s => s.nome.toLowerCase().includes(q));
    $('#sceneList').innerHTML = list.map(s => `
        <div class="card" style="cursor:pointer" onclick="location.href='/project?id=${CF.projectId}&page=scene&scene=${s.id}'">
            <div style="display:flex;gap:8px;align-items:center">
                <span style="width:12px;height:12px;border-radius:3px;background:${esc(s.colore || '#3d8bfd')}"></span>
                <b>${esc(s.nome)}</b>
            </div>
            <div class="meta" style="color:var(--muted);font-size:12px;margin-top:6px">
                ${s.items?.length || 0} contenuti • ${s.durata ? fmtT(s.durata) : 'durata non determinata'}
                ${s.descrizione ? '<br>' + esc(s.descrizione) : ''}
            </div>
            <div style="margin-top:10px;display:flex;gap:6px" onclick="event.stopPropagation()">
                <button class="small" onclick="sceneDuplicate(${s.id})">Duplica</button>
                <button class="small danger" onclick="sceneDelete(${s.id})">Elimina</button>
            </div>
        </div>`).join('') || '<div class="empty" style="color:var(--muted)">Nessuna scena</div>';
}

async function sceneCreate() {
    const nome = prompt('Nome della scena'); if (!nome) return;
    const colore = prompt('Colore (hex, es. #3d8bfd)', '#3d8bfd');
    const r = await api('/api/cueflow/scenes/save', { project_id: CF.projectId, nome, colore });
    if (r.ok) location.href = `/project?id=${CF.projectId}&page=scene&scene=${r.id}`;
    else toast(r.error || 'Errore', true);
}
async function sceneDuplicate(id) { const r = await api('/api/cueflow/scenes/duplicate', { id }); if (r.ok) { toast('Scena duplicata'); initScenes(); } }
async function sceneDelete(id) {
    if (!confirm('Eliminare la scena? La Scaletta perderà i riferimenti.')) return;
    await api('/api/cueflow/scenes/delete', { id }); initScenes();
}

/* ---------- editor scena ---------- */
let ED = null; // {scene, items, screens, library}
async function initSceneEditor(sceneId) {
    const page = $('#page');
    page.innerHTML = '<div style="color:var(--muted)">Caricamento scena…</div>';
    const [s, lib] = await Promise.all([
        api(`/api/cueflow/scene?id=${sceneId}`),
        api(`/api/cueflow/library?project_id=${CF.projectId}`),
    ]);
    if (!s.ok) { page.innerHTML = 'Scena non trovata'; return; }
    ED = { scene: s.data, library: lib.data || [] };
    page.innerHTML = `
    <div style="display:flex;gap:10px;align-items:center;margin-bottom:12px;flex-wrap:wrap">
        <button onclick="location.href='/project?id=${CF.projectId}&page=scene'">${icon('back')} Scene</button>
        <h2 style="font-size:16px">${esc(ED.scene.nome)}</h2>
        <span id="edDur" class="badge"></span>
        <div class="spacer" style="flex:1"></div>
        <button onclick="edAddMenu(event)">+ Aggiungi ${icon('chevdown',12)}</button>
        <button onclick="edSave()" class="primary">Salva scena</button>
    </div>
    <div id="edAddMenu" class="hidden" style="position:absolute;background:var(--panel);border:1px solid var(--border);border-radius:8px;padding:6px;z-index:20">
        <div style="padding:4px 8px;color:var(--muted);font-size:11px">Contenuti</div>
        ${['video','image','audio'].map(t => `<div style="padding:5px 12px;cursor:pointer" onclick="edAddMedia('${t}')">${({video:'Video',image:'Immagine',audio:'Audio'})[t]}</div>`).join('')}
        <div style="padding:4px 8px;color:var(--muted);font-size:11px;border-top:1px solid var(--border);margin-top:4px">Elementi</div>
        ${['delay','note','screensaver','clock','gobbo'].map(t => `<div style="padding:5px 12px;cursor:pointer" onclick="edAddElement('${t}')">${({delay:'Ritardo',note:'Nota',screensaver:'Salvaschermo',clock:'Orologio',gobbo:'Gobbo'})[t]}</div>`).join('')}
    </div>
    <div class="card" style="padding:0;overflow:auto"><div id="edTimeline" style="position:relative;min-width:100%;height:380px"></div></div>
    <div id="edProps" style="margin-top:12px"></div>`;
    renderSceneEditor();
}

function edItems() { return ED.scene.items || []; }
const ED_LANE_H = 44;
function edMaxTime() {
    return Math.max(60, ...edItems().map(i => parseFloat(i.inizio_sec || 0) + parseFloat(i.durata_sec || 60)));
}

function renderSceneEditor() {
    const tl = $('#edTimeline'); if (!tl || !ED) return;
    const pxSec = 8; // zoom scena
    const maxT = edMaxTime();
    const W = Math.max(900, maxT * pxSec + 200);
    const screens = CF.screens;
    const lanes = [...screens.map(s => ({ key: 'screen:' + s.id, label: s.nome, screen: s })), { key: 'audio', label: 'Audio', screen: null }];
    let html = `<div style="position:absolute;inset:0;width:${W}px">`;
    lanes.forEach((lane, li) => {
        const y = 26 + li * ED_LANE_H;
        html += `<div style="position:absolute;left:0;top:${y - 20}px;font-size:11px;color:var(--muted);width:90px;overflow:hidden">${esc(lane.label)}</div>`;
        html += `<div style="position:absolute;left:100px;right:0;top:${y}px;height:${ED_LANE_H - 8}px;border-top:1px solid var(--border)"></div>`;
        // tacche
        for (let t = 0; t <= maxT; t += 30) {
            html += `<div style="position:absolute;top:${y - 20}px;left:${100 + t * pxSec}px;font-size:9px;color:var(--border);border-left:1px solid var(--border);height:${ED_LANE_H - 8}px"></div>`;
        }
    });
    // overhead: header tempi
    for (let t = 0; t <= maxT; t += 60) {
        html += `<div style="position:absolute;top:4px;left:${100 + t * pxSec}px;font-size:10px;color:var(--muted)">${fmtTShort(t)}</div>`;
    }
    // elementi
    edItems().forEach((it, idx) => {
        const laneIdx = it.tipo === 'audio' ? lanes.length - 1 : lanes.findIndex(l => l.key === 'screen:' + it.screen_id);
        const li = laneIdx >= 0 ? laneIdx : lanes.length - 1;
        const y = 26 + li * ED_LANE_H + 4;
        const x = 100 + parseFloat(it.inizio_sec || 0) * pxSec;
        const w = Math.max(24, parseFloat(it.durata_sec || 30) * pxSec);
        const label = edItemLabel(it);
        const bg = it.tipo === 'delay' ? '#8a6d3b' : it.tipo === 'audio' ? '#7a4d8a' : '#3d8bfd';
        html += `<div class="ed-item" data-idx="${idx}" style="position:absolute;top:${y}px;left:${x}px;width:${w}px;height:${ED_LANE_H - 16}px;background:${bg};border-radius:4px;padding:2px 6px;font-size:11px;overflow:hidden;white-space:nowrap;cursor:grab;border:1px solid rgba(0,0,0,.3)" title="${esc(label)}">${esc(label)}</div>`;
    });
    // ritardi globali: banda in alto
    edItems().filter(i => i.tipo === 'delay' && (i.config?.scope || 'global') === 'global').forEach(it => {
        const x = 100 + parseFloat(it.inizio_sec || 0) * pxSec;
        const w = Math.max(20, parseFloat(it.durata_sec || 0) * pxSec);
        html += `<div style="position:absolute;top:14px;left:${x}px;width:${w}px;height:8px;background:#8a6d3b;border-radius:3px" title="Ritardo globale"></div>`;
    });
    html += `</div>`;
    tl.innerHTML = html;
    tl.style.width = W + 'px';
    tl.querySelectorAll('.ed-item').forEach(node => {
        node.addEventListener('pointerdown', e => edDrag(e, +node.dataset.idx));
        node.addEventListener('click', () => edSelect(+node.dataset.idx));
        node.addEventListener('dblclick', () => edEdit(+node.dataset.idx));
    });
    const dur = edMaxTime();
    $('#edDur').textContent = 'durata scena: ' + fmtT(dur);
}

function edItemLabel(it) {
    if (it.tipo === 'delay') return fmtTShort(it.durata_sec || 0);
    if (it.tipo === 'note') return (it.config?.text || 'Nota').slice(0, 22);
    if (it.tipo === 'screensaver') return 'Salvaschermo';
    if (it.tipo === 'clock') return 'Orologio';
    if (it.tipo === 'gobbo') return 'Gobbo';
    const f = (it.file_path || '').split('/').pop() || it.tipo;
    return `${f}`.slice(0, 30);
}

function edDrag(e, idx) {
    if (e.button !== 0) return;
    e.preventDefault(); e.stopPropagation();
    const it = edItems()[idx]; if (!it) return;
    const startX = e.clientX, orig = parseFloat(it.inizio_sec || 0), pxSec = 8;
    const node = e.target;
    function mv(ev) {
        it.inizio_sec = Math.max(0, Math.round((orig + (ev.clientX - startX) / pxSec) * 2) / 2);
        node.style.left = (100 + it.inizio_sec * pxSec) + 'px';
    }
    function up() {
        document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up);
        renderSceneEditor(); edSelect(idx);
    }
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
}

function edSelect(idx) {
    const it = edItems()[idx]; if (!it) return;
    const p = $('#edProps');
    const scr = CF.screens.find(s => s.id == it.screen_id);
    p.innerHTML = `<div class="card"><b>${esc(edItemLabel(it))}</b> <span class="badge">${it.tipo}</span>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-top:10px">
        <div>${field('Inizio (s)', `<input id="pInizio" type="number" step="0.5" value="${it.inizio_sec}">`)}</div>
        <div>${field('Durata (s, vuoto=automatica/permanente)', `<input id="pDur" type="number" step="0.5" value="${it.durata_sec ?? ''}">`)}</div>
        <div>${field('Priorità', `<select id="pPrio"><option value="normale" ${it.priorita !== 'alta' ? 'selected' : ''}>Normale</option><option value="alta" ${it.priorita === 'alta' ? 'selected' : ''}>Alta</option></select>`)}</div>
        ${it.tipo !== 'audio' && it.tipo !== 'delay' && it.tipo !== 'note' ? `<div>${field('Schermo', `<select id="pScreen"><option value="">—</option>${CF.screens.map(s => `<option value="${s.id}" ${s.id == it.screen_id ? 'selected' : ''}>${esc(s.nome)}</option>`).join('')}</select>`)}</div>` : ''}
        ${it.tipo === 'video' ? `<div>${field('Audio incorporato', `<input id="pUseAudio" type="checkbox" ${(it.config?.use_embedded_audio) ? 'checked' : ''}>`)}</div>` : ''}
        ${it.tipo === 'audio' ? `<div>${field('Volume', `<input id="pVol" type="number" min="0" max="1" step="0.05" value="${it.config?.volume ?? 1}">`)}</div>` : ''}
        ${it.tipo === 'delay' ? `<div>${field('Ambito', `<select id="pScope"><option value="global" ${(it.config?.scope || 'global') === 'global' ? 'selected' : ''}>Globale</option><option value="lane" ${it.config?.scope === 'lane' ? 'selected' : ''}>Locale (corsia)</option></select>`)}</div>` : ''}
        ${it.tipo === 'note' ? `<div style="grid-column:1/-1">${field('Testo', `<input id="pNoteText" value="${esc(it.config?.text || '')}" style="width:100%">`)}
            ${field('Visibile per (secondi, vuoto = fino a lettura)', `<input id="pNoteTtl" type="number" min="0" step="1" value="${it.config?.durata_vis ?? ''}">`)}</div>` : ''}
        ${it.tipo === 'video' || it.tipo === 'image' || it.tipo === 'audio' ? `<div>${field('Transizione entrata (s)', `<input id="pTransIn" type="number" min="0" step="0.1" value="${it.config?.transizione_in ?? ''}" placeholder="0.4">`)}
        ${field('Transizione uscita (s)', `<input id="pTransOut" type="number" min="0" step="0.1" value="${it.config?.transizione_out ?? ''}" placeholder="0.4">`)}</div>` : ''}
        ${it.tipo === 'gobbo' ? `<div>${field('Testo', `<select id="pGobboText">${CF.gobboTexts.map(g => `<option value="${g.id}" ${g.id == it.config?.text_id ? 'selected' : ''}>${esc(g.nome)}</option>`).join('')}</select>`)}</div>
        <div>${field('Modalità', `<select id="pGobboMode"><option value="overlay" ${it.config?.mode !== 'fullscreen' ? 'selected' : ''}>Sovrapposto</option><option value="fullscreen" ${it.config?.mode === 'fullscreen' ? 'selected' : ''}>Schermo intero</option></select>`)}</div>
        <div>${field('Velocità (px/s)', `<input id="pGobboSpeed" type="number" min="1" step="1" value="${it.config?.speed ?? ''}" placeholder="predefinita">`)}</div>
        <div>${field('Se sospeso', `<select id="pGobboRule"><option value="sospendi" ${(it.config?.suspend_rule || 'sospendi') === 'sospendi' ? 'selected' : ''}>Sospendi</option><option value="nascondi" ${it.config?.suspend_rule === 'nascondi' ? 'selected' : ''}>Nascondi</option></select>`)}</div>` : ''}
        ${it.tipo === 'screensaver' ? `<div>${field('File', `<input id="pSsFile" value="${esc(it.config?.file_path || it.file_path || '')}" style="width:100%" placeholder="percorso file">`)}</div>` : ''}
        </div>
        <div style="margin-top:12px;display:flex;gap:8px">
            <button class="danger small" onclick="edDelete(${idx})">Rimuovi</button>
            <button class="primary small" onclick="edApplyProps(${idx})">Applica</button>
        </div></div>`;
    window._edIdx = idx;
}

function edApplyProps(idx) {
    const it = edItems()[idx]; if (!it) return;
    it.inizio_sec = parseFloat($('#pInizio')?.value ?? it.inizio_sec);
    it.durata_sec = $('#pDur')?.value === '' || $('#pDur')?.value == null ? it.durata_sec : parseFloat($('#pDur').value);
    it.priorita = $('#pPrio')?.value || it.priorita;
    if ($('#pScreen')) it.screen_id = +$('#pScreen').value || null;
    it.config = { ...(it.config || {}) };
    if (it.tipo === 'video') it.config.use_embedded_audio = $('#pUseAudio')?.checked || false;
    if (it.tipo === 'audio') it.config.volume = parseFloat($('#pVol')?.value ?? 1);
    if (it.tipo === 'delay') it.config.scope = $('#pScope')?.value || 'global';
    if (it.tipo === 'note') { it.config.text = $('#pNoteText')?.value || ''; it.config.durata_vis = $('#pNoteTtl')?.value === '' ? null : parseFloat($('#pNoteTtl').value); }
    if (it.tipo === 'video' || it.tipo === 'image' || it.tipo === 'audio') {
        it.config.transizione_in = $('#pTransIn')?.value === '' ? undefined : parseFloat($('#pTransIn').value);
        it.config.transizione_out = $('#pTransOut')?.value === '' ? undefined : parseFloat($('#pTransOut').value);
        if (it.config.transizione_in === undefined) delete it.config.transizione_in;
        if (it.config.transizione_out === undefined) delete it.config.transizione_out;
    }
    if (it.tipo === 'gobbo') { it.config.text_id = +$('#pGobboText')?.value || null; it.config.mode = $('#pGobboMode')?.value || 'overlay';
        it.config.speed = $('#pGobboSpeed')?.value === '' ? undefined : parseFloat($('#pGobboSpeed').value);
        if (it.config.speed === undefined) delete it.config.speed;
        it.config.suspend_rule = $('#pGobboRule')?.value || 'sospendi'; }
    if (it.tipo === 'screensaver') { it.config.file_path = $('#pSsFile')?.value || ''; it.file_path = it.config.file_path; }
    renderSceneEditor(); edSelect(idx);
}

function edEdit(idx) { edSelect(idx); }
function edDelete(idx) { edItems().splice(idx, 1); renderSceneEditor(); $('#edProps').innerHTML = ''; }

async function edAddMedia(tipo) {
    $('#edAddMenu').classList.add('hidden');
    const files = (ED.library || []).filter(m => {
        const t = (m.file_type || '').toUpperCase();
        return tipo === 'video' ? t === 'VIDEO' : tipo === 'image' ? t === 'FOTO' : t === 'AUDIO';
    });
    if (!files.length) {
        const path = prompt('Nessun file in libreria. Inserisci percorso file:');
        if (!path) return;
        ED.scene.items.push({ tipo, file_path: path, screen_id: tipo === 'audio' ? null : CF.screens[0]?.id, inizio_sec: 0, durata_sec: tipo === 'image' ? null : null, config: {}, priorita: 'normale' });
        renderSceneEditor(); return;
    }
    modal(`<h2>Aggiungi ${tipo}</h2>` + files.map(f => `
        <div style="padding:8px;border:1px solid var(--border);border-radius:6px;margin-bottom:6px;cursor:pointer" onclick="edPickFile('${esc(f.file_path).replace(/'/g, "\\'")}','${tipo}')">
            <b>${esc(f.file_name)}</b> <span class="badge">${esc(f.file_type)}</span>
            <div style="color:var(--muted);font-size:11px">${esc(f.file_path)}${f.duration_sec ? ' • ' + fmtT(f.duration_sec) : ''}</div>
        </div>`).join('') + `<div class="row"><button onclick="closeModal()">Annulla</button></div>`);
}

function edPickFile(path, tipo) {
    closeModal();
    const it = { tipo, file_path: path, media_id: null, screen_id: tipo === 'audio' ? null : CF.screens[0]?.id, inizio_sec: 0, durata_sec: null, config: {}, priorita: 'normale' };
    if (tipo === 'video') it.config.use_embedded_audio = true;
    ED.scene.items.push(it);
    renderSceneEditor();
}

function edAddElement(tipo) {
    $('#edAddMenu').classList.add('hidden');
    const it = { tipo, screen_id: CF.screens[0]?.id, inizio_sec: 0, durata_sec: tipo === 'delay' ? 30 : null, config: {}, priorita: 'normale' };
    if (tipo === 'delay') it.config = { scope: 'global' };
    if (tipo === 'note') it.config = { text: 'Nota' };
    if (tipo === 'gobbo') it.config = { text_id: CF.gobboTexts[0]?.id || null, mode: 'overlay' };
    if (tipo === 'screensaver' || tipo === 'clock') it.config = { screen_ids: CF.screens.map(s => s.id) };
    ED.scene.items.push(it);
    renderSceneEditor();
    edSelect(ED.scene.items.length - 1);
}

async function edSave() {
    const items = edItems().map(it => {
        const o = { tipo: it.tipo, screen_id: it.screen_id, media_id: it.media_id, file_path: it.file_path, inizio_sec: it.inizio_sec, durata_sec: it.durata_sec, config: it.config, priorita: it.priorita };
        return o;
    });
    const r = await api('/api/cueflow/scene-items/save', { scene_id: ED.scene.id, items });
    if (r.ok) { toast('Scena salvata'); const s = await api(`/api/cueflow/scene?id=${ED.scene.id}`); ED.scene = s.data; renderSceneEditor(); }
    else toast(r.error || 'Errore', true);
}

/* =================== LIBRERIA =================== */
let LIB = [];
async function initLibrary() {
    const page = $('#page');
    page.innerHTML = `
    <div style="display:flex;gap:10px;align-items:center;margin-bottom:14px;flex-wrap:wrap">
        <h2 style="font-size:16px">Libreria</h2>
        <input id="libSearch" placeholder="Cerca file…" oninput="renderLib()">
        <select id="libType" onchange="renderLib()"><option value="">Tutti</option><option>VIDEO</option><option>FOTO</option><option>AUDIO</option></select>
        <div class="spacer" style="flex:1"></div>
        <button class="primary" onclick="libRegister()">+ Registra file</button>
    </div>
    <div class="card" style="padding:0;overflow:auto"><table><thead><tr>
        <th>File</th><th>Tipo</th><th>Percorso</th><th>Dimensione</th><th>Stato</th><th></th>
    </tr></thead><tbody id="libBody"></tbody></table></div>`;
    const r = await api(`/api/cueflow/library?project_id=${CF.projectId}`);
    LIB = r.data || [];
    renderLib();
}
function renderLib() {
    const q = ($('#libSearch')?.value || '').toLowerCase(), t = $('#libType')?.value || '';
    const list = LIB.filter(m => (!t || m.file_type === t) && ((m.file_name || '') + (m.file_path || '')).toLowerCase().includes(q));
    $('#libBody').innerHTML = list.map(m => `<tr>
        <td>${esc(m.file_name)}</td><td><span class="badge">${esc(m.file_type)}</span></td>
        <td style="font-size:11px;color:var(--muted);max-width:280px;overflow:hidden;text-overflow:ellipsis">${esc(m.file_path)}</td>
        <td>${m.file_size ? (m.file_size / 1048576).toFixed(1) + ' MB' : '—'}</td>
        <td>${m.exists === false ? '<span class="badge err">mancante</span>' : '<span class="badge ok">ok</span>'}</td>
        <td><button class="small danger" onclick="libDelete(${m.id})">${icon('x')}</button></td></tr>`).join('')
        || '<tr><td colspan="6" style="color:var(--muted);text-align:center;padding:30px">Libreria vuota</td></tr>';
}
async function libRegister() {
    const path = prompt('Percorso del file (assoluto o relativo al server):'); if (!path) return;
    const r = await api('/api/cueflow/library/register', { project_id: CF.projectId, file_path: path });
    if (r.ok) { toast('File registrato'); initLibrary(); } else toast(r.error || 'Errore', true);
}
async function libDelete(id) {
    if (!confirm('Rimuovere dalla libreria? Il file su disco non viene toccato.')) return;
    await api('/api/cueflow/library/delete', { id }); LIB = LIB.filter(m => m.id !== id); renderLib();
}

/* =================== SCHERMI =================== */
async function initScreens() {
    const page = $('#page');
    page.innerHTML = `
    <div style="display:flex;gap:10px;align-items:center;margin-bottom:14px">
        <h2 style="font-size:16px">Schermi</h2><div class="spacer" style="flex:1"></div>
        <button class="primary" onclick="scrCreate()">+ Nuovo schermo</button>
    </div>
    <div id="scrList" class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))"></div>`;
    renderScreens();
}
async function renderScreens() {
    const r = await api(`/api/cueflow/screens?project_id=${CF.projectId}`);
    const list = r.data || [];
    $('#scrList').innerHTML = list.map(s => `
        <div class="card">
            <div style="display:flex;gap:8px;align-items:center">
                <b>${esc(s.nome)}</b><span class="badge">#${s.id}</span>
            </div>
            <div style="margin-top:10px;font-size:12px;color:var(--muted)">
                Black Screen: ${s.include_black_screen ? 'sì' : 'no'}<br>
                Uscita: ${esc(s.output_label || '—')}
            </div>
            <div style="margin-top:10px;display:flex;gap:6px">
                <button class="small" onclick="scrEdit(${s.id},'${esc(s.nome)}',${s.include_black_screen},'${esc(s.output_label || '')}')">Modifica</button>
                <button class="small danger" onclick="scrDelete(${s.id})">Elimina</button>
            </div>
        </div>`).join('') || '<div class="empty" style="color:var(--muted)">Nessuno schermo</div>';
}
function scrCreate() { scrEdit(0, '', 1, ''); }
function scrEdit(id, nome, bs, out) {
    modal(`<h2>${id ? 'Modifica' : 'Nuovo'} schermo</h2>
        ${field('Nome *', `<input id="sNome" value="${esc(nome)}" style="width:100%">`)}
        ${field('Etichetta uscita', `<input id="sOut" value="${esc(out)}" style="width:100%" placeholder="es. HDMI 1">`)}
        ${field('Includi nel Black Screen', `<input id="sBs" type="checkbox" ${bs ? 'checked' : ''}>`)}
        <div class="row"><button onclick="closeModal()">Annulla</button><button class="primary" onclick="scrSave(${id})">Salva</button></div>`);
}
async function scrSave(id) {
    const nome = $('#sNome').value.trim(); if (!nome) return toast('Nome obbligatorio', true);
    const d = { project_id: CF.projectId, nome, output_label: $('#sOut').value, include_black_screen: $('#sBs').checked ? 1 : 0 };
    if (id) d.id = id;
    const r = await api('/api/cueflow/screens/save', d);
    if (r.ok) { closeModal(); renderScreens(); location.reload(); } else toast(r.error || 'Errore', true);
}
async function scrDelete(id) {
    const r = await api('/api/cueflow/screens/delete', { id });
    if (r.ok) { toast('Schermo eliminato'); renderScreens(); location.reload(); }
    else toast((r.error || 'Errore') + (r.usage ? ' — in uso da ' + r.usage.length + ' elementi' : ''), true);
}

/* =================== GOBBO =================== */
async function initGobbo() {
    const page = $('#page');
    page.innerHTML = `
    <div style="display:flex;gap:10px;align-items:center;margin-bottom:14px">
        <h2 style="font-size:16px">Gobbo elettronico</h2><div class="spacer" style="flex:1"></div>
        <button class="primary" onclick="gobCreate()">+ Nuovo testo</button>
    </div>
    <div id="gobList" class="grid" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))"></div>`;
    const r = await api(`/api/cueflow/gobbo?project_id=${CF.projectId}`);
    window._gob = r.data || [];
    renderGobList();
}
function renderGobList() {
    $('#gobList').innerHTML = (window._gob || []).map(g => `
        <div class="card">
            <b>${esc(g.nome)}</b>
            <div class="meta" style="color:var(--muted);font-size:12px;margin-top:6px">${esc((g.testo || '').slice(0, 120))}${(g.testo || '').length > 120 ? '…' : ''}</div>
            <div style="margin-top:10px;display:flex;gap:6px">
                <button class="small" onclick="gobEdit(${g.id})">Modifica</button>
                <button class="small danger" onclick="gobDelete(${g.id})">Elimina</button>
            </div>
        </div>`).join('') || '<div class="empty" style="color:var(--muted)">Nessun testo gobbo</div>';
}
function gobCreate() { gobEdit(0); }
function gobEdit(id) {
    const g = id ? (window._gob || []).find(x => x.id === id) : null;
    modal(`<h2>${id ? 'Modifica' : 'Nuovo'} testo gobbo</h2>
        ${field('Nome *', `<input id="gNome" value="${esc(g?.nome || '')}" style="width:100%">`)}
        ${field('Descrizione', `<input id="gDesc" value="${esc(g?.descrizione || '')}" style="width:100%">`)}
        ${field('Testo', `<textarea id="gTesto" rows="10" style="width:100%">${esc(g?.testo || '')}</textarea>`)}
        <div class="row"><button class="danger" onclick="gobDelete(${id})">Elimina</button><button onclick="closeModal()">Annulla</button><button class="primary" onclick="gobSave(${id})">Salva</button></div>`);
}
async function gobSave(id) {
    const nome = $('#gNome').value.trim(); if (!nome) return toast('Nome obbligatorio', true);
    const d = { project_id: CF.projectId, nome, descrizione: $('#gDesc').value, testo: $('#gTesto').value };
    if (id) d.id = id;
    const r = await api('/api/cueflow/gobbo/save', d);
    if (r.ok) { closeModal(); initGobbo(); } else toast(r.error || 'Errore', true);
}
async function gobDelete(id) {
    if (id && !confirm('Eliminare questo testo?')) return;
    if (id) await api('/api/cueflow/gobbo/delete', { id });
    closeModal(); initGobbo();
}

/* =================== VERIFICA =================== */
async function initVerify() {
    const page = $('#page');
    page.innerHTML = `<div style="display:flex;gap:10px;align-items:center;margin-bottom:14px">
        <h2 style="font-size:16px">Verifica e prova</h2><div class="spacer" style="flex:1"></div>
        <button onclick="runVerify()">Esegui verifica</button>
        <button onclick="location.href='/project?id=${CF.projectId}&page=regia&sim=1'">Simulazione</button>
    </div><div id="verifyReport"></div>`;
}
async function runVerify() {
    $('#verifyReport').innerHTML = '<div class="card">Verifica in corso…</div>';
    const r = await api(`/api/cueflow/verify?project_id=${CF.projectId}`);
    if (!r.ok) { $('#verifyReport').innerHTML = 'Errore verifica'; return; }
    const d = r.data;
    const sec = (title, arr, cls) => arr?.length ? `<div class="card" style="margin-bottom:12px"><h3 style="color:${cls};font-size:14px;margin-bottom:8px">${title} (${arr.length})</h3>${arr.map(x => `<div style="padding:4px 0;font-size:13px">${typeof x === 'string' ? esc(x) : esc(JSON.stringify(x))}</div>`).join('')}</div>` : '';
    $('#verifyReport').innerHTML =
        sec('Critici', d.critici, 'var(--red)') + sec('Errori', d.errori, 'var(--red)') +
        sec('Avvisi', d.avvisi, 'var(--yellow)') + sec('Informazioni', d.info, 'var(--muted)') ||
        '<div class="card">Nessun problema rilevato</div>';
}

/* =================== REGISTRO =================== */
async function initLog() {
    const page = $('#page');
    page.innerHTML = `<div style="display:flex;gap:10px;align-items:center;margin-bottom:14px">
        <h2 style="font-size:16px">Registro eventi</h2>
        <select id="logTipo" onchange="loadLog()"><option value="">Tutti</option><option>comando</option><option>avvio</option><option>fine</option><option>conflitto</option><option>assegnazione</option><option>avviso</option><option>nota</option></select>
        <div class="spacer" style="flex:1"></div>
        <button class="danger small" onclick="logClear()">Svuota</button>
    </div><div class="card" style="padding:0;overflow:auto"><table><thead><tr><th>Orario</th><th>Tipo</th><th>Descrizione</th><th>Risorsa</th></tr></thead><tbody id="logBody"></tbody></table></div>`;
    loadLog();
}
async function loadLog() {
    const t = $('#logTipo')?.value || '';
    const r = await api(`/api/cueflow/log?project_id=${CF.projectId}${t ? '&tipo=' + t : ''}`);
    $('#logBody').innerHTML = (r.data || []).map(e => `<tr>
        <td style="white-space:nowrap;font-size:12px">${esc((e.ts || '').slice(11, 19))}</td>
        <td><span class="badge ${e.tipo === 'conflitto' || e.tipo === 'avviso' ? 'warn' : 'info'}">${esc(e.tipo)}</span></td>
        <td>${esc(e.descrizione)}</td><td style="font-size:11px;color:var(--muted)">${esc(e.risorsa || '')}</td></tr>`).join('')
        || '<tr><td colspan="4" style="color:var(--muted);text-align:center;padding:30px">Nessun evento</td></tr>';
}
async function logClear() {
    if (!confirm('Svuotare il registro?')) return;
    await api('/api/cueflow/log/clear', { project_id: CF.projectId }); loadLog();
}

/* =================== IMPOSTAZIONI =================== */
async function initSettings() {
    const page = $('#page');
    const p = await api(`/api/cueflow/project?id=${CF.projectId}`);
    const d = p.data || {};
    const imp = d.impostazioni || {};
    const lib = d.library || [];
    const mediaFiles = lib.filter(m => m.exists !== false);
    window._setImp = imp;
    page.innerHTML = `
    <h2 style="font-size:16px;margin-bottom:14px">Impostazioni progetto</h2>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(340px,1fr))">
    <div class="card"><h3 style="font-size:14px;margin-bottom:10px">Generale</h3>
        ${field('Nome', `<input id="setNome" value="${esc(d.nome || '')}" style="width:100%">`)}
        ${field('Descrizione', `<textarea id="setDesc" rows="2" style="width:100%">${esc(d.descrizione || '')}</textarea>`)}
        <button class="primary" style="margin-top:10px" onclick="setSave()">Salva</button></div>
    <div class="card"><h3 style="font-size:14px;margin-bottom:10px">Audio</h3>
        ${field('Volume predefinito (0-1)', `<input id="setVol" type="number" min="0" max="1" step="0.05" value="${imp.audio?.volume ?? 1}" style="width:100%">`)}
        ${field('Dissolvenza predefinita (secondi)', `<input id="setFade" type="number" min="0" step="0.1" value="${imp.audio?.fade ?? 0}" style="width:100%">`)}
        ${field('Sorgente occupata', `<select id="setAudioRule"><option value="attendi" ${(imp.audio?.on_busy || 'attendi') === 'attendi' ? 'selected' : ''}>Attendi</option><option value="escludi" ${imp.audio?.on_busy === 'escludi' ? 'selected' : ''}>Escludi</option></select>`)}
        <div style="color:var(--muted);font-size:11px;margin-top:6px">Salvare da questa pagina o dalla sezione Elementi ausiliari.</div></div>
    <div class="card"><h3 style="font-size:14px;margin-bottom:10px">Orologio</h3>
        ${field('Formato', `<select id="setClkFmt"><option value="24" ${(imp.orologio?.format || '24') === '24' ? 'selected' : ''}>24 ore</option><option value="12" ${imp.orologio?.format === '12' ? 'selected' : ''}>12 ore</option></select>`)}
        ${field('Mostra data', `<input id="setClkDate" type="checkbox" ${(imp.orologio?.show_date ?? true) ? 'checked' : ''}>`)}
        ${field('Dimensione (px)', `<input id="setClkSize" type="number" value="${imp.orologio?.size || 120}" style="width:100%">`)}
        ${field('Posizione', `<select id="setClkPos"><option value="center" ${(imp.orologio?.position || 'center') === 'center' ? 'selected' : ''}>Centro</option><option value="top" ${imp.orologio?.position === 'top' ? 'selected' : ''}>Alto</option><option value="bottom" ${imp.orologio?.position === 'bottom' ? 'selected' : ''}>Basso</option></select>`)}
        <button class="primary" style="margin-top:10px" onclick="setSaveAux()">Salva ausiliari</button></div>
    <div class="card"><h3 style="font-size:14px;margin-bottom:10px">Gobbo</h3>
        ${field('Velocità predefinita (px/s)', `<input id="setGobSpeed" type="number" min="1" step="1" value="${imp.gobbo?.speed || 40}" style="width:100%">`)}
        ${field('Dimensione carattere (px)', `<input id="setGobFont" type="number" min="8" step="1" value="${imp.gobbo?.font_size || 42}" style="width:100%">`)}
        ${field('Colore testo', `<input id="setGobColor" type="color" value="${imp.gobbo?.color || '#ffffff'}">`)}
        ${field('Sfondo', `<input id="setGobBg" value="${esc(imp.gobbo?.background || 'rgba(0,0,0,.55)')}" style="width:100%" placeholder="rgba(0,0,0,.55)">`)}
        <button class="primary" style="margin-top:10px" onclick="setSaveAux()">Salva ausiliari</button></div>
    <div class="card"><h3 style="font-size:14px;margin-bottom:10px">Salvaschermo</h3>
        ${field('File predefinito', `<select id="setSsFile" style="width:100%"><option value="">—</option>${mediaFiles.map(m => `<option value="${esc(m.file_path)}" ${imp.salvaschermo?.default_file === m.file_path ? 'selected' : ''}>${esc(m.file_name)}</option>`).join('')}</select>`)}
        <div style="color:var(--muted);font-size:11px;margin-top:6px">I file (immagini o filmati) si registrano nella <a href="/project?id=${CF.projectId}&page=library">Libreria</a>.</div>
        <button class="primary" style="margin-top:10px" onclick="setSaveAux()">Salva ausiliari</button></div>
    <div class="card"><h3 style="font-size:14px;margin-bottom:10px">Regole di esecuzione</h3>
        ${field('Finestra di validità predefinita (s, vuoto = nessuna)', `<input id="setValidita" type="number" min="0" step="1" value="${imp.regole?.validita_sec ?? ''}" style="width:100%">`)}
        ${field('Ripresa in ritardo predefinita', `<select id="setRipresa"><option value="esegui" ${(imp.regole?.ripresa || 'esegui') === 'esegui' ? 'selected' : ''}>Esegui</option><option value="salta" ${imp.regole?.ripresa === 'salta' ? 'selected' : ''}>Salta</option><option value="chiedi" ${imp.regole?.ripresa === 'chiedi' ? 'selected' : ''}>Chiedi conferma</option></select>`)}
        ${field('Oscura anche il gobbo col Black Screen', `<input id="setBlackGob" type="checkbox" ${imp.regole?.oscura_gobbo ? 'checked' : ''}>`)}
        <button class="primary" style="margin-top:10px" onclick="setSaveRules()">Salva regole</button></div>
    <div class="card"><h3 style="font-size:14px;margin-bottom:10px">Pericolose</h3>
        <button class="danger" onclick="setDelete()">Elimina progetto</button></div>
    </div>`;
}
function collectImpostazioni() {
    const imp = JSON.parse(JSON.stringify(window._setImp || {}));
    imp.audio = { ...(imp.audio || {}), volume: parseFloat($('#setVol')?.value ?? 1), fade: parseFloat($('#setFade')?.value ?? 0), on_busy: $('#setAudioRule')?.value || 'attendi' };
    imp.orologio = { ...(imp.orologio || {}), format: $('#setClkFmt')?.value || '24', show_date: $('#setClkDate')?.checked !== false, size: parseInt($('#setClkSize')?.value || 120, 10), position: $('#setClkPos')?.value || 'center' };
    imp.gobbo = { ...(imp.gobbo || {}), speed: parseFloat($('#setGobSpeed')?.value || 40), font_size: parseInt($('#setGobFont')?.value || 42, 10), color: $('#setGobColor')?.value || '#fff', background: $('#setGobBg')?.value || 'rgba(0,0,0,.55)' };
    imp.salvaschermo = { ...(imp.salvaschermo || {}), default_file: $('#setSsFile')?.value || null };
    return imp;
}
async function setSave() {
    const imp = collectImpostazioni();
    const r = await api('/api/cueflow/project/update', { id: CF.projectId, nome: $('#setNome').value, descrizione: $('#setDesc').value, impostazioni: imp });
    window._setImp = imp;
    toast(r.ok ? 'Salvato' : (r.error || 'Errore'), !r.ok);
}
async function setSaveAux() {
    const imp = collectImpostazioni();
    const r = await api('/api/cueflow/project/update', { id: CF.projectId, impostazioni: imp });
    window._setImp = imp;
    toast(r.ok ? 'Impostazioni salvate' : (r.error || 'Errore'), !r.ok);
}
async function setSaveRules() {
    const imp = collectImpostazioni();
    imp.regole = { ...(imp.regole || {}), validita_sec: $('#setValidita')?.value === '' ? null : parseFloat($('#setValidita').value), ripresa: $('#setRipresa')?.value || 'esegui', oscura_gobbo: $('#setBlackGob')?.checked };
    const r = await api('/api/cueflow/project/update', { id: CF.projectId, impostazioni: imp });
    window._setImp = imp;
    toast(r.ok ? 'Regole salvate' : (r.error || 'Errore'), !r.ok);
}
async function setDelete() {
    if (!confirm('Eliminare definitivamente il progetto?')) return;
    await api('/api/cueflow/project/delete', { id: CF.projectId });
    location.href = '/projects';
}

/* =================== REGIA =================== */
let REG = null, REG_TIMER = null;
const SIM = new URLSearchParams(location.search).get('sim') === '1';

async function initRegia() {
    const page = $('#page');
    page.innerHTML = `
    ${SIM ? '<div class="card" style="border-color:var(--yellow);margin-bottom:12px;color:var(--yellow)">' + icon('alert',16) + ' MODALITÀ SIMULAZIONE — la Scaletta scorre senza inviare nulla alle uscite reali</div>' : ''}
    <div style="display:flex;gap:8px;align-items:center;margin-bottom:12px;flex-wrap:wrap">
        <button id="btnStart" class="primary" onclick="regStart()">${icon('play')} ${SIM ? 'Avvia simulazione' : 'Avvia'}</button>
        <button id="btnPause" style="background:var(--orange);border-color:var(--orange);color:#1a1000;font-weight:700" onclick="regCmd('pause')">${icon('pause')} Pausa</button>
        <button id="btnResume" class="hidden" style="background:var(--orange);border-color:var(--orange);color:#1a1000;font-weight:700" onclick="regCmd('resume')">${icon('play')} Riprendi</button>
        <button id="btnProsegui" class="hidden" style="background:var(--green);border-color:var(--green);color:#0a1f05;font-weight:700" onclick="regCmd('prosegui')">${icon('skip')} Prosegui</button>
        <button id="btnBlack" style="background:#232a3f;border-color:#3a4568;color:#dfe5f2;font-weight:600" onclick="regCmd('black_screen',{on:!REG?.black_screen})">${icon('blackscreen')} Black Screen</button>
        <button id="btnStop" class="danger" onclick="regStop()">${icon('stop')} Stop</button>
        <div class="spacer" style="flex:1"></div>
        <span id="regPos" style="font-variant-numeric:tabular-nums;color:var(--muted)"></span>
    </div>
    <div style="display:grid;grid-template-columns:250px 1fr 300px;gap:12px;min-height:0">
        <div style="display:flex;flex-direction:column;gap:12px;min-height:0">
            <div class="card" style="padding:10px;overflow:auto;flex:1"><h3 style="font-size:14px;margin-bottom:8px;font-weight:700">scene</h3><div id="regScenes"></div></div>
            <div class="card" style="padding:10px;overflow:auto;max-height:220px"><h3 style="font-size:14px;margin-bottom:8px;font-weight:700">note</h3><div id="regNotes" style="font-size:13px"></div></div>
        </div>
        <div>
            <div id="regScreens" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:10px"></div>
            <div id="regCtx" style="margin-top:10px"></div>
        </div>
        <div class="card" style="padding:10px;display:flex;flex-direction:column;min-height:0">
            <h3 style="font-size:14px;margin-bottom:8px;font-weight:700">log ed errori</h3>
            <div id="regLogLive" style="flex:1;overflow:auto;font-size:12px"></div>
            <div style="font-size:11px;color:var(--muted);margin-top:6px"><a href="/project?id=${CF.projectId}&page=log">registro completo</a></div>
        </div>
    </div>
    <div class="card" style="margin-top:12px;padding:10px"><h3 style="font-size:14px;margin-bottom:8px;font-weight:700">timeline</h3><div id="regTimeline" style="position:relative;height:120px;overflow:hidden"></div></div>`;
    REG = { tab: 'notes' };
    await regPoll();
    REG_TIMER = setInterval(regPoll, 800);
}

async function regStart() {
    await regCmd(SIM ? 'simulation_start' : 'start');
}
async function regCmd(cmd, extra) {
    const r = await api('/api/cueflow/execution', { project_id: CF.projectId, command: cmd, ...(extra || {}) });
    if (!r.ok) toast(r.error || 'Errore', true);
    regPoll();
    return r;
}
async function regStop() {
    if (!confirm('Stop: interrompere tutto e riportare il progetto allo stato iniziale?')) return;
    regCmd('stop');
}
async function regPoll() {
    if (CF.page !== 'regia') { clearInterval(REG_TIMER); return; }
    const st = await api(`/api/cueflow/execution/state?project_id=${CF.projectId}`);
    if (!st.ok) return;
    REG.state = st;
    renderRegia(st);
    updateStatusBar();
}
function renderRegia(st) {
    $('#regPos').textContent = 'posizione ' + fmtT(st.posizione_sec || 0);
    $('#btnPause').style.display = st.scaletta_stato === 'esecuzione' ? '' : 'none';
    $('#btnResume').style.display = st.scaletta_stato === 'pausa' ? '' : 'none';
    $('#btnStart').disabled = st.scaletta_stato !== 'ferma';
    $('#btnProsegui').classList.toggle('hidden', !st.waiting_manual_pause);
    // scene buttons
    const runningScenes = (st.runs || []).filter(r => r.kind === 'scene').map(r => r.scene_id);
    $('#regScenes').innerHTML = CF.scenes.map(s => {
        const active = runningScenes.includes(s.id);
        const stt = active ? '<span style="font-size:10px;font-weight:700;background:rgba(0,0,0,.25);border-radius:8px;padding:1px 6px">in esecuzione</span>' : '';
        const screensUsed = [...new Set((s.items || []).map(i => i.screen_id).filter(Boolean))]
            .map(id => CF.screens.find(x => x.id == id)?.nome || '#' + id).join(', ') || '—';
        const hasAudio = (s.items || []).some(i => i.tipo === 'audio' || (i.tipo === 'video' && i.config?.use_embedded_audio));
        const bg = s.colore || '#3d8bfd';
        return `<button class="small regscene" style="display:block;width:100%;text-align:left;margin-bottom:6px;background:${bg};border-color:rgba(0,0,0,.35);color:#0d0d0d;border-radius:8px;padding:7px 10px;${active ? 'outline:2px solid #fff;outline-offset:1px' : ''}" onclick="regSceneStart(${s.id})">
            <b style="font-size:13px">${icon('play',11)} ${esc(s.nome)}</b> ${stt}<div style="font-size:10px;font-family:ui-monospace,monospace;color:rgba(0,0,0,.75);margin-top:2px">${s.items?.length || 0} contenuti • ${esc(screensUsed)}${hasAudio ? ' • audio' : ''} • ${s.durata ? fmtT(s.durata) : 'durata n.d.'}</div></button>`;
    }).join('');
    // screens
    $('#regScreens').innerHTML = (st.screens || []).map(sc => {
        const occ = sc.occupant;
        let preview = '<div style="height:120px;background:#000;border-radius:6px;display:flex;align-items:center;justify-content:center;color:var(--muted);font-size:12px">Nessun contenuto</div>';
        if (occ && occ.file_path) {
            const isImg = /\.(png|jpe?g|gif|webp|svg)$/i.test(occ.file_path);
            const isVid = /\.(mp4|webm|mov|mkv|avi)$/i.test(occ.file_path);
            if (isImg) preview = `<img src="${mediaUrl(occ.file_path)}" style="width:100%;height:120px;object-fit:contain;background:#000;border-radius:6px">`;
            else if (isVid) preview = `<video src="${mediaUrl(occ.file_path)}" muted autoplay loop style="width:100%;height:120px;object-fit:contain;background:#000;border-radius:6px"></video>`;
            else preview = `<div style="height:120px;background:#000;border-radius:6px;display:flex;align-items:center;justify-content:center;color:var(--muted)">${esc(occ.item_tipo || occ.kind)}</div>`;
        } else if (occ) {
            preview = `<div style="height:120px;background:#111;border-radius:6px;display:flex;align-items:center;justify-content:center;color:var(--text);font-size:13px;padding:10px;text-align:center">${esc(occ.text || occ.label || occ.item_tipo || '')}</div>`;
        }
        const bs = st.black_screen && sc.include_black_screen ? '<div style="position:absolute;inset:0;background:#000;border-radius:6px"></div>' : '';
        const susp = occ?.state === 'suspended' ? ' <span class="badge warn">sospeso</span>' : '';
        return `<div class="card" style="padding:10px;position:relative">
            <div style="display:flex;justify-content:space-between;margin-bottom:6px"><b>${esc(sc.nome)}</b>
            <span style="display:flex;gap:4px">
                <button class="small" onclick="regScreenMsg(${sc.id})" title="Messaggio di testo">${icon('message')}</button>
                <button class="small" onclick="regScreenBlack(${sc.id},${sc.blackout ? 0 : 1})" title="Oscura">${icon(sc.blackout ? 'contrast' : 'blackscreen')}</button>
            </span></div>
            <div style="position:relative">${preview}${bs}</div>
            <div style="margin-top:6px;font-size:12px">${occ ? esc(occ.label || occ.item_tipo || '') + susp : '<span style="color:var(--muted)">Nessun contenuto</span>'}
                <a href="/project/output?project_id=${CF.projectId}&screen_id=${sc.id}" target="_blank" style="font-size:10px;margin-left:6px">apri uscita ${icon('external',10)}</a></div>
            ${sc.queue?.length ? `<div style="font-size:11px;color:var(--yellow);margin-top:2px">In attesa: ${sc.queue.map(q => esc(q.label)).join(', ')}</div>` : ''}
            ${sc.suspended ? `<div style="font-size:11px;color:var(--yellow)">Sospeso: ${esc(sc.suspended.label || '')}</div>` : ''}
        </div>`;
    }).join('');
    // pannello info
    renderRegPanel(st);
    // timeline
    renderRegTimeline(st);
    // audio contestuale
    renderRegCtx(st);
}
function mediaUrl(path) {
    if (!path) return '';
    if (/^https?:/.test(path)) return path;
    return '/api/cueflow/media?path=' + encodeURIComponent(path);
}
function regSceneStart(id) {
    const delay = parseFloat(prompt('Avviare la scena. Eventuale ritardo in secondi (0 = subito):', '0') || '0');
    if (delay === null) return;
    regCmd('scene_start', { scene_id: id, delay });
}
function regScreenMsg(id) {
    const text = prompt('Messaggio da mostrare sullo schermo:'); if (!text) return;
    const stile = prompt('Stile (info|warning|error):', 'info') || 'info';
    regCmd('message', { screen_id: id, text, stile });
}
function regScreenBlack(id, on) { regCmd('screen_blackout', { screen_id: id, on: !!on }); }

async function renderRegPanel(st) {
    const notes = (st.notifications || []).filter(n => n.kind === 'note');
    const confirms = (st.notifications || []).filter(n => n.kind === 'confirm');
    const pn = $('#regNotes');
    if (pn) pn.innerHTML = notes.concat(confirms).map(n => `<div style="padding:8px;border:1px solid ${n.require_confirm ? 'var(--yellow)' : 'var(--border)'};border-radius:8px;margin-bottom:6px;background:var(--panel2)">
        <div>${esc(n.text)}</div><div style="font-size:11px;color:var(--accent);margin-top:4px;font-variant-numeric:tabular-nums">${n.scene_label ? esc(n.scene_label) : ''}${n.require_confirm ? ' — richiede conferma' : ''}</div>
        ${n.require_confirm ? `<button class="small" style="margin-top:6px" onclick="noteRead('${n.id}')">Letto</button>` : ''}</div>`).join('')
        || '<div style="color:var(--muted)">Nessuna nota</div>';
    const pl = $('#regLogLive');
    if (pl) {
        const warns = [];
        (st.screens || []).forEach(sc => { if (sc.queue?.length) warns.push(`${sc.nome}: in attesa — ${sc.queue.map(q => q.label).join(', ')}`); });
        const whtml = warns.map(w => `<div style="padding:6px 8px;border-left:3px solid var(--yellow);margin-bottom:6px;color:var(--yellow)">${esc(w)}</div>`).join('');
        if (!REG._logCache) REG._logCache = { ts: 0, html: '' };
        if (Date.now() - REG._logCache.ts > 3000) {
            REG._logCache.ts = Date.now();
            api(`/api/cueflow/log?project_id=${CF.projectId}`).then(r => {
                REG._logCache.html = (r.data || []).slice(0, 12).map(e => `<div style="padding:3px 0;border-bottom:1px solid var(--border)"><span style="color:var(--muted);font-variant-numeric:tabular-nums">${esc((e.ts || '').slice(11, 19))}</span> <span class="badge ${e.tipo === 'conflitto' || e.tipo === 'avviso' ? 'warn' : 'info'}" style="font-size:9px">${esc(e.tipo)}</span> ${esc(e.descrizione)}</div>`).join('');
                const pl2 = $('#regLogLive'); if (pl2) pl2.innerHTML = whtml + REG._logCache.html || '<div style="color:var(--muted)">Nessun evento</div>';
            });
        }
        pl.innerHTML = whtml + REG._logCache.html || '<div style="color:var(--muted)">Nessun evento</div>';
    }
}
async function noteRead(id) { await api('/api/cueflow/notifications/read', { project_id: CF.projectId, id }); regPoll(); }
function renderRegTimeline(st) {
    const tl = $('#regTimeline'); if (!tl) return;
    // compatta: scena in esecuzione + prossimi eventi
    let html = `<div style="position:absolute;top:6px;left:0;right:0;font-size:11px;color:var(--muted)">posizione ${fmtT(st.posizione_sec || 0)}</div>`;
    (st.runs || []).forEach(r => {
        html += `<div style="position:absolute;top:26px;left:10px"><span class="badge ok">${esc(r.label)}</span> <span style="font-size:11px;color:var(--muted)">${r.level === 1 ? 'manuale' : r.level === 3 ? 'ausiliario' : 'programmato'}</span></div>`;
    });
    tl.innerHTML = html;
}
function renderRegCtx(st) {
    const c = $('#regCtx'); if (!c) return;
    const aud = st.audio?.occupant;
    const ctrl = st.audio_ctrl || { volume: 1, muted: false };
    const gob = st.gobbo?.occupant;
    let html = `<div class="card" style="padding:8px;font-size:12px">
        <b>Audio</b>: ${aud ? esc(aud.label || aud.file_path || '') + ` <span class="badge">${aud.state}</span>` : 'silenzio'}
        ${aud ? `<button class="small" style="margin-left:8px" onclick="regAudioStop()">Ferma</button>` : ''}
        <div style="display:flex;align-items:center;gap:6px;margin-top:6px">
            <span title="Volume">${icon('volume',16)}</span>
            <input type="range" min="0" max="1" step="0.05" value="${ctrl.muted ? 0 : ctrl.volume}" style="flex:1" oninput="regAudioVol(this.value)">
            <button class="small" onclick="regAudioMute()">${icon(ctrl.muted ? 'mute' : 'volume')}</button>
        </div>`;
    if (gob) {
        html += `<div style="margin-top:10px;border-top:1px solid var(--border);padding-top:8px">
            <b>Gobbo</b>: ${esc(gob.label || 'attivo')} ${gob.scroll_paused ? '<span class="badge warn">in pausa</span>' : ''} ${gob.hidden ? '<span class="badge">nascosto</span>' : ''}
            <div style="font-size:11px;color:var(--muted);margin:4px 0">scorrimento ${Math.round(gob.scroll_pos || 0)}px • ${Math.round(gob.scroll_speed || 0)}px/s</div>
            <div style="display:flex;gap:4px;flex-wrap:wrap">
                <button class="small" onclick="regGobbo('up')" title="Su (freccia su)">${icon('up')}</button>
                <button class="small" onclick="regGobbo('down')" title="Giù (freccia giù)">${icon('down')}</button>
                <button class="small" onclick="regGobbo('pause')" title="Pausa scorrimento (spazio)">${icon('pause')}</button>
                <button class="small" onclick="regGobbo('reset')" title="Riavvolgi">${icon('skipback')}</button>
                <button class="small" onclick="regGobbo('speed',-10)">${icon('minus')}</button>
                <button class="small" onclick="regGobbo('speed',+10)">${icon('plus')}</button>
            </div></div>`;
    } else {
        html += `<div style="margin-top:10px;border-top:1px solid var(--border);padding-top:8px;color:var(--muted)"><b>Gobbo</b>: inattivo</div>`;
    }
    html += `</div>`;
    c.innerHTML = html;
}
async function regAudioStop() { await regCmd('audio_stop'); }
async function regAudioVol(v) { await regCmd('audio_set', { volume: parseFloat(v) }); }
async function regAudioMute() {
    const cur = REG?.state?.audio_ctrl || {};
    await regCmd('audio_set', { muted: !(cur.muted) });
}
async function regGobbo(action, delta) {
    if (action === 'speed') {
        const cur = REG?.state?.gobbo?.occupant?.scroll_speed || 40;
        await regCmd('gobbo', { action: 'speed', value: Math.max(5, cur + delta) });
    } else {
        await regCmd('gobbo', { action });
    }
}

/* ---------- avvio ---------- */
boot();
