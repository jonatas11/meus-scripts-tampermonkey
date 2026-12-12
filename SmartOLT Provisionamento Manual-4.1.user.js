// ==UserScript==
// @name         SmartOLT Provisionamento Manual
// @namespace    https://talklink.smartolt.com
// @version      4.1
// @author       Jonatas + IA
// @description  Suporte para provisionamentos manuais.
// @match        https://talklink.smartolt.com/onu_authorization/authorize*
// @grant        none
// ==/UserScript==

(function () {
    'use strict';

    const STORAGE_KEY = "smartolt_panel_v3_2";

    let data = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");

    function save() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }

    function getSN() {
        const el = document.querySelector("input[name='sn'], #sn, input[id*='sn']");
        return el ? el.value.trim() : "";
    }

    function getOLT() {
        const text = document.body.innerText || "";

        const match = text.match(/OLT\s*[-:]?\s*(\d+)/i);
        const oltNumber = match ? parseInt(match[1]) : null;

        const OLT_MAP = {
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

        return OLT_MAP[oltNumber] || "olt_unknown";
    }

    // ✅ NOVO: pega o número da OLT (cru, sem mapear nome) e o Board
    function getOltNumber() {
        const text = document.body.innerText || "";
        const match = text.match(/OLT\s*[-:]?\s*(\d+)/i);
        return match ? parseInt(match[1]) : null;
    }

    function getBoard() {
        // Acha o elemento cujo texto é exatamente "Board" (label)
        const labelXpath = "//*[normalize-space(text())='Board']";
        const labelResult = document.evaluate(labelXpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null);
        const labelEl = labelResult.singleNodeValue;
        if (!labelEl) return null;

        // Pega o PRÓXIMO input/select que aparece depois do label, na ordem do documento
        const inputXpath = "following::input[1] | following::select[1]";
        const inputResult = document.evaluate(inputXpath, labelEl, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);

        // a união de XPath já retorna em ordem de documento, então o primeiro item é o mais próximo
        const input = inputResult.snapshotLength > 0 ? inputResult.snapshotItem(0) : null;

        if (!input) return null;

        const raw = (input.value || input.textContent || "").trim();
        const match = raw.match(/(\d+)/);
        return match ? parseInt(match[1]) : null;
    }

    // =========================================================
    // ✅ TABELA DE SVLAN — estrutura: olts[OLT][BOARD] = SVLAN
    // =========================================================
    const olts = {
      1: { // SEDE
        1: 2500, 2: 2501, 3: 2502, 4: 2503, 5: 2504, 6: 2505, 7: 2506, 8: 2507,
        9: 2508, 10: 2509, 11: 2510, 12: 2511, 13: 2512, 14: 2513, 15: 2514,
        16: 2515, 17: 2508, 18: 2517, 19: 2518, 20: 2519, 21: 2520, 22: 2521,
        23: 2522, 24: 2523, 25: 2524
      },
      2: { // VH
        1: 2516, 2: 2517, 3: 2518, 4: 2519, 5: 2520, 6: 2521, 7: 2522, 8: 2523,
        9: 2524, 10: 2525, 11: 2526, 12: 2527, 13: 2528, 14: 2529, 15: 2530,
        16: 2531, 17: 2532, 18: 2533, 19: 2534, 20: 2535
      },
      3: { // IPN
        1: 2650, 2: 2651, 3: 2652, 4: 2653, 5: 2654, 6: 2655, 7: 2656, 8: 2657,
        9: 2658, 10: 2659, 11: 2660, 12: 2661, 13: 2662, 14: 2663, 15: 2664,
        16: 2665, 17: 2666, 18: 2667, 19: 2668, 20: 2669, 21: 2670, 22: 2671,
        23: 2672, 24: 2673, 25: 2674
      },
      4: { // AJP
        1: 2615, 2: 2616, 3: 2617, 4: 2618, 5: 2619, 6: 2620, 7: 2621, 8: 2622,
        9: 2623, 10: 2624, 11: 2625, 12: 2626, 13: 2627, 14: 2628, 15: 2629,
        16: 2630, 17: 2631, 18: 2632, 19: 2633, 20: 2634, 21: 2635, 22: 2636,
        23: 2637, 24: 2638, 25: 2639
      },
      5: { // ANL
        1: 2685, 2: 2686, 3: 2687, 4: 2688, 5: 2689, 6: 2690, 7: 2691
      },
      6: { // CRBT
        1: 2601, 2: 2602, 3: 2603, 4: 2604, 5: 2605, 6: 2606, 7: 2607, 8: 2608,
        9: 2609, 10: 2610, 11: 2611, 12: 2612, 13: 2613, 14: 2614, 15: 2615,
        16: 2617, 17: 2618, 18: 2619, 19: 2620, 20: 2621, 21: 2622, 22: 2623,
        23: 2624, 24: 2625, 25: 2626
      },
      7: { // VA
        1: 2631, 2: 2632, 3: 2633, 4: 2634, 5: 2635, 6: 2636, 7: 2637, 8: 2638,
        9: 2639, 10: 2640, 11: 2641, 12: 2642, 13: 2643, 14: 2644, 15: 2645,
        16: 2646, 17: 2647, 18: 2648, 19: 2649, 20: 2650, 21: 2651, 22: 2652,
        23: 2653, 24: 2654, 25: 2655
      },
      8: { // COR
        1: 2666, 2: 2667, 3: 2668, 4: 2669, 5: 2670, 6: 2671, 7: 2672
      },
      9: { // 182
        1: 2621, 2: 2622, 3: 2623, 4: 2624, 5: 2625, 6: 2626, 7: 2627
      },
      11: { // ITP
        1: 2301, 2: 2302, 3: 2303, 4: 2304, 5: 2305, 6: 2306, 7: 2307, 8: 2308,
        9: 2309, 10: 2310, 11: 2311, 12: 2312, 13: 2313, 14: 2314, 15: 2315,
        16: 2316, 17: 2317, 18: 2318, 19: 2319, 20: 2320, 21: 2321, 22: 2322,
        23: 2323, 24: 2324, 25: 2325
      },
    };

    function getSVLAN() {
        const oltNum = getOltNumber();
        const board = getBoard();
        if (oltNum === null || board === null) return null;
        const oltData = olts[oltNum];
        if (!oltData) return null;
        return oltData[board] ?? null;
    }

    function getSERIAL(sn) {
        if (!sn || sn.length < 4) return sn;

        return (
            sn.substring(0, 4)
                .split("")
                .map(c => c.charCodeAt(0).toString(16))
                .join("")
                .toUpperCase()
        ) + sn.substring(4);
    }

    function buildName(sn, cliente, cto, porta) {

        const olt = getOLT();
        const snHex = getSERIAL(sn);

        const portaFmt = porta.toString().toUpperCase().startsWith("P")
            ? porta.toUpperCase()
            : "PORTA " + String(porta).padStart(2, "0");

        return `${cliente.toUpperCase()}-${olt}-${snHex}-CTO ${cto.toUpperCase()}-${portaFmt}`;
    }

    function setCheckbox(selector) {
        const el = document.querySelector(selector);
        if (!el) return false;

        el.checked = true;
        el.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
    }

    function setInput(selector, value) {
        const el = document.querySelector(selector);
        if (!el) return false;

        el.value = value;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
    }

    function createPanel() {

        const panel = document.createElement("div");

        panel.style.cssText = `
            position: fixed;
            top: 120px;
            right: 20px;
            width: 270px;
            background: #111;
            color: #fff;
            padding: 12px;
            border-radius: 8px;
            z-index: 2147483647;
            font-size: 12px;
            font-family: Arial;
            border: 1px solid #333;
        `;

        panel.innerHTML = `
            <div style="font-weight:bold;margin-bottom:10px;">
                SmartOLT Helper
            </div>

            <label>CLIENTE</label>
            <input id="cli" style="width:100%;margin-bottom:6px;padding:6px;background:#fff;color:#000;"><br>

            <label>CTO</label>
            <input id="cto" style="width:100%;margin-bottom:6px;padding:6px;background:#fff;color:#000;"><br>

            <label>PORTA</label>
            <input id="port" style="width:100%;margin-bottom:10px;padding:6px;background:#fff;color:#000;"><br>

            <button id="genName"
                style="width:100%;padding:6px;background:#0a84ff;color:#fff;border:none;cursor:pointer;">
                ⚡ PREENCHER ⚡
            </button>

            <div style="font-size:14px;color:#aaa;margin-top:8px;">
                SN: <span id="snview">-</span><br>
                OLT: <span id="oltview">-</span><br>
                SVLAN: <span id="svlanview" style="font-weight:bold;">-</span><br>
                User VLAN-ID: 4010 <br>
                <span style="color:#888;">OLT: <span id="oltnumview">-</span> | SLOT: <span id="boardview">-</span></span>
            </div>
        `;

        document.body.appendChild(panel);

        const cli = panel.querySelector("#cli");
        const cto = panel.querySelector("#cto");
        const port = panel.querySelector("#port");

        const snview = panel.querySelector("#snview");
        const oltview = panel.querySelector("#oltview");
        const svlanview = panel.querySelector("#svlanview"); // ✅ NOVO
        const oltnumview = panel.querySelector("#oltnumview"); // ✅ DEBUG
        const boardview = panel.querySelector("#boardview"); // ✅ DEBUG

        setInterval(() => {
            snview.textContent = getSN() || "não detectado";
            oltview.textContent = getOLT();

            // ✅ DEBUG: mostra os números crus capturados
            const oltNum = getOltNumber();
            const board = getBoard();
            oltnumview.textContent = oltNum === null ? "null" : oltNum;
            boardview.textContent = board === null ? "null" : board;

            // ✅ NOVO: atualiza SVLAN junto com o resto
            const svlan = getSVLAN();
            if (svlan !== null) {
                svlanview.textContent = svlan;
                svlanview.style.color = "#3ddc84";
            } else {
                svlanview.textContent = "não cadastrada";
                svlanview.style.color = "#ff5c5c";
            }
        }, 800);

        panel.querySelector("#genName").onclick = () => {

            const sn = getSN();

            const name = buildName(sn, cli.value, cto.value, port.value);

            // NAME
            setInput("input[name='name'], #name, input[id*='name']", name);

            // ✅ CHECKBOXES AUTOMÁTICOS
            setCheckbox("input[name*='svlan'], #use_svlan");
            setCheckbox("input[name*='cvlan'], #use_cvlan");

        };
    }

    setTimeout(createPanel, 1000);

})();