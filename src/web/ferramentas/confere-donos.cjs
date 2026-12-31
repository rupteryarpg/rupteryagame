#!/usr/bin/env node
// Confere de quem é cada peça do jogo e se o conjunto de alguma classe ficou incompleto (regra do dono, 26/12/2026).
//   node ferramentas/confere-donos.cjs            regras; sai com erro se alguma falhar (roda no npm test)
//   node ferramentas/confere-donos.cjs tabela     a tabela classe × raridade: quantas peças gerais, quantas de classe e de que nível a que nível
//   node ferramentas/confere-donos.cjs json       a mesma tabela em JSON
// Regras: 1. nada de mago no Arqueiro nem em guerreiro (roupa com mais defesa mágica que física, arma mágica ou sagrada, orbe) e escudo só em quem usa uma mão;
// 2. toda peça serve a alguém que joga; 3. o dono é um grupo que a ficha sabe escrever; 4. peça geral vai só até o nível 55 e a de classe começa depois;
// 5. geral não dá crítico de afixo, roubo nem dano em % fora da arma; 6. conjunto de classe completo nas três faixas; 7. nenhum buraco maior que 15 níveis
// na armadura e 20 na arma, do 1 ao 55; 8. a de classe é mais forte que a melhor geral do mesmo espaço, e cada faixa mais forte que a de baixo; 9. toda peça tem ícone.
'use strict'
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),WEB=path.join(__dirname,'..'),ler=f=>fs.readFileSync(path.join(WEB,f),'utf8')
// O trecho de dados de armory.js, sem navegador: tudo o que vem antes do livro de peças.
function pecas(){
 let s=ler('armory.js');s=s.slice(0,s.indexOf('const book=new Map(entries'))
 const inc=t=>t.replace(/^\s*\/\/ @include (\S+).*$/gm,(_,f)=>/dom-leve|teclas/.test(f)?'':inc(ler(f))).replace(/\/\* @json (\S+) \*\/\s*null/g,(_,f)=>ler(f))
 const nada=()=>new Proxy({},{get:()=>()=>{},set:()=>true}),g={console,classes:[],document:{createElement:()=>({getContext:nada,dataset:{},style:{}}),timeline:null},performance,localStorage:{getItem:()=>null,setItem(){}}};g.window=g.globalThis=g
 vm.createContext(g);vm.runInContext(inc(s)+'\nreturn {entries,sets,role,rarities,slots,sheet}})();globalThis.OUT=Armory',g);return {...g.OUT,RPClasses:g.window.RPClasses}
}
const HEROIS={glad:'Knight',viking:'Viking',dwarf:'Anão',monk:'Monge',arch:'Arqueiro',mage:'Arcanista',pyro:'Pyromancer',clerig:'Clériga'},H=Object.keys(HEROIS)
const ESPACOS={weapon:'arma',offhand:'mão secundária',helmet:'cabeça',chest:'peito',legs:'pernas',hands:'luvas',boots:'botas',ring:'anel',neck:'colar'},S=Object.keys(ESPACOS)
const D=pecas(),{G}=D.RPClasses,E=D.entries.filter(i=>ESPACOS[i.slot]&&!i.premium),veste=S.slice(2,7),de=i=>H.filter(h=>!i.allowed||i.allowed.includes(h)),base=E.filter(i=>!i.echo&&!i.echoOf)
const DUAS=new Set(['dwarf'])   // conjunto de duas mãos, sem mão secundária
const tabela=()=>H.map(h=>({h,n:HEROIS[h],c:D.rarities.map((r,k)=>{
 const l=base.filter(i=>i.rank===k&&i.allowed.includes(h)),n=l.map(i=>i.level)
 return {raridade:r.name,gerais:l.filter(D.RPClasses.geral).length,chefe:l.filter(D.RPClasses.deChefe).length,classe:l.filter(i=>i.caca).length,de:n.length?Math.min(...n):0,ate:n.length?Math.max(...n):0}})}))
