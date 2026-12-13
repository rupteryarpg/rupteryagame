// Música do jogo: escolhe a trilha do ambiente (src/audio/trilhas.js) e toca com o sintetizador 8 bits
// (src/audio/chip.js). Guilda, cemitério, Grandes Estepes, catacumbas e cripta dos vampiros têm cada um a sua; perto de
// um chefe entra a do chefe.
// O controle de volume fica no painel Controles (e o volume fica guardado neste aparelho).
// criarMusica({estado:() => ({mapa, chefe, morto}), armazenamento})
import { prepararFaixa, criarSaida, criarTocador, renderizar } from './chip.js';
import { TRILHAS, trilhaDoMapa } from './trilhas.js';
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
    const vol = Number(s?.vol);
    return {vol:Number.isFinite(vol) ? Math.max(0, Math.min(1, vol)) : .5, mudo:!!s?.mudo};
  } catch { return {vol:.5, mudo:false}; }
}
export const ganho = s => (s.mudo ? 0 : s.vol * s.vol * .9);   // a orelha ouve o volume em curva

export function criarMusica({estado = () => ({}), armazenamento = globalThis.localStorage, Contexto = globalThis.AudioContext || globalThis.webkitAudioContext} = {}) {
  const som = lerSom(armazenamento);
  const faixas = {};
  const faixa = n => (faixas[n] ||= prepararFaixa(TRILHAS[n]));
  let ctx = null, saida = null, tocador = null, chefeAte = 0, desejada = null, controle = null;

  function iniciar() {   // o navegador só deixa tocar som depois de um toque ou tecla do jogador
    if (ctx || !Contexto) return;
    try { ctx = new Contexto(); } catch { ctx = null; return; }
    saida = criarSaida(ctx); saida.gain.value = ganho(som);
    tocador = criarTocador(ctx, saida);
    atualizar();
  }
  for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, () => { iniciar(); if (ctx?.state === 'suspended' && !document.hidden && ganho(som) > 0) ctx.resume(); }, {capture:true, passive:true});
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (ganho(som) > 0) ctx.resume(); });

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
  }
  setInterval(atualizar, 400);

  function guardar() { try { armazenamento?.setItem(CHAVE_SOM, JSON.stringify(som)); } catch { /* sem armazenamento */ } }
  function definir({vol, mudo} = {}) {
    if (vol != null) som.vol = Math.max(0, Math.min(1, Number(vol) || 0));
    if (mudo != null) som.mudo = !!mudo;
    if (vol != null && som.vol > 0 && mudo == null) som.mudo = false;
    guardar(); pintar();
    if (ctx && ganho(som) > 0 && ctx.state === 'suspended' && !document.hidden) ctx.resume();
    atualizar();
  }

  // ---- controle: ♪ [— volume —] 50%
  function pintar() {
    if (!controle) return;
    const ligado = ganho(som) > 0, pct = Math.round(som.vol * 100);
    controle.querySelector('input').value = pct;
    controle.querySelector('input').style.setProperty('--v', pct + '%');
    controle.querySelector('output').textContent = som.mudo ? 'Mudo' : pct + '%';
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
      <label><span>Música</span><input type="range" min="0" max="100" step="5" aria-label="Volume da música"></label><output aria-live="polite"></output>`;
    const input = controle.querySelector('input');
    input.addEventListener('input', () => definir({vol:input.value / 100}));
    // as setas mudam o volume, não andam com o herói
    input.addEventListener('keydown', e => e.stopPropagation());
    controle.querySelector('.rp-som-mudo').addEventListener('click', () => { iniciar(); definir({mudo:ganho(som) > 0}); });
    if (depoisDe?.parentNode) depoisDe.after(controle); else document.body.append(controle);
    pintar();
    return controle;
  }
  return {
    montarControle, definir, iniciar, atualizar,
    som:() => ({...som}), trilha:() => desejada, tocando:() => tocador?.atual() || null, contexto:() => ctx,
    gravar:(nome, segundos) => renderizar(TRILHAS[nome], segundos),   // prévia em arquivo (testes)
  };
}
