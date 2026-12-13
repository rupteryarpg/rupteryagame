// Sons das habilidades e do ataque básico de cada herói, com gravações de verdade: revólver .38 gravado em estande,
// socos e espadas de foley, vidro estilhaçando para o gelo, fogo, explosões, trovão, gongo... Tudo cortado e mixado
// num arquivo só, sons/efeitos.mp3 (uns 330 KB), que carrega depois do primeiro clique. Enquanto não chega, tocam os
// sons sintetizados de efeitos-sintese.js. Autores e licenças das gravações: creditos.js (Controles > Créditos).
//
// Cada receita é uma lista de passos [som, atraso (s), volume, tom]. O som pode ser uma lista de variações (sorteia
// uma a cada vez, e o tom varia uns 3%, para golpes seguidos não soarem iguais). Os atrasos seguem os instantes das
// animações (src/dados/meta.json): o soco soa quando a mão chega, o escudo bate quando o Guerreiro bate nele.
// tocarEfeito(ctx, destino, heroi, qual, vol): qual = 'b' (ataque básico), 0..3 (habilidades; 3 = suprema) ou uma
// chave extra do herói (ex.: 'olho', cada tiro do Olho morto). tocarImpacto: a bola de fogo, o meteoro e a dinamite
// soam quando caem/explodem, onde caíram (o jogo passa o volume pela distância).
import { BANCO } from './sons/banco.gerado.js';
import { tocarSintese, sinteseImpacto } from './efeitos-sintese.js';

export const URL_SONS = new URL('./sons/efeitos.mp3', import.meta.url).href;
export const MAX_VOZES = 24;   // golpes ao mesmo tempo; acima disso o som novo é pulado (celular agradece)

const P = (som, em = 0, vol = 1, tom = 1) => [som, em, vol, tom];
const r3 = x => Math.round(x * 1000) / 1000;
// n golpes seguidos, a cada "passo" segundos, começando em "de", cada um um pouco mais baixo
const serie = (n, passo, som, vol, de = 0, cai = .02, tom = 1) => Array.from({length:n}, (_, i) => P(som, r3(de + i * passo), r3(vol * (1 - i * cai)), tom));
// as habilidades da tecla Q tocam mais rápido (VEL_HABILIDADE_Q do jogo)
const VQ = {Mago:1.10, Guerreiro:1.10, Monge:1.20, Ninja:1.20, Druida:1.20, Cowboy:1.30, Arqueira:1.30};
const q = (h, t) => r3(t / VQ[h]);
const SOCOS = ['soco1', 'soco2', 'soco3', 'soco4'], TIROS = ['tiro38a', 'tiro38b'], FACAS = ['faca1', 'faca2', 'faca3'];
const ESPADAS = ['espada1', 'espada2'], SOPROS = ['swoosh1', 'swoosh2', 'swoosh3'];
const OLHO_TIROS = [.432, .612, .792, .972, 1.152, 1.332];   // META.Cowboy.clips.DeadEye.shots_s

export const RECEITAS = Object.freeze({
  Mago:{
    b:[P('orbe', 0, .5)],
    0:[P('fogoLanca', q('Mago', .3), .85)],                                   // o estouro vem quando a bola cai
    1:[P('gelo', .42, 1), P('cristal', .75, .35, 1.15), P('cristal', .9, .25, .95)],
    2:[P('fogoAcende', .3, .8)],
    3:[P('invocar', .1, .9)],                                                 // cada meteoro toca o seu impacto ao cair
  },
  Cowboy:{
    b:[P(TIROS, 0, .55)],
    0:[P(TIROS, 0, .95)],
    1:[P('roupa', 0, .7), P('swoosh2', .14, .6), P('pouso', .5, .75)],        // salto mortal
    2:[P('pavio', .15, .7), P('whoosh', .45, .6), P('pavio', .9, .5)],        // a explosão soa quando estoura
    3:[P('engatilhar', 0, .95), P('vulto', .05, .55)],                        // os 6 tiros soam um a um ('olho')
    '3r':[P('engatilhar', 0, .9), ...OLHO_TIROS.map(t => P(TIROS, t, .85))],  // o Olho morto de outro jogador
    olho:[P(TIROS, 0, .9)],
  },
  Monge:{
    b:[P(SOCOS, 0, .7)],
    0:[P('whooshP', q('Monge', .1), .55), P('socoForte', q('Monge', .2), .95)],
    1:serie(15, .07, SOCOS, .62, .196, .012),                                 // cem palmas: 15 golpes
    2:[P('swoosh3', .3, .7), P('socoMax', .768, .85), P('baque', .768, .9)],  // salto da palma
    3:[P('cura', 0, .35), P('gongo', .9, .95)],                               // corpo dourado
  },
  Guerreiro:{
    b:[P(ESPADAS, 0, .65)],
    0:[P('espada2', q('Guerreiro', .17), .95), P('choque', q('Guerreiro', .235), .35)],
    1:[P('metal', .336, .75), P('metal', .56, .7, .94), P('grito', .784, .95)],  // bate no escudo duas vezes e grita
    2:[P('roupa', .1, .6), P('whoosh', .2, .75), P('baque', .64, .85), P('metal', .64, .45)],
    3:[P('raspa', .29, .5), P('giro', .3, .55), P('giro', 1.25, .45, 1.08), ...[.568, .84, 1.112, 1.384, 1.656, 1.928].map((t, i) => P(i % 2 ? SOPROS : ESPADAS, r3(t - .06), .8))],
  },
  Arqueira:{
    b:[P('arco', 0, .7)],
    0:[P('arco', q('Arqueira', .22), .95), P('flechaVoo', q('Arqueira', .25), .45)],
    1:[P('arco', .128, .9), P('roupa', .16, .6), P('pouso', .51, .7)],        // tiro de recuo: atira e salta para trás
    2:[P('arco', .34, .9), P('arco', .36, .7, 1.05), P('arco', .38, .6, .95), P('flechaVoo', .37, .5)],
    3:[P('arco', .42, .95), P('assobio', .5, .55), P('assobio', 1.0, .45, .9),
      ...serie(12, .24, 'cravar', .4, 1.3, .01), ...serie(6, .45, 'flechaVoo', .3, 1.2, .02)],
  },
  Druida:{
    b:[P('espinho', 0, .6)],
    0:[P('estalo', q('Druida', .32), .9)],
    1:[P('raizes', .4, .95)],
    2:[P('cura', .3, .9)],
    3:[P('raizes', .5, .45), P('trovao', 1.0, .95)],
  },
  Ninja:{
    b:[P(FACAS, 0, .65)],
    0:[P('whooshP', q('Ninja', .12), .65), P(FACAS, q('Ninja', .19), .85)],
    1:[P('relampago', .1, .9), P('faca1', .587, .8)],
    2:[P('raspa', .3, .5), P('veneno', .55, .9)],
    3:[P('sombra', .2, .8), ...serie(6, .13, FACAS, .75, 1.103, .02)],
  },
});
export const IMPACTOS = Object.freeze({
  bolaFogo:[P('fogoImpacto', 0, 1)],
  meteoro:[P('meteoro', 0, .8)],
  dinamite:[P('explosao', 0, 1)],
});

