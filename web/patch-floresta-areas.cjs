// Floresta em áreas: a Floresta volta como um mapa grande dividido em 6 áreas ligadas pelas laterais (estepe dos goblins
// na entrada; quanto mais fundo, mais fortes: goblins, xamãs, orcs e trolls), cada uma com o seu chefe e o portão para a
// próxima. A tabela das áreas fica em src/floresta/tabela.js; as regras (progresso, portões, chefes) em
// src/andares/regras.js; os mapas em src/dados/mapa_floresta1..6.json (gerados por ferramentas/pipeline/mapa_floresta_areas.py).
// Roda depois do patch-monstros e do patch-salao (antes de empacotar o servidor), porque usa o texto que eles deixam.
//
// Monstros novos: Xamã Goblin (de longe), Orc, Orc da Marreta e Troll. Enquanto a arte do Meshy não chega, eles usam os
// modelos dos goblins, pintados e maiores; quando o GLB próprio entra em src/modelos (com a entrada em meta.json), o
// modelo próprio vale sozinho.
const fs = require('node:fs');
const FLORESTA = require('node:vm').runInNewContext(fs.readFileSync('src/floresta/tabela.js', 'utf8').replace('export default', 'F ='));
const AREAS = FLORESTA.areas;
function arquivo(f, fn) {
  let s = fs.readFileSync(f, 'utf8');
  const troca = (a, b) => {
    const n = s.split(a).length - 1;
    if (n !== 1) throw Error(`Floresta (${f}): âncora ${n === 0 ? 'ausente' : 'repetida'}: ` + a.slice(0, 90));
    s = s.replace(a, () => b);
  };
  fn(troca, () => s);
  fs.writeFileSync(f, s);
}

// ---- níveis: a faixa de cada área e de cada monstro (os goblins vão até a Orla; orcs e trolls até o fundo)
arquivo('src/combate/progressao.js', troca => {
  troca("  floresta:Object.freeze([10, 24]),\n",
    "  floresta:Object.freeze([10, 24]),\n" + AREAS.map(a => `  ${a.mapa}:Object.freeze([${a.niveis[0]}, ${a.niveis[1]}]),\n`).join(''));
  troca("  Goblin:Object.freeze([10, 24]),\n  GoblinFacas:Object.freeze([10, 24]),\n  GoblinBruto:Object.freeze([10, 24]),\n",
    "  Goblin:Object.freeze([10, 24]),\n  GoblinFacas:Object.freeze([10, 24]),\n  GoblinBruto:Object.freeze([10, 30]),\n"
    + "  GoblinXama:Object.freeze([17, 50]),\n  Orc:Object.freeze([24, 50]),\n  OrcMarreta:Object.freeze([31, 50]),\n  Troll:Object.freeze([38, 50]),\n");
  troca("  GoblinBruto:{vida:2.5, dano:2, armadura:2.5, xp:2.5},\n",
    "  GoblinBruto:{vida:2.5, dano:2, armadura:2.5, xp:2.5},\n"
    + "  // Floresta funda: o xamã ataca de longe; orcs e trolls batem forte e aguentam muito\n"
    + "  GoblinXama:{vida:.9, dano:1.15, armadura:.8, xp:1.4},\n  Orc:{vida:1.6, dano:1.3, armadura:1.6, xp:1.8},\n"
    + "  OrcMarreta:{vida:2.2, dano:1.7, armadura:2, xp:2.4},\n  Troll:{vida:3.2, dano:2, armadura:2.2, xp:3.2},\n");
});
// ---- família, afinidades, canal de dano, velocidade e golpe especial dos novos
arquivo('src/combate/tipos-dano.js', troca => {
  troca("GoblinBruto:'Armored'}", "GoblinBruto:'Armored',GoblinXama:'Humanoid',Orc:'Humanoid',OrcMarreta:'Armored',Troll:'Armored'}");
  troca(" GoblinBruto:Object.freeze({Pierce:.15,Impact:.20,Slash:-.20}),\n",
    " GoblinBruto:Object.freeze({Pierce:.15,Impact:.20,Slash:-.20}),\n"
    + " GoblinXama:Object.freeze({Slash:.20,Pierce:.20,Necro:-.25,Poison:-.20}),\n"
    + " Orc:Object.freeze({Pierce:.15,Ice:.15,Slash:-.10}),\n"
    + " OrcMarreta:Object.freeze({Pierce:.20,Holy:.10,Impact:-.15,Slash:-.20}),\n"
    + " Troll:Object.freeze({Fire:.35,Pierce:.10,Impact:-.25,Poison:-.30}),\n");
});
arquivo('src/combate/equipamento-combate.js', troca => troca("GoblinBruto:['Physical',.85],",
  "GoblinBruto:['Physical',.85],GoblinXama:['Magic',.35],Orc:['Physical',.9],OrcMarreta:['Physical',1],Troll:['Physical',1.05],"));
