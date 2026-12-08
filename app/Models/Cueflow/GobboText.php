<?php

declare(strict_types=1);

namespace App\Models\Cueflow;

use PDO;

/** Testi del gobbo elettronico (prompter per attori/presentatori). */
class GobboText
{
    private PDO $db;

    public function __construct(PDO $db)
    {
        $this->db = $db;
    }

    public function forProject(int $projectId): array
    {
        $stmt = $this->db->prepare('SELECT * FROM gobbo_texts WHERE project_id = ? ORDER BY nome');
        $stmt->execute([$projectId]);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($rows as &$r) {
            $r['stile'] = $r['stile'] ? json_decode($r['stile'], true) : null;
        }
        return $rows;
    }

    public function find(int $id): ?array
    {
        $stmt = $this->db->prepare('SELECT * FROM gobbo_texts WHERE id = ?');
        $stmt->execute([$id]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        if ($row && $row['stile']) {
            $row['stile'] = json_decode($row['stile'], true);
        }
        return $row ?: null;
    }

    public function create(int $projectId, string $nome, ?string $descrizione = null, ?string $testo = null, $stile = null): int
    {
        $stmt = $this->db->prepare('INSERT INTO gobbo_texts (project_id, nome, descrizione, testo, stile) VALUES (?, ?, ?, ?, ?)');
        $stmt->execute([
            $projectId, $nome, $descrizione, $testo,
            is_string($stile) || $stile === null ? $stile : json_encode($stile, JSON_UNESCAPED_UNICODE),
        ]);
        return (int)$this->db->lastInsertId();
    }

    public function update(int $id, array $data): void
    {
        $fields = [];
        $params = [];
        foreach (['nome', 'descrizione', 'testo'] as $col) {
            if (array_key_exists($col, $data)) {
                $fields[] = "$col = ?";
                $params[] = $data[$col];
            }
        }
        if (array_key_exists('stile', $data)) {
            $fields[] = 'stile = ?';
            $params[] = is_string($data['stile']) || $data['stile'] === null
                ? $data['stile']
                : json_encode($data['stile'], JSON_UNESCAPED_UNICODE);
        }
        if (!$fields) {
            return;
        }
        $params[] = $id;
        $this->db->prepare('UPDATE gobbo_texts SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($params);
    }

    public function delete(int $id): void
    {
        $this->db->prepare('DELETE FROM gobbo_texts WHERE id = ?')->execute([$id]);
    }
}
