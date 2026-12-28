// ───────────── Monstros ─────────────
// Quem chama é RPCombat.npc (arts.js: comeca e bate) e as habilidades dos chefes (game.js: aviso e estoura). Só desenha: o tempo do golpe vem de lá
// e o efeito se encaixa nele.
//  boca: de onde sai, no quadro do disparo (px à frente e acima do pé, virado para a direita, já com a altura de quem voa).
//  tiro: o que voa (folha da lista, ou um desenho de VOA) · raio: feixe contínuo do olho · carga: tom do brilho que junta antes do golpe forte · bate: marca em quem levou · area: golpe forte marcado no chão
//  peso: o baque também levanta poeira no pé de quem levou · y: altura da marca, para bicho baixo · ponta: ponta da arma no quadro do contato (px à frente e acima do pé), onde a marca nasce.
const FOGO={tiro:'mb-bola',carga:'fogo',bate:'bt-fogo',area:'cai-fogo'},SOMBRA={tiro:'tr-sombra',carga:'sombra',bate:'bt-sombra',area:'cai-sombra'},
 ACIDO={tiro:'tr-acido',carga:'acido',bate:'bt-acido',area:'cai-acido'},OLHAR={raio:true,carga:'sombra',bate:'bt-sombra',area:'cai-sombra'},
 FLECHA={tiro:'mb-flecha',bate:'bt-osso',area:'salva'};
