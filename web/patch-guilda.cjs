// Guilda dos Aventureiros: o salão vira o lugar central (mapa 'cidade'), com balcão de missões, contratos, ranks,
// pergaminho de retorno, área segura na porta de chegada das caçadas, analisador, bag save e perda de saque na morte.
// Roda por último no build (depois de todos os outros patches do main.js).
const fs = require('node:fs');
const f = 'src/main.js';
let s = fs.readFileSync(f, 'utf8');
if (s.includes("from './guilda/guilda.js'")) throw Error('Guilda já instalada');
function troca(a, b) {
  const n = s.split(a).length - 1;
  if (n !== 1) throw Error(`Guilda: âncora ${n === 0 ? 'ausente' : 'repetida'}: ` + a.slice(0, 90));
  s = s.replace(a, () => b);
}
s = "import { criarGuilda } from './guilda/guilda.js';\nlet rpGuilda = null;\n" + s;

// o mapa central: Salão da Guilda (interior fechado, sem portais)
troca("cidade: {nome:'Cidade de Rupterya', titulo:'Cidade', kits:['CidadeKit'], inimigos:[], chao:'#4d6a35', portal:'#7fd4ff',",
  "cidade: {nome:'Salão da Guilda', titulo:'Guilda', kits:['GuildaKit'], inimigos:[], chao:'#140d09', portal:'#ffcf7a',");
troca("ceu:'#b98c78', hemi:{cor:'#ffe2c6', baixo:'#4a3b2a', forca:.95}, sol:{cor:'#ffd2a4', forca:1.3, dx:-11, dz:-4}, heroi:.8,",
  "ceu:'#140d09', hemi:{cor:'#ffe0bd', baixo:'#3a281b', forca:1.0}, sol:{cor:'#ffd6a8', forca:1.15, dx:-6, dz:-9}, heroi:1.1,");
troca("'Voltar para a cidade'", "'Voltar para a Guilda'");
troca("'Lugar seguro · portais ao norte'", "'Lugar seguro · caçadas no balcão de missões'");
troca("(TOQUE ? 'Ande até um portal para caçar' : 'Clique direito para andar até um portal')", "(TOQUE ? 'Toque no balcão de missões para caçar' : 'Vá até o balcão de missões para escolher a caçada')");
troca("$('#viagemTxt').textContent = deRede ? 'Indo junto com a dupla…' : 'Atravessando o portal…';",
  "$('#viagemTxt').textContent = deRede ? 'Indo junto com a dupla…' : (VIAGEM.txt || 'Atravessando o portal…');");

// golpe recebido: área segura e contador sem combate
troca("  registrarCombate();\n  n = danoRecebido(n,EST,", "  if (rpGuilda?.protegido()) return;\n  registrarCombate(); rpGuilda?.atacado();\n  n = danoRecebido(n,EST,");
// morte e volta para a guilda
troca("if (H.vida <= 0) { rpMed('mortes',1);", "if (H.vida <= 0) { rpGuilda?.morreu();rpMed('mortes',1);");
troca("function reviver() {", "function reviver() { const rpMorto = !H.vivo; reviverNoLugar(); if (rpMorto && H.vivo) rpGuilda?.aposReviver(); }\nfunction reviverNoLugar() {");
// medições para o analisador e saque em risco
troca("function rpMed(campo,valor){", "function rpMed(campo,valor){rpGuilda?.med(campo,valor);");
troca("function pegar(id, n = 1) {\n  const it = ITENS[id];", "function pegar(id, n = 1) {\n  const it = ITENS[id]; rpGuilda?.pegou(id, n);");
// conserto só na guilda
troca("function repararItemSelecionado() {\n  if (!selInv) return false;",
  "function repararItemSelecionado() {\n  if (!selInv) return false;\n  if (MAPA_ID !== 'cidade') { avisoInv('O conserto é feito na Guilda.'); return false; }");
troca("Repare na mochila com ouro.", "Conserte na Guilda.");

troca("function laco() {\n  lojasCidade.atualizar();", [
  "rpGuilda = criarGuilda({",
  " canvas, camera, scene, itens:ITENS, ic, mapas:MAPAS, save:()=>SAVE, mapa:()=>MAPA_ID, dados:()=>MAPA, pos:()=>H.pos, T:()=>T,",
  " vivo:()=>!!heroi&&H.vivo, viajando:()=>VIAGEM.ativa,",
  " jogando:()=>{const l=document.getElementById('rpLobby');return !!heroi&&!(l&&!l.hidden&&getComputedStyle(l).display!=='none');},",
  " bloqueado:()=>{const l=document.getElementById('rpLobby');return invAberto()||grupoAberto()||!!(l&&!l.hidden&&getComputedStyle(l).display!=='none');},",
  " nivel:()=>heroi?SAVE.nivel[heroi.nome].lv:1, autoOn:()=>AUTO.on, autoOff:()=>alternarAuto(false),",
  " mover:ordemMover, parar:()=>{pararTudo();fecharMira();teclas.clear();}, foco:()=>canvas.focus(), msg:mensagem,",
  " pop:t=>pop(t,H.pos,'#8dffb0'), efeitoOuro:()=>faiscasOuro(H.pos,30,.8),",
  " online:()=>({sala:!!ONLINE.sala,papel:ONLINE.papel}),",
  " armaduras:()=>{if(!heroi)return [];const eq=SAVE.equip[heroi.nome]||{};return Object.entries(eq).filter(([sl,id])=>id&&ehArmadura(sl,id)).map(([,id])=>id);},",
  " durabilidade:durabilidadeItem, custoReparo, recalcular:()=>{recalcular();marcarInv();},",
  " viajar:(d,txt)=>{VIAGEM.txt=txt;return Promise.resolve(viajar(d)).finally(()=>{VIAGEM.txt=null;});},",
  " chefeDoAndar:n=>(typeof rpChefeDoAndar==='function'?rpChefeDoAndar(n):null),",
  " persistir:()=>{document.getElementById('ouroN').textContent=rpGoldInfinito?'∞':SAVE.ouro;marcarInv();salvar(true);avisarLobby();}",
  "});",
  "function laco() {\n  lojasCidade.atualizar();\n  rpGuilda.atualizar();",
].join('\n'));
fs.writeFileSync(f, s);
console.log('Guilda instalada no main.js');
