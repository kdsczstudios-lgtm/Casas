/* Feriados nacionais do Brasil, calculados para qualquer ano.
   Os móveis seguem a Páscoa (algoritmo de Meeus/Jones/Butcher). */
(function (raiz) {
  'use strict';
  function pascoa(ano) {
    var a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4,
        f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
        i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
        mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(ano, mes - 1, dia);
  }
  function mais(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  var cache = {};
  // devolve { 'AAAA-MM-DD': 'Nome' } para o ano
  function doAno(ano) {
    if (cache[ano]) { return cache[ano]; }
    var p = pascoa(ano), f = {};
    [[0, 1, 'Ano Novo'], [3, 21, 'Tiradentes'], [4, 1, 'Dia do Trabalho'], [8, 7, 'Independência'],
     [9, 12, 'Nossa Senhora Aparecida'], [10, 2, 'Finados'], [10, 15, 'Proclamação da República'],
     [10, 20, 'Consciência Negra'], [11, 25, 'Natal']].forEach(function (x) { f[iso(new Date(ano, x[0], x[1]))] = x[2]; });
    f[iso(mais(p, -48))] = 'Carnaval';
    f[iso(mais(p, -47))] = 'Carnaval';
    f[iso(mais(p, -2))] = 'Sexta-feira Santa';
    f[iso(mais(p, 60))] = 'Corpus Christi';
    cache[ano] = f;
    return f;
  }
  function nome(d) { return doAno(d.getFullYear())[iso(d)] || ''; }
  function folga(d) { return d.getDay() === 0 || d.getDay() === 6 || !!nome(d); }
  // feriado prolongado: junta o feriado com fins de semana e feriados colados; saída no dia seguinte ao fim
  function bloco(d) {
    var ini = d, fim = d;
    while (folga(mais(ini, -1))) { ini = mais(ini, -1); }
    while (folga(mais(fim, 1))) { fim = mais(fim, 1); }
    return { ini: ini, fim: mais(fim, 1), nome: nome(d) };
  }
  // próximos feriados a partir de 'desde', sem repetir o mesmo bloco (ex.: os dois dias de Carnaval)
  function proximos(desde, qtd) {
    var lista = [], vistos = {}, ano = desde.getFullYear();
    while (lista.length < qtd && ano <= desde.getFullYear() + 2) {
      Object.keys(doAno(ano)).sort().forEach(function (k) {
        var p = k.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]);
        if (d < desde || lista.length >= qtd) { return; }
        var b = bloco(d), chave = iso(b.ini);
        if (vistos[chave]) { return; }
        vistos[chave] = true;
        lista.push(b);
      });
      ano++;
    }
    return lista;
  }
  var api = { pascoa: pascoa, doAno: doAno, nome: nome, bloco: bloco, proximos: proximos, iso: iso };
  if (typeof module !== 'undefined') { module.exports = api; } else { raiz.Feriados = api; }
}(this));