// ---- o arquivo de sons: baixa uma vez por aparelho/aba e fica num AudioBuffer só
let banco = null, carregando = null, vozes = 0;
export const sonsProntos = () => !!banco;
export const vozesAtivas = () => vozes;
/** Baixa e decodifica sons/efeitos.mp3. Até terminar (ou se falhar), os efeitos usam a versão sintetizada. */
export function carregarSons(ctx, url = URL_SONS, buscar = globalThis.fetch?.bind(globalThis)) {
  if (banco) return Promise.resolve(true);
  if (carregando) return carregando;
  if (!ctx || !buscar) return Promise.resolve(false);
  carregando = (async () => {
    try {
      const r = await buscar(url);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const dados = await r.arrayBuffer();
      // Safari antigo só aceita os callbacks; os outros devolvem promessa (resolver duas vezes não faz mal)
      const buf = await new Promise((ok, erro) => { const p = ctx.decodeAudioData(dados, ok, erro); if (p?.then) p.then(ok, erro); });
      banco = {buf, desvio:medirDesvio(buf)};
      return true;
    } catch { carregando = null; return false; }
  })();
  return carregando;
}
// O decodificador de MP3 de cada navegador pode pôr um pouco de silêncio no começo: acha o primeiro som audível
// e compara com a marca que o montador gravou, para os cortes caírem no lugar certo.
export function medirDesvio(buf) {
  const d = buf.getChannelData(0), sr = buf.sampleRate, ate = Math.min(d.length, Math.round(sr * (BANCO.marca + .3)));
  for (let i = 0; i < ate; i++) if (Math.abs(d[i]) > .05) { const x = i / sr - BANCO.marca; return Math.abs(x) < .2 ? x : 0; }
  return 0;
}
/** Só para testes: troca o banco carregado. */
export function _definirBanco(b) { banco = b; carregando = null; vozes = 0; }

function tocarPasso(ctx, destino, [som, em, vol, tom], t0, geral) {
  if (vozes >= MAX_VOZES) return false;
  const nome = Array.isArray(som) ? som[Math.floor(Math.random() * som.length)] : som, corte = BANCO.sons[nome];
  const ganho = vol * geral * (.94 + Math.random() * .12);
  if (!corte || !(ganho > .005)) return false;
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = banco.buf; src.playbackRate.value = tom * (.97 + Math.random() * .06);
  g.gain.value = ganho; src.connect(g); g.connect(destino);
  vozes++;
  src.onended = () => { vozes = Math.max(0, vozes - 1); try { g.disconnect(); } catch {} };
  src.start(t0 + em, Math.max(0, corte[0] + banco.desvio), corte[1]);
  return true;
}
function tocarLista(ctx, destino, lista, vol) {
  const t = ctx.currentTime + .005, geral = Math.min(1, vol);
  let algum = false;
  for (const p of lista) algum = tocarPasso(ctx, destino, p, t, geral) || algum;
  return algum;
}

/** Toca o som do ataque básico ('b') ou da habilidade (0..3) do herói. vol 0..1 (outros jogadores: mais baixo). remoto: usa a versão "de longe" quando existe (ex.: Olho morto com os tiros juntos). */
export function tocarEfeito(ctx, destino, heroi, qual, vol = 1, remoto = false) {
  const lista = (remoto && RECEITAS[heroi]?.[qual + 'r']) || RECEITAS[heroi]?.[qual];
  if (!lista || !(vol > .01)) return false;
  if (!banco) return tocarSintese(ctx, destino, heroi, qual === 'olho' ? 0 : qual, vol);
  return tocarLista(ctx, destino, lista, vol);
}
/** Explosão da bola de fogo ('bolaFogo'), do meteoro ('meteoro') ou da dinamite ('dinamite'). */
export function tocarImpacto(ctx, destino, tipo, vol = 1) {
  const lista = IMPACTOS[tipo];
  if (!lista || !(vol > .01)) return false;
  if (!banco) return sinteseImpacto(ctx, destino, tipo, Math.min(1, vol));
  return tocarLista(ctx, destino, lista, vol);
}
