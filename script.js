/* Script único do portfólio: todas as páginas usam este arquivo.
   Ele faz quatro coisas:
   1. cria a tela de transição (as páginas de luz subindo);
   2. usa essa transição ao trocar de página;
   3. abre os certificados ampliados (lightbox);
   4. copia o usuário do Discord ao clicar. */

(function () {
    'use strict';

    const DURACAO_TRANSICAO = 1500; // milissegundos antes de mudar de página
    const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* 1. Cria a tela da transição (assim ela não precisa ser copiada em cada HTML) */
    const transicao = document.createElement('div');
    transicao.className = 'transicao';
    transicao.setAttribute('aria-hidden', 'true');
    document.body.appendChild(transicao);

    // Cria as "páginas de luz". Cada folha tem posição, tamanho, giro e velocidade aleatórios.
    // Em "chegada", elas já começam espalhadas pela tela, como se continuassem subindo.
    function soltarFolhas(chegada) {
        const largura = window.innerWidth;
        const altura = window.innerHeight;
        const quantidade = largura < 700 ? 26 : 46;

        for (let i = 0; i < quantidade; i++) {
            const folha = document.createElement('span');
            const w = 22 + Math.random() * (largura < 700 ? 32 : 56);
            folha.className = 'folha';
            folha.style.width = w + 'px';
            folha.style.height = w * 1.35 + 'px';
            transicao.appendChild(folha);

            const x = Math.random() * largura;
            const yInicio = altura + 80 - (chegada ? Math.random() * altura * 0.85 : 0);
            const yFim = -180 - Math.random() * altura * 0.3;
            const balanco = (Math.random() - 0.5) * 220;
            const giroX = Math.random() * 360;
            const giroY = Math.random() * 360;
            const giroZ = Math.random() * 360;
            const voltas = () => (Math.random() < 0.5 ? -1 : 1) * (180 + Math.random() * 360);

            folha.animate([
                { transform: 'translate3d(' + x + 'px,' + yInicio + 'px,0) rotateX(' + giroX + 'deg) rotateY(' + giroY + 'deg) rotateZ(' + giroZ + 'deg)', opacity: chegada ? 1 : 0 },
                { opacity: 1, offset: 0.15 },
                { opacity: 1, offset: 0.8 },
                { transform: 'translate3d(' + (x + balanco) + 'px,' + yFim + 'px,0) rotateX(' + (giroX + voltas()) + 'deg) rotateY(' + (giroY + voltas()) + 'deg) rotateZ(' + (giroZ + voltas() / 2) + 'deg)', opacity: 0 }
            ], {
                duration: (chegada ? 900 : 1500) + Math.random() * 900,
                delay: Math.random() * (chegada ? 150 : 500),
                easing: 'cubic-bezier(0.3, 0.1, 0.5, 1)',
                fill: 'both'
            });
        }
    }

    function limparFolhas() {
        transicao.replaceChildren();
    }

    /* 2. Troca de página com transição (só para links da própria página) */
    document.querySelectorAll('a[href]').forEach(function (link) {
        const href = link.getAttribute('href');

        // Âncoras (#conteudo) e mailto: seguem o comportamento normal
        if (href.startsWith('#') || href.startsWith('mailto:')) return;

        // Links externos: abrem em outra aba, sem transição
        if (link.hostname && link.hostname !== window.location.hostname) {
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            return;
        }

        link.addEventListener('click', function (evento) {
            // Ctrl/Cmd + clique, botão do meio etc. continuam funcionando
            if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.button !== 0) return;

            evento.preventDefault();
            if (reduzirMovimento) {
                window.location.href = link.href;
                return;
            }
            try { sessionStorage.setItem('transicao', '1'); } catch (e) { /* sem problema */ }
            limparFolhas();
            transicao.className = 'transicao ativo';
            soltarFolhas(false);
            setTimeout(function () {
                window.location.href = link.href;
            }, DURACAO_TRANSICAO);
        });
    });

    // Ao chegar vindo de outra página do portfólio: começa com a tela escura e as folhas
    // no ar, e então clareia aos poucos, para a transição parecer uma coisa só.
    let veioDeTransicao = false;
    try {
        veioDeTransicao = sessionStorage.getItem('transicao') === '1';
        sessionStorage.removeItem('transicao');
    } catch (e) { /* sem problema */ }

    if (veioDeTransicao && !reduzirMovimento) {
        transicao.className = 'transicao ativo chegando';
        soltarFolhas(true);
        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                transicao.className = 'transicao saindo';
                setTimeout(limparFolhas, 2200);
            });
        });
    }

    // Se a pessoa voltar com o botão do navegador, a tela não fica travada na transição
    window.addEventListener('pageshow', function (evento) {
        if (evento.persisted) {
            transicao.className = 'transicao';
            limparFolhas();
        }
    });

    /* 3. Lightbox: clicar numa imagem com data-zoom abre ela ampliada */
    const lightbox = document.createElement('dialog');
    lightbox.className = 'lightbox';
    const imagemAmpliada = document.createElement('img');
    lightbox.appendChild(imagemAmpliada);
    document.body.appendChild(lightbox);

    document.querySelectorAll('[data-zoom]').forEach(function (item) {
        item.addEventListener('click', function () {
            const imagem = item.tagName === 'IMG' ? item : item.querySelector('img');
            imagemAmpliada.src = imagem.src;
            imagemAmpliada.alt = imagem.alt;
            lightbox.showModal();
        });
    });
    lightbox.addEventListener('click', function () {
        lightbox.close(); // clicar em qualquer lugar fecha (a tecla Esc já fecha sozinha)
    });

    /* 4. Botões com data-copiar copiam o texto para a área de transferência */
    document.querySelectorAll('[data-copiar]').forEach(function (botao) {
        const aviso = botao.querySelector('span');
        const textoOriginal = aviso ? aviso.textContent : '';

        botao.addEventListener('click', function () {
            const texto = botao.dataset.copiar;
            const confirmar = function () {
                if (!aviso) return;
                aviso.textContent = 'Copiado!';
                setTimeout(function () { aviso.textContent = textoOriginal; }, 1800);
            };
            if (navigator.clipboard) {
                navigator.clipboard.writeText(texto).then(confirmar);
            } else {
                confirmar();
            }
        });
    });
})();
