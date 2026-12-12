// ==UserScript==
// @name         Grafana - Calculadora de Comissão
// @namespace    http://tampermonkey.net/
// @version      6.0
// @description  Calculadora de comissão integrada ao Grafana
// @match        http://dashboard.talklink.com.br/d/lSwb1DXmk/colaboradores*
// @grant        none
// ==/UserScript==

(function () {

    'use strict';


    // =========================================================
    // CONFIGURAÇÃO
    // =========================================================

    let operadores = {};

    let operadorSelecionado = '';


    /*
     * Operador inicial.
     *
     * Se ainda não existir uma preferência salva,
     * este será o operador selecionado.
     *
     * Altere aqui se quiser outro operador.
     */

    const OPERADOR_PADRAO =
        'Adryel Alves';


    /*
     * Nome usado para salvar a preferência no navegador.
     */

    const STORAGE_KEY =
        'grafana_comissao_operador';


    // =========================================================
    // CONVERSÃO DE NÚMERO
    // =========================================================

    function converterNumero(texto) {

        if (!texto) return null;


        texto = texto
            .trim()
            .replace(/\s/g, '');


        if (!/^-?\d[\d.,]*$/.test(texto)) {
            return null;
        }


        if (
            texto.includes('.') &&
            texto.includes(',')
        ) {

            texto = texto
                .replace(/\./g, '')
                .replace(',', '.');

        }

        else if (
            /^\d{1,3}(\.\d{3})+$/.test(texto)
        ) {

            texto =
                texto.replace(/\./g, '');

        }

        else if (
            /^\d{1,3}(,\d{3})+$/.test(texto)
        ) {

            texto =
                texto.replace(/,/g, '');

        }

        else if (
            texto.includes(',')
        ) {

            texto =
                texto.replace(',', '.');
        }


        const valor =
            Number(texto);


        return Number.isFinite(valor)
            ? valor
            : null;
    }


    // =========================================================
    // ELEMENTO VISÍVEL
    // =========================================================

    function visivel(elemento) {

        const rect =
            elemento.getBoundingClientRect();


        return (
            rect.width > 0 &&
            rect.height > 0
        );
    }


    // =========================================================
    // ENCONTRA OPERADORES
    // =========================================================

    function encontrarOperadores() {

        const headers =
            document.querySelectorAll(
                '.dashboard-header'
            );


        const resultado = [];


        headers.forEach(header => {

            if (!visivel(header))
                return;


            const nome =
                header.innerText
                    .trim()
                    .replace(/\s+/g, ' ');


            if (!nome)
                return;


            resultado.push({

                nome,

                rect:
                    header.getBoundingClientRect()
            });

        });


        return resultado;
    }


    // =========================================================
    // ENCONTRA NÚMEROS
    // =========================================================

    function encontrarNumeros() {

        const elementos =
            document.querySelectorAll('*');


        const resultado = [];


        elementos.forEach(elemento => {

            if (!visivel(elemento))
                return;


            if (
                elemento.children.length > 0
            ) {

                return;
            }


            const texto =
                elemento.textContent.trim();


            if (!texto)
                return;


            const valor =
                converterNumero(texto);


            if (valor === null)
                return;


            resultado.push({

                valor,

                rect:
                    elemento.getBoundingClientRect()
            });

        });


        return resultado;
    }


    // =========================================================
    // CAPTURA DADOS
    // =========================================================

    function capturarDados() {

        const operadoresGrafana =
            encontrarOperadores();


        const numeros =
            encontrarNumeros();


        const resultado = {};


        operadoresGrafana.forEach(
            operador => {

                const h =
                    operador.rect;


                const candidatos =
                    numeros
                        .filter(item => {

                            const r =
                                item.rect;


                            /*
                             * Precisa estar abaixo
                             * do nome do operador.
                             */

                            if (
                                r.top <
                                h.bottom
                            ) {

                                return false;
                            }


                            /*
                             * Limite vertical.
                             */

                            if (
                                r.top -
                                h.bottom >
                                180
                            ) {

                                return false;
                            }


                            const centroNumero =
                                r.left +
                                r.width / 2;


                            const centroNome =
                                h.left +
                                h.width / 2;


                            const distanciaX =
                                Math.abs(
                                    centroNumero -
                                    centroNome
                                );


                            return (
                                distanciaX < 270
                            );

                        })
                        .sort((a, b) =>
                            a.rect.left -
                            b.rect.left
                        );


                // =================================================
                // REMOVE DUPLICADOS
                // =================================================

                const selecionados = [];


                candidatos.forEach(item => {

                    const duplicado =
                        selecionados.some(
                            outro => {

                                const dx =
                                    Math.abs(
                                        outro.rect.left -
                                        item.rect.left
                                    );


                                const dy =
                                    Math.abs(
                                        outro.rect.top -
                                        item.rect.top
                                    );


                                return (
                                    dx < 10 &&
                                    dy < 10
                                );
                            }
                        );


                    if (
                        !duplicado &&
                        selecionados.length < 4
                    ) {

                        selecionados.push(item);
                    }

                });


                /*
                 * Precisamos dos quatro valores:
                 *
                 * 1 - Total Atendimento
                 * 2 - Financeiro
                 * 3 - BKO
                 * 4 - O.S
                 */

                if (
                    selecionados.length !== 4
                ) {

                    return;
                }


                const total =
                    selecionados[0].valor;


                const financeiro =
                    selecionados[1].valor;


                const bko =
                    selecionados[2].valor;


                const os =
                    selecionados[3].valor;


                // =================================================
                // FÓRMULA
                // =================================================

                let comissao;


                /*
                 * REGRA ESPECIAL
                 *
                 * Wenzel Richter:
                 *
                 * BKO × 1,4
                 */

                if (
                    operador.nome
                        .trim()
                        .toLowerCase() ===
                    'wenzel richter'
                ) {

                    comissao =
                        bko * 1.4;

                }


                /*
                 * REGRA NORMAL
                 */

                else {

                    comissao =
                        (total * 1.5) +
                        (financeiro * 0.5) +
                        (bko * 2) -
                        (os * 1.5);
                }


                resultado[
                    operador.nome
                ] = {

                    total,

                    financeiro,

                    bko,

                    os,

                    comissao
                };

            }
        );


        return resultado;
    }


    // =========================================================
    // FORMATA DINHEIRO
    // =========================================================

    function formatarReais(valor) {

        return valor.toLocaleString(
            'pt-BR',
            {
                style: 'currency',
                currency: 'BRL'
            }
        );
    }


    // =========================================================
    // LÊ OPERADOR SALVO
    // =========================================================

    function obterOperadorSalvo() {

        try {

            const salvo =
                localStorage.getItem(
                    STORAGE_KEY
                );


            if (salvo) {

                return salvo;
            }

        }
        catch (erro) {

            console.warn(
                '[Comissão] Não foi possível ler preferência:',
                erro
            );
        }


        return OPERADOR_PADRAO;
    }


    // =========================================================
    // SALVA OPERADOR
    // =========================================================

    function salvarOperador(nome) {

        if (!nome)
            return;


        try {

            localStorage.setItem(
                STORAGE_KEY,
                nome
            );

        }
        catch (erro) {

            console.warn(
                '[Comissão] Não foi possível salvar preferência:',
                erro
            );
        }
    }


    // =========================================================
    // CRIA BOTÃO FLUTUANTE
    // =========================================================

    function criarBotao() {

        if (
            document.getElementById(
                'tm-comissao-botao'
            )
        ) {

            return;
        }


        const botao =
            document.createElement(
                'button'
            );


        botao.id =
            'tm-comissao-botao';


        botao.innerHTML =
            '💰';


        botao.title =
            'Abrir calculadora de comissão';


        document.body.appendChild(
            botao
        );


        const style =
            document.createElement(
                'style'
            );


        style.textContent = `

            #tm-comissao-botao {

                position: fixed;

                right: 15px;
                bottom: 15px;

                width: 45px;
                height: 45px;

                z-index: 2147483647;

                border: none;

                border-radius: 50%;

                background: #3274d9;

                color: white;

                font-size: 21px;

                cursor: pointer;

                box-shadow:
                    0 4px 15px
                    rgba(0,0,0,.5);

                transition:
                    transform .15s,
                    background .15s;
            }


            #tm-comissao-botao:hover {

                transform:
                    scale(1.08);

                background:
                    #4184e8;
            }

        `;


        document.head.appendChild(
            style
        );


        botao.addEventListener(
            'click',
            abrirCalculadora
        );
    }


    // =========================================================
    // CRIA CALCULADORA
    // =========================================================

    function criarCalculadora() {

        if (
            document.getElementById(
                'tm-comissao'
            )
        ) {

            return;
        }


        const painel =
            document.createElement(
                'div'
            );


        painel.id =
            'tm-comissao';


        painel.innerHTML = `

            <div class="tm-header">

                <span>
                    💰 Comissão
                </span>

                <button id="tm-fechar">
                    ×
                </button>

            </div>


            <div class="tm-body">

                <label>
                    Operador
                </label>


                <select id="tm-operador">

                    <option value="">
                        Selecione...
                    </option>

                </select>


                <div
                    id="tm-dados"
                    style="display:none;"
                >

                    <div class="tm-item">

                        <span>
                            Total Atendimento
                        </span>

                        <strong id="tm-total">
                            -
                        </strong>

                    </div>


                    <div class="tm-item">

                        <span>
                            Atd Financeiro
                        </span>

                        <strong id="tm-financeiro">
                            -
                        </strong>

                    </div>


                    <div class="tm-item">

                        <span>
                            Atendimentos BKO
                        </span>

                        <strong id="tm-bko">
                            -
                        </strong>

                    </div>


                    <div class="tm-item">

                        <span>
                            Total O.S
                        </span>

                        <strong id="tm-os">
                            -
                        </strong>

                    </div>


                    <div class="tm-regra">

                        <small>
                            REGRA APLICADA
                        </small>

                        <span id="tm-regra-texto">
                            -
                        </span>

                    </div>


                    <div class="tm-resultado">

                        <small>
                            COMISSÃO
                        </small>

                        <strong id="tm-comissao-valor">
                            R$ 0,00
                        </strong>

                    </div>

                </div>


                <div id="tm-status">

                    Carregando...

                </div>

            </div>
        `;


        document.body.appendChild(
            painel
        );


        // =====================================================
        // CSS
        // =====================================================

        const style =
            document.createElement(
                'style'
            );


        style.textContent = `

            #tm-comissao {

                position: fixed;

                right: 15px;
                bottom: 70px;

                width: 320px;

                z-index: 2147483647;

                background: #181b1f;

                color: white;

                border:
                    1px solid #3a4047;

                border-radius: 10px;

                box-shadow:
                    0 10px 40px
                    rgba(0,0,0,.6);

                font-family:
                    Arial,
                    sans-serif;

                overflow: hidden;
            }


            #tm-comissao .tm-header {

                display: flex;

                justify-content:
                    space-between;

                align-items: center;

                padding:
                    13px 15px;

                background:
                    #22262b;

                font-weight: bold;
            }


            #tm-fechar {

                background: none;

                border: none;

                color: #aaa;

                font-size: 22px;

                cursor: pointer;
            }


            #tm-comissao .tm-body {

                padding: 15px;
            }


            #tm-comissao label {

                display: block;

                color: #aaa;

                font-size: 12px;

                margin-bottom: 6px;
            }


            #tm-operador {

                width: 100%;

                box-sizing: border-box;

                padding: 3px;

                background: #101215;

                color: white;

                border:
                    1px solid #444;

                border-radius: 5px;

                margin-bottom: 12px;
            }


            .tm-item {

                display: flex;

                justify-content:
                    space-between;

                padding: 8px 0;

                border-bottom:
                    1px solid #30343a;
            }


            .tm-item span {

                color: #aaa;
            }


            .tm-item strong {

                color: #5ee35e;

                font-size: 16px;
            }


            .tm-regra {

                margin-top: 10px;

                padding: 8px;

                background: #20252b;

                border-radius: 5px;

                text-align: center;
            }


            .tm-regra small {

                display: block;

                color: #888;

                font-size: 9px;

                margin-bottom: 3px;
            }


            .tm-regra span {

                color: #ccc;

                font-size: 11px;
            }


            .tm-resultado {

                margin-top: 14px;

                padding: 13px;

                text-align: center;

                background: #12351b;

                border:
                    1px solid #286b35;

                border-radius: 7px;
            }


            .tm-resultado small {

                display: block;

                color: #aaa;

                font-size: 10px;

                margin-bottom: 4px;
            }


            .tm-resultado strong {

                color: #63e66a;

                font-size: 24px;
            }


            #tm-status {

                margin-top: 9px;

                color: #888;

                font-size: 11px;
            }

        `;


        document.head.appendChild(
            style
        );


        // =====================================================
        // EVENTOS
        // =====================================================

        document
            .getElementById(
                'tm-fechar'
            )
            .onclick =
            fecharCalculadora;


        document
            .getElementById(
                'tm-operador'
            )
            .onchange =
            mostrarDados;
    }


    // =========================================================
    // ABRIR
    // =========================================================

    function abrirCalculadora() {

        criarCalculadora();


        const botao =
            document.getElementById(
                'tm-comissao-botao'
            );


        botao.style.display =
            'none';


        atualizarDados();
    }


    // =========================================================
    // FECHAR
    // =========================================================

    function fecharCalculadora() {

        const painel =
            document.getElementById(
                'tm-comissao'
            );


        if (painel) {

            painel.remove();
        }


        const botao =
            document.getElementById(
                'tm-comissao-botao'
            );


        if (botao) {

            botao.style.display =
                'block';
        }
    }


    // =========================================================
    // ATUALIZAR DADOS
    // =========================================================

    function atualizarDados() {

        operadores =
            capturarDados();


        const select =
            document.getElementById(
                'tm-operador'
            );


        if (!select)
            return;


        /*
         * Recupera o último operador escolhido.
         */

        const operadorSalvo =
            obterOperadorSalvo();


        select.innerHTML = `

            <option value="">
                Selecione o operador...
            </option>

        `;


        Object.keys(operadores)
            .sort((a, b) =>
                a.localeCompare(b)
            )
            .forEach(nome => {

                const option =
                    document.createElement(
                        'option'
                    );


                option.value =
                    nome;


                option.textContent =
                    nome;


                select.appendChild(
                    option
                );

            });


        /*
         * Se o último operador ainda existe
         * no Grafana, seleciona automaticamente.
         */

        if (
            operadores[
                operadorSalvo
            ]
        ) {

            select.value =
                operadorSalvo;


            operadorSelecionado =
                operadorSalvo;


            mostrarDados();

        }

        else {

            /*
             * Se o operador salvo não foi encontrado,
             * tentamos usar o operador padrão.
             */

            if (
                operadores[
                    OPERADOR_PADRAO
                ]
            ) {

                select.value =
                    OPERADOR_PADRAO;


                operadorSelecionado =
                    OPERADOR_PADRAO;


                salvarOperador(
                    OPERADOR_PADRAO
                );


                mostrarDados();

            }

            else {

                document.getElementById(
                    'tm-status'
                ).textContent =
                    `${Object.keys(operadores).length} operador(es) encontrado(s).`;
            }
        }
    }


    // =========================================================
    // MOSTRAR DADOS
    // =========================================================

    function mostrarDados() {

        const select =
            document.getElementById(
                'tm-operador'
            );


        operadorSelecionado =
            select.value;


        /*
         * Salva imediatamente a escolha.
         *
         * Assim, quando abrir novamente,
         * continuará nesse operador.
         */

        if (operadorSelecionado) {

            salvarOperador(
                operadorSelecionado
            );
        }


        const dados =
            operadores[
                operadorSelecionado
            ];


        const container =
            document.getElementById(
                'tm-dados'
            );


        if (!dados) {

            container.style.display =
                'none';

            return;
        }


        container.style.display =
            'block';


        document.getElementById(
            'tm-total'
        ).textContent =
            dados.total;


        document.getElementById(
            'tm-financeiro'
        ).textContent =
            dados.financeiro;


        document.getElementById(
            'tm-bko'
        ).textContent =
            dados.bko;


        document.getElementById(
            'tm-os'
        ).textContent =
            dados.os;


        // =====================================================
        // REGRA
        // =====================================================

        const regra =
            document.getElementById(
                'tm-regra-texto'
            );


        if (
            operadorSelecionado
                .trim()
                .toLowerCase() ===
            'wenzel richter'
        ) {

            regra.textContent =
                'BKO × 1,4';

        }

        else {

            regra.textContent =
                'Total × 1,5 + Financeiro × 0,5 + BKO × 2 - O.S × 1,5';
        }


        // =====================================================
        // COMISSÃO
        // =====================================================

        document.getElementById(
            'tm-comissao-valor'
        ).textContent =
            formatarReais(
                dados.comissao
            );


        document.getElementById(
            'tm-status'
        ).textContent =
            'Dados capturados do Grafana.';
    }


    // =========================================================
    // INICIALIZA
    // =========================================================

    function iniciar() {

        criarBotao();

    }


    iniciar();

})();
