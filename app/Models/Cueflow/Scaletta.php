<?php

declare(strict_types=1);

namespace App\Models\Cueflow;

use PDO;

/** Scaletta: programmazione generale (scene + elementi autonomi). */
class Scaletta
{
    public const TIPI = ['scene', 'delay', 'manual_pause', 'note', 'screensaver', 'clock', 'gobbo'];
    public const RIPRESE = ['esegui', 'salta', 'chiedi'];

    private PDO $db;

    public function __construct(PDO $db)
    {
        $this->db = $db;
    }

    public function forProject(int $projectId): array
    {
        $stmt = $this->db->prepare(
            'SELECT si.*, s.nome AS scene_nome, s.colore AS scene_colore, s.id AS scene_ref
             FROM scaletta_items si
             LEFT JOIN scenes s ON s.id = si.scene_id
             WHERE si.project_id = ?
             ORDER BY si.inizio_sec, si.ordine, si.id'
        );
        $stmt->execute([$projectId]);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($rows as &$r) {
            $r['config'] = $r['config'] ? json_decode($r['config'], true) : null;
        }
        return $rows;
    }

    public function add(int $projectId, array $data): int
    {
        $tipo = $data['tipo'] ?? '';
        if (!in_array($tipo, self::TIPI, true)) {
            throw new \InvalidArgumentException('Tipo scaletta non valido: ' . $tipo);
        }
        $max = $this->db->prepare('SELECT COALESCE(MAX(ordine),0)+1 FROM scaletta_items WHERE project_id = ?');
        $max->execute([$projectId]);
        $nextOrdine = (int)$max->fetchColumn();

        $stmt = $this->db->prepare(
            'INSERT INTO scaletta_items
             (project_id, tipo, scene_id, inizio_sec, durata_sec, config, priorita, validita_sec, ripresa, ordine)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $projectId,
            $tipo,
            $this->nullInt($data['scene_id'] ?? null),
            (float)($data['inizio_sec'] ?? 0),
            isset($data['durata_sec']) && $data['durata_sec'] !== '' ? (float)$data['durata_sec'] : null,
            isset($data['config']) ? (is_string($data['config']) ? $data['config'] : json_encode($data['config'], JSON_UNESCAPED_UNICODE)) : null,
            in_array($data['priorita'] ?? 'normale', ['normale', 'alta'], true) ? ($data['priorita'] ?? 'normale') : 'normale',
            isset($data['validita_sec']) && $data['validita_sec'] !== '' ? (float)$data['validita_sec'] : null,
            in_array($data['ripresa'] ?? 'esegui', self::RIPRESE, true) ? ($data['ripresa'] ?? 'esegui') : 'esegui',
            (int)($data['ordine'] ?? $nextOrdine),
        ]);
        return (int)$this->db->lastInsertId();
    }

    public function update(int $itemId, array $data): void
    {
        $fields = [];
        $params = [];
        foreach (['inizio_sec', 'durata_sec', 'priorita', 'validita_sec', 'ripresa', 'ordine'] as $col) {
            if (array_key_exists($col, $data)) {
                $fields[] = "$col = ?";
                $params[] = $data[$col];
            }
        }
        if (array_key_exists('scene_id', $data)) {
            $fields[] = 'scene_id = ?';
            $params[] = $this->nullInt($data['scene_id']);
        }
        if (array_key_exists('config', $data)) {
            $fields[] = 'config = ?';
            $params[] = is_string($data['config']) ? $data['config'] : json_encode($data['config'], JSON_UNESCAPED_UNICODE);
        }
        if (!$fields) {
            return;
        }
        $params[] = $itemId;
        $this->db->prepare('UPDATE scaletta_items SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($params);
    }

    public function delete(int $itemId): void
    {
        $this->db->prepare('DELETE FROM scaletta_items WHERE id = ?')->execute([$itemId]);
    }

    public function find(int $itemId): ?array
    {
        $stmt = $this->db->prepare('SELECT * FROM scaletta_items WHERE id = ?');
        $stmt->execute([$itemId]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        if ($row && $row['config']) {
            $row['config'] = json_decode($row['config'], true);
        }
        return $row ?: null;
    }

    /** Durata complessiva prevista della scaletta (max fine degli elementi). */
    public function totalDuration(int $projectId, array $items): ?float
    {
        $max = 0.0;
        $indeterminate = false;
        foreach ($items as $it) {
            $inizio = (float)$it['inizio_sec'];
            if (($it['tipo'] ?? '') === 'delay' && $it['durata_sec'] !== null) {
                // il ritardo sposta l'inizio degli elementi successivi
                continue;
            }
            $dur = $it['durata_sec'] !== null ? (float)$it['durata_sec'] : null;
            if ($it['tipo'] === 'scene' && $dur === null) {
                // durata scena: da scene_items
                $dur = $this->sceneDuration($it['scene_id'] ?? null);
            }
            if ($dur === null && !in_array($it['tipo'] ?? '', ['manual_pause', 'note'], true)) {
                $indeterminate = true;
                continue;
            }
            if ($dur !== null) {
                $max = max($max, $inizio + $dur);
            }
        }
        return $indeterminate ? null : ($max > 0 ? $max : null);
    }

    private function sceneDuration(?int $sceneId): ?float
    {
        if (!$sceneId) {
            return null;
        }
        $items = $this->db->prepare('SELECT * FROM scene_items WHERE scene_id = ?');
        $items->execute([$sceneId]);
        return (new Scene($this->db))->calcDuration($items->fetchAll(PDO::FETCH_ASSOC));
    }

    private function nullInt($v): ?int
    {
        return ($v === null || $v === '') ? null : (int)$v;
    }
}
