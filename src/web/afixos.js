// Afixos dos equipamentos: linhas a mais pela raridade, sempre as mesmas para cada peça.
// Comum 0, Incomum 1, Raro 2, Épico 3, Lendário 3, Mítico 4, Primitivo 5 (na arma, todas; na mão secundária há quatro). Quais linhas entram sai do id da peça (sem sorteio),
// então todo jogador vê o mesmo item e o servidor recebe os mesmos números (servidor/combate-v2.sql, gerado por
// servidor/gerar-afixos.cjs a partir deste arquivo). Os valores crescem com o nível da peça.
// Nunca entram ataque, defesa ou def. mágica: esses continuam sendo o corpo da peça. Vida, mana e crítico só entram
// depois do atributo que a forja aumenta, para a forja continuar subindo o mesmo atributo de antes.
const RPAfixos=(()=>{
 const QTD=[0,1,2,3,3,4,5];
 const POOL={weapon:['crit','haste','fisico','roubo','bonus'],offhand:['hp','cura','crit','resist'],helmet:['hp','mp','resist','crit'],
  chest:['hp','resist','mp'],legs:['hp','resist','move'],hands:['crit','haste','hp','resist'],boots:['move','hp','resist'],
  ring:['crit','roubo','fisico','hp','mp','resist'],neck:['mp','cura','hp','resist','crit']};
 // Peça geral (nível 1 a 55, que não é de chefe): só o básico, que ajuda qualquer classe. O resto fica para as peças de classe e de chefe.
 const GERAL={weapon:['fisico','bonus','crit','haste'],offhand:['hp','cura','mp','resist'],helmet:['hp','mp','resist','cura'],chest:['hp','resist','mp','cura'],
  legs:['hp','resist','mp','cura'],hands:['hp','mp','resist','cura'],boots:['move','hp','resist','mp'],ring:['hp','mp','resist','cura'],neck:['mp','cura','hp','resist']};
 const ELEMENTOS=['fire','ice','holy','dark','nature','poison','magic'];
 const ORDEM_FORJA=['atk','def','mdef','hp','mp','crit'];
 const valor=(k,L)=>({hp:Math.round(4+L*1.2),mp:Math.round(3+L*.8),crit:1+Math.floor(L/40),haste:2+Math.floor(L/50),move:2+Math.floor(L/60),
  cura:Math.round(2+L*.3),fisico:3+Math.floor(L/30),roubo:1+Math.floor(L/60),resist:3+Math.floor(L/25),bonus:Math.round(1+L*.15)})[k];
 const NOMES={hp:'Vida',mp:'Mana',crit:'Crítico',haste:'Vel. de ataque',move:'Movimento',cura:'Cura',fisico:'Dano físico',roubo:'Roubo de vida',resist:'Resist.',bonus:'Dano'};
 // FNV-1a: o mesmo número em qualquer navegador e no Node.
 const hash=t=>{let h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
 function gerar(i){
  const qtd=QTD[i.rank|0]||0,pool=(typeof RPClasses!=='undefined'&&RPClasses.geral(i)?GERAL:POOL)[i.slot];
  if(!qtd||!pool||!i.kit||i.premium||i.echo||!i.stats)return null;
  const L=i.level||1,st=i.stats,primeiro=ORDEM_FORJA.findIndex(k=>st[k]);
  const pode=k=>{const o=ORDEM_FORJA.indexOf(k);return o<0||(primeiro>=0&&o>=primeiro)};
  // Peça de conjunto de classe: as mesmas linhas nas três faixas (o sorteio é pela classe e pelo espaço, não pelo id), para a de cima nunca perder para a de
  // baixo; o anel começa sempre pelo dano.
  const nome=i.caca?i.slot+'/'+i.allowed[0]:i.id,ordem=pool.filter(pode).map(k=>[k,i.caca&&k==='fisico'&&i.slot==='ring'?-1:hash(nome+'|'+k)]).sort((a,b)=>a[1]-b[1]||(a[0]<b[0]?-1:1)).map(([k])=>k);
  const out={};
  for(const k of ordem.slice(0,qtd)){
   const v=valor(k,L);
   if(k==='resist'||k==='bonus'){
    // Dano extra reforça o elemento que a arma já tem; resistência entra num elemento novo da peça.
    const tem=st[k]||{},livres=ELEMENTOS.filter(e=>!(e in tem)),lista=k==='bonus'&&Object.keys(tem).length?[Object.keys(tem)[0]]:livres.length?livres:ELEMENTOS;
    const el=lista[hash(nome+'#'+k)%lista.length];out[k]={[el]:v}
   }else out[k]=v
  }
  return Object.keys(out).length?out:null
 }
 // Soma os afixos (ou uma fração deles, como nos Ecos) aos atributos.
 function somar(stats,a,f=1){
  const s={...stats};
  for(const [k,v] of Object.entries(a||{})){
   if(typeof v==='number')s[k]=(s[k]||0)+v*f;
   else{const o={...(s[k]||{})};for(const [e,n] of Object.entries(v))o[e]=(o[e]||0)+n*f;s[k]=o}
  }
  return s
 }
 // Linhas de texto: [texto, tipo de dano ou null] para pintar com a cor do tipo.
 function linhas(a){
  const out=[];
  for(const [k,v] of Object.entries(a||{})){
   if(k==='resist'||k==='bonus'){for(const [e,n] of Object.entries(v))out.push([NOMES[k]+' '+(typeof window!=='undefined'&&window.RPCombate?window.RPCombate.nome(e).toLowerCase():e)+' +'+n+(k==='resist'?'%':''),e,k])}
   else out.push([NOMES[k]+' +'+v+(['crit','haste','move','fisico','roubo'].includes(k)?'%':''),k==='fisico'?'physical':null,k])
  }
  return out
 }
 // Aplica a todas as peças: primeiro as originais, depois os Ecos com um quarto dos afixos da peça de origem.
 function aplicar(entries){
  const por={};
  // A marca "afixos" (1, ou 0,25 nos Ecos) fica nos atributos: o banco só soma em peça sem ela.
  for(const i of entries){const a=gerar(i);if(a){i.afixos=a;i.stats={...somar(i.stats,a),afixos:1};por[i.id]=a}}
  for(const i of entries)if(i.echo&&i.echoOf&&por[i.echoOf]&&i.slot){i.afixos=por[i.echoOf];i.afixosFracao=.25;i.stats={...somar(i.stats,por[i.echoOf],.25),afixos:.25}}
  return por
 }
 return {QTD,POOL,valor,gerar,somar,linhas,aplicar,NOMES}
})();
if(typeof module!=='undefined')module.exports=RPAfixos;
