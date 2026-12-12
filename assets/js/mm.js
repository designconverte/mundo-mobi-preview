(function (janela) {
  'use strict';

  const doc = janela.document;
  if (!doc) return;

  const FOCAVEIS = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const NOME_DA_LOJA = 'Mundo Mobi';
  const FOTOS = { 'tke-800v/07': { t: 'ambiente' } };

  const ROTULO_DO_TIPO = { scooter: 'Scooter elétrica', 'e-bike': 'E-bike', triciclo: 'Triciclo elétrico' };
  const SELO_DO_TIPO = { scooter: 'Scooter', 'e-bike': 'E-bike', triciclo: 'Triciclo' };
  const FILTRO_DO_TIPO = { todos: 'Todos', scooter: 'Scooters', 'e-bike': 'E-bikes', triciclo: 'Triciclos' };
  const ESTAMPAS = [{ nome: 'reino-unido', teste: /bandeira|reino\s*unido|inglaterra|\buk\b/i }];

  function estampaDaCor(nome) {
    const achada = ESTAMPAS.find((e) => e.teste.test(String(nome || '')));
    return achada ? achada.nome : null;
  }

  const TAMANHOS_DO_CARD = '(min-width: 80em) 300px, (min-width: 64em) 30vw, (min-width: 40em) 45vw, 92vw';
  const TAMANHOS_DA_GALERIA = '(min-width: 64em) 60vw, 100vw';

  function todos(raiz, seletor) {
    return Array.prototype.slice.call(raiz.querySelectorAll(seletor));
  }

  function elemento(tag, classe, texto) {
    const el = doc.createElement(tag);
    if (classe) el.className = classe;
    if (texto) el.textContent = texto;
    return el;
  }

  function iconeLiga() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = doc.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'liga');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    ['M12 3v8', 'M6.4 6.6a8 8 0 1 0 11.2 0'].forEach((d) => {
      const p = doc.createElementNS(ns, 'path');
      p.setAttribute('d', d);
      svg.appendChild(p);
    });
    return svg;
  }

  function movimentoReduzido() {
    try {
      return janela.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch (_erro) {
      return true;
    }
  }

  function comMouse() {
    try {
      return janela.matchMedia('(hover: hover) and (pointer: fine)').matches;
    } catch (_erro) {
      return false;
    }
  }

  function rolagem() {
    const l = janela.ES_LENIS;
    return l && typeof l.stop === 'function' && typeof l.start === 'function' ? l : null;
  }

  function gsapPronto() {
    const g = janela.gsap;
    return g && typeof g.timeline === 'function' && !movimentoReduzido() ? g : null;
  }

  function idDaFoto(src) {
    const m = String(src || '').match(/assets\/img\/(?:fabricante|vitrine)\/([^/]+)\/(\d+)/);
    return m ? `${m[1]}/${m[2]}` : null;
  }

  function tratamento(id) {
    const f = id ? FOTOS[id] : null;
    return f && f.t ? f.t : 'sem-alfa';
  }

  function marcarFoto(img, src) {
    const t = tratamento(idDaFoto(src || img.getAttribute('src')));
    img.classList.toggle('mm-sem-alfa', t === 'sem-alfa');
    img.classList.toggle('mm-ambiente', t === 'ambiente');
  }

  function versaoLeve(img, tamanhos) {
    const atual = img.getAttribute('src') || '';
    marcarFoto(img, atual);
    if (tamanhos) img.setAttribute('sizes', tamanhos);
  }

  function usarFotosLeves() {
    todos(doc, '.es-catalogo-card__foto').forEach((img) => versaoLeve(img, TAMANHOS_DO_CARD));
    todos(doc, 'template[data-es-modelo-detalhe]').forEach((molde) => {
      if (molde.content) todos(molde.content, '.es-catalogo-galeria__foto').forEach((img) => versaoLeve(img, TAMANHOS_DA_GALERIA));
    });
  }

  function ligarTopo() {
    const topo = doc.querySelector('[data-mm-topo]');
    if (!topo) return;
    const hero = doc.querySelector('[data-mm-hero]');
    let quadro = 0;
    const medir = () => {
      quadro = 0;
      const y = janela.scrollY;
      topo.classList.toggle('topo--rolado', y > 24);
      topo.classList.toggle('topo--escuro', Boolean(hero) && y < hero.offsetHeight - topo.offsetHeight);
    };
    janela.addEventListener('scroll', () => {
      if (!quadro) quadro = janela.requestAnimationFrame(medir);
    }, { passive: true });
    medir();

    const links = todos(topo, '.topo__link');
    if (!links.length || typeof janela.IntersectionObserver !== 'function') return;
    const pares = links.map((link) => {
      const url = new URL(link.href, janela.location.href);
      const secao = url.pathname === janela.location.pathname && url.hash ? doc.getElementById(decodeURIComponent(url.hash.slice(1))) : null;
      return { link, secao };
    }).filter((p) => p.secao);
    const observador = new janela.IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        pares.forEach((p) => {
          if (p.secao === entrada.target) p.link.setAttribute('aria-current', 'true');
          else p.link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    pares.forEach((p) => observador.observe(p.secao));
    todos(doc, 'main > section').filter((s) => !pares.some((p) => p.secao === s)).forEach((s) => observador.observe(s));
  }

  function ligarMenu() {
    const topo = doc.querySelector('[data-mm-topo]');
    const botao = topo ? topo.querySelector('.topo__menu') : null;
    const menu = doc.querySelector('[data-mm-menu]');
    if (!botao || !menu) return;
    const rotulo = botao.querySelector('[data-mm-menu-rotulo]');
    menu.hidden = false;
    botao.hidden = false;
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-modal', 'true');
    menu.setAttribute('aria-label', 'Menu');
    let aberto = false;

    const definir = (abrir, devolverFoco) => {
      if (abrir === aberto) return;
      aberto = abrir;
      menu.classList.toggle('is-aberto', abrir);
      botao.setAttribute('aria-expanded', String(abrir));
      if (rotulo) rotulo.textContent = abrir ? 'Fechar' : 'Menu';
      doc.documentElement.classList.toggle('mm-menu-aberto', abrir);
      todos(doc, 'main, footer, .flutuante').forEach((el) => {
        if (abrir) el.setAttribute('inert', '');
        else el.removeAttribute('inert');
      });
      const l = rolagem();
      if (l) {
        if (abrir) l.stop();
        else l.start();
      }
      if (abrir) {
        const primeiro = menu.querySelector('.menu__item');
        if (primeiro) janela.requestAnimationFrame(() => primeiro.focus({ preventScroll: true }));
      } else if (devolverFoco) {
        botao.focus();
      }
    };

    botao.addEventListener('click', () => definir(!aberto, false));
    menu.addEventListener('click', (evento) => {
      const alvo = evento.target;
      if (alvo && typeof alvo.closest === 'function' && alvo.closest('a')) definir(false, false);
    });
    doc.addEventListener('keydown', (evento) => {
      if (!aberto) return;
      if (evento.key === 'Escape') {
        evento.preventDefault();
        definir(false, true);
        return;
      }
      if (evento.key !== 'Tab') return;
      const alvos = [botao].concat(todos(menu, FOCAVEIS));
      const i = alvos.indexOf(doc.activeElement);
      if (i === -1) {
        evento.preventDefault();
        alvos[0].focus();
      } else if (evento.shiftKey && i === 0) {
        evento.preventDefault();
        alvos[alvos.length - 1].focus();
      } else if (!evento.shiftKey && i === alvos.length - 1) {
        evento.preventDefault();
        alvos[0].focus();
      }
    });
    try {
      janela.matchMedia('(min-width: 64em)').addEventListener('change', (mudanca) => {
        if (mudanca.matches) definir(false, false);
      });
    } catch (_erro) {
      return;
    }
  }

  function ligarFlutuante() {
    const botao = doc.querySelector('.flutuante');
    const hero = doc.querySelector('[data-mm-hero]');
    if (!botao || !hero || typeof janela.IntersectionObserver !== 'function') return;
    new janela.IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => botao.classList.toggle('flutuante--recolhido', entrada.isIntersecting));
    }, { rootMargin: '0px 0px -35% 0px' }).observe(hero);
  }

  function ligarFaq() {
    const itens = todos(doc, '.faq__item');
    if (!itens.length) return;
    if (!itens.some((i) => i.open)) itens[0].open = true;
    if (movimentoReduzido()) return;
    itens.forEach((item) => {
      const pergunta = item.querySelector('summary');
      const resposta = item.querySelector('.faq__resposta');
      if (!pergunta || !resposta || typeof resposta.animate !== 'function') return;
      let animacao = null;
      pergunta.addEventListener('click', (evento) => {
        evento.preventDefault();
        if (animacao) animacao.cancel();
        if (!item.open) {
          item.open = true;
          const altura = resposta.scrollHeight;
          animacao = resposta.animate([{ height: '0px', opacity: 0 }, { height: `${altura}px`, opacity: 1 }], { duration: 320, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' });
          animacao.onfinish = () => { animacao = null; };
        } else {
          const altura = resposta.scrollHeight;
          item.classList.add('is-fechando');
          animacao = resposta.animate([{ height: `${altura}px`, opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 260, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' });
          animacao.onfinish = () => {
            item.open = false;
            item.classList.remove('is-fechando');
            animacao = null;
          };
          animacao.oncancel = () => item.classList.remove('is-fechando');
        }
      });
    });
  }

  function ligarAncoras() {
    doc.addEventListener('click', (evento) => {
      const link = evento.target && evento.target.closest ? evento.target.closest('a[href]') : null;
      if (!link || evento.defaultPrevented || evento.button !== 0 || evento.metaKey || evento.ctrlKey) return;
      const url = new URL(link.href, janela.location.href);
      if (url.pathname !== janela.location.pathname || !url.hash) return;
      const alvo = doc.getElementById(decodeURIComponent(url.hash.slice(1)));
      const lenis = janela.ES_LENIS;
      if (!alvo || !lenis || typeof lenis.scrollTo !== 'function') return;
      evento.preventDefault();
      lenis.scrollTo(alvo, { duration: 1.1 });
      if (janela.history && typeof janela.history.replaceState === 'function') janela.history.replaceState(janela.history.state, '', url.hash);
      alvo.setAttribute('tabindex', '-1');
      alvo.focus({ preventScroll: true });
    });
  }

  function ligarMapa() {
    const frame = doc.querySelector('[data-mm-mapa]');
    const endereco = doc.querySelector('.rodape__endereco');
    if (!frame || !endereco) return;
    const busca = (frame.getAttribute('data-mm-mapa-busca') || endereco.textContent).replace(/\s+/g, ' ').trim();
    if (!busca) return;
    const carregar = () => {
      if (frame.getAttribute('src')) return;
      frame.addEventListener('load', () => frame.parentElement.classList.add('is-carregado'), { once: true });
      frame.src = `https://maps.google.com/maps?q=${encodeURIComponent(busca)}&t=m&z=16&output=embed&iwloc=near`;
    };
    if (typeof janela.IntersectionObserver !== 'function') {
      carregar();
      return;
    }
    const observador = new janela.IntersectionObserver((entradas) => {
      if (!entradas[0].isIntersecting) return;
      carregar();
      observador.disconnect();
    }, { rootMargin: '600px' });
    observador.observe(frame);
  }

  const DESTAQUES = [
    { rotulo: 'Velocidade', teste: /^velocidade/i },
    { rotulo: 'Potência', teste: /^pot[êe]ncia/i },
    { rotulo: 'Autonomia', teste: /^autonomia/i },
  ];

  function itensDaFicha(dl) {
    return dl ? todos(dl, '.es-catalogo-especificacoes__item').map((item) => {
      const dt = item.querySelector('dt');
      const dd = item.querySelector('dd');
      return { item, rotulo: dt ? dt.textContent.trim() : '', valor: dd ? dd.textContent.trim() : '' };
    }) : [];
  }

  function partesDoNumero(valor) {
    const partes = String(valor).match(/^([\d.,]+)\s*(.*)$/);
    return partes ? { numero: partes[1].replace(/^(\d{1,2})\.(\d{3})$/, '$1$2'), unidade: partes[2] } : null;
  }

  function numerosEmDestaque(itens, classe) {
    const escolhidos = DESTAQUES.map((d) => {
      const achado = itens.find((i) => d.teste.test(i.rotulo));
      return achado ? { rotulo: d.rotulo, valor: achado.valor, item: achado.item } : null;
    }).filter(Boolean);
    if (!escolhidos.length) return null;
    const dl = elemento('dl', `es-catalogo-especificacoes mm-numeros ${classe}`.trim());
    escolhidos.forEach((e) => {
      const celula = elemento('div', 'es-catalogo-especificacoes__item');
      const dd = elemento('dd');
      const partes = partesDoNumero(e.valor);
      if (partes) {
        dd.appendChild(elemento('b', '', partes.numero));
        if (partes.unidade) dd.appendChild(elemento('span', '', partes.unidade));
      } else {
        dd.textContent = e.valor;
      }
      celula.appendChild(elemento('dt', '', e.rotulo));
      celula.appendChild(dd);
      dl.appendChild(celula);
    });
    return { dl, usados: escolhidos.map((e) => e.item) };
  }

  function moldeDo(id) {
    return id ? doc.querySelector(`template[data-es-modelo-detalhe="${id}"]`) : null;
  }

  function tipoDo(id) {
    const card = id ? doc.querySelector(`.es-catalogo-card[data-es-modelo="${id}"]`) : null;
    return card ? card.getAttribute('data-tipo') : null;
  }

  function coresDo(id) {
    const molde = moldeDo(id);
    return molde && molde.content ? todos(molde.content, '[data-es-cor]').map((b) => b.getAttribute('data-es-cor')).filter(Boolean) : [];
  }

  function amostrasDo(id) {
    const molde = moldeDo(id);
    return molde && molde.content ? todos(molde.content, '[data-es-cor]').map((b) => {
      const amostra = b.querySelector('.es-catalogo-cor__amostra');
      const hex = amostra ? amostra.getAttribute('data-es-amostra') : '';
      return { nome: b.getAttribute('data-es-cor'), fundo: /^#[0-9a-f]{3,8}$/i.test(hex || '') ? hex : '' };
    }).filter((c) => c.nome) : [];
  }

  function ligarVitrineVazia() {
    const aviso = doc.querySelector('[data-mm-vitrine-vazia]');
    if (aviso) aviso.hidden = doc.querySelectorAll('.es-catalogo-card').length > 0;
  }

  function precoEmNumero(texto) {
    const n = Number(String(texto).replace(/[^\d,]/g, '').replace(',', '.'));
    return Number.isFinite(n) && n > 0 ? n : null;
  }

  function listaComE(nomes) {
    if (nomes.length < 2) return nomes.join('');
    return `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
  }

  function ligarFiltro() {
    const vitrine = doc.querySelector('[data-es-catalogo]');
    const filtro = vitrine ? vitrine.querySelector('[data-es-filtro]') : null;
    const nota = doc.querySelector('[data-mm-vitrine-nota]');
    const cards = vitrine ? todos(vitrine, '[data-es-modelo]') : [];
    const resumo = (tipo) => {
      const doGrupo = cards.filter((c) => tipo === 'todos' || c.getAttribute('data-tipo') === tipo);
      if (!doGrupo.length) return '';
      const nomes = doGrupo.map((c) => {
        const n = c.querySelector('.es-catalogo-card__nome');
        return n ? n.textContent.trim() : '';
      }).filter(Boolean);
      if (tipo !== 'todos') return `${FILTRO_DO_TIPO[tipo] || 'Modelos'} da Mundo Mobi: ${listaComE(nomes)}.`;
      const precos = doGrupo.map((c) => {
        const p = c.querySelector('.es-catalogo-preco__valor');
        return p ? { texto: p.textContent.trim(), n: precoEmNumero(p.textContent) } : null;
      }).filter((p) => p && p.n !== null).sort((a, b) => a.n - b.n);
      const faixa = precos.length > 1 ? `, de ${precos[0].texto} a ${precos[precos.length - 1].texto}` : '';
      return `Scooters e e-bike elétricas da TK3 Track${faixa}. Toque na foto para ver a ficha completa.`;
    };
    const mostrarNota = (tipo) => {
      if (!nota) return;
      const texto = resumo(tipo);
      nota.textContent = texto;
      nota.hidden = !texto;
    };
    mostrarNota('todos');
    const lista = vitrine ? vitrine.querySelector('[data-es-lista]') : null;
    if (nota && lista) lista.parentNode.insertBefore(nota, lista);
    if (!filtro) return;

    todos(filtro, '[data-es-filtro-tipo]').forEach((botao) => {
      if (botao.hasAttribute('data-mm-ligado')) return;
      botao.setAttribute('data-mm-ligado', '');
      const tipo = botao.getAttribute('data-es-filtro-tipo');
      if (FILTRO_DO_TIPO[tipo]) botao.textContent = FILTRO_DO_TIPO[tipo];
      botao.addEventListener('click', () => mostrarNota(tipo));
    });

    const sentinela = elemento('div', 'mm-sentinela');
    sentinela.setAttribute('aria-hidden', 'true');
    filtro.parentNode.insertBefore(sentinela, filtro);
    const topo = doc.querySelector('[data-mm-topo]');
    const folga = (topo ? topo.offsetHeight : 64) + 9;
    let quadro = 0;
    const medir = () => {
      quadro = 0;
      filtro.classList.toggle('is-fixo', sentinela.getBoundingClientRect().top < folga && vitrine.getBoundingClientRect().bottom > folga + filtro.offsetHeight);
    };
    janela.addEventListener('scroll', () => {
      if (!quadro) quadro = janela.requestAnimationFrame(medir);
    }, { passive: true });
    janela.addEventListener('resize', medir);
    medir();
  }

  function ligarCards() {
    todos(doc, '.es-catalogo-card[data-es-modelo]').forEach((card) => {
      if (card.classList.contains('mm-card')) return;
      const id = card.getAttribute('data-es-modelo');
      const tipo = card.getAttribute('data-tipo');
      const molde = moldeDo(id);
      const ficha = molde && molde.content ? molde.content.querySelector('.es-catalogo-especificacoes') : null;
      const foto = card.querySelector('.es-catalogo-card__foto');
      const nome = card.querySelector('.es-catalogo-card__nome');
      const selos = todos(card, '.es-catalogo-selo');
      const especificacoes = card.querySelector('.es-catalogo-especificacoes');
      const preco = card.querySelector('.es-catalogo-preco');
      const comprar = card.querySelector('.es-catalogo-card__comprar');
      const detalhes = card.querySelector('.es-catalogo-card__detalhes');

      const caixa = elemento('div', 'mm-card__caixa');
      const midia = elemento('div', 'mm-card__midia');
      const corpo = elemento('div', 'mm-card__corpo');
      const cabeca = elemento('div', 'mm-card__cabeca');

      const chao = elemento('span', 'mm-card__chao');
      chao.setAttribute('aria-hidden', 'true');
      midia.appendChild(chao);
      if (foto) midia.appendChild(foto);
      if (SELO_DO_TIPO[tipo]) midia.appendChild(elemento('span', 'mm-card__selo', SELO_DO_TIPO[tipo]));

      if (ROTULO_DO_TIPO[tipo]) cabeca.appendChild(elemento('p', 'mm-card__tipo', ROTULO_DO_TIPO[tipo]));
      if (nome) cabeca.appendChild(nome);
      const cores = amostrasDo(id);
      if (cores.length) {
        const linhaCores = elemento('p', 'mm-card__cores');
        const bolinhas = elemento('span', 'mm-card__bolinhas');
        bolinhas.setAttribute('aria-hidden', 'true');
        cores.forEach((c) => {
          const bolinha = elemento('span', 'mm-card__bolinha');
          if (c.fundo) bolinha.style.background = c.fundo;
          bolinhas.appendChild(bolinha);
        });
        linhaCores.appendChild(bolinhas);
        linhaCores.appendChild(elemento('span', '', `${cores.length} ${cores.length > 1 ? 'cores' : 'cor'}: ${cores.map((c) => c.nome).join(', ')}`));
        cabeca.appendChild(linhaCores);
      }
      selos.forEach((s) => cabeca.appendChild(s));
      corpo.appendChild(cabeca);

      const destaque = numerosEmDestaque(itensDaFicha(ficha), 'es-catalogo-especificacoes--card');
      if (destaque) corpo.appendChild(destaque.dl);
      else if (especificacoes) corpo.appendChild(especificacoes);
      if (destaque && especificacoes) especificacoes.remove();

      if (preco) {
        const condicao = preco.querySelector('.es-catalogo-preco__condicao');
        const aVista = preco.querySelector('.es-catalogo-preco__a-vista');
        if (condicao && aVista && !preco.querySelector('.mm-preco__rotulo')) {
          const rotulo = elemento('span', 'mm-preco__rotulo', 'Preço');
          condicao.classList.add('visualmente-oculto');
          aVista.parentNode.insertBefore(rotulo, aVista);
          preco.appendChild(elemento('span', 'mm-preco__nota', 'Condições de pagamento pelo WhatsApp'));
        }
        corpo.appendChild(preco);
      } else {
        const consulte = elemento('div', 'es-catalogo-preco');
        consulte.appendChild(elemento('span', 'mm-preco__rotulo', 'Preço'));
        consulte.appendChild(elemento('span', 'mm-preco__consulte', 'Consulte a loja'));
        corpo.appendChild(consulte);
      }

      const acoes = elemento('div', 'mm-card__acoes');
      if (comprar) acoes.appendChild(comprar);
      if (detalhes) {
        detalhes.textContent = '+ Detalhes';
        acoes.appendChild(detalhes);
      }
      corpo.appendChild(acoes);

      caixa.appendChild(midia);
      caixa.appendChild(corpo);
      card.textContent = '';
      card.appendChild(caixa);
      card.classList.add('mm-card');

      const abrir = card.querySelector('[data-es-abrir]');
      if (abrir) midia.addEventListener('click', () => abrir.click());
    });
  }

  function ligarCeu() {
    const hero = doc.querySelector('[data-mm-hero]');
    const canvas = hero ? hero.querySelector('[data-mm-ceu]') : null;
    const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
    if (!ctx) return null;
    const INCLINACAO = (-14 * Math.PI) / 180;
    const estado = { velocidade: 1, alvo: 1, mx: 0, my: 0, ignicao: movimentoReduzido() ? 1 : 0 };
    let largura = 0;
    let altura = 0;
    let estrelas = [];
    let orbitas = [];
    let quadro = 0;
    let ultimo = 0;
    let tempo = 0;
    let visivel = true;

    const medir = () => {
      const dpr = Math.min(janela.devicePixelRatio || 1, 2);
      largura = hero.clientWidth;
      altura = hero.clientHeight;
      canvas.width = Math.round(largura * dpr);
      canvas.height = Math.round(altura * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const largo = largura >= 1024;
      const cx = largo ? 0.72 : 0.78;
      const cy = largo ? 0.46 : 0.3;
      const base = Math.max(largura, altura * 1.2);
      orbitas = [
        { cx, cy, rx: base * 0.46, ry: base * 0.15, vel: 0.16, cometas: [0, Math.PI], cor: [0, 248, 255], perto: 1 },
        { cx, cy, rx: base * 0.32, ry: base * 0.1, vel: -0.24, cometas: [Math.PI * 0.5], cor: [125, 249, 255], perto: 0.7 },
        { cx, cy, rx: base * 0.2, ry: base * 0.066, vel: 0.38, cometas: [Math.PI * 1.3], cor: [4, 137, 237], perto: 0.45 },
      ];
      const quantas = Math.max(60, Math.min(220, Math.round((largura * altura) / 7000)));
      estrelas = [];
      for (let i = 0; i < quantas; i++) {
        estrelas.push({ x: Math.random() * largura, y: Math.random() * altura, r: Math.random() * 1.2 + 0.2, f: Math.random() * 6.3, v: Math.random() * 0.8 + 0.2, azul: Math.random() < 0.25 });
      }
    };

    const ponto = (o, a, ox, oy) => {
      const x = Math.cos(a) * o.rx;
      const y = Math.sin(a) * o.ry;
      return {
        x: o.cx * largura + ox + x * Math.cos(INCLINACAO) - y * Math.sin(INCLINACAO),
        y: o.cy * altura + oy + x * Math.sin(INCLINACAO) + y * Math.cos(INCLINACAO),
      };
    };

    const desenhar = () => {
      ctx.clearRect(0, 0, largura, altura);
      for (const e of estrelas) {
        const brilho = movimentoReduzido() ? 0.6 : 0.3 + 0.5 * Math.sin(e.f + tempo * 1.2 * e.v);
        ctx.globalAlpha = Math.max(0.08, brilho);
        ctx.fillStyle = e.azul ? '#B0EAFF' : '#FFFFFF';
        ctx.beginPath();
        ctx.arc(e.x - estado.mx * 6, e.y - estado.my * 4, e.r, 0, 6.2832);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const o of orbitas) {
        const ox = estado.mx * 30 * o.perto;
        const oy = estado.my * 18 * o.perto;
        const fim = estado.ignicao * 6.2832;
        ctx.save();
        ctx.translate(o.cx * largura + ox, o.cy * altura + oy);
        ctx.rotate(INCLINACAO);
        ctx.beginPath();
        ctx.ellipse(0, 0, o.rx, o.ry, 0, Math.PI * 0.5, Math.PI * 0.5 + fim);
        ctx.strokeStyle = `rgba(${o.cor.join(',')}, ${0.12 * o.perto + 0.04})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
        if (estado.ignicao < 0.98) continue;
        for (const inicio of o.cometas) {
          const a0 = inicio + tempo * o.vel;
          const passos = 70;
          for (let k = passos; k >= 0; k--) {
            const p = ponto(o, a0 - Math.sign(o.vel) * k * 0.012, ox, oy);
            const t = 1 - k / passos;
            ctx.globalAlpha = t * t * 0.9;
            ctx.fillStyle = k < passos * 0.3 ? `rgb(${o.cor.join(',')})` : 'rgb(4,137,237)';
            ctx.beginPath();
            ctx.arc(p.x, p.y, 0.4 + 2.6 * t * o.perto, 0, 6.2832);
            ctx.fill();
          }
          const c = ponto(o, a0, ox, oy);
          const raio = 26 * o.perto;
          const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, raio);
          g.addColorStop(0, 'rgba(230,255,255,0.95)');
          g.addColorStop(0.3, 'rgba(0,242,250,0.45)');
          g.addColorStop(1, 'rgba(0,242,250,0)');
          ctx.globalAlpha = 1;
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(c.x, c.y, raio, 0, 6.2832);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    };

    const passo = (agora) => {
      quadro = 0;
      const dt = Math.min(0.05, ultimo ? (agora - ultimo) / 1000 : 0.016);
      ultimo = agora;
      estado.velocidade += (estado.alvo - estado.velocidade) * Math.min(1, dt * 2.4);
      tempo += dt * estado.velocidade;
      desenhar();
      if (visivel && !movimentoReduzido()) quadro = janela.requestAnimationFrame(passo);
    };
    const tocar = () => {
      if (quadro || !visivel || movimentoReduzido()) return;
      ultimo = 0;
      quadro = janela.requestAnimationFrame(passo);
    };
    const parar = () => {
      if (quadro) janela.cancelAnimationFrame(quadro);
      quadro = 0;
    };

    medir();
    desenhar();
    if (typeof janela.ResizeObserver === 'function') {
      new janela.ResizeObserver(() => {
        medir();
        desenhar();
      }).observe(hero);
    }
    if (typeof janela.IntersectionObserver === 'function') {
      new janela.IntersectionObserver((entradas) => {
        visivel = entradas[0].isIntersecting;
        if (visivel) tocar();
        else parar();
      }).observe(hero);
    }
    doc.addEventListener('visibilitychange', () => {
      if (doc.hidden) parar();
      else tocar();
    });
    janela.addEventListener('scroll', () => {
      const p = Math.max(0, Math.min(1, janela.scrollY / Math.max(1, hero.offsetHeight)));
      estado.alvo = 1 + p * 5;
    }, { passive: true });
    if (!movimentoReduzido() && !gsapPronto()) estado.ignicao = 1;
    tocar();
    return estado;
  }
  function montarGaleria(lado) {
    const contador = elemento('p', 'mm-modal__contador');
    contador.setAttribute('aria-hidden', 'true');
    const anterior = elemento('button', 'mm-modal__seta mm-modal__seta--anterior');
    anterior.type = 'button';
    anterior.setAttribute('aria-label', 'Foto anterior');
    const proxima = elemento('button', 'mm-modal__seta mm-modal__seta--proxima');
    proxima.type = 'button';
    proxima.setAttribute('aria-label', 'Próxima foto');
    const miniaturas = elemento('div', 'mm-modal__miniaturas');
    miniaturas.setAttribute('role', 'group');
    miniaturas.setAttribute('aria-label', 'Fotos do modelo');
    lado.appendChild(contador);
    lado.appendChild(anterior);
    lado.appendChild(proxima);
    lado.appendChild(miniaturas);
    if (!comMouse()) {
      anterior.hidden = true;
      proxima.hidden = true;
    }

    const modal = lado.closest('[data-es-catalogo-modal]');
    const porCor = todos(lado, '[data-es-galeria]').filter((g) => g.getAttribute('data-es-galeria') !== '');
    const corMarcada = () => {
      const b = modal ? modal.querySelector('[data-es-cor][aria-pressed="true"]') : null;
      return b ? b.getAttribute('data-es-cor') : '';
    };

    const aviso = elemento('p', 'mm-modal__aviso-cor');
    aviso.hidden = true;
    lado.appendChild(aviso);
    const avisarCorSemFoto = () => {
      const cor = corMarcada();
      const semFoto = Boolean(cor) && porCor.length > 0 && !porCor.some((g) => g.getAttribute('data-es-galeria') === cor);
      aviso.textContent = semFoto ? `Ainda sem foto da cor ${cor}: a imagem mostra outra cor.` : '';
      aviso.hidden = !semFoto;
    };

    const visivel = () => lado.querySelector('[data-es-galeria]:not([hidden])') || lado.querySelector('[data-es-galeria]');
    const fotos = () => {
      const g = visivel();
      return g ? todos(g, '.es-catalogo-galeria__foto') : [];
    };
    const indice = () => {
      const g = visivel();
      return g && g.clientWidth ? Math.round(g.scrollLeft / g.clientWidth) : 0;
    };
    const ir = (i) => {
      const g = visivel();
      const lista = fotos();
      if (!g || !lista.length) return;
      const alvo = Math.max(0, Math.min(lista.length - 1, i));
      g.scrollTo({ left: alvo * g.clientWidth, behavior: movimentoReduzido() ? 'auto' : 'smooth' });
    };
    const atualizar = () => {
      const lista = fotos();
      const i = indice();
      contador.textContent = `${i + 1} / ${lista.length}`;
      contador.hidden = lista.length < 2;
      miniaturas.hidden = lista.length < 2;
      lado.classList.toggle('tem-varias', lista.length > 1);
      anterior.disabled = i <= 0;
      proxima.disabled = i >= lista.length - 1;
      todos(miniaturas, '.mm-modal__mini').forEach((m, j) => m.setAttribute('aria-current', j === i ? 'true' : 'false'));
    };
    const refazer = () => {
      miniaturas.textContent = '';
      fotos().forEach((foto, j) => {
        const mini = elemento('button', 'mm-modal__mini');
        mini.type = 'button';
        mini.setAttribute('aria-label', `Foto ${j + 1}`);
        const img = elemento('img');
        img.src = foto.getAttribute('src');
        marcarFoto(img, img.src);
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        mini.appendChild(img);
        mini.addEventListener('click', () => ir(j));
        miniaturas.appendChild(mini);
      });
      const g = visivel();
      if (g) g.scrollLeft = 0;
      avisarCorSemFoto();
      atualizar();
    };
    anterior.addEventListener('click', () => ir(indice() - 1));
    proxima.addEventListener('click', () => ir(indice() + 1));
    todos(lado, '[data-es-galeria]').forEach((g) => {
      g.addEventListener('scroll', () => janela.requestAnimationFrame(atualizar), { passive: true });
    });
    refazer();
    return refazer;
  }

  const ORDEM_DA_FICHA = [
    'Fabricante', 'Motor', 'Bateria', 'Autonomia', 'Tempo de recarga', 'Carregador', 'Transmissão',
    'Marchas', 'Câmbio', 'Freios', 'Suspensão', 'Pneus', 'Quadro', 'Entre-eixos', 'Dimensões',
    'Partida', 'Painel', 'Carga máxima', 'Peso',
  ];
  const LINHA_DA_FICHA = /^([^:]{2,40}):\s+(.+)$/;
  const AVISO_DA_FICHA = 'Ficha da TK3 Track (fabricante) e da loja; confirme no atendimento. A autonomia é a máxima e varia com peso, relevo e modo de condução. A classificação legal de cada modelo é confirmada com você antes da compra. Imagens ilustrativas.';

  function subtituloAntes(el) {
    const anterior = el ? el.previousElementSibling : null;
    return anterior && anterior.classList.contains('es-catalogo-modal__subtitulo') ? anterior : null;
  }

  function organizarFicha(ficha, barra) {
    const conteudo = barra ? barra.parentNode : null;
    if (!conteudo) return null;
    const lista = conteudo.querySelector('.es-catalogo-lista-tecnica');
    const tituloLista = subtituloAntes(lista);
    const linhas = [];
    let chamada = null;
    if (ficha) {
      todos(ficha, '.es-catalogo-especificacoes__item').forEach((item) => {
        const dt = item.querySelector('dt');
        const dd = item.querySelector('dd');
        if (dt && dd) linhas.push([dt.textContent.trim(), dd.textContent.trim()]);
      });
      const tituloFicha = subtituloAntes(ficha);
      if (tituloFicha) tituloFicha.remove();
      ficha.remove();
    }
    if (lista) {
      todos(lista, 'li').forEach((li) => {
        const m = LINHA_DA_FICHA.exec(li.textContent.trim());
        if (!m) return;
        if (m[1] === 'Chamada') chamada = m[2];
        else linhas.push([m[1], m[2]]);
        li.remove();
      });
      if (!lista.children.length) {
        if (tituloLista) tituloLista.remove();
        lista.remove();
      } else if (tituloLista) {
        tituloLista.textContent = 'Itens de série';
      }
    }
    const posicao = (rotulo) => {
      const i = ORDEM_DA_FICHA.indexOf(rotulo);
      return i < 0 ? ORDEM_DA_FICHA.length - 1.5 : i;
    };
    const ordenadas = linhas.map((l, i) => [l, i]).sort((a, b) => posicao(a[0][0]) - posicao(b[0][0]) || a[1] - b[1]).map((x) => x[0]);
    const depois = (tituloLista && tituloLista.isConnected) ? tituloLista : barra;
    if (ordenadas.length) {
      const dl = elemento('dl', 'es-catalogo-especificacoes mm-ficha');
      ordenadas.forEach(([rotulo, valor]) => {
        const item = elemento('div', 'es-catalogo-especificacoes__item');
        item.appendChild(elemento('dt', '', rotulo));
        item.appendChild(elemento('dd', '', valor));
        dl.appendChild(item);
      });
      conteudo.insertBefore(elemento('h3', 'es-catalogo-modal__subtitulo', 'Ficha técnica'), depois);
      conteudo.insertBefore(dl, depois);
      conteudo.insertBefore(elemento('p', 'mm-modal__aviso-ficha', AVISO_DA_FICHA), barra);
    }
    return chamada;
  }

  function ligarModal() {
    const modal = doc.querySelector('[data-es-catalogo-modal]');
    const conteudo = modal ? modal.querySelector('[data-es-catalogo-conteudo]') : null;
    const caixa = modal ? modal.querySelector('[role="dialog"]') : null;
    if (!conteudo || !caixa) return;
    modal.classList.add('mm-modal');
    caixa.setAttribute('data-lenis-prevent', '');
    let refazerGaleria = null;
    let rotuloCor = null;

    const nomeDaCor = () => {
      const marcada = conteudo.querySelector('[data-es-cor][aria-pressed="true"]');
      return marcada ? marcada.getAttribute('data-es-cor') : '';
    };

    const montarNavegacao = (lado, id) => {
      const ids = todos(doc, '.es-catalogo-card[data-es-modelo]').filter((c) => !c.hidden).map((c) => c.getAttribute('data-es-modelo'));
      const i = ids.indexOf(id);
      if (i < 0 || ids.length < 2) return;
      const nav = elemento('div', 'mm-modal__navegacao');
      const botao = (classe, rotulo, alvo) => {
        const b = elemento('button', `mm-modal__nav ${classe}`);
        b.type = 'button';
        b.setAttribute('aria-label', rotulo);
        b.addEventListener('click', () => {
          const abrir = doc.querySelector(`[data-es-abrir="${alvo}"]`);
          if (abrir) abrir.click();
        });
        return b;
      };
      nav.appendChild(botao('mm-modal__nav--anterior', 'Modelo anterior', ids[(i - 1 + ids.length) % ids.length]));
      nav.appendChild(elemento('span', 'mm-modal__nav-texto', `${i + 1} / ${ids.length}`));
      nav.appendChild(botao('mm-modal__nav--proximo', 'Próximo modelo', ids[(i + 1) % ids.length]));
      lado.appendChild(nav);
    };

    const montar = () => {
      if (!conteudo.firstElementChild || conteudo.querySelector('.mm-modal__painel')) return;
      const galerias = conteudo.querySelector('.es-catalogo-galerias');
      const titulo = conteudo.querySelector('.es-catalogo-modal__titulo');
      const cores = conteudo.querySelector('.es-catalogo-cores');
      const barra = conteudo.querySelector('.es-catalogo-modal__barra');
      const comprar = barra ? barra.querySelector('a[data-es-link][data-modelo]') : null;
      const id = comprar ? comprar.getAttribute('data-modelo') : null;

      let lado = null;
      if (galerias) {
        lado = elemento('div', 'mm-modal__galeria');
        conteudo.insertBefore(lado, galerias);
        lado.appendChild(galerias);
        todos(galerias, '.es-catalogo-galeria__foto').forEach((img) => marcarFoto(img));
      }

      const painel = elemento('div', 'mm-modal__painel');
      const topo = elemento('div', 'mm-modal__topo');
      const corpo = elemento('div', 'mm-modal__corpo');
      const base = elemento('div', 'mm-modal__base');
      corpo.setAttribute('data-lenis-prevent', '');
      const tipo = ROTULO_DO_TIPO[tipoDo(id)];
      const eyebrow = elemento('p', 'mm-modal__eyebrow');
      eyebrow.appendChild(iconeLiga());
      eyebrow.appendChild(doc.createTextNode(tipo ? `${NOME_DA_LOJA} · ${tipo}` : NOME_DA_LOJA));
      topo.appendChild(eyebrow);
      if (titulo) topo.appendChild(titulo);

      const ficha = conteudo.querySelector('.es-catalogo-especificacoes');
      const destaque = numerosEmDestaque(itensDaFicha(ficha), 'mm-numeros--modal');
      if (destaque) {
        topo.appendChild(destaque.dl);
        destaque.usados.forEach((item) => item.remove());
      }
      const chamada = organizarFicha(ficha, barra);
      if (chamada) topo.insertBefore(elemento('p', 'mm-modal__chamada', chamada), destaque ? destaque.dl : null);

      Array.prototype.slice.call(conteudo.children).forEach((filho) => {
        if (filho === lado || filho === barra || filho === cores) return;
        corpo.appendChild(filho);
      });

      rotuloCor = null;
      if (cores) {
        todos(cores, '.es-catalogo-cor').forEach((b) => {
          const estampa = estampaDaCor(b.getAttribute('data-es-cor'));
          let amostra = b.querySelector('.es-catalogo-cor__amostra');
          if (estampa) {
            if (!amostra) {
              amostra = elemento('span', 'es-catalogo-cor__amostra');
              amostra.setAttribute('aria-hidden', 'true');
              b.insertBefore(amostra, b.firstChild);
            }
            amostra.removeAttribute('style');
            amostra.classList.add('mm-estampa', `mm-estampa--${estampa}`);
            return;
          }
          if (!amostra) b.classList.add('mm-cor--texto');
        });
        const linha = elemento('div', 'mm-modal__cores');
        const rotulo = elemento('p', 'mm-modal__cor', 'Cor: ');
        rotuloCor = elemento('strong', '', nomeDaCor());
        rotulo.appendChild(rotuloCor);
        linha.appendChild(rotulo);
        linha.appendChild(cores);
        base.appendChild(linha);
      }
      if (barra) {
        const condicao = barra.querySelector('.es-catalogo-preco__condicao');
        const aVista = barra.querySelector('.es-catalogo-preco__a-vista');
        if (condicao && aVista && !barra.querySelector('.mm-preco__rotulo')) {
          condicao.classList.add('visualmente-oculto');
          aVista.parentNode.insertBefore(elemento('span', 'mm-preco__rotulo', 'Preço'), aVista);
        }
        if (!barra.querySelector('.es-catalogo-preco')) {
          const consulte = elemento('div', 'es-catalogo-preco');
          consulte.appendChild(elemento('span', 'mm-preco__rotulo', 'Preço'));
          consulte.appendChild(elemento('span', 'mm-preco__consulte', 'Consulte a loja'));
          barra.insertBefore(consulte, barra.firstChild);
        }
        base.appendChild(barra);
      }
      base.appendChild(elemento('p', 'mm-modal__nota', 'Atendimento direto pelo WhatsApp da loja.'));

      painel.appendChild(topo);
      painel.appendChild(corpo);
      painel.appendChild(base);
      conteudo.appendChild(painel);
      refazerGaleria = lado ? montarGaleria(lado) : null;
      if (lado) montarNavegacao(lado, id);
      const marcada = conteudo.querySelector('[data-es-cor][aria-pressed="true"]');
      const temFoto = (nome) => Boolean(nome) && Boolean(conteudo.querySelector('[data-es-galeria="' + nome.replace(/"/g, '') + '"]'));
      if (marcada && !temFoto(marcada.getAttribute('data-es-cor'))) {
        const comFoto = todos(conteudo, '[data-es-cor]').find((botao) => temFoto(botao.getAttribute('data-es-cor')));
        if (comFoto) comFoto.click();
      }
    };

    const lightbox = elemento('div', 'mm-lightbox');
    lightbox.hidden = true;
    lightbox.setAttribute('role', 'dialog');
    lightbox.setAttribute('aria-modal', 'true');
    lightbox.setAttribute('aria-label', 'Foto ampliada');
    const fotoGrande = elemento('img', 'mm-lightbox__foto');
    fotoGrande.alt = '';
    const fecharFoto = elemento('button', 'mm-lightbox__fechar');
    fecharFoto.type = 'button';
    fecharFoto.setAttribute('aria-label', 'Fechar a foto ampliada');
    fecharFoto.textContent = '×';
    lightbox.appendChild(fotoGrande);
    lightbox.appendChild(fecharFoto);
    caixa.appendChild(lightbox);
    let voltarPara = null;
    const fecharLightbox = () => {
      if (lightbox.hidden) return;
      lightbox.hidden = true;
      fotoGrande.removeAttribute('src');
      if (voltarPara) voltarPara.focus();
      voltarPara = null;
    };
    fecharFoto.addEventListener('click', fecharLightbox);
    lightbox.addEventListener('click', (evento) => {
      if (evento.target === lightbox) fecharLightbox();
    });
    janela.addEventListener('keydown', (evento) => {
      if (lightbox.hidden || evento.key !== 'Escape') return;
      evento.preventDefault();
      evento.stopPropagation();
      fecharLightbox();
    }, true);
    conteudo.addEventListener('click', (evento) => {
      const foto = evento.target && evento.target.closest ? evento.target.closest('.es-catalogo-galeria__foto') : null;
      if (!foto) return;
      voltarPara = foto.closest('.mm-modal__galeria');
      fotoGrande.src = foto.currentSrc || foto.getAttribute('src');
      fotoGrande.alt = foto.alt || '';
      fotoGrande.classList.toggle('mm-sem-alfa', foto.classList.contains('mm-sem-alfa'));
      lightbox.hidden = false;
      fecharFoto.focus();
    });

    if (typeof janela.MutationObserver === 'function') {
      new janela.MutationObserver(montar).observe(conteudo, { childList: true });
    }
    modal.addEventListener('click', (evento) => {
      const alvo = evento.target;
      if (!alvo || typeof alvo.closest !== 'function' || !alvo.closest('[data-es-cor]')) return;
      if (rotuloCor) rotuloCor.textContent = nomeDaCor();
      if (refazerGaleria) refazerGaleria();
    });
  }

  function ligarHero(gsap, ceu) {
    const hero = doc.querySelector('[data-mm-hero]');
    if (!hero || movimentoReduzido()) return;
    const palavras = todos(hero, '.hero__palavra');
    const blocos = todos(doc, '[data-mm-hero-bloco]');
    const simbolo = hero.querySelector('[data-mm-simbolo]');
    const canvas = hero.querySelector('[data-mm-ceu]');
    const conteudo = hero.querySelector('.hero__conteudo');

    const linha = gsap.timeline({ defaults: { ease: 'expo.out' } });
    if (canvas) linha.fromTo(canvas, { opacity: 0 }, { opacity: 1, duration: 1, ease: 'power2.out' }, 0);
    if (ceu) {
      linha.to(ceu, { ignicao: 1, duration: 1.6, ease: 'power2.inOut' }, 0.1);
      linha.add(() => { ceu.velocidade = 6; }, 1.5);
    }
    if (simbolo) {
      linha.fromTo(simbolo, { opacity: 0, scale: 0.72, rotation: -24 }, { opacity: 1, scale: 1, rotation: 0, duration: 1.4 }, 0.35);
      linha.add(() => simbolo.classList.add('is-ligado'), 1.25);
    }
    if (palavras.length) linha.fromTo(palavras, { y: 70, skewX: -14, opacity: 0 }, { y: 0, skewX: 0, opacity: 1, duration: 1, stagger: 0.09 }, 0.25);
    if (blocos.length) linha.fromTo(blocos, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.08 }, 0.7);

    if (comMouse()) {
      const sx = simbolo ? gsap.quickTo(simbolo, 'x', { duration: 1.2, ease: 'power3.out' }) : null;
      const sy = simbolo ? gsap.quickTo(simbolo, 'y', { duration: 1.2, ease: 'power3.out' }) : null;
      hero.addEventListener('pointermove', (evento) => {
        const r = hero.getBoundingClientRect();
        const nx = (evento.clientX - r.left) / r.width - 0.5;
        const ny = (evento.clientY - r.top) / r.height - 0.5;
        if (sx) sx(nx * -28);
        if (sy) sy(ny * -20);
        if (ceu) {
          ceu.mx = nx;
          ceu.my = ny;
        }
      });
    }

    if (!janela.ScrollTrigger) return;
    const rolagemHero = { trigger: hero, start: 'top top', end: 'bottom top', scrub: true };
    if (conteudo) gsap.fromTo(conteudo, { yPercent: 0 }, { yPercent: -12, ease: 'none', scrollTrigger: rolagemHero });
    if (simbolo) gsap.fromTo(simbolo, { rotate: 0 }, { rotate: 40, ease: 'none', scrollTrigger: Object.assign({}, rolagemHero) });
  }

  function ligarLoja(gsap) {
    const secao = doc.querySelector('[data-mm-loja]');
    if (!secao || !janela.ScrollTrigger) return;
    todos(secao, '.loja-mm__foto').forEach((foto, i) => {
      gsap.fromTo(foto,
        { x: i ? 60 : -60, opacity: 0 },
        { x: 0, opacity: 1, duration: 1.1, delay: i * 0.15, ease: 'expo.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: secao, start: 'top 70%', once: true } });
    });
  }

  const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

  function agoraNaLoja() {
    try {
      const partes = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Bahia', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
      const pega = (t) => (partes.find((p) => p.type === t) || {}).value;
      const dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(pega('weekday'));
      return { dia, minutos: Number(pega('hour')) * 60 + Number(pega('minute')) };
    } catch (_erro) {
      const d = new Date();
      return { dia: d.getDay(), minutos: d.getHours() * 60 + d.getMinutes() };
    }
  }

  function ligarStatus() {
    const status = doc.querySelector('[data-mm-status]');
    if (!status) return;
    let faixas = [];
    try {
      faixas = JSON.parse(status.getAttribute('data-mm-horarios') || '[]');
    } catch (_erro) {
      return;
    }
    const min = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
    const hora = (hhmm) => `${Number(hhmm.slice(0, 2))}h${hhmm.slice(3, 5) === '00' ? '' : hhmm.slice(3, 5)}`;
    const doDia = (dia) => faixas.find((f) => dia >= f[0] && dia <= f[1]);
    const texto = status.querySelector('[data-mm-status-texto]');
    const atualizar = () => {
      const { dia, minutos } = agoraNaLoja();
      if (dia < 0) return;
      const hoje = doDia(dia);
      const aberto = Boolean(hoje) && minutos >= min(hoje[2]) && minutos < min(hoje[3]);
      let frase;
      if (aberto) {
        frase = `Aberto agora · fecha às ${hora(hoje[3])}`;
      } else if (hoje && minutos < min(hoje[2])) {
        frase = `Fechado · abre hoje às ${hora(hoje[2])}`;
      } else {
        let proximo = null;
        for (let i = 1; i <= 7 && !proximo; i++) {
          const d = (dia + i) % 7;
          const f = doDia(d);
          if (f) proximo = { d, f, amanha: i === 1 };
        }
        frase = proximo ? `Fechado · abre ${proximo.amanha ? 'amanhã' : DIAS[proximo.d]} às ${hora(proximo.f[2])}` : 'Fechado';
      }
      status.setAttribute('data-aberto', aberto ? 'sim' : 'nao');
      if (texto) texto.textContent = frase;
      status.hidden = false;
      todos(doc, '[data-mm-dias]').forEach((linha) => {
        const dias = linha.getAttribute('data-mm-dias').split(',').map(Number);
        if (dias.indexOf(dia) >= 0) linha.setAttribute('data-hoje', '');
        else linha.removeAttribute('data-hoje');
      });
    };
    atualizar();
    janela.setInterval(atualizar, 60000);
  }

  function ligarMagneticos() {
    if (!comMouse() || movimentoReduzido()) return;
    todos(doc, '[data-mm-magnetico], .liga-final__botao').forEach((el) => {
      const forca = el.classList.contains('liga-final__botao') ? 0.22 : 0.3;
      el.addEventListener('pointermove', (evento) => {
        const r = el.getBoundingClientRect();
        const x = (evento.clientX - (r.left + r.width / 2)) * forca;
        const y = (evento.clientY - (r.top + r.height / 2)) * forca;
        el.style.setProperty('--mag-x', `${x.toFixed(1)}px`);
        el.style.setProperty('--mag-y', `${y.toFixed(1)}px`);
        if (el.classList.contains('liga-final__botao')) el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      });
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--mag-x', '0px');
        el.style.setProperty('--mag-y', '0px');
        if (el.classList.contains('liga-final__botao')) el.style.transform = '';
      });
    });
  }

  function ligarLigaFinal() {
    const secao = doc.querySelector('[data-mm-liga]');
    if (!secao) return;
    const botao = secao.querySelector('[data-mm-liga-botao]');
    const canvas = secao.querySelector('[data-mm-liga-ceu]');
    const ctx = canvas && canvas.getContext ? canvas.getContext('2d') : null;
    const calmo = movimentoReduzido();
    const estado = { carga: calmo ? 1 : 0, brilho: 0, tempo: 0 };
    if (botao) botao.style.setProperty('--carga', String(estado.carga));
    let largura = 0;
    let altura = 0;
    let quadro = 0;
    let ultimo = 0;
    let visivel = false;
    const INC = (-14 * Math.PI) / 180;
    const aneis = [
      { rx: 0.46, ry: 0.2, vel: 0.22, cor: '0,248,255' },
      { rx: 0.34, ry: 0.15, vel: -0.32, cor: '125,249,255' },
      { rx: 0.24, ry: 0.105, vel: 0.46, cor: '4,137,237' },
    ];
    const medir = () => {
      if (!ctx) return;
      const dpr = Math.min(janela.devicePixelRatio || 1, 2);
      largura = secao.clientWidth;
      altura = secao.clientHeight;
      canvas.width = Math.round(largura * dpr);
      canvas.height = Math.round(altura * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const desenhar = () => {
      if (!ctx) return;
      ctx.clearRect(0, 0, largura, altura);
      const centro = botao ? botao.getBoundingClientRect() : null;
      const caixa = secao.getBoundingClientRect();
      const cx = centro ? centro.left - caixa.left + centro.width / 2 : largura / 2;
      const cy = centro ? centro.top - caixa.top + centro.height / 2 : altura * 0.6;
      const base = Math.max(largura, 900);
      aneis.forEach((a, i) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(INC);
        ctx.beginPath();
        ctx.ellipse(0, 0, a.rx * base, a.ry * base, 0, 0, Math.PI * 2 * Math.min(1, estado.carga * 1.2));
        ctx.strokeStyle = `rgba(${a.cor}, ${0.12 + estado.brilho * 0.35})`;
        ctx.lineWidth = 1.2 + estado.brilho * 1.5;
        ctx.stroke();
        if (estado.carga >= 0.99) {
          const ang = estado.tempo * a.vel + i * 2.1;
          for (let k = 50; k >= 0; k--) {
            const t = 1 - k / 50;
            const an = ang - Math.sign(a.vel) * k * 0.014;
            ctx.globalAlpha = t * t * 0.9;
            ctx.fillStyle = `rgb(${a.cor})`;
            ctx.beginPath();
            ctx.arc(Math.cos(an) * a.rx * base, Math.sin(an) * a.ry * base, 0.4 + 2.4 * t, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      });
    };
    const passo = (agora) => {
      quadro = 0;
      const dt = Math.min(0.05, ultimo ? (agora - ultimo) / 1000 : 0.016);
      ultimo = agora;
      estado.tempo += dt;
      estado.brilho = Math.max(0, estado.brilho - dt * 0.6);
      desenhar();
      if (visivel && !calmo) quadro = janela.requestAnimationFrame(passo);
    };
    const tocar = () => {
      if (quadro || calmo) return;
      ultimo = 0;
      quadro = janela.requestAnimationFrame(passo);
    };
    const ligar = () => {
      if (calmo || estado.carga >= 1) return;
      const inicio = janela.performance.now();
      const duracao = 1500;
      const carregar = (agora) => {
        const p = Math.min(1, (agora - inicio) / duracao);
        estado.carga = 1 - Math.pow(1 - p, 3);
        if (botao) botao.style.setProperty('--carga', estado.carga.toFixed(3));
        if (p < 1) {
          janela.requestAnimationFrame(carregar);
          return;
        }
        estado.brilho = 1;
        secao.classList.add('is-ligada');
        janela.setTimeout(() => secao.classList.remove('is-ligada'), 1400);
      };
      janela.requestAnimationFrame(carregar);
    };
    medir();
    desenhar();
    if (typeof janela.ResizeObserver === 'function') new janela.ResizeObserver(() => { medir(); desenhar(); }).observe(secao);
    if (typeof janela.IntersectionObserver === 'function') {
      new janela.IntersectionObserver((entradas) => {
        visivel = entradas[0].isIntersecting;
        if (visivel) {
          tocar();
          if (entradas[0].intersectionRatio > 0.35) ligar();
        }
      }, { threshold: [0, 0.35, 0.6] }).observe(secao);
    } else {
      estado.carga = 1;
      if (botao) botao.style.setProperty('--carga', '1');
    }
    if (botao) {
      botao.addEventListener('pointerenter', () => {
        estado.brilho = 1;
      });
    }
  }

  function ligarVideo() {
    const hero = doc.querySelector('[data-mm-hero]');
    const caixa = hero ? hero.querySelector('[data-mm-video]') : null;
    const video = caixa ? caixa.querySelector('video') : null;
    const botao = hero ? hero.querySelector('[data-mm-video-pausa]') : null;
    if (!video || typeof video.play !== 'function') return;
    hero.classList.add('hero--com-video');
    const conexao = janela.navigator && janela.navigator.connection;
    if (movimentoReduzido() || (conexao && conexao.saveData)) return;
    let largo = null;
    try {
      largo = janela.matchMedia('(min-width: 64em)');
    } catch (_erro) {
      largo = null;
    }
    let pausadoPeloUsuario = false;
    let visivel = true;
    const fonte = () => video.getAttribute(largo && largo.matches ? 'data-mm-video-desktop' : 'data-mm-video-celular');
    const tocar = () => {
      if (pausadoPeloUsuario || !visivel) return;
      const promessa = video.play();
      if (promessa && typeof promessa.then === 'function') {
        promessa.then(() => {
          caixa.classList.add('is-tocando');
          if (botao) botao.hidden = false;
        }).catch(() => {});
      }
    };
    const carregar = () => {
      const src = fonte();
      if (!src || video.getAttribute('src') === src) return;
      video.setAttribute('src', src);
      video.load();
      tocar();
    };
    carregar();
    if (largo && typeof largo.addEventListener === 'function') largo.addEventListener('change', carregar);
    if (botao) {
      const rotulo = botao.querySelector('[data-mm-video-pausa-rotulo]');
      botao.addEventListener('click', () => {
        pausadoPeloUsuario = !pausadoPeloUsuario;
        botao.setAttribute('aria-pressed', String(pausadoPeloUsuario));
        if (rotulo) rotulo.textContent = pausadoPeloUsuario ? 'Tocar o vídeo' : 'Pausar o vídeo';
        if (pausadoPeloUsuario) video.pause();
        else tocar();
      });
    }
    if (typeof janela.IntersectionObserver === 'function') {
      new janela.IntersectionObserver((entradas) => {
        visivel = entradas[0].isIntersecting;
        if (visivel) tocar();
        else video.pause();
      }).observe(hero);
    }
    doc.addEventListener('visibilitychange', () => {
      if (doc.hidden) video.pause();
      else tocar();
    });
  }

  function iniciar() {
    ligarTopo();
    ligarVideo();
    ligarMenu();
    ligarFlutuante();
    ligarMapa();
    ligarVitrineVazia();
    ligarAncoras();
    usarFotosLeves();
    ligarFiltro();
    ligarCards();
    ligarModal();
    ligarFaq();
    ligarStatus();
    ligarMagneticos();
    ligarLigaFinal();
    const ceu = ligarCeu();
    const gsap = gsapPronto();
    if (!gsap) return;
    try {
      if (janela.ScrollTrigger) gsap.registerPlugin(janela.ScrollTrigger);
      ligarHero(gsap, ceu);
      ligarLoja(gsap);
    } catch (_erro) {
      gsap.set('[data-mm-hero-bloco], .hero__palavra, [data-mm-simbolo], [data-mm-ceu], .hero__conteudo, .loja-mm__foto', { clearProps: 'all' });
    }
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})(window);
