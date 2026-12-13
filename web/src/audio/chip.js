// Sintetizador de orquestra "16 bits" feito com Web Audio: sem arquivo de áudio nenhum, só osciladores, filtros e um
// eco de salão (reverb). O som lembra as trilhas dos RPGs e MMORPGs clássicos: cordas, metais, trompas, coro, flauta,
// harpa, cravo, órgão, sinos, tímpanos e bateria de orquestra.
// As músicas são texto (src/audio/trilhas.js), lidas por lerVoz(); criarTocador() toca uma faixa em loop, agendando as
// notas um pouco à frente (o jeito certo no Web Audio: não depende do setInterval ser pontual).
// Funciona com AudioContext (no jogo) e com OfflineAudioContext (para gravar uma prévia em arquivo).

const SEMI = {C:0, D:2, E:4, F:5, G:7, A:9, B:11};
/** "A4" → 69 (MIDI); "C#5", "Bb3"; null se não for nota. */
export function midi(nome) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(nome);
  if (!m) return null;
  return 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
export const freq = n => 440 * Math.pow(2, (n - 69) / 12);
// percussão: k bumbo leve, b bumbo de orquestra, s caixa militar, h pandeiro, o prato leve, c prato de ataque,
// t tímpano grave, T tímpano agudo. Juntas com "+": "b+c".
export const BATERIA = ['k', 'b', 's', 'h', 'o', 'c', 't', 'T'];

/**
 * Uma voz em texto → passos e notas. Cada palavra é um passo (semicolcheia): nota ("A4"), acorde ("A3+C4+E4"),
 * percussão ("t", "b+c"), "-" segura a nota anterior mais um passo, "." é silêncio. "|" separa compassos.
 */
export function lerVoz(texto) {
  const passos = String(texto).replace(/\|/g, ' ').trim().split(/\s+/).filter(Boolean);
  const eventos = [];
  for (let i = 0; i < passos.length; i++) {
    const p = passos[i];
    if (p === '-' || p === '.') continue;
    let dur = 1; while (passos[i + dur] === '-') dur++;
    const partes = p.split('+');
    if (partes.every(x => BATERIA.includes(x))) { eventos.push({i, bat:partes.length === 1 ? partes[0] : partes, dur}); continue; }
    const notas = partes.map(midi);
    if (notas.some(n => n == null)) throw new Error(`nota inválida "${p}" no passo ${i + 1}`);
    eventos.push({i, notas, dur});
  }
  return {total:passos.length, eventos, passos};
}
/** Compassos de uma voz (para conferir que todos têm o mesmo número de passos). */
export const compassos = texto => String(texto).split('|').map(c => c.trim()).filter(Boolean).map(c => c.split(/\s+/).length);

// ---------------------------------------------------------------- instrumentos
// osc: [forma, desafinação em cents, volume]; a ataque, d/s queda e sustentação, r soltura (s); dedilhado: decai sozinho
// em tantos segundos; filtro e formantes (coro) ficam na cadeia da voz; vib: vibrato [Hz, cents, começa depois de s].
export const INSTRUMENTOS = Object.freeze({
  cordas:{osc:[['sawtooth', -8, 1], ['sawtooth', 0, .8], ['sawtooth', 8, 1]], a:.3, r:.5, filtro:['lowpass', 2300, .3], vib:[5, 6, .35]},
  spiccato:{osc:[['sawtooth', -6, 1], ['sawtooth', 6, 1]], a:.012, d:.08, s:.45, r:.07, filtro:['lowpass', 2600, .4]},
  violino:{osc:[['sawtooth', -4, 1], ['sawtooth', 5, .9]], a:.07, r:.28, filtro:['lowpass', 3000, .7], vib:[5.6, 14, .18]},
  cello:{osc:[['sawtooth', -5, 1], ['sawtooth', 5, 1]], a:.09, r:.3, filtro:['lowpass', 850, .6], vib:[5, 8, .3]},
  baixoCordas:{osc:[['sawtooth', -5, 1], ['sawtooth', 5, 1]], a:.012, d:.1, s:.6, r:.08, filtro:['lowpass', 700, .5]},
  metais:{osc:[['sawtooth', -5, 1], ['sawtooth', 5, 1]], a:.05, d:.18, s:.78, r:.2, envFiltro:[480, 3200, 1600], vib:[5, 7, .28]},
  trompa:{osc:[['sawtooth', 0, 1], ['triangle', 0, .8]], a:.1, r:.32, filtro:['lowpass', 1050, .5], vib:[4.8, 6, .3]},
  flauta:{osc:[['sine', 0, 1], ['triangle', 1200, .12]], a:.07, r:.16, sopro:.18, vib:[5.2, 12, .2]},
  coro:{osc:[['sawtooth', -10, 1], ['sawtooth', 9, 1]], a:.45, r:.75, formantes:[[720, 7, 1], [1180, 8, .55], [2650, 9, .22]], vib:[4.6, 9, .3]},
  orgao:{onda:'orgao', a:.04, r:.2},
  harpa:{osc:[['triangle', 0, 1], ['sine', 1200, .35]], a:.003, dedilhado:1.6, filtro:['lowpass', 3600, .3]},
  cravo:{onda:'cravo', a:.002, dedilhado:.75, filtro:['highpass', 220, .4]},
  pizz:{osc:[['triangle', 0, 1], ['sine', 0, .6]], a:.004, dedilhado:.38, filtro:['lowpass', 1800, .4]},
  sino:{osc:[['sine', 0, 1], ['sine', 2400, .25], ['sine', 1902, .12]], a:.002, dedilhado:2.4},
});
// harmônicos de órgão de tubos e de cravo (ondas próprias)
const HARMONICOS = {orgao:[0, 1, .6, .36, .3, .12, .16, .06, .09, .04], cravo:[0, 1, .85, .62, .58, .42, .36, .3, .26, .2, .17, .14, .11]};

