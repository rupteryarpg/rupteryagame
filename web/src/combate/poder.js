// Poder do personagem e materiais de armadura: regras puras, sem DOM nem three.js (testadas em scripts/test-poder.mjs).
//
// PODER: um número só, somado, que o jogador consegue conferir.
//   poder = 30 por nível + pontos de cada atributo vindo de itens, conjuntos, pet e elixires.
//   Cada item mostra quanto soma (poderItem). A resistência dos materiais NÃO entra no poder: só vale na hunt certa.
//
// MATERIAIS: cada monstro ataca com um tipo (Corte, Impacto, Perfuração, Necro, Sangue). As peças de armadura de um
// material (cabeça, peito, pernas e pés) protegem mais de um tipo e menos de outro; o peso de cada peça é o mesmo da
// armadura (peito vale mais que pés), e as quatro juntas dão o valor cheio. Com as 4 peças do mesmo material vale o
// bônus de conjunto do material.
import { calcularAtributos, BASE_HEROI } from './atributos.js';

export const PODER_POR_NIVEL = 30;
// pontos de poder por unidade de atributo
export const PESO_PODER = Object.freeze({
  danoBase:12,    // poder de ataque
  dano:5,         // % de dano
  critico:4, velAtq:4, recarga:4,
  danoCritico:1.5,
  defesa:2, resMagica:2,
  vida:.5, regen:6, vel:1, mana:.2,
});

const num = v => Number.isFinite(Number(v)) ? Number(v) : 0;
export function poderAtributos(st) {
  let p = 0;
  for (const [k, v] of Object.entries(st || {})) if (PESO_PODER[k]) p += PESO_PODER[k] * num(v);
  return p;
}
// quanto um item soma ao poder (pet e montaria também; a montaria só conta a parte que vale montado)
export const poderItem = it => Math.max(0, Math.round(poderAtributos(it?.st)));

// Os atributos que o herói ganhou de fora do nível (itens, conjuntos, pet, elixires), lidos das stats já calculadas.
// Funciona com o resultado de calcularAtributos com ou sem completarDefesa (armadura física + resistência mágica).
export function bonusDasStats(st, classe) {
  if (!st) return {};
  const lv = Math.max(1, Math.floor(num(st.nivel) || 1));
  const nu = calcularAtributos(BASE_HEROI[classe] ? classe : 'Guerreiro', lv);
  const armadura = st.armaduraFisica != null ? num(st.armaduraFisica) + num(st.resistenciaMagica) : num(st.armadura);
  return {
    danoBase:num(st.danoEquipBase), dano:num(st.danoBonus),
    critico:num(st.critico), danoCritico:num(st.danoCritico) - 150, velAtq:num(st.velAtq), recarga:num(st.recarga),
    defesa:armadura - num(nu.armadura), vida:num(st.vidaMax) - num(nu.vidaMax), mana:num(st.manaMax) - num(nu.manaMax),
    regen:num(st.regen) - num(nu.regen), vel:num(st.velBruta) - num(nu.velBruta),
  };
}
export function poderDetalhe(st, classe) {
  if (!st) return {total:0, nivel:0, equipamento:0};
  const nivel = PODER_POR_NIVEL * Math.max(1, Math.floor(num(st.nivel) || 1));
  const equipamento = Math.max(0, Math.round(poderAtributos(bonusDasStats(st, classe))));
  return {total:nivel + equipamento, nivel, equipamento};
}
export const poder = (st, classe) => poderDetalhe(st, classe).total;

// ---- hunts: diferença máxima de poder para entrar (por pessoa; um grupo multiplica pelo número de membros)
export const LIMITE_PODER_FIXO = 250, LIMITE_PODER_PCT = .08;
export const limitePoder = (media, membros = 1) => {
  const m = Math.max(1, Math.floor(num(membros) || 1));
  return Math.round((LIMITE_PODER_FIXO + LIMITE_PODER_PCT * Math.max(0, num(media)) / m) * m);
};

// ---- tipos de ataque dos monstros e materiais de armadura
export const TIPOS_ATAQUE = Object.freeze({Slash:'Corte', Impact:'Impacto', Pierce:'Perfuração', Necro:'Necro', Blood:'Sangue'});
export const COR_ATAQUE = Object.freeze({Slash:'#e1e9f6', Impact:'#d4bfa7', Pierce:'#f1d6a3', Necro:'#9dffcf', Blood:'#ff6b6b'});
export const ATAQUE_MONSTRO = Object.freeze({
  Esqueleto:'Impact', Zumbi:'Pierce', Carnical:'Slash', Necromante:'Necro', Vampiro:'Blood',
  Goblin:'Slash', GoblinFacas:'Slash', GoblinBruto:'Impact',
});
export const ataqueDe = tipo => ATAQUE_MONSTRO[tipo] || null;

