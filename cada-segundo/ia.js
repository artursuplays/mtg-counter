// IA de largada do rival: primeira IA do jogo, de propósito simples.
// Espera a árvore do jogador, segura o 2-step (P-11) com o freio de mão,
// solta no verde + reação sorteada entre P-40 e P-41, vai a 100% e troca sozinha em P-42.
const _R = typeof module !== 'undefined' ? require('./fisica.js') : window;

// A reação na tela é medida quando o carro sai do feixe (rollout), não quando solta o freio.
// Por isso a IA simula a própria largada e solta antes, descontando o tempo até o feixe.
function tempoAteFeixe(p) {
  const s = _R.novoEstado(p), rollout = typeof ROLLOUT !== 'undefined' ? ROLLOUT : 0.178;
  const preso = { tps: 1, freio: 0, freioMao: true, embreagemComando: 0 }, solto = { tps: 1, freio: 0, freioMao: false, embreagemComando: 1 };
  for (let i = 0; i < 1500; i++) _R.passo(s, preso, p);   // 1,5 s segurando o 2-step
  const t0 = s.t;
  while (s.x < rollout && s.t - t0 < 3) _R.passo(s, solto, p);
  return s.t - t0;
}
function novaIA(p) {
  const rt = p.iaRtMin + Math.random() * (p.iaRtMax - p.iaRtMin);
  return { rt, solta: rt - tempoAteFeixe(p) }; // negativo = solta antes do verde, como piloto que antecipa
}

// copia a árvore do jogador para a corrida do rival (mesmo relógio: os dois começam em t = 0)
function sincronizarArvore(cRival, cJog) {
  if (cJog.tArvore !== null && cRival.tArvore === null) {
    cRival.tArvore = cJog.tArvore; cRival.tVerde = cJog.tVerde; cRival.fase = 'arvore';
  }
}

function entradaIA(ia, c, p) {
  const s = c.s;
  if (c.tVerde === null) return { tps: 0, freio: 0, freioMao: true, embreagemComando: 0 };
  const solta = s.t >= c.tVerde + ia.solta;
  // troca pelo giro que vem das rodas: o do motor dispara com a embreagem patinando e subiria todas as marchas
  const giroRodas = s.ww * p.marchas[s.marcha - 1] * p.diferencial * _R.RPM;
  if (solta && s.t >= s.trocandoAte && s.marcha < p.marchas.length && giroRodas >= p.iaGiroTroca) _R.trocar(s, p, +1);
  return { tps: 1, freio: 0, freioMao: !solta, embreagemComando: solta ? 1 : 0 };
}

if (typeof module !== 'undefined') module.exports = { novaIA, sincronizarArvore, entradaIA };