const FERA={
 // Vorgath
 inf_condenado:{bate:'mb-garra-fogo'},inf_ardente:{bate:'mb-garra-fogo'},
 inf_diabrete:{...FOGO,boca:[11,50]},inf_cranio:{...FOGO,boca:[8,14]},inf_olho:{...FOGO,tiro:undefined,raio:'mb-raio%fogo',boca:[6,35]},inf_anciao:{...FOGO,area:'de-tentaculos',boca:[21,50]},
 inf_cabeca:{...FOGO,boca:[17,22]},inf_retorcido:{bate:'mb-garra-fogo'},inf_vela:{...FOGO,boca:[14,30]},inf_azul:{bate:'mb-garra-fogo%azulada'},inf_cranio_azul:{tiro:'mb-bola%azulada',carga:'gelo',bate:'bt-fogo%azulada',area:'cai-fogo%azulada',boca:[8,14]},
 inf_arvore:{...FOGO,area:'de-tentaculos',boca:[16,38]},inf_mina:{bate:'bt-fogo',peso:1},inf_krampus:{...FOGO,tiro:'pyro-bolao',area:'de-raio',boca:[26,62]},inf_caldeirao:{...FOGO,tiro:'pyro-bolao',area:'dr-coluna',boca:[6,50]},
 // Plague
 pg_mosca:{bate:'mb-mordida-p',y:16},pg_varejeira:{bate:'mb-mordida-acida'},pg_inchado:{...ACIDO,boca:[13,30]},pg_putrido:{...ACIDO,boca:[13,30]},
 // Bichos
 w_rat:{bate:'mb-mordida-p',y:12},w_rat_gigante:{bate:'mb-mordida-p',y:14},w_wolf:{bate:'mb-mordida'},w_cerberus:{bate:'mb-mordida-fogo'},w_mimic:{bate:'mb-mordida',y:15},
 w_slime:{bate:'mb-gosma',y:16},w_slime_azul:{bate:'mb-gosma-azul',y:17},
 w_harpy:{bate:'mb-arranha'},w_harpy_tempestade:{bate:'mb-arranha-raio'},w_harpy_dourada:{bate:'mb-arranha-ouro'},
 w_gryphon:{bate:'mb-arranha-ouro'},w_gryphon_nuvens:{bate:'mb-arranha'},blood:{bate:'mb-arranha-sangue'},w_gargoyle:{bate:'mb-arranha'},w_gargoyle_solar:{bate:'mb-arranha-ouro'},
 // Armas
 liz:{bate:'mb-lanca'},lance:{bate:'mb-lanca'},w_centaur:{bate:'mb-lanca'},kob:{bate:'mb-talho'},pal:{bate:'mb-talho'},tiny:{bate:'mb-talho-fogo',y:14},w_skeleton:{bate:'mb-talho'},
 w_rider:{bate:'mb-ceifa'},hammer:{bate:'mb-pancada',peso:1},w_orc:{bate:'mb-pancada'},w_golem:{bate:'mb-pancada',peso:1},w_cyclops:{bate:'mb-pancada',peso:1},w_minotaur:{bate:'mb-pancada',peso:1},
 w_gorgon1:{bate:'mb-mordida-acida'},w_gorgon2:{bate:'mb-talho-sombra'},w_gorgon3:{bate:'mb-talho'},
 // De longe
 w_witch:{...ACIDO,boca:[10,25]},w_skull:{...ACIDO,boca:[40,13]},w_watcher:{...OLHAR,boca:[8,35]},w_eye:{...OLHAR,boca:[8,33]},
 w_satyr:{...FLECHA,boca:[14,24]},w_satyr1:{tiro:'tr-folha',bate:'bt-folha',area:'salva',boca:[14,26]},w_satyr2:{tiro:'tr-arcano',carga:'arcano',bate:'bt-arcano',area:'salva',boca:[20,34]},
 w_satyr3:{tiro:'tr-nota',carga:'luz',bate:'bt-luz',area:'cai-luz',boca:[10,25]},w_satyr_ventos:{tiro:'tr-vento',bate:'bt-vento',area:'salva',boca:[20,34]},
 w_drake:{...FOGO,boca:[15,28]},w_imp:{...FOGO,boca:[34,20]},fly:{...FOGO,boca:[8,16]},
 // Vale da Caldeira (medidas na arte de sprites-dinos.js)
 d_raptor:{bate:'mb-arranha'},d_trik:{bate:'mb-pancada',peso:1},d_dilo:{...ACIDO,boca:[40,33]},d_rex:{bate:'mb-mordida'},
 // chefes (medidas na arte de sprites-chefes.js)
 w_medusa:{...ACIDO,boca:[24,98],olho:[22,101]},w_dragon:{...FOGO,tiro:'pyro-bolao',boca:[92,74],perto:'mb-mordida-fogo'},w_demon:{...FOGO,tiro:'pyro-bolao',boca:[50,28]},
 w_rainha:{...FOGO,tiro:'pyro-bolao',boca:[24,150]},
 q_olho:{...OLHAR,raio:'ol-raio',carga:'gelo',bate:'bt-gelo',boca:[14,98],olho:[7,101]},
 // Os do dono: boca e olho medidos no quadro parado; no meio do golpe vale o ponto do próprio quadro (naMao, em efeitos-chefes.js).
 q_gosma:{bate:'qx-slime-splat',peso:1,boca:[34,26],olho:[12,60]},q_colosso:{bate:'qx-armor-break-shards',peso:1,boca:[14,52],olho:[8,82]},q_maestro:{tiro:'ma-nota',carga:'sombra',bate:'qx-bang',area:'cai-sombra',boca:[48,60],olho:[0,74]},
 q_campeao:{bate:'qx-metal-clang',boca:[40,40],olho:[4,76]},q_leviata:{bate:'qx-water-bolt-impact',peso:1,boca:[58,62],olho:[44,72]},q_fera:{bate:'qx-clash-sparks',peso:1,boca:[72,40],olho:[62,56]},
 w_raptor_fenda:{bate:'mb-arranha'},w_dilo_fenda:{...ACIDO,boca:[40,33]},q_tirano:{bate:'qx-hit-spark',peso:1,boca:[38,30],olho:[28,42]},
 // As três dungeons (medidas na arte de sprites-dungeons.js)
 cp_sino:{bate:'mb-mordida'},cp_pavio:{...FOGO,boca:[13,24]},cp_gargula:{bate:'mb-pancada',peso:1},cp_sineiro:{bate:'aco-golpe',peso:1,boca:[34,24],olho:[4,52]},
 ea_pinca:{bate:'mb-talho'},ea_draco:{tiro:'tr-gelo',carga:'gelo',bate:'bt-gelo',area:'qx-water-geyser',boca:[20,22]},ea_cofre:{bate:'mb-mordida',y:22},ea_mordran:{bate:'mb-pancada',peso:1,boca:[42,24],olho:[18,46]},
 // Os três assassinos (medidas na arte de sprites-pesadelos.js)
 q_carrasco:{bate:'mb-pancada',peso:1,boca:[28,34],olho:[5,58]},q_tecelao:{bate:'mb-talho-sombra',boca:[30,34],olho:[10,54]},q_acougueiro:{bate:'qx-clash-sparks',peso:1,boca:[40,30],olho:[6,59]},
 nx_errante:{bate:'mb-arranha'},nx_veloz:{bate:'mb-arranha-sangue'},nx_cuspidor:{...ACIDO,boca:[12,28]},nx_baltor:{bate:'mb-pancada',peso:1,boca:[10,42],olho:[10,50]}
};
for(const [id,m] of Object.entries(window.RP_HUNTS?.monstros||{}))FERA[id]={...({FOGO,SOMBRA,ACIDO,FLECHA})[m.efeito.de],...m.efeito}; // hunts.json
const TIPO={fire:FOGO,poison:ACIDO,dark:SOMBRA};
const fera=m=>FERA[m.id]||FERA[window.RP_VARIANTES?.[m.id]]||(m.cfg.range>1?{...(TIPO[m.cfg.kind]||SOMBRA),boca:[12,24]}:{bate:'mb-talho'});
// Quem leva: o herói desta tela ou o de outro jogador (b.quem, luta-junta.js).
const lugarDe=o=>({x:o.rx??o.x,y:o.ry??o.y}),alvoDe=o=>{const q=lugarDe(o);return {x:q.x,y:q.y-18}},unitario=(a,b)=>{const x=b.x-a.x,y=b.y-a.y,n=Math.hypot(x,y)||1;return {x:x/n,y:y/n}};
// Cor do aviso no chão, igual à do efeito que vai cair ali.
const TOM={'cai-fogo':'fire','cai-fogo%azulada':'ice','de-tentaculos':'fire','de-raio':'fire','dr-coluna':'fire','cai-acido':'poison','cai-luz':'gold','qx-water-geyser':'ice','cai-sombra':'dark',salva:'leaf'};
// Golpe forte no ponto marcado: o efeito começa antes para o pico cair junto com o dano.
const queda=(nome,a,s,bate,se,o={})=>toca(nome,a.x,a.y+4,{bate,flip:s<0,se,...o});
// Feixe do olho até o alvo (pixelfx/src/fx/rupterya/olhar.js): boca, meio de 48 px que se repete e a bola da ponta em cima do alvo.
const nomeRaio=f=>f.raio===true?'mb-raio':f.raio; // o chefe com olho de outra cor tem o raio na cor da íris dele
function raioDe(nome,c,now,ini,a,b,perto){
 const F=Folhas.de(nome),A=EFEITOS[nome.split('%')[0]];if(!F?.im)return;const r=F.f[A.em[Math.floor((now-ini)*50)%A.n]];if(!r)return;
 const D=Math.hypot(b.x-a.x,b.y-a.y)*(perto?1:Math.min(1,.3+(now-ini)/.09)),[sx,sy,w,h,ox,oy]=r;
 c.translate(Math.round(a.x),Math.round(a.y));c.rotate(Math.atan2(b.y-a.y,b.x-a.x));
 // de, até: trecho do desenho em px a partir do olho; x: onde ele cai.
 const tira=(de,ate,x)=>{const e=Math.max(ox,de),d=Math.min(ox+w,ate);if(d>e)c.drawImage(F.im,sx+e-ox,sy,d-e,h,x+e-de,oy,d-e,h)};
 const ponta=Math.max(24,D-24);tira(-60,Math.min(24,D),-60);for(let x=24;x<ponta;x+=48)tira(24,24+Math.min(48,ponta-x),x);tira(72,260,ponta)
}
// De onde sai o golpe, agora: acompanha o monstro se ele der um passo no meio.
const boca=(m,f,s)=>({x:m.x+s*(f.boca?.[0]||12),y:m.y-(f.boca?.[1]||22)});
// O que voa e é desenhado na hora, pixel a pixel na direção do tiro, sem folha. a: a boca · z: o alvo · u: quanto do caminho · t: segundos no ar.
const VOA={
 // Agulha com a linha vermelha do Ponto Invisível: medidas, cores e onda do efeitos.mjs do dono (pacote Teatro-dos-Substitutos). A linha sai da mão e vai atrás.
 agulha(c,a,z,u,t){
  const d=unitario(a,z),v=d.x<0?-1:1,X=a.x+(z.x-a.x)*u,Y=a.y+(z.y-a.y)*u,len=Math.min(33,Math.hypot(X-a.x,Y-a.y)-15),q=t*14;
  // k: px atrás da ponta · j: px abaixo do fio
  const p=(k,j,cor)=>{c.fillStyle=cor;c.fillRect(Math.round(X-d.x*k-d.y*j*v),Math.round(Y-d.y*k+d.x*j*v),1,1)},faixa=(k0,k1,j0,j1,cor)=>{for(let k=k0;k<=k1;k+=.5)for(let j=j0;j<=j1;j+=.5)p(k,j,cor)};
  for(const cor of [0,1])for(let i=0;i<len;i++){const w=i/len,j=Math.round((2+q*.44)*Math.sin(w*Math.PI*2.3+q*.6)*Math.sin(w*Math.PI));if(cor)p(15+i,j,i%5<2?'#ff8785':'#f9324f');else{p(15+i,j,'#511533');p(15+i,j+1,'#511533')}}
  faixa(0,14,0,0,'#181329');faixa(2,15,-1,1,'#181329');faixa(12,15,-2,2,'#281931');
  for(let k=1;k<17;k++){if(k<13)p(k,0,'#fff9e3');if(k>4&&k<12)p(k,1,'#99a8e4');if(k>11&&k<16){p(k,-1,'#d5e6fe');p(k,1,'#a8bef1')}}p(16,0,'#edf3ff')
 }
};
const marca=(nome,x,y,s,o)=>toca(nome,x,y,{flip:s<0,...o});
const mob={
 usa(m){const f=fera(m);return [!VOA[f.tiro]&&f.tiro,f.raio&&nomeRaio(f),f.carga&&'ca-'+f.carga,f.bate,f.perto,f.area!=='salva'&&f.area,f.peso&&'mb-poeira',...(m.cfg.boss?CHEFES[chefe(m)]?.usa||[]:[])].filter(Boolean)},
 // b: o golpe em curso (arts.js). vento: segundos até sair. voo: segundos no ar; 0 no golpe de perto.
 comeca(m,b,vento,voo){
  const f=fera(m),de=worldTime,s=lado(m),q=b.quem||p,lq=lugarDe(q),fim=de+vento+voo,firme=()=>!m.dead&&!(m.stun>worldTime),vivo=()=>firme()&&m.bite===b,ate=()=>firme()&&(m.bite===b||worldTime>=fim-.03);
  // Encostado, quem solta o jato pelo próprio sprite não precisa do tiro: ele nasceria do outro lado do herói.
  const colado=f.boca?.[0]>30&&!b.longe&&Math.hypot(lq.x-m.x,lq.y-m.y)<f.boca[0]+16;
  b.arte={f,s,colado};
  if(b.big)Areas.avisa(RPCombat.casasEm(b.at,1.45),b.at,vento+voo,TOM[f.area]||'leaf',()=>firme()&&m.bite===b);
  if(!f.tiro&&!f.raio||colado&&!b.big)return;
  // De perto não há voo: o disparo atravessa o último décimo antes do dano.
  const t=b.melee?.12:voo,sai=de+vento-(b.melee?.12:0);
  if(f.carga&&b.big)toca('ca-'+f.carga,s*f.boca[0],-f.boca[1],{follow:m,flip:s<0,delay:Math.max(0,sai-de-.32),se:vivo});
  if(b.big&&f.area!=='salva')return queda(f.area,b.at,s,fim-de,ate);
  const mira=()=>b.big?b.at:b.longe?alvoDe(b.at):alvoDe(q),lados=b.big?[-1,0,1]:[0];
  for(const j of lados){
   let a=null;
   emit(f.tiro||nomeRaio(f),m.x,m.y,{delay:sai-de,life:t+(f.raio?.09:0),se:f.raio?ate:vivo,desenha(c,e,now){
    a??=boca(m,f,s);const k=mira(),d=unitario(a,k),z={x:k.x+d.y*j*18,y:(b.big?k.y-10:k.y)-d.x*j*18};
    if(f.raio)return raioDe(nomeRaio(f),c,now,e.start,boca(m,f,s),z,b.melee);
    const u=Math.min(1,(now-e.start)/t),A=EFEITOS[f.tiro.split('%')[0]],solto=VOA[f.tiro];
    // Nada aparece atrás da boca: o rastro não cobre quem atirou.
    c.beginPath();c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(z.y-a.y,z.x-a.x));c.rect(0,-90,900,180);c.restore();c.clip();
    solto?solto(c,a,z,u,now-e.start):window.RPOlympFX.sprite(c,f.tiro,Math.floor((now-e.start)*50)%A.n,a.x+(z.x-a.x)*u,a.y+(z.y-a.y)*u,giraXY(z.x-a.x,z.y-a.y))}})
  }
 },
 // Hora do dano. acertou: quem levou a mira (b.quem, este herói ou o de outro jogador) foi atingido.
 bate(m,b,acertou){
  const q=b.quem||p,dx=lugarDe(q).x-m.x,f=b.arte?.f||fera(m),s=b.at&&Math.abs(dx)<2?lado(m):Math.sign(dx)||lado(m);
  if(b.big&&f.area!=='salva')return;
  if(b.big)return [-1,0,1].forEach(j=>{const d=unitario(m,b.at);marca(f.bate,b.at.x+d.y*j*18,b.at.y-10-d.x*j*18,s)});
  if(!acertou||b.laser)return;
  // Com `ponta`, a marca nasce na arma do quadro do contato; com quem levou em outra linha ou do outro lado, no corpo dele.
  if(f.ponta&&dx*lado(m)>0&&Math.abs(lugarDe(q).y-m.y)<16)marca(f.bate,m.x+lado(m)*f.ponta[0],m.y-f.ponta[1],lado(m));
  else marca(b.arte?.colado&&f.perto||f.bate,0,-(f.y||19),s,{follow:q});
  if(f.peso)toca('mb-poeira',0,3,{follow:q})
 },
 // Habilidades dos chefes e Ecos (efeitos-chefes.js): a carga e o que cai do céu começam no aviso; o resto, na hora do dano.
 // Cada parte do golpe acende a própria área, na hora dela; o verde é onde ficar a salvo.
 aviso(m,h){
  const firme=()=>!m.dead&&!(m.stun>worldTime),se=()=>firme()&&(m.wind===h||worldTime>=h.end-.03),vale=()=>firme()&&m.wind===h,tom=TOM_CHEFE[m.cfg.echo?'eco-'+m.id:m.id]||m.cfg.kind,ja=worldTime-h.from;
  const acende=(casas,fonte,t,de,cor)=>t-ja>.06&&Areas.avisa(casas,fonte,t-ja,cor||tom,vale,Math.max(0,de-ja));
  for(const f of h.fases)if(!f.mudo)acende(f.casas,f.alvos?.length?f.alvos:f.centro||h.o,f.t,f.de||0);
  for(const a of h.avisos)acende(a.casas,a.fonte||h.o,a.t,a.de||0,a.tom);
  setas(m,h,vale);chefao(m,h,'aviso',se)
 },
 estoura(m,h,f,i){chefao(m,h,'golpe',null,f,i)},
 // Fim do Olhar de pedra (chefes-mecanicas.js): o feixe dos olhos para um lado, e a volta dele em cada espelho seguro.
 raio(m,s,dur){const [ox,oy]=fera(m).olho||[22,101],ini=worldTime;for(const k of [-1,0,1])emit('me-olhar',m.x,m.y,{life:dur,desenha(c,e,now){raioDe('me-olhar',c,now,ini,{x:m.x+s*ox*.6,y:m.y-oy},{x:m.x+s*470,y:m.y-18+k*46})}})},
 reflexo(x,y,ox,oy,dur){const ini=worldTime;emit('me-olhar',x,y,{delay:.12,life:dur,desenha(c,e,now){raioDe('me-olhar',c,now,ini,{x,y},{x:ox,y:oy})}})},
 // O que estoura ao morrer (cfg.estoura): o corpo incha, as casas em volta acendem e quem ficar em cima leva. Cada tela decide só pelo próprio
 // herói, como em qualquer golpe de monstro. `viu`: só conta para quem viu o monstro vivo, senão todos estourariam na chegada ao mapa.
 morre(m){
  const E=m.cfg.estoura,q=p;if(!E||!q||q.dead||Math.abs(m.x-q.x)>520||Math.abs(m.y-q.y)>200)return;
  const o=center(m.gx,m.gy),casas=RPCombat.casasEm(o,E.raio),z=Frontier.huntAt(q);if(!casas.length)return;
  Areas.avisa(casas,o,E.seg,E.tom);toca(E.fx,o.x,o.y+4,{bate:E.seg});minas.push({t:worldTime+E.seg,q,z,casas,m:{...m},n:m.cfg.dmg*E.dano})
 },
 minas(){
  for(let i=minas.length;i--;){const k=minas[i];if(worldTime<k.t)continue;minas.splice(i,1)
   if(p===k.q&&!p.dead&&Frontier.huntAt(p)===k.z&&k.casas.some(c=>c.gx===p.gx&&c.gy===p.gy))damagePlayer(k.n,k.m)}
 },
 // Chefes e Ecos: portal na chegada, corpo em fúria abaixo da metade da vida e a queda em três clarões com um feixe de saque.
 vigia(){
  // Subiu de nível (o nível só conta depois que o personagem está no mundo) e monstro atordoado: estrelas até passar.
  if(p){const k=p.id+'|'+(p.name||'');if(visto.k!==k){visto.k=k;visto.n=p.level}else if(p.level>visto.n){visto.n=p.level;nivel(p)}else visto.n=p.level}
  if(minas.length)mob.minas();
  for(const m of monsters){if(m.cfg?.estoura){if(!m.dead)m.viu=1;else if(m.viu){m.viu=0;mob.morre(m)}}
   if(!m.dead&&m.stun>worldTime&&m.stun<worldTime+60&&!(m.tontoAte>=m.stun-.05)){m.tontoAte=m.stun;atordoado(m,m.stun-worldTime)}
   if(!m.cfg?.boss&&!m.cfg?.echo)continue;const cor=m.cfg.echo?TINTA[m.id]:undefined,h=alto(m),tom=TOM_CHEFE[m.cfg.echo?'eco-'+m.id:m.id]||m.cfg.kind;
   if(m.dead){if(!m.caiu){m.caiu=1;if(!QUEDA[m.id])[[0,.45,0],[-26,.7,.22],[24,.3,.4]].forEach(([x,y,t])=>toca('ch-fim',m.x+x,m.y-h*y,{delay:t,cor}));toca('ch-saque',m.x,m.y+4,{delay:.5+(QUEDA[m.id]?1:0),volta:3,some:.8,surge:.3});QUEDA[m.id]?.(m,m.flip?-1:1)}continue}
   m.caiu=0; // quem dormia esperando a hora (rupturas.js) ou renasceu ainda vai cair
   if(m.motorAte>worldTime)serraLigada(m);
   if(!m.entrou){m.entrou=1;toca('ch-portal',m.x,m.y+4,{cor:cor||PORTAL[tom],piso:true});toca('ch-onda',m.x,m.y+4,{delay:.5,cor:cor||PORTAL[tom]})}
   if(m.hp<m.maxhp*.5&&!(m.furiaVista>worldTime)){m.furiaVista=worldTime+2.4;preso('ch-furia',m,2.4,{some:0,surge:0,cor})}
  }
 }
};
const visto={k:null,n:0},minas=[];
const PORTAL={fire:undefined,poison:'verde',dark:'sombra',pierce:'agua',blunt:'ambar',slash:'rosa'};
// ───────────── Área de um golpe forte, no chão ─────────────
// As casas que vão levar o golpe acendem na cor do elemento: borda viva, brasa por dentro e uma frente de luz que corre de quem ataca
// (ou do alvo) até a ponta; quando ela chega, bate. Feito pixel a pixel, com as rampas da biblioteca.
const Areas=(()=>{
 const RAMPA={fire:['#4a1712','#c9281f','#ff8a2a','#ffe26b','#fff3a6'],poison:['#12300f','#3a7a1e','#7cc62a','#ccf872','#f2ffc4'],dark:['#1c0f33','#5f2da0','#9d5cec','#dcb4ff','#f6e8ff'],
  blunt:['#3a1a10','#8a5210','#e08c22','#ffd46a','#fff0b4'],gold:['#3a2a0a','#8a6a14','#e8b830','#ffe88a','#fffbe0'],pierce:['#0f2a3a','#1f6a8c','#3cc0e0','#a8f0ff','#effeff'],slash:['#3a0a14','#9c1f2c','#ef4a4a','#ff9e8a','#ffe6dc'],
  leaf:['#10301c','#2a7a4a','#5cc878','#c1ec84','#faffd8'],ice:['#10244a','#2a62a8','#5cb4f0','#b4ecff','#f4feff']},T=32;
 const rgb=h=>{const n=parseInt(h.slice(1),16);return [n>>16,n>>8&255,n&255]},BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
 // fonte: de onde a luz corre (uma casa ou várias). dur: segundos até bater. de: quando acende, em segundos a partir de agora.
 function avisa(casas,fonte,dur,tom,se,de=0){
  if(!casas.length)return;dur-=de;const fontes=[].concat(fonte);
  const x0=Math.min(...casas.map(c=>c.gx))*T,y0=Math.min(...casas.map(c=>c.gy))*T,w=(Math.max(...casas.map(c=>c.gx))+1)*T-x0,h=(Math.max(...casas.map(c=>c.gy))+1)*T-y0;
  const dentro=new Uint8Array(w*h);for(const c of casas){const X=c.gx*T-x0,Y=c.gy*T-y0;for(let y=0;y<T;y++)dentro.fill(1,(Y+y)*w+X,(Y+y)*w+X+T)}
  // Cantos arredondados e distância até a borda (até 12 px).
  const D=new Uint8Array(w*h),R=9,vazio=(x,y)=>x<0||y<0||x>=w||y>=h||!dentro[y*w+x];
  for(const c of casas){const X=c.gx*T-x0,Y=c.gy*T-y0;for(const [sx,sy] of [[0,0],[1,0],[0,1],[1,1]]){const cx=sx?X+T:X-1,cy=sy?Y+T:Y-1,ix=sx?X+T-1:X,iy=sy?Y+T-1:Y;
   if(vazio(cx,iy)&&vazio(ix,cy))for(let j=0;j<R;j++)for(let i=0;i<R;i++)if(Math.hypot(R-i-.5,R-j-.5)>R)D[(sy?Y+T-1-j:Y+j)*w+(sx?X+T-1-i:X+i)]=255}}
  for(let i=0;i<w*h;i++)D[i]=!dentro[i]||D[i]===255?0:13;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(D[i])D[i]=Math.min(D[i],(x?D[i-1]:0)+1,(y?D[i-w]:0)+1)}
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;if(D[i])D[i]=Math.min(D[i],(x<w-1?D[i+1]:0)+1,(y<h-1?D[i+w]:0)+1)}
  const L=new Float32Array(w*h);let max=1;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(D[i]){let q=1e9;for(const o of fontes){const e=Math.hypot(x+x0-o.x,y+y0-o.y);if(e<q)q=e}L[i]=q;if(L[i]>max)max=L[i]}}
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d'),im=g.createImageData(w,h),d=im.data,C=(RAMPA[tom]||RAMPA.blunt).map(rgb);let feito=-1;
  function pinta(u,k){
   const F=u*max,quente=u>.84&&k%4<2;
   for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
    const e=D[i],o=i*4;if(!e){d[o+3]=0;continue}
    let c=0,a=.2;const q=BAYER[(y&3)*4+(x&3)]/16,f=F-L[i],n=(Math.imul(x*7+(y+(k>>1))*113+13,0x9E3779B1)>>>0)%97;
    if(e===1){c=0;a=.9}
    else if(e===2){const m=(x+y+k)%14;c=m<9?3:2;a=m<9?1:.55}
    else{
     if(f>=0){c=f<2?4:f<5?3:1;a=f<2?.95:f<5?.7:.34;if(f>=5&&n<2){c=3;a=.9}}
     const b=(12-e)/12;if(b>q){c=Math.max(c,b>.7?2:1);a=Math.max(a,.3+.3*b)}
    }
    if(quente){c=Math.min(4,c+1);a=Math.min(1,a+.16)}
    const v=C[c];d[o]=v[0];d[o+1]=v[1];d[o+2]=v[2];d[o+3]=a*255
   }
   g.putImageData(im,0,0)
  }
  // Área grande redesenha menos vezes por segundo: o celular agradece e o olho não nota.
  const vezes=w*h>90000?13:25;
  emit('area',x0,y0,{life:dur,delay:de,piso:true,se,desenha(c,e,now){const k=Math.floor((now-e.start)*vezes);if(k!==feito){feito=k;pinta(Math.min(1,(now-e.start)/dur),k)}c.drawImage(cv,x0,y0)}})
 }
 return {avisa}
})();
// @include efeitos-chefes.js
