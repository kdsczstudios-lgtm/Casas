/* Cookies: o aviso aparece ao rolar (na página inicial, depois do vídeo) e o Google Analytics só carrega com o aceite */
(function () {
  var GA_ID = ''; // shortcut: vazio deixa o Analytics desligado; colocar aqui o ID "G-…" da propriedade GA4
  var CHAVE = 'ch-cookies';
  function ler() { try { return localStorage.getItem(CHAVE); } catch (e) { return null; } }
  function gravar(v) { try { localStorage.setItem(CHAVE, v); } catch (e) { /* sem armazenamento */ } }
  var idValido = /^G-[A-Z0-9]+$/.test(GA_ID);
  function carregarGA() {
    if (!idValido) { return; }
    window['ga-disable-' + GA_ID] = false;
    if (window.gtag) { return; }
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }
  function desligarGA() {
    if (idValido) { window['ga-disable-' + GA_ID] = true; }
    var dominio = location.hostname.split('.').slice(-2).join('.');
    document.cookie.split(';').forEach(function (c) {
      var nome = c.split('=')[0].trim();
      if (/^_ga/.test(nome)) {
        ['', '; domain=' + location.hostname, '; domain=.' + dominio].forEach(function (d) {
          document.cookie = nome + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
        });
      }
    });
  }

  var aviso = document.createElement('section');
  aviso.className = 'cookies';
  aviso.setAttribute('aria-labelledby', 'cookies-titulo');
  aviso.hidden = true;
  aviso.innerHTML = '<h2 id="cookies-titulo" class="cookies-titulo">Cookies</h2>' +
    '<p>Usamos cookies do Google Analytics para entender, de forma agregada, como o site é visitado. Eles só são ativados se você aceitar. <a href="privacidade.html#cookies">Saiba mais</a></p>' +
    '<div class="cookies-acoes"><button type="button" class="cookies-aceitar">Aceitar</button><button type="button" class="cookies-recusar">Recusar</button></div>';
  document.body.appendChild(aviso);
  function fechar(v) {
    gravar(v);
    aviso.hidden = true;
    if (v === 'aceito') { carregarGA(); } else { desligarGA(); }
  }
  aviso.querySelector('.cookies-aceitar').addEventListener('click', function () { fechar('aceito'); });
  aviso.querySelector('.cookies-recusar').addEventListener('click', function () { fechar('recusado'); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-cookies]'), function (b) {
    b.addEventListener('click', function () { aviso.hidden = false; aviso.querySelector('button').focus(); });
  });

  var escolha = ler();
  if (escolha === 'aceito') { carregarGA(); }
  if (escolha) { return; }
  var hero = document.querySelector('.hero');
  function aoRolar() {
    var limite = hero ? hero.offsetHeight * 0.6 : 80;
    if (window.scrollY > limite) {
      aviso.hidden = false;
      window.removeEventListener('scroll', aoRolar);
    }
  }
  window.addEventListener('scroll', aoRolar, { passive: true });
  aoRolar();
}());
