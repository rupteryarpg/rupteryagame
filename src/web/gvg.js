// GvG 5x5 (servidor/guildas.sql): abre todo dia das 19h às 20h (Brasília). Líder ou oficial inscreve 5 membros online;
// duas guildas na fila viram uma partida com modo sorteado: tomar o ponto, deathmatch ou empurrar o carrinho.
// A arena é uma sala temporária (Frontier.enterRoom, como as salas de chefe). O servidor guarda posição, vida (0 a 100),
// golpes, placar e vencedor; aqui só desenhamos e mandamos o movimento. world-online.js usa RPGvg.active/sync/golpe.
(()=>{
'use strict';
const W=()=>window.RPWorld,by=id=>document.getElementById(id);
const MODO={ponto:'Tomar o ponto',abates:'Deathmatch',carrinho:'Empurrar o carrinho'};
const DICA={ponto:'Fique no círculo do meio sem inimigos dentro. 100 pontos vence.',abates:'Primeiro a 15 abates vence.',carrinho:'Fique perto do carrinho para empurrá-lo até a base inimiga.'};
const ERRO={gvg_fechada:'A GvG abre das 19h às 20h.',so_lider_ou_oficial:'Só o líder ou um oficial inscreve.',ja_na_fila:'Sua guilda já está na fila.',cinco_membros:'Escolha exatamente 5 membros.',membro_offline:'Os 5 precisam estar online e na guilda.',
 em_gvg:'Alguém já está em uma partida.',fora_do_fim_de_semana:'O prêmio sai no sábado e no domingo.',premio_recebido:'Prêmio já recebido.',sem_premio:'Você não jogou na semana passada.',rapido_demais:'Muitos pedidos seguidos. Aguarde.',
 out_of_range:'Alvo fora de alcance',cooldown:'Aguarde a recarga',mesmo_lado:'É do seu time',gvg_parada:'A partida não está valendo agora',pvp_not_allowed:'Alvo caído'};
const erro=e=>ERRO[e?.message]||'Não deu certo agora.';
const pedir=(op,payload={})=>W().api('rp_gvg',op,payload);
const aviso=t=>{try{notify(t)}catch{}};
const el=(tag,txt,cl)=>{const x=document.createElement(tag);if(txt!=null)x.textContent=txt;if(cl)x.className=cl;return x};
let st=null,run=null,escolha=new Set(),fim=0;

// ───── Arena: 64x48 casas, chão de x 8 a 55 e y 14 a 33, quatro pilares 2x2 (igual a gvg_piso no servidor) ─────
const piso=(x,y)=>x>=8&&x<=55&&y>=14&&y<=33&&!((x===19||x===20||x===43||x===44)&&(y===17||y===18||y===29||y===30));
function arena(){
 const i=Frontier.special.length,base=i*64;let solid='';
 for(let y=0;y<48;y++)for(let x=0;x<64;x++)solid+=piso(x,y)?'0':'1';
 return {id:i,key:'gvg_arena',room:true,gvg:true,name:'Arena da GvG',floor:'GvG',area:'Arena',solid,base,point:[10,base+24],safe:[],spawns:[],kinds:[],links:[],fires:[],areas:[0],list:[],footsteps:Array(3072).fill('p')};
}
const COR={a:'#4fa3ff',b:'#ff6a55'};
function pintarFundo(z){
 const a=z.paint=document.createElement('canvas');a.width=2048;a.height=1536;const g=a.getContext('2d');g.imageSmoothingEnabled=false;
 const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 r(0,0,2048,1536,'#0f121b');
 const pedra=['#383b43','#3d3f47','#34373f','#41434b','#393c44'];
 for(let y=12;y<=35;y++)for(let x=6;x<=57;x++){
  const u=x*32,v=y*32,n=((x*19+y*13+x*y)*41)%97;
  if(!piso(x,y)){
   // muro de tijolos (a mesma textura das salas de chefe), só na borda do chão
   const borda=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]].some(([i,j])=>piso(x+i,y+j));
   if(!borda)continue;
   for(let j=0;j<2;j++){const d=(j+y)%2?8:0;r(u,v+j*16,32,15,'#232634');for(let k=-d;k<32;k+=16){r(u+Math.max(0,k),v+j*16,Math.min(15,32-Math.max(0,k)),14,(k+j+x)%3?'#2b2f3e':'#262a38');r(u+Math.max(0,k),v+j*16,Math.min(15,32-Math.max(0,k)),2,'#3b3f4f')}r(u,v+j*16+14,32,2,'#181c25')}
   if(piso(x,y+1))r(u,v+29,32,3,'#98764b');
   continue;
  }
  r(u,v,31,31,pedra[n%5]);r(u+1,v+1,29,1,'#5a5c64');r(u,v+30,31,1,'#26282f');r(u+n%23+3,v+n%19+3,3,2,'#2c2f36');
  // metade de cada time com um tom
  if(x<=15)r(u,v,31,31,'#4fa3ff12');if(x>=48)r(u,v,31,31,'#ff6a5512');
 }
 // trilho do carrinho e círculo do ponto (o desenho de cada modo vem por cima, ao vivo)
 for(let x=400;x<=1648;x+=16){r(x,780,10,3,'#6b5536');r(x,792,10,3,'#6b5536')}
 for(let x=400;x<=1648;x+=32)r(x,776,4,22,'#4d3b25');
 g.save();g.translate(1040,784);g.scale(1,.82);g.strokeStyle='#a28258';g.lineWidth=3;g.beginPath();g.arc(0,0,112,0,7);g.stroke();
 g.strokeStyle='#ffdc9555';g.lineWidth=1;for(let i=0;i<16;i++){g.rotate(Math.PI/8);g.strokeRect(-2,104,4,14)}g.restore();
 const prop=(id,x,y)=>{try{RPKit.decor(g,id,x*32+16,y*32+16)}catch{}};
 for(const [x,y] of [[19,17],[43,17],[19,29],[43,29]]){r(x*32,y*32,64,64,'#2a2d36');r(x*32+2,y*32+2,60,4,'#4a4c55');prop('olColumn',x,y+1);prop('olColumn',x+1,y+1)}
 for(const y of [16,32]){prop('olStandard',10,y);prop('olStandard',53,y)}
 for(const y of [15,33])for(const x of [24,39])prop('olPyre',x,y);
 // bases: um tapete com a cor do time
 for(const [lado,x] of [['a',336],['b',1712]]){g.fillStyle=COR[lado]+'40';g.fillRect(x-56,784-90,112,180);g.strokeStyle=COR[lado];g.lineWidth=2;g.strokeRect(x-56,784-90,112,180)}
}
function carrinho(c,x,y){
 const r=(a,b,w,h,cor)=>{c.fillStyle=cor;c.fillRect(Math.round(x+a),Math.round(y+b),w,h)};
 r(-26,-30,52,24,'#6e4a28');r(-26,-30,52,3,'#9a6b3a');for(const k of [-18,-2,14])r(k,-28,2,20,'#4e331b');
 r(-28,-8,56,4,'#3c2a18');r(-22,-36,44,7,'#b8933f');r(-22,-36,44,2,'#e2c066');
 for(const k of [-18,14]){r(k-6,-6,12,12,'#2a2118');r(k-4,-4,8,8,'#6a5844');r(k-1,-1,2,2,'#c9b48e')}
}
function draw(c,z,mini=false){
 if(!z.paint)pintarFundo(z);
 const y0=mini?0:z.base*32;c.save();c.imageSmoothingEnabled=false;c.drawImage(z.paint,0,y0);
 const pt=run?.partida;
 if(pt?.modo==='ponto'){
  const t=performance.now()/1000,dono=run.dono;c.save();c.translate(1040,y0+784);c.scale(1,.82);
  c.fillStyle=(dono?COR[dono]:'#ffdc95')+(dono?'38':'18');c.beginPath();c.arc(0,0,112,0,7);c.fill();
  c.strokeStyle=dono?COR[dono]:'#ffdc95';c.globalAlpha=.6+.3*Math.sin(t*4);c.lineWidth=3;c.beginPath();c.arc(0,0,112,0,7);c.stroke();c.restore();
 }
 if(pt?.modo==='carrinho'){const x=run.carro??pt.carrinho;carrinho(c,x,y0+800)}
 c.restore();
}