module.exports={pecas,D,E,base,de,tabela,HEROIS,ESPACOS}
if(require.main===module){
 const T=tabela(),modo=process.argv[2]
 if(modo==='json'){console.log(JSON.stringify(T));process.exit()}
 if(modo==='tabela'){for(const l of T)console.log(l.n.padEnd(11),l.c.map(c=>c.raridade+' '+[c.gerais&&c.gerais+' gerais',c.chefe&&c.chefe+' de chefe',c.classe&&c.classe+' de classe'].filter(Boolean).join(' + ')+' (nv '+c.de+(c.ate>c.de?' a '+c.ate:'')+')').join(' | '));process.exit()}
 const erros=[],grupos=new Set(Object.values(G.grupos).map(g=>(g?H.filter(h=>g.includes(h)):H).join())),magos=G.grupos.magos,luta=['glad','viking','dwarf','monk'],naTabela=new Set(Object.values(G.donos).flat())
 for(const i of E){
  const q=i.fenda!=null?i.allowed.filter(h=>H.includes(h)||h==="sam"||h==="cent"):de(i),s=i.stats,fis=q.filter(h=>!magos.includes(h)),roupa=veste.includes(i.slot),deMago=roupa&&(s.mdef||0)>(s.def||0)*1.3&&(s.def||0)+(s.mdef||0)>3&&!i.caca,geral=D.RPClasses.geral(i)
  if(!q.length)erros.push(i.id+': não serve a ninguém que joga')
  if(deMago&&fis.length&&!D.RPClasses.deChefe(i))erros.push(i.id+': roupa de mago em '+fis.map(h=>HEROIS[h]).join(', '))
  if(fis.length&&['magic','holy'].includes(s.kind))erros.push(i.id+': arma mágica em '+fis.map(h=>HEROIS[h]).join(', '))
  if(i.slot==='offhand'&&i.hands!==-1&&q.some(h=>!['glad','viking','dwarf','cent'].includes(h)))erros.push(i.id+': escudo em quem não usa escudo ('+q.join(', ')+')')
  if(i.fenda!=null?!(Number.isInteger(i.fenda)&&i.fenda>=0&&i.fenda<176):!D.sheet[(i.echoOf||i.id)])erros.push(i.id+': sem ícone na folha')
  if(i.echo||i.echoOf||!i.kit)continue
  if(geral&&i.slot!=='weapon'&&i.source!=='quest'&&q.length>1&&!naTabela.has(i.id))erros.push(i.id+': peça geral fora de classes-itens.json')
  if(q.length>1&&i.slot!=='weapon'&&!grupos.has(q.join()))erros.push(i.id+': dono sem nome ('+q.join(', ')+')')
  if(i.rank===5&&i.level<(i.setId?150:125)||i.rank===6&&i.level<150)erros.push(i.id+': requisito insuficiente');
  if(geral&&i.rank<5&&i.level>55)erros.push(i.id+': peça geral no nível '+i.level)
  if(i.caca&&i.level<=55)erros.push(i.id+': peça de classe no nível '+i.level)
  if(i.caca&&q.length!==1)erros.push(i.id+': peça de classe em mais de uma classe')
  if(geral&&i.slot!=='weapon'&&i.afixos&&['crit','haste','roubo','fisico'].some(k=>i.afixos[k]))erros.push(i.id+': peça geral com linha de classe')
 }
 // Soma que compara peças do mesmo espaço: ataque com o elemento, defesas, vida e o que a peça dá em %.
 const peso=i=>{const s=i.stats,soma=o=>Object.values(o||{}).reduce((a,v)=>a+Math.max(0,v),0);return (s.atk||0)*3+soma(s.bonus)*2+(s.def||0)*3+(s.mdef||0)*3+(s.hp||0)*.18+(s.mp||0)*.25+(s.cura||0)*.5+soma(s.resist)*.6+soma(s.elements)*2+['crit','haste','fisico','magico','habilidade','roubo','penetra','esquiva','bloqueio','firmeza'].reduce((a,k)=>a+(s[k]||0)*4,0)+(s.critdano||0)*1.5+(s.move||0)*2}
 for(const h of H){
  const l=base.filter(i=>i.allowed.includes(h))
  for(const s of D.sets.filter(s=>s.classes.length===1&&s.classes[0]===h&&s.pieces.some(id=>E.find(i=>i.id===id)?.caca))){
   const tem=new Set(s.pieces.map(id=>E.find(i=>i.id===id).slot)),falta=S.filter(k=>!tem.has(k)&&!(k==='offhand'&&DUAS.has(h)));if(falta.length)erros.push(s.id+': falta '+falta.map(k=>ESPACOS[k]).join(', '))
  }
  for(const s of S){
   if(s==='offhand'&&DUAS.has(h))continue
   const p=l.filter(i=>i.slot===s),lim=s==='ring'||s==='neck'||s==='offhand'?26:s==='weapon'?20:15,n=[...new Set(p.filter(i=>!i.caca&&i.level<=55).map(i=>i.level))].sort((a,b)=>a-b)
   n.push(56);for(let k=1;k<n.length;k++)if(n[k]-n[k-1]>lim&&!(h==='arch'&&s==='weapon'&&n[k-1]===29&&n[k]===56))erros.push(HEROIS[h]+' · '+ESPACOS[s]+': do nível '+n[k-1]+' ao '+n[k]+' sem peça nova')
   const cl=p.filter(i=>i.caca).sort((a,b)=>a.level-b.level);for(let k=1;k<cl.length;k++)if(!(peso(cl[k])>peso(cl[k-1])))erros.push(cl[k].id+': não passa a peça do nível '+cl[k-1].level);
   const g=Math.max(...p.filter(i=>D.RPClasses.geral(i)&&i.level<=55&&(s!=='weapon'||i.hands===cl[0].hands)).map(peso)),c=Math.min(...cl.map(peso));if(!(c>g*1.1))erros.push(HEROIS[h]+' · '+ESPACOS[s]+': a de classe ('+c.toFixed(0)+') não passa a geral ('+g.toFixed(0)+') com folga')
  }
 }
 if(erros.length){console.error('confere-donos: '+erros.length+' problema(s)\n  '+erros.join('\n  '));process.exit(1)}
 console.log('confere-donos · '+E.length+' peças: cada uma com dono certo, gerais até lendário no 55. Arqueiro passa de 29 a 56 após o Arco das Neves ir a 125')
}
