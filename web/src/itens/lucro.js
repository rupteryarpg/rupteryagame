// Itens de lucro: o que os monstros e os chefes deixam para vender, e a Barra de Prata, que o ferreiro usa para banhar
// a arma em prata (forja.js). Vários também entram nas receitas do alquimista (alquimia.js). Usado pelo jogo (src/main.js, via patch-lucro.cjs) e pelo servidor (servidor/motor.js e
// servidor/gerar-dados.mjs). Os ícones ficam num atlas próprio: src/lucro.webp + src/dados/lucro.json.
const M = (nome, rar, ic, preco, de, txt, pilha = 50) => ({nome, tipo:'material', rar, ic, pilha, lucro:true, de, preco, txt});
const LISTA = {
  // monstros comuns
  cranio_rachado:M('Crânio Rachado', 'comum', 'SM_Item_Skull_Cracked_01', 6, 'Esqueleto', 'Alguém bateu antes de você. O antiquário paga pelo susto.'),
  dente_ouro:M('Dente de Ouro', 'raro', 'SM_Item_Tooth_Gold_01', 30, 'Esqueleto', 'O sorriso mais caro do cemitério. O ourives derrete sem perguntar de quem era.', 30),
  carne_podre:M('Carne Podre', 'comum', 'SM_Item_Flesh_Rotten_01', 9, 'Zumbi', 'Os curtumes compram. Não pergunte para quê.'),
  olho_zumbi:M('Olho de Zumbi', 'incomum', 'SM_Item_Eye_Zombie_01', 22, 'Zumbi', 'Ainda segue você com o olhar. Os alquimistas adoram.'),
  garra_carnical:M('Garra de Carniçal', 'incomum', 'SM_Item_Claw_Ghoul_01', 14, 'Carniçal', 'Afiada o bastante para cavar túmulos. Foi o que fez a vida toda.'),
  coracao_seco:M('Coração Ressequido', 'raro', 'SM_Item_Heart_Dried_01', 40, 'Carniçal', 'Parou de bater faz tempo. Os boticários pagam bem por ele.', 30),
  po_necromante:M('Pó de Necromante', 'comum', 'SM_Item_Dust_Necro_01', 12, 'Necromante', 'Cinza de osso moída com sombra. O alquimista usa na Poção de Resistência Mágica.'),
  pagina_grimorio:M('Página de Grimório', 'incomum', 'SM_Item_Page_Grimoire_01', 22, 'Necromante', 'A runa ainda brilha. Os eruditos da guilda pagam por página.'),
  gema_alma:M('Gema da Alma', 'raro', 'SM_Item_Gem_Soul_01', 65, 'Necromante', 'Uma alma presa numa pedra. Melhor vender rápido.', 30),
  dente_vampiro:M('Dente de Vampiro', 'incomum', 'SM_Item_Fang_Vampire_01', 28, 'Vampiro', 'Ainda afiado. Os colecionadores pagam bem por um par.'),
  frasco_sangue:M('Frasco de Sangue', 'raro', 'SM_Item_Vial_Blood_01', 70, 'Vampiro', 'Safra nobre, guardada pelo próprio vampiro. Não beba.', 30),
  barra_prata:M('Barra de Prata', 'raro', 'SM_Item_Ingot_Silver_01', 45, 'Vampiro',
    'Prata pura. O ferreiro do Salão da Guilda usa uma barra para banhar uma arma em prata: +20% de dano contra vampiros.', 30),
  // troféus dos chefes (um por andar)
  coroa_rei_esqueleto:M('Coroa do Rei Esqueleto', 'epico', 'SM_Item_Crown_Bone_01', 120, 'Rei Esqueleto', 'Enferrujada, mas é coroa. Troféu do 1º andar.', 10),
  mandibula_ancia:M('Mandíbula do Ancião', 'epico', 'SM_Item_Jaw_Elder_01', 170, 'Carniçal Ancião', 'Ainda tenta morder quem encosta. Troféu do 2º andar.', 10),
  cranio_ritual:M('Crânio Ritual do Mestre', 'epico', 'SM_Item_Skull_Ritual_01', 240, 'Necromante Mestre', 'As velas não apagam, nem no vento. Troféu do 3º andar.', 10),
  calice_conde:M('Cálice do Conde', 'epico', 'SM_Item_Chalice_Count_01', 300, 'Conde Vampiro', 'Nunca teve vinho dentro. Troféu do 4º andar.', 10),
  idolo_ossos:M('Ídolo de Ossos', 'epico', 'SM_Item_Idol_Bone_01', 360, 'Lorde dos Ossos', 'Os olhos acompanham quem passa. Troféu do 5º andar.', 10),
  coracao_abominacao:M('Coração da Abominação', 'epico', 'SM_Item_Heart_Plague_01', 420, 'Abominação', 'Costurado de vários. Bate fora de ritmo. Troféu do 6º andar.', 10),
  espelho_ancia:M('Espelho da Anciã', 'lendario', 'SM_Item_Mirror_Elder_01', 500, 'Vampira Anciã', 'Não reflete ninguém. Nem ela. Troféu do 7º andar.', 10),
  filacterio_lich:M('Filactério do Lich', 'lendario', 'SM_Item_Phylactery_Lich_01', 650, 'Lich', 'A alma do Lich morava aqui dentro. Morava. Troféu do 8º andar.', 10),
};
export const ITENS_LUCRO = Object.freeze(LISTA);
// preço de venda de cada um (o jogo e o servidor juntam no PRECO_ITEM)
export const PRECO_LUCRO = Object.freeze(Object.fromEntries(Object.entries(LISTA).map(([id, it]) => [id, it.preco])));
// chance de cada item por abate, por monstro (antes do fator de nível e do bônus da Perigosa)
export const SAQUE_LUCRO = Object.freeze({
  Esqueleto:[['cranio_rachado', .16], ['dente_ouro', .03]],
  Zumbi:[['carne_podre', .18], ['olho_zumbi', .05]],
  Carnical:[['garra_carnical', .16], ['coracao_seco', .05]],
  Necromante:[['po_necromante', .2], ['pagina_grimorio', .15], ['gema_alma', .04]],
  Vampiro:[['dente_vampiro', .15], ['frasco_sangue', .04], ['barra_prata', .05]],
});
// o troféu de cada chefe, pelo número do andar
export const TROFEUS = Object.freeze({1:'coroa_rei_esqueleto', 2:'mandibula_ancia', 3:'cranio_ritual', 4:'calice_conde', 5:'idolo_ossos',
  6:'coracao_abominacao', 7:'espelho_ancia', 8:'filacterio_lich'});

// põe os itens no catálogo do jogo (ou do servidor)
export function itensDeLucro(ITENS) {
  for (const [id, it] of Object.entries(LISTA)) { const {preco, ...resto} = it; ITENS[id] = {...resto}; }
  return ITENS;
}
// o que cai de um abate: cada item da tabela do monstro com a chance dele (o chefe rola 3 vezes mais); o chefe sempre
// deixa o troféu do andar e, se for vampiro, uma barra de prata. chance = fator de nível × bônus da Perigosa.
export function saqueDeLucro(tipo, {chefe = false, andar = 0, chance = 1, rng = Math.random} = {}) {
  const c = Math.max(0, Number(chance) || 0), out = [];
  for (const [id, p] of SAQUE_LUCRO[tipo] || []) if (rng() < Math.min(1, p * c * (chefe ? 3 : 1))) out.push(id);
  if (chefe && rng() < Math.min(1, c)) {
    if (TROFEUS[andar]) out.push(TROFEUS[andar]);
    if (tipo === 'Vampiro' && !out.includes('barra_prata')) out.push('barra_prata');
  }
  return out;
}
