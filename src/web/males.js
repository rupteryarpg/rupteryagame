// Efeitos negativos no herói (pedido do dono, 25/12/2026). Duas partes:
//  1. a regra: monstro marcado, elite, Eco ou chefe que tira vida pode envenenar (corta a cura), fazer sangrar (tira vida por alguns segundos) ou
//     quebrar a armadura (−30% de defesa física). É sempre por chance, e a resistência ao tipo do golpe diminui essa chance. Números e quem causa: males.json.
//     Cada jogo cuida só do próprio herói, como todo dano de monstro; o PvP não passa por aqui.
//  2. os ícones em cima da barra de XP: cada linha de LISTA lê o estado que a conta usa. Nada decorativo. A cura da poção (pocao-vida.js) aparece aqui também, com a borda verde.
//  ate   instante (worldTime) em que acaba · dura  duração cheia, para a barrinha · solto  sem contagem: dura enquanto o herói fica no lugar
window.RPMales=(()=>{
'use strict';
const C=/* @json males.json */null;
const pct=v=>Math.round(v*100)+'%',num=v=>v.toLocaleString('pt-BR'),ESP=Object.entries(C.monstros).sort((a,b)=>b[0].length-a[0].length);
const cabe=(id,k)=>id===k||id.startsWith(k+'_'),achados=new Map();
const FICHA={
 veneno:{nome:'Veneno',estado:'Envenenado',icone:'x-veneno',cor:'#9fe05a',faz:'Corta a cura em '+C.veneno.corta+'% por '+C.veneno.dura+' s',contra:'Resistência a veneno diminui a chance. Antídoto cura.'},
 sangue:{nome:'Sangramento',estado:'Sangrando',icone:'x-sangue',cor:'#ff5a63',faz:'Mais '+C.sangue.dano+'% do dano do golpe em '+C.sangue.dura+' s',contra:'Resistência física diminui a chance.'},
 armadura:{nome:'Quebra de armadura',estado:'Armadura Quebrada',icone:'x-armadura',cor:'#b9cbe6',faz:'Defesa física −'+C.armadura.corta+'% por '+C.armadura.dura+' s',contra:'Resistência física diminui a chance.'}
};
// Que efeito a espécie causa: o nome mais comprido que cabe em males.json.
function de(id){if(!id)return null;if(!achados.has(id))achados.set(id,ESP.find(([k])=>cabe(id,k))?.[1]||null);return achados.get(id)}
const marcado=id=>C.marca.some(k=>cabe(id,k)),especie=m=>m.cfg?.ficha||m.id;
function chance(m){const c=m.cfg||{};return !de(especie(m))?0:c.room||c.boss?C.chance.chefe:c.echo?C.chance.eco:c.elite?C.chance.elite[c.elite]:marcado(especie(m))?C.chance.comum:0}
// Resistência que segura o efeito, de 0 ao teto: veneno contra o veneno; a do corte, da perfuração ou do impacto contra os outros dois.
const TIPO={veneno:['poison'],sangue:['slash','pierce'],armadura:['blunt']};
function resiste(k,m){const r=rupteryaRPG.stats()?.resist||{},mix=rupteryaRPG.monsterTypes[especie(m)]?.ataque||{},t=TIPO[k].slice().sort((a,b)=>(mix[b]||0)-(mix[a]||0))[0];return Math.max(0,Math.min(RPJoias.resMax,+r[t]||0))}
const meu=()=>p.males||={prox:{},livre:{},quem:{}},ativo=k=>k==='veneno'?p.venenoAte>worldTime:k==='sangue'?!!p.sangue:p.fragilAte>worldTime;
// Sono (Tecelão de Sonhos): o herói não anda nem ataca por alguns segundos. O primeiro golpe que tira vida acorda, e depois ele fica um tempo sem poder dormir.
function dorme(m){
 const M=meu();if(p.dead||M.livre.sono>worldTime||worldTime<(p.immune||0))return;const seg=C.sono.dura;
 M.quem.sono=m?.cfg?.name||'';M.livre.sono=worldTime+seg+C.sono.respiro;p.dormeDe=worldTime;p.dormeAte=worldTime+seg;p.samLock=Math.max(p.samLock||0,p.dormeAte);p.nextAtk=Math.max(p.nextAtk,p.dormeAte);
 path=[];pendingDir=walkGoal=clickMark=null;RPArte.males.sono(p);float(p.x,p.y-64,'Dormindo','#d6a8ff')
}
function acorda(){p.dormeAte=0;p.samLock=worldTime;p.nextAtk=worldTime+.1;float(p.x,p.y-64,'Acordou!','#f0dcff')}
// Taco no chão (Algoz do Lago): zonzo por um instante, sem andar nem atacar. Golpe não acorda, e depois há um respiro.
function atordoa(m,seg){
 const M=meu();if(p.dead||M.livre.tonto>worldTime||worldTime<(p.immune||0))return;
 M.quem.tonto=m?.cfg?.name||'';M.livre.tonto=worldTime+seg+C.respiro;p.tontoDura=seg;p.zonzoAte=worldTime+seg;p.samLock=Math.max(p.samLock||0,p.zonzoAte);p.nextAtk=Math.max(p.nextAtk,p.zonzoAte);
 path=[];pendingDir=walkGoal=clickMark=null;RPArte.atordoado(p,seg);float(p.x,p.y-64,'Atordoado','#ffe28a')
}
// Golpe que sempre faz sangrar (Açougueiro). Vale o mesmo descanso dos outros: não soma nem recomeça.
function sangra(m,perdeu){const M=meu();if(!(perdeu>0)||p.dead||ativo('sangue')||M.livre.sangue>worldTime)return;aplica('sangue',m,perdeu)}
// Todo golpe de monstro que tirou vida passa por aqui (rpg-system.js, damagePlayer).
function golpe(m,perdeu){
 if(perdeu>0&&p.dormeAte>worldTime&&worldTime>p.dormeDe)acorda();
 if(!(perdeu>0)||p.dead||!m?.cfg)return;const k=de(especie(m));let ch=k&&chance(m);if(!ch)return;const M=meu();
 if(ativo(k)||M.livre[k]>worldTime||M.prox[k]>worldTime||k==='veneno'&&p.cleanUntil>worldTime)return;
 M.prox[k]=worldTime+C.janela;if(m.laser)ch=Math.min(100,ch*C.laser);ch*=window.RPPets?.males()??1;
 const sorte=Math.random()*100;if(sorte>=ch)return;
 if(sorte>=ch*(1-resiste(k,m)/100)){float(p.x,p.y-64,'Resistiu',FICHA[k].cor);return}
 aplica(k,m,perdeu)
}
function aplica(k,m,perdeu=0){
 if(p.dead)return;const M=meu(),F=FICHA[k],seg=C[k].dura;M.quem[k]=m?.cfg?.name||'';M.livre[k]=worldTime+seg+C.respiro;
 if(k==='veneno')p.venenoAte=worldTime+seg;
 else if(k==='sangue'){p.sangue={ate:worldTime+seg,prox:worldTime+1,n:Math.max(1,Math.ceil(perdeu*C.sangue.dano/100/seg)),m}}
 else{p.fragilAte=worldTime+seg;RPArte.males.armadura(p)}
 float(p.x,p.y-64,F.estado,F.cor);log(F.estado+' · '+F.faz,'bad')
}
// O sangue tira vida sem contar como golpe: não segura a volta para casa nem interrompe o herói. O último pingo passa pelo dano normal, que cuida da morte.
function pinga(n,m){
 if(Frontier.sheltered(p)||worldTime<(p.immune||0))return;if(p.hp-n<=0)return danoDireto(n,m);
 p.hp-=n;float(p.x+(Math.random()*16-8),p.y-46,'-'+num(n),'#ff5a63');burst(p.x,p.y-20,'#a01824',3)
}
function tick(){
 if(!p)return;if(p.dead||Frontier.town(p)){if(p.males)limpa();return}
 if(p.venenoAte&&p.cleanUntil>worldTime){p.venenoAte=0}
 if(p.venenoAte>worldTime)RPArte.males.veneno(p);if(p.sangue)RPArte.males.sangue(p);
 const g=p.sangue;if(g&&worldTime>=g.prox){g.prox+=1;pinga(g.n,g.m);if(p.sangue===g&&g.prox>g.ate+.05)p.sangue=null}
}
function limpa(){if(p.dormeAte>worldTime||p.zonzoAte>worldTime)p.samLock=worldTime;p.dormeAte=p.zonzoAte=p.venenoAte=p.fragilAte=p.slowUntil=0;p.sangue=p.males=p.chao=null}
// Quanto da cura entra (1 = inteira) e quanto da defesa física sobra. Toda cura do herói passa por `corte` (ganha, em game.js, e `cura` nas outras).
const corte=()=>p?.venenoAte>worldTime?1-C.veneno.corta/100:1,cura=n=>n>0?Math.max(1,Math.floor(n*corte())):n,defesa=()=>p.fragilAte>worldTime?1-C.armadura.corta/100:1;
// Para a wiki e a lista de criaturas da caçada: o efeito da espécie e a chance de cada grau. `chefe`: chefe de sala, que não tem grau.
const info=(id,chefe)=>{const k=de(id);return k&&{k,...FICHA[k],comum:marcado(id)?C.chance.comum:0,chances:chefe?[['Chefe',C.chance.chefe]]:[...(marcado(id)?[['Comum',C.chance.comum]]:[]),...['Branco','Azul','Vermelho','Premier'].map((n,i)=>[n,C.chance.elite[i+1]]),['Eco',C.chance.eco]]}};

// ───── Os ícones ─────
const CHAO={poison:['x-poca','Poça de veneno'],fire:['x-queima','Chão em chamas']},chao=()=>CHAO[p.chao?.kind]||['x-alma','Chama das almas'];
const veioDe=k=>()=>p.males?.quem[k]||'',com=(k,ate,faz)=>({id:k,icone:()=>FICHA[k].icone,nome:()=>FICHA[k].estado,ate,dura:()=>C[k].dura,faz,causa:veioDe(k),contra:FICHA[k].contra});
const LISTA=[
 {id:'cura',bom:true,icone:()=>'pocao-vida',nome:()=>'Curando',ate:()=>p.curaAos?.ate,dura:()=>p.curaAos.n,faz:()=>'+'+num(Math.round(p.curaAos.seg))+' de vida por segundo',causa:()=>'Poção de vida'},
 {id:'pedra',icone:()=>'x-pedra',nome:()=>'Petrificado',ate:()=>p.presoAte,dura:()=>2.5,faz:()=>'Você não anda, não ataca e não usa habilidades.',causa:()=>'Olhar da Medusa'},
 {id:'sono',icone:()=>'x-sono',nome:()=>'Dormindo',ate:()=>p.dormeAte,dura:()=>C.sono.dura,faz:()=>'Você não anda, não ataca e não usa habilidades. Um golpe acorda.',causa:veioDe('sono')},
 {id:'tonto',icone:()=>'d-martelo',nome:()=>'Atordoado',ate:()=>p.zonzoAte,dura:()=>p.tontoDura,faz:()=>'Você não anda, não ataca e não usa habilidades.',causa:veioDe('tonto')},
 com('armadura',()=>p.fragilAte,()=>'Defesa física −'+C.armadura.corta+'%'),
 com('sangue',()=>p.sangue?.ate,()=>'−'+num(p.sangue.n)+' de vida por segundo'),
 com('veneno',()=>p.venenoAte,()=>'Toda cura vale '+(100-C.veneno.corta)+'%'),
 {id:'lento',icone:()=>'x-lento',nome:()=>'Lentidão',ate:()=>p.slowUntil,dura:()=>1.2,solto:true,faz:()=>'Velocidade −'+pct(1-Armory.stars.speed(1)),causa:()=>'Saia de cima da poça para passar.'},
 {id:'chao',icone:()=>chao()[0],nome:()=>chao()[1],ate:()=>p.chao?.ate,dura:()=>1,solto:true,faz:()=>'−'+num(p.chao.dano)+' de vida a cada 0,7 s',causa:()=>'Saia de cima do chão que fere.'}
];
const caixa=document.createElement('div');caixa.id='rp-males';caixa.setAttribute('aria-label','Efeitos no herói');caixa.hidden=true;
const dica=document.createElement('div');dica.id='rp-mal-dica';dica.setAttribute('role','tooltip');dica.hidden=true;
const el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s)e.textContent=s;return e};
let aberta=null,escrita='',ateToque=0;const vivos=new Map();
const ativos=()=>typeof p==='undefined'||!p||!ready||p.dead?[]:LISTA.filter(m=>m.ate()>worldTime);
// Só reescreve quando algum texto muda, para a tradução não trabalhar à toa.
function mostra(m){
 aberta=m.id;dica.classList.toggle('bom',!!m.bom);const L=[['b',m.nome()],['span',m.faz()],...(m.causa()?[['i',m.causa()]]:[]),...(m.contra?[['i',m.contra]]:[]),...(m.solto?[]:[['small','Acaba em '+Math.ceil(m.ate()-worldTime)+' s']])],k=L.join('|');
 if(k!==escrita){escrita=k;dica.replaceChildren(...L.map(([t,s])=>el(t,'',s)))}
 dica.hidden=false;const b=vivos.get(m.id)?.b;if(b)dica.style.left=b.offsetLeft+'px'
}
function esconde(){aberta=null;dica.hidden=true}
function cria(m){
 const b=el('button','rp-mal');b.type='button';b.dataset.mal=m.id;const n=el('b'),i=el('i');
 b.classList.toggle('bom',!!m.bom);b.append(RPArte.desenhoDe(m.icone()),n,i);
 b.onpointerenter=e=>{if(e.pointerType==='mouse')mostra(m)};b.onpointerleave=e=>{if(e.pointerType==='mouse')esconde()};
 b.onfocus=()=>{if(b.matches(':focus-visible'))mostra(m)};b.onblur=esconde;
 b.onclick=e=>{e.stopPropagation();if(aberta===m.id&&e.pointerType!=='mouse')return esconde();mostra(m);ateToque=e.pointerType==='mouse'?0:performance.now()+4000};
 return {b,n,i,icone:m.icone()}
}
// No computador, em cima da ponta esquerda da barra de XP, ao lado da caveira. No toque o lugar é fixo no CSS, sem cobrir botão.
function lugar(){
 const pc=document.body.classList.contains('rp-hud-pc'),pai=pc?document.querySelector('.rp-hud-acoes'):document.getElementById('view'),xp=pc&&pai?.querySelector('.xp');
 if(pai&&caixa.parentElement!==pai)pai.append(caixa);
 const x=xp?xp.offsetLeft+'px':'',y=xp?pai.clientHeight-xp.offsetTop+9+'px':'';
 if(caixa.style.left!==x)caixa.style.left=x;if(caixa.style.bottom!==y)caixa.style.bottom=y
}
function passo(){
 const L=ativos(),ids=new Set(L.map(m=>m.id));
 for(const [id,v] of vivos)if(!ids.has(id)){v.b.remove();vivos.delete(id);if(aberta===id)esconde()}
 if(caixa.hidden!==!L.length)caixa.hidden=!L.length;
 if(!L.length)return;lugar();caixa.classList.toggle('muitos',L.length>4);caixa.classList.toggle('cheio',L.length>6);
 for(const m of L){
  let v=vivos.get(m.id);if(v&&v.icone!==m.icone()){v.b.remove();v=null}
  if(!v){v=cria(m);vivos.set(m.id,v);caixa.insertBefore(v.b,dica)}
  const falta=m.ate()-worldTime,t=m.solto?'':String(Math.ceil(falta)),fala=m.nome()+'. '+m.faz();
  if(v.n.textContent!==t)v.n.textContent=t;v.i.style.width=(m.solto?100:Math.min(100,100*falta/m.dura()))+'%';
  if(v.fala!==fala)v.b.setAttribute('aria-label',v.fala=fala);v.b.classList.toggle('acaba',!m.solto&&falta<1.5)
 }
 if(ateToque&&performance.now()>ateToque){ateToque=0;esconde()}
 const m=aberta&&L.find(m=>m.id===aberta);if(m)mostra(m)
}
caixa.append(dica);setInterval(passo,120);
return {C,LISTA,ativos,golpe,aplica,sangra,dorme,atordoa,tick,corte,cura,defesa,de,chance,info,FICHA}
})();
