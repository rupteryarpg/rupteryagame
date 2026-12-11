// Andares do Cemitério e propriedades de item, sem tela nem 3D (testadas em scripts/test-andares.mjs).
// Cada andar tem um chefe; matar o chefe abre o portão do próximo andar para sempre (para aquele personagem).
import TABELA from './tabela.js';

export const ANDARES = TABELA.andares;
export const andarDoMapa = id => ANDARES.find(a => a.mapa === id) || null;
export const andarN = n => ANDARES.find(a => a.n === n) || null;
export const ehAndar = id => !!andarDoMapa(id);

// visual de cada tema (céu, luz e cor do portal); as Catacumbas e o Cemitério continuam com o visual delas
const TEMAS = {
  ritual:{hemi:'#8f7bb8', baixo:'#211a2a', sol:'#b9a4e8', portal:'#c58bff'},
  carmesim:{hemi:'#b07474', baixo:'#2a1616', sol:'#e8a0a0', portal:'#ff5a5a'},
  ossos:{hemi:'#b8b2a0', baixo:'#2a251c', sol:'#e6dcc2', portal:'#fff0c8'},
  peste:{hemi:'#86a676', baixo:'#1c2416', sol:'#a9d18f', portal:'#a6ff3c'},
};

// monta o MAPAS do jogo a partir da tabela: Catacumbas viram o andar 2 (sem necromante), entram os andares 3 a 8 e a
// Floresta dos Goblins sai do jogo
export function configurarMapas(MAPAS) {
  delete MAPAS.floresta;
  for (const a of ANDARES) {
    const base = MAPAS[a.mapa];
    if (base) {
      Object.assign(base, {nivel:a.niveis[0], nivelMax:a.niveis[1], inimigos:[...a.monstros], monstros:[...a.niveis]});
      if (a.n === 2) base.maxVivos = 16;
      continue;
    }
    const t = TEMAS[a.tema] || TEMAS.ritual;
    MAPAS[a.mapa] = {nome:a.nome, titulo:'Andar ' + a.n, kits:['CatacumbaKit', 'CemiterioKit'], inimigos:[...a.monstros], chao:'#050406',
      portal:t.portal, nivel:a.niveis[0], nivelMax:a.niveis[1], ceu:'#050406', hemi:{cor:t.hemi, baixo:t.baixo, forca:.95},
      sol:{cor:t.sol, forca:.72, dx:-9, dz:-7}, heroi:2.1, raios:false, centro:[0, 20], maxVivos:14, monstros:[...a.niveis]};
  }
  return MAPAS;
}

// ---- progresso: até que andar o personagem pode ir (1 = só o Cemitério)
export function completarAndares(s) {
  if (!s || typeof s !== 'object') s = {};
  s.liberado = Math.max(1, Math.min(ANDARES.length, Math.floor(Number(s.liberado) || 1)));
  if (!s.chefes || typeof s.chefes !== 'object') s.chefes = {};
  if (!s.premios || typeof s.premios !== 'object') s.premios = {};
  return s;
}
export function liberado(s, n) { return n <= completarAndares(s).liberado; }
// o portão de um andar leva ao próximo: aberto se o próximo já foi liberado
export function portaoAberto(s, destino) {
  const a = andarDoMapa(destino);
  return !a || liberado(s, a.n);
}
// o chefe do andar n caiu: libera o n + 1 e diz se é a primeira vez
export function chefeDerrotado(s, n) {
  s = completarAndares(s);
  s.chefes[n] = (s.chefes[n] || 0) + 1;
  const antes = s.liberado;
  s.liberado = Math.max(s.liberado, Math.min(ANDARES.length, n + 1));
  return {primeira:s.chefes[n] === 1, abriu:s.liberado > antes ? andarN(s.liberado) : null};
}