arquivo('src/combate/movimento.js', troca => troca("  Esqueleto:2.35, Goblin:2.35, GoblinFacas:2.4, GoblinBruto:2.3,",
  "  Esqueleto:2.35, Goblin:2.35, GoblinFacas:2.4, GoblinBruto:2.3, GoblinXama:2.2, Orc:2.4, OrcMarreta:2.25, Troll:2.1,"));
arquivo('src/combate/balanceamento.js', troca => troca(" GoblinBruto:{nome:'Tremor de guerra',cd:13,aviso:1.35,alcance:3.4,raio:3.0,mult:1.45,tipo:'stun',dur:.9},\n",
  " GoblinBruto:{nome:'Tremor de guerra',cd:13,aviso:1.35,alcance:3.4,raio:3.0,mult:1.45,tipo:'stun',dur:.9},\n"
  + " GoblinXama:{nome:'Praga do xamã',cd:12,aviso:1.2,alcance:9,raio:2.0,mult:.9,tipo:'infection',ticks:5,dot:.18},\n"
  + " Orc:{nome:'Investida orc',cd:9,aviso:1.0,alcance:7.2,raio:1.3,mult:1.4,tipo:'dash'},\n"
  + " OrcMarreta:{nome:'Marretada',cd:10,aviso:1.25,alcance:3.0,raio:2.2,mult:1.9,tipo:'impacto'},\n"
  + " Troll:{nome:'Pisão do troll',cd:12,aviso:1.4,alcance:3.6,raio:3.4,mult:1.6,tipo:'stun',dur:1.1},\n"));
arquivo('src/bestiario.js', troca => troca("'GoblinBruto','Zumbi'", "'GoblinBruto','GoblinXama','Orc','OrcMarreta','Troll','Zumbi'"));

