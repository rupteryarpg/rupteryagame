
const fs=require('node:fs');
const f='src/main.js';let s=fs.readFileSync(f,'utf8');
if(s.includes("import { criarLojas }"))throw Error('Lojas ja instaladas');
s="import { criarLojas } from './lojas.js';\n"+s;
const anchor='function laco() {';
if(s.split(anchor).length!==2)throw Error('Loop do jogo nao localizado de forma unica');
const integration=[
 "const lojasCidade = criarLojas({",
 " canvas, camera, itens:ITENS, ic, preco, save:()=>SAVE, classe:()=>heroi?.nome, mapa:()=>MAPA_ID, dados:()=>MAPA, pos:()=>H.pos,",
 " vivo:()=>!!heroi&&H.vivo, viajando:()=>VIAGEM.ativa, autoOn:()=>AUTO.on, autoOff:()=>alternarAuto(false),",
 " bloqueado:()=>{const l=document.getElementById('rpLobby');return invAberto()||grupoAberto()||!!(l&&!l.hidden&&getComputedStyle(l).display!=='none');},",
 " mover:ordemMover, parar:()=>{pararTudo();fecharMira();teclas.clear();}, foco:()=>canvas.focus(), msg:mensagem,",
 " persistir:()=>{document.getElementById('ouroN').textContent=SAVE.ouro;marcarInv();salvar(true);avisarLobby();}",
 "});",
 anchor,
 "  lojasCidade.atualizar();"
].join('\n');
s=s.replace(anchor,integration);
fs.writeFileSync(f,s);
