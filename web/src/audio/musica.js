// Música do jogo: escolhe a trilha do ambiente (src/audio/trilhas.js) e toca com o sintetizador 8 bits
// (src/audio/chip.js). Guilda, cemitério, Grandes Estepes, catacumbas e cripta dos vampiros têm cada um a sua; perto de
// um chefe entra a do chefe.
// Os sons das habilidades (src/audio/efeitos.js, gravações reais em sons/efeitos.mp3) usam o mesmo áudio, com volume
// próprio; o arquivo só baixa depois do primeiro clique e só se os efeitos estiverem ligados.
// O controle de volume (música e efeitos) fica no painel Controles e fica guardado neste aparelho.
// criarMusica({estado:() => ({mapa, chefe, morto}), armazenamento})
import { prepararFaixa, criarSaida, criarTocador, renderizar } from './chip.js';
import { TRILHAS, trilhaDoMapa } from './trilhas.js';
import { tocarEfeito, tocarImpacto, tocarNpc, carregarSons, sonsProntos, vozesAtivas } from './efeitos.js';
import { abrirCreditos } from './creditos.js';
import './musica.css';

export const CHAVE_SOM = 'rupterya-som';
export const CHEFE_FICA = 6;   // s: a música do chefe continua um pouco depois dele sumir (não fica trocando)
/** Qual trilha deve tocar agora. chefeAte: até quando a do chefe segura. */
export function escolherTrilha({mapa, chefe} = {}, agora = 0, chefeAte = 0) {
  if (!mapa) return null;
  if (chefe || agora < chefeAte) return 'chefe';
  return trilhaDoMapa(mapa);
}
export function lerSom(armazenamento) {
  try {
    const s = JSON.parse(armazenamento?.getItem(CHAVE_SOM) || 'null');
    const vol = Number(s?.vol), efe = Number(s?.efe), um = v => Math.max(0, Math.min(1, v));
    return {vol:Number.isFinite(vol) ? um(vol) : .5, efe:Number.isFinite(efe) ? um(efe) : .7, mudo:!!s?.mudo};
  } catch { return {vol:.5, efe:.7, mudo:false}; }
}
export const ganho = s => (s.mudo ? 0 : s.vol * s.vol * .9);   // a orelha ouve o volume em curva
export const ganhoEfeitos = s => (s.mudo ? 0 : s.efe * s.efe);
const algumSom = s => ganho(s) > 0 || ganhoEfeitos(s) > 0;

