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

    /** Eventi compresi tra l'ultimo avvio della scaletta e il relativo stop. */
    public function forLatestPerformance(int $projectId, int $limit = 100): array
    {
        $stmt = $this->db->prepare("SELECT id FROM event_log WHERE project_id = ? AND tipo = 'comando' AND descrizione = 'Avvio Scaletta' ORDER BY id DESC LIMIT 1");
        $stmt->execute([$projectId]);
        $startId = $stmt->fetchColumn();
        if (!$startId) {
            return [];
        }
        $stmt = $this->db->prepare("SELECT id FROM event_log WHERE project_id = ? AND id > ? AND tipo = 'comando' AND descrizione = 'Stop: progetto riportato allo stato iniziale' ORDER BY id ASC LIMIT 1");
        $stmt->execute([$projectId, $startId]);
        $stopId = $stmt->fetchColumn();
        $sql = 'SELECT * FROM event_log WHERE project_id = ? AND id >= ?';
        $params = [$projectId, $startId];
        if ($stopId !== false) {
            $sql .= ' AND id <= ?';
            $params[] = $stopId;
        }
        $sql .= ' ORDER BY id DESC LIMIT ' . max(1, (int)$limit);
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($rows as &$row) {
            $row['dettagli'] = $row['dettagli'] ? json_decode($row['dettagli'], true) : null;
        }
        return $rows;
    }

    public function clear(int $projectId): void
    {
        $this->db->prepare('DELETE FROM event_log WHERE project_id = ?')->execute([$projectId]);
    }
}
