<?php
/** CueFlow — shell di progetto: barra superiore, barra laterale, area di lavoro. */
$project = $project ?? null;
$page = $page ?? 'scaletta';
$sceneId = $sceneId ?? 0;
if (!$project) { return; }
$PAGES = [
    'scaletta' => 'Scaletta', 'scene' => 'Scene', 'library' => 'Libreria',
    'screens' => 'Schermi', 'gobbo' => 'Gobbo', 'regia' => 'Regia',
    'verify' => 'Verifica e prova', 'log' => 'Registro eventi', 'settings' => 'Impostazioni',
];
?>
<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= htmlspecialchars($project['nome']) ?> — CueFlow</title>
<style>
:root{--bg:#14161a;--panel:#1d2026;--panel2:#23272f;--border:#2e333c;--text:#e8eaed;--muted:#9aa0aa;--accent:#3d8bfd;--green:#5f9e6e;--red:#bf4646;--yellow:#c9a227}
*{box-sizing:border-box;margin:0}
body{background:var(--bg);color:var(--text);font:14px/1.5 system-ui,sans-serif;height:100vh;display:flex;flex-direction:column;overflow:hidden}
header{display:flex;align-items:center;gap:14px;padding:10px 18px;background:var(--panel);border-bottom:1px solid var(--border);flex:none}
header .brand{font-weight:800;color:var(--accent);letter-spacing:.5px}
header h1{font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#execBadge{padding:3px 10px;border-radius:10px;font-size:11px;background:var(--panel2);border:1px solid var(--border)}
#execBadge.on{color:var(--green);border-color:var(--green)}
#execBadge.pause{color:var(--yellow);border-color:var(--yellow)}
#saveState{color:var(--muted);font-size:12px}
.spacer{flex:1}
a{color:var(--accent);text-decoration:none}
button{background:var(--panel2);border:1px solid var(--border);color:var(--text);border-radius:6px;padding:7px 12px;font:inherit;cursor:pointer;font-size:13px}
button:hover{border-color:var(--accent)}
button.primary{background:var(--accent);border-color:var(--accent);color:#fff}
button.danger{background:var(--red);border-color:var(--red);color:#fff}
button.small{padding:3px 8px;font-size:12px}
button:disabled{opacity:.45;cursor:not-allowed}
input,select,textarea{background:var(--panel2);border:1px solid var(--border);color:var(--text);border-radius:6px;padding:7px 9px;font:inherit;font-size:13px}
.layout{flex:1;display:flex;min-height:0}
aside{width:190px;background:var(--panel);border-right:1px solid var(--border);padding:12px 8px;flex:none;overflow:auto}
aside a{display:block;padding:8px 12px;border-radius:6px;color:var(--muted);margin-bottom:2px;font-size:14px}
aside a:hover{background:var(--panel2);color:var(--text)}
aside a.active{background:var(--accent);color:#fff}
main{flex:1;overflow:auto;padding:18px;min-width:0}
.statusbar{flex:none;display:flex;gap:18px;padding:6px 18px;background:var(--panel);border-top:1px solid var(--border);font-size:12px;color:var(--muted)}
.card{background:var(--panel);border:1px solid var(--border);border-radius:8px;padding:14px}
.grid{display:grid;gap:14px}
.toast{position:fixed;bottom:56px;right:20px;background:var(--panel2);border:1px solid var(--border);border-radius:8px;padding:10px 16px;display:none;z-index:70;max-width:420px}
.toast.err{border-color:var(--red)}
table{border-collapse:collapse;width:100%}
th,td{text-align:left;padding:8px 10px;border-bottom:1px solid var(--border);font-size:13px}
th{color:var(--muted);font-weight:600;font-size:12px}
.badge{display:inline-block;padding:1px 8px;border-radius:10px;font-size:11px;background:var(--panel2);border:1px solid var(--border)}
.badge.ok{color:var(--green);border-color:var(--green)}
.badge.warn{color:var(--yellow);border-color:var(--yellow)}
.badge.err{color:var(--red);border-color:var(--red)}
.badge.info{color:var(--accent);border-color:var(--accent)}
.modal-bg{position:fixed;inset:0;background:rgba(0,0,0,.6);display:none;align-items:center;justify-content:center;z-index:80}
.modal-bg.open{display:flex}
.modal{background:var(--panel);border:1px solid var(--border);border-radius:12px;padding:22px;width:480px;max-width:94vw;max-height:88vh;overflow:auto}
.modal h2{margin-bottom:14px;font-size:16px}
.modal label{display:block;margin:10px 0 3px;color:var(--muted);font-size:12px}
.modal .row{display:flex;gap:8px;margin-top:18px;justify-content:flex-end}
.hidden{display:none!important}
</style>
</head>
<body>
<header>
    <a class="brand" href="/projects" title="Tutti i progetti">CF</a>
    <h1><?= htmlspecialchars($project['nome']) ?></h1>
    <span id="execBadge">…</span>
    <span id="saveState"></span>
    <div class="spacer"></div>
    <span id="hdrStatus"></span>
</header>
<div class="layout">
    <aside>
        <?php foreach ($PAGES as $k => $label): ?>
        <a href="/project?id=<?= (int)$project['id'] ?>&page=<?= $k ?>" class="<?= $k === $page ? 'active' : '' ?>"><?= $label ?></a>
        <?php endforeach; ?>
    </aside>
    <main id="page" data-page="<?= htmlspecialchars($page) ?>" data-project="<?= (int)$project['id'] ?>" data-scene="<?= (int)$sceneId ?>"></main>
</div>
<div class="statusbar" id="statusbar"></div>
<div id="toast" class="toast"></div>
<div id="modalRoot"></div>
<script>
window.CF = {
    projectId: <?= (int)$project['id'] ?>,
    projectName: <?= json_encode($project['nome'], JSON_UNESCAPED_UNICODE) ?>,
    page: <?= json_encode($page) ?>,
    sceneId: <?= (int)$sceneId ?>,
    screens: <?= json_encode(array_map(fn($s)=>['id'=>(int)$s['id'],'nome'=>$s['nome'],'include_black_screen'=>(int)$s['include_black_screen']], $project['screens'] ?? []), JSON_UNESCAPED_UNICODE) ?>,
    scenes: <?= json_encode(array_map(fn($s)=>['id'=>(int)$s['id'],'nome'=>$s['nome'],'colore'=>$s['colore'] ?? null,'durata'=>$s['durata'] ?? null,'items'=>array_map(fn($i)=>['tipo'=>$i['tipo'],'screen_id'=>$i['screen_id']? (int)$i['screen_id']:null,'config'=>$i['config'] ?? []], $s['items'] ?? [])], $project['scenes'] ?? []), JSON_UNESCAPED_UNICODE) ?>,
    gobboTexts: <?= json_encode(array_map(fn($g)=>['id'=>(int)$g['id'],'nome'=>$g['nome']], $project['gobbo_texts'] ?? []), JSON_UNESCAPED_UNICODE) ?>,
};
</script>
<script src="/cueflow/app.js"></script>
</body>
</html>
