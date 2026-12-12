// Teclas configuráveis (a parte sem tela, testável). Cada ação tem duas teclas (principal e alternativa) e cada modo de
// movimento (mouse ou WASD) tem as suas teclas de fábrica. O jogador troca as que quiser; só as trocadas ficam guardadas
// neste aparelho. Uma tecla faz uma ação só por modo: dar a tecla para outra ação tira ela da anterior.
export const CHAVE_TECLAS = 'rupterya-teclas';
export const ACOES = [
  {id:'hab1', grupo:'Habilidades', nome:'Habilidade 1', mouse:['KeyQ', 'Digit1'], wasd:['Digit1', '']},
  {id:'hab2', grupo:'Habilidades', nome:'Habilidade 2', mouse:['KeyW', 'Digit2'], wasd:['Digit2', '']},
  {id:'hab3', grupo:'Habilidades', nome:'Habilidade 3', mouse:['KeyE', 'Digit3'], wasd:['Digit3', '']},
  {id:'hab4', grupo:'Habilidades', nome:'Suprema', mouse:['KeyR', 'Digit4'], wasd:['Digit4', '']},
  {id:'cima', grupo:'Movimento', nome:'Andar para cima', mouse:['', ''], wasd:['KeyW', '']},
  {id:'esquerda', grupo:'Movimento', nome:'Andar para a esquerda', mouse:['', ''], wasd:['KeyA', '']},
  {id:'baixo', grupo:'Movimento', nome:'Andar para baixo', mouse:['', ''], wasd:['KeyS', '']},
  {id:'direita', grupo:'Movimento', nome:'Andar para a direita', mouse:['', ''], wasd:['KeyD', '']},
  {id:'atacar', grupo:'Combate', nome:'Atacar o mais perto (segure para continuar)', mouse:['', ''], wasd:['Space', '']},
  {id:'atacarCursor', grupo:'Combate', nome:'Atacar no cursor (kitar)', mouse:['KeyA', ''], wasd:['', '']},
  {id:'parar', grupo:'Combate', nome:'Parar', mouse:['KeyS', ''], wasd:['', '']},
  {id:'pocaoVida', grupo:'Combate', nome:'Poção de vida', mouse:['Digit5', ''], wasd:['Digit5', '']},
  {id:'pocaoMana', grupo:'Combate', nome:'Poção de mana', mouse:['Digit6', ''], wasd:['Digit6', '']},
  {id:'bolsa', grupo:'Combate', nome:'Saquear bolsa (caçada Perigosa)', mouse:['KeyF', ''], wasd:['KeyF', '']},
  {id:'mochila', grupo:'Janelas', nome:'Mochila', mouse:['KeyI', 'KeyB'], wasd:['KeyI', 'KeyB']},
  {id:'montar', grupo:'Janelas', nome:'Montar e desmontar', mouse:['KeyM', ''], wasd:['KeyM', '']},
  {id:'auto', grupo:'Janelas', nome:'Automático', mouse:['KeyT', ''], wasd:['KeyT', '']},
  {id:'grupo', grupo:'Janelas', nome:'Grupo', mouse:['KeyG', ''], wasd:['KeyG', '']},
  {id:'reviver', grupo:'Janelas', nome:'Reviver', mouse:['Enter', ''], wasd:['Enter', '']},
  {id:'trocarHeroi', grupo:'Janelas', nome:'Trocar de herói', mouse:['KeyH', ''], wasd:['KeyH', '']},
];
export const IDS = ACOES.map(a => a.id);
export const MOVIMENTO = ['cima', 'esquerda', 'baixo', 'direita'];
// teclas que ficam com o jogo e o navegador: Esc cancela, Tab navega, as setas sempre andam, Shift anda devagar,
// F7 ajusta o HUD, F8 e F9 são da equipe, F5 recarrega, F11 tela cheia, F12 ferramentas
export const RESERVADAS = new Set(['Escape', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight',
  'F5', 'F7', 'F8', 'F9', 'F11', 'F12', 'MetaLeft', 'MetaRight', 'ContextMenu', 'CapsLock', 'NumLock', 'ScrollLock', 'PrintScreen']);
const valida = c => typeof c === 'string' && /^[A-Za-z0-9]{1,24}$/.test(c) && !RESERVADAS.has(c);

