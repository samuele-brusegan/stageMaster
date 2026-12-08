<?php
/** CueFlow — homepage "I miei progetti" (par. 15) */
$projects = $projects ?? [];
?>
<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>CueFlow — I miei progetti</title>
<style>
:root{--bg:#14161a;--panel:#1d2026;--panel2:#23272f;--border:#2e333c;--text:#e8eaed;--muted:#9aa0aa;--accent:#3d8bfd;--green:#5f9e6e;--red:#bf4646;--yellow:#c9a227}
*{box-sizing:border-box;margin:0}
body{background:var(--bg);color:var(--text);font:14px/1.5 system-ui,sans-serif;height:100vh;display:flex;flex-direction:column}
header{display:flex;align-items:center;gap:16px;padding:14px 24px;background:var(--panel);border-bottom:1px solid var(--border)}
header h1{font-size:18px;font-weight:600}
header .brand{font-weight:800;letter-spacing:.5px;color:var(--accent)}
.spacer{flex:1}
input,select,textarea{background:var(--panel2);border:1px solid var(--border);color:var(--text);border-radius:6px;padding:8px 10px;font:inherit}
button{background:var(--panel2);border:1px solid var(--border);color:var(--text);border-radius:6px;padding:8px 14px;font:inherit;cursor:pointer}
button:hover{border-color:var(--accent)}
button.primary{background:var(--accent);border-color:var(--accent);color:#fff}
button.danger{background:var(--red);border-color:var(--red);color:#fff}
main{flex:1;overflow:auto;padding:24px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px}
.card{background:var(--panel);border:1px solid var(--border);border-radius:10px;padding:18px;cursor:pointer;position:relative}
.card:hover{border-color:var(--accent)}
.card h3{margin-bottom:4px}
.card .meta{color:var(--muted);font-size:12px}
.badge{display:inline-block;padding:2px 8px;border-radius:10px;font-size:11px;background:var(--panel2);border:1px solid var(--border);margin-right:6px}
.badge.ok{color:var(--green);border-color:var(--green)}
.badge.warn{color:var(--yellow);border-color:var(--yellow)}
.card .menu{position:absolute;top:10px;right:10px}
.card .menu select{font-size:12px;padding:4px 6px}
.modal-bg{position:fixed;inset:0;background:rgba(0,0,0,.6);display:none;align-items:center;justify-content:center;z-index:50}
.modal-bg.open{display:flex}
.modal{background:var(--panel);border:1px solid var(--border);border-radius:12px;padding:24px;width:420px;max-width:92vw}
.modal h2{margin-bottom:16px;font-size:16px}
.modal label{display:block;margin:12px 0 4px;color:var(--muted);font-size:12px}
.modal .row{display:flex;gap:8px;margin-top:20px;justify-content:flex-end}
.empty{color:var(--muted);text-align:center;padding:60px 0}
.toast{position:fixed;bottom:20px;right:20px;background:var(--panel2);border:1px solid var(--border);border-radius:8px;padding:10px 16px;display:none;z-index:60}
</style>
</head>
<body>
<header>
    <span class="brand">CueFlow</span>
    <h1>I miei progetti</h1>
    <div class="spacer"></div>
    <input id="search" placeholder="Cerca progetto…" oninput="render()">
    <button class="primary" onclick="openCreate()">+ Nuovo progetto</button>
    <button onclick="importProject()">Importa</button>
</header>
<main>
    <div id="grid" class="grid"></div>
    <div id="empty" class="empty" style="display:none">Nessun progetto. Creane uno nuovo per iniziare.</div>
</main>

<div id="modal" class="modal-bg"><div class="modal">
    <h2 id="modalTitle">Nuovo progetto</h2>
    <label>Nome *</label><input id="fNome" style="width:100%">
    <label>Descrizione</label><textarea id="fDesc" rows="2" style="width:100%"></textarea>
    <label>Schermi iniziali (uno per riga)</label>
    <textarea id="fScreens" rows="3" style="width:100%" placeholder="Schermo 1&#10;Schermo 2"></textarea>
    <div class="row">
        <button onclick="closeModal()">Annulla</button>
        <button class="primary" onclick="saveProject()">Crea</button>
    </div>
</div></div>
<div id="toast" class="toast"></div>

<script>
let PROJECTS = <?= json_encode(array_map(function($p){
    return [
        'id'=>(int)$p['id'],'nome'=>$p['nome'],'descrizione'=>$p['descrizione'],
        'stato'=>$p['stato'],'archived'=>(int)$p['archived'],
        'updated_at'=>$p['updated_at'],'scene_count'=>(int)($p['scene_count']??0),
    ];}, $projects), JSON_UNESCAPED_UNICODE) ?>;
const $=s=>document.querySelector(s);
function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';setTimeout(()=>t.style.display='none',2500)}
async function api(url,opt){const r=await fetch(url,opt?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(opt)}:undefined);return r.json()}
function render(){
    const q=($('#search').value||'').toLowerCase();
    const list=PROJECTS.filter(p=>p.nome.toLowerCase().includes(q));
    $('#empty').style.display=list.length?'none':'block';
    $('#grid').innerHTML=list.map(p=>{
        const badges=[];
        if(p.archived)badges.push('<span class="badge">archiviato</span>');
        else badges.push(`<span class="badge">${esc(p.stato)}</span>`);
        badges.push(`<span class="badge">${p.scene_count} scene</span>`);
        return `<div class="card" onclick="if(event.target.tagName!=='SELECT')location.href='/project?id=${p.id}&page=scaletta'">
            <div class="menu"><select onchange="projectAction(${p.id},this.value);this.value=''">
                <option value="">⋯</option><option value="open">Apri</option>
                <option value="rename">Rinomina</option><option value="duplicate">Duplica</option>
                <option value="archive">${p.archived?'Ripristina':'Archivia'}</option>
                <option value="delete">Elimina</option></select></div>
            <h3>${esc(p.nome)}</h3>
            <div class="meta">${esc(p.descrizione||'')}<br>Modificato: ${esc(p.updated_at||'')}</div>
            <div style="margin-top:8px">${badges.join('')}</div></div>`;
    }).join('');
}
function esc(s){return String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function openCreate(){$('#modalTitle').textContent='Nuovo progetto';$('#fNome').value='';$('#fDesc').value='';$('#fScreens').value='Schermo 1';$('#modal').classList.add('open')}
function closeModal(){$('#modal').classList.remove('open')}
async function saveProject(){
    const nome=$('#fNome').value.trim();if(!nome)return toast('Nome obbligatorio');
    const screens=$('#fScreens').value.split('\n').map(s=>s.trim()).filter(Boolean);
    const r=await api('/api/cueflow/projects',{nome,descrizione:$('#fDesc').value,screens});
    if(r.ok){location.href='/project?id='+r.id+'&page=scaletta'}else toast(r.error||'Errore');
}
async function projectAction(id,act){
    const p=PROJECTS.find(x=>x.id===id);if(!p||!act)return;
    if(act==='open')location.href='/project?id='+id+'&page=scaletta';
    else if(act==='rename'){const n=prompt('Nuovo nome',p.nome);if(n){await api('/api/cueflow/project/update',{id,nome:n});p.nome=n;render()}}
    else if(act==='duplicate'){const r=await api('/api/cueflow/project/duplicate',{id});if(r.ok){toast('Progetto duplicato');location.reload()}else toast(r.error||'Errore')}
    else if(act==='archive'){await api('/api/cueflow/project/update',{id,archived:p.archived?0:1});p.archived=p.archived?0:1;render()}
    else if(act==='delete'){if(confirm('Eliminare «'+p.nome+'»? L\'operazione non è reversibile.')){await api('/api/cueflow/project/delete',{id});PROJECTS=PROJECTS.filter(x=>x.id!==id);render()}}
}
function importProject(){toast('Importazione progetti: in arrivo (fase 3)')}
render();
</script>
</body>
</html>
