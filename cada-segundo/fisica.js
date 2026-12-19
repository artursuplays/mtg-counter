// Cada Segundo — núcleo de física. Sem DOM: roda no navegador e no Node (testes).
// Unidades SI: m, kg, s, N, N·m, rad/s. Passo fixo de 1 ms.

const G = 9.81, RHO = 1.2, DT = 0.001;
const RPM = 60 / (2 * Math.PI);

function lerp(tab, x) {
  // tabela [[x, y], ...] ordenada; fora da faixa, satura
  if (x <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) {
    if (x <= tab[i][0]) {
      const [x0, y0] = tab[i - 1], [x1, y1] = tab[i];
      return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
    }
  }
  return tab[tab.length - 1][1];
}

// Força do pneu pela patinação: sobe linear até o pico e cai para o atrito de deslize.
function forcaPneu(slip, N, p) {
  const s = Math.abs(slip), pico = p.slipPico;
  const mu = s <= pico ? p.mu * s / pico
    : p.mu * p.muDeslize + (p.mu - p.mu * p.muDeslize) * Math.exp(-(s - pico) * 8);
  return Math.sign(slip) * mu * N;
}

function novoEstado(p) {
  return {
    t: 0, x: 0, v: 0,
    we: p.marchaLenta / RPM,   // motor
    ww: 0,                     // rodas de tração
    marcha: 1, boost: 0,
    embreagem: 0,              // 0 solta … 1 acoplada
    trocandoAte: -1, travada: false,
    theta: 0, omegaTheta: 0,   // ângulo de empinada e sua velocidade
    capotou: false, fTrac: 0, nTrac: 0, slip: 0, corteGiro: false,
  };
}

