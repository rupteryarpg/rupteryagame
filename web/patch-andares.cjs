// Andares do Cemitério: um mapa só (a Floresta sai), 8 andares com chefe e portão trancado, Vampiro, armas de prata
// (+20% contra vampiros). Roda depois do patch-guilda. A tabela dos andares fica em src/andares/tabela.js.
const fs = require('node:fs');
const TAB = require('node:vm').runInNewContext(fs.readFileSync('src/andares/tabela.js', 'utf8').replace('export default', 'TAB ='));
const ANDARES = TAB.andares;
function arquivo(f, fn) {
  let s = fs.readFileSync(f, 'utf8');
  const troca = (a, b) => {
    const n = s.split(a).length - 1;
    if (n !== 1) throw Error(`Andares (${f}): âncora ${n === 0 ? 'ausente' : 'repetida'}: ` + a.slice(0, 90));
    s = s.replace(a, () => b);
  };
  fn(troca, () => s);
  fs.writeFileSync(f, s);
}

// ---- níveis: cada andar tem a sua faixa; os monstros podem aparecer em qualquer andar da faixa deles
arquivo('src/combate/progressao.js', troca => {
  troca("  floresta:Object.freeze([10, 24]),\n  catacumba:Object.freeze([25, 50])\n});",
    "  floresta:Object.freeze([10, 24]),\n" + ANDARES.filter(a => a.n >= 2).map(a => `  ${a.mapa}:Object.freeze([${a.niveis[0]}, ${a.niveis[1]}])`).join(',\n') + "\n});");
  troca("  Esqueleto:Object.freeze([1, 10]),", "  Esqueleto:Object.freeze([1, 50]),");
  troca("  Zumbi:Object.freeze([25, 38]),\n  Carnical:Object.freeze([30, 45]),\n  Necromante:Object.freeze([40, 50])\n});",
    "  Zumbi:Object.freeze([10, 50]),\n  Carnical:Object.freeze([10, 50]),\n  Necromante:Object.freeze([18, 50]),\n  Vampiro:Object.freeze([25, 50])\n});");
  troca("  Necromante:{vida:1.2, dano:1.25, armadura:.8, xp:1.5}", "  Necromante:{vida:1.2, dano:1.25, armadura:.8, xp:1.5},\n  // Vampiro: dois acertos por ataque (como o Carniçal) e rouba vida\n  Vampiro:{vida:1.1, dano:.7, armadura:1, xp:1.4}");
  troca("  if (mapaId === 'catacumba') {", "  if (mapaId === 'catacumba' || /^andar\\d+$/.test(mapaId)) {");
});
arquivo('src/combate/tipos-dano.js', troca => {
  troca("Necromante:'Undead',Goblin:'Humanoid'", "Necromante:'Undead',Vampiro:'Undead',Goblin:'Humanoid'");
  troca(" Necromante:Object.freeze({Holy:.50,Pierce:.15,Ice:-.25,Poison:-.50,Necro:-.50,Fire:-.20})",
    " Necromante:Object.freeze({Holy:.50,Pierce:.15,Ice:-.25,Poison:-.50,Necro:-.50,Fire:-.20}),\n Vampiro:Object.freeze({Holy:.45,Fire:.30,Ice:-.15,Poison:-.70,Necro:-.40})");
});
arquivo('src/combate/balanceamento.js', troca => {
  troca(" Necromante:{nome:'Invocar esqueletos',cd:19,aviso:1.6,alcance:11,raio:2.0,mult:0,tipo:'summon',max:2,vida:18}",
    " Necromante:{nome:'Invocar esqueletos',cd:19,aviso:1.6,alcance:11,raio:2.0,mult:0,tipo:'summon',max:2,vida:18},\n Vampiro:{nome:'Bote sanguinário',cd:9,aviso:1.0,alcance:6.5,raio:1.5,mult:1.35,tipo:'leap'}");
});
arquivo('src/combate/movimento.js', troca => troca("  Zumbi:2.3, Carnical:2.4, Necromante:2.2,", "  Zumbi:2.3, Carnical:2.4, Necromante:2.2, Vampiro:2.45,"));

