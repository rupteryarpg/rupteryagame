// Catálogo de itens do ranking em texto curto (o motor da Edge Function rp-ranking vai inteiro na publicação, então
// quanto menor, melhor). Uma linha por peça base, com as variações de nível dela:
//   anel_osso|5c3v20;15c5v40;...      →  anel_osso_nv5 {st:{critico:3, vida:20}, nivelItem:5}, anel_osso_nv15 ...
//   variação: [N do _nvN][@nível, se não for N (ou 1)][#conjunto#]atributos (uma letra + número)
export const LETRAS = Object.freeze({v:'vida', m:'mana', d:'dano', b:'danoBase', f:'defesa', r:'resMagica', l:'vel', g:'regen', a:'velAtq', e:'recarga', c:'critico', x:'danoCritico'});
const CHAVE_LETRA = Object.fromEntries(Object.entries(LETRAS).map(([l, k]) => [k, l]));
const numero = n => { const t = String(Math.round(n * 1e6) / 1e6); if (/e/i.test(t)) throw new Error('número fora do formato: ' + n); return t; };

/** {id: {st, conj?, nivelItem?}} → texto */
export function escreverCatalogo(ITENS) {
  const grupos = new Map();
  for (const [id, it] of Object.entries(ITENS)) {
    const m = /^(.+)_nv(\d+)$/.exec(id), base = m ? m[1] : id, suf = m ? m[2] : '';
    const nivelPadrao = suf ? +suf : 1, niv = it.nivelItem || 1;
    let v = suf + (niv !== nivelPadrao ? '@' + niv : '') + (it.conj ? '#' + it.conj + '#' : '');
    for (const [k, n] of Object.entries(it.st || {})) { if (!CHAVE_LETRA[k]) throw new Error('atributo sem letra: ' + k); v += CHAVE_LETRA[k] + numero(n); }
    if (!grupos.has(base)) grupos.set(base, []);
    grupos.get(base).push(v);
  }
  return [...grupos].map(([b, vs]) => b + '|' + vs.join(';')).join('\n');
}
/** texto → {id: {st, conj?, nivelItem?}} */
export function lerCatalogo(texto) {
  const ITENS = {};
  for (const linha of String(texto).split('\n')) {
    if (!linha) continue;
    const i = linha.indexOf('|'), base = linha.slice(0, i);
    for (const v of linha.slice(i + 1).split(';')) {
      const m = /^(\d*)(?:@(\d+))?(?:#([^#]+)#)?(.*)$/.exec(v);
      const it = {st:{}}, niv = m[2] ? +m[2] : m[1] ? +m[1] : 1;
      if (m[3]) it.conj = m[3];
      if (niv !== 1) it.nivelItem = niv;
      for (const [, l, n] of m[4].matchAll(/([a-z])(-?\d+(?:\.\d+)?)/g)) it.st[LETRAS[l]] = +n;
      ITENS[m[1] ? base + '_nv' + m[1] : base] = it;
    }
  }
  return ITENS;
}
