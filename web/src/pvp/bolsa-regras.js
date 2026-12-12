// Bolsa de saque do PvP: regras puras, usadas pelo jogo (src/pvp/bolsas.js) e pelo servidor (servidor/motor.js).
// Quem morre numa caçada Perigosa deixa no chão, onde caiu, uma bolsa com o saque que perdeu. Qualquer caçador da
// mesma caçada pode abrir: os itens aparecem escondidos e são revistados um a um (como no Tarkov); depois de
// revelado, cada item é pego separado, ou todos de uma vez.
export const BOLSA = Object.freeze({
  dura:180,        // s que a bolsa fica no chão
  raio:2.0,        // m para poder abrir
  sair:3.4,        // m: afastou mais que isso, a janela fecha
  colunas:5,       // largura da grade
  linhasMin:3,     // a grade nunca é menor que 5 x 3
  max:40,          // itens diferentes numa bolsa
  porPedido:40,    // itens pegos num pedido só ("Pegar tudo")
});
// segundos de revista por item: quanto mais raro, mais demora para aparecer
export const TEMPO_REVISTA = Object.freeze({comum:.4, incomum:.5, raro:.65, epico:.85, conjunto:.95, lendario:1.1, mitico:1.3});
const ORDEM_RAR = ['comum', 'incomum', 'raro', 'epico', 'conjunto', 'lendario', 'mitico'];
export const tempoRevista = rar => TEMPO_REVISTA[rar] ?? TEMPO_REVISTA.comum;

const inteiro = v => Number.isFinite(+v) ? Math.trunc(+v) : 0;
// {id: n} ou [[id, n], ...] -> {id: n} só com itens que existem e quantidade positiva (no máximo BOLSA.max tipos)
export function limparItens(itens, existe = () => true) {
  const out = {}, pares = Array.isArray(itens) ? itens : Object.entries(itens && typeof itens === 'object' ? itens : {});
  for (const par of pares) {
    if (!Array.isArray(par)) continue;
    const id = String(par[0]), n = Math.min(9999, inteiro(par[1]));
    if (!id || n <= 0 || !existe(id)) continue;
    if (!(id in out) && Object.keys(out).length >= BOLSA.max) continue;
    out[id] = (out[id] || 0) + n;
  }
  return out;
}
export const vazia = itens => !itens || Object.values(itens).every(n => !(n > 0));
export const totalItens = itens => Object.values(itens || {}).reduce((a, n) => a + Math.max(0, inteiro(n)), 0);
// tira até n de id; devolve quanto saiu
export function tirar(itens, id, n) {
  const tem = Math.max(0, inteiro(itens?.[id])), q = Math.max(0, Math.min(tem, inteiro(n)));
  if (!q) return 0;
  if (tem - q > 0) itens[id] = tem - q; else delete itens[id];
  return q;
}
// as casas da grade, na ordem em que são revistadas: os comuns primeiro, os raros por último (o suspense do Tarkov).
// A posição de cada item na grade é fixa (pelo id da bolsa), para todo mundo ver a mesma arrumação.
export function casas(itens, raridade = () => 'comum', semente = 0) {
  const lista = Object.entries(itens || {}).filter(([, n]) => n > 0).map(([id, n]) => ({id, n, rar:raridade(id)}));
  lista.sort((a, b) => ORDEM_RAR.indexOf(a.rar) - ORDEM_RAR.indexOf(b.rar) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const total = Math.max(BOLSA.colunas * BOLSA.linhasMin, Math.ceil(lista.length / BOLSA.colunas) * BOLSA.colunas);
  // espalha os itens pela grade (embaralho determinístico)
  const pos = Array.from({length:total}, (_, i) => i); let s = (inteiro(semente) * 2654435761 + 1013904223) >>> 0;
  for (let i = pos.length - 1; i > 0; i--) { s = (s * 1664525 + 1013904223) >>> 0; const j = s % (i + 1); [pos[i], pos[j]] = [pos[j], pos[i]]; }
  let t = 0;
  return {total, itens:lista.map((x, k) => { t += tempoRevista(x.rar); return {...x, casa:pos[k], ordem:k, pronto:+t.toFixed(2)}; }), tempo:+t.toFixed(2)};
}
// quantos itens já estão revelados depois de `seg` segundos de revista
export const revelados = (c, seg) => c.itens.filter(x => x.pronto <= seg + 1e-6).length;
export const perto = (a, b, raio = BOLSA.raio) => Math.hypot(a.x - b.x, a.z - b.z) <= raio;
// coordenada vinda de fora: número finito, dentro de um mapa (os mapas têm menos de 200 m de lado)
export const coordenada = v => { const n = Number(v); return Number.isFinite(n) ? Math.max(-500, Math.min(500, Math.round(n * 100) / 100)) : 0; };
