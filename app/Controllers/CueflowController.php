<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Models\Cueflow\Project;

/**
 * Pagine CueFlow: homepage progetti e shell delle pagine di progetto.
 * La pagina effettiva è scelta con ?page= (scaletta|scene|library|screens|gobbo|regia|verify|log|settings).
 */
class CueflowController extends Controller
{
    public function home(): void
    {
        $this->render('cueflow/home', [
            'projects' => (new Project())->all(true),
        ]);
    }

    public function project(): void
    {
        $id = (int)($_GET['id'] ?? 0);
        $page = preg_replace('/[^a-z]/', '', (string)($_GET['page'] ?? 'scaletta'));
        $allowed = ['scaletta', 'scene', 'library', 'screens', 'gobbo', 'regia', 'verify', 'log', 'settings'];
        if (!in_array($page, $allowed, true)) {
            $page = 'scaletta';
        }
        $project = (new Project())->full($id);
        if (!$project) {
            header('Location: /projects');
            exit;
        }
        $this->render('cueflow/project', [
            'project' => $project,
            'page' => $page,
            'sceneId' => (int)($_GET['scene'] ?? 0),
        ]);
    }

    /** Uscita schermo a tutto schermo (proiezione reale, par. 13.4). */
    public function output(): void
    {
        $id = (int)($_GET['project_id'] ?? $_GET['id'] ?? 0);
        $screenId = (int)($_GET['screen_id'] ?? $_GET['screen'] ?? 0);
        $project = (new Project())->find($id);
        if (!$project) {
            http_response_code(404);
            echo 'Progetto non trovato';
            return;
        }
        $this->render('cueflow/output', [
            'project' => $project,
            'screenId' => $screenId,
        ]);
    }
}