export const MATERIAIS = Object.freeze({
  prata:{nome:'Prata Lunar', cor:'#dfe9ff', res:{Blood:.30, Slash:-.15, Impact:-.15},
    quatro:'Os vampiros roubam só metade da vida.',
    pecas:{cabeca:['Elmo de Prata Lunar', 'SM_Mat_Prata_Cabeca_01'], peito:['Couraça de Prata Lunar', 'SM_Mat_Prata_Peito_01'],
      pernas:['Grevas de Prata Lunar', 'SM_Mat_Prata_Pernas_01'], pes:['Botas de Prata Lunar', 'SM_Mat_Prata_Pes_01']},
    txt:'Prata batida à luz da lua. Sangue de vampiro escorre sem achar onde morder, mas amassa fácil numa pancada.'},
  aco:{nome:'Aço Temperado', cor:'#ff9a5a', res:{Slash:.25, Impact:.25, Necro:-.15, Blood:-.15},
    quatro:'Sangramento e infecção duram metade.',
    pecas:{cabeca:['Elmo de Aço Temperado', 'SM_Mat_Aco_Cabeca_01'], peito:['Couraça de Aço Temperado', 'SM_Mat_Aco_Peito_01'],
      pernas:['Coxotes de Aço Temperado', 'SM_Mat_Aco_Pernas_01'], pes:['Sabatons de Aço Temperado', 'SM_Mat_Aco_Pes_01']},
    txt:'Placas grossas que seguram lâmina e porrete. Contra feitiço, o metal só atrapalha.'},
  runico:{nome:'Rúnico', cor:'#7dffd0', res:{Necro:.30, Slash:-.10, Impact:-.10, Pierce:-.10},
    quatro:'O círculo profano do necromante não tira a sua defesa.',
    pecas:{cabeca:['Capuz Rúnico', 'SM_Mat_Runico_Cabeca_01'], peito:['Manto Rúnico', 'SM_Mat_Runico_Peito_01'],
      pernas:['Calças Rúnicas', 'SM_Mat_Runico_Pernas_01'], pes:['Botas Rúnicas', 'SM_Mat_Runico_Pes_01']},
    txt:'Pano bordado com selos que fecham a porta para a morte. Não para golpe nenhum.'},
});
export const PESO_PECA = Object.freeze({cabeca:.18, peito:.40, pernas:.27, pes:.15});
export const LIMITE_RES = .5;

// Peças dos materiais: servem para todos os heróis e ganham os níveis 1 a 50 em prepararEquipamentos (como as outras).
// Chame antes de prepararEquipamentos(ITENS).
export function itensDeMaterial(ITENS) {
  for (const [mat, def] of Object.entries(MATERIAIS)) {
    for (const [tipo, [nome, ic]] of Object.entries(def.pecas)) {
      ITENS[`mat_${mat}_${tipo}`] = {nome, tipo, rar:'raro', ic, material:mat, st:{vida:1, defesa:1}, txt:def.txt};
    }
  }
  return ITENS;
}

// resistência por tipo de ataque das peças vestidas (lista de itens), limitada a ±50%
export function resistencias(itens) {
  const r = {};
  for (const it of itens || []) {
    const def = MATERIAIS[it?.material], peso = PESO_PECA[it?.tipo];
    if (!def || !peso) continue;
    for (const [t, v] of Object.entries(def.res)) r[t] = (r[t] || 0) + v * peso;
  }
  for (const t of Object.keys(r)) r[t] = Math.max(-LIMITE_RES, Math.min(LIMITE_RES, Math.round(r[t] * 1000) / 1000));
  return r;
}
export const pecasDoMaterial = (itens, mat) => (itens || []).filter(it => it?.material === mat && PESO_PECA[it.tipo]).length;
export const temQuatro = (itens, mat) => pecasDoMaterial(itens, mat) >= 4;
// dano recebido de um monstro depois do material da armadura
export function danoComMaterial(dano, res, tipoMonstro) {
  const t = ataqueDe(tipoMonstro), r = t ? num(res?.[t]) : 0;
  if (!r || !(dano > 0)) return dano;
  return Math.max(1, Math.round(dano * (1 - r)));
}
// quanto o equipamento combina com um andar: a média da resistência contra os monstros dele (+ protege, − sofre mais)
export function combinacaoAndar(res, monstros) {
  const l = (monstros || []).map(ataqueDe).filter(Boolean);
  if (!l.length) return 0;
  return Math.round(l.reduce((a, t) => a + num(res?.[t]), 0) / l.length * 100);
}
export function textoResistencias(res) {
  return Object.entries(res || {}).filter(([, v]) => v).sort((a, b) => b[1] - a[1])
    .map(([t, v]) => `${TIPOS_ATAQUE[t] || t} ${v > 0 ? '−' : '+'}${Math.round(Math.abs(v) * 100)}%`).join(' · ');
}
