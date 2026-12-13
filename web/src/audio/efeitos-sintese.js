// Reserva: os mesmos sons feitos só com osciladores e ruído (sem arquivo). Tocam nos primeiros segundos, enquanto as
// gravações de verdade (efeitos.js + sons/efeitos.mp3) ainda carregam, ou se o navegador não conseguir abrir o MP3.
// tocarSintese(ctx, destino, heroi, qual, vol): qual = 'b' (ataque básico) ou 0..3 (habilidades; 3 = suprema).

const cache = new WeakMap();
function ruido(ctx) {
  let o = cache.get(ctx); if (!o) cache.set(ctx, o = {});
  if (o.ruido) return o.ruido;
  const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0);
  let x = 99; for (let i = 0; i < d.length; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; d[i] = ((x >>> 0) / 4294967296) * 2 - 1; }
  return (o.ruido = b);
}
// ---- peças
// ruído filtrado com varredura de frequência: sopro, lâmina, fogo, explosão
function chiado(ctx, out, t, {tipo = 'bandpass', de = 1200, ate = de, q = 1, vol = .5, ataque = .01, dura = .2, curva = 'exp'} = {}) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruido(ctx); s.loop = true;
  f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(de, t);
  if (ate !== de) f.frequency.exponentialRampToValueAtTime(Math.max(20, ate), t + dura);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + ataque);
  if (curva === 'exp') g.gain.exponentialRampToValueAtTime(.0001, t + dura); else g.gain.linearRampToValueAtTime(0, t + dura);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .5); s.stop(t + dura + .05);
}
// tom com varredura de altura: zap, baque, corda, apito
function tom(ctx, out, t, {forma = 'sine', de = 440, ate = de, vol = .4, ataque = .005, dura = .2, filtro = 0} = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = forma;
  o.frequency.setValueAtTime(de, t); if (ate !== de) o.frequency.exponentialRampToValueAtTime(Math.max(20, ate), t + dura);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + ataque); g.gain.exponentialRampToValueAtTime(.0001, t + dura);
  if (filtro) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtro; o.connect(f).connect(g); } else o.connect(g);
  g.connect(out); o.start(t); o.stop(t + dura + .05);
}
// sino/metal: parciais desafinadas que somem devagar
function sino(ctx, out, t, base, vol = .25, dura = 1.2, parciais = [1, 2.76, 5.4, 8.93]) {
  parciais.forEach((p, i) => tom(ctx, out, t, {de:base * p, vol:vol / (1 + i * .9), dura:dura / (1 + i * .5), ataque:.002}));
}
// ---- sons prontos
const S = {
  sopro:(c, o, t, v, dura = .28, alto = 1) => chiado(c, o, t, {de:500 * alto, ate:2200 * alto, q:1.4, vol:.42 * v, ataque:dura * .4, dura, curva:'lin'}),
  lamina:(c, o, t, v) => { chiado(c, o, t, {de:5200, ate:1400, q:2.2, vol:.45 * v, ataque:.008, dura:.16}); tom(c, o, t, {forma:'triangle', de:2600, ate:1800, vol:.05 * v, dura:.12}); },
  metal:(c, o, t, v) => sino(c, o, t + .02, 520, .2 * v, .55, [1, 2.43, 3.91, 5.73]),
  soco:(c, o, t, v) => { tom(c, o, t, {de:150, ate:55, vol:.7 * v, dura:.14}); chiado(c, o, t, {tipo:'lowpass', de:900, ate:300, vol:.4 * v, dura:.09}); },
  baque:(c, o, t, v) => { tom(c, o, t, {de:95, ate:32, vol:.9 * v, dura:.45}); chiado(c, o, t, {tipo:'lowpass', de:1400, ate:120, vol:.6 * v, dura:.4}); },
  explosao:(c, o, t, v) => { tom(c, o, t, {de:110, ate:28, vol:.9 * v, dura:.7}); chiado(c, o, t, {tipo:'lowpass', de:3200, ate:90, q:.6, vol:.75 * v, ataque:.005, dura:1.1}); chiado(c, o, t + .02, {tipo:'highpass', de:2500, vol:.18 * v, dura:.35}); },
  tiro:(c, o, t, v) => { chiado(c, o, t, {tipo:'bandpass', de:2400, ate:600, q:.7, vol:.8 * v, ataque:.002, dura:.16}); tom(c, o, t, {de:180, ate:45, vol:.6 * v, dura:.12}); chiado(c, o, t + .03, {tipo:'lowpass', de:900, ate:200, vol:.22 * v, dura:.5}); },
  corda:(c, o, t, v) => { tom(c, o, t, {forma:'triangle', de:260, ate:190, vol:.35 * v, dura:.22, filtro:1800}); chiado(c, o, t + .01, {de:3200, ate:1600, q:3, vol:.18 * v, dura:.14}); },
  apito:(c, o, t, v, de = 1700) => tom(c, o, t, {de, ate:de * .55, vol:.1 * v, ataque:.04, dura:.35}),
  zap:(c, o, t, v, de = 900, ate = 260) => { tom(c, o, t, {forma:'sawtooth', de, ate, vol:.16 * v, dura:.2, filtro:2600}); tom(c, o, t, {de:de * 2, ate:ate * 2, vol:.08 * v, dura:.16}); },
  fogo:(c, o, t, v, dura = .5) => { chiado(c, o, t, {tipo:'lowpass', de:1800, ate:500, q:.8, vol:.45 * v, ataque:.04, dura}); for (let i = 0; i < 6; i++) chiado(c, o, t + Math.random() * dura, {tipo:'highpass', de:3000, vol:.12 * v, ataque:.002, dura:.03}); },
  gelo:(c, o, t, v) => { for (let i = 0; i < 6; i++) tom(c, o, t + i * .035, {de:2000 + Math.random() * 2600, vol:.09 * v, ataque:.002, dura:.5}); chiado(c, o, t, {tipo:'highpass', de:6000, vol:.2 * v, dura:.45}); chiado(c, o, t + .05, {de:3000, ate:900, q:4, vol:.25 * v, dura:.12}); },
  brilho:(c, o, t, v, base = 1047) => [1, 1.26, 1.5, 2].forEach((m, i) => sino(c, o, t + i * .07, base * m, .1 * v, .9, [1, 2.01])),
  cura:(c, o, t, v) => { [523, 659, 784, 1047].forEach((f, i) => tom(c, o, t + i * .09, {de:f, vol:.14 * v, ataque:.04, dura:.8})); chiado(c, o, t, {tipo:'highpass', de:7000, vol:.06 * v, ataque:.2, dura:.9, curva:'lin'}); },
  bolhas:(c, o, t, v) => { for (let i = 0; i < 7; i++) tom(c, o, t + i * .06 + Math.random() * .03, {de:260 + Math.random() * 300, ate:700 + Math.random() * 500, vol:.12 * v, dura:.07}); chiado(c, o, t, {de:900, q:2, vol:.12 * v, dura:.4}); },
  teleporte:(c, o, t, v) => { tom(c, o, t, {forma:'sawtooth', de:180, ate:2400, vol:.12 * v, dura:.18, filtro:4000}); chiado(c, o, t, {de:800, ate:6000, q:1, vol:.25 * v, ataque:.1, dura:.2, curva:'lin'}); },
  ronco:(c, o, t, v, dura = 1.2) => { chiado(c, o, t, {tipo:'lowpass', de:260, ate:90, q:.7, vol:.55 * v, ataque:.25, dura, curva:'lin'}); tom(c, o, t, {de:55, ate:40, vol:.35 * v, ataque:.2, dura}); },
  madeira:(c, o, t, v) => { tom(c, o, t, {forma:'square', de:420, ate:260, vol:.08 * v, dura:.09, filtro:1500}); chiado(c, o, t, {de:1400, q:5, vol:.25 * v, dura:.08}); },
  rangido:(c, o, t, v) => { const osc = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); osc.type = 'sawtooth'; osc.frequency.setValueAtTime(70, t); osc.frequency.linearRampToValueAtTime(110, t + .5);
    f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 6; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3 * v, t + .1); g.gain.linearRampToValueAtTime(0, t + .6);
    osc.connect(f).connect(g).connect(o); osc.start(t); osc.stop(t + .65); },
  grito:(c, o, t, v) => { const osc = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(); osc.type = 'sawtooth'; osc.frequency.setValueAtTime(115, t); osc.frequency.linearRampToValueAtTime(98, t + .7);
    lfo.frequency.value = 6; lg.gain.value = 4; lfo.connect(lg).connect(osc.frequency);
    for (const [fr, q, gv] of [[650, 6, 1], [1100, 8, .5]]) { const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fr; f.Q.value = q; const gg = c.createGain(); gg.gain.value = gv; osc.connect(f).connect(gg).connect(g); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.6 * v, t + .08); g.gain.setValueAtTime(.6 * v, t + .5); g.gain.linearRampToValueAtTime(0, t + .8);
    g.connect(o); osc.start(t); osc.stop(t + .85); lfo.start(t); lfo.stop(t + .85); },
  lento:(c, o, t, v) => { tom(c, o, t, {forma:'triangle', de:440, ate:110, vol:.22 * v, ataque:.05, dura:.9}); chiado(c, o, t, {tipo:'lowpass', de:1200, ate:200, vol:.15 * v, ataque:.3, dura:.9, curva:'lin'}); },
  vento:(c, o, t, v, dura = 1.4) => chiado(c, o, t, {de:300, ate:1600, q:3, vol:.3 * v, ataque:dura * .5, dura, curva:'lin'}),
};
const varias = (n, passo, fn) => (c, o, t, v) => { for (let i = 0; i < n; i++) fn(c, o, t + i * passo, v * (1 - i * .03)); };

