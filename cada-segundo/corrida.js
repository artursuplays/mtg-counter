// Controle de corrida: árvore de luzes, tempo de reação, marcos e fim.
// Regra local: a árvore só desce depois que o jogador toca o acelerador.

const _F = typeof module !== 'undefined' ? require('./fisica.js') : window;
const ROLLOUT = 0.178;  // ~7 polegadas: carro sai do feixe de stage
const AMBAR = 0.5;      // árvore sportsman: 3 âmbares a cada 0,5 s

function novaCorrida(p) {
  return { s: _F.novoEstado(p), fase: 'alinhado', tArvore: null, tVerde: null,
    tSaida: null, rt: null, queimou: false, marcos: {}, fim: null };
}

function luzes(c) {
  if (c.tArvore === null) return 0;
  const dt = c.s.t - c.tArvore;
  return dt < 0 ? 0 : Math.min(4, 1 + Math.floor(dt / AMBAR)); // 1..3 âmbar, 4 verde
}

function avancar(c, e, p) {
  const s = c.s;
  if (c.fase === 'alinhado' && e.tps > 0) {
    c.fase = 'arvore'; c.tArvore = s.t; c.tVerde = s.t + 3 * AMBAR;
  }
  _F.passo(s, e, p);
  if (c.tSaida === null && s.x >= ROLLOUT) {
    c.tSaida = s.t;
    c.rt = c.tVerde === null ? -Infinity : s.t - c.tVerde;
    c.queimou = c.rt < 0;
    c.fase = 'correndo';
  }
  if (c.tSaida !== null) {
    const d = s.x - ROLLOUT;
    for (const [nome, m] of Object.entries(_F.MARCOS)) {
      if (!(nome in c.marcos) && d >= m) c.marcos[nome] = { t: s.t - c.tSaida, v: s.v * 3.6 };
    }
    const chegada = Object.keys(_F.MARCOS).at(-1);
    if (chegada in c.marcos && !c.fim) { c.fim = 'chegou'; c.fase = 'fim'; }
  }
  if (s.capotou && !c.fim) { c.fim = 'capotou'; c.fase = 'fim'; }
  return c;
}

if (typeof module !== 'undefined') module.exports = { novaCorrida, avancar, luzes, ROLLOUT, AMBAR };