// ───── Na arena ─────
function entrar(r){
 if(run||!r?.partida||r.partida.vencedor||!r.eu)return;
 if(Salas.active())Salas.exit();
 window.RHUNT?.desligar?.();
 const z=arena();run={z,partida:r.partida,eu:r.eu,y0:z.base*32,hero:p,carro:r.partida.carrinho,dono:null,mortoAte:0};
 if(by('gv-janela')?.open)by('gv-janela').close();
 Frontier.enterRoom(z,null);
 place(p,Math.floor(r.eu.x/32),z.base+Math.floor(r.eu.y/32));path=[];
 hud(true);aviso('GvG · '+MODO[r.partida.modo]+' · '+r.partida.nome_a+' × '+r.partida.nome_b);
 try{log('GvG · '+MODO[r.partida.modo]+' · '+DICA[r.partida.modo],'good')}catch{}
}
function sair(avisar=true){
 if(!run)return;const z=run.z;run.saindo=true;
 pedir('sair').catch(()=>{});
 if(Frontier.huntAt(p)===z&&!p.dead)Frontier.go(-1);
 Frontier.dropRoom(z);run=null;hud(false);
 if(avisar)aviso('Você saiu da arena.');
}
window.addEventListener('rp-hunt-travel',()=>{if(run&&!run.saindo&&Frontier.huntAt(p)!==run.z)sair(false)});
function corrigir(eu){
 if(!eu||!run)return;const x=eu.x,y=eu.y+run.y0;
 if(Math.hypot(p.x-x,p.y-y)>96){place(p,Math.floor(x/32),Math.floor(y/32));path=[]}
}
async function sync(){
 const r0=run;if(!r0||r0.saindo)return null;
 const pacote={x:Math.round(p.x),y:Math.round(p.y-r0.y0),dir:p.dir|0,flip:!!p.flip,moving:!!p.moving};
 let r;try{r=await pedir('sync',pacote)}catch(e){return null}
 if(r0!==run)return null;
 return receber(r);
}
function receber(r){
 if(!run)return null;
 if(r.fora){sair(false);return null}
 const antes=run.eu?.hp;run.partida=r.partida||run.partida;run.eu=r.eu||run.eu;
 if(r.partida)run.carro=r.partida.carrinho;
 // quem está no círculo (só para o brilho do ponto)
 if(run.partida.modo==='ponto'){
  const dentro=l=>l.hp>0&&Math.hypot(l.x-1040,l.y-784)<=112;let a=0,b=0;
  for(const v of [...(r.players||[]),{...run.eu,lado:run.eu.lado}])if(dentro(v))v.lado==='a'?a++:b++;
  run.dono=a&&!b?'a':b&&!a?'b':null;
 }
 if(run.eu){
  if(run.eu.hp===0&&antes>0){p.moving=false;path=[];aviso('Você caiu! Volta na base em 6 s.');run.caiu=performance.now()}
  if(run.eu.hp>0&&antes===0)aviso('De volta à luta!');
  if(run.eu.hp>0||antes>0)corrigir(run.eu);
 }
 if(run.partida.vencedor&&!fim){fim=performance.now();resultado()}
 hud(true);
 return {agora:r.agora,players:(r.players||[]).map(v=>({...v,y:v.y+run.y0,pvp:false,level:v.level||1}))};
}
async function golpe(payload){
 const r=await pedir('golpe',{target:payload.target,tecla:payload.tecla});
 const out=receber(r)||{};return {...out,hit:r.hit};
}
function podeBater(v){return !!(run&&v&&v.hp>0&&v.lado&&v.lado!==run.eu?.lado&&run.eu?.hp>0&&!run.partida?.vencedor&&Date.now()>=Date.parse(run.partida.inicio))}
// Caído: fica parado até o servidor mandar de volta para a base.
setInterval(()=>{if(run&&run.eu?.hp===0){path=[];p.moving=false;keys={}}},60);

