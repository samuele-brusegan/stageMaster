-- =====================================================================
-- CueFlow v1.1 — schema dei progetti (affianca le tabelle legacy StageMaster)
-- Eseguire dopo schema.sql / schema_migration.sql
-- =====================================================================

-- Progetti: contenitori autonomi di scene, schermi, scaletta, libreria.
CREATE TABLE IF NOT EXISTS projects (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(120) NOT NULL,
    descrizione TEXT NULL,
    immagine VARCHAR(255) NULL,
    stato VARCHAR(30) NOT NULL DEFAULT 'preparazione',
    impostazioni JSON NULL,
    archived TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Schermi di un progetto (destinazioni video indipendenti).
CREATE TABLE IF NOT EXISTS project_screens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    nome VARCHAR(120) NOT NULL,
    ordine INT NOT NULL DEFAULT 0,
    include_black_screen TINYINT(1) NOT NULL DEFAULT 1,
    output_label VARCHAR(120) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    INDEX idx_pcreens_project (project_id, ordine)
);

-- Scene: insiemi autonomi di contenuti con timeline interna.
CREATE TABLE IF NOT EXISTS scenes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    nome VARCHAR(120) NOT NULL,
    descrizione TEXT NULL,
    colore VARCHAR(20) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    INDEX idx_scenes_project (project_id)
);

-- Elementi della timeline di scena.
-- tipo: video|image|audio|delay|note|screensaver|clock|gobbo
-- screen_id: NULL per corsia audio o elementi multi-schermo (config.screen_ids)
-- delay_scope: 'global' | 'lane' (solo per tipo=delay)
CREATE TABLE IF NOT EXISTS scene_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    scene_id INT NOT NULL,
    tipo VARCHAR(20) NOT NULL,
    screen_id INT NULL,
    media_id INT NULL,
    file_path VARCHAR(500) NULL,
    inizio_sec DECIMAL(10,2) NOT NULL DEFAULT 0,
    durata_sec DECIMAL(10,2) NULL,
    config JSON NULL,
    priorita ENUM('normale','alta') NOT NULL DEFAULT 'normale',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (scene_id) REFERENCES scenes(id) ON DELETE CASCADE,
    FOREIGN KEY (screen_id) REFERENCES project_screens(id) ON DELETE SET NULL,
    INDEX idx_scene_items_scene (scene_id, inizio_sec)
);

-- Scaletta: programmazione generale del progetto.
-- tipo: scene|delay|manual_pause|note|screensaver|clock|gobbo
CREATE TABLE IF NOT EXISTS scaletta_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    tipo VARCHAR(20) NOT NULL,
    scene_id INT NULL,
    inizio_sec DECIMAL(10,2) NOT NULL DEFAULT 0,
    durata_sec DECIMAL(10,2) NULL,
    config JSON NULL,
    priorita ENUM('normale','alta') NOT NULL DEFAULT 'normale',
    validita_sec DECIMAL(10,2) NULL,
    ripresa ENUM('esegui','salta','chiedi') NOT NULL DEFAULT 'esegui',
    ordine INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (scene_id) REFERENCES scenes(id) ON DELETE SET NULL,
    INDEX idx_scaletta_project (project_id, inizio_sec)
);

-- Testi del gobbo elettronico.
CREATE TABLE IF NOT EXISTS gobbo_texts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    nome VARCHAR(120) NOT NULL,
    descrizione TEXT NULL,
    testo LONGTEXT NULL,
    stile JSON NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    INDEX idx_gobbo_project (project_id)
);

-- Stato di esecuzione del progetto (una riga per progetto).
CREATE TABLE IF NOT EXISTS execution_state (
    project_id INT PRIMARY KEY,
    scaletta_stato ENUM('ferma','esecuzione','pausa') NOT NULL DEFAULT 'ferma',
    posizione_sec DECIMAL(10,2) NOT NULL DEFAULT 0,
    black_screen TINYINT(1) NOT NULL DEFAULT 0,
    stato JSON NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- Registro eventi (cronologia prove e spettacoli).
CREATE TABLE IF NOT EXISTS event_log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_id INT NOT NULL,
    ts TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    tipo VARCHAR(30) NOT NULL,
    descrizione VARCHAR(500) NOT NULL,
    risorsa VARCHAR(120) NULL,
    scene_id INT NULL,
    dettagli JSON NULL,
    INDEX idx_event_log_project (project_id, ts)
);

-- La libreria multimediale è per progetto: la colonna distingue i file
-- importati dall'utente (project_id valorizzato) dalla libreria globale legacy.
ALTER TABLE media ADD COLUMN project_id INT NULL AFTER id;
ALTER TABLE media ADD INDEX idx_media_project (project_id);
