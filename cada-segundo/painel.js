// Painel dev: cada parâmetro com ID, unidade e descrição. Gerado de PARAMS (carros.js).
// "Mexe no P-12" = linha P-12 desta tabela. Itens ESCONDIDOS só aparecem com ?segredo na URL.
function montarPainel(el, p, aoMudar, titulo = '', ia = false) {
  const segredo = location.search.includes('segredo');
  const linhas = PARAMS.filter(r => (segredo || r[8] !== 'ESCONDIDO') && (ia || r[8] !== 'IA'));
  el.innerHTML = (titulo ? `<h3>${titulo}</h3>` : '') + '<table><thead><tr><th>ID</th><th>Parâmetro</th><th>Valor</th><th>Un.</th><th>Nota</th></tr></thead><tbody></tbody></table>'
    + '<button class="exportar">Copiar JSON</button>';
  const tb = el.querySelector('tbody');
  for (const [id, chave, nome, , un, min, max, passo, nota] of linhas) {
    const tr = document.createElement('tr');
    const v = p[chave];
    let campo;
    if (un === 'bool') campo = `<input type="checkbox" ${v ? 'checked' : ''}>`;
    else if (un === 'enum') campo = `<select><option ${v === 'dianteira' ? 'selected' : ''}>dianteira</option><option ${v === 'traseira' ? 'selected' : ''}>traseira</option></select>`;
    else if (un === 'lista') campo = `<input type="text" value="${v.join(', ')}" size="22">`;
    else campo = `<input type="number" value="${v}" min="${min}" max="${max}" step="${passo}">`;
    tr.innerHTML = `<td>${id}</td><td>${nome}</td><td>${campo}</td><td>${un}</td><td>${nota}</td>`;
    const inp = tr.querySelector('input,select');
    inp.addEventListener('change', () => {
      if (un === 'bool') p[chave] = inp.checked;
      else if (un === 'enum') p[chave] = inp.value;
      else if (un === 'lista') p[chave] = inp.value.split(',').map(Number).filter(n => n > 0);
      else p[chave] = Number(inp.value);
      aoMudar(id, chave, p[chave]);
    });
    tb.appendChild(tr);
  }
  el.querySelector('.exportar').onclick = () => navigator.clipboard?.writeText(JSON.stringify(p, null, 1));
}
