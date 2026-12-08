<?php
/*
 * Copyright (c) 2025. Brusegan Samuele
 * Questo file fa parte di StageMaster ed è rilasciato
 * sotto la licenza MIT. Vedere il file LICENSE per i dettagli.
 *
 * Routes are registered with explicit HTTP verbs. Use 'ANY' to keep the old
 * permissive matching for legacy callers.
 */

declare(strict_types=1);

use App\Router;

/** @var Router $router */
global $router;

// ========= Pages =========
$router->add('GET', '/',          'CueflowController', 'home');
$router->add('GET', '/dashboard', 'Controller', 'dashboard');
$router->add('GET', '/projector', 'Controller', 'projector');
$router->add('GET', '/admin',     'Controller', 'admin');
$router->add('GET', '/timeline',  'Controller', 'timeline');
$router->add('GET', '/editor',    'Controller', 'editor');

// ========= Talenti API =========
$router->add('GET',           '/api/talenti',           'TalentoController', 'list');
$router->add('GET',           '/api/talenti/by-folder', 'TalentoController', 'byFolder');
$router->add('GET',           '/api/talento',           'TalentoController', 'show');
$router->add(['POST', 'PUT'], '/api/talento/update',    'TalentoController', 'update');
$router->add('POST',          '/api/talento/reorder',   'TalentoController', 'reorder');
$router->add('POST',          '/api/talento/move',      'TalentoController', 'moveToFolder');
$router->add('POST',          '/api/talenti/aggiungi',  'ApiController',     'addTalento');
$router->add('DELETE',        '/api/talenti/elimina',   'ApiController',     'deleteTalento');
$router->add('POST',          '/api/talenti/riordina',  'ApiController',     'reorderTalento');

// ========= Slot folders API =========
$router->add('GET',    '/api/folders',         'SlotFolderController', 'index');
$router->add('GET',    '/api/folders/tree',    'SlotFolderController', 'tree');
$router->add('GET',    '/api/folders/show',    'SlotFolderController', 'show');
$router->add('POST',   '/api/folders/create',  'SlotFolderController', 'create');
$router->add('POST',   '/api/folders/update',  'SlotFolderController', 'update');
$router->add('POST',   '/api/folders/reorder', 'SlotFolderController', 'reorder');
$router->add('DELETE', '/api/folders/delete',  'SlotFolderController', 'delete');

// ========= Media API =========
$router->add('GET',    '/api/media',                  'MediaController', 'index');
$router->add('POST',   '/api/media',                  'MediaController', 'create');
$router->add('DELETE', '/api/media',                  'MediaController', 'delete');
$router->add('GET',    '/api/media/talento',          'MediaController', 'getByTalento');
$router->add('POST',   '/api/media/timeline/update',  'MediaController', 'updateTimeline');
$router->add('POST',   '/api/media/timeline/reorder', 'MediaController', 'reorderTimeline');
$router->add('POST',   '/api/slot-media/add',         'MediaController', 'addToSlot');

// ========= Player State API =========
$router->add('GET',  '/api/state',        'PlayerStateController', 'index');
$router->add('GET',  '/api/state/show',   'PlayerStateController', 'show');
$router->add('POST', '/api/state/update', 'PlayerStateController', 'update');

// ========= Screens API =========
$router->add('GET',    '/api/screens',         'ScreenController', 'index');
$router->add('GET',    '/api/screens/show',    'ScreenController', 'show');
$router->add('POST',   '/api/screens/create',  'ScreenController', 'create');
$router->add('POST',   '/api/screens/update',  'ScreenController', 'update');
$router->add('DELETE', '/api/screens/delete',  'ScreenController', 'delete');

// ========= Notes API =========
$router->add('GET',    '/api/notes',         'NoteController', 'index');
$router->add('GET',    '/api/notes/show',    'NoteController', 'show');
$router->add('GET',    '/api/notes/grouped', 'NoteController', 'grouped');
$router->add('POST',   '/api/notes/create',  'NoteController', 'create');
$router->add('POST',   '/api/notes/update',  'NoteController', 'update');
$router->add('DELETE', '/api/notes/delete',  'NoteController', 'delete');

// ========= Transitions API =========
$router->add('GET',    '/api/transizioni/show',          'TransizioneController', 'show');
$router->add('POST',   '/api/transizioni/create',        'TransizioneController', 'create');
$router->add('POST',   '/api/transizioni/update',        'TransizioneController', 'update');
$router->add('DELETE', '/api/transizioni/delete',        'TransizioneController', 'delete');
$router->add('GET',    '/api/transizioni/get-or-create', 'TransizioneController', 'getOrCreate');

