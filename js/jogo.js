/* --------------
   SHOW DO MILHÃO
   Lógica do jogo (compatível com window.perguntas.{facil,media,dificil})
   -------------- */

// ===== Configs =====
const TOTAL_PERGUNTAS = 15;        // 5 fáceis + 5 médias + 5 difíceis
const TEMPO_POR_PERGUNTA = 30;     // 30s
const PREMIO_TOTAL = 1000000;      // R$ 1.000.000
const PREMIO_POR_PERGUNTA = PREMIO_TOTAL / TOTAL_PERGUNTAS;

// ===== Elementos =====
const nomeJogadorEl = document.getElementById('nomeJogador') || { textContent:'' };
const numPergEl     = document.getElementById('numPergunta')  || { textContent:'' };
const acertosEl     = document.getElementById('acertos')       || { textContent:'' };
const premioEl      = document.getElementById('premioAtual')   || { textContent:'' };

const enunciadoEl   = document.getElementById('enunciado')     || { textContent:'' };
const btnA          = document.getElementById('btnA');
const btnB          = document.getElementById('btnB');
const btnC          = document.getElementById('btnC');
const btnD          = document.getElementById('btnD');
const proximaBtn    = document.getElementById('proxima');
const feedbackEl    = document.getElementById('feedback')      || { textContent:'', innerHTML:'' };

const timerBar      = document.getElementById('timerBar')      || { style: { width: '' } };
const timerText     = document.getElementById('timerText')     || { textContent: '' };

// ===== Estado =====
let jogador = {
  nome: sessionStorage.getItem('jogador_nome') || 'Convidado',
  tempoGastoSeg: 0,
  acertos: 0,
  premio: 0
};

let indiceAtual = 0;
let perguntasSelecionadas = []; // 15 perguntas
let respostaCertaAtual = '';
let cronometro = null;
let tempoRestante = TEMPO_POR_PERGUNTA;
let jaRespondeu = false;

