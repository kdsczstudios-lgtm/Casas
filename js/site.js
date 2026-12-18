(function () {
  'use strict';

  var reduzir = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Cabeçalho: só entra quando a segunda página (Conceito) chega ao topo */
  var topo = document.getElementById('topo');
  var segunda = document.getElementById('conceito');
  var agendado = false;
  function atualizarTopo() {
    agendado = false;
    // Na página das casas não há capa: o cabeçalho entra logo ao abrir
    var rolou = !segunda || segunda.getBoundingClientRect().top <= window.innerHeight * 0.2;
    topo.classList.toggle('visivel', rolou);
    if (!rolou) { abrirMenu(false); }
  }
  window.addEventListener('scroll', function () {
    if (!agendado) { agendado = true; window.requestAnimationFrame(atualizarTopo); }
  }, { passive: true });
  // Se alguém navegar pelo teclado até o menu, o cabeçalho aparece
  topo.addEventListener('focusin', function () { topo.classList.add('visivel'); });

  /* Menu do cabeçalho: abre e fecha o painel */
  var botaoMenu = topo.querySelector('.menu-botao');
  function abrirMenu(abrir) {
    topo.classList.toggle('aberto', abrir);
    botaoMenu.setAttribute('aria-expanded', String(abrir));
    botaoMenu.textContent = abrir ? 'Fechar' : 'Menu';
  }
  botaoMenu.addEventListener('click', function () { abrirMenu(!topo.classList.contains('aberto')); });
  topo.querySelectorAll('.menu-grade a').forEach(function (a) {
    a.addEventListener('click', function () { abrirMenu(false); });
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && topo.classList.contains('aberto')) { abrirMenu(false); botaoMenu.focus(); }
  });
  document.addEventListener('click', function (ev) {
    if (topo.classList.contains('aberto') && !topo.contains(ev.target)) { abrirMenu(false); }
  });

  atualizarTopo();

  /* Vídeo da capa: pausa se a pessoa pedir menos movimento */
  var video = document.getElementById('hero-video');
  var pausa = document.getElementById('hero-pausa');
  function marcarPausa(pausado) {
    pausa.classList.toggle('pausado', pausado);
    pausa.setAttribute('aria-label', pausado ? 'Tocar vídeo' : 'Pausar vídeo');
  }
  if (video && reduzir.matches) { video.removeAttribute('autoplay'); video.pause(); marcarPausa(true); }
  if (pausa) pausa.addEventListener('click', function () {
    if (video.paused) {
      var p = video.play();
      if (p && p.catch) { p.catch(function () { marcarPausa(true); }); }
      marcarPausa(false);
    } else {
      video.pause();
      marcarPausa(true);
    }
  });

  /* Abas das casas */
  var abas = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  function selecionar(aba, focar) {
    abas.forEach(function (outra) {
      var ativa = outra === aba;
      outra.setAttribute('aria-selected', String(ativa));
      outra.tabIndex = ativa ? 0 : -1;
      document.getElementById(outra.getAttribute('aria-controls')).hidden = !ativa;
    });
    if (focar) { aba.focus(); }
  }
  abas.forEach(function (aba, i) {
    aba.addEventListener('click', function () {
      selecionar(aba, false);
      var id = aba.getAttribute('aria-controls');
      try { history.replaceState(null, '', '#' + id); } catch (e) { /* sem histórico */ }
    });
    aba.addEventListener('keydown', function (ev) {
      var alvo = null;
      if (ev.key === 'ArrowRight') { alvo = abas[(i + 1) % abas.length]; }
      if (ev.key === 'ArrowLeft') { alvo = abas[(i - 1 + abas.length) % abas.length]; }
      if (ev.key === 'Home') { alvo = abas[0]; }
      if (ev.key === 'End') { alvo = abas[abas.length - 1]; }
      if (alvo) { ev.preventDefault(); selecionar(alvo, true); }
    });
  });
  function abrirPeloEndereco() {
    var id = window.location.hash.slice(1);
    var aba = abas.filter(function (a) { return a.getAttribute('aria-controls') === id; })[0];
    if (aba) {
      selecionar(aba, false);
      document.getElementById('casas').scrollIntoView();
    }
  }
  window.addEventListener('hashchange', abrirPeloEndereco);
  abrirPeloEndereco();

  /* Galerias: rolagem lateral com botões, setas e contador */
  document.querySelectorAll('.galeria').forEach(function (galeria) {
    var trilho = galeria.querySelector('.trilho');
    var contador = document.createElement('span');
    contador.className = 'contador';
    contador.setAttribute('aria-live', 'polite');
    var controles = galeria.querySelector('.galeria-controles');
    controles.insertBefore(contador, controles.lastElementChild);

    function atual() {
      var largura = trilho.clientWidth || 1;
      return Math.round(trilho.scrollLeft / largura);
    }
    var ant = galeria.querySelector('.ant'), prox = galeria.querySelector('.prox');
    // conta por tela de fotos (no Recanto aparecem várias fotos por vez)
    function paginas() { return Math.max(1, Math.ceil(trilho.scrollWidth / (trilho.clientWidth || 1) - 0.05)); }
    function mostrarContador() {
      var total = paginas(), i = Math.min(atual(), total - 1);
      contador.textContent = (i + 1) + ' de ' + total;
      ant.disabled = i === 0;
      prox.disabled = i === total - 1;
    }
    function irPara(n) {
      var i = Math.max(0, Math.min(paginas() - 1, n));
      trilho.scrollTo({ left: i * trilho.clientWidth, behavior: reduzir.matches ? 'auto' : 'smooth' });
    }
    ant.addEventListener('click', function () { irPara(atual() - 1); });
    prox.addEventListener('click', function () { irPara(atual() + 1); });
    trilho.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowRight') { ev.preventDefault(); irPara(atual() + 1); }
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); irPara(atual() - 1); }
    });
    var espera;
    trilho.addEventListener('scroll', function () {
      clearTimeout(espera);
      espera = setTimeout(mostrarContador, 80);
    }, { passive: true });
    mostrarContador();
    // dentro de um "Fotos" fechado o tamanho é zero: recalcula quando abrir
    var caixa = galeria.closest('details');
    if (caixa) { caixa.addEventListener('toggle', function () { if (caixa.open) { trilho.scrollLeft = 0; mostrarContador(); } }); }
  });

  /* Páginas do conceito: troca por esmaecimento, uma página some enquanto a outra aparece */
  document.querySelectorAll('.paginas').forEach(function (bloco) {
    var trilho = bloco.querySelector('.trilho');
    var paginas = trilho.children;
    var ant = bloco.querySelector('.ant'), prox = bloco.querySelector('.prox');
    var atual = 0;
    var pontos = document.createElement('div');
    pontos.className = 'pontos';
    Array.prototype.forEach.call(paginas, function (p, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Página ' + (i + 1));
      b.addEventListener('click', function () { irPara(i); });
      pontos.appendChild(b);
    });
    bloco.appendChild(pontos);
    function irPara(n) {
      atual = Math.max(0, Math.min(paginas.length - 1, n));
      Array.prototype.forEach.call(paginas, function (p, i) {
        p.classList.toggle('ativa', i === atual);
        p.setAttribute('aria-hidden', String(i !== atual));
      });
      ant.disabled = atual === 0;
      prox.disabled = atual === paginas.length - 1;
      Array.prototype.forEach.call(pontos.children, function (b, i) { b.setAttribute('aria-current', String(i === atual)); });
    }
    ant.addEventListener('click', function () { irPara(atual - 1); });
    prox.addEventListener('click', function () { irPara(atual + 1); });
    trilho.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowRight') { ev.preventDefault(); irPara(atual + 1); }
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); irPara(atual - 1); }
    });
    // Arrastar para o lado no celular
    var inicioX = null;
    trilho.addEventListener('touchstart', function (ev) { inicioX = ev.touches[0].clientX; }, { passive: true });
    trilho.addEventListener('touchend', function (ev) {
      if (inicioX === null) { return; }
      var dx = ev.changedTouches[0].clientX - inicioX;
      inicioX = null;
      if (Math.abs(dx) > 40) { irPara(atual + (dx < 0 ? 1 : -1)); }
    }, { passive: true });
    irPara(0);
  });

  /* Houses: informações das casas escondidas até a pessoa escolher uma no índice;
     enquanto isso, a vitrine reveza as fotos das casas a cada 4 segundos */
  var vitrine = document.querySelector('.vitrine');
  if (vitrine) {
    var fotosVitrine = vitrine.querySelectorAll('.vitrine-foto');
    var linksIndice = document.querySelectorAll('.indice a');
    var propriedades = document.querySelectorAll('.propriedade');
    var dica = document.querySelector('.indice-dica');
    var fotoAtual = 0, relogio = null;
    function girar() {
      fotosVitrine[fotoAtual].classList.remove('ativa');
      fotoAtual = (fotoAtual + 1) % fotosVitrine.length;
      fotosVitrine[fotoAtual].classList.add('ativa');
    }
    function tocarVitrine(ligar) {
      clearInterval(relogio);
      relogio = (ligar && !reduzir.matches) ? setInterval(girar, 4000) : null;
    }
    function mostrarCasa(id, rolar) {
      var achou = false;
      Array.prototype.forEach.call(propriedades, function (p) {
        var esta = p.id === id;
        p.hidden = !esta;
        achou = achou || esta;
      });
      Array.prototype.forEach.call(linksIndice, function (a) {
        a.setAttribute('aria-expanded', String(a.getAttribute('href') === '#' + id));
      });
      vitrine.hidden = achou;
      var outras = document.querySelector('.outras-casas');
      if (outras) {
        outras.hidden = !achou;
        Array.prototype.forEach.call(outras.querySelectorAll('li'), function (li) {
          li.hidden = li.querySelector('a').getAttribute('href') === '#' + id;
        });
      }
      if (dica) { dica.hidden = achou; }
      tocarVitrine(!achou);
      if (achou && rolar) { document.getElementById(id).scrollIntoView({ behavior: reduzir.matches ? 'auto' : 'smooth' }); }
      window.dispatchEvent(new Event('scroll')); // atualiza o texto que acende
    }
    Array.prototype.forEach.call(linksIndice, function (a) {
      a.setAttribute('aria-controls', a.getAttribute('href').slice(1));
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        var id = a.getAttribute('href').slice(1);
        var aberta = a.getAttribute('aria-expanded') === 'true';
        mostrarCasa(aberta ? '' : id, !aberta);
        try { history.replaceState(null, '', aberta ? location.pathname : '#' + id); } catch (e) { /* sem histórico */ }
      });
    });
    function pelaUrl() {
      var id = location.hash.slice(1);
      var valido = Array.prototype.some.call(propriedades, function (p) { return p.id === id; });
      mostrarCasa(valido ? id : '', valido);
    }
    window.addEventListener('hashchange', pelaUrl);
    pelaUrl();
  }

  /* Trocador de fotos abaixo da foto principal */
  document.querySelectorAll('.troca-fotos').forEach(function (bloco) {
    var principal = bloco.querySelector('.foto-principal');
    var minis = Array.prototype.slice.call(bloco.querySelectorAll('.mini'));
    var conta = bloco.querySelector('.troca-conta');
    var atual = 0, espera = null;
    function mostrar(n) {
      atual = (n + minis.length) % minis.length;
      var b = minis[atual];
      minis.forEach(function (m) { m.setAttribute('aria-current', String(m === b)); });
      conta.textContent = (atual + 1) + ' de ' + minis.length;
      b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduzir.matches ? 'auto' : 'smooth' });
      clearTimeout(espera);
      function aplicar() {
        principal.src = b.dataset.src;
        principal.width = +b.dataset.w;
        principal.height = +b.dataset.h;
        principal.alt = b.dataset.alt;
        principal.classList.remove('trocando');
      }
      if (reduzir.matches) { aplicar(); return; }
      principal.classList.add('trocando');
      espera = setTimeout(aplicar, 250);
    }
    minis.forEach(function (m, i) { m.addEventListener('click', function () { mostrar(i); }); });
    // Foto em tela cheia: um clique amplia, outro clique (ou Esc) volta
    var moldura = principal.closest('.painel-foto');
    principal.tabIndex = 0;
    principal.setAttribute('role', 'button');
    principal.setAttribute('aria-label', 'Ampliar foto');
    function ampliar(sim) {
      moldura.classList.toggle('ampliada', sim);
      document.documentElement.classList.toggle('sem-rolagem', sim);
      principal.setAttribute('aria-label', sim ? 'Fechar foto ampliada' : 'Ampliar foto');
    }
    principal.addEventListener('click', function () { ampliar(!moldura.classList.contains('ampliada')); });
    principal.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ampliar(!moldura.classList.contains('ampliada')); }
    });
    document.addEventListener('keydown', function (ev) {
      if (!moldura.classList.contains('ampliada')) { return; }
      if (ev.key === 'Escape') { ampliar(false); principal.focus(); }
      if (ev.key === 'ArrowRight') { mostrar(atual + 1); }
      if (ev.key === 'ArrowLeft') { mostrar(atual - 1); }
    });
    bloco.querySelector('.troca-ant').addEventListener('click', function () { mostrar(atual - 1); });
    bloco.querySelector('.troca-prox').addEventListener('click', function () { mostrar(atual + 1); });
    bloco.addEventListener('keydown', function (ev) {
      if (ev.target.closest('.mini, .troca-barra') === null) { return; }
      if (ev.key === 'ArrowRight') { ev.preventDefault(); mostrar(atual + 1); }
      if (ev.key === 'ArrowLeft') { ev.preventDefault(); mostrar(atual - 1); }
    });
  });

  /* Calendário do pop-up (opção E, compacto): atalhos, um mês e feriados nacionais marcados */
  function criarCalendario(form) {
    var F = window.Feriados;
    var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    var raiz = form.querySelector('.cal'), dias = raiz.querySelector('.cal-dias'), atalhos = raiz.querySelector('.cal-atalhos');
    var ini = null, fim = null, base, atalho = '';
    function hoje() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
    function mais(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
    function br(d) { return d.getDate() + ' ' + MESES[d.getMonth()].slice(0, 3); }
    function sabado(k) { var h = hoje(); return mais(h, ((6 - h.getDay() + 7) % 7) + 7 * k); }
    function marcar(a, b, nomeAtalho) {
      ini = a; fim = b; atalho = nomeAtalho || '';
      form.de.value = ini ? F.iso(ini) : '';
      form.ate.value = fim ? F.iso(fim) : '';
      if (ini) { base = new Date(ini.getFullYear(), ini.getMonth(), 1); }
      desenhar();
    }
    // Fins de semana contam a partir de hoje; os feriados acompanham o mês aberto no calendário.
    function montarAtalhos(ano, mes) {
      var ops = [['Este fim', sabado(0), mais(sabado(0), 2), false, 'Este fim de semana'],
                 ['Próximo fim', sabado(1), mais(sabado(1), 2), false, 'Próximo fim de semana']];
      var h = hoje(), vistos = {}, lista = F.doAno(ano);
      Object.keys(lista).sort().forEach(function (k) {
        var p = k.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]);
        if (d.getMonth() !== mes || d < h) { return; }
        var b = F.bloco(d), chave = F.iso(b.ini);
        if (vistos[chave]) { return; }
        vistos[chave] = true;
        ops.push([b.nome + ' · ' + d.getDate(), b.ini, b.fim, true, b.nome + ', ' + br(d)]);
      });
      atalhos.innerHTML = '';
      ops.forEach(function (o) {
        var b = document.createElement('button');
        b.type = 'button'; b.textContent = o[0]; b.setAttribute('aria-label', o[4]);
        if (o[3]) { b.className = 'fer'; }
        b.addEventListener('click', function () { marcar(o[1], o[2], o[0]); });
        atalhos.appendChild(b);
      });
    }
    function desenhar() {
      var h = hoje(), ano = base.getFullYear(), mes = base.getMonth();
      raiz.querySelector('.cal-mes').textContent = MESES[mes] + ' ' + ano;
      raiz.querySelector('.cal-ant').disabled = base <= new Date(h.getFullYear(), h.getMonth(), 1);
      dias.innerHTML = '';
      for (var v = new Date(ano, mes, 1).getDay(); v > 0; v--) { dias.appendChild(document.createElement('span')); }
      var total = new Date(ano, mes + 1, 0).getDate();
      for (var n = 1; n <= total; n++) {
        var d = new Date(ano, mes, n), b = document.createElement('button'), feriado = F.nome(d);
        b.type = 'button'; b.className = 'cal-dia'; b.textContent = n; b.disabled = d < h;
        b.setAttribute('aria-label', n + ' de ' + MESES[mes] + (feriado ? ', feriado: ' + feriado : ''));
        if (feriado) { b.classList.add('feriado'); b.title = feriado; }
        if (ini && +d === +ini) { b.classList.add('ini'); }
        if (fim && +d === +fim) { b.classList.add('fim'); }
        if (ini && fim && d > ini && d < fim) { b.classList.add('meio'); }
        if ((ini && +d === +ini) || (fim && +d === +fim)) { b.setAttribute('aria-pressed', 'true'); }
        b.addEventListener('click', escolher.bind(null, d));
        dias.appendChild(b);
      }
      montarAtalhos(ano, mes);
      atalhos.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.textContent === atalho)); });
      raiz.querySelector('.cal-resumo').textContent = !ini ? 'Toque na chegada e depois na saída, ou use um atalho.'
        : !fim ? 'Chegada ' + br(ini) + '. Agora toque na saída.'
        : 'De ' + br(ini) + ' a ' + br(fim) + ', ' + Math.round((fim - ini) / 864e5) + ' noites.';
    }
    function escolher(d) {
      if (!ini || fim || d <= ini) { marcar(d, null); } else { marcar(ini, d); }
    }
    raiz.querySelector('.cal-ant').addEventListener('click', function () { base = new Date(base.getFullYear(), base.getMonth() - 1, 1); desenhar(); });
    raiz.querySelector('.cal-prox').addEventListener('click', function () { base = new Date(base.getFullYear(), base.getMonth() + 1, 1); desenhar(); });
    return {
      limpar: function () { var h = hoje(); base = new Date(h.getFullYear(), h.getMonth(), 1); marcar(null, null); base = new Date(h.getFullYear(), h.getMonth(), 1); desenhar(); },
      hojeIso: function () { return F.iso(hoje()); }
    };
  }

  /* Pop-up de reserva: monta a mensagem e abre o WhatsApp da hospedagem.
     shortcut: sem servidor, nada é validado nem guardado do nosso lado; trocar por um formulário com back-end quando houver canal de reserva definido */
  var pedido = document.getElementById('pedido');
  if (pedido && typeof pedido.showModal === 'function') {
    var form = document.getElementById('pedido-form');
    var campoEvento = form.querySelector('.campo-evento');
    var erro = form.querySelector('.pedido-erro');
    var casaEscolhida = '', casaEm = '', capacidade = 0, tipo = 'hospedagem';
    var calendario = criarCalendario(form);
    function atualizarTipo() {
      var evento = tipo === 'evento';
      campoEvento.hidden = !evento;
      form.evento.required = evento;
      pedido.querySelector('.pedido-tipo-txt').textContent = evento ? 'Pedido de evento' : 'Reserva de hospedagem';
      pedido.querySelector('.pedido-evento-nota').hidden = !evento;
      pedido.querySelector('.pedido-enviar').textContent = evento ? 'Pedir orçamento pelo WhatsApp' : 'Enviar pelo WhatsApp';
      pedido.classList.toggle('modo-evento', evento);
    }
    // Vídeo da casa no cartão; a foto fica por baixo e aparece se o vídeo falhar ou com movimento reduzido.
    var cartaoVideo = pedido.querySelector('.pedido-foto video');
    function pararVideo() {
      cartaoVideo.pause();
      cartaoVideo.hidden = true;
      cartaoVideo.removeAttribute('src');
      cartaoVideo.load();
    }
    function mostrarVideo(src, foto) {
      pararVideo();
      if (!src || reduzir.matches) { return; }
      cartaoVideo.poster = foto;
      // WebM (menor) quando o navegador toca; senão o MP4 de reserva
      cartaoVideo.src = cartaoVideo.canPlayType('video/webm; codecs="vp9"') ? src.replace(/\.mp4$/, '.webm') : src;
      cartaoVideo.hidden = false;
      var p = cartaoVideo.play();
      if (p && p.catch) { p.catch(function () {}); }
    }
    cartaoVideo.addEventListener('error', function () { cartaoVideo.hidden = true; });
    pedido.addEventListener('close', function () { if (!pedido.open) { pararVideo(); } });
    document.querySelectorAll('.reservar').forEach(function (b) {
      b.addEventListener('click', function () {
        casaEscolhida = b.dataset.casa;
        casaEm = b.dataset.em;
        pedido.querySelector('.pedido-casa').textContent = b.dataset.nome;
        pedido.querySelector('.pedido-sub').textContent = b.dataset.sub;
        pedido.classList.toggle('sem-foto', !b.dataset.foto);
        pedido.querySelector('.pedido-foto img').src = b.dataset.foto || '';
        mostrarVideo(b.dataset.video, b.dataset.foto);
        tipo = b.dataset.tipo;
        capacidade = parseInt(b.dataset.capacidade || '0', 10);
        form.reset();
        calendario.limpar();
        erro.textContent = '';
        atualizarTipo();
        pedido.showModal();
      });
    });
    pedido.querySelector('.pedido-fechar').addEventListener('click', function () { pedido.close(); });
    pedido.addEventListener('click', function (ev) { if (ev.target === pedido) { pedido.close(); } });
    var limpar = function (t) { return String(t).replace(/[\r\n\t]+/g, ' ').trim(); };
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var nome = limpar(form.nome.value), pessoas = parseInt(form.pessoas.value, 10), evento = limpar(form.evento.value);
      var ehEvento = tipo === 'evento';
      var de = form.de.value, ate = form.ate.value;
      var br = function (d) { return d.split('-').reverse().join('/'); };
      if (!nome) { erro.textContent = 'Escreva seu nome.'; form.nome.focus(); return; }
      if (!de || !ate) { erro.textContent = de ? 'Escolha a data de saída no calendário.' : 'Escolha as datas no calendário.'; return; }
      if (de < calendario.hojeIso() || ate <= de) { erro.textContent = 'Confira as datas: a chegada não pode ter passado e a saída vem depois dela.'; return; }
      if (!(pessoas >= 1 && pessoas <= 300)) { erro.textContent = 'Informe quantas pessoas, de 1 a 300.'; form.pessoas.focus(); return; }
      if (!ehEvento && capacidade && pessoas > capacidade) { erro.textContent = casaEscolhida.charAt(0).toUpperCase() + casaEscolhida.slice(1) + ' recebe até ' + capacidade + ' pessoas na hospedagem.'; form.pessoas.focus(); return; }
      if (ehEvento && !evento) { erro.textContent = 'Conte qual é o evento.'; form.evento.focus(); return; }
      var interesse = ehEvento ? 'fazer um evento (' + evento + ') ' + casaEm : 'ficar hospedado ' + casaEm;
      var msg = 'Olá, tudo bem? Meu nome é ' + nome + ', tenho interesse em ' + interesse + ' no período de ' + br(de) + ' a ' + br(ate) +
        ', para ' + pessoas + (pessoas === 1 ? ' pessoa' : ' pessoas') + '. Teria disponibilidade?';
      var link = document.createElement('a');
      link.href = 'https://wa.me/5512988264939?text=' + encodeURIComponent(msg);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      link.remove();
      pedido.close();
    });
  }

  /* Texto que acende palavra por palavra conforme a rolagem (como no Skørd) */
  var textos = reduzir.matches ? [] : document.querySelectorAll('.pagina p, .prop-texto > p:not(.prop-para), .painel-lead');
  var grupos = [];
  Array.prototype.forEach.call(textos, function (p) {
    var nos = [], walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) { nos.push(walker.currentNode); }
    var palavras = [];
    nos.forEach(function (no) {
      var frag = document.createDocumentFragment();
      no.textContent.split(/(\s+)/).forEach(function (parte) {
        if (!parte) { return; }
        if (/^\s+$/.test(parte)) { frag.appendChild(document.createTextNode(parte)); return; }
        var s = document.createElement('span');
        s.className = 'palavra';
        s.textContent = parte;
        palavras.push(s);
        frag.appendChild(s);
      });
      no.parentNode.replaceChild(frag, no);
    });
    grupos.push({ p: p, palavras: palavras });
  });
  var acenderAgendado = false;
  function acender() {
    acenderAgendado = false;
    var vh = window.innerHeight;
    grupos.forEach(function (g) {
      var r = g.p.getBoundingClientRect();
      // começa quando o texto entra pela base da tela e fica todo aceso quando o fim dele já está à vista
      var progresso = (vh * 0.95 - r.top) / (r.height + vh * 0.1);
      var n = Math.round(Math.max(0, Math.min(1, progresso)) * g.palavras.length);
      g.palavras.forEach(function (s, i) { s.classList.toggle('acesa', i < n); });
    });
  }
  if (grupos.length) {
    window.addEventListener('scroll', function () {
      if (!acenderAgendado) { acenderAgendado = true; window.requestAnimationFrame(acender); }
    }, { passive: true });
    window.addEventListener('resize', acender);
    acender();
  }

  /* Foto que não carrega vira um aviso com a descrição dela */
  document.querySelectorAll('.trilho img').forEach(function (img) {
    function trocar() {
      var aviso = document.createElement('div');
      aviso.className = 'foto-falha';
      aviso.textContent = img.alt;
      img.replaceWith(aviso);
    }
    if (img.complete && img.naturalWidth === 0 && img.currentSrc) { trocar(); }
    else { img.addEventListener('error', trocar, { once: true }); }
  });
}());

