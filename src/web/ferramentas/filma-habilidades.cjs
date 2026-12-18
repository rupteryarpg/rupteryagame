// Grava um herói usando as habilidades dentro do jogo (banco local), quadro a quadro, para montar um GIF.
// Uso: node ferramentas/filma-habilidades.cjs <classe> <pasta de saída>   Ex.: node ferramentas/filma-habilidades.cjs arch /tmp/hab
// O herói anda de verdade até os monstros (walkGoal, como um clique no chão): teleporte o servidor desfaz em meio segundo.
'use strict'
const {iniciar}=require('../servidor/teste/jogo.cjs'),fs=require('node:fs')
const classe=process.argv[2]||'arch',pasta=process.argv[3]||'/tmp/hab',ZONA=12
;(async()=>{const j=await iniciar({tela:{width:900,height:620}}),p=j.pagina;await j.entrar(p,classe,'Elandor')
 await p.evaluate(z=>{place(p,32,24);Frontier.go(z)},ZONA);await p.waitForFunction(z=>Frontier.huntAt(p)?.id===z,ZONA);await p.waitForTimeout(800)
 let d=99
 for(let i=0;i<150&&d>5;i++){d=await p.evaluate(z=>{p.hp=p.maxhp
   const vivos=monsters.filter(m=>!m.passive&&!m.dead&&m.cfg.zone===z)
   if(!globalThis.__m||__m.dead)globalThis.__m=vivos.filter(x=>vivos.some(b=>b!==x&&tileDistance(x,b)<=3)).sort((a,b)=>tileDistance(a,p)-tileDistance(b,p))[0]
   const m=__m;if(RPCombat.clear(p,m)&&tileDistance(p,m)<=5){path=[];walkGoal=null;return tileDistance(p,m)}
   if(!path.length){let melhor=null
    for(let dx=-5;dx<=5;dx++)for(let dy=-5;dy<=5;dy++){const g=center(m.gx+dx,m.gy+dy),dist=Math.max(Math.abs(dx),Math.abs(dy));if(dist<3||dist>5||!walkable(g.gx,g.gy)||!RPCombat.clear(g,m))continue;const c=tileDistance(g,p);if(!melhor||c<melhor.c)melhor={g,c}}
    if(melhor){walkGoal=melhor.g;path=pathfind(p,walkGoal,0,true)}}
   return 99},ZONA);await p.waitForTimeout(200)}
 console.log('chegou a',d,'casas');if(d>5){await j.fechar();process.exit(1)}
 const quadros=[];const filma=async(nome,n)=>{for(let i=0;i<n;i++){const arq=`${pasta}/${String(quadros.length).padStart(3,'0')}.png`;await p.screenshot({path:arq});quadros.push({arq,nome,t:Date.now()})}}
 const prep=()=>p.evaluate(()=>{p.hp=p.maxhp;p.mp=p.maxmp;p.level=30;path=[];const v=monsters.filter(m=>!m.passive&&!m.dead&&RPCombat.clear(p,m)).sort((a,b)=>tileDistance(a,p)-tileDistance(b,p));pick(v[0],false);return tileDistance(p,v[0])})
 // nível alto só na tela, para as quatro habilidades ficarem liberadas; espera o aviso de magia nova sumir
 await p.evaluate(()=>{globalThis.__vida=setInterval(()=>{p.hp=p.maxhp;p.level=30},150);pick(__m,false)});await p.waitForTimeout(2600)
 const livro=await p.evaluate(()=>Object.fromEntries(Object.entries(RPCombat.book[p.id]).map(([k,v])=>[k,v.name])))
 // Q com golpe mortal, para mostrar o salto da flecha de um alvo para o outro
 console.log('q',await prep());await p.evaluate(()=>{globalThis.__bd=baseDamage;baseDamage=()=>99999;p.cd.q=0;skill('q')});await filma('Q · '+livro.q,16);await p.evaluate(()=>{baseDamage=__bd});await p.waitForTimeout(500)
 console.log('e',await prep());await p.evaluate(()=>{p.cd.e=0;skill('e')});await filma('E · '+livro.e,9);await p.evaluate(()=>{p.nextAtk=0;auto=true;attack()});await filma('E · '+livro.e+' (ataque básico com a marca)',14);await p.evaluate(()=>{auto=false});await p.waitForTimeout(300)
 console.log('r',await prep());await p.evaluate(()=>{p.cd.r=0;skill('r')});await filma('R · '+livro.r,13);await p.waitForTimeout(500)
 console.log('f',await prep());await p.evaluate(()=>{p.cd.f=0;skill('f')});await filma('F · '+livro.f,24)
 fs.writeFileSync(pasta+'/quadros.json',JSON.stringify(quadros));console.log('quadros',quadros.length,'erros',j.erros.length);await j.fechar()
})().catch(e=>{console.error(e.message.slice(0,300));process.exit(1)})