// ===== Utils =====
const moeda = v => v.toLocaleString('pt-BR',{style:'currency', currency:'BRL'});
function shuffle(arr){
  for (let i = arr.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i+1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
const pegaAleatorias = (base, qtd) => shuffle([...base]).slice(0, qtd);

// pega níveis com tolerância a nomes: "media"/"medio"/"média"/"medias"
function pegarNivel(obj, candidatos){
  for (const c of candidatos){
    if (obj && Object.prototype.hasOwnProperty.call(obj, c)) return obj[c];
  }
  return null;
}

// Converte do formato { q, a:[...], correta:'A' } para um formato interno uniforme
function normalizarPergunta(p){
  return {
    pergunta: p.q,
    alternativas: { A: p.a[0], B: p.a[1], C: p.a[2], D: p.a[3] },
    resposta: (p.correta || '').toUpperCase().trim()
  };
}

// ===== Montagem da partida =====
function montarPartida(){
  const banco = window.perguntas || {};

  const faceisBrutas  = pegarNivel(banco, ['facil','fácil','faceis','fáceis']);
  const mediasBrutas  = pegarNivel(banco, ['media','medio','média','médias','medias']);
  const dificeisBrutas= pegarNivel(banco, ['dificil','difícil','dificeis','difíceis']);

  if (!faceisBrutas || !mediasBrutas || !dificeisBrutas) {
    console.error('Não encontrei algum nível em window.perguntas (facil/media/dificil).');
    alert('Erro ao carregar perguntas. Verifique os arquivos de perguntas (facil, media e dificil).');
    return;
  }

  const faceis  = faceisBrutas.map(normalizarPergunta);
  const medias  = mediasBrutas.map(normalizarPergunta);
  const dificeis= dificeisBrutas.map(normalizarPergunta);

  const f = pegaAleatorias(faceis,   5);
  const m = pegaAleatorias(medias,   5);
  const d = pegaAleatorias(dificeis, 5);

  perguntasSelecionadas = shuffle([...f, ...m, ...d]);
}

// ===== Exibição =====
function mostrarPergunta(){
  const p = perguntasSelecionadas[indiceAtual];

  numPergEl.textContent = (indiceAtual + 1);
  enunciadoEl.textContent = p.pergunta;

  btnA.textContent = `A) ${p.alternativas.A}`;
  btnB.textContent = `B) ${p.alternativas.B}`;
  btnC.textContent = `C) ${p.alternativas.C}`;
  btnD.textContent = `D) ${p.alternativas.D}`;

  respostaCertaAtual = p.resposta;

  [btnA, btnB, btnC, btnD].forEach(b=>{
    b.disabled=false;
    b.classList.remove('correct','wrong','locked');
  });
  feedbackEl.textContent = '';
  proximaBtn.disabled = true;
  jaRespondeu = false;

  iniciarTimer();
}

// ===== Timer =====
function iniciarTimer(){
  pararTimer();
  tempoRestante = TEMPO_POR_PERGUNTA;
  timerText.textContent = `${tempoRestante}s`;
  timerBar.style.width = '100%';

  cronometro = setInterval(()=>{
    tempoRestante--;
    const pct = (tempoRestante / TEMPO_POR_PERGUNTA) * 100;
    timerBar.style.width = `${pct}%`;
    timerText.textContent = `${tempoRestante}s`;

    if (tempoRestante <= 0){
      pararTimer();
      bloquearOpcoes();
      feedbackEl.innerHTML = `⏰ Tempo esgotado! Resposta correta: <strong>${respostaCertaAtual}</strong>`;
      proximaBtn.disabled = false;
      jaRespondeu = true;
    }
  }, 1000);
}
function pararTimer(){ if (cronometro){ clearInterval(cronometro); cronometro=null; } }
function bloquearOpcoes(){ [btnA,btnB,btnC,btnD].forEach(b=>b.disabled=true); }

// ===== Resposta =====
function onEscolha(letra, botao){
  if (jaRespondeu) return;
  jaRespondeu = true;
  pararTimer();
  jogador.tempoGastoSeg += (TEMPO_POR_PERGUNTA - tempoRestante);

  const correta = (respostaCertaAtual === letra);
  if (correta){
    botao.classList.add('correct');
    jogador.acertos++;
    jogador.premio = Math.min(PREMIO_TOTAL, jogador.acertos * PREMIO_POR_PERGUNTA);
    acertosEl.textContent = jogador.acertos;
    premioEl.textContent = moeda(jogador.premio);
    feedbackEl.textContent = '✅ Resposta correta!';
  } else {
    botao.classList.add('wrong');
    feedbackEl.innerHTML = `❌ Resposta errada. Correta: <strong>${respostaCertaAtual}</strong>`;
  }

  // pinta a correta
  const map = {A:btnA, B:btnB, C:btnC, D:btnD};
  map[respostaCertaAtual]?.classList.add('correct');

  bloquearOpcoes();
  proximaBtn.disabled = false;
}

function proxima(){
  indiceAtual++;
  if (indiceAtual >= TOTAL_PERGUNTAS) finalizarPartida();
  else mostrarPergunta();
}

// ===== Final =====
function finalizarPartida(){
  if (cronometro) {
    pararTimer();
    jogador.tempoGastoSeg += (TEMPO_POR_PERGUNTA - tempoRestante);
  }

  const registro = {
    nome: jogador.nome,
    acertos: jogador.acertos,
    tempo: Math.round(jogador.tempoGastoSeg),
    dinheiro: Math.round(jogador.premio),
    dataISO: new Date().toISOString()
  };

  const KEY = 'show_milhao_ranking';
  const atual = JSON.parse(localStorage.getItem(KEY) || '[]');
  atual.push(registro);
  localStorage.setItem(KEY, JSON.stringify(atual));

  sessionStorage.setItem('ultimo_resultado', JSON.stringify(registro));
  window.location.href = 'ranking.html';
}

// ===== Listeners & Init =====
[btnA,btnB,btnC,btnD].forEach(btn=>{
  btn.addEventListener('click', ()=> onEscolha(btn.dataset.alt, btn));
});
proximaBtn.addEventListener('click', proxima);

(function init(){
  nomeJogadorEl.textContent = jogador.nome;
  premioEl.textContent = moeda(0);
  montarPartida();
  mostrarPergunta();
})();
