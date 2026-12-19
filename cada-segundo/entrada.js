// Entrada: teclado e touch. Sem pedal de embreagem: soltar o freio de mão é a largada.
const Entrada = (() => {
  const st = { dial: 0, freio: 0, teclaAcel: false, teclaFreio: false, freioMao: true, pedidos: [] };
  const $ = id => document.getElementById(id);

  // Teclas do jogo nunca chegam à página: sem isto, Espaço e setas rolam a tela
  // (inclusive na repetição de tecla segurada) e acionam o botão/slider com foco.
  const TECLAS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyS', 'KeyE', 'KeyQ', 'KeyR']);
  const doJogo = e => {
    if (!TECLAS.has(e.code) || e.target.matches?.('input[type=number], input[type=text], textarea')) return false;
    e.preventDefault();
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    return true;
  };

  addEventListener('keydown', e => {
    if (!doJogo(e) || e.repeat) return;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') st.teclaAcel = true;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') st.teclaFreio = true;
    if (e.code === 'Space') { st.freioMao = true; $('mao').classList.add('ativo'); }
    if (e.code === 'KeyE') st.pedidos.push(+1);
    if (e.code === 'KeyQ') st.pedidos.push(-1);
    if (e.code === 'KeyR') st.pedidos.push('reset');
  });
  addEventListener('keyup', e => {
    if (!doJogo(e)) return;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') st.teclaAcel = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') st.teclaFreio = false;
    if (e.code === 'Space') { st.freioMao = false; $('mao').classList.remove('ativo'); }
  });

  function ligarTouch() {
    $('dial').addEventListener('input', e => st.dial = e.target.value / 100);
    $('freio').addEventListener('input', e => st.freio = e.target.value / 100);
    const mao = $('mao');
    mao.addEventListener('pointerdown', e => { st.freioMao = true; mao.classList.add('ativo'); e.preventDefault(); });
    const soltar = () => { st.freioMao = false; mao.classList.remove('ativo'); };
    mao.addEventListener('pointerup', soltar); mao.addEventListener('pointercancel', soltar);
    $('sobe').addEventListener('pointerdown', () => st.pedidos.push(+1));
    $('desce').addEventListener('pointerdown', () => st.pedidos.push(-1));
    $('reset').addEventListener('click', () => st.pedidos.push('reset'));
  }

  function ler() {
    return {
      tps: st.teclaAcel ? 1 : st.dial,
      freio: st.teclaFreio ? 1 : st.freio,
      freioMao: st.freioMao,
      embreagemComando: st.freioMao ? 0 : 1,
    };
  }
  return { st, ler, ligarTouch, pedidos: () => st.pedidos.splice(0) };
})();
