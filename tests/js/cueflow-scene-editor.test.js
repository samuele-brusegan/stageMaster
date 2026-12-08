const fs = require('fs');
const path = require('path');

describe('Editor delle scene CueFlow', () => {
    test('apre il menu, aggiunge contenuti e salva nome e proprietà modificate', async () => {
        document.body.innerHTML = '<main id="page"></main><div id="modalRoot"></div><div id="toast"></div>';
        global.CF = { projectId: 99, page: 'scene', sceneId: 7, screens: [{ id: 2, nome: 'Palco' }], scenes: [], gobboTexts: [] };
        const scene = { id: 7, nome: 'Originale', descrizione: '', colore: '#ff9e2c', durata: null, items: [{ tipo: 'video', file_path: '/tmp/test.mp4', file_exists: false, inizio_sec: 0, durata_sec: 10, config: {}, priorita: 'normale', screen_id: 2 }] };
        let payload;
        global.fetch = jest.fn(async (url, opts) => ({ ok: true, json: async () => {
            if (url.includes('/scene-items/save')) { payload = JSON.parse(opts.body); return { ok: true }; }
            if (url.includes('/library/register')) return { ok: true, id: 50 };
            if (url.includes('/library?')) return { ok: true, data: [] };
            return { ok: true, data: JSON.parse(JSON.stringify(scene)) };
        } }));
        const source = fs.readFileSync(path.join(__dirname, '../../public/cueflow/app.js'), 'utf8').replace(/boot\(\);\s*$/, '');
        const app = new Function(source + '\nglobalThis.edAddMenu = edAddMenu; globalThis.edAddElement = edAddElement; return { initSceneEditor, edSave };')();
        await app.initSceneEditor(7);
        expect(document.querySelector('.ed-item .file-missing')).not.toBeNull();
        document.querySelector('#edAddButton').click();
        expect(document.querySelector('#edAddMenu').classList.contains('hidden')).toBe(false);
        document.querySelector("[onclick=\"edAddElement('note')\"]").click();
        expect(document.querySelectorAll('.ed-item')).toHaveLength(2);
        document.querySelector('#edSceneName').value = 'Modificata';
        document.querySelector('#pNoteText').value = 'Nota di prova';
        document.querySelector('.ed-item[data-idx="0"]').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
        document.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, button: 0 }));
        expect(document.querySelector('#pFile').value).toBe('/tmp/test.mp4');
        await app.edSave();
        expect(payload.scene.nome).toBe('Modificata');
        expect(payload.items).toHaveLength(2);
        expect(payload.items[1].config.text).toBe('Nota di prova');
        expect(payload.items[0].file_path).toBe('/tmp/test.mp4');
    });
});

describe('Colori automatici e spostamento tra schermi', () => {
    test('i colori restano accesi e stabili anche se cambiano ordine o colore memorizzato', () => {
        const source = fs.readFileSync(path.join(__dirname, '../../public/cueflow/app.js'), 'utf8').replace(/boot\(\);\s*$/, '');
        const { sceneColor } = new Function(source + '\nreturn { sceneColor };')();
        const a = { id: 1, nome: 'A', colore: '#111111' }, b = { id: 2, nome: 'B', colore: '#111111' };
        expect(sceneColor(a, [a, b])).toBe('#ff9e2c');
        expect(sceneColor(b, [a, b])).toBe('#43d33c');
        expect(sceneColor(a, [b, a])).toBe(sceneColor(a, [a, b]));
        expect(sceneColor({ ...a, colore: '#000000' }, [a, b])).toBe(sceneColor(a, [a, b]));
    });

    test('trascina una risorsa sulla corsia di un altro schermo e salva la destinazione', async () => {
        document.body.innerHTML = '<main id="page"></main><div id="modalRoot"></div><div id="toast"></div>';
        global.CF = { projectId: 99, page: 'scene', sceneId: 7, screens: [{ id: 2, nome: 'Uno' }, { id: 3, nome: 'Due' }], scenes: [], gobboTexts: [] };
        const scene = { id: 7, nome: 'Prova', durata: 10, items: [{ tipo: 'image', file_path: '/tmp/test.png', media_id: 9, file_exists: false, inizio_sec: 0, durata_sec: 10, config: {}, priorita: 'normale', screen_id: 2 }] };
        let saved;
        global.fetch = jest.fn(async (url, opts) => ({ ok: true, json: async () => {
            if (url.includes('/scene-items/save')) { saved = JSON.parse(opts.body); return { ok: true }; }
            if (url.includes('/library?')) return { ok: true, data: [] };
            return { ok: true, data: JSON.parse(JSON.stringify(scene)) };
        } }));
        const source = fs.readFileSync(path.join(__dirname, '../../public/cueflow/app.js'), 'utf8').replace(/boot\(\);\s*$/, '');
        const app = new Function(source + '\nreturn { initSceneEditor, edSave, edMoveScreen };')();
        await app.initSceneEditor(7);
        document.querySelector('#edTimeline').getBoundingClientRect = () => ({ top: 0, left: 0, right: 1000 });
        document.querySelector('.ed-item').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0, clientX: 120, clientY: 40 }));
        document.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, clientX: 120, clientY: 84 }));
        document.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, clientX: 120, clientY: 84 }));
        expect(document.querySelector('#pScreen').value).toBe('3');
        await app.edSave();
        expect(saved.items[0].screen_id).toBe(3);
        expect(saved.scene).not.toHaveProperty('colore');
        const clock = { tipo: 'clock', screen_id: 2, config: { screen_ids: [2, 4] } };
        app.edMoveScreen(clock, 3);
        expect(clock.config.screen_ids).toEqual([3, 4]);
    });
});
