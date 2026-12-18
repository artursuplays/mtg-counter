// Parâmetros numerados. A tabela do painel sai daqui, então nunca diverge do código.
// Valores do carro de teste são aproximados: os marcados "verificar" esperam fonte.

const PARAMS = [
  // Motor
  ['P-01', 'multTorque', 'Multiplicador de torque', 1, 'x', 0.2, 25, 0.1, 'Escala a curva inteira; 20x ≈ 3.000 cv'],
  ['P-02', 'giroMax', 'Corte de giro (limitador)', 6200, 'rpm', 3000, 10000, 100, 'verificar'],
  ['P-03', 'marchaLenta', 'Marcha lenta', 850, 'rpm', 500, 1500, 50, ''],
  ['P-04', 'inerciaMotor', 'Inércia do motor + volante', 0.12, 'kg·m²', 0.03, 1, 0.01, 'Menor = sobe giro mais rápido'],
  ['P-05', 'atritoMotor', 'Atrito interno do motor', 18, 'N·m', 0, 80, 1, ''],
  // Turbo
  ['P-06', 'fracaoAspirado', 'Torque sem pressão (fração)', 0.55, '0–1', 0.2, 1, 0.01, '1 = motor aspirado'],
  ['P-07', 'turboInicio', 'Giro onde o turbo começa a encher', 1300, 'rpm', 500, 8000, 50, ''],
  ['P-08', 'turboCheio', 'Giro de pressão total', 2200, 'rpm', 600, 9000, 50, ''],
  ['P-09', 'turboTau', 'Tempo de enchimento (lag)', 0.35, 's', 0.05, 3, 0.05, ''],
  // Largada
  ['P-10', 'doisStep', '2-step ligado', true, 'bool', 0, 1, 1, 'Freio de mão + 100% segura o giro de largada'],
  ['P-11', 'giroLargada', 'Giro do 2-step', 3200, 'rpm', 1500, 8000, 100, ''],
  ['P-12', 'tempoEmbreagem', 'Tempo de acoplamento da embreagem', 0.18, 's', 0.02, 1.5, 0.01, 'Largada e troca'],
  ['P-13', 'capEmbreagem', 'Torque máximo da embreagem', 420, 'N·m', 100, 6000, 10, ''],
  ['P-14', 'tempoTroca', 'Tempo de troca de marcha', 0.22, 's', 0.03, 1, 0.01, ''],
  // Transmissão
  ['P-15', 'marchas', 'Relações de marcha', [3.769, 1.955, 1.281, 0.927, 0.740], 'lista', 0, 0, 0, 'verificar (MQ200)'],
  ['P-16', 'diferencial', 'Relação do diferencial', 4.167, ':1', 2, 6, 0.01, 'verificar'],
  ['P-17', 'eficiencia', 'Eficiência da transmissão', 0.9, '0–1', 0.6, 1, 0.01, ''],
  ['P-18', 'inerciaRodas', 'Inércia das rodas de tração', 1.6, 'kg·m²', 0.3, 6, 0.1, ''],
  // Chassi
  ['P-19', 'massa', 'Massa com piloto', 1080, 'kg', 400, 3000, 10, 'verificar'],
  ['P-20', 'tracao', 'Tração', 'dianteira', 'enum', 0, 0, 0, 'dianteira | traseira'],
  ['P-21', 'fracaoTraseira', 'Peso no eixo traseiro', 0.38, '0–1', 0.2, 0.8, 0.01, ''],
  ['P-22', 'alturaCG', 'Altura do centro de gravidade', 0.52, 'm', 0.2, 1, 0.01, 'Mais alto = mais transferência'],
  ['P-23', 'entreEixos', 'Entre-eixos', 2.42, 'm', 1.8, 3.5, 0.01, ''],
  ['P-24', 'anguloCapota', 'Ângulo de capotar', 0.9, 'rad', 0.2, 1.4, 0.05, ''],
  // Pneu
  ['P-25', 'raioPneu', 'Raio do pneu', 0.29, 'm', 0.2, 0.45, 0.005, '185/60 R15'],
  ['P-26', 'mu', 'Aderência de pico', 1.0, 'µ', 0.4, 3, 0.05, 'Slick de drag ≈ 2+'],
  ['P-27', 'muDeslize', 'Aderência patinando (fração do pico)', 0.75, '0–1', 0.3, 1, 0.01, ''],
  ['P-28', 'slipPico', 'Patinação do pico', 0.12, '0–1', 0.03, 0.4, 0.01, ''],
  ['P-29', 'slipVRef', 'Velocidade de referência da patinação', 3, 'm/s', 0.5, 10, 0.5, 'Estabilidade numérica'],
  // Aero e freio
  ['P-30', 'cd', 'Coeficiente de arrasto', 0.32, 'Cd', 0.15, 1, 0.01, ''],
  ['P-31', 'area', 'Área frontal', 2.07, 'm²', 1, 4, 0.01, ''],
  ['P-32', 'rolamento', 'Resistência de rolamento', 0.013, 'Crr', 0, 0.05, 0.001, ''],
  ['P-33', 'torqueFreio', 'Torque de freio', 3000, 'N·m', 500, 10000, 100, ''],
  // Escondido (segredo para a comunidade): fica fora do painel padrão
  ['P-90', 'wheelieBar', 'Wheelie bar', false, 'bool', 0, 1, 1, 'ESCONDIDO'],
  ['P-91', 'wheelieBarAngulo', 'Ângulo máximo com wheelie bar', 0.04, 'rad', 0, 0.3, 0.01, 'ESCONDIDO'],
];

// curva de torque do motor com pressão total (rpm, N·m) — 1.0 TSI, verificar
const CURVA_UP_TSI = [[800, 70], [1500, 165], [4000, 165], [5000, 150], [6000, 120], [6500, 95]];

function carroBase() {
  const p = { curvaTorque: CURVA_UP_TSI.map(r => r.slice()) };
  for (const [, chave, , valor] of PARAMS) p[chave] = Array.isArray(valor) ? valor.slice() : valor;
  return p;
}

// Variante de teste com tração traseira e slick (caso da empinada)
function carroTraseiro3000() {
  return Object.assign(carroBase(), {
    multTorque: 20, tracao: 'traseira', fracaoTraseira: 0.6, mu: 2.6,
    capEmbreagem: 5000, alturaCG: 0.55, diferencial: 3.2,
  });
}

if (typeof module !== 'undefined') module.exports = { PARAMS, carroBase, carroTraseiro3000 };
