# WORK_LOG - Backend Agent

## Gestione Sicurezza e Validazione

### 1. Sicurezza delle chiamate API
- **Session Check**: Ogni richiesta che passa per `index.php` invoca `checkSessionExpiration()`. Sebbene non ci sia ancora un sistema di login complesso, la struttura è pronta per integrare middleware di autenticazione.
- **SQL Injection**: Tutte le interazioni con il database nei Modelli utilizzano **Prepared Statements** con PDO, prevenendo attacchi di SQL Injection tramite escaping automatico dei parametri.
- **Transactions**: Il riordinamento della scaletta (`Talento::reorder`) viene eseguito all'interno di una transazione database. In caso di errore durante l'aggiornamento di uno degli ID, viene effettuato un rollback completo per evitare stati inconsistenti della scaletta.

### 2. Validazione dei dati
- **Metodo `validate()` in `ApiController`**: È stato implementato un sistema di validazione base che controlla la presenza di campi obbligatori.
- **Sanitizzazione Input**: Il metodo `getJsonInput()` decodifica il payload JSON. I controller verificano che i tipi di dati siano corretti (es. `is_array` per `ordered_ids`).
- **Error Handling**: Se la validazione fallisce, l'API risponde istantaneamente con un `400 Bad Request` e un messaggio descrittivo in formato JSON, interrompendo l'esecuzione.

### 3. Sincronizzazione Player State
- Il sistema utilizza il pattern **Polling/Update** tramite la tabella `player_state`. 
- Il Proiettore e il Gobbo inviano aggiornamenti sul loro stato (playing/paused/stopped) e sul media corrente.
- La Dashboard interroga periodicamente queste API per mostrare lo stato live all'operatore.

## CueFlow — riscrittura dominio (2026-05)

- Nuovo dominio `App\Models\Cueflow` (Project, Scene, SceneItem, Scaletta, Execution, EventLog, GobboText, ProjectScreen) con tabelle dedicate in `schema_cueflow.sql` (gia' applicato a `olmos_talent`).
- `App\Services\ExecutionEngine`: motore tick-based con 3 livelli di precedenza, priorita' normale/alta, sospensione/ripresa, code per risorsa (screen:N, audio, gobbo), finestre di validita', ripresa esegui/salta/chiedi, comandi globali (pausa, black screen, stop) e di scena (avvio manuale con ritardo, stop singolo, messaggi, blackout schermo, pausa/contenuto audio).
- `CueflowController` (pagine `/projects`, `/project?page=`) + `CueflowApiController` (tutte le API `/api/cueflow/*`, inclusa `media` con streaming HTTP Range per le anteprime).
- View `cueflow/home.php` + `cueflow/project.php` (shell con sidebar) e `public/cueflow/app.js` (tutte le pagine: Scaletta, Scene+editor timeline, Libreria, Schermi, Gobbo, Regia con polling 800ms, Verifica, Registro, Impostazioni).
- Bug corretti durante il test: `foreach ($rt['x'] ?? [] as &$v)` iterava una copia (stato mai aggiornato); `Execution::runtime()` ora riporta le colonne `scaletta_stato`/`posizione_sec`/`black_screen` nel runtime per non azzerarle ai comandi.
- `Scene::calcDuration()` reso statico e corretto: nota/ritardo non rendono la scena a durata non determinata.
- Test: `tests/Unit/Models/Cueflow/SceneDurationTest.php` (5 test). Suite completa: 140+5 test verdi.

## CueFlow — Fase 2 (funzioni operative complementari)

- Pagina uscita schermo `/project/output?project_id=&screen_id=` (`cueflow/output.php` + `output.js`): rendering fullscreen di video/immagini (con sincronia posizione e transizioni dissolvenza configurabili), messaggi, gobbo overlay/fullscreen con scorrimento, salvaschermo e orologio (formato/data/posizione/dimensione da impostazioni), black screen e blackout per schermo (il gobbo non viene oscurato salvo regola), banner SIMULAZIONE, comandi gobbo da tastiera (frecce, spazio, +/-).
- Motore: modalita' simulazione (`simulation_start`, flag `simulazione` nello snapshot), stato di scorrimento gobbo (scroll_pos/speed/paused/hidden) avanzato nel tick, regola «nascondi» in sospensione, comandi `gobbo` (up/down/speed/pause/reset), `audio_set` (volume/muto), scadenza notifiche (`durata_vis`/`ttl` → `expires_at_pos`).
- Regia: banner simulazione, controlli contestuali gobbo (avanti/indietro, velocita', pausa, reset), slider volume + muto audio, link «aprire uscita» per schermo, schede scena con contenuti/schermi/audio/durata.
- Impostazioni progetto: sezioni Audio, Orologio, Gobbo, Salvaschermo (file predefinito), Regole di esecuzione — salvate in `projects.impostazioni` (JSON).
- Editor scena/Scaletta: campi transizione in/out, velocita' e regola di sospensione gobbo, durata visibilita' note.
- Verifica: 145 test verdi; flusso simulazione + comandi gobbo/audio verificato via API.
