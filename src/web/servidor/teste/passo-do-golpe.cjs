// Ninguém corre nem desliza para bater (26/12/2026): dois jogadores em party caçam andando, e cada quadro mede a velocidade do herói, do
// aliado e dos monstros (os da tela e as cópias). "Corre" é passar de 1,7× o passo normal; "desliza" é andar com o golpe já começado.
// Uso: node servidor/teste/passo-do-golpe.cjs [segundos=30]   ·   HUNT=14 · CLASSES=glad,dwarf · SO_MEDE=1 só mostra os números
'use strict'
const {duo}=require('./duo.cjs'),E=process.env,espera=ms=>new Promise(ok=>setTimeout(ok,ms))
;(async()=>{const seg=+process.argv[2]||30,t=await duo({hunt:+E.HUNT||14,niveis:+(E.NIVEL||60),classes:(E.CLASSES||'glad,dwarf').split(',')})
 for(const g of [t.v,t.o])await g.evaluate(()=>{
  const M=window.__M={heroi:{andou:0,corre:0,desliza:0,golpes:0},monstro:{andou:0,corre:0,desliza:0,golpes:0},copia:{andou:0,corre:0,desliza:0,golpes:0},aliado:{andou:0,corre:0,desliza:0,golpes:0},pior:{}},antes=new Map()
  const conta=(tipo,k,x,y,nat,bate,novo,t=worldTime)=>{const a=antes.get(k);antes.set(k,{x,y,t,novo});if(!a)return;const dt=t-a.t,d=Math.hypot(x-a.x,y-a.y);if(novo&&!a.novo)M[tipo].golpes++;if(dt<=0||dt>.12||d>100||d<.4)return
   const v=d/dt;M[tipo].andou+=dt;if(v>nat*1.7&&d>1.5){M[tipo].corre+=d;M.pior[tipo]=Math.max(M.pior[tipo]||0,Math.round(v))}if(bate)M[tipo].desliza+=d}
  const u=update;update=function(dt){u(dt);if(!p)return
   const nat=Armory.stars.speed(p.c.speed);conta('heroi','eu',p.x,p.y,nat,p.action==='attack'&&worldTime<p.actionStart+.2,p.nextAtk>(M.na||0)&&(M.na=p.nextAtk,true))
   for(const m of monsters){if(m.dead||m.passive){antes.delete(m);continue}if(Math.hypot(m.x-p.x,m.y-p.y)>420)continue;const c=RPWorld.mirror(m);conta(c?'copia':'monstro',m,m.x,m.y,m.cfg.speed||90,!!m.bite,!!m.bite)}
   // O aliado anda pelo relógio da rede, não pelo do jogo. A pose dele é solta quando ele volta a andar (world-online.js → drawPeer).
   for(const {v} of RPWorld.peerActors()){const now=performance.now(),b=v.gesto==='a'&&now<v.animUntil&&!(v.walking&&now-(v.animUntil+10-450)>190);conta('aliado',v.id,v.rx,v.ry,118,b,b,now/1000)}}})
 // Os dois andam de um monstro para o outro com a direção e pedem o golpe no meio do passo, como quem joga na mão.
 const joga=async g=>{const fim=Date.now()+seg*1000;while(Date.now()<fim){await g.evaluate(()=>{const m=monsters.filter(m=>!m.dead&&!m.passive&&Frontier.locate(m)?.id===Frontier.locate(p)?.id).sort((a,b)=>tileDistance(a,p)-tileDistance(b,p))[0];if(!m)return
   if(tileDistance(m,p)>2){target=m;auto=true}else{auto=false;target=m;for(const k of ['a','d','w','s'])keys[k]=false;if(Math.random()<.5)keys[['a','d'][Math.floor(Math.random()*2)]]=true;keys[' ']=Math.random()<.8}});await espera(180+Math.random()*250)}await g.evaluate(()=>{for(const k of ['a','d','w','s',' '])keys[k]=false})}
 await Promise.all([joga(t.v),joga(t.o)])
 const R=await Promise.all([t.v,t.o].map(g=>g.evaluate(()=>__M))),soma={},pior={};for(const r of R)for(const [k,v] of Object.entries(r)){if(k==='pior'){for(const [q,n] of Object.entries(v))pior[q]=Math.max(pior[q]||0,n);continue}if(k==='na')continue;const s=soma[k]||={};for(const [q,n] of Object.entries(v))s[q]=(s[q]||0)+n}
 let ruim=0;for(const [k,s] of Object.entries(soma)){const c=s.corre/Math.max(1,s.golpes),d=s.desliza/Math.max(1,s.golpes);console.log(k.padEnd(8),'golpes',String(s.golpes).padStart(4),'· andou',s.andou.toFixed(1)+' s · correu',s.corre.toFixed(0)+' px ('+c.toFixed(1)+' por golpe, até '+(pior[k]||0)+' px/s) · deslizou batendo',s.desliza.toFixed(0)+' px ('+d.toFixed(1)+' por golpe)');if(s.golpes>4&&(c>({aliado:16,copia:16}[k]||3)||d>(k==='aliado'?8:4)))ruim++}
 console.log('pedidos ao servidor por segundo, por jogador:',(t.trafego.length/(performance.now()/1000)/2).toFixed(1));if(t.erros.length){console.log('ERROS',[...new Set(t.erros)].slice(0,3).join('\n').slice(0,600));ruim++}
 console.log(ruim?'Alguém corre ou desliza para bater':'Passo do golpe: ok');await t.fechar();process.exit(ruim&&!E.SO_MEDE?1:0)
})().catch(e=>{console.log('FALHOU',String(e.stack||e).slice(0,1500));process.exit(1)})