/** Faixa pronta para tocar: {nome, bpm, dtPasso, total, porPasso:[[{voz, ev}]], vozes}. */
export function prepararFaixa(def) {
  const vozes = Object.entries(def.vozes).map(([nome, v]) => ({nome, ...v, ...lerVoz(v.notas)}));
  const total = Math.max(...vozes.map(v => v.total));
  for (const v of vozes) {
    if (v.total !== total) throw new Error(`${def.nome}: a voz ${v.nome} tem ${v.total} passos e a faixa ${total}`);
    if (v.tipo !== 'bateria' && !INSTRUMENTOS[v.tipo]) throw new Error(`${def.nome}: instrumento desconhecido ${v.tipo}`);
  }
  const porPasso = Array.from({length:total}, () => []);
  for (const v of vozes) for (const ev of v.eventos) porPasso[ev.i].push({voz:v, ev});
  return {nome:def.nome, titulo:def.titulo, bpm:def.bpm, dtPasso:60 / def.bpm / 4, total, porPasso, vozes};
}

const cache = new WeakMap();
const daCtx = ctx => { let o = cache.get(ctx); if (!o) cache.set(ctx, o = {}); return o; };
function onda(ctx, nome) {
  const o = daCtx(ctx); if (o[nome]) return o[nome];
  const h = HARMONICOS[nome];
  return (o[nome] = ctx.createPeriodicWave(new Float32Array(h.length), new Float32Array(h)));
}
function ruido(ctx) {
  const o = daCtx(ctx); if (o.ruido) return o.ruido;
  const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0);
  let x = 1; for (let i = 0; i < d.length; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; d[i] = ((x >>> 0) / 4294967296) * 2 - 1; }
  return (o.ruido = b);
}
// eco de salão de pedra: ruído que some em ~2 s, um pouco diferente em cada ouvido
function impulso(ctx) {
  const o = daCtx(ctx); if (o.impulso) return o.impulso;
  const dura = 2.1, n = Math.floor(ctx.sampleRate * dura), b = ctx.createBuffer(2, n, ctx.sampleRate), ent = ctx.sampleRate * .012;
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c); let x = 7 + c * 99991;
    for (let i = 0; i < n; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; d[i] = (((x >>> 0) / 4294967296) * 2 - 1) * Math.pow(1 - i / n, 3.4) * Math.min(1, i / ent); }
  }
  return (o.impulso = b);
}

