// ==UserScript==
// @name         TRADUTOR ASCII ↔ HEX + OLT SmartOLT
// @namespace    https://talklink.smartolt.com
// @version      3.0
// @description  Traduz a SN para hexadecimal e adiciona botão para copiar SN ou OLT+SN.
// @author       Jonatas 
// @match        https://talklink.smartolt.com/onu/unconfigured*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // Mapeamento das OLTs
    const mapaOLT = {
        1: "olt04",
        2: "olt05",
        3: "olt06",
        4: "ajp",
        5: "anl",
        6: "crbt",
        7: "olt02",
        8: "olt180",
        9: "olt182",
        11: "onl01"
    };

    function getSERIAL(sn) {
        return (
            sn.substring(0, 4)
                .split("")
                .map(c => c.charCodeAt(0).toString(16))
                .join("")
                .toUpperCase()
        ) + sn.substring(4);
    }

    function copiarTexto(texto, botao) {
        navigator.clipboard.writeText(texto).then(() => {

            const antigo = botao.textContent;

            botao.textContent = "✅";

            setTimeout(() => {
                botao.textContent = antigo;
            }, 1000);

        });
    }

    function traduzir() {

        document.querySelectorAll("tr.valign-center").forEach(linha => {

            if (linha.dataset.snConvertido) return;

            const colunas = linha.querySelectorAll("td");

            if (colunas.length < 5) return;

            const tdSN = colunas[4];

            const snOriginal = tdSN.textContent.trim();

            if (!snOriginal || snOriginal.includes("(")) return;

            const serialHEX = getSERIAL(snOriginal);

            // Descobre a OLT automaticamente
            const card = linha.closest("div[id^='gpon-epon-unconfigured-']");

            let codigoOLT = "";

            if (card) {
                const id = card.id.replace("gpon-epon-unconfigured-", "");
                codigoOLT = mapaOLT[id] || "";
            }

            const spanSN = document.createElement("span");
            spanSN.textContent = `${serialHEX} (${snOriginal})`;

            const divCopiarOLT = document.createElement("div");
            divCopiarOLT.style.marginTop = "4px";
            divCopiarOLT.style.fontSize = "12px";

            const textoCopiar = document.createElement("span");
            textoCopiar.textContent = "Copiar OLT+SN: ";

            divCopiarOLT.appendChild(textoCopiar);

            tdSN.replaceChildren(spanSN, divCopiarOLT);

            const btnHEX = document.createElement("button");

            btnHEX.textContent = "📋";
            btnHEX.title = "Copiar SN Hexadecimal";

            Object.assign(btnHEX.style, {
                marginLeft: "8px",
                cursor: "pointer",
                border: "none",
                background: "transparent",
                fontSize: "15px"
            });

            btnHEX.onclick = (e) => {
                e.stopPropagation();
                copiarTexto(serialHEX, btnHEX);
            };

            tdSN.insertBefore(btnHEX, divCopiarOLT);

            const btnOLT = document.createElement("button");

            btnOLT.textContent = "📋";
            btnOLT.title = "Copiar OLT + SN";

            Object.assign(btnOLT.style, {
                marginLeft: "4px",
                cursor: "pointer",
                border: "none",
                background: "transparent",
                fontSize: "15px"
            });

            btnOLT.onclick = (e) => {

                e.stopPropagation();

                const texto = `${codigoOLT}-${serialHEX}`;

                copiarTexto(texto, btnOLT);

            };

            divCopiarOLT.appendChild(btnOLT);

            linha.dataset.snConvertido = "1";

        });

    }

    traduzir();

    const observer = new MutationObserver(() => {
        traduzir();
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

})();