// entrada: { tps 0..1, freio 0..1, freioMao bool, embreagemComando 0..1 }
function passo(s, e, p) {
  const rel = p.marchas[s.marcha - 1] * p.diferencial;
  const rpm = s.we * RPM;

  // turbo: alvo depende de giro e acelerador; enche com constante de tempo
  const fGiro = Math.min(1, Math.max(0, (rpm - p.turboInicio) / (p.turboCheio - p.turboInicio)));
  const alvo = e.tps * fGiro;
  s.boost += (alvo - s.boost) * DT / p.turboTau;

  // corte de giro: limitador e 2-step (freio de mão puxado)
  const limite = (p.doisStep && e.freioMao) ? p.giroLargada : p.giroMax;
  s.corteGiro = rpm >= limite;
  const tBase = lerp(p.curvaTorque, rpm) * p.multTorque;
  const tMotor = s.corteGiro ? 0 : tBase * e.tps * (p.fracaoAspirado + (1 - p.fracaoAspirado) * s.boost);
  const tAtrito = p.atritoMotor * (0.3 + rpm / p.giroMax);

  // embreagem: segue o comando com rampa (largada e troca)
  const cmd = s.t < s.trocandoAte ? 0 : e.embreagemComando;
  const rampa = DT / p.tempoEmbreagem;
  s.embreagem += Math.max(-rampa * 4, Math.min(rampa, cmd - s.embreagem));
  const tEmbMax = p.capEmbreagem * s.embreagem;

  // carga vertical por eixo (com empinada, dianteira zera)
  const a = s.aUlt || 0;
  const transf = p.massa * a * p.alturaCG / p.entreEixos;
  let nTras = p.massa * G * p.fracaoTraseira + transf;
  let nDiant = p.massa * G * (1 - p.fracaoTraseira) - transf;
  if (s.theta > 0 || nDiant < 0) { nTras = p.massa * G; nDiant = 0; }
  const nTrac = p.tracao === 'traseira' ? nTras : nDiant;

  const vRef = Math.max(Math.abs(s.v), p.slipVRef);
  s.slip = (s.ww * p.raioPneu - s.v) / vRef;
  const fTrac = forcaPneu(s.slip, nTrac, p);

  const tFreioMao = e.freioMao ? 1e5 : 0;
  const tFreio = e.freio * p.torqueFreio + tFreioMao;

  const jRoda = p.inerciaRodas;
  const diff = s.we - s.ww * rel;
  const tCarga = fTrac * p.raioPneu;

  // acoplada se a diferença é pequena e o torque cabe na embreagem
  const jRigida = p.inerciaMotor * rel * rel + jRoda;
  let wwDot, weDot;
  const tentaTravar = Math.abs(diff) < 2 && s.embreagem > 0.999;
  if (tentaTravar) {
    wwDot = ((tMotor - tAtrito) * rel * p.eficiencia - tCarga) / jRigida;
    const tTransmitido = (tMotor - tAtrito) - p.inerciaMotor * wwDot * rel;
    if (Math.abs(tTransmitido) <= tEmbMax) {
      s.travada = true;
      weDot = wwDot * rel;
    } else s.travada = false;
  } else s.travada = false;
  if (!s.travada) {
    const tEmb = Math.sign(diff) * tEmbMax;
    weDot = (tMotor - tAtrito - tEmb) / p.inerciaMotor;
    wwDot = (tEmb * rel * p.eficiencia - tCarga) / jRoda;
  }
  // freio só desacelera; trava a roda em zero
  s.we = Math.max(p.marchaLenta / RPM * 0.6, s.we + weDot * DT);
  if (s.travada) s.we = (s.ww + wwDot * DT) * rel;
  s.ww += wwDot * DT;
  if (tFreio > 0) {
    const dw = tFreio / jRoda * DT;
    s.ww = Math.abs(s.ww) <= dw ? 0 : s.ww - Math.sign(s.ww) * dw;
  }
  if (s.travada) s.we = Math.max(s.we, s.ww * rel);
  // embreagem patinando cruzou o sincronismo neste passo: acopla (evita oscilar em volta do zero)
  else if (s.embreagem > 0.999 && Math.sign(s.we - s.ww * rel) !== Math.sign(diff)) {
    const wComum = (p.inerciaMotor * rel * s.we + jRoda * s.ww) / jRigida; // conserva momento
    s.ww = wComum; s.we = wComum * rel;
  }

  // carro: tração − arrasto − rolamento; com freio de mão o carro não sai
  const fAero = 0.5 * RHO * p.cd * p.area * s.v * s.v;
  const fRol = p.rolamento * p.massa * G * (s.v > 0.01 ? 1 : 0);
  let acc = (fTrac - fAero - fRol) / p.massa;
  if (e.freioMao && s.v <= 0.01 && acc > 0) acc = Math.min(acc, 0) ;
  s.v = Math.max(0, s.v + acc * DT);
  s.x += s.v * DT;
  s.aUlt = acc;

  // empinada: torque em torno do eixo traseiro (só tração traseira levanta a frente)
  if (p.tracao === 'traseira') {
    const braco = p.entreEixos * (1 - p.fracaoTraseira);
    const iPitch = p.massa * (p.alturaCG ** 2 + braco ** 2) * 1.2;
    const tPitch = fTrac * p.alturaCG - p.massa * G * braco * Math.cos(s.theta);
    if (s.theta > 0 || tPitch > 0) {
      s.omegaTheta += tPitch / iPitch * DT;
      s.theta += s.omegaTheta * DT;
      const teto = p.wheelieBar ? p.wheelieBarAngulo : Infinity;
      if (s.theta >= teto) { s.theta = teto; s.omegaTheta = Math.min(0, s.omegaTheta); }
      if (s.theta <= 0) { s.theta = 0; s.omegaTheta = 0; }
      if (s.theta > p.anguloCapota) s.capotou = true;
    }
  }
  s.fTrac = fTrac; s.nTrac = nTrac; s.t += DT;
  return s;
}

function trocar(s, p, delta) {
  const nova = s.marcha + delta;
  if (nova < 1 || nova > p.marchas.length) return false;
  s.marcha = nova;
  s.trocandoAte = s.t + p.tempoTroca;
  s.embreagem = 0; s.travada = false;
  return true;
}

// Cronometragem de arrancada: RT e ET a partir do feixe de stage (rollout).
// Pista total: 5 milhas (1 mi = 1609,344 m). O último marco é a chegada.
const MI = 1609.344;
const MARCOS = { '60ft': 18.288, '1/8': MI / 8, '1/4': MI / 4, '1/2': MI / 2,
  '1 mi': MI, '2 mi': 2 * MI, '3 mi': 3 * MI, '4 mi': 4 * MI, '5 mi': 5 * MI };

if (typeof window !== 'undefined') Object.assign(window, { MARCOS, DT, RPM });
if (typeof module !== 'undefined') module.exports = { passo, novoEstado, trocar, MARCOS, DT, RPM, lerp };