export function criarMusica({estado = () => ({}), armazenamento = globalThis.localStorage, Contexto = globalThis.AudioContext || globalThis.webkitAudioContext} = {}) {
  const som = lerSom(armazenamento);
  const faixas = {};
  const faixa = n => (faixas[n] ||= prepararFaixa(TRILHAS[n]));
  let ctx = null, saida = null, efeitos = null, tocador = null, chefeAte = 0, desejada = null, controle = null;

  function iniciar() {   // o navegador só deixa tocar som depois de um toque ou tecla do jogador
    if (ctx || !Contexto) return;
    try { ctx = new Contexto(); } catch { ctx = null; return; }
    saida = criarSaida(ctx); saida.gain.value = ganho(som);
    // efeitos das habilidades: volume próprio e um compressor para os golpes juntos não estourarem
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 4; comp.connect(ctx.destination);
    efeitos = ctx.createGain(); efeitos.gain.value = ganhoEfeitos(som); efeitos.connect(comp);
    tocador = criarTocador(ctx, saida);
    if (ganhoEfeitos(som) > 0) carregarSons(ctx);
    atualizar();
  }
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, () => { iniciar(); if (ctx?.state === 'suspended' && !document.hidden && algumSom(som)) ctx.resume(); }, {capture:true, passive:true});
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (algumSom(som)) ctx.resume(); });

  function atualizar() {
    const e = estado() || {}, agora = performance.now() / 1000;
    if (e.chefe) chefeAte = agora + CHEFE_FICA;
    desejada = escolherTrilha(e, agora, chefeAte);
    if (!tocador) return;
    // sem volume, nada toca (e não gasta bateria do celular)
    tocador.tocar(desejada && ganho(som) > 0 ? faixa(desejada) : null);
    if (saida) {
      const alvo = ganho(som) * (e.morto ? .35 : 1), t = ctx.currentTime;
      saida.gain.cancelScheduledValues(t); saida.gain.setValueAtTime(saida.gain.value, t); saida.gain.linearRampToValueAtTime(alvo, t + .25);
    }
    if (efeitos) efeitos.gain.value = ganhoEfeitos(som);
  }
  setInterval(atualizar, 400);

  function guardar() { try { armazenamento?.setItem(CHAVE_SOM, JSON.stringify(som)); } catch { /* sem armazenamento */ } }
  function definir({vol, efe, mudo} = {}) {
    if (vol != null) som.vol = Math.max(0, Math.min(1, Number(vol) || 0));
    if (efe != null) som.efe = Math.max(0, Math.min(1, Number(efe) || 0));
    if (mudo != null) som.mudo = !!mudo;
    if (((vol != null && som.vol > 0) || (efe != null && som.efe > 0)) && mudo == null) som.mudo = false;
    guardar(); pintar();
    if (ctx && ganhoEfeitos(som) > 0) carregarSons(ctx);
    if (ctx && algumSom(som) && ctx.state === 'suspended' && !document.hidden) ctx.resume();
    atualizar();
  }

  // ---- controle: ♪ [— volume —] 50%
  function pintar() {
    if (!controle) return;
    const ligado = algumSom(som);
    for (const [chave, v] of [['vol', som.vol], ['efe', som.efe]]) {
      const pct = Math.round(v * 100), i = controle.querySelector(`input[data-som="${chave}"]`);
      i.value = pct; i.style.setProperty('--v', pct + '%');
      controle.querySelector(`output[data-som="${chave}"]`).textContent = som.mudo ? 'Mudo' : pct + '%';
    }
    const b = controle.querySelector('.rp-som-mudo');
    b.classList.toggle('mudo', !ligado); b.setAttribute('aria-pressed', String(!ligado));
    b.title = ligado ? 'Tirar o som' : 'Ligar o som';
  }
  function montarControle(depoisDe) {
    if (controle) return controle;
    controle = document.createElement('div');
    controle.id = 'rpSom'; controle.className = 'rp-som';
    controle.innerHTML = `<button type="button" class="rp-som-mudo" aria-label="Som ligado ou mudo" aria-pressed="false">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path class="cx" d="M4 9h4l5-4v14l-5-4H4z"/><path class="on" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/><path class="off" d="M16 9l5 6M21 9l-5 6"/></svg></button>
      <div class="rp-som-barras">
        <div><label><span>Música</span><input type="range" min="0" max="100" step="5" data-som="vol" aria-label="Volume da música"></label><output data-som="vol" aria-live="polite"></output></div>
        <div><label><span>Efeitos</span><input type="range" min="0" max="100" step="5" data-som="efe" aria-label="Volume dos efeitos (habilidades)"></label><output data-som="efe" aria-live="polite"></output></div>
      </div>
      <button type="button" class="rp-som-cred" title="Quem gravou os sons do jogo">Créditos</button>`;
    for (const input of controle.querySelectorAll('input[type=range]')) {
      input.addEventListener('input', () => definir({[input.dataset.som]:input.value / 100}));
      input.addEventListener('change', () => { if (input.dataset.som === 'efe') efeito('Monge', 'b'); });   // amostra do volume novo
      // as setas mudam o volume, não andam com o herói
      input.addEventListener('keydown', e => e.stopPropagation());
    }
    controle.querySelector('.rp-som-mudo').addEventListener('click', () => { iniciar(); definir({mudo:algumSom(som)}); });
    controle.querySelector('.rp-som-cred').addEventListener('click', () => abrirCreditos());
    if (depoisDe?.parentNode) depoisDe.after(controle); else document.body.append(controle);
    pintar();
    return controle;
  }
  const podeEfeito = () => !!ctx && !!efeitos && ctx.state === 'running' && ganhoEfeitos(som) > 0;
  // som de habilidade (0..3) ou ataque básico ('b'); vol menor para outros jogadores, conforme a distância
  function efeito(heroi, qual, vol = 1, remoto = false) {
    if (!podeEfeito()) return false;
    try { return tocarEfeito(ctx, efeitos, heroi, qual, vol, remoto); } catch { return false; }
  }
  // explosão onde a bola de fogo, o meteoro ou a dinamite caiu (vol já vem pela distância)
  function impacto(tipo, vol = 1) {
    if (!podeEfeito()) return false;
    try { return tocarImpacto(ctx, efeitos, tipo, vol); } catch { return false; }
  }
  // golpe, grito, maldição ou ataque especial de um monstro (vol já vem pela distância)
  function npc(tipo, acao, vol = 1, chefe = false) {
    if (!podeEfeito()) return false;
    try { return tocarNpc(ctx, efeitos, tipo, acao, vol, chefe); } catch { return false; }
  }
  return {
    montarControle, definir, iniciar, atualizar, efeito, impacto, npc, creditos:abrirCreditos, sonsProntos, vozes:vozesAtivas,
    som:() => ({...som}), trilha:() => desejada, tocando:() => tocador?.atual() || null, contexto:() => ctx,
    gravar:(nome, segundos) => renderizar(TRILHAS[nome], segundos),   // prévia em arquivo (testes)
  };
}
