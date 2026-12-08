const fs = require('fs');
const path = require('path');

describe('CueFlow project settings', () => {
    test('a new project saves settings as an object, including audio and execution rules', async () => {
        document.body.innerHTML = '<main id="page"></main><div id="toast"></div>';
        global.CF = { projectId: 99, page: 'settings', screens: [], scenes: [] };
        global.fetch = jest.fn().mockResolvedValue({ json: async () => ({ ok: true, data: { nome: 'Test', impostazioni: [], library: [] } }) });
        const source = fs.readFileSync(path.join(__dirname, '../../public/cueflow/app.js'), 'utf8').replace(/boot\(\);\s*$/, '');
        const run = new Function(source + '\nreturn { initSettings, collectImpostazioni };')();
        await run.initSettings();
        document.querySelector('#setVol').value = '0.6';
        document.querySelector('#setGobSpeed').value = '55';
        document.querySelector('#setValidita').value = '15';
        const saved = JSON.parse(JSON.stringify(run.collectImpostazioni()));
        expect(Array.isArray(saved)).toBe(false);
        expect(saved.audio.volume).toBe(0.6);
        expect(saved.gobbo.speed).toBe(55);
        expect(saved.regole.validita_sec).toBe(15);
    });
});
