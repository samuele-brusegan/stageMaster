<?php

declare(strict_types=1);

namespace App\Models\Cueflow;

use PDO;

/** Schermi (destinazioni video) di un progetto. */
class ProjectScreen
{
    private PDO $db;

    public const TIPI = ['video', 'image', 'audio', 'delay', 'note', 'screensaver', 'clock', 'gobbo'];

    public function __construct(PDO $db)
    {
        $this->db = $db;
    }

    public function forProject(int $projectId): array
    {
        $stmt = $this->db->prepare('SELECT * FROM project_screens WHERE project_id = ? ORDER BY ordine, id');
        $stmt->execute([$projectId]);
        return $stmt->fetchAll(PDO::FETCH_ASSOC);
    }

    public function find(int $id): ?array
    {
        $stmt = $this->db->prepare('SELECT * FROM project_screens WHERE id = ?');
        $stmt->execute([$id]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        return $row ?: null;
    }

    public function create(int $projectId, string $nome, array $opts = []): int
    {
        $max = $this->db->prepare('SELECT COALESCE(MAX(ordine),0)+1 FROM project_screens WHERE project_id = ?');
        $max->execute([$projectId]);
        $stmt = $this->db->prepare(
            'INSERT INTO project_screens (project_id, nome, ordine, include_black_screen, output_label)
             VALUES (?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $projectId,
            $nome,
            $opts['ordine'] ?? (int)$max->fetchColumn(),
            isset($opts['include_black_screen']) ? (int)(bool)$opts['include_black_screen'] : 1,
            $opts['output_label'] ?? null,
        ]);
        return (int)$this->db->lastInsertId();
    }

    public function update(int $id, array $data): void
    {
        $fields = [];
        $params = [];
        foreach (['nome', 'output_label'] as $col) {
            if (array_key_exists($col, $data)) {
                $fields[] = "$col = ?";
                $params[] = $data[$col];
            }
        }
        if (array_key_exists('include_black_screen', $data)) {
            $fields[] = 'include_black_screen = ?';
            $params[] = (int)(bool)$data['include_black_screen'];
        }
        if (array_key_exists('ordine', $data)) {
            $fields[] = 'ordine = ?';
            $params[] = (int)$data['ordine'];
        }
        if (!$fields) {
            return;
        }
        $params[] = $id;
        $this->db->prepare('UPDATE project_screens SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($params);
    }

    /** Uso di uno schermo: scene items, scaletta elements e config JSON. */
    public function usage(int $screenId, int $projectId): array
    {
        $stmt = $this->db->prepare(
            'SELECT s.nome AS scene, si.tipo, si.inizio_sec
             FROM scene_items si JOIN scenes s ON s.id = si.scene_id
             WHERE si.screen_id = ? AND s.project_id = ?'
        );
        $stmt->execute([$screenId, $projectId]);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

        // Riferimenti dentro config JSON delle scaletta_items (es. screen_ids)
        $stmt2 = $this->db->prepare(
            "SELECT tipo, inizio_sec FROM scaletta_items
             WHERE project_id = ? AND config LIKE ?"
        );
        $stmt2->execute([$projectId, '%"screen_ids%"%']);
        foreach ($stmt2->fetchAll(PDO::FETCH_ASSOC) as $r) {
            $rows[] = ['scene' => '(scaletta)', 'tipo' => $r['tipo'], 'inizio_sec' => $r['inizio_sec']];
        }
        return $rows;
    }

    public function delete(int $id): array
    {
        $s = $this->find($id);
        if (!$s) {
            return ['ok' => false, 'error' => 'Schermo non trovato'];
        }
        $usage = $this->usage($id, (int)$s['project_id']);
        if ($usage) {
            return ['ok' => false, 'error' => 'Schermo in uso', 'usage' => $usage];
        }
        $this->db->prepare('DELETE FROM project_screens WHERE id = ?')->execute([$id]);
        return ['ok' => true];
    }
}