// ========= CueFlow — pagine =========
$router->add('GET', '/projects', 'CueflowController', 'home');
$router->add('GET', '/project',  'CueflowController', 'project');
$router->add('GET', '/project/output', 'CueflowController', 'output');

// ========= CueFlow — API progetti e configurazione =========
$router->add('GET',  '/api/cueflow/projects',              'CueflowApiController', 'projects');
$router->add('POST', '/api/cueflow/projects',              'CueflowApiController', 'projectCreate');
$router->add('GET',  '/api/cueflow/project',               'CueflowApiController', 'project');
$router->add('POST', '/api/cueflow/project/update',        'CueflowApiController', 'projectUpdate');
$router->add('POST', '/api/cueflow/project/delete',        'CueflowApiController', 'projectDelete');
$router->add('POST', '/api/cueflow/project/duplicate',     'CueflowApiController', 'projectDuplicate');

// ========= CueFlow — schermi =========
$router->add('GET',  '/api/cueflow/screens',        'CueflowApiController', 'screens');
$router->add('POST', '/api/cueflow/screens/save',   'CueflowApiController', 'screenSave');
$router->add('POST', '/api/cueflow/screens/delete', 'CueflowApiController', 'screenDelete');

// ========= CueFlow — scene =========
$router->add('GET',  '/api/cueflow/scenes',             'CueflowApiController', 'scenes');
$router->add('GET',  '/api/cueflow/scene',              'CueflowApiController', 'scene');
$router->add('POST', '/api/cueflow/scenes/save',        'CueflowApiController', 'sceneSave');
$router->add('POST', '/api/cueflow/scenes/delete',      'CueflowApiController', 'sceneDelete');
$router->add('POST', '/api/cueflow/scenes/duplicate',   'CueflowApiController', 'sceneDuplicate');
$router->add('POST', '/api/cueflow/scene-items/save',   'CueflowApiController', 'sceneItemsSave');

// ========= CueFlow — scaletta =========
$router->add('GET',  '/api/cueflow/scaletta',            'CueflowApiController', 'scaletta');
$router->add('POST', '/api/cueflow/scaletta/save',       'CueflowApiController', 'scalettaSave');
$router->add('POST', '/api/cueflow/scaletta/delete',     'CueflowApiController', 'scalettaDelete');
$router->add('POST', '/api/cueflow/scaletta/items-save', 'CueflowApiController', 'scalettaItemsSave');

// ========= CueFlow — gobbo =========
$router->add('GET',  '/api/cueflow/gobbo',        'CueflowApiController', 'gobbo');
$router->add('POST', '/api/cueflow/gobbo/save',   'CueflowApiController', 'gobboSave');
$router->add('POST', '/api/cueflow/gobbo/delete', 'CueflowApiController', 'gobboDelete');

// ========= CueFlow — esecuzione =========
$router->add('GET',  '/api/cueflow/execution/state', 'CueflowApiController', 'executionState');
$router->add('POST', '/api/cueflow/execution',       'CueflowApiController', 'executionCommand');
$router->add('POST', '/api/cueflow/notifications/read', 'CueflowApiController', 'notificationRead');

// ========= CueFlow — libreria, verifica, registro =========
$router->add('GET',  '/api/cueflow/library',          'CueflowApiController', 'library');
$router->add('GET',  '/api/cueflow/media',            'CueflowApiController', 'mediaFile');
$router->add('POST', '/api/cueflow/library/register', 'CueflowApiController', 'libraryRegister');
$router->add('POST', '/api/cueflow/library/delete',   'CueflowApiController', 'libraryDelete');
$router->add('GET',  '/api/cueflow/verify',           'CueflowApiController', 'verify');
$router->add('GET',  '/api/cueflow/log',              'CueflowApiController', 'log');
$router->add('POST', '/api/cueflow/log/error',        'CueflowApiController', 'logError');
$router->add('POST', '/api/cueflow/log/clear',        'CueflowApiController', 'logClear');

// ========= Media Library API =========
$router->add('GET',    '/api/media-library',          'MediaLibraryController', 'index');
$router->add('POST',   '/api/media-library/upload',   'MediaLibraryController', 'upload');
$router->add('DELETE', '/api/media-library/delete',   'MediaLibraryController', 'delete');
$router->add('GET',    '/api/media-library/scan',             'MediaLibraryController', 'scan');
$router->add('POST',   '/api/media-library/register',         'MediaLibraryController', 'register');
$router->add('POST',   '/api/media-library/refresh-duration', 'MediaLibraryController', 'refreshDuration');