// ---- receitas por herói: [básico, hab1, hab2, hab3, suprema]
export const RECEITAS_SINTESE = Object.freeze({
  Mago:{b:(c, o, t, v) => S.zap(c, o, t, v * .8, 1200, 420),
    0:(c, o, t, v) => { S.sopro(c, o, t, v, .3); S.fogo(c, o, t + .05, v, .5); },
    1:(c, o, t, v) => S.gelo(c, o, t, v),
    2:(c, o, t, v) => { S.brilho(c, o, t, v, 784); S.fogo(c, o, t + .1, v * .6, .6); },
    3:(c, o, t, v) => { S.ronco(c, o, t, v, 1.2); for (const d of [.7, .95, 1.2, 1.45]) S.explosao(c, o, t + d, v * .7); }},
  Cowboy:{b:(c, o, t, v) => S.tiro(c, o, t, v * .8),
    0:(c, o, t, v) => S.tiro(c, o, t, v),
    1:(c, o, t, v) => { S.sopro(c, o, t, v, .25, 1.3); S.tiro(c, o, t + .25, v); },
    2:(c, o, t, v) => { chiado(c, o, t, {tipo:'highpass', de:5000, vol:.15 * v, ataque:.02, dura:.75, curva:'lin'}); S.explosao(c, o, t + .85, v); },
    3:(c, o, t, v) => { S.lento(c, o, t, v); varias(6, .13, (c2, o2, t2, v2) => S.tiro(c2, o2, t2, v2 * .8))(c, o, t + .5, v); }},
  Monge:{b:(c, o, t, v) => S.soco(c, o, t, v * .8),
    0:(c, o, t, v) => { S.sopro(c, o, t, v * .7, .16, 1.2); S.soco(c, o, t + .1, v); },
    1:varias(9, .075, (c, o, t, v) => S.soco(c, o, t, v * .7)),
    2:(c, o, t, v) => { S.sopro(c, o, t, v, .4, .8); S.baque(c, o, t + .45, v); },
    3:(c, o, t, v) => { S.brilho(c, o, t, v, 880); sino(c, o, t, 110, .3 * v, 2.4, [1, 2.4, 3.6, 5.1]); }},
  Guerreiro:{b:(c, o, t, v) => { S.lamina(c, o, t, v * .8); S.metal(c, o, t + .08, v * .4); },
    0:(c, o, t, v) => { S.lamina(c, o, t, v); S.metal(c, o, t + .09, v * .7); },
    1:(c, o, t, v) => { S.grito(c, o, t, v); sino(c, o, t + .05, 98, .2 * v, 1.2, [1, 2.4]); },
    2:(c, o, t, v) => { S.sopro(c, o, t, v, .45, .7); S.baque(c, o, t + .45, v * .9); },
    3:varias(5, .15, (c, o, t, v) => S.lamina(c, o, t, v))},
  Arqueira:{b:(c, o, t, v) => S.corda(c, o, t, v * .8),
    0:(c, o, t, v) => { S.corda(c, o, t, v); S.apito(c, o, t + .03, v); },
    1:(c, o, t, v) => { S.sopro(c, o, t, v * .8, .22, 1.2); S.corda(c, o, t + .2, v); },
    2:varias(3, .06, (c, o, t, v) => S.corda(c, o, t, v * .9)),
    3:(c, o, t, v) => { S.corda(c, o, t, v); for (let i = 0; i < 10; i++) S.apito(c, o, t + .35 + i * .07 + Math.random() * .04, v * .8, 1400 + Math.random() * 700); }},
  Druida:{b:(c, o, t, v) => S.zap(c, o, t, v * .6, 600, 300),
    0:(c, o, t, v) => { S.sopro(c, o, t, v * .7, .18, 1.1); S.madeira(c, o, t + .12, v); },
    1:(c, o, t, v) => { S.ronco(c, o, t, v * .6, .6); S.rangido(c, o, t + .1, v); },
    2:(c, o, t, v) => S.cura(c, o, t, v),
    3:(c, o, t, v) => { S.vento(c, o, t, v, 1.4); S.ronco(c, o, t + .5, v * .8, 1.1); S.madeira(c, o, t + .9, v); }},
  Ninja:{b:(c, o, t, v) => S.lamina(c, o, t, v * .7),
    0:varias(2, .09, (c, o, t, v) => S.lamina(c, o, t, v)),
    1:(c, o, t, v) => S.teleporte(c, o, t, v),
    2:(c, o, t, v) => S.bolhas(c, o, t, v),
    3:(c, o, t, v) => { S.teleporte(c, o, t, v); varias(6, .09, (c2, o2, t2, v2) => S.lamina(c2, o2, t2, v2 * .8))(c, o, t + .25, v); }},
});

/** Toca a versão sintetizada do som da habilidade (0..3) ou do ataque básico ('b'). */
export function tocarSintese(ctx, destino, heroi, qual, vol = 1) {
  const fn = RECEITAS_SINTESE[heroi]?.[qual];
  if (!fn || !(vol > 0.01)) return false;
  fn(ctx, destino, ctx.currentTime + .005, Math.min(1, vol));
  return true;
}

/** Versão sintetizada das explosões que tocam onde caem: bola de fogo, meteoro e dinamite. */
export function sinteseImpacto(ctx, destino, tipo, vol = 1) {
  if (!(vol > .01)) return false;
  const t = ctx.currentTime + .005;
  if (tipo === 'bolaFogo') { S.baque(ctx, destino, t, vol * .7); S.fogo(ctx, destino, t, vol * .8, .5); return true; }
  if (tipo === 'meteoro' || tipo === 'dinamite') { S.explosao(ctx, destino, t, vol * (tipo === 'meteoro' ? .75 : 1)); return true; }
  return false;
}