// ---- main.js
arquivo('src/main.js', (troca, ler) => {
  if (ler().includes("from './andares/andares.js'")) throw Error('Andares já instalados');
  troca("import { criarGuilda } from './guilda/guilda.js';",
    "import { criarGuilda } from './guilda/guilda.js';\nimport { criarAndares } from './andares/andares.js';\nimport { configurarMapas as rpConfigurarMapas, itensDePrata as rpItensDePrata, andarN as rpAndarN } from './andares/regras.js';\nlet rpAndares = null;");
  // o necromante invoca esqueletos: o modelo do esqueleto vem junto em qualquer andar com necromante
  troca('...(id==="catacumba"?["Esqueleto"]:[])];', '...((MAPAS[id].inimigos||[]).includes("Necromante")&&!MAPAS[id].inimigos.includes("Esqueleto")?["Esqueleto"]:[])];');
  troca("catacumba:() => import('./dados/mapa_catacumba.json')};",
    "catacumba:() => import('./dados/mapa_catacumba.json'),\n" + ANDARES.filter(a => a.n >= 3).map(a => `  ${a.mapa}:() => import('./dados/mapa_${a.mapa}.json')`).join(',\n') + "};");
  troca("let MAPA = {tiles:[], itens:[], covas:[], tendas:[], portais:[]", "rpConfigurarMapas(MAPAS);\nfunction rpChefeDoAndar(n) { return rpAndarN(n)?.chefe || null; }\nlet MAPA = {tiles:[], itens:[], covas:[], tendas:[], portais:[]");
  // Vampiro: por enquanto usa o modelo do Carniçal (o jogo pinta de vermelho); o modelo próprio entra depois
  troca("};\nfor (const [k, I] of Object.entries(INIMIGOS)) {",
    "};\nINIMIGOS.Vampiro = {nome:'Vampiro', alcance:1.5, visao:14, leque:120, cd:1.35, raio:.36, loco:'Run', ret:'Retrato_Carnical'};\n"
    + "META.Vampiro ||= META.Carnical; URL_MODELO.Vampiro ||= URL_MODELO.Carnical; TAM.Vampiro ||= TAM.Carnical;\n"
    + "for (const [k, I] of Object.entries(INIMIGOS)) {");
  troca("const ALTURA_MARCA = {", "const ALTURA_MARCA = {Vampiro:1.95, ");
  troca("this.quase = false; this.sumir = false; }\n  }\n  terminarSubida() {", "this.quase = false; this.sumir = false; }\n    rpAndares?.aoCriar(this, saida, op);\n  }\n  terminarSubida() {");
  troca("    marcarInv();salvar();\n    if (this.conj) this.conj = null;", "    marcarInv();salvar(); rpAndares?.aoMatar(this);\n    if (this.conj) this.conj = null;");
  troca("n=rpDetalhe.total; registrarCombate(); }", "n=rpDetalhe.total; n=Math.max(1,Math.round(n*(rpAndares?.fatorItem(this)||1))); registrarCombate(); }");
  troca("rpMed('recebido',Math.min(H.vida,n));H.vida = Math.max(0, H.vida - n);", "rpMed('recebido',Math.min(H.vida,n));H.vida = Math.max(0, H.vida - n); rpAndares?.drenar(de, n);");
  troca("    if (!noPortal(p)) continue;\n    if (ONLINE.papel === 'convidado')",
    "    if (!noPortal(p)) continue;\n    if (rpAndares && !rpAndares.portaoAberto(p)) { if (T > avisoPortal) { mensagem(rpAndares.avisoPortao(), 2.6); avisoPortal = T + 3.5; } continue; }\n    if (ONLINE.papel === 'convidado')");
  troca("const flor = MAPA_ID === 'floresta', cata = MAPA_ID === 'catacumba';", "const flor = MAPA_ID === 'floresta', cata = MAPA_ID === 'catacumba' || /^andar\\d+$/.test(MAPA_ID);");
  troca("prepararEquipamentos(ITENS);\nconst CONJUNTOS = {", "rpItensDePrata(ITENS);\nprepararEquipamentos(ITENS);\nconst CONJUNTOS = {");
  // a Floresta saiu: as caçadas de goblin saem da aba Caçadas
  troca("// regras do modo automático (aba Automático da mochila)",
    "for (const id of ['goblins', 'bruto', 'fogueira']) { const i = CACADAS.findIndex(c => c.id === id); if (i >= 0) CACADAS.splice(i, 1); }\n// regras do modo automático (aba Automático da mochila)");
  troca("'Derrote 10 necromantes no fundo das Catacumbas.'", "'Derrote 10 necromantes (do andar 3 para baixo).'");
  troca("rpGuilda.atualizar();", [
    "rpGuilda.atualizar();\n  rpAndares.atualizar();",
  ].join(''));
  // criação do módulo: logo antes do laço (junto com a guilda)
  troca("function laco() {\n  lojasCidade.atualizar();", [
    "rpAndares = criarAndares({",
    " save:()=>SAVE, mapa:()=>MAPA_ID, mapas:MAPAS, dados:()=>MAPA, pos:()=>H.pos, T:()=>T, vivo:()=>!!heroi&&H.vivo, viajando:()=>VIAGEM.ativa,",
    " jogando:()=>{const l=document.getElementById('rpLobby');return !!heroi&&!(l&&!l.hidden&&getComputedStyle(l).display!=='none');},",
    " convidado:()=>ONLINE.papel==='convidado', portais:()=>portais, inimigos:()=>esqs, itens:ITENS, idItemNivel, classe:()=>heroi?.nome,",
    " criarChefe:d=>{const e=new Esq(null,{tipo:d.tipo,x:d.x,z:d.z,r:d.r||0,nivel:d.nivel,chefe:true});esqs.push(e);return e;},",
    " criarDrop:(id,p)=>criarDrop(id,p), ouro:(v,p)=>{SAVE.ouro+=v;rpMed('ouro',v);$('#ouroN').textContent=rpGoldInfinito?'∞':SAVE.ouro;faiscasOuro(p,40,1);},",
    " msg:mensagem, popEm:(t,p,c)=>pop(t,p,c),",
    " propriedades:()=>{if(!heroi)return [];const eq=SAVE.equip[heroi.nome]||{};return [eq.arma,eq.secundaria].flatMap(id=>ITENS[id]?.prop||[]);},",
    " persistir:()=>{marcarInv();salvar(true);avisarLobby();}",
    "});",
    "function laco() {\n  lojasCidade.atualizar();",
  ].join('\n'));
});
console.log('Andares instalados:', ANDARES.map(a => a.n + ' ' + a.nome).join(', '));