/** A cadeia de cada voz: filtro (ou formantes do coro) e posição no estéreo. Devolve {nome da voz: entrada}. */
export function montarVozes(ctx, destino, faixa) {
  const entradas = {};
  for (const v of faixa.vozes) {
    const ent = ctx.createGain(), saida = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain();
    if (saida.pan) saida.pan.value = v.pan || 0;
    saida.connect(destino);
    const ins = INSTRUMENTOS[v.tipo];
    if (ins?.formantes) {
      for (const [f, q, g] of ins.formantes) { const bp = ctx.createBiquadFilter(), ga = ctx.createGain(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; ga.gain.value = g * 2.2; ent.connect(bp).connect(ga).connect(saida); }
    } else if (ins?.filtro) {
      const f = ctx.createBiquadFilter(); [f.type, f.frequency.value, f.Q.value] = ins.filtro; ent.connect(f).connect(saida);
    } else ent.connect(saida);
    entradas[v.nome] = ent;
  }
  return entradas;
}

function nota(ctx, destino, t, dur, n, v) {
  const ins = INSTRUMENTOS[v.tipo], f0 = freq(n), g = ctx.createGain();
  const fim = Math.max(t + Math.max(.04, dur), t + ins.a + .01), r = ins.r ?? .1;
  const parar = ins.dedilhado ? Math.min(fim + .25, t + ins.dedilhado * 1.4) : fim + r * 2.6;
  // volume: ataque, queda, sustentação e soltura (dedilhados decaem sozinhos)
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v.vol, t + ins.a);
  if (ins.dedilhado) g.gain.setTargetAtTime(0, t + ins.a, ins.dedilhado / 4.5);
  else if (ins.d) g.gain.setTargetAtTime(v.vol * ins.s, t + ins.a, ins.d / 3);
  g.gain.setTargetAtTime(0, ins.dedilhado ? Math.max(fim, parar - .2) : fim, ins.dedilhado ? .04 : r / 3);
  let alvo = g;
  if (ins.envFiltro) {   // metais: o som abre no começo da nota e assenta
    const [de, pico, sus] = ins.envFiltro, f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .8;
    f.frequency.setValueAtTime(de, t); f.frequency.linearRampToValueAtTime(pico, t + .07); f.frequency.setTargetAtTime(sus, t + .07, .12);
    f.connect(g); alvo = f;
  }
  g.connect(destino);
  const oscs = [];
  if (ins.onda) { const o = ctx.createOscillator(); o.setPeriodicWave(onda(ctx, ins.onda)); o.frequency.value = f0; o.connect(alvo); oscs.push(o); }
  else for (const [forma, cents, vol] of ins.osc) {
    const o = ctx.createOscillator(), ga = ctx.createGain(); o.type = forma; o.frequency.value = f0; o.detune.value = cents;
    ga.gain.value = vol / ins.osc.length; o.connect(ga).connect(alvo); oscs.push(o);
  }
  if (ins.vib && dur > ins.vib[2]) {   // vibrato nas notas longas
    const lfo = ctx.createOscillator(), prof = ctx.createGain(); lfo.frequency.value = ins.vib[0];
    prof.gain.setValueAtTime(0, t); prof.gain.linearRampToValueAtTime(0, t + ins.vib[2]); prof.gain.linearRampToValueAtTime(ins.vib[1], t + ins.vib[2] + .25);
    lfo.connect(prof); for (const o of oscs) prof.connect(o.detune);
    lfo.start(t); lfo.stop(parar);
  }
  if (ins.sopro) {   // o ar da flauta
    const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), gs = ctx.createGain(); s.buffer = ruido(ctx); s.loop = true;
    bp.type = 'bandpass'; bp.frequency.value = f0 * 2; bp.Q.value = 2.5;
    gs.gain.setValueAtTime(0, t); gs.gain.linearRampToValueAtTime(v.vol * ins.sopro, t + .05); gs.gain.setTargetAtTime(v.vol * ins.sopro * .4, t + .05, .08); gs.gain.setTargetAtTime(0, fim, .05);
    s.connect(bp).connect(gs).connect(destino); s.start(t, Math.random() * .5); s.stop(parar);
  }
  for (const o of oscs) { o.start(t); o.stop(parar); }
}

function percussao(ctx, destino, t, tipo, vol) {
  const g = ctx.createGain(); g.gain.value = vol; g.connect(destino);
  const tom = (forma, de, ate, queda, nivel, dura) => {
    const o = ctx.createOscillator(), go = ctx.createGain(); o.type = forma;
    o.frequency.setValueAtTime(de, t); o.frequency.exponentialRampToValueAtTime(ate, t + queda);
    go.gain.setValueAtTime(nivel, t); go.gain.exponentialRampToValueAtTime(.001, t + dura);
    o.connect(go).connect(g); o.start(t); o.stop(t + dura + .05);
  };
  const chiado = (filtro, f, q, nivel, dura) => {
    const s = ctx.createBufferSource(), fi = ctx.createBiquadFilter(), gs = ctx.createGain(); s.buffer = ruido(ctx);
    fi.type = filtro; fi.frequency.value = f; fi.Q.value = q;
    gs.gain.setValueAtTime(nivel, t); gs.gain.exponentialRampToValueAtTime(.001, t + dura);
    s.connect(fi).connect(gs).connect(g); s.start(t, Math.random() * .4); s.stop(t + dura + .05);
  };
  if (tipo === 'k') tom('sine', 115, 45, .12, .9, .28);
  else if (tipo === 'b') { tom('sine', 72, 36, .3, 1, .8); chiado('lowpass', 220, .5, .5, .3); }
  else if (tipo === 's') { chiado('bandpass', 2300, .6, .55, .2); tom('triangle', 200, 150, .06, .25, .1); }
  else if (tipo === 'h') { chiado('highpass', 7000, .5, .22, .07); chiado('bandpass', 5200, 4, .12, .12); }
  else if (tipo === 'o') chiado('highpass', 6000, .4, .14, .55);
  else if (tipo === 'c') { chiado('highpass', 3800, .3, .3, 2.2); chiado('bandpass', 7500, 1, .15, 1.4); }
  else if (tipo === 't' || tipo === 'T') {
    const f = tipo === 't' ? 73.4 : 98;   // Ré e Sol graves
    tom('sine', f * 1.04, f, .06, .85, 1.7); tom('triangle', f * 2.02, f * 2, .05, .18, .7); chiado('lowpass', 380, .6, .35, .1);
  }
}