/* Vídeos de ambiente (página Benefícios): tocam só quando aparecem na tela; com movimento reduzido fica a foto */
(function () {
  'use strict';
  var videos = document.querySelectorAll('video.ambiente');
  if (!videos.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) { return; }
  var obs = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (e.isIntersecting) { var p = e.target.play(); if (p && p.catch) { p.catch(function () {}); } } else { e.target.pause(); }
    });
  }, { threshold: 0.25 });
  videos.forEach(function (v) { obs.observe(v); });
}());

/* Logo animado da capa: encaixa o H e o "omes" na largura real da fonte e então inicia a animação */
(function () {
  'use strict';
  function iniciar(box) {
    var s = box.querySelector('svg'), t1 = box.querySelector('[data-ch=t1]'), t2 = box.querySelector('[data-ch=t2]'), sub = box.querySelector('[data-ch=sub]');
    var e1 = 94 + t1.getComputedTextLength();
    t2.setAttribute('x', e1 + 103);
    var fim = e1 + 103 + t2.getComputedTextLength(), pad = 20, vbw = fim - 14 + 2 * pad, cx = (14 + fim) / 2;
    s.setAttribute('viewBox', (14 - pad) + ' -50 ' + vbw + ' 230');
    sub.setAttribute('x', cx);
    var esc = s.getBoundingClientRect().width / vbw;
    s.style.setProperty('--kx', (cx - 141) + 'px');
    s.style.setProperty('--hx', (e1 + 60 - 110) + 'px');
    s.style.setProperty('--mx', (cx - 237) + 'px');
    s.style.setProperty('--sw0', (2.4 * esc) + 'px');
    s.style.setProperty('--sw1', (4 * esc) + 'px');
    if (s.getAnimations) { s.getAnimations({ subtree: true }).forEach(function (a) { a.currentTime = 0; a.play(); }); }
    box.classList.add('pronto');
  }
  var caixas = document.querySelectorAll('.ch-logo-anim');
  if (!caixas.length) { return; }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(function () { caixas.forEach(iniciar); });
}());