// ---- chefes: mais vida, mais dano, maiores; o último andar tem o mais forte
export function multChefe(def) {
  const f = !!def?.final;
  return {vida:f ? 10 : 6, dano:f ? 1.6 : 1.35, armadura:1.2, xp:f ? 15 : 10, escala:f ? 1.75 : 1.5, ouro:f ? 40 : 15};
}

// ---- propriedades de item: o material da arma dá dano a mais contra certos monstros
export const PROPRIEDADES = {
  prata:{nome:'Prata', contra:{vampiro:.20}, txt:'Prata: +20% de dano contra vampiros.'},
};
// o que cada monstro é (para as propriedades); o mesmo monstro pode ter mais de um traço
export const TRACOS = {
  Esqueleto:['morto-vivo'], Zumbi:['morto-vivo'], Carnical:['morto-vivo'], Necromante:['feiticeiro'],
  Vampiro:['vampiro', 'morto-vivo'],
};
// fator do dano contra o tipo de monstro, pelas propriedades das peças (não somam: vale a maior por traço)
export function fatorPropriedades(props, tipo) {
  const tracos = TRACOS[tipo] || [];
  const melhor = {};
  for (const p of props || []) {
    const def = PROPRIEDADES[p]; if (!def) continue;
    for (const [traco, bonus] of Object.entries(def.contra)) if (tracos.includes(traco)) melhor[traco] = Math.max(melhor[traco] || 0, bonus);
  }
  return 1 + Object.values(melhor).reduce((a, b) => a + b, 0);
}

// armas de prata, uma por classe (caem dos chefes a partir do andar 3); as de prata que já existiam ganham a propriedade
export const ARMAS_PRATA = {
  arma_prata_mago:{nome:'Cajado de Prata', tipo:'arma', classe:'Mago', rar:'raro', ic:'SM_Item_Staff_Bone_01', st:{dano:16, danoBase:3, mana:25}},
  arma_prata_cowboy:{nome:'Revólver de Balas de Prata', tipo:'arma', classe:'Cowboy', rar:'raro', ic:'SM_Item_Revolver_Silver_01', st:{dano:16, danoBase:3, vel:3}},
  arma_prata_monge:{nome:'Manoplas de Prata', tipo:'arma', classe:'Monge', rar:'raro', ic:'SM_Item_Wraps_01', st:{dano:16, danoBase:3, defesa:4}},
  arma_prata_guerreiro:{nome:'Espada de Prata', tipo:'arma', classe:'Guerreiro', rar:'raro', ic:'SM_Item_Sword_Long_01', st:{dano:16, danoBase:3, vida:15}},
  arma_prata_arqueira:{nome:'Arco de Prata', tipo:'arma', classe:'Arqueira', rar:'raro', ic:'SM_Item_Bow_Long_01', st:{dano:16, danoBase:3, vel:4}},
  arma_prata_druida:{nome:'Cajado de Prata Viva', tipo:'arma', classe:'Druida', rar:'raro', ic:'SM_Item_Staff_Branch_01', st:{dano:14, danoBase:3, mana:30}},
  arma_prata_ninja:{nome:'Adagas de Prata', tipo:'arma', classe:'Ninja', rar:'raro', ic:'SM_Item_Daggers_Twin_01', st:{dano:16, danoBase:3, vel:4}},
};
const JA_DE_PRATA = ['peacemaker', 'bandoleira'];
export function itensDePrata(ITENS) {
  for (const [id, it] of Object.entries(ARMAS_PRATA)) {
    ITENS[id] = {...it, st:{...it.st}, prop:['prata'], txt:`Forjada para caçar o que bebe sangue. ${PROPRIEDADES.prata.txt}`};
  }
  for (const id of JA_DE_PRATA) if (ITENS[id]) { ITENS[id].prop = ['prata']; ITENS[id].txt = `${ITENS[id].txt} ${PROPRIEDADES.prata.txt}`; }
  return ITENS;
}
export const armaPrataDe = classe => 'arma_prata_' + String(classe || '').toLowerCase();