// ───── HUD da partida ─────
const css=document.createElement('style');css.textContent=`
#gv-hud{position:fixed;left:50%;top:52px;transform:translateX(-50%);z-index:60;display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none;font:700 13px system-ui;color:#fff3d4;text-shadow:0 1px 2px #000}
#gv-hud[hidden]{display:none}
#gv-hud .gv-placar{display:flex;align-items:center;gap:10px;padding:6px 14px;background:#101719e8;border:1px solid #a98b56;border-radius:4px}
#gv-hud .gv-a{color:#8cc6ff}#gv-hud .gv-b{color:#ff9c8c}
#gv-hud .gv-n{font:700 22px Georgia;min-width:32px;text-align:center}
#gv-hud small{font:600 11px system-ui;color:#d7ccb0}
#gv-hud .gv-barra{width:240px;height:8px;background:#22201b;border:1px solid #6c5a3a;position:relative}
#gv-hud .gv-barra i{position:absolute;top:0;bottom:0;width:4px;background:#ffd56a;margin-left:-2px}
#gv-hud .gv-vida{width:160px;height:7px;background:#1b1512;border:1px solid #6c5a3a}#gv-hud .gv-vida i{display:block;height:100%;background:#59d36b}
#gv-hud .gv-grande{font:700 24px Georgia;padding:8px 18px;background:#101719ee;border:1px solid #c6a161;border-radius:4px}
#gv-sair{pointer-events:auto;font:600 11px system-ui;padding:4px 9px;background:#2b2222;color:#ffc6b8;border:1px solid #8a3a33;border-radius:3px;cursor:pointer}
`;document.head.append(css);
const H=el('div');H.id='gv-hud';H.hidden=true;H.setAttribute('role','status');document.body.append(H);
const mmss=s=>Math.floor(s/60)+':'+String(Math.max(0,Math.floor(s%60))).padStart(2,'0');
function hud(on){
 if(!on||!run){H.hidden=true;return}
 const pt=run.partida,eu=run.eu,agora=Date.now(),ini=Date.parse(pt.inicio),fimT=Date.parse(pt.fim);
 H.hidden=false;H.replaceChildren();
 const linha=el('div',null,'gv-placar');
 const meu=eu?.lado,nomeA=pt.nome_a+(meu==='a'?' (você)':''),nomeB=pt.nome_b+(meu==='b'?' (você)':'');
 linha.append(el('span',nomeA,'gv-a'),el('span',String(pt.placar_a),'gv-n gv-a'),el('small',MODO[pt.modo]+' · '+(agora<ini?'começa em '+Math.ceil((ini-agora)/1000)+' s':mmss((fimT-agora)/1000))),el('span',String(pt.placar_b),'gv-n gv-b'),el('span',nomeB,'gv-b'));
 H.append(linha);
 if(pt.modo==='carrinho'){const b=el('div',null,'gv-barra'),i=el('i');i.style.left=((run.carro-400)/1248*100)+'%';b.append(i);H.append(b)}
 if(eu){
  const v=el('div',null,'gv-vida'),i=el('i');i.style.width=eu.hp+'%';if(eu.hp<35)i.style.background='#e2584a';v.append(i);H.append(v);
  H.append(el('small','Abates '+eu.abates+' · Quedas '+eu.mortes+(eu.hp===0&&eu.morreu?' · volta em '+Math.max(0,Math.ceil(6-(agora-Date.parse(eu.morreu))/1000))+' s':'')));
 }
 if(pt.vencedor){const v=pt.vencedor;H.append(el('div',v==='empate'?'Empate!':v===meu?'Vitória!':v==='nenhum'?'Partida cancelada':'Derrota','gv-grande'))}
 const s=el('button','Sair da arena');s.id='gv-sair';s.onclick=()=>{if(pt.vencedor||confirm('Sair agora? Seu time fica com um a menos.'))sair()};H.append(s);
}
setInterval(()=>{if(run)hud(true)},500);
function resultado(){
 const pt=run.partida,meu=run.eu?.lado,v=pt.vencedor;
 const t=v==='empate'?'GvG · Empate · +1 ponto para a guilda':v===meu?'GvG · Vitória! +3 pontos para a guilda':v==='nenhum'?'GvG · Partida cancelada':'GvG · Derrota';
 aviso(t);try{log(t,v===meu?'good':'bad')}catch{}
 setTimeout(()=>{fim=0;if(run&&run.partida.vencedor)sair(false)},7000);
}

