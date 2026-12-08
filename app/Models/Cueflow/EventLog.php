<?php

declare(strict_types=1);

namespace App\Models\Cueflow;

use PDO;

/** Registro eventi: cronologia di prove e spettacoli. */
class EventLog
{
    private PDO $db;

    public function __construct(PDO $db)
    {
        $this->db = $db;
    }

    public function log(int $projectId, string $tipo, string $descrizione, ?string $risorsa = null, ?int $sceneId = null, $dettagli = null): void
    {
        $stmt = $this->db->prepare(
            'INSERT INTO event_log (project_id, tipo, descrizione, risorsa, scene_id, dettagli) VALUES (?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $projectId,
            $tipo,
            $descrizione,
            $risorsa,
            $sceneId,
            is_string($dettagli) || $dettagli === null ? $dettagli : json_encode($dettagli, JSON_UNESCAPED_UNICODE),
        ]);
    }

    public function forProject(int $projectId, ?string $tipo = null, int $limit = 500): array
    {
        $sql = 'SELECT * FROM event_log WHERE project_id = ?';
        $params = [$projectId];
        if ($tipo) {
            $sql .= ' AND tipo = ?';
            $params[] = $tipo;
        }
        $sql .= ' ORDER BY ts DESC, id DESC LIMIT ' . (int)$limit;
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($rows as &$r) {
            $r['dettagli'] = $r['dettagli'] ? json_decode($r['dettagli'], true) : null;
        }
        return $rows;
    }

    public function clear(int $projectId): void
    {
        $this->db->prepare('DELETE FROM event_log WHERE project_id = ?')->execute([$projectId]);
    }
}