// guardado: {mouse:{acao:[principal, alternativa]}, wasd:{...}} só com as ações trocadas; qualquer coisa estranha some
export function normalizarTeclas(x) {
  const r = {mouse:{}, wasd:{}};
  for (const m of ['mouse', 'wasd']) {
    const fonte = x && typeof x === 'object' && x[m] && typeof x[m] === 'object' ? x[m] : {};
    for (const id of IDS) {
      const v = fonte[id];
      if (Array.isArray(v)) r[m][id] = [0, 1].map(i => (valida(v[i]) ? v[i] : ''));
    }
    // uma tecla, uma ação: na ordem da lista, a primeira fica com ela
    const usadas = new Set(), mapa = teclasDoModo(m, r);
    for (const id of IDS) for (let i = 0; i < 2; i++) {
      const c = mapa[id][i]; if (!c) continue;
      if (usadas.has(c)) { r[m][id] = [...mapa[id]]; r[m][id][i] = ''; mapa[id][i] = ''; } else usadas.add(c);
    }
  }
  return r;
}
// as duas teclas de cada ação no modo (as trocadas pelo jogador por cima das de fábrica)
export function teclasDoModo(modo, custom) {
  const m = modo === 'wasd' ? 'wasd' : 'mouse', c = custom?.[m] || {}, r = {};
  for (const a of ACOES) r[a.id] = Array.isArray(c[a.id]) ? [c[a.id][0] || '', c[a.id][1] || ''] : [...a[m]];
  return r;
}
export function acoesDaTecla(mapa, code) {
  if (!code) return [];
  const r = [];
  for (const id of IDS) if (mapa[id][0] === code || mapa[id][1] === code) r.push(id);
  return r;
}
// põe a tecla numa ação (ou tira, com code vazio). Devolve as trocas novas e as ações que perderam a tecla.
export function definirTecla(custom, modo, acao, slot, code) {
  const m = modo === 'wasd' ? 'wasd' : 'mouse', novo = normalizarTeclas(custom), saiu = [];
  if (!IDS.includes(acao) || ![0, 1].includes(slot)) return {custom:novo, saiu, ok:false};
  if (code && !valida(code)) return {custom:novo, saiu, ok:false, reservada:RESERVADAS.has(code)};
  const mapa = teclasDoModo(m, novo);
  if (code) for (const id of IDS) for (let i = 0; i < 2; i++) {
    if ((id !== acao || i !== slot) && mapa[id][i] === code) { mapa[id][i] = ''; novo[m][id] = [...mapa[id]]; if (id !== acao) saiu.push(id); }
  }
  mapa[acao][slot] = code || '';
  novo[m][acao] = [...mapa[acao]];
  // a ação que voltou a ser igual à de fábrica não precisa ficar guardada
  for (const a of ACOES) if (novo[m][a.id] && novo[m][a.id][0] === a[m][0] && novo[m][a.id][1] === a[m][1]) delete novo[m][a.id];
  return {custom:novo, saiu, ok:true};
}
export function restaurarModo(custom, modo) { const novo = normalizarTeclas(custom); novo[modo === 'wasd' ? 'wasd' : 'mouse'] = {}; return novo; }
export const trocado = (custom, modo) => Object.keys(custom?.[modo === 'wasd' ? 'wasd' : 'mouse'] || {}).length > 0;

const NOMES = {Space:'Espaço', Enter:'Enter', NumpadEnter:'Enter (num)', Backspace:'Backspace', Delete:'Delete', Insert:'Insert', Home:'Home',
  End:'End', PageUp:'PgUp', PageDown:'PgDn', ControlLeft:'Ctrl', ControlRight:'Ctrl dir.', AltLeft:'Alt', AltRight:'AltGr',
  Backquote:'`', Minus:'-', Equal:'=', BracketLeft:'[', BracketRight:']', Backslash:'\\', Semicolon:';', Quote:"'", Comma:',', Period:'.',
  Slash:'/', IntlBackslash:'\\', IntlRo:'/', NumpadAdd:'Num +', NumpadSubtract:'Num -', NumpadMultiply:'Num *', NumpadDivide:'Num /',
  NumpadDecimal:'Num ,'};
// nome da tecla na tela; layout: o mapa do teclado do jogador (navigator.keyboard), quando o navegador dá
export function nomeTecla(code, layout = null) {
  if (!code) return '';
  let m = /^Key([A-Z])$/.exec(code); if (m) return m[1];
  m = /^Digit(\d)$/.exec(code); if (m) return m[1];
  m = /^Numpad(\d)$/.exec(code); if (m) return 'Num ' + m[1];
  if (/^F\d{1,2}$/.test(code)) return code;
  const l = layout?.get?.(code); if (l && l.trim()) return l.toUpperCase();
  return NOMES[code] || code;
}