// ---- main.js
arquivo('src/main.js', (troca, ler) => {
  if (ler().includes('rpAreaDoMapa')) throw Error('Floresta em áreas já instalada');
  troca("import { criarAndares } from './andares/andares.js';",
    "import { criarAndares } from './andares/andares.js';\nimport { areaDoMapa as rpAreaDoMapa } from './andares/regras.js';");
  // os mapas das áreas
  troca("  andar8:() => import('./dados/mapa_andar8.json')};",
    "  andar8:() => import('./dados/mapa_andar8.json'),\n" + AREAS.map(a => `  ${a.mapa}:() => import('./dados/mapa_${a.mapa}.json')`).join(',\n') + "};");
  // monstros novos (e o modelo provisório de cada um até a arte do Meshy chegar)
  troca("for (const [k, I] of Object.entries(INIMIGOS)) {\n  I.nivel = FAIXAS_INIMIGOS[k];", [
    "INIMIGOS.GoblinXama = {nome:'Xamã Goblin', alcance:9, visao:13, leque:40, cd:2.4, raio:.36, loco:'Walk', ret:'Retrato_Goblin', distancia:true, perto:3.8};",
    "INIMIGOS.Orc = {nome:'Orc', alcance:1.9, visao:11, leque:130, cd:1.8, raio:.5, loco:'Run', ret:'Retrato_GoblinBruto'};",
    "INIMIGOS.OrcMarreta = {nome:'Orc da Marreta', alcance:2.3, visao:10, leque:150, cd:2.5, raio:.58, loco:'Walk', ret:'Retrato_GoblinBruto', bruto:true};",
    "INIMIGOS.Troll = {nome:'Troll', alcance:2.7, visao:10, leque:160, cd:2.9, raio:.75, loco:'Walk', ret:'Retrato_GoblinBruto', bruto:true};",
    "// sem o GLB próprio: usa o modelo do goblin parecido, pintado e no tamanho certo (orc um pouco maior que os heróis, troll bem maior)",
    "for (const [k, base, cor, tamanho] of [['GoblinXama', 'Goblin', '#c9a6ff', 1.05], ['Orc', 'GoblinBruto', '#a9c48e', 1.18], ['OrcMarreta', 'GoblinBruto', '#8fa37a', 1.28], ['Troll', 'GoblinBruto', '#9ab0b8', 1.6]]) {",
    "  if (URL_MODELO[k] && META[k]) continue;",
    "  URL_MODELO[k] = URL_MODELO[base]; META[k] = META[base]; TAM[k] ||= TAM[base]; Object.assign(INIMIGOS[k], {cor, tamanho});",
    "}",
    "for (const [k, I] of Object.entries(INIMIGOS)) {\n  I.nivel = FAIXAS_INIMIGOS[k];",
  ].join('\n'));
  troca("const ALTURA_MARCA = {Vampiro:2.3, ", "const ALTURA_MARCA = {Vampiro:2.3, GoblinXama:1.7, Orc:2.35, OrcMarreta:2.6, Troll:3.4, ");
  troca("this.escala = (I.bruto ? 1 : .95) + Math.random() * (I.bruto ? .06 : .12); this.g.scale.setScalar(this.escala);",
    "this.escala = ((I.bruto ? 1 : .95) + Math.random() * (I.bruto ? .06 : .12)) * (I.tamanho || 1); this.g.scale.setScalar(this.escala); if (I.cor && this.mat) this.mat.color.set(I.cor);");
  // cada ponto da Floresta diz que monstro sai dali (a tenda ou a moita); a Floresta antiga sorteava
  troca("  esqs.push(new Esq(t, {tipo:tipo || sortearGoblin(), patrulha:true})); return true;",
    "  esqs.push(new Esq(t, {tipo:tipo || t.tipo || sortearGoblin(), patrulha:true})); return true;");
  troca("const flor = MAPA_ID === 'floresta', cata", "const flor = /^floresta\\d*$/.test(MAPA_ID), cata");
  troca("mensagem(`${CFG.nome}: mortos do nível ${CFG.monstros[0]}", "mensagem(`${CFG.nome}: ${/^floresta/.test(MAPA_ID) ? 'monstros' : 'mortos'} do nível ${CFG.monstros[0]}");
  // a guilda mostra o chefe de cada área
  troca(" chefeDoAndar:n=>(typeof rpChefeDoAndar==='function'?rpChefeDoAndar(n):null),",
    " chefeDoAndar:n=>(typeof rpChefeDoAndar==='function'?rpChefeDoAndar(n):null), chefeDaArea:id=>rpAreaDoMapa(id)?.chefe||null,");
  // o modelo do chefe da área é carregado mesmo quando ele não está entre os monstros comuns (Área 1: Goblin Bruto)
  troca('?["Esqueleto"]:[])];', '?["Esqueleto"]:[]),...(rpAreaDoMapa(id)?.chefe&&!MAPAS[id].inimigos.includes(rpAreaDoMapa(id).chefe.tipo)?[rpAreaDoMapa(id).chefe.tipo]:[])];');
});
console.log('Floresta em áreas instalada:', AREAS.map(a => a.n + ' ' + a.nome).join(', '));
