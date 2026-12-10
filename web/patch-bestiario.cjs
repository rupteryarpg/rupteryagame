
const fs=require('node:fs'),f='src/main.js';let s=fs.readFileSync(f,'utf8');
const once=(a,b,label)=>{if(s.split(a).length!==2)throw Error(label+': ancora nao unica '+a.slice(0,120));s=s.replace(a,()=>b)};
s="import {ANEL_BENCAO,registrarAbate,itemExclusivo} from './bestiario.js';\nimport {renderBestiario} from './bestiario-ui.js';\nimport './bestiario.css';\n"+s;
once("const TIPO = {","RAR.mitico={nome:'Mítico',cor:'#ffe18a'};\nconst TIPO = {","raridade mitica");
// Add the ring only AFTER the regular equipment tiers and loot list were initialized.
once("prepararItensCombate(ITENS);\nconst CUSTO","prepararItensCombate(ITENS);\nITENS.anel_bencao={...ANEL_BENCAO,st:{...ANEL_BENCAO.st}};\nconst CUSTO","reliquia de tier fixo");
once("  morrer() {\n    this.morto = true;","  morrer() {\n    if(this.morto)return;\n    this.morto = true;","impedir duplicacao por morte");
once("SAVE.stats.abatidos[heroi.nome]++; SAVE.stats.tipos[this.tipo] = (SAVE.stats.tipos[this.tipo] || 0) + 1;","SAVE.stats.abatidos[heroi.nome]++; SAVE.stats.tipos ||= {}; const bp=registrarAbate(SAVE.stats.tipos,this.tipo);","registro por especie");
once("soltarLoot(this.g.position, this.T.bruto ? 3 : this.T.distancia ? 2 : 1, this.nivel, recompensa);","soltarLoot(this.g.position, this.T.bruto ? 3 : this.T.distancia ? 2 : 1, this.nivel, recompensa);\n    if(bp.drop){criarDrop(bp.drop,this.g.position);mensagem('Mítico encontrado: Anel da Bênção!',3);}\n    else if(bp.liberou)mensagem('Bestiário completo! Drop do Anel da Bênção liberado.',4);\n    else if(bp.figurinha)mensagem('Figurinha completa: '+bp.nome,2.5);\n    marcarInv();salvar();","saque exclusivo independente dos rolls normais");
once("let pool = EQUIPAVEIS.filter(id => ITENS[id].rar === rar); if (!pool.length) pool = EQUIPAVEIS;","let pool = EQUIPAVEIS.filter(id => ITENS[id].rar === rar && !itemExclusivo(ITENS[id])); if (!pool.length) pool = EQUIPAVEIS.filter(id=>!itemExclusivo(ITENS[id]));","excluir mitico do loot comum");
once("function destinoSaque(id) {","function destinoSaque(id) {\n  if(itemExclusivo(ITENS[id]))return 'guardar';","proteger reliquia da venda/exclusao automatica");
once("const PRECO_RAR = {","const PRECO_RAR = {mitico:1500,","valor da reliquia");
once("perfil:renderPerfil, auto:renderAuto","perfil:renderPerfil, auto:renderAuto, bestiario:()=>renderBestiario(SAVE.stats.tipos,ic,afinidadesMonstro)","aba do bestiario");
once("$('#abas').addEventListener('click', e => {","{const b=document.createElement('button');b.type='button';b.dataset.aba='bestiario';b.setAttribute('role','tab');b.textContent='Bestiário';$('#abas').appendChild(b);}\n$('#abas').addEventListener('click', e => {","nova aba");
once("$('#load').style.display = 'none';","$('#load').style.display = 'none';\n  {const b=document.createElement('button');b.id='rpBestQuick';b.type='button';b.textContent='Bestiário';b.title='Coleção de criaturas e saques exclusivos';b.onclick=()=>{if(PERFIL_ATUAL===null||lobbyPersonagens?.visivel())return;abrirInv('bestiario');};document.body.appendChild(b);}","atalho visivel");
fs.writeFileSync(f,s);
const menu='src/mod-menu.js';let m=fs.readFileSync(menu,'utf8');
if(!m.includes(".filter(id=>!classe||"))throw Error('mod menu sem ancora');
m=m.replace(".filter(id=>!classe||(classe==='comuns'?!itens[id].classe:itens[id].classe===classe))",".filter(id=>!itens[id].bestiario&&(!classe||(classe==='comuns'?!itens[id].classe:itens[id].classe===classe)))");
fs.writeFileSync(menu,m);
console.log('BESTIARIO: tres figurinhas; anel mitico exclusivo do drop; contagens antigas preservadas.');
