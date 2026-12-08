<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Database\Connection;
use App\Models\Cueflow\EventLog;
use App\Models\Cueflow\GobboText;
use App\Models\Cueflow\Project;
use App\Models\Cueflow\ProjectScreen;
use App\Models\Cueflow\Scaletta;
use App\Models\Cueflow\Scene;
use App\Services\ExecutionEngine;
use PDO;

/**
 * API REST del dominio CueFlow (progetti, scene, scaletta, gobbo,
 * esecuzione, libreria, verifica, registro).
 */
class CueflowApiController extends ApiController
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Connection::getInstance();
    }

    // ================= progetti =================

    public function projects(): void
    {
        $this->json(['ok' => true, 'data' => (new Project($this->db))->all()]);
    }

    public function project(): void
    {
        $id = (int)($_GET['id'] ?? 0);
        $p = (new Project($this->db))->full($id);
        if (!$p) {
            $this->error('Progetto non trovato', 404);
        }
        $this->json(['ok' => true, 'data' => $p]);
    }

    public function projectCreate(): void
    {
        $d = $this->getJsonInput();
        $nome = trim((string)($d['nome'] ?? ''));
        if ($nome === '') {
            $this->error('Nome progetto obbligatorio');
        }
        $screens = $d['screens'] ?? [];
        if (!is_array($screens)) {
            $screens = [];
        }
        $id = (new Project($this->db))->create(
            $nome,
            $d['descrizione'] ?? null,
            $screens,
            $d['impostazioni'] ?? null
        );
        $this->json(['ok' => true, 'id' => $id], 201);
    }

    public function projectUpdate(): void
    {
        $d = $this->getJsonInput();
        $id = (int)($d['id'] ?? 0);
        if (!(new Project($this->db))->find($id)) {
            $this->error('Progetto non trovato', 404);
        }
        (new Project($this->db))->update($id, $d);
        $this->json(['ok' => true]);
    }

    public function projectDelete(): void
    {
        $d = $this->getJsonInput();
        $id = (int)($d['id'] ?? 0);
        (new Project($this->db))->delete($id);
        $this->json(['ok' => true]);
    }

    public function projectDuplicate(): void
    {
        $d = $this->getJsonInput();
        $id = (int)($d['id'] ?? 0);
        $newId = (new Project($this->db))->duplicate($id);
        if (!$newId) {
            $this->error('Progetto non trovato', 404);
        }
        $this->json(['ok' => true, 'id' => $newId], 201);
    }

    // ================= schermi =================

    public function screens(): void
    {
        $pid = (int)($_GET['project_id'] ?? 0);
        $this->json(['ok' => true, 'data' => (new ProjectScreen($this->db))->forProject($pid)]);
    }

    public function screenSave(): void
    {
        $d = $this->getJsonInput();
        $m = new ProjectScreen($this->db);
        try {
            if (!empty($d['id'])) {
                $m->update((int)$d['id'], $d);
                $this->json(['ok' => true]);
            } else {
                $pid = (int)($d['project_id'] ?? 0);
                $nome = trim((string)($d['nome'] ?? ''));
                if ($nome === '') {
                    $this->error('Nome schermo obbligatorio');
                }
                $id = $m->create($pid, $nome, $d);
                $this->json(['ok' => true, 'id' => $id], 201);
            }
        } catch (\Throwable $e) {
            $this->error($e->getMessage());
        }
    }

    public function screenDelete(): void
    {
        $d = $this->getJsonInput();
        $r = (new ProjectScreen($this->db))->delete((int)($d['id'] ?? 0));
        if (empty($r['ok'])) {
            $this->json(['ok' => false, 'error' => $r['error'] ?? 'errore', 'usage' => $r['usage'] ?? []], 409);
        }
        $this->json(['ok' => true]);
    }

    // ================= scene =================

    public function scenes(): void
    {
        $pid = (int)($_GET['project_id'] ?? 0);
        $this->json(['ok' => true, 'data' => (new Scene($this->db))->forProject($pid)]);
    }

    public function scene(): void
    {
        $id = (int)($_GET['id'] ?? 0);
        $s = (new Scene($this->db))->find($id);
        if (!$s) {
            $this->error('Scena non trovata', 404);
        }
        $this->json(['ok' => true, 'data' => $s]);
    }

    public function sceneSave(): void
    {
        $d = $this->getJsonInput();
        $m = new Scene($this->db);
        try {
            if (!empty($d['id'])) {
                $m->update((int)$d['id'], $d);
                $this->json(['ok' => true]);
            } else {
                $nome = trim((string)($d['nome'] ?? ''));
                if ($nome === '') {
                    $this->error('Nome scena obbligatorio');
                }
                $id = $m->create((int)$d['project_id'], $nome, $d['descrizione'] ?? null, $d['colore'] ?? null);
                $this->json(['ok' => true, 'id' => $id], 201);
            }
        } catch (\Throwable $e) {
            $this->error($e->getMessage());
        }
    }

    public function sceneDelete(): void
    {
        $d = $this->getJsonInput();
        (new Scene($this->db))->delete((int)($d['id'] ?? 0));
        $this->json(['ok' => true]);
    }

    public function sceneDuplicate(): void
    {
        $d = $this->getJsonInput();
        $id = (new Scene($this->db))->duplicate((int)($d['id'] ?? 0));
        if (!$id) {
            $this->error('Scena non trovata', 404);
        }
        $this->json(['ok' => true, 'id' => $id], 201);
    }

    /** Salvataggio bulk degli item di una scena (editor). */
    public function sceneItemsSave(): void
    {
        $d = $this->getJsonInput();
        $sceneId = (int)($d['scene_id'] ?? 0);
        $scene = (new Scene($this->db))->find($sceneId);
        if (!$scene) {
            $this->error('Scena non trovata', 404);
        }
        // blocca la modifica se la scaletta è in esecuzione o in pausa (par. 17.3)
        $exec = (new \App\Models\Cueflow\Execution($this->db))->state((int)$scene['project_id']);
        if (in_array($exec['scaletta_stato'] ?? 'ferma', ['esecuzione', 'pausa'], true)) {
            $this->error('Impossibile modificare una scena mentre la Scaletta è in esecuzione o in pausa', 409);
        }
        $metadata = $d['scene'] ?? null;
        if ($metadata !== null && (!is_array($metadata) || trim((string)($metadata['nome'] ?? '')) === '')) {
            $this->error('Nome scena obbligatorio');
        }
        $m = new Scene($this->db);
        $this->db->beginTransaction();
        try {
            if ($metadata !== null) {
                $m->update($sceneId, ['nome' => trim((string)$metadata['nome']), 'descrizione' => $metadata['descrizione'] ?? '']);
            }
            $this->db->prepare('DELETE FROM scene_items WHERE scene_id = ?')->execute([$sceneId]);
            foreach (($d['items'] ?? []) as $it) {
                unset($it['id'], $it['created_at'], $it['updated_at'], $it['_state'], $it['_eff_inizio']);
                $it['scene_id'] = $sceneId;
                $m->addItem($sceneId, $it);
            }
            $this->db->commit();
            $this->json(['ok' => true]);
        } catch (\Throwable $e) {
            $this->db->rollBack();
            $this->error($e->getMessage());
        }
    }

    // ================= scaletta =================

    public function scaletta(): void
    {
        $pid = (int)($_GET['project_id'] ?? 0);
        $items = (new Scaletta($this->db))->forProject($pid);
        $dur = (new Scaletta($this->db))->totalDuration($pid, $items);
        $this->json(['ok' => true, 'data' => $items, 'durata_totale' => $dur]);
    }

    public function scalettaSave(): void
    {
        $d = $this->getJsonInput();
        $m = new Scaletta($this->db);
        try {
            if (!empty($d['id'])) {
                $m->update((int)$d['id'], $d);
                $this->json(['ok' => true]);
            } else {
                $id = $m->add((int)$d['project_id'], $d);
                $this->json(['ok' => true, 'id' => $id], 201);
            }
        } catch (\Throwable $e) {
            $this->error($e->getMessage());
        }
    }

    public function scalettaDelete(): void
    {
        $d = $this->getJsonInput();
        (new Scaletta($this->db))->delete((int)($d['id'] ?? 0));
        $this->json(['ok' => true]);
    }

    /** Salvataggio bulk della scaletta (editor drag & drop). */
    public function scalettaItemsSave(): void
    {
        $d = $this->getJsonInput();
        $pid = (int)($d['project_id'] ?? 0);
        if (!(new Project($this->db))->find($pid)) {
            $this->error('Progetto non trovato', 404);
        }
        $exec = (new \App\Models\Cueflow\Execution($this->db))->state($pid);
        if (in_array($exec['scaletta_stato'] ?? 'ferma', ['esecuzione', 'pausa'], true)) {
            $this->error('Impossibile modificare la Scaletta durante l\'esecuzione', 409);
        }
        $m = new Scaletta($this->db);
        $this->db->beginTransaction();
        try {
            $this->db->prepare('DELETE FROM scaletta_items WHERE project_id = ?')->execute([$pid]);
            foreach (($d['items'] ?? []) as $it) {
                unset($it['id'], $it['created_at'], $it['updated_at'], $it['scene_nome'], $it['scene_colore'], $it['scene_ref']);
                $it['project_id'] = $pid;
                $m->add($pid, $it);
            }
            $this->db->commit();
            $this->json(['ok' => true]);
        } catch (\Throwable $e) {
            $this->db->rollBack();
            $this->error($e->getMessage());
        }
    }

    // ================= gobbo =================

    public function gobbo(): void
    {
        $pid = (int)($_GET['project_id'] ?? 0);
        $this->json(['ok' => true, 'data' => (new GobboText($this->db))->forProject($pid)]);
    }

    public function gobboSave(): void
    {
        $d = $this->getJsonInput();
        $m = new GobboText($this->db);
        try {
            if (!empty($d['id'])) {
                $m->update((int)$d['id'], $d);
                $this->json(['ok' => true]);
            } else {
                $nome = trim((string)($d['nome'] ?? ''));
                if ($nome === '') {
                    $this->error('Nome testo obbligatorio');
                }
                $id = $m->create((int)$d['project_id'], $nome, $d['descrizione'] ?? null, $d['testo'] ?? null, $d['stile'] ?? null);
                $this->json(['ok' => true, 'id' => $id], 201);
            }
        } catch (\Throwable $e) {
            $this->error($e->getMessage());
        }
    }

    public function gobboDelete(): void
    {
        $d = $this->getJsonInput();
        (new GobboText($this->db))->delete((int)($d['id'] ?? 0));
        $this->json(['ok' => true]);
    }

    // ================= esecuzione =================

    private function engine(): ExecutionEngine
    {
        return new ExecutionEngine($this->db);
    }

    private function pid(): int
    {
        return (int)($this->getJsonInput()['project_id'] ?? $_GET['project_id'] ?? 0);
    }

    /** Stato corrente + tick del motore (polling di Regia e Proiettore). */
    public function executionState(): void
    {
        $pid = $this->pid();
        $this->json($this->engine()->tick($pid));
    }

    public function executionCommand(): void
    {
        $d = $this->getJsonInput();
        $pid = (int)($d['project_id'] ?? 0);
        $cmd = (string)($d['command'] ?? '');
        $engine = $this->engine();
        $result = match ($cmd) {
            'start' => $engine->start($pid),
            'simulation_start' => $engine->start($pid, true),
            'pause' => $engine->pause($pid),
            'resume' => $engine->resume($pid),
            'prosegui' => $engine->prosegui($pid),
            'stop' => $engine->stop($pid),
            'black_screen' => $engine->blackScreen($pid, (bool)($d['on'] ?? true)),
            'scene_start' => $engine->startScene($pid, (int)($d['scene_id'] ?? 0), (float)($d['delay'] ?? 0)),
            'scene_stop' => $engine->stopScene($pid, (int)($d['scene_id'] ?? 0)),
            'message' => $engine->showMessage($pid, (int)($d['screen_id'] ?? 0), (string)($d['text'] ?? ''), (string)($d['stile'] ?? 'info')),
            'message_hide' => $engine->hideMessage($pid, (int)($d['screen_id'] ?? 0)),
            'screen_blackout' => $engine->toggleScreenBlackout($pid, (int)($d['screen_id'] ?? 0), (bool)($d['on'] ?? true)),
            'content_pause' => $engine->pauseContent($pid, (string)($d['run'] ?? ''), $d['item'] ?? null),
            'content_resume' => $engine->resumeContent($pid, (string)($d['run'] ?? ''), $d['item'] ?? null),
            'audio_stop' => $engine->stopAudio($pid),
            'audio_set' => $engine->audioSet(
                $pid,
                isset($d['volume']) ? (float)$d['volume'] : null,
                isset($d['muted']) ? (bool)$d['muted'] : null
            ),
            'gobbo' => $engine->gobboCommand($pid, (string)($d['action'] ?? ''), $d['value'] ?? null),
            default => ['ok' => false, 'error' => 'Comando sconosciuto: ' . $cmd],
        };
        $this->json($result, !empty($result['ok']) ? 200 : 400);
    }

    // ================= libreria =================

    public function library(): void
    {
        $pid = (int)($_GET['project_id'] ?? 0);
        $this->json(['ok' => true, 'data' => (new Project($this->db))->library($pid)]);
    }

    /** Registra un file esistente nel percorso come elemento della libreria. */
    public function libraryRegister(): void
    {
        $d = $this->getJsonInput();
        $pid = (int)($d['project_id'] ?? 0);
        $path = trim((string)($d['file_path'] ?? ''));
        if ($path === '') {
            $this->error('Percorso file obbligatorio');
        }
        // se esiste già nel DB con stesso path, riusa
        $stmt = $this->db->prepare('SELECT * FROM media WHERE file_path = ?');
        $stmt->execute([$path]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        if ($row) {
            if (empty($row['project_id'])) {
                $this->db->prepare('UPDATE media SET project_id = ? WHERE id = ?')->execute([$pid, $row['id']]);
            }
            $this->json(['ok' => true, 'id' => (int)$row['id']]);
            return;
        }
        $real = realpath($path);
        $size = $real && is_file($real) ? filesize($real) : null;
        $tipo = $this->guessMediaType($path);
        $stmt = $this->db->prepare(
            'INSERT INTO media (project_id, file_name, file_path, file_type, file_size) VALUES (?, ?, ?, ?, ?)'
        );
        $stmt->execute([$pid, basename($path), $path, $tipo, $size]);
        $this->json(['ok' => true, 'id' => (int)$this->db->lastInsertId()], 201);
    }

    public function libraryDelete(): void
    {
        $d = $this->getJsonInput();
        $id = (int)($d['id'] ?? 0);
        $this->db->prepare('DELETE FROM media WHERE id = ?')->execute([$id]);
        $this->json(['ok' => true]);
    }

    private function guessMediaType(string $path): string
    {
        $ext = strtolower(pathinfo($path, PATHINFO_EXTENSION));
        return match ($ext) {
            'mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac' => 'AUDIO',
            'jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg' => 'FOTO',
            default => 'VIDEO',
        };
    }

    /** Streaming di un file registrato in libreria (anteprime Regia). */
    public function mediaFile(): void
    {
        $path = (string)($_GET['path'] ?? '');
        $stmt = $this->db->prepare('SELECT file_path FROM media WHERE file_path = ? LIMIT 1');
        $stmt->execute([$path]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        $real = $row ? realpath((string)$row['file_path']) : false;
        if (!$real || !is_file($real)) {
            http_response_code(404);
            return;
        }
        $size = filesize($real);
        $mime = mime_content_type($real) ?: 'application/octet-stream';
        header('Content-Type: ' . $mime);
        header('Accept-Ranges: bytes');
        header('Cache-Control: private, max-age=3600');
        $start = 0;
        $end = $size - 1;
        if (preg_match('/bytes=(\d*)-(\d*)/', (string)($_SERVER['HTTP_RANGE'] ?? ''), $m)) {
            if ($m[1] !== '') {
                $start = (int)$m[1];
            }
            if ($m[2] !== '') {
                $end = min((int)$m[2], $size - 1);
            } elseif ($m[1] !== '') {
                $end = $size - 1;
            }
            if ($start > $end || $start >= $size) {
                http_response_code(416);
                header('Content-Range: bytes */' . $size);
                return;
            }
            http_response_code(206);
            header('Content-Range: bytes ' . $start . '-' . $end . '/' . $size);
        }
        header('Content-Length: ' . ($end - $start + 1));
        $fp = fopen($real, 'rb');
        fseek($fp, $start);
        $remaining = $end - $start + 1;
        while ($remaining > 0 && !feof($fp)) {
            $chunk = fread($fp, min(1048576, $remaining));
            if ($chunk === false) {
                break;
            }
            echo $chunk;
            $remaining -= strlen($chunk);
            flush();
        }
        fclose($fp);
    }

    // ================= verifica e registro =================

    public function verify(): void
    {
        $pid = (int)($_GET['project_id'] ?? 0);
        $report = $this->runVerification($pid);
        $this->json(['ok' => true, 'data' => $report]);
    }

    /** Verifica preventiva (par. 12.1): file, schermi, gobbo, conflitti. */
    private function runVerification(int $pid): array
    {
        $report = ['info' => [], 'avvisi' => [], 'errori' => [], 'critici' => []];
        $project = (new Project($this->db))->full($pid);
        if (!$project) {
            $report['critici'][] = 'Progetto non trovato';
            return $report;
        }

        // file mancanti
        $missing = [];
        foreach ($project['scenes'] as $s) {
            foreach ($s['items'] ?? [] as $it) {
                $path = $it['file_path'] ?? null;
                if ($path && !is_file($path)) {
                    $missing[] = ['scene' => $s['nome'], 'item' => $it['tipo'], 'file' => $path];
                }
            }
        }
        if ($missing) {
            $report['errori'][] = ['tipo' => 'file_mancanti', 'elementi' => $missing];
        }

        // schermi senza nome
        foreach ($project['screens'] as $s) {
            if (trim((string)$s['nome']) === '') {
                $report['avvisi'][] = 'Schermo senza nome (id ' . $s['id'] . ')';
            }
        }

        // scene a durata non determinata
        foreach ($project['scenes'] as $s) {
            if (($s['durata'] ?? null) === null && !empty($s['items'])) {
                $report['avvisi'][] = "Scena «{$s['nome']}» ha durata non determinata";
            }
        }

        // gobbo senza testo o senza schermo
        foreach ($project['scaletta'] as $it) {
            if ($it['tipo'] === 'gobbo') {
                $cfg = $it['config'] ?? [];
                if (empty($cfg['text_id']) && empty($cfg['testo'])) {
                    $report['avvisi'][] = 'Elemento gobbo in Scaletta senza testo';
                }
            }
        }

        // scene senza contenuti
        foreach ($project['scenes'] as $s) {
            if (empty($s['items'])) {
                $report['info'][] = "Scena «{$s['nome']}» è vuota";
            }
        }

        // scaletta: scene non più esistenti
        $sceneIds = array_column($project['scenes'], 'id');
        foreach ($project['scaletta'] as $it) {
            if ($it['tipo'] === 'scene' && $it['scene_id'] && !in_array((int)$it['scene_id'], array_map('intval', $sceneIds), true)) {
                $report['errori'][] = 'Scaletta: riferimento a scena eliminata (item ' . $it['id'] . ')';
            }
        }

        $report['info'][] = 'Verifica completata';
        return $report;
    }

    public function log(): void
    {
        $pid = (int)($_GET['project_id'] ?? 0);
        $tipo = $_GET['tipo'] ?? null;
        $log = new EventLog($this->db);
        $data = !empty($_GET['performance']) ? $log->forLatestPerformance($pid) : $log->forProject($pid, $tipo ?: null);
        $this->json(['ok' => true, 'data' => $data]);
    }

    public function logError(): void
    {
        $d = $this->getJsonInput();
        $projectId = (int)($d['project_id'] ?? 0);
        $message = trim((string)($d['message'] ?? ''));
        if (!$message || !(new Project($this->db))->find($projectId)) {
            $this->error('Evento non valido', 400);
        }
        (new EventLog($this->db))->log($projectId, 'errore', mb_substr($message, 0, 500));
        $this->json(['ok' => true]);
    }

    public function logClear(): void
    {
        $d = $this->getJsonInput();
        (new EventLog($this->db))->clear((int)($d['project_id'] ?? 0));
        $this->json(['ok' => true]);
    }

    /** Marca una notifica come letta. */
    public function notificationRead(): void
    {
        $d = $this->getJsonInput();
        $pid = (int)($d['project_id'] ?? 0);
        $nid = (string)($d['id'] ?? '');
        $rt = (new \App\Models\Cueflow\Execution($this->db))->runtime($pid);
        foreach ($rt['notifications'] ?? [] as $i => $n) {
            if (($n['id'] ?? '') === $nid) {
                $rt['notifications'][$i]['read'] = true;
                break;
            }
        }
        (new \App\Models\Cueflow\Execution($this->db))->save($pid, $rt);
        $this->json(['ok' => true]);
    }
}
