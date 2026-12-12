// Itens de lucro: o que os monstros e os chefes deixam para vender, e os materiais da forja (Barra de Prata, Placa de
// Osso, Couro de Carniçal, Tinta Rúnica e Couro de Orc), que o ferreiro usa nas propriedades (forja.js). Vários também entram nas receitas do alquimista (alquimia.js). Usado pelo jogo (src/main.js, via patch-lucro.cjs) e pelo servidor (servidor/motor.js e
// servidor/gerar-dados.mjs). Os ícones ficam em src/lucro.webp + src/dados/lucro.json; os SM_Mat_ em src/materiais.webp.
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
  // Grandes Estepes
  flechas_goblin:M('Flechas Goblin', 'comum', 'SM_Item_Arrows_Goblin_01', 10, 'Goblin Arqueiro', 'Ponta de pedra lascada e pena de papagaio. O flecheiro da guilda reaproveita.'),
  presa_leopardo:M('Presa de Leopardo', 'incomum', 'SM_Item_Fang_Leopard_01', 26, 'Orc Feral Leopardo', 'Curva e afiada. Os caçadores penduram no pescoço como amuleto.'),
  pele_onca:M('Pele de Onça', 'raro', 'SM_Item_Pelt_Jaguar_01', 60, 'Orc Feral Leopardo', 'Pintada de dourado e preto. O peleiro paga bem e não pergunta.', 30),
  pelo_gorila:M('Pelo de Gorila', 'incomum', 'SM_Item_Fur_Gorilla_01', 24, 'Orc Feral Gorila', 'Grosso como corda. Os curtumes usam para forrar armaduras.'),
  dente_troll:M('Dente de Troll', 'incomum', 'SM_Item_Tooth_Troll_01', 30, 'Troll', 'Do tamanho de um punho, com musgo nas raízes. Os alquimistas moem.'),
  coroa_rei_troll:M('Coroa do Rei Troll', 'lendario', 'SM_Item_Crown_Troll_01', 600, 'Rei Troll', 'Ferro torto e dentes de troll. Grande demais para qualquer cabeça.', 10),
  frasco_sangue:M('Frasco de Sangue', 'raro', 'SM_Item_Vial_Blood_01', 70, 'Vampiro', 'Safra nobre, guardada pelo próprio vampiro. Não beba.', 30),
  // materiais da forja (src/itens/forja.js): cada um protege de um tipo de ataque e cai na região onde esse tipo NÃO é o
  // forte, para quem caça lá vender para quem precisa. Os da floresta só caem quando a floresta reabrir; até lá, loja de teste.
  placa_osso:M('Placa de Osso', 'incomum', 'SM_Mat_PlacaOsso_01', 18, 'Esqueleto',
    'Osso grosso, lixado em placa. O ferreiro prende por dentro da armadura: Anticorte, contra lâmina e garra.', 50),
  couro_carnical:M('Couro de Carniçal', 'incomum', 'SM_Mat_CouroCarnical_01', 18, 'Carniçal',
    'Duro como sola e não rasga. O ferreiro forra a armadura com ele: Anti-impacto, contra porrete e pancada.', 50),
  barra_prata:M('Barra de Prata', 'raro', 'SM_Item_Ingot_Silver_01', 45, 'Goblin',
    'Prata que os goblins da floresta arrancam das minas. O ferreiro banha uma arma (+20% de dano contra vampiros) ou dá a uma peça de armadura a propriedade Prata, contra o sangue dos vampiros.', 50),
  tinta_runica:M('Tinta Rúnica', 'raro', 'SM_Mat_TintaRunica_01', 40, 'Goblin das Facas',
    'Os goblins pintam o rosto com ela para o feitiço escorregar. O ferreiro desenha selos na armadura: Selo Rúnico, contra necromancia.', 50),
  couro_orc:M('Couro de Orc', 'incomum', 'SM_Mat_CouroOrc_01', 22, 'Goblin Bruto',
    'Grosso de verdade. O ferreiro costura por cima da armadura: Antiperfuração, contra mordida e flecha.', 50),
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
  Esqueleto:[['cranio_rachado', .16], ['dente_ouro', .03], ['placa_osso', .08]],
  Zumbi:[['carne_podre', .18], ['olho_zumbi', .05]],
  Carnical:[['garra_carnical', .16], ['coracao_seco', .05], ['couro_carnical', .08]],
  Necromante:[['po_necromante', .2], ['pagina_grimorio', .15], ['gema_alma', .04]],
  Vampiro:[['dente_vampiro', .15], ['frasco_sangue', .04]],
  // floresta: os materiais da forja que protegem de quem ataca no cemitério; quanto mais fundo, mais couro e prata
  Goblin:[['barra_prata', .06]],
  GoblinFacas:[['tinta_runica', .06]],
  GoblinBruto:[['couro_orc', .08]],
  GoblinXama:[['tinta_runica', .08]],
  Orc:[['couro_orc', .1]],
  OrcMarreta:[['couro_orc', .12], ['barra_prata', .03]],
  Troll:[['couro_orc', .1], ['barra_prata', .05], ['dente_troll', .14], ['coroa_rei_troll', .005]],
  GoblinArqueiro:[['flechas_goblin', .16], ['barra_prata', .04]],
  FeralLeopardo:[['presa_leopardo', .14], ['pele_onca', .04], ['couro_orc', .06]],
  FeralGorila:[['pelo_gorila', .15], ['couro_orc', .1]],
  Chitara:[['pele_onca', .3], ['presa_leopardo', .3]],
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
// deixa o troféu do andar. chance = fator de nível × bônus da Perigosa.
export function saqueDeLucro(tipo, {chefe = false, andar = 0, chance = 1, rng = Math.random} = {}) {
  const c = Math.max(0, Number(chance) || 0), out = [];
  for (const [id, p] of SAQUE_LUCRO[tipo] || []) if (rng() < Math.min(1, p * c * (chefe ? 3 : 1))) out.push(id);
  if (chefe && rng() < Math.min(1, c)) {
    if (TROFEUS[andar]) out.push(TROFEUS[andar]);
  }
  return out;
}
