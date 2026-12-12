
// ==UserScript==
// @name         SmartOLT - Copiar RX TX
// @namespace    smartolt
// @version      4.0
// @description  Copiar sinal ao lado dos indicadores
// @match        https://talklink.smartolt.com/onu/view/*
// @grant        GM_setClipboard
// @run-at       document-idle
// ==/UserScript==

(function () {
    'use strict';

    function adicionarBotao() {
        const area = document.querySelector('dd#signal_wrapper');

        if (!area) return;

        // Evita duplicar o botão
        if (area.querySelector('#btn-copiar-sinal')) return;

        // Referência para posicionamento
        if (getComputedStyle(area).position === 'static') {
            area.style.position = 'relative';
        }

        const botao = document.createElement('button');

        botao.id = 'btn-copiar-sinal';
        botao.type = 'button';
        botao.textContent = 'COPIAR';

        Object.assign(botao.style, {
            position: 'absolute',
            left: 'calc(100% + 8px)',
            top: '50%',
            transform: 'translateY(-50%)',
            padding: '7px 10px',
            background: '#1685e5',
            color: '#fff',
            border: 'none',
            borderRadius: '4px',
            fontSize: '11px',
            fontWeight: 'bold',
            cursor: 'pointer',
            zIndex: '99999',
            whiteSpace: 'nowrap'
        });

        botao.addEventListener('click', function (e) {
            e.preventDefault();
            e.stopPropagation();

            const texto = area.innerText.replace(/\s+/g, ' ');

            const rx = texto.match(
                /ONU\s*Rx\s*1490nm\s*(-?\d+(?:\.\d+)?)/i
            );

            const tx = texto.match(
                /OLT\s*Rx\s*1310nm\s*(-?\d+(?:\.\d+)?)/i
            );

            if (!rx || !tx) {
                alert('Não foi possível localizar RX e TX.');
                return;
            }

            GM_setClipboard(`RX ${rx[1]} / TX ${tx[1]}`);

            botao.textContent = 'COPIADO!';
            botao.style.background = '#16a34a';

            setTimeout(() => {
                botao.textContent = 'COPIAR';
                botao.style.background = '#1685e5';
            }, 1500);
        });

        area.appendChild(botao);
    }

    adicionarBotao();

    new MutationObserver(adicionarBotao).observe(
        document.body,
        { childList: true, subtree: true }
    );

})();
