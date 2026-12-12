// Poder do personagem e propriedades de armadura: regras puras, sem DOM nem three.js (testadas em scripts/test-poder.mjs).
//
// PODER: um número só, somado, que o jogador consegue conferir.
//   poder = 30 por nível + pontos de cada atributo vindo de itens, conjuntos, pet e elixires.
//   Cada item mostra quanto soma (poderItem). A resistência dos materiais NÃO entra no poder: só vale na hunt certa.
//
// PROPRIEDADES: cada monstro ataca com um tipo (Corte, Impacto, Perfuração, Necro, Sangue). O ferreiro põe nas peças
// de armadura propriedades contra esses tipos (Prata, Selo Rúnico, Anticorte, Anti-impacto, Antiperfuração), nível 1 a 3;
// o peso de cada peça é o mesmo da armadura (peito vale mais que pés). Com as 4 peças vestidas com a mesma propriedade,
// algumas dão um bônus a mais.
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

// ---- tipos de ataque dos monstros e propriedades de armadura
export const TIPOS_ATAQUE = Object.freeze({Slash:'Corte', Impact:'Impacto', Pierce:'Perfuração', Necro:'Necro', Blood:'Sangue'});
export const COR_ATAQUE = Object.freeze({Slash:'#e1e9f6', Impact:'#d4bfa7', Pierce:'#f1d6a3', Necro:'#9dffcf', Blood:'#ff6b6b'});
export const ATAQUE_MONSTRO = Object.freeze({
  Esqueleto:'Impact', Zumbi:'Pierce', Carnical:'Slash', Necromante:'Necro', Vampiro:'Blood',
  Goblin:'Slash', GoblinFacas:'Slash', GoblinBruto:'Impact',
  GoblinXama:'Slash', Orc:'Slash', OrcMarreta:'Impact', Troll:'Impact',
  GoblinArqueiro:'Pierce', FeralLeopardo:'Slash', FeralGorila:'Impact', Chitara:'Slash',
});
export const ataqueDe = tipo => ATAQUE_MONSTRO[tipo] || null;

// PROPRIEDADES de forja: o ferreiro põe numa peça de armadura (cabeça, peito, pernas ou pés) uma proteção contra um
// tipo de ataque, nível 1 a 3. Cada nível tira 10% daquele dano, pesado pela peça (peito 40%, pés 15%): as 4 peças no
// nível 3 tiram 30%. A peça guarda o EFEITO dela (os atributos) e ganha PROPRIEDADES por cima; várias podem somar.
// O material de cada propriedade cai em outra região (ver src/itens/lucro.js): quem caça lá vende para quem caça aqui.
export const PROPRIEDADES_FORJA = Object.freeze({
  Blood:{nome:'Prata', mat:'barra_prata', cor:'#dfe9ff', quatro:'Os vampiros roubam só metade da vida.'},
  Necro:{nome:'Selo Rúnico', mat:'tinta_runica', cor:'#7dffd0', quatro:'O círculo profano do necromante não tira a sua defesa.'},
  Slash:{nome:'Anticorte', mat:'placa_osso', cor:'#e1e9f6', quatro:null},
  Impact:{nome:'Anti-impacto', mat:'couro_carnical', cor:'#d4bfa7', quatro:null},
  Pierce:{nome:'Antiperfuração', mat:'couro_orc', cor:'#f1d6a3', quatro:'Sangramento e infecção duram metade.'},
});
export const NIVEL_MAX_PROP = 3, RES_POR_NIVEL = .10;
// material para subir ao nível n (1, 2 ou 3): 1, +3, +6 (10 no total)
export const MATERIAL_POR_NIVEL = Object.freeze([0, 1, 3, 6]);
export const PESO_PECA = Object.freeze({cabeca:.18, peito:.40, pernas:.27, pes:.15});
export const LIMITE_RES = .5;
export const pecaComProp = it => !!PESO_PECA[it?.tipo];

// props: {id do item: {Blood:n, ...}}; pecas: ids das peças vestidas que protegem. Devolve a resistência por tipo.
export function resistencias(pecas, props, ITENS) {
  const r = {};
  for (const id of pecas || []) {
    const peso = PESO_PECA[ITENS?.[id]?.tipo], p = props?.[id];
    if (!peso || !p) continue;
    for (const [t, n] of Object.entries(p)) if (PROPRIEDADES_FORJA[t]) r[t] = (r[t] || 0) + Math.min(NIVEL_MAX_PROP, num(n)) * RES_POR_NIVEL * peso;
  }
  for (const t of Object.keys(r)) r[t] = Math.max(0, Math.min(LIMITE_RES, Math.round(r[t] * 1000) / 1000));
  return r;
}
// quantas das peças vestidas têm a propriedade (qualquer nível)
export const pecasComProp = (pecas, props, ITENS, t) => (pecas || []).filter(id => pecaComProp(ITENS?.[id]) && num(props?.[id]?.[t]) > 0).length;
export const temQuatro = (pecas, props, ITENS, t) => pecasComProp(pecas, props, ITENS, t) >= 4;
// dano recebido de um monstro depois das propriedades da armadura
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
    .map(([t, v]) => `${TIPOS_ATAQUE[t] || t} ${v > 0 ? '−' : '+'}${Math.round(Math.abs(v) * 1000) / 10}%`).join(' · ');
}
// as propriedades de uma peça, em texto: "Prata 2 · Anticorte 1"
export const textoProps = p => Object.entries(p || {}).filter(([t, n]) => PROPRIEDADES_FORJA[t] && n > 0)
  .map(([t, n]) => `${PROPRIEDADES_FORJA[t].nome} ${n}`).join(' · ');
