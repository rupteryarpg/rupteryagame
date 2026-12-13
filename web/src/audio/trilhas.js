// As músicas do jogo, compostas para cá (originais), no jeito das trilhas de orquestra dos RPGs e MMORPGs clássicos:
// épicas, mas com o som nostálgico dos 16 bits (src/audio/chip.js). Uma por ambiente:
//   guilda (Salão da Guilda e menu), cemiterio, floresta (Grandes Estepes), catacumba (andares), cripta (andares dos
//   vampiros) e chefe (quando um chefe está perto).
// Cada palavra é uma semicolcheia (ver lerVoz em src/audio/chip.js); "|" separa os compassos de 16 passos.
// A melodia é escrita à mão; baixo, harpejos, acordes e percussão saem das cifras (funções abaixo).
import { midi } from './chip.js';

const NOMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const nome = m => NOMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
// cifra → notas (MIDI): "Am", "F#m", "Bb", "B7", "E°"; a fundamental fica entre "de" e "de"+11
function acorde(cifra, de) {
  const m = /^([A-G](?:#|b)?)(m|°|7)?$/.exec(cifra);
  if (!m) throw new Error('cifra inválida: ' + cifra);
  let r = midi(m[1] + '4'); while (r < de) r += 12; while (r >= de + 12) r -= 12;
  const tipo = m[2] || '';
  return [r, r + (tipo === 'm' || tipo === '°' ? 3 : 4), r + (tipo === '°' ? 6 : 7)];
}
const compasso = t => t.join(' ');
// um compasso por item da progressão; um item pode ser [cifra, cifra] (meio compasso cada)
const porCompasso = (prog, inteiro, meio) => prog.map(c => compasso(Array.isArray(c) ? [...meio(c[0]), ...meio(c[1])] : inteiro(c))).join(' | ');
const hold = n => Array(n).fill('-');
const pausa = n => Array(n).fill('.');

// ---- baixos (triângulo)
const BAIXO = 40;   // E2: a fundamental do baixo fica entre E2 e D#3
const baixoValsa = prog => porCompasso(prog,
  c => { const [r] = acorde(c, BAIXO); return [nome(r), ...hold(3), nome(r - 5), ...hold(3), nome(r), ...hold(3), nome(r - 5), ...hold(3)]; },
  c => { const [r] = acorde(c, BAIXO); return [nome(r), ...hold(3), nome(r - 5), ...hold(3)]; });
const baixoOitavas = prog => porCompasso(prog,
  c => { const [r] = acorde(c, BAIXO); return Array(8).fill([nome(r), nome(r + 12)]).flat(); },
  c => { const [r] = acorde(c, BAIXO); return Array(4).fill([nome(r), nome(r + 12)]).flat(); });
const baixoLento = prog => porCompasso(prog,
  c => { const [r] = acorde(c, BAIXO); return [nome(r), ...hold(7), nome(r), ...hold(3), nome(r - 5), ...hold(3)]; },
  c => { const [r] = acorde(c, BAIXO); return [nome(r), ...hold(7)]; });
const baixoCatacumba = prog => porCompasso(prog,
  c => { const [r] = acorde(c, BAIXO); return [nome(r), '.', nome(r), '.', nome(r + 12), '.', nome(r), '.', nome(r + 10), '.', nome(r), '.', nome(r + 7), '.', nome(r), '.']; },
  c => { const [r] = acorde(c, BAIXO); return [nome(r), '.', nome(r), '.', nome(r + 12), '.', nome(r + 7), '.']; });
// ---- harpejos e sinos
const HARP = 57;    // A3
const harpejo8 = prog => porCompasso(prog,
  c => { const [a, b, d] = acorde(c, HARP).map(nome); return [a, '.', b, '.', d, '.', b, '.', a, '.', b, '.', d, '.', b, '.']; },
  c => { const [a, b, d] = acorde(c, HARP).map(nome); return [a, '.', b, '.', d, '.', b, '.']; });
const harpejo16 = (prog, de = HARP + 7) => porCompasso(prog,
  c => { const [a, b, d] = acorde(c, de).map(nome); return Array(4).fill([a, b, d, b]).flat(); },
  c => { const [a, b, d] = acorde(c, de).map(nome); return Array(2).fill([a, b, d, b]).flat(); });
const sino = prog => porCompasso(prog,
  c => { const [, , q] = acorde(c, 72); return [...pausa(8), nome(q), ...hold(3), ...pausa(4)]; },
  c => [...pausa(8)]);
// acordes longos (cordas, coro, órgão): um por compasso
const pad = (prog, de = 52) => porCompasso(prog,
  c => [acorde(c, de).map(nome).join('+'), ...hold(15)],
  c => [acorde(c, de).map(nome).join('+'), ...hold(7)]);
// trompas: fundamental e quinta em mínimas
const trompas = prog => porCompasso(prog,
  c => { const [r, , q] = acorde(c, 50); const a = nome(r) + '+' + nome(q); return [a, ...hold(7), a, ...hold(7)]; },
  c => { const [r, , q] = acorde(c, 50); return [nome(r) + '+' + nome(q), ...hold(7)]; });
// percussão por seção de 8 compassos: o primeiro abre (prato), o último vira
const secoes = (n, inicio, normal, fim) => Array.from({length:n}, (_, i) => (i % 8 === 0 ? inicio : i % 8 === 7 ? fim : normal)).join(' | ');
// ---- bateria
const bat = (padrao, n, virada = null) => Array.from({length:n}, (_, i) => (virada && i === n - 1 ? virada : padrao)).join(' | ');

// ================================================================ Salão da Guilda (taverna aconchegante, Ré maior)
// flauta com harpa, cordas suaves e pizzicato: a música da cidade, a que dá saudade
const GUILDA_A = ['D', 'A', 'Bm', 'G', 'D', 'A', ['G', 'A'], 'D'];
const GUILDA_B = ['Bm', 'F#m', 'G', 'D', 'Em', 'A', ['Bm', 'G'], 'A'];
const GUILDA = [...GUILDA_A, ...GUILDA_B];
const guilda = {nome:'guilda', titulo:'Salão da Guilda', bpm:96, vozes:{
  melodia:{tipo:'flauta', vol:.24, gate:.92, pan:.1, notas:[
    'A4 - D5 - E5 - F#5 - - - E5 - D5 - . .', 'E5 - - - C#5 - A4 - B4 - C#5 - E5 - - -',
    'F#5 - - - D5 - B4 - D5 - F#5 - B5 - A5 -', 'G5 - - - F#5 - E5 - D5 - - - B4 - - -',
    'A4 - D5 - E5 - F#5 - A5 - - - F#5 - D5 -', 'E5 - - - C#5 - E5 - A5 - G5 - F#5 - E5 -',
    'D5 - B4 - G4 - B4 - C#5 - E5 - A4 - C#5 -', 'D5 - - - - - - - . . . . . . . .',
    'B4 - - - D5 - F#5 - B5 - - - A5 - F#5 -', 'C#5 - - - F#5 - A5 - G#5 - F#5 - E5 - C#5 -',
    'D5 - - - G5 - B5 - A5 - G5 - F#5 - E5 -', 'F#5 - - - - - D5 - A4 - - - D5 - E5 -',
    'G5 - - - E5 - B4 - E5 - G5 - B5 - G5 -', 'A5 - - - E5 - C#5 - E5 - A5 - G5 - E5 -',
    'F#5 - - - D5 - B4 - G5 - - - D5 - B4 -', 'A4 - B4 - C#5 - D5 - E5 - - - - - - -',
  ].join(' | ')},
  harpa:{tipo:'harpa', vol:.2, pan:-.35, notas:harpejo8(GUILDA)},
  cordas:{tipo:'cordas', vol:.07, pan:.25, notas:pad(GUILDA, 50)},
  baixo:{tipo:'pizz', vol:0.3, notas:baixoValsa(GUILDA)},
  percussao:{tipo:'bateria', vol:.32, pan:.15, notas:secoes(16, 'o . . . h . . . k . . . h . . .', 'k . . . h . . . k . . . h . . .', 'k . . . h . . . k . h . h . h h')},
}};

// ================================================================ Cemitério (lento e assombrado, Mi menor com o Fá frígio)
// violino sozinho sobre um coro distante, sinos e tímpano ao longe
const CEM_A = ['Em', 'C', 'Am', 'B', 'Em', 'F', 'Am', 'B7'];
const CEM_B = ['Em', 'Am', 'D', 'G', 'C', 'Am', 'F', 'B'];
const CEM = [...CEM_A, ...CEM_B];
const cemiterio = {nome:'cemiterio', titulo:'Cemitério', bpm:72, vozes:{
  melodia:{tipo:'violino', vol:0.24, gate:.97, pan:.15, notas:[
    'B4 - - - - - - - G4 - - - A4 - B4 -', 'C5 - - - - - - - B4 - A4 - G4 - - -',
    'A4 - - - - - E4 - A4 - B4 - C5 - - -', 'D#5 - - - - - - - B4 - - - - - - -',
    'E5 - - - - - - - D5 - B4 - G4 - - -', 'F5 - - - - - E5 - D5 - C5 - A4 - - -',
    'C5 - - - B4 - A4 - E4 - - - A4 - B4 -', 'D#5 - - - - - - - - - - - . . . .',
    'G5 - - - - - F#5 - E5 - - - B4 - - -', 'C5 - - - - - B4 - A4 - - - E5 - - -',
    'F#5 - - - - - E5 - D5 - - - A4 - - -', 'B4 - - - - - - - D5 - - - G5 - - -',
    'E5 - - - - - D5 - C5 - - - G4 - - -', 'A4 - - - C5 - - - E5 - - - A5 - - -',
    'A5 - - - G5 - F5 - E5 - D5 - C5 - - -', 'B4 - - - - - - - D#5 - - - F#5 - - -',
  ].join(' | ')},
  coro:{tipo:'coro', vol:0.1, gate:1, pan:-.2, notas:pad(CEM, 50)},
  sino:{tipo:'sino', vol:0.25, pan:-.45, notas:sino(CEM)},
  baixo:{tipo:'cello', vol:0.13, gate:.97, notas:baixoLento(CEM)},
  percussao:{tipo:'bateria', vol:.42, notas:Array.from({length:16}, (_, i) => (i % 2 ? '. . . . . . . . . . . . . . . .' : 't . . . . . . . . . . . . . . .')).join(' | ')},
}};

// ================================================================ Grandes Estepes (aventura épica, Lá menor)
// metais na melodia, trompas, cordas em spiccato, tímpanos e caixa militar
const FLO_A = ['Am', 'Am', 'F', 'G', 'Am', 'Am', ['F', 'G'], 'E'];
const FLO_B = ['Dm', 'Am', 'Dm', 'E', 'F', 'G', 'Am', 'E'];
const FLO = [...FLO_A, ...FLO_B];
const floresta = {nome:'floresta', titulo:'Grandes Estepes', bpm:128, vozes:{
  melodia:{tipo:'metais', vol:0.32, gate:.9, pan:.12, notas:[
    'E5 - - - A5 - - - B5 - C6 - B5 - A5 -', 'E5 - - - - - - - . . A4 - C5 - E5 -',
    'F5 - - - E5 - D5 - C5 - - - A4 - - -', 'B4 - - - C5 - D5 - G5 - - - - - - -',
    'E5 - - - A5 - - - B5 - C6 - D6 - E6 -', 'C6 - - - B5 - A5 - E5 - - - - - - -',
    'F5 - A5 - C6 - B5 - A5 - G5 - B5 - D6 -', 'G#5 - - - - - - - E5 - G#5 - B5 - E6 -',
    'F5 - - - A5 - - - D6 - - - C6 - A5 -', 'C6 - - - B5 - A5 - E5 - - - A5 - C6 -',
    'D6 - - - C6 - A5 - F5 - - - D5 - F5 -', 'E5 - - - - - G#5 - B5 - - - E6 - - -',
    'A5 - - - C6 - - - F6 - - - E6 - D6 -', 'D6 - - - B5 - G5 - D6 - - - G6 - - -',
    'E6 - - - C6 - A5 - E5 - A5 - C6 - B5 -', 'B5 - - - - - - - G#5 - - - E5 - - -',
  ].join(' | ').replace(/([A-G]#?b?)([56])/g, (m, n, o) => n + (+o - 1))},   // uma oitava abaixo: metal encorpado
  trompas:{tipo:'trompa', vol:0.07, gate:.95, pan:-.3, notas:trompas(FLO)},
  cordas:{tipo:'spiccato', vol:0.11, gate:.5, pan:.35, notas:harpejo16(FLO)},
  baixo:{tipo:'baixoCordas', vol:0.14, gate:.6, notas:baixoOitavas(FLO)},
  percussao:{tipo:'bateria', vol:0.27, notas:secoes(16, 'b+c . . . s . . s t . . . s . s .', 't . . . s . . s T . . . s . s .', 't . t . s s s s T T t t s s s s')},
}};

// ================================================================ Catacumbas (tensão, Ré menor)
// trompa melancólica, coro grave, pizzicato e tímpano como um coração
const CAT_A = ['Dm', 'Dm', 'Bb', 'A', 'Dm', 'Gm', ['Bb', 'A'], 'Dm'];
const CAT_B = ['Gm', 'Dm', 'Eb', 'A', 'Gm', 'Dm', 'E°', 'A'];
const CAT = [...CAT_A, ...CAT_B];
const catacumba = {nome:'catacumba', titulo:'Catacumbas', bpm:96, vozes:{
  melodia:{tipo:'trompa', vol:.24, gate:.9, pan:.1, notas:[
    'D5 - - - F5 - - - E5 - D5 - C#5 - D5 -', 'A5 - - - - - - - . . . . A4 - D5 -',
    'F5 - - - D5 - Bb4 - D5 - F5 - Bb5 - A5 -', 'G5 - - - E5 - C#5 - A4 - - - - - - -',
    'D5 - - - F5 - A5 - D6 - - - C6 - A5 -', 'Bb5 - - - A5 - G5 - D5 - - - G5 - Bb5 -',
    'D6 - C6 - Bb5 - A5 - G5 - F5 - E5 - C#5 -', 'D5 - - - - - - - . . . . . . . .',
    'G5 - - - Bb5 - - - A5 - G5 - F5 - D5 -', 'F5 - - - E5 - D5 - A4 - - - D5 - F5 -',
    'G5 - - - Eb5 - Bb4 - Eb5 - G5 - Bb5 - G5 -', 'A5 - - - - - G5 - F5 - E5 - C#5 - A4 -',
    'Bb4 - - - D5 - G5 - Bb5 - - - A5 - G5 -', 'F5 - - - A5 - D6 - - - C6 - A5 - F5 -',
    'G#5 - - - F5 - D5 - B4 - - - D5 - F5 -', 'E5 - - - C#5 - A4 - E5 - - - A5 - - -',
  ].join(' | ').replace(/([A-G]#?b?)([456])/g, (m, n, o) => n + (+o - 1))},
  coro:{tipo:'coro', vol:0.09, gate:1, pan:-.25, notas:pad(CAT, 50)},
  pizz:{tipo:'pizz', vol:.22, pan:.35, notas:harpejo8(CAT)},
  baixo:{tipo:'cello', vol:.17, gate:.65, notas:baixoCatacumba(CAT)},
  percussao:{tipo:'bateria', vol:0.24, notas:secoes(16, 't+o . . . . . . . t . . . . . T .', 't . . . . . . . t . . . . . T .', 't . . . . . . . t . t . T . T T')},
}};

// ================================================================ Cripta dos Vampiros (castelo gótico, Dó menor barroco)
// violino virtuoso, órgão de tubos, cravo e tímpanos
const CRI_A = ['Cm', 'G', 'Ab', 'Eb', 'Fm', 'Cm', ['D°', 'G'], 'Cm'];
const CRI_B = ['Ab', 'Bb', 'Gm', 'Cm', 'Fm', 'G', ['Ab', 'G'], 'Cm'];
const CRI = [...CRI_A, ...CRI_B];
const cripta = {nome:'cripta', titulo:'Cripta dos Vampiros', bpm:112, vozes:{
  melodia:{tipo:'violino', vol:0.28, gate:.9, pan:.15, notas:[
    'C5 - Eb5 - G5 - C6 - B5 - C6 - D6 - Eb6 -', 'D6 - - - B5 - G5 - D5 - - - G5 - B5 -',
    'C6 - - - Ab5 - Eb5 - C5 - - - Eb5 - Ab5 -', 'G5 - - - - - Bb5 - G5 - Eb5 - Bb4 - - -',
    'Ab5 - - - F5 - C5 - F5 - Ab5 - C6 - Ab5 -', 'G5 - - - Eb5 - C5 - G4 - - - C5 - Eb5 -',
    'F5 - Ab5 - D6 - C6 - B5 - D6 - G5 - B5 -', 'C6 - - - - - - - G5 - Eb5 - C5 - - -',
    'Eb6 - - - C6 - Ab5 - Eb5 - - - Ab5 - C6 -', 'D6 - - - Bb5 - F5 - D5 - - - F5 - Bb5 -',
    'D6 - - - - - Bb5 - G5 - - - D5 - G5 -', 'Eb6 - - - D6 - C6 - G5 - - - - - - -',
    'F5 - Ab5 - C6 - F6 - Eb6 - Db6 - C6 - Ab5 -', 'B5 - - - D6 - - - F6 - - - D6 - B5 -',
    'C6 - Eb6 - Ab6 - G6 - F6 - D6 - B5 - G5 -', 'C6 - - - - - - - - - - - . . . .',
  ].join(' | ').replace(/([A-G]#?b?)([456])/g, (m, n, o) => n + (+o - 1))},
  orgao:{tipo:'orgao', vol:0.04, gate:1, pan:-.2, notas:pad(CRI, 48)},
  cravo:{tipo:'cravo', vol:.11, pan:.4, notas:harpejo16(CRI)},
  baixo:{tipo:'cello', vol:0.12, gate:.85, notas:baixoValsa(CRI)},
  percussao:{tipo:'bateria', vol:0.22, notas:secoes(16, 't+c . . . . . . . T . . . . . . .', 't . . . . . . . T . . . . . . .', 't . . . t . . . T . T . t t t t')},
}};

// ================================================================ Chefe (batalha épica, Mi menor)
// metais, coro forte, cordas em spiccato e toda a percussão
const CHEFE = ['Em', ['C', 'D'], 'Em', ['C', 'B'], 'Em', ['C', 'D'], 'Em', ['C', 'B']];
const chefe = {nome:'chefe', titulo:'Chefe', bpm:144, vozes:{
  melodia:{tipo:'metais', vol:0.34, gate:.85, pan:.1, notas:[
    'E5 - G5 - B5 - E6 - D#6 - E6 - B5 - G5 -', 'C6 - - - B5 - A5 - D6 - - - C6 - A5 -',
    'B5 - - - G5 - E5 - B5 - - - E6 - G6 -', 'F#6 - E6 - D#6 - C6 - B5 - - - - - - -',
    'E6 - - - B5 - - - G5 - A5 - B5 - E6 -', 'G6 - - - E6 - C6 - F#6 - - - D6 - A5 -',
    'B5 - E6 - G6 - B6 - A6 - G6 - F#6 - E6 -', 'D#6 - - - - - - - B5 - D#6 - F#6 - B6 -',
  ].join(' | ').replace(/([A-G]#?b?)([56])/g, (m, n, o) => n + (+o - 1))},
  coro:{tipo:'coro', vol:0.1, gate:1, pan:-.2, notas:pad(CHEFE, 52)},
  cordas:{tipo:'spiccato', vol:0.11, gate:.5, pan:.35, notas:harpejo16(CHEFE)},
  baixo:{tipo:'baixoCordas', vol:0.15, gate:.6, notas:baixoOitavas(CHEFE)},
  percussao:{tipo:'bateria', vol:0.22, notas:secoes(8, 'b+c . s . t . s . b . s . T . s s', 'b . s . t . s . b . s . T . s s', 'b . s . t . s s T T t t s s s s')},
}};

export const TRILHAS = Object.freeze({guilda, cemiterio, floresta, catacumba, cripta, chefe});
// qual música toca em cada mapa. As áreas das Grandes Estepes (floresta1, floresta2...) tocam a da floresta; os
// andares tocam a das catacumbas, menos os dos vampiros (Cripta Carmesim, Corte dos Vampiros, Trono do Lich).
export const MAPA_TRILHA = Object.freeze({menu:'guilda', cidade:'guilda', cemiterio:'cemiterio', floresta:'floresta', catacumba:'catacumba',
  andar3:'catacumba', andar4:'cripta', andar5:'catacumba', andar6:'catacumba', andar7:'cripta', andar8:'cripta'});
export const trilhaDoMapa = mapa => MAPA_TRILHA[mapa] || (/^floresta/.test(mapa) ? 'floresta' : /^andar/.test(mapa) ? 'catacumba' : 'guilda');
