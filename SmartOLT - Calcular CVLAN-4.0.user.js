// ==UserScript==
// @name         SmartOLT - Calcular CVLAN
// @namespace    https://talklink.smartolt.com
// @version      4.0
// @author       Jonatas + IA
// @description  CVLAN = 256 * Port + 1 + ONU_id
// @match        https://talklink.smartolt.com/onu/view/*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    // Acha o elemento cujo texto é exatamente o label informado
    function findLabelElement(labelText) {
        const xpath = `//*[normalize-space(text())='${labelText}']`;
        const result = document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
        return result.singleNodeValue;
    }

    // Pega o próximo elemento (texto) que aparece depois do label, em ordem de documento
    function findValueAfterLabel(labelEl) {
        if (!labelEl) return null;
        const xpath = "following::*[normalize-space(text())][1]";
        const result = document.evaluate(xpath, labelEl, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
        return result.singleNodeValue;
    }

    function getPort() {
        // Campo "Port" -> texto tipo "13 (FO 68 JD OLINDA)"
        const label = findLabelElement('Port');
        const valueEl = findValueAfterLabel(label);
        if (!valueEl) return null;
        const text = valueEl.textContent.trim();
        const match = text.match(/^(\d+)/);
        return match ? parseInt(match[1]) : null;
    }

    function getOnuId() {
        // Campo "ONU" -> texto tipo "gpon_onu_0/1/13:7"
        const label = findLabelElement('ONU');
        const valueEl = findValueAfterLabel(label);
        if (!valueEl) return null;
        const text = valueEl.textContent.trim();
        const match = text.match(/:(\d+)\s*$/);
        return match ? parseInt(match[1]) : null;
    }

    function getCVLAN() {
        const port = getPort();
        const onuId = getOnuId();
        if (port === null || onuId === null) return null;
        return 256 * port + 1 + onuId;
    }

    function createPanel() {
        const panel = document.createElement("div");
        panel.style.cssText = `
            position: fixed;
            top: 120px;
            right: 20px;
            width: 220px;
            background: #111;
            color: #fff;
            padding: 12px;
            border-radius: 8px;
            z-index: 2147483647;
            font-size: 15px;
            font-family: Arial;
            border: 1px solid #333;
        `;

        panel.innerHTML = `
            <div style="font-weight:bold;margin-bottom:10px;">CVLAN: </div>
            <div style="display:flex;align-items:center;gap:8px;margin-top:8px;">
                <span id="cvlanview" style="font-size:22px;font-weight:bold;">-</span>
                <button id="copyCvlan" title="Copiar CVLAN"
                    style="padding:4px 6px;background:#222;color:#fff;border:1px solid #444;border-radius:4px;cursor:pointer;font-size:12px;">
                    📋
                </button>
            </div>
            <div style="font-size:14px;color:#aaa;margin-top:8px;">
                PON: <span id="portview">-</span><br>
                ONU ID: <span id="onuidview">-</span><br>
            </div>
        `;

        document.body.appendChild(panel);

        const portview = panel.querySelector("#portview");
        const onuidview = panel.querySelector("#onuidview");
        const cvlanview = panel.querySelector("#cvlanview");
        const copyBtn = panel.querySelector("#copyCvlan");

        copyBtn.addEventListener("click", () => {
            const value = cvlanview.textContent.trim();
            if (!value || value === "-" || value === "erro no cálculo") return;

            navigator.clipboard.writeText(value).then(() => {
                const original = copyBtn.textContent;
                copyBtn.textContent = "✅";
                setTimeout(() => { copyBtn.textContent = original; }, 1200);
            });
        });

        function update() {
            const port = getPort();
            const onuId = getOnuId();
            const cvlan = getCVLAN();

            portview.textContent = port === null ? "não detectado" : port;
            onuidview.textContent = onuId === null ? "não detectado" : onuId;

            if (cvlan !== null) {
                cvlanview.textContent = cvlan;
                cvlanview.style.color = "#0a84ff";
            } else {
                cvlanview.textContent = "erro no cálculo";
                cvlanview.style.color = "#ff5c5c";
            }
        }

        update();
        setInterval(update, 1500);
    }

    setTimeout(createPanel, 1000);

})();