// A casa do jogador (incluído em Armory; proposta aprovada pelo dono em 24/12/2026). O nível troca o cenário inteiro (`casa` e `casa2`,
// arte/lateral/casa.py); móveis, troféus e quem descansa são desenhados por cima dele (arte/lateral/casa_moveis.py).
// A casa é da conta. Preços e lugares: casa.json, a mesma tabela do servidor (servidor/casa-do-jogador.sql), que é quem cobra e guarda.
//  estado: {nivel, feitos: ['tapete:bosque'], postos: {tapete:'bosque'}, trofeus: {w_dragon: hora}, parede: [chefe ou null ×3], descanso, xp, herois: {id: [nível, xp]}}
const RPCasa=window.RPCasa=(()=>{
 const G=/* @json casa.json */null;const {round,floor,sin}=Math;
 // A arte e o mapa são do jogo, que carrega depois deste arquivo: liga() pega os dois no primeiro uso.
 let A=null,FAIXA=null;const liga=()=>{A??=LATERAL_MOVEIS;FAIXA??=Lateral.zonas.inicial.faixas.find(f=>f.cena==='casa')};
 const REGIAO={bosque:'Bosque de Sylvaren',cnossos:'Ruínas de Cnossos',nerethis:'Nerethis',vorgath:'Vorgath'};
 const LUGAR={tapete:'Tapete',luminaria:'Luminária',mesa:'Mesa',janela:'Janela'};
 const NOME={tapete:{bosque:'Couro de lagarto',cnossos:'Tapete do palácio',nerethis:'Seda da lua',vorgath:'Escamas de dragão'},luminaria:{bosque:'Galho de vaga-lumes',cnossos:'Tripé de bronze',nerethis:'Caveira de fogo azul',vorgath:'Pedra de enxofre'},
  mesa:{bosque:'Mesa de toco',cnossos:'Mesa de mármore',nerethis:'Mesa do cais',vorgath:'Mesa de basalto'},janela:{bosque:'Cortinas verdes',cnossos:'Cortinas de linho',nerethis:'Cortinas da penumbra',vorgath:'Cortinas de brasa'}};
 const NIVEL=['','Casa simples','Casa arrumada'],PAREDE=['Perto da forja','Sobre a lareira','Perto da escada'];
 const VAZIA={nivel:1,feitos:[],postos:{},trofeus:{},parede:[null,null,null],descanso:null,xp:0,herois:{}};
 Object.assign(problems,{sem_material:'Faltam materiais na mochila.',casa_pequena:'A casa ainda é pequena para isso. Faça a obra primeiro.',casa_no_maximo:'A casa já está no maior nível.',movel_feito:'Você já tem esse móvel.',movel_falta:'Você ainda não fez esse móvel.',trofeu_falta:'Você ainda não venceu esse chefe.',sem_trofeu:'Esse troféu não está na sua mochila.',trofeu_feito:'Esse troféu já está na sua casa.',heroi_em_jogo:'Esse personagem está em jogo.',heroi_falta:'Personagem não encontrado.'});
 let E=VAZIA,pronta=false,d=null,aba='obra',ocupado=false,pedindo=false,folha=null;
 const online=()=>!!window.RPWorld?.live(),dentro=()=>!!p&&Lateral.emCasa(Frontier.huntAt(p),p),aberta=()=>!!d?.open&&d.classList.contains('of-casa');
 const arte=()=>{liga();if(!folha){folha=new Image();folha.src=A.src}return folha.naturalWidth?folha:null};
 function recebe(e){liga();E={...VAZIA,...e};pronta=true;const k=E.nivel>1?'casa2':'casa';if(FAIXA.cena!==k){FAIXA.cena=k;LateralCenas.carrega(k)}}
 // Pede ao entrar no mundo e ao entrar na casa; o resto das respostas já traz o estado novo.
 async function busca(){if(pedindo||!online())return;pedindo=true;try{const a=await RPWorld.doing('casa',{acao:'estado'});if(a.casa)recebe(a.casa)}catch{}finally{pedindo=false}}
 // ---------- desenho ----------
 const peca=(c,q,x,y,t)=>c.drawImage(folha,q[0]+(q[6]>1?floor(t*9)%q[6]:0)*q[2],q[1],q[2],q[3],round(x),round(y),q[2],q[3]);
 // x0: começo da sala no mundo; yh: a linha em que a parede encontra o chão. Tudo aqui fica atrás de quem anda.
 function desenha(c,x0,yh,cx,cy,vw,vh,t){
  if(!arte())return;const pe=x=>{for(const q of A.pecas[x]||[])peca(c,q,x0+q[4],yh+q[5],t)};
  const L=G.lugares[E.nivel]||G.lugares[1],tem=k=>L.includes(k)&&E.postos[k];
  if(tem('janela'))pe('janela-'+E.postos.janela);
  E.parede.forEach((k,n)=>{const q=k&&A.pecas['trofeu-'+k]?.[0];if(q)peca(c,q,x0+A.parede[n][0]-q[2]/2,yh+A.parede[n][1]-q[3]/2,t)});
  if(tem('tapete'))pe('tapete-'+E.postos.tapete);
  if(tem('mesa'))pe('mesa-'+E.postos.mesa);
  if(tem('luminaria')){pe('luminaria-'+E.postos.luminaria);const [x,y,r,cor,f]=A.luz[E.postos.luminaria];c.save();LateralCenas.lista(c,{},[['l',[[x,y,r,cor,f],[x,y+58,r*1.3,cor,f*.5]]]],x0,yh,cx,cy,vw,vh,t);c.restore()}
  if(E.descanso&&E.descanso!==p?.id&&E.herois[E.descanso])repousa(c,x0,yh,t)
 }
 // Quem descansa dorme na cama: só a cabeça aparece, no travesseiro, com a manta por cima do corpo. É só desenho: não ocupa lugar nem recebe clique.
 // SONO: meio da cabeça de cada um, em px a partir do pé (para a direita, para cima), meio dos olhos, cor da pálpebra, altura do queixo e meia largura.
 let deitado=null;const SONO={arch:[-1,37,-4,35,'#e8b796',29,9],clerig:[0,36,-1,34,'#f6ca9f',28,9],dwarf:[-1,26,-4,23,'#e69c69',14,9],glad:[-1,37,-4,34,'#f6ca9f',29,10],mage:[0,36,-1,35,'#f6ca9f',24,12],monk:[4,37,4,37,'#f6ca9f',31,6],pyro:[-2,37,0,0,'',29,8],viking:[-9,36,-10,35,'#f6ca9f',24,10]};
 function repousa(c,x0,yh,t){
  const g=(deitado??=el('canvas')).getContext('2d');if(deitado.width!==120)deitado.width=deitado.height=120;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,120,120);g.imageSmoothingEnabled=false;
  const [hx,ha,ex,ea,pele,queixo,meia]=SONO[E.descanso]||[0,37,0,0,'',28,10];
  try{sprite(g,{id:E.descanso,x:60,y:100,dir:'right',flip:true,moving:false,dead:false,phase:0,action:null},0)}catch{return}
  g.clearRect(0,101-queixo,120,120);g.clearRect(0,0,60+hx-meia,120);g.clearRect(60+hx+meia,0,60,120); // só a cabeça: arma, capa e ombro ficam debaixo da manta
  if(pele){g.fillStyle=pele;g.fillRect(60+ex-4,98-ea,8,4);g.fillStyle='#3a1712';g.fillRect(60+ex-4,100-ea,3,1);g.fillRect(60+ex+1,100-ea,3,1)}
  const f=sin(t*1.6)>0?0:1;c.save();c.imageSmoothingEnabled=false;c.beginPath();c.ellipse(x0+349,yh-17,12,12,0,0,7);c.clip();c.translate(x0+350-ha,yh-17-hx);c.rotate(Math.PI/2);c.drawImage(deitado,-60,-100);c.restore();
  const q=A.pecas.cobertor[0];c.drawImage(folha,q[0],q[1],q[2],q[3]-f,x0+q[4],yh+q[5]+f,q[2],q[3]-f);
  c.font='13px Jersey,monospace';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#1c1410';c.fillStyle='#e8f4ff';
  for(let i=0;i<3;i++){const k=(t*.4+i/3)%1;c.globalAlpha=k<.15?k/.15:1-k;c.strokeText('z',x0+356+k*9,yh-32-k*24);c.fillText('z',x0+356+k*9,yh-32-k*24)}c.globalAlpha=1
 }
 // ---------- janela ----------
 const conta=id=>(raw()?.bag||[]).filter(k=>k===id).length,ouro=()=>p?.gold||0;
 const tudo=c=>ouro()>=c.ouro&&Object.entries(c.itens).every(([k,n])=>conta(k)>=n);
 // Desenho do móvel ou do troféu, centrado numa casa da janela.
 function foto(chave,larg,alt,apagado){
  liga();const c=el('canvas','cs-foto'),Q=A.pecas[chave]||[];c.width=larg;c.height=alt;
  const pinta1=()=>{const im=arte();if(!im){setTimeout(pinta1,120);return}const a=Math.min(...Q.map(q=>q[4])),b=Math.min(...Q.map(q=>q[5])),w=Math.max(...Q.map(q=>q[4]+q[2]))-a,h=Math.max(...Q.map(q=>q[5]+q[3]))-b,z=Math.min(1,larg/w,alt/h),g=c.getContext('2d');
   g.imageSmoothingEnabled=false;g.translate(round((larg-w*z)/2),round((alt-h*z)/2));g.scale(z,z);for(const q of Q)g.drawImage(im,q[0],q[1],q[2],q[3],q[4]-a,q[5]-b,q[2],q[3]);
   if(apagado){g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-atop';g.fillStyle='#3a3654ea';g.fillRect(0,0,larg,alt)}};
  if(Q.length)pinta1();return c
 }
 function custo(c){
  const u=el('ul','cs-custo');
  for(const [k,n] of Object.entries(c.itens)){const i=book.get(k),t=conta(k),li=el('li',t>=n?'cs-tem':'');li.append(i?frame(i):el('span'),el('b','',Math.min(t,n)+'/'+n));li.title=(i?.name||k)+': '+t+' na mochila, precisa de '+n;li.setAttribute('aria-label',li.title);u.append(li)}
  const o=el('li',ouro()>=c.ouro?'cs-tem cs-ouro':'cs-ouro');o.append(icAtrib('ouro'),el('b','',fmt(c.ouro)));u.append(o);return u
 }
 async function faz(dados,ok){
  if(ocupado||!d)return;if(!online())return diz('Entre no mundo online para mexer na casa.');ocupado=true;d.classList.add('dp-espera');let m;
  try{const a=await RPWorld.doing('casa',dados);if(a.casa)recebe(a.casa);m=a.erro?problem(a.erro):ok;if(!a.erro){window.RPSom?.fx?.(dados.acao==='obra'||dados.acao==='fazer'?'forja':'mochila',.8);refresh(true)}}
  catch{m='Sem resposta do servidor. Tente de novo.'}
  finally{ocupado=false;d.classList.remove('dp-espera')}
  pinta();diz(m)
 }
 const diz=m=>{const s=d?.querySelector('.of-st');if(s)s.textContent=m||''};
 const ABAS={
  obra(b){
   const prox=G.niveis[E.nivel+1],cx=el('section','cs-obra');cx.append(el('h3','','Nível '+E.nivel+' · '+NIVEL[E.nivel]));
   if(!prox)cx.append(el('p','','É a maior casa por enquanto. Novas obras chegam depois.'));
   else{
    const u=el('ul','cs-abre');for(const t of ['A sala limpa e clara, com a cama no canto','Lugar para a mesa e para as cortinas da janela','Uma vaga para um personagem descansar'])u.append(el('li','',t));
    const v=button('Fazer a obra',()=>faz({acao:'obra'},'Obra pronta: a casa subiu de nível.'),'rk-compra');v.disabled=!tudo(prox);
    cx.append(el('h4','','Próxima obra: '+NIVEL[E.nivel+1]),u,custo(prox),v)
   }
   b.append(cx)
  },
  moveis(b){
   const L=G.lugares[E.nivel]||[];
   for(const [k,nome] of Object.entries(LUGAR)){
    const s=el('section','cs-lugar'),h=el('h3','',nome),livre=L.includes(k);if(!livre)h.append(el('small','','Abre no nível 2'));s.append(h);const g=el('div','cs-grade');
    for(const r of Object.keys(REGIAO)){
     const feito=E.feitos.includes(k+':'+r),posto=E.postos[k]===r,c=G.moveis[k][r],a=el('article','cs-movel'+(posto?' cs-posto':feito?'':' cs-falta'));
     const x=feito?button(posto?'Guardar':'Colocar',()=>faz(posto?{acao:'por',lugar:k}:{acao:'por',lugar:k,regiao:r},posto?NOME[k][r]+' guardado.':NOME[k][r]+' na casa.')):button('Fazer',()=>faz({acao:'fazer',lugar:k,regiao:r},NOME[k][r]+' na casa.'),'rk-compra');
     x.disabled=!livre||!feito&&!tudo(c);a.append(foto(k+'-'+r,120,64),el('b','cs-nome',NOME[k][r]),el('small','',REGIAO[r]));if(!feito)a.append(custo(c));a.append(x);g.append(a)
    }
    s.append(g);b.append(s)
   }
  },
  trofeus(b){
   b.append(el('p','cs-nota','O troféu entra na casa na primeira vez que você vence o chefe. O do T-Rex Rubro vem como item: ponha na parede ou venda no Ferreiro.'));const g=el('div','cs-grade cs-trofeus');
   // Troféu de chefe entra sozinho; os de primitivos.json (`casa`) são itens: saem da mochila para a parede e podem voltar.
   const itens=new Map(Object.entries(RPPrimitivos.G.casa).map(([id,k])=>[k,id]));
   for(const k of [...G.chefes,...itens.keys()]){
    const id=itens.get(k),tem=E.trofeus[k],naMao=!tem&&id&&conta(id)>0,onde=E.parede.indexOf(k),nome=id?book.get(id).name:MOB_TYPES[k]?.name||k,a=el('article','cs-movel'+(onde>=0?' cs-posto':tem||naMao?'':' cs-falta'));a.append(foto('trofeu-'+k,60,60,!tem&&!naMao),el('b','cs-nome',nome));
    if(naMao)a.append(button('Pôr na casa',()=>faz({acao:'montar',item:id},'Troféu na parede.'),'rk-compra'))
    else if(!tem)a.append(el('small','',id?'Cai do T-Rex Rubro':'Vença este chefe'));
    else{
     const s=el('select','cs-onde');s.setAttribute('aria-label','Lugar do troféu');for(const [n,t] of [[-1,'Guardado'],...PAREDE.map((t,n)=>[n,t])]){const o=el('option','',t);o.value=n;o.selected=n===onde;s.append(o)}
     s.onchange=()=>{const n=+s.value;faz(n<0?{acao:'trofeu',posicao:onde}:{acao:'trofeu',posicao:n,chefe:k},n<0?'Troféu guardado.':'Troféu na parede.')};a.append(s);
     if(id)a.append(button('Tirar da casa',()=>faz({acao:'tirar',item:id},'Troféu de volta na mochila.')))
    }
    g.append(a)
   }
   b.append(g)
  },
  descanso(b){
   const vagas=G.vagas[E.nivel]||0;b.append(el('p','cs-nota','Quem fica descansando recebe '+G.descanso+'% da XP que você ganhar jogando com outro personagem. A sua XP não diminui.'));
   if(!vagas){b.append(el('p','cs-nota cs-aviso','A vaga de descanso abre no nível 2 da casa.'));return}
   const u=el('div','cs-herois');
   for(const c of classes){const h=E.herois[c.id];if(!h)continue;const jogo=c.id===p.id,desc=E.descanso===c.id,l=el('div','cs-heroi'+(desc?' cs-posto':''));l.append(el('b','',c.name),el('small','',jogo?'Em jogo':desc?'Nível '+h[0]+' · recebeu '+fmt(E.xp)+' de XP':'Nível '+h[0]));
    const x=button(desc?'Acordar':'Descansar',()=>faz(desc?{acao:'descansar'}:{acao:'descansar',heroi:c.id},desc?c.name+' saiu do descanso.':c.name+' está descansando.'),desc?'':'rk-compra');x.disabled=jogo&&!desc;l.append(x);u.append(l)}
   if(u.children.length<2)b.append(el('p','cs-nota cs-aviso','Crie outro personagem para usar a vaga.'));b.append(u)
  }
 };
 function pinta(){
  if(!aberta())return;d.querySelector('.of-bolsa').lastChild.textContent=fmt(ouro());for(const b of d.querySelectorAll('.cs-abas button'))b.setAttribute('aria-pressed',String(b.dataset.aba===aba));
  const c=d.querySelector('.cs-corpo'),y=c.scrollTop;c.replaceChildren();ABAS[aba](c);c.scrollTop=y;visto=marca()
 }
 let visto='';const marca=()=>JSON.stringify([raw()?.bag,p?.gold,p?.id]);
 function abrir(){
  liga();
  if(!dentro()){notify('Entre na sua casa para arrumar.');return}
  if(!online()){notify('Entre no mundo online para mexer na casa.');return}
  d=document.getElementById('kt-encanto');if(!d){d=document.createElement('dialog');d.id='kt-encanto';document.body.append(d)}
  d.innerHTML='';d.className='of-janela of-banca of-casa';ocupado=false;
  const cab=el('header'),o=el('b','of-bolsa');o.append(icAtrib('ouro'),fmt(ouro()));o.title='Ouro da conta: o mesmo para todos os seus personagens';const x=button('×',()=>d.close(),'of-x');x.setAttribute('aria-label','Fechar');cab.append(el('h2','','Minha casa'),o,x);
  const abas=el('nav','cs-abas');for(const [k,t] of [['obra','Obra'],['moveis','Móveis'],['trofeus','Troféus'],['descanso','Descanso']]){const b=button(t,()=>{aba=k;pinta();diz('');d.querySelector('.cs-corpo').scrollTop=0});b.dataset.aba=k;abas.append(b)}
  const st=el('p','of-st');st.setAttribute('role','status');d.append(cab,abas,RPPassa.liga(RPJanela.rola(el('div','cs-corpo'))),st);d.onclose=()=>window.RPSom?.fx?.('mochila',.5);if(!d.open)d.showModal();window.RPSom?.fx?.('mochila',.9);
  pinta();busca().then(()=>pinta())
 }
 let estava=false,vivo=false;
 setInterval(()=>{
  const v=online(),a=v&&dentro();if(v&&!vivo||a&&!estava)busca();vivo=v;estava=a;
  if(aberta()){if(!p||p.dead||!dentro())return d.close();if(!ocupado&&marca()!==visto)pinta()}
 },400);
 // Prova da arte sem servidor: RPCasa.prova({nivel:2,postos:{tapete:'bosque'},parede:['w_dragon',null,null],descanso:'monk',herois:{monk:[1,0]}})
 return {abrir,aberta,desenha,estado:()=>E,prova:recebe,tabela:G}
})();