// ───── Janela: inscrição, fila e prêmio ─────
function janela(){
 let d=by('gv-janela');if(d)return d;
 d=document.createElement('dialog');d.id='gv-janela';d.className='gd-win';
 d.innerHTML='<header><b>GvG 5×5</b><button data-fechar aria-label="Fechar">×</button></header><div class="gd-corpo"></div>';
 d.querySelector('[data-fechar]').onclick=()=>d.close();d.addEventListener('keydown',e=>e.stopPropagation());
 document.body.append(d);return d;
}
function pintar(){
 const d=by('gv-janela');if(!d?.open)return;const c=d.querySelector('.gd-corpo'),s=el('section');c.replaceChildren(s);
 const g=window.RPGuilda?.estado()?.guilda;
 s.append(el('p','Todo dia das '+(st?.abre||'19:00').slice(0,5)+' às '+(st?.fecha||'20:00').slice(0,5)+' (Brasília). Times de 5 da mesma guilda. Modo sorteado: tomar o ponto, deathmatch ou empurrar o carrinho. Partida de até 6 min.'));
 s.append(el('p',st?.aberta?'● Aberta agora'+(st.sempre?' (modo de teste: sempre aberta)':'')+' · '+st.filas+' guilda(s) na fila':'○ Fechada agora'));
 if(!g){s.append(el('p','Entre em uma guilda para jogar a GvG.'));return}
 if(st?.fila){
  s.append(el('h3','Sua guilda está na fila'),el('p',st.fila.membros.join(', ')+' · procurando adversário…'));
  if(g.cargo!=='membro')s.append(botao('Sair da fila',async()=>{try{st=await pedir('cancelar');pintar()}catch(e){aviso(erro(e))}}));
 }else if(g.cargo==='membro')s.append(el('p','Só o líder ou um oficial inscreve o time.'));
 else{
  s.append(el('h3','Escolha 5 membros online'));
  const on=g.membros.filter(m=>m.online);for(const id of [...escolha])if(!on.some(m=>m.id===id))escolha.delete(id);
  const lista=el('div',null,'gd-lista');
  for(const m of on){
   const l=el('label',null,'gd-linha'),cb=el('input');cb.type='checkbox';cb.checked=escolha.has(m.id);
   cb.onchange=()=>{cb.checked?escolha.add(m.id):escolha.delete(m.id);pintar()};
   const t=el('span',m.nick);t.append(el('small',' · Nv. '+m.nivel));l.append(cb,t);lista.append(l);
  }
  if(!on.length)lista.append(el('p','Ninguém online.'));
  s.append(lista);
  const b=botao('Inscrever ('+escolha.size+'/5)',async()=>{try{st=await pedir('inscrever',{membros:[...escolha]});if(st.partida&&!st.partida.vencedor)entrar(st);else aviso('Na fila da GvG');pintar()}catch(e){aviso(erro(e))}},'gd-ok');
  b.disabled=escolha.size!==5||!st?.aberta;s.append(el('div',null,'gd-acoes'));s.lastChild.append(b);
 }
 s.append(el('h3','Pontos e prêmios'),el('p','Vitória dá 3 pontos à guilda, empate 1. O herói soma abates + 3 por vitória (1 por empate) + 1 por jogar. Semana de sábado a sexta; no sábado e no domingo quem jogou pega o prêmio: 1º/2º/3º guilda 100 mil / 50 mil / 25 mil de ouro (demais 5 mil) e mais 50 mil / 30 mil / 15 mil para o top 3 do Hero Guild.'));
 if(st?.premio)s.append(botao('Pegar prêmio da semana',async()=>{try{const r=await pedir('recompensa');aviso('Prêmio GvG: +'+r.premio.toLocaleString('pt-BR')+' de ouro');if(p){p.gold=Number(r.ouro);Armory.refresh?.()}st.premio=false;pintar()}catch(e){aviso(erro(e))}},'gd-ok'));
 s.append(el('div',null,'gd-acoes'));s.lastChild.append(botao('Ranking da GvG',()=>{d.close();window.RPGuilda?.abrir('ranking')}));
}
function botao(t,fn,cl){const b=el('button',t,cl);b.type='button';b.onclick=async()=>{b.disabled=true;try{await fn()}finally{b.disabled=false}};return b}
async function status(){
 try{st=await pedir('status')}catch{return}
 if(st.partida&&!st.partida.vencedor&&st.eu&&!run)entrar(st);
 pintar();
}
async function abrir(){
 if(!W()?.live()){aviso('Entre no mundo primeiro.');return}
 const d=janela();if(!d.open)d.showModal();d.querySelector('.gd-corpo').replaceChildren(el('section','Carregando…'));
 await window.RPGuilda?.status();await status();
}
// Quem está numa guilda confere a fila: a partida pode ter sido criada pela outra guilda.
setInterval(()=>{
 if(run||!W()?.live()||!window.RPGuilda?.estado()?.guilda)return;
 const rapido=st?.fila||by('gv-janela')?.open;
 if(rapido||(st?.aberta&&Date.now()%8000<2000))status();
},2000);
setTimeout(function instalar(){
 const r=by('gd-rank');if(!r){setTimeout(instalar,500);return}
 if(by('gv-open'))return;const b=el('button','GvG','small');b.id='gv-open';b.onclick=abrir;r.after(b);
 status();
},600);
window.RPGvg={active:()=>!!run,sync,golpe,podeBater,draw,abrir,sair,lado:()=>run?.eu?.lado};
})();
