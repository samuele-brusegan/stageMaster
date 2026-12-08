const fs = require('fs');
const path = require('path');

describe('CueFlow schermi e gobbo', () => {
    test('mostra nella stessa pagina schermi e testi del gobbo e permette di modificarli', async () => {
        document.body.innerHTML = '<main id="page"></main><div id="modalRoot"></div>';
        global.CF = { projectId: 99, page: 'screens', screens: [], scenes: [] };
        global.fetch = jest.fn(async url => ({ json: async () => url.includes('/screens?')
            ? { ok: true, data: [{ id: 8, nome: 'Palco', include_black_screen: 1, output_label: 'HDMI' }] }
            : { ok: true, data: [{ id: 5, nome: 'Copione', testo: 'Buonasera' }] } }));
        const source = fs.readFileSync(path.join(__dirname, '../../public/cueflow/app.js'), 'utf8').replace(/boot\(\);\s*$/, '');
        const app = new Function(source + '\nreturn { initScreens, gobEdit, scrEditById };')();
        await app.initScreens();
        expect(document.querySelector('#scrList').textContent).toContain('Palco');
        expect(document.querySelector('#scrList').textContent).toContain('Gobbo');
        expect(document.querySelector('#gobList').textContent).toContain('Copione');
        app.gobEdit(5);
        expect(document.querySelector('#gTesto').value).toBe('Buonasera');
        app.scrEditById(8);
        expect(document.querySelector('#sNome').value).toBe('Palco');
    });
});
