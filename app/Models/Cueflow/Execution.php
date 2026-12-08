<?php

declare(strict_types=1);

namespace App\Models\Cueflow;

use PDO;

/** Stato di esecuzione persistito per progetto (una riga per progetto). */
class Execution
{
    private PDO $db;

    public function __construct(PDO $db)
    {
        $this->db = $db;
    }

    public function ensureState(int $projectId): void
    {
        $this->db->prepare(
            'INSERT IGNORE INTO execution_state (project_id) VALUES (?)'
        )->execute([$projectId]);
    }

    public function state(int $projectId): ?array
    {
        $this->ensureState($projectId);
        $stmt = $this->db->prepare('SELECT * FROM execution_state WHERE project_id = ?');
        $stmt->execute([$projectId]);
        $row = $stmt->fetch(PDO::FETCH_ASSOC);
        if (!$row) {
            return null;
        }
        $row['stato'] = $row['stato'] ? json_decode($row['stato'], true) : [];
        return $row;
    }

    /** Stato "caldo" usato dal motore (include timestamp dell'ultimo tick). */
    public function runtime(int $projectId): array
    {
        $row = $this->state($projectId);
        $rt = $row['stato'] ?? [];
        $rt['_row'] = $row;
        // le colonne sono la sorgente di verità: le riporto nel runtime
        // perché save() le ri-estragga senza azzerarle
        $rt['scaletta_stato'] = $row['scaletta_stato'] ?? 'ferma';
        $rt['posizione_sec'] = (float)($row['posizione_sec'] ?? 0);
        $rt['black_screen'] = (bool)($row['black_screen'] ?? false);
        return $rt;
    }

    public function save(int $projectId, array $runtime): void
    {
        $this->ensureState($projectId);
        $scalettaStato = $runtime['scaletta_stato'] ?? 'ferma';
        $posizione = (float)($runtime['posizione_sec'] ?? 0);
        $black = !empty($runtime['black_screen']) ? 1 : 0;
        unset($runtime['scaletta_stato'], $runtime['posizione_sec'], $runtime['black_screen'], $runtime['_row']);
        $this->db->prepare(
            'UPDATE execution_state SET scaletta_stato = ?, posizione_sec = ?, black_screen = ?, stato = ? WHERE project_id = ?'
        )->execute([
            $scalettaStato,
            $posizione,
            $black,
            json_encode($runtime, JSON_UNESCAPED_UNICODE),
            $projectId,
        ]);
    }

    /** Azzera tutto: stato iniziale (par. 9.5). */
    public function reset(int $projectId): void
    {
        $this->db->prepare(
            "UPDATE execution_state SET scaletta_stato='ferma', posizione_sec=0, black_screen=0, stato=NULL WHERE project_id = ?"
        )->execute([$projectId]);
    }
}
