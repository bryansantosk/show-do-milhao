const tbody = document.getElementById('tbody');
const btnLimpar = document.getElementById('limpar');

function moeda(v){
  return v.toLocaleString('pt-BR', {style:'currency', currency:'BRL'});
}
function formatDate(iso){
  const d = new Date(iso);
  return d.toLocaleString('pt-BR');
}

function carregar(){
  const key = 'show_milhao_ranking';
  const lista = JSON.parse(localStorage.getItem(key) || '[]');

  // ordena: dinheiro desc -> acertos desc -> tempo asc
  lista.sort((a,b)=>{
    if (b.dinheiro !== a.dinheiro) return b.dinheiro - a.dinheiro;
    if (b.acertos !== a.acertos)   return b.acertos - a.acertos;
    return a.tempo - b.tempo;
  });

  tbody.innerHTML = '';
  lista.forEach((r, idx)=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${idx+1}</td>
      <td>${r.nome}</td>
      <td>${r.acertos}</td>
      <td>${r.tempo}s</td>
      <td>${moeda(r.dinheiro)}</td>
      <td>${formatDate(r.dataISO)}</td>
    `;
    tbody.appendChild(tr);
  });

  // mostra último resultado no topo da página (se quiser, dá pra exibir um toast, mas mantendo simples)
  const ultimo = sessionStorage.getItem('ultimo_resultado');
  if (ultimo) {
    console.log('Última partida:', JSON.parse(ultimo));
    sessionStorage.removeItem('ultimo_resultado');
  }
}

btnLimpar.addEventListener('click', ()=>{
  if (confirm('Tem certeza que deseja limpar todo o ranking?')) {
    localStorage.removeItem('show_milhao_ranking');
    carregar();
  }
});

carregar();
