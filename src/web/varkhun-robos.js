// Os bots de carga (pedido do dono, 30/12/2026): "fazer 30 bots quando eu entrar na gvg cada bot vai para a sua 'guilda' e luta por ela". Cada um é um
// lutador de verdade para o servidor: tem lugar, vida, recarga e mana, faz o próprio pedido no mesmo ritmo de um jogador e passa pelas mesmas contas.
// Só andam e escolhem golpe; quem decide dano, queda e selo é o servidor. Rodam na tela de quem abriu a batalha de teste e, no Node, na medição de carga.
(raiz=>{
'use strict'
// Quanto se anda por segundo, em casas: o mesmo das caçadas (105 px, em todas as classes).
const PASSO=105/32
// Passos em casas por segundo e quanto cada tecla vale, para o bot pedir a força que o golpe dele teria (habilidades.json do jogo).
function cria({regras,habilidades,pede,agora=()=>Date.now(),acaso=Math.random,aoReceber}){
 const R=regras,G=R.G
 function bot(ficha,batalha){
  const cls=G.classes[ficha.c],H=habilidades[ficha.c]
  const b={...ficha,batalha:batalha.batalha,x:8,y:4,destino:null,hp:100,caido:0,impacto:-1,impactos:[],marcas:[],marcasDe:-1,fase2:null,versao:-1,bicho:0,bichoEm:0,cd:{},prox:0,usos:[],golpes:new Map(),salto:0,saltou:false,
   erra:.1+acaso()*.16,atraso:120+acaso()*420,passo:PASSO*(.97+acaso()*.06),andou:0,recebidos:0,enviados:0,pedidos:0,erros:0,tempos:[],n:0,gesto:null,vivo:true}
  b.linha=cls.longe?Math.floor(acaso()*3):0
  b.posto=Math.round(1+acaso()*14)
  const soma=(alvo,f)=>b.golpes.set(alvo,(b.golpes.get(alvo)||0)+f)
  function pensa(ms,dt){
   if(b.caido>ms||ms<0){b.destino=null;return}
   const m=R.momento(ms,b.fase2)
   // Novo golpe em aviso: escolhe a casa. De vez em quando demora ou não vê, como gente.
   if(m.tipo!=null&&b.visto!==m.k&&m.dura-m.falta>=b.atraso&&(m.tipo||b.marcasDe===m.ciclo)){
    b.visto=m.k;b.distraido=acaso()<b.erra
    if(!b.distraido&&R.perigo(m.tipo,m.ciclo,b.x,b.y,b.marcas))b.destino=R.segura(m.tipo,m.ciclo,b.x+(acaso()-.5)*2,b.y,b.marcas,null,b.linha)
   }
   if(m.passo==='selos'&&!b.selou&&m.dura-m.falta>=b.atraso){const lado=b.v<5?0:1,[a,z]=G.ilhas[lado];b.destino=[a+b.v%(z-a+1),G.ilhaLinhas[0]+(b.v%5>3?2:b.v%5%3)]}
   if(m.passo==='aberto'||m.passo==='livre')if(!b.destino&&(b.y!==b.linha)&&acaso()<dt*2.4)b.destino=[Math.max(0,Math.min(16,Math.round(b.x+(b.posto-b.x)*.4))),b.linha]
   // Vai dar tempo? Se não, salta.
   if(m.tipo!=null&&b.destino&&!b.distraido&&ms>=b.salto&&R.perigo(m.tipo,m.ciclo,b.x,b.y,b.marcas)){
    const d=Math.max(Math.abs(b.destino[0]-b.x),Math.abs(b.destino[1]-b.y));if(d*1.2/b.passo*1000>m.falta-150){[b.x,b.y]=b.destino;b.destino=null;b.salto=ms+G.heroi.saltoMs;b.saltou=true}
   }
   // Anda uma casa por vez.
   if(b.destino){b.andou+=dt*b.passo;for(;b.destino;){const dx=Math.sign(b.destino[0]-b.x),dy=Math.sign(b.destino[1]-b.y),custa=dx&&dy?1.5:1;if(b.andou<custa){b.vaiX=dx*b.andou/custa;b.vaiY=dy*b.andou/custa;break}b.andou-=custa;b.x+=dx;b.y+=dy;if(dx)b.vira=dx<0;if(b.x===b.destino[0]&&b.y===b.destino[1])b.destino=null}}if(!b.destino)b.andou=b.vaiX=b.vaiY=0
   // Bate: no bicho que chegou nele, senão no Varkhun, se a linha deixa. Andando não bate, como no jogo.
   if(b.destino||ms<b.prox)return
   const bicho=b.bicho>0&&ms>=b.bichoEm+G.bicho.chegaMs-600,alcanca=b.y<=(cls.longe?2:0)
   if(!bicho&&!alcanca)return
   const alvo=bicho?ficha.v:'c',pronta=['f','r','q','e'].find(k=>H[k]&&(H[k].porAlvo>0||k!=='e'||acaso()<.02)&&H[k].porAlvo+(k==='r'||ficha.c==='viking'?1:0)>0&&ms>=(b.cd[k]||0)&&!(ficha.c==='monk'&&k==='e')&&!(ficha.c==='viking'&&k==='f'&&b.hp>50))
   const k=pronta||'a',h=H[k]
   b.usos.push([k,agora()]);b.gesto=[k,alvo==='c'?-1:alvo]
   if(k==='a')b.prox=ms+cls.ritmo*1000;else{b.cd[k]=ms+h.recarga*1000+60;b.prox=ms+420}
   let f=k==='a'?1:h.porAlvo;if(ficha.c==='monk'&&k==='a'&&++b.n%3===0)f+=2
   if(ficha.c==='viking'){if(k==='q')b.runa=ms+30000;if(k==='a'&&ms<b.runa)f=1.3}
   if(f>0){soma(alvo,f);if(bicho&&alcanca&&k!=='a'&&k!=='q')soma('c',f)}
  }
  function anota(ms){const k0=Math.floor(ms/G.ciclo.total)*4;for(let k=Math.max(b.impacto+1,k0-4);k<k0+4;k++){if(R.quando(k)>ms)break;if(k>b.impacto){b.impacto=k;b.impactos.push([k,b.x,b.y])}}}
  function pacote(){
   const t=agora(),p={b:b.batalha,r:{id:ficha.id,b:ficha.b},x:b.x,y:b.y,j:(b.vira?1:0)|(b.destino?2:0),v:b.versao}
   if(b.usos.length)p.u=b.usos.splice(0,20).map(([k,q])=>[k,Math.max(0,Math.round(t-q))])
   if(b.golpes.size){p.h=[...b.golpes].slice(0,12).map(([a,f])=>[String(a),Math.round(f*100)/100]);b.golpes.clear()}
   if(b.impactos.length)p.i=b.impactos.splice(0,6)
   if(b.saltou){p.s=true;b.saltou=false}
   if(b.gesto){p.e=b.gesto;b.gesto=null}
   return p
  }
  function recebe(r){
   if(r.fora){b.vivo=false;return}
   if(r.v!=null)b.versao=r.v;if(r.f!=null)b.fase2=r.f
   if(r.m){b.marcas=r.m;b.marcasDe=Math.floor(r.t/G.ciclo.total)}
   const [hp,cai,bicho,bichoEm]=r.e,ms=r.t;const antes=b.hp
   if(cai>0){b.caido=ms+cai;b.destino=null;b.usos=[];b.golpes.clear()}
   b.hp=hp;b.bicho=bicho;b.bichoEm=bichoEm
   if(r.o){[b.x,b.y]=r.o;b.destino=null}
   if(antes<=0&&hp>0)b.quedas=(b.quedas||0)+1
   if(r.n)b.recusas=(b.recusas||0)+r.n.length
   b.total=r.e[4]
   if(r.k)b.ritmo=r.k
   if(r.fim)b.vivo=false
  }
  return Object.assign(b,{pensa,anota,pacote,recebe})
 }
 // Um grupo inteiro: cada bot com o próprio pedido, começando em horas diferentes, e o relógio da batalha tirado das respostas.
 function grupo(batalha){
  const L=batalha.robos.map(f=>bot(f,batalha)),inicio=agora()-batalha.t;let zero=inicio,parado=false,anterior=agora(),tique=0
  const ms=()=>agora()-zero
  const pulso=setInterval(()=>{if(parado)return;const t=agora(),dt=Math.min(.25,(t-anterior)/1000);anterior=t;for(const b of L)if(b.vivo){b.pensa(ms(),dt);if(ms()>=0)b.anota(ms())}},60)
  async function vive(b,i){
   await new Promise(ok=>setTimeout(ok,i*37%500))
   while(!parado&&b.vivo){
    const t0=agora(),p=b.pacote()
    try{b.pedidos++;const r=await pede(p,b);b.tempos.push(agora()-t0);if(b.tempos.length>4000)b.tempos.shift();b.recebe(r);const z=agora()-r.t;if(z<zero)zero=z;else zero+=Math.min(.4,z-zero);aoReceber?.(b,r)}
    catch(e){b.erros++;b.erro=e.message;await new Promise(ok=>setTimeout(ok,700))}
    const falta=(b.ritmo||G.ritmoMs.base)-(agora()-t0);await new Promise(ok=>setTimeout(ok,Math.max(20,falta)))
   }
  }
  const todos=Promise.all(L.map(vive))
  return {bots:L,ms,para(){parado=true;clearInterval(pulso)},fim:todos.then(()=>clearInterval(pulso)),
   medida(){const T=L.flatMap(b=>b.tempos).sort((a,z)=>a-z),q=p=>T.length?Math.round(T[Math.min(T.length-1,Math.floor(p*T.length))]):0;return {bots:L.filter(b=>b.vivo).length,pedidos:L.reduce((a,b)=>a+b.pedidos,0),erros:L.reduce((a,b)=>a+b.erros,0),meio:q(.5),alto:q(.95),pior:q(1)}}}
 }
 return {bot,grupo}
}
raiz.RPVarkhunRobos={cria}
if(typeof module!=='undefined'&&module.exports)module.exports={cria}
})(typeof globalThis!=='undefined'?globalThis:this);
