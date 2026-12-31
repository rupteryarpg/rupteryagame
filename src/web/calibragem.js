// Quanto a hunt endurece com a party e com a diferença de nível (calibragem.json explica os números; quem decide é o servidor, em servidor/hunts-party.sql).
// O servidor manda os números quando o herói entra e, a cada pedido, quantos da party caçam juntos (`cal`). Sem isso, nada muda: a hunt é a de sempre.
// Também manda quanto o nível pede do 55 em diante e a XP de dungeon e chefe (parte `xp`, em servidor/xp-do-55.sql).
// Usam: elites.js (vida e golpe do monstro na tela), rpg-system.js (dano do herói), a Casa de Caça (game.js), o farm automático (hunt.js) e a ficha do alvo.
const RPCalibragem=window.RPCalibragem=(()=>{
 let C=null,n=1,dito='';
 const vale=m=>{const c=m?.cfg;return !!c&&!m.passive&&!c.boss&&!c.echo&&!c.room&&!c.dev&&c.zone>0&&(c.zone<21||c.zone>32)}; // caçada: 1 a 20 e, do 33 em diante, as hunts do 60 ao 100; de 21 a 32 são dungeon e ruptura
 const nivelDe=m=>window.rupteryaRPG?.monsterTypes?.[m?.cfg?.ficha||m?.id||m]?.level??m?.cfg?.level??0;
 const reta=(L,x)=>{let a=null;for(const b of L){if(a&&x<=b[0])return (a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]))/100;a=b}return a[1]/100};
 const alem=(v,heroi,monstro)=>monstro-heroi-Math.max(v.folga+Math.max(0,Math.floor(((v.novato||0)-heroi)/2)),Math.floor(heroi*v.folgaPct/100)); // níveis acima do herói, já sem a folga
 // Quanto o golpe do herói vale num monstro acima dele: 1 = inteiro. A mesma conta de nivel_golpe.
 function golpe(heroi,monstro){const v=C?.nivel;if(!v?.ligado)return 1;const x=alem(v,heroi,monstro);return x<=0?1:reta(v.curva,x)}
 // Quanto o golpe do monstro pesa no herói: 1 = inteiro; acima do herói, mais (`acima`); bem abaixo dele, menos (`abaixo`). Só no jogo de cada um, como toda a vida contra monstro.
 function pesa(heroi,monstro){
  const v=C?.nivel;if(!v?.ligado)return 1;
  if(monstro>heroi){const x=alem(v,heroi,monstro);return x<=0||!v.acima?1:reta(v.acima,x)}
  const x=heroi-monstro-v.folgaAbaixo;return x<=0||!v.abaixo?1:reta(v.abaixo,x)
 }
 const apanha=m=>p&&vale(m)?pesa(p.level,nivelDe(m)):1;
 const contra=m=>p&&vale(m)?golpe(p.level,nivelDe(m)):1; // no monstro que está na tela
 const especie=id=>p&&!MOB_TYPES[id]?.boss?golpe(p.level,nivelDe(id)):1; // na lista da Casa de Caça, antes da viagem
 const forca=(q=n)=>({n:q,vida:(C?.party?.vida?.[q-1]??100)/100,dano:(C?.party?.dano?.[q-1]??100)/100,xp:(C?.party?.xp?.[q-1]??100)/100,inteiro:(C?.party?.xp?.[q-1]??100)>=100&&(C?.party?.ouro?.[q-1]??100)>=100}); // do monstro, para quem está sozinho, em dupla ou em trio
 // XP do 55 em diante e dos prêmios (servidor/xp-do-55.sql). A mesma conta de xp_do_feito: tantos bichos comuns do nível do herói, até o teto.
 const vezes=()=>C?.xp?.vezes||1;
 function feito(que,grau=0){const v=C?.xp,q=Array.isArray(v?.[que])?v[que][grau]:v?.[que];return p&&q>0?Math.floor(Math.min(q*(22+11*p.level),xpDoNivel(p.level)*v.teto/100)):0}
 // Na tela: '40.920 de XP (5% do nível)'. Vazio quando o servidor não manda os números.
 const promete=(que,grau)=>{const x=feito(que,grau);return x?x.toLocaleString('pt-BR')+' de XP ('+Math.max(1,Math.round(100*x/xpDoNivel(p.level)))+'% do seu nível)':''};
 const noMonstro=m=>n>1&&vale(m)?forca():null;
 // Quantos da party caçam juntos agora. Quem muda a vida e o golpe de cada monstro é Elites.assign, na mesma resposta.
 function juntos(q){n=Math.max(1,Math.min(3,q|0))}
 // Uma vez por hunt: por que o golpe rende pouco.
 function avisa(m){
  const v=contra(m);if(v>.8)return;const k=m.cfg.zone+'/'+p.id;if(dito===k)return;dito=k;
  log('Este monstro está '+(nivelDe(m)-p.level)+' níveis acima de você: seu golpe vale '+Math.round(v*100)+'% nele.','bad')
 }
 function party(){
  const membros=window.RPWorld?.grupo?.()||[],lim=C?.party?.distancia
  if(!p||!lim)return Math.min(3,1+membros.length)
  const min=Math.max(p.level,...membros.map(m=>m.level||0))-lim
  return p.level<min?1:Math.min(3,1+membros.filter(m=>m.level>=min).length)
 }
 // Na Casa de Caça: o que muda nesta hunt para este herói e para a party dele.
 function aviso(z,el){
  el.replaceChildren();const l=[...new Set(z?.kinds||[])].filter(id=>MOB_TYPES[id]&&!MOB_TYPES[id].passive&&!MOB_TYPES[id].boss).map(especie),pior=l.length?Math.min(...l):1,q=party(),f=forca(q),pc=x=>Math.round(x*100)+'%',mais=x=>'+'+Math.round((x-1)*100)+'%';
  const linha=t=>{const s=document.createElement('small');s.textContent=t;el.append(s)};
  const leve=p&&l.length?Math.max(...[...new Set(z.kinds)].filter(id=>MOB_TYPES[id]&&!MOB_TYPES[id].passive&&!MOB_TYPES[id].boss).map(id=>pesa(p.level,nivelDe(id)))):1;
  if(leve<.95)linha('Monstros muito abaixo do seu nível: o golpe do mais forte daqui vale '+pc(leve)+'.');
  if(pior<.95)linha('Monstros muito acima do seu nível: seu golpe vale '+pc(pior)+' no mais forte daqui.');
  {const forte=p&&l.length?Math.max(...[...new Set(z.kinds)].filter(id=>MOB_TYPES[id]&&!MOB_TYPES[id].passive&&!MOB_TYPES[id].boss).map(id=>pesa(p.level,nivelDe(id)))):1;if(forte>1.05)linha('O golpe do mais forte daqui pesa '+pc(forte)+' em você. Não junte muitos.')}
  if(C?.party?.ligado&&q>1&&(f.vida>1||f.dano>1))linha((q===2?'Caçando em dupla':'Caçando em trio')+': monstros com '+mais(f.vida)+' de vida e '+mais(f.dano)+' de dano.'+' Por pessoa, '+pc(f.xp)+' da XP e '+(C.party.ouro[q-1])+'% do ouro solo.');
  if(q>1&&C?.party?.equip)linha('Chances em relação ao solo • equipamentos abaixo de épico '+C.party.equip[q-1]+'% · materiais e espólios '+C.party.material[q-1]+'%.');
  if(C?.party?.ligado&&q===1&&forca(3).xp>1)linha('Em party cada um ganha mais XP: '+mais(forca(2).xp)+' em dupla e '+mais(forca(3).xp)+' em trio.');
  el.hidden=!el.childElementCount
 }
 return {receber:c=>{C=c&&typeof c==='object'?c:null;n=1;window.RP_IMUNIDADE?.(C?.imunidade)},config:()=>C,juntos,quantos:()=>n,golpe,contra,pesa,apanha,especie,forca,noMonstro,vale,avisa,aviso,vezes,feito,promete}
})();