/** Toca um passo da faixa a partir do tempo t (todas as vozes daquele passo). entradas: de montarVozes. */
export function tocarPasso(ctx, entradas, faixa, passo, t) {
  for (const {voz, ev} of faixa.porPasso[passo]) {
    const destino = entradas[voz.nome];
    if (ev.bat) { for (const b of [].concat(ev.bat)) percussao(ctx, destino, t, b, voz.vol); continue; }
    const dur = ev.dur * faixa.dtPasso * (voz.gate ?? .95);
    for (const n of ev.notas) nota(ctx, destino, t, dur, n, voz);
  }
}

/** Saída com volume, eco de salão e um compressor leve (nada estoura). Devolve o ganho de volume. */
export function criarSaida(ctx, {eco = .3} = {}) {
  const volume = ctx.createGain(), seco = ctx.createGain(), molhado = ctx.createGain(), sala = ctx.createConvolver(), comp = ctx.createDynamicsCompressor();
  sala.buffer = impulso(ctx); molhado.gain.value = eco;
  comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = .01; comp.release.value = .25;
  volume.connect(seco).connect(comp); volume.connect(sala).connect(molhado).connect(comp); comp.connect(ctx.destination);
  return volume;
}

/** Tocador em loop com troca suave de faixa. tocar(faixa|null); parar(); atual(). */
export function criarTocador(ctx, destino, {antes = .2, tique = 40} = {}) {
  let faixa = null, passo = 0, proxT = 0, timer = null, bus = null, entradas = null;
  function agendar() {
    if (!faixa) return;
    const ate = ctx.currentTime + antes;
    if (proxT < ctx.currentTime) proxT = ctx.currentTime + .03;   // voltou de uma pausa: não toca o atraso todo de uma vez
    while (proxT < ate) { tocarPasso(ctx, entradas, faixa, passo, proxT); proxT += faixa.dtPasso; passo = (passo + 1) % faixa.total; }
  }
  function tocar(nova) {
    if (nova === faixa) return;
    const t = ctx.currentTime;
    if (bus) { const velho = bus; velho.gain.cancelScheduledValues(t); velho.gain.setValueAtTime(velho.gain.value, t); velho.gain.linearRampToValueAtTime(0, t + 1.2); setTimeout(() => velho.disconnect(), 3500); }
    faixa = nova; passo = 0; bus = null; entradas = null;
    if (!nova) { clearInterval(timer); timer = null; return; }
    bus = ctx.createGain(); bus.connect(destino); entradas = montarVozes(ctx, bus, nova);
    bus.gain.setValueAtTime(0, t); bus.gain.linearRampToValueAtTime(1, t + 1.5);
    proxT = t + .5;   // a nova entra enquanto a velha some
    if (!timer) timer = setInterval(agendar, tique);
    agendar();
  }
  return {tocar, parar:() => tocar(null), atual:() => faixa?.nome || null, agendar};
}

/** Grava alguns segundos de uma trilha (OfflineAudioContext, estéreo): para ouvir uma prévia fora do jogo. */
export async function renderizar(def, segundos, taxa = 44100) {
  const faixa = prepararFaixa(def), ctx = new OfflineAudioContext(2, Math.ceil(segundos * taxa), taxa);
  const saida = criarSaida(ctx); saida.gain.value = .8;
  const entradas = montarVozes(ctx, saida, faixa);
  for (let t = .05, p = 0; t < segundos - 2; t += faixa.dtPasso, p = (p + 1) % faixa.total) tocarPasso(ctx, entradas, faixa, p, t);
  const b = await ctx.startRendering();
  return [b.getChannelData(0), b.getChannelData(1)];
}
