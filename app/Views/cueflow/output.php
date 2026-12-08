<?php
/** CueFlow — uscita schermo a tutto schermo (proiezione). */
$project = $project ?? null;
$screenId = $screenId ?? 0;
if (!$project) { return; }
?>
<!DOCTYPE html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= htmlspecialchars($project['nome']) ?> — Uscita</title>
<style>
*{box-sizing:border-box;margin:0}
html,body{height:100%;background:#000;overflow:hidden;font-family:system-ui,sans-serif}
#stage{position:fixed;inset:0;display:flex;align-items:center;justify-content:center}
#stage > *{max-width:100%;max-height:100%}
video,img{width:100%;height:100%;object-fit:contain}
#neutral{color:#333;font-size:2vw;letter-spacing:.2em;text-transform:uppercase}
#msg{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:5vw;font-weight:700;white-space:pre-wrap}
#msg.info{background:#0d1b2e;color:#fff}
#msg.warning{background:#3a2c00;color:#ffd75e}
#msg.error{background:#2a0d0d;color:#ff8a8a}
#black{position:absolute;inset:0;background:#000}
#badge{position:absolute;top:10px;left:12px;font-size:12px;color:#666;z-index:5}
#simBanner{position:absolute;top:0;left:0;right:0;background:#c9a227;color:#000;text-align:center;font-weight:700;font-size:14px;padding:4px;z-index:6;display:none}
#gobbo{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:4}
#gobbo .gtext{position:absolute;left:0;right:0;top:0;text-align:center;font-weight:700;line-height:1.25;padding:0 4vw;white-space:pre-wrap;will-change:transform}
#clock{position:absolute;display:flex;align-items:center;justify-content:center;font-weight:200;font-variant-numeric:tabular-nums;color:#fff;text-shadow:0 0 8px rgba(0,0,0,.6)}
#status{position:absolute;bottom:8px;right:12px;font-size:11px;color:#444;z-index:5}
</style>
</head>
<body>
<div id="simBanner"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg> SIMULAZIONE — nessun segnale reale in uscita</div>
<div id="stage"><div id="neutral">Nessun contenuto</div></div>
<div id="gobbo"></div>
<div id="badge"></div>
<div id="status"></div>
<script>
window.CFOUT = {
    projectId: <?= (int)$project['id'] ?>,
    screenId: <?= (int)$screenId ?>,
};
</script>
<script src="/cueflow/output.js?v=<?= (int)filemtime(__DIR__ . '/../../../public/cueflow/output.js') ?>"></script>
</body>
</html>
