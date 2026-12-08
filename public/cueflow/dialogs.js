/* Dialoghi applicativi, indipendenti dai modali già aperti. */
window.cueDialog = function ({ title, message = '', value, type = 'text', confirmLabel = 'Conferma', danger = false, choices }) {
    return new Promise(resolve => {
        const previous = document.activeElement;
        const layer = document.createElement('div');
        layer.className = 'cue-dialog-layer';
        layer.innerHTML = `<form class="cue-dialog" role="dialog" aria-modal="true"><h2></h2><p></p><div class="cue-dialog-input"></div><div class="cue-dialog-actions"><button type="button" class="cue-dialog-cancel">Annulla</button><button type="submit" class="${danger ? 'danger' : 'primary'}"></button></div></form>`;
        layer.querySelector('h2').textContent = title;
        layer.querySelector('p').textContent = message;
        layer.querySelector('[type=submit]').textContent = confirmLabel;
        let input;
        if (value !== undefined || choices) {
            input = document.createElement(choices ? 'select' : 'input');
            if (choices) choices.forEach(([v, label]) => { const o = document.createElement('option'); o.value = v; o.textContent = label; input.append(o); });
            else { input.type = type; input.value = String(value); if (type === 'number') { input.min = '0'; input.step = '0.5'; } }
            input.setAttribute('aria-label', title); layer.querySelector('.cue-dialog-input').append(input);
        }
        function done(result) { layer.remove(); if (previous?.isConnected) previous.focus(); resolve(result); }
        layer.querySelector('form').addEventListener('submit', e => { e.preventDefault(); done(input ? input.value : true); });
        layer.querySelector('.cue-dialog-cancel').addEventListener('click', () => done(input ? null : false));
        layer.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); done(input ? null : false); } });
        layer.addEventListener('mousedown', e => { if (e.target === layer) done(input ? null : false); });
        document.body.append(layer); (input || layer.querySelector('.cue-dialog-cancel')).focus();
    });
};