/* Slides da página Benefícios: troca a cada 4 s; os pontos escolhem a foto; sem troca automática com movimento reduzido */
(function () {
  'use strict';
  document.querySelectorAll('.ben-slides').forEach(function (box) {
    var fotos = box.querySelectorAll('img'), pontos = box.querySelectorAll('.ben-pontos button'), i = 0, timer = null;
    function ir(n) {
      fotos[i].classList.remove('ativa'); pontos[i].removeAttribute('aria-current');
      i = (n + fotos.length) % fotos.length;
      fotos[i].loading = 'eager';
      fotos[i].classList.add('ativa'); pontos[i].setAttribute('aria-current', 'true');
    }
    function iniciar() { if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) { timer = setInterval(function () { ir(i + 1); }, 4000); } }
    pontos.forEach(function (p, n) { p.addEventListener('click', function () { clearInterval(timer); ir(n); iniciar(); }); });
    iniciar();
  });
}());

/* Ida e volta entre a casa e a página de benefícios: o link leva ?voltar=<casa> e o botão traz de volta ao pedido dela */
(function () {
  var casas = ['casa-do-bosque', 'casa-do-lago', 'recanto-do-sabia'];
  var busca = new URLSearchParams(window.location.search);
  var voltar = busca.get('voltar');
  var botao = document.getElementById('voltar-reserva');
  if (botao && casas.indexOf(voltar) !== -1) {
    botao.href = 'casas.html?reservar=' + voltar + '#' + voltar;
    botao.hidden = false;
    document.body.classList.add('com-voltar');
  }
  var reservar = busca.get('reservar');
  var alvo = casas.indexOf(reservar) !== -1 && document.getElementById(reservar);
  if (!alvo) { return; }
  var aba = document.querySelector('[role="tab"][aria-controls="' + reservar + '"]');
  if (aba) { aba.click(); }
  alvo.scrollIntoView();
  var b = alvo.querySelector('.reservar');
  if (b) { b.click(); }
  history.replaceState(null, '', window.location.pathname + '#' + reservar);
}());
