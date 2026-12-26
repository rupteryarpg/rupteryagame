// ───────────── Chefes ─────────────
// A cena de cada golpe de chefes-golpes.js. `aviso` toca quando o golpe começa (o que cai do céu já vem caindo e bate na hora do dano) e
// `golpe` toca em cada parte que bate. Nos Ecos a mesma cena muda de cor (TINTA).
// x: {m, h, g, s: lado, o: de onde sai, at: alvo marcado, se: ainda vale?, e: toca, v: manda voando, f: a parte, i: o número dela, casas: as dela}
const TINTA={w_gryphon:'gelo',w_rider:'raio',w_minotaur:'agua',w_medusa:'ambar',w_dragon:'gelo',w_demon:'azulada'};
const TOM_CHEFE={d_rex:'fire','eco-w_gryphon':'ice','eco-w_rider':'ice','eco-w_minotaur':'ice','eco-w_medusa':'gold','eco-w_dragon':'ice','eco-w_demon':'ice'};
const lados=[-1,1];
const naCasa=(casas,q)=>casas.some(c=>c.gx===q.gx&&c.gy===q.gy);
// Uma casa sim, outra não, em xadrez: enche a área sem pôr um efeito por casa.
const xadrez=(casas,k=0)=>casas.filter(c=>(c.gx+c.gy+k)%2===0);
const linhasDe=casas=>{const l=new Map();for(const c of casas)(l.get(c.gy)||l.set(c.gy,[]).get(c.gy)).push(c);return [...l.values()].map(v=>v.sort((a,b)=>a.gx-b.gx))};
// Atrás de quem lança o golpe fica por baixo dos personagens; na frente, por cima.
const fundo=(c,o)=>c.y<o.y-4;
// Uma linha de elos da corrente entre dois pontos, frouxa no meio.
const corrente=(c,a,b,folga=0)=>window.RPMecanicas?.elos(c,a.x,a.y,b.x,b.y,folga);
const heroisEm=casas=>[p,...window.RPLuta?.vizinhos()||[]].filter(a=>a&&!a.dead&&naCasa(casas,a));
const maos=(m,s)=>({x:m.x+s*30,y:m.y-46});
const CHEFES={
 w_gryphon:{usa:['gr-rajada','tr-vento','gr-tornado','gr-onda','gr-penas','gr-plumas'],
  // Mergulho: a rajada corre na frente dele e as três linhas de vento marcam a largura.
  rasante:{aviso({m,e}){e('gr-plumas',m.x,m.y-34,{ate:.9})},golpe({o,s,casas,e,v}){e('gr-rajada',o.x+s*10,o.y-22,giraXY(s,0));for(const l of linhasDe(casas)){const a=s>0?l[0]:l[l.length-1],b=s>0?l[l.length-1]:l[0];v('tr-vento',{x:a.x,y:a.y-14},{x:b.x,y:b.y-14},.34,{delay:Math.abs(a.gy-o.gy)*.04})}
   const fim=casas.reduce((q,c)=>c.x*s>q.x*s?c:q);e('gr-onda',fim.x-s*40,o.y+4,{delay:.3});e('gr-plumas',o.x+s*150,o.y-30,{delay:.12,ate:1.2})}},
  // Vendaval: dois redemoinhos saem dele e levam todo mundo; lá na ponta esperam mais redemoinhos.
  vendaval:{golpe({o,i,e,casas,cor}){
   if(!i){e('gr-onda',o.x,o.y+4);for(const s of lados)emit('gr-tornado',o.x+s*50,o.y+8,{to:{x:o.x+s*290,y:o.y+8},duration:.95,life:.98,some:.2,surge:.12,flip:s<0,cor});return}
   for(const s of lados)for(const [k,l] of linhasDe(casas.filter(c=>Math.sign(c.x-o.x)===s)).entries())if(k%2===0){const c=l[Math.floor((l.length-1)/2)];e('gr-tornado',c.x+(k%4?14:-8),c.y+10,{volta:.9,some:.3,surge:.1,flip:s<0,piso:fundo(c,o)})}}},
  penas:{aviso({h,s,se,e}){h.fases.forEach(f=>f.alvos.forEach((q,j)=>naCasa(f.casas,q)&&e('gr-penas',q.x,q.y+6,{bate:f.t+j*.02,flip:(s<0)!==(j%2>0),se})))},golpe({f,e}){const q=f.alvos[0];if(q)e('gr-plumas',q.x,q.y-24,{ate:.8})}}},
 w_rider:{usa:['cv-ceifa','cv-chamas','cv-lanca','cv-cabeca','bt-sombra','cai-sombra'],
  ceifa:{golpe({o,f,e}){const s=f.lado;e('cv-ceifa',o.x+s*8,o.y+4,{flip:s<0,bate:0});e('bt-sombra',o.x+s*52,o.y-24,{flip:s<0});e('bt-sombra',o.x+s*88,o.y-8,{flip:s<0,delay:.05})}},
  // A cavalgada deixa um rastro de fogo da alma por onde passou.
  cavalgada:{aviso({m,s,e}){e('po',m.x-s*22,m.y+4,{flip:s>0,delay:.5});e('po',m.x-s*22,m.y+4,{flip:s>0,delay:.85})},golpe({s,i,f,casas,e}){const r=i?-s:s,l=[...casas].sort((a,b)=>(a.x-b.x)*r),a=l[0];e('cv-lanca',a.x,a.y-26,giraXY(r,0));l.forEach((c,k)=>k%2||e('cv-chamas',c.x,c.y+8,{delay:.42*k/l.length,volta:f.fica.seg-.2,some:.5,surge:.12,piso:k%4>0,flip:k%4>1}))}},
  // A cabeça sai da mão dele, vira no fim da sala e volta pela outra linha.
  cabeca:{aviso({m,h,s,se,cor}){
    const ida=h.fases.filter(f=>f.onda==='ida').flatMap(f=>f.casas),vem=h.fases.filter(f=>f.onda==='volta').flatMap(f=>f.casas);if(!ida.length||!vem.length)return;
    const y1=ida[0].y-22,y2=vem[0].y-22,longe=ida.reduce((q,c)=>c.x*s>q.x*s?c:q).x,A=EFEITOS['cv-cabeca'];
    emit('cv-cabeca',m.x,m.y,{delay:.78,life:1.62,se,desenha(c,ev,now){
     const t=now-ev.start+.78,a=maos(m,s),k=t<1.34?(t-.78)/.56:t<1.78?1:1-(t-1.78)/.54,u=t<1.34?0:t<1.78?(t-1.34)/.44:1;
     const x=a.x+(longe-a.x)*Math.max(0,k)+(u>0&&u<1?Math.sin(u*Math.PI)*18*s:0),y=(t<1?a.y+(y1-a.y)*Math.min(1,(t-.78)/.2):y1+(y2-y1)*u)-(u>0&&u<1?Math.sin(u*Math.PI)*16:0);
     c.globalAlpha=.35;c.fillStyle='#0b1022';c.beginPath();c.ellipse(x,(u<.5?y1:y2)+26,15,5,0,0,7);c.fill();c.globalAlpha=1;
     window.RPOlympFX.sprite(c,'cv-cabeca',Math.floor((now-ev.start)*50)%A.n,x,y+22,{flip:(t<1.56?s:-s)>0,cor})}})},
   golpe({casas,i,e}){const c=casas[Math.floor(casas.length/2)];if(c)e('cv-chamas',c.x,c.y+8,{volta:.6,some:.3,surge:.05,flip:i%2>0,piso:true})}}},
 w_minotaur:{usa:['mi-machado','mi-racha','mi-espinho','mi-estouro','mi-fenda','po','aco-golpe'],
  // Gira a corrente por cima da cabeça, lança em todos e bate com o corpo no chão quando eles chegam.
  corrente:{aviso({m,s,h,se}){emit('mi-corrente',m.x,m.y,{life:h.fases[0].t,se,desenha(c,ev,now){const u=(now-ev.start)/h.fases[0].t,a=maos(m,s),r=18+u*52;for(const k of [0,Math.PI]){const w=now*11*s+k;corrente(c,a,{x:a.x+Math.cos(w)*r,y:a.y-16+Math.sin(w)*r*.34})}}})},
   golpe({m,o,s,i,casas,e}){
    if(i){e('mi-racha',o.x,o.y+5,{piso:true});for(const k of lados)e('mi-estouro',o.x+k*52,o.y+8,{flip:k<0,delay:.03});return e('mi-fenda',o.x,o.y+5,{piso:true})}
    for(const a of heroisEm(casas)){emit('mi-corrente',m.x,m.y,{life:.42,desenha(c){corrente(c,maos(m,s),{x:a.rx??a.x,y:(a.ry??a.y)-20},2)}});e('po',a.x,a.y+3,{flip:a.x>m.x})}
    for(const [dx,dy] of [[8,0],[7,-1.6],[7,1.6],[-6,1],[-6,-1]])emit('mi-corrente',m.x,m.y,{life:.24,desenha(c,ev,now){const u=Math.sin(Math.min(1,(now-ev.start)/.24)*Math.PI);corrente(c,maos(m,s),{x:m.x+dx*s*30*u,y:m.y-30+dy*26*u})}})}},
  // O chão parte do pé dele para fora, um anel de cada vez.
  terra:{golpe({o,i,casas,e}){if(!i)e('mi-racha',o.x,o.y+5,{piso:true});xadrez(casas,i).forEach((c,k)=>e('mi-espinho',c.x,c.y+8,{bate:.04+.012*k,flip:c.x<o.x,piso:fundo(c,o)}));if(i)for(const s of lados)e('po',o.x+s*(i>1?140:84),o.y+4,{flip:s<0})}},
  machado:{golpe({o,s,e}){e('mi-machado',o.x,o.y+4,{flip:s<0,bate:0});e('mi-racha',o.x+s*52,o.y+5,{flip:s<0});e('mi-estouro',o.x+s*92,o.y+8,{flip:s<0,delay:.04})}}},
 w_medusa:{usa:['me-olhar','me-poeira','me-pedra','cai-acido','me-poca','me-nuvem','me-cauda','me-cobra','me-espinhos','me-onda','ca-acido'],
  chicote:{golpe({o,s,i,casas,e}){
    if(i){e('me-onda',o.x,o.y+4);for(const k of [30,62])e('me-espinhos',o.x+s*k,o.y+8,{flip:s<0,delay:k*.001});return}
    const y=casas[0].y;e('me-cauda',o.x+s*6,y+6,{flip:s<0,bate:0});for(const a of heroisEm(casas))e('bt-acido',0,-18,{follow:a,flip:s<0})}},
  // As poças ficam cinco segundos, com uma víbora em cada uma.
  viboras:{aviso({h,s,se,e}){const f=h.fases[0];f.alvos.forEach((q,j)=>e('cai-acido',q.x,q.y+4,{bate:f.t+j*.03,flip:(s<0)!==(j%2>0),se}))},
   golpe({f,s,e}){f.alvos.forEach((q,j)=>{e('me-poca',q.x,q.y+6,{volta:5,some:.5,surge:.2,piso:true});e('me-cobra',q.x+(j%2?10:-10),q.y+9,{volta:4.8,some:.4,surge:.2,flip:(s<0)!==(j%2>0)});e('me-nuvem',q.x,q.y+8,{volta:4.6,some:.8,surge:.5,alfa:.5})})}},
  // Raios dos olhos, uma linha sim e outra não; depois, as que ficaram livres.
  olhar:{aviso({m,h,s,se,e}){const [x,y]=fera(m).olho||[22,101];for(const f of h.fases)e('ca-acido',s*x,-y,{follow:m,flip:s<0,delay:Math.max(0,f.t-.42),se})},
   golpe({m,s,casas,cor,e}){const [ox,oy]=fera(m).olho||[22,101],ini=worldTime;for(const l of linhasDe(casas)){const q=s>0?l[l.length-1]:l[0];
    emit('me-olhar',m.x,m.y,{life:.46,desenha(c,ev,now){raioDe('me-olhar'+(cor?'%'+cor:''),c,now,ini,{x:m.x+s*ox,y:m.y-oy},{x:q.x,y:q.y-12})}});e('me-poeira',q.x-s*20,q.y+6,{delay:.08,flip:s<0,piso:fundo(q,m)});e('me-poeira',(q.x+m.x)/2,q.y+4,{delay:.05,flip:s<0,piso:true})}
    for(const a of heroisEm(casas))e('me-pedra',0,0,{follow:a,ate:.9})}}},
 w_dragon:{usa:['dr-sopro','pyro-chao','dr-coluna','dr-cauda','dr-explosao','mi-racha','pyro-meteoro','pyro-meteorito','po'],
  sopro:{aviso({m,s,h,se,e}){e('ca-fogo',s*92,-74,{follow:m,flip:s<0,delay:h.fases[0].t-.34,se})},golpe({m,o,s,i,casas,e}){
    if(!i){const a=boca(m,fera(m),s);e('dr-sopro',a.x,a.y,{...giraXY(170*s,o.y-14-a.y),volta:1.05,some:.25,surge:.1})}
    const l=xadrez(casas,i);if(i<2)l.filter((c,k)=>k%2===0).forEach(c=>e('pyro-chao',c.x,c.y+10,{volta:.6,some:.3,surge:.1,piso:true}));else l.forEach((c,k)=>e('pyro-chao',c.x,c.y+10,{delay:.02*k,volta:2.2,some:.6,surge:.2,piso:c.gy%2===0}))}},
  cauda:{golpe({o,s,e}){e('dr-cauda',o.x+s*4,o.y+6,{flip:s<0,bate:0});e('mi-racha',o.x+s*70,o.y+6,{flip:s<0,delay:.04});e('po',o.x+s*118,o.y+4,{flip:s<0,delay:.08})}},
  // Um meteoro para cada herói marcado e pedras em brasa nas outras marcas.
  brasas:{aviso({h,s,se,e}){h.fases.forEach(f=>f.alvos.forEach((q,j)=>e(j<Math.min(2,h.g.alvos.length)?'pyro-meteoro':'pyro-meteorito',q.x,q.y+6,{bate:f.t+j*.025,flip:(s<0)!==(j%3===1),se})))},
   golpe({f,e}){f.alvos.forEach((q,j)=>e('pyro-chao',q.x+(j%2?6:-6),q.y+10,{volta:f.fica.seg,some:.6,surge:.25,piso:j%2>0}))}},
  // Uma parede de fogo atravessa a sala; a linha sem fogo é a única saída.
  voo:{aviso({m,h,se,e}){for(const t of [0,.5,1])e('po',m.x,m.y+4,{delay:t,flip:t===.5});h.avisos.length&&e('ch-onda',m.x,m.y+4,{delay:h.fases[0].t-.3,se})},
   golpe({i,casas,e}){const x=(Math.min(...casas.map(c=>c.x))+Math.max(...casas.map(c=>c.x)))/2;// a coluna alta só na linha do fundo: na frente ela esconderia o herói e a linha a salvo
    for(const [k,l] of linhasDe(casas).sort((a,b)=>a[0].gy-b[0].gy).entries())!k&&i%2===0?e('dr-coluna',x,l[0].y+6,{bate:.02,flip:i%4>1,ate:1.3,piso:true}):(k+i)%2||e('pyro-chao',x+(k%2?10:-10),l[0].y+10,{volta:.95,some:.4,surge:.06,piso:k<2})}}},
 w_demon:{usa:['de-tentaculos','de-fenda','de-selo','de-chamas','de-explosao','de-buraco','de-implode','de-raio'],
  // A fenda abre em cruz; depois o Abismo transborda para os cantos.
  fenda:{golpe({o,i,s,casas,e}){
    if(!i){for(const k of lados)e('de-fenda',o.x+k*104,o.y+5,{piso:true,flip:k<0});for(const k of [-4.6,-2.4,2.4,4.6])e('de-tentaculos',o.x+k*32,o.y+6,{bate:.02+Math.abs(k)*.012,flip:k<0});for(const c of casas.filter(c=>c.gx===o.gx&&c.gy!==o.gy&&(c.gy-o.gy)%2===0))e('de-tentaculos',c.x,c.y+6,{bate:.05,flip:s<0,piso:fundo(c,o)});return}
    xadrez(casas).forEach((c,k)=>e('de-chamas',c.x,c.y+8,{delay:.01*k,volta:.85,some:.35,surge:.08,flip:c.x<o.x,piso:fundo(c,o)}));for(const k of lados)e('de-explosao',o.x+k*112,o.y+(k<0?-34:38),{bate:.05,flip:k<0,piso:k<0})}},
  buraco:{aviso({h,s,se,e}){const f=h.fases[h.fases.length-1],q=h.g.at;e('de-buraco',q.x,q.y-20,{delay:.2,volta:f.t-.35,surge:.35,some:.12,se});e('de-implode',q.x,q.y+6,{delay:f.t-.95,se});e('de-explosao',q.x,q.y+5,{bate:f.t,flip:s<0,se})},
   golpe({h,i,e}){if(i<h.fases.length-1)return;const q=h.g.at;for(const [x,y] of [[-54,-20],[56,-14],[-40,30],[46,34]])e('de-explosao',q.x+x,q.y+y,{bate:.08,flip:x<0,piso:y<0});e('ch-onda',q.x,q.y+4)}},
  // A coroa de fogo fecha em volta dele, e então o centro explode.
  coroa:{aviso({m,o,h,se,e}){e('de-selo',o.x,o.y+4,{ate:Math.min(2.3,h.dur),se,piso:true})},golpe({o,i,casas,e}){
    if(i){e('de-explosao',o.x,o.y+5,{bate:.04});for(const k of lados)e('de-tentaculos',o.x+k*46,o.y+8,{bate:.05,flip:k<0});return}
    xadrez(casas).forEach((c,k)=>e('de-chamas',c.x,c.y+8,{delay:.012*k,volta:.9,some:.35,surge:.08,flip:c.x<o.x,piso:fundo(c,o)}))}},
  // A sala racha em faixas: coluna de fogo em uma sim, outra não.
  apocalipse:{aviso({m,e}){e('de-implode',m.x,m.y,{})},golpe({o,i,casas,e}){const l=new Map();for(const c of casas)(l.get(Math.floor((c.gx+99*3)/3))||l.set(Math.floor((c.gx+99*3)/3),[]).get(Math.floor((c.gx+99*3)/3))).push(c);let k=0;
    for(const v of l.values()){const x=v.reduce((a,c)=>a+c.x,0)/v.length,ys=[...new Set(v.map(c=>c.y))].sort((a,b)=>a-b);if(!ys.length)continue;const alto=ys[Math.min(1,ys.length-1)],baixo=ys[Math.max(0,ys.length-2)];
     e('de-raio',x,(k%2?alto:baixo)+8,{bate:.02+(k%3)*.03,flip:k%2>0,piso:k%2>0});e('de-tentaculos',x+(k%2?-14:14),(k%2?baixo:alto)+8,{bate:.08+(k%2)*.04,flip:k%2===0,piso:k%2===0});k++}}}},
 // Rainha de Vorgath: tudo sai do cajado dela ou da boca do crânio, e tudo é fogo.
 w_rainha:{usa:['pyro-chao','dr-coluna','de-chamas','dr-anel','pyro-bolao','pyro-meteoro','de-explosao','ch-onda','an-cratera'],
  labareda:{aviso({m,h,se,e}){for(const t of [0,.35,.7])e('de-chamas',m.x+(t*90-32),m.y+4,{delay:t,volta:.6,some:.3,surge:.1});e('ch-onda',m.x,m.y+4,{delay:h.fases[0].t-.2,se})},
   golpe({m,o,i,casas,e}){if(!i)e('dr-anel',o.x,o.y+4,{bate:.02});for(const s of lados){const l=casas.filter(c=>(c.gx-o.gx)*s>0||c.gx===o.gx&&s>0);if(!l.length)continue;const x=l.reduce((a,c)=>a+c.x,0)/l.length,L=linhasDe(l);if(i%2===0&&L.length)e('dr-coluna',x,L.sort((a,b)=>a[0].gy-b[0].gy)[0][0].y+6,{bate:.02,flip:s<0,ate:1.2,piso:true});L.forEach((q,k)=>(k+i)%2||e('pyro-chao',x+(k%2?8:-8),q[0].y+10,{volta:.85,some:.35,surge:.06,flip:s<0,piso:q[0].y<o.y}))}}},
  // O pano abre em chamas em volta dela e depois o anel de fora fecha.
  manto:{aviso({m,h,se,e}){e('dr-anel',m.x,m.y+4,{delay:h.fases[0].t-.25,se})},golpe({o,i,casas,e}){
    if(!i){e('de-explosao',o.x,o.y+5,{bate:.03});for(const [x,y] of [[-58,-16],[60,-10],[-44,30],[48,32]])e('de-chamas',o.x+x,o.y+y,{volta:.7,some:.3,surge:.06,piso:y<0,flip:x<0});return}
    xadrez(casas).forEach((c,k)=>e(k%5?'de-chamas':'pyro-chao',c.x,c.y+8,{delay:.008*k,volta:1.1,some:.35,surge:.08,flip:c.x<o.x,piso:fundo(c,o)}))}},
  // Os crânios em chamas cruzam a sala de ponta a ponta, uma linha sim, outra não.
  cortejo:{aviso({h,se,v}){for(const [k,a] of h.avisos.entries()){const t=k?2.35:1.2;for(const l of linhasDe(a.casas)){const s=(k?-1:1)*h.g.s,p0=s>0?l[0]:l[l.length-1],p1=s>0?l[l.length-1]:l[0];v('pyro-bolao',{x:p0.x-s*20,y:p0.y-16},{x:p1.x+s*20,y:p1.y-16},.78,{delay:t-.06,se})}}},
   golpe({casas,o,e}){casas.forEach((c,k)=>k%6===2&&e('po',c.x,c.y+8,{piso:fundo(c,o)}))}},
  // Uma pedra em chamas no meio de cada quadro aceso.
  coroacao:{aviso({h,se,e}){h.fases.forEach(f=>{for(const [x,y,n] of quadros(f.casas))e('pyro-meteoro',x,y+6,{bate:f.t+(n%3)*.03,flip:n%2>0,se})})},golpe({casas,e}){for(const [x,y,n] of quadros(casas)){e('pyro-chao',x+(n%2?7:-7),y+10,{volta:.5,some:.35,surge:.06,piso:n%2>0});if(n%3===0)e('an-cratera',x,y+6,{piso:true,bate:.02})}}}},
 // [selo chefe-olho]
 q_olho:{usa:['ol-raio','ca-gelo','ol-cristal','ol-mundo','ol-onda','ol-racha','po'],
  // Fecha a pálpebra, junta luz e abre: um raio por linha, todos saindo da íris.
  encarar:{aviso({m,s,h,se,e}){const [x,y]=fera(m).olho;for(const d of [1.25,.8,.42])e('ca-gelo',s*x,-y,{follow:m,flip:s<0,delay:Math.max(0,h.fases[0].t-d),se})},
   golpe({m,s,casas,e}){const [ox,oy]=fera(m).olho,ini=worldTime;for(const [k,l] of linhasDe(casas).entries()){const q=s>0?l[l.length-1]:l[0];
     emit('ol-raio',m.x,m.y,{life:.5,desenha(c,ev,now){raioDe('ol-raio',c,now,ini,{x:m.x+s*ox,y:m.y-oy},{x:q.x,y:q.y-10})}});if(k%2===0)e('ol-racha',q.x-s*26,q.y+6,{delay:.06,flip:s<0,piso:fundo(q,m)})}e('ol-onda',m.x+s*40,m.y+4)}},
  // O ponteiro: cristais sobem no setor da vez, da casca para fora, e um pedaço de mundo cai na casa mais longe dele, sempre em cima do chão que bateu
  // e atrás dos personagens: é para lá que a frase manda ir.
  ponteiro:{golpe({o,casas,i,e}){const l=[...casas].sort((p,q)=>Math.hypot(p.x-o.x,p.y-o.y)-Math.hypot(q.x-o.x,q.y-o.y)),q=l[l.length-1];l.filter((c,k)=>k%2===0).forEach((c,k)=>e('ol-cristal',c.x,c.y+8,{bate:.03+k*.02,flip:c.x<o.x,piso:fundo(c,o)}));
   if(q&&i%3===0)e('ol-mundo',q.x,q.y+8,{bate:.05,flip:i%2>0,piso:true})}},
  placas:{golpe({o,casas,i,e}){xadrez(casas,i).filter(c=>c.gx%2===0).forEach((c,k)=>e('ol-cristal',c.x+16,c.y+10,{bate:.03+.008*k,flip:c.x<o.x,piso:fundo(c,o)}));for(const k of lados){const x=o.x+k*(i?120:64),y=o.y+(k<0?-20:26),q=[...casas].sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];if(q)e('ol-racha',q.x,q.y+8,{flip:k<0,piso:true})}if(!i)e('ol-onda',o.x,o.y+4)}}}
 // [/selo chefe-olho]
 ,d_rex:{usa:['mb-mordida','mi-racha','mi-estouro','mi-espinho','mi-fenda','an-cratera','pyro-meteorito','pyro-chao','gr-onda','ch-onda','po'],
  bote:{aviso({m,s,h,e}){e('po',m.x-s*34,m.y+4,{flip:s>0,delay:h.fases[0].t-.3})},golpe({m,s,e}){e('mb-mordida',m.x+s*88,m.y-14,{flip:s<0,bate:0});e('mi-racha',m.x+s*92,m.y+6,{flip:s<0,delay:.03,piso:true});e('po',m.x+s*54,m.y+5,{flip:s<0,delay:.05})}},
  // Sobe, cai em cima da marca e a terra corre em volta.
  pisao:{aviso({m,h,s,e}){for(const k of lados)e('po',m.x+k*22,m.y+4,{flip:k<0,delay:h.fases[0].t-.42})},golpe({f,i,casas,e}){const q=f.centro;if(!i){e('an-cratera',q.x,q.y+6,{piso:true,bate:0});e('mi-racha',q.x,q.y+5,{piso:true});for(const k of lados)e('po',q.x+k*52,q.y+8,{flip:k<0,delay:.03});return e('ch-onda',q.x,q.y+4)}
    xadrez(casas).forEach((c,k)=>e('mi-espinho',c.x,c.y+8,{bate:.03+.008*k,flip:c.x<q.x,piso:fundo(c,q)}))}},
  // O rugido empurra quem está perto e solta pedra em brasa do vulcão.
  rugido:{aviso({m,s,h,se,e}){h.fases.forEach((f,i)=>f.alvos?.forEach((q,j)=>e('pyro-meteorito',q.x,q.y+6,{bate:f.t+j*.03,flip:(s<0)!==(j%2>0),se})))},golpe({m,s,i,f,e}){if(!i){e('gr-onda',m.x+s*60,m.y+4);return e('ch-onda',m.x,m.y+4)}f.alvos.forEach((q,j)=>{if(j%2===0)e('an-cratera',q.x,q.y+6,{piso:true,bate:.02});e('pyro-chao',q.x+(j%2?6:-6),q.y+10,{volta:.7,some:.4,surge:.08,piso:j%2>0})})}},
  investida:{aviso({m,s,e}){for(const t of [0,.35,.7,1])e('po',m.x-s*40,m.y+5,{flip:s>0,delay:t})},golpe({s,casas,e}){trilha(casas,s,e)}},
  estouro:{aviso({m,s,e}){for(const t of [0,.3,.6,.9])e('po',m.x-s*40,m.y+5,{flip:s>0,delay:t})},golpe({f,casas,e}){trilha(casas,f.rumo.s,e)}}}
};
// O meio de cada quadro de 3 por 2 casas do xadrez da Coroação: [x, y, número].
const quadros=casas=>{const l=new Map();for(const c of casas){const k=Math.floor((c.gx+99)/3)+'|'+Math.floor((c.gy+98)/2);(l.get(k)||l.set(k,[]).get(k)).push(c)}return [...l.values()].filter(v=>v.length>1).map((v,n)=>[v.reduce((a,c)=>a+c.x,0)/v.length,v.reduce((a,c)=>a+c.y,0)/v.length,n])};
// Por onde o T-Rex passou correndo: terra levantada atrás dele e o baque na parede do fim.
const trilha=(casas,s,e)=>{const l=linhasDe(casas),q=[...l[Math.floor(l.length/2)]].sort((a,b)=>(a.x-b.x)*s),n=q.length;q.forEach((c,k)=>k%3||e('po',c.x,c.y+8,{flip:s<0,delay:.42*k/n,piso:k%2>0}));const f=q[n-1];e('mi-racha',f.x-s*18,f.y+6,{flip:s<0,delay:.42});for(const d of [-26,8])e('mi-espinho',f.x-s*10,f.y+d,{flip:s>0,bate:.46})};
const chefe=m=>CHEFES[m.id]?m.id:window.RP_VARIANTES?.[m.id];
function chefao(m,h,quando,se,f,i){
 const C=CHEFES[chefe(m)]?.[h.skill.type],cor=m.cfg.echo?TINTA[m.id]:undefined;
 C?.[quando]?.({m,h,g:h.g,s:h.s,o:h.o,at:h.at,se,f,i,casas:f?.casas||[],cor,e:(n,x,y,o)=>toca(n,x,y,{cor,...o}),v:(n,a,b,t,o)=>voa(n,a,b,t,{cor,...o})})
}
// Setas no chão, do lado do empurrão ou do puxão. `para` 1 afasta do centro, -1 traz para ele.
function setas(m,h,se){
 const q=h.setas;if(!q)return;const o=q.centro||h.o,[a,b]=q.para>0?['#8fe6ff','#eefcff']:['#ffb03a','#fff0b8'],casas=new Set(h.cells.map(c=>c.gx+','+c.gy));
 emit('setas',o.x,o.y,{life:q.t,piso:true,se,desenha(c,ev,now){const u=(now-ev.start)/q.t,anda=((now*3.4*q.para)%3+3)%3;c.globalAlpha=Math.min(1,u*4)*.95;
  for(let y=-2;y<=2;y+=1)for(let k=-q.raio;k<=q.raio;k+=3)for(const s of lados){const d=Math.abs(k)+anda;if(d<1.4||d>q.raio)continue;const X=o.x+s*d*32,Y=o.y+y*32;if(Math.sign(k||1)!==1||!casas.has(Math.floor(X/32)+','+Math.floor(Y/32)))continue;
   const r=s*q.para;for(const w of [0,1])for(let j=-4;j<=4;j++){c.fillStyle=w?Math.abs(j)<2?b:a:'#0d0c14';const px=Math.round((X-r*Math.abs(j)*2)/2)*2,py=Math.round((Y+j*2)/2)*2;w?c.fillRect(px,py,4,2):c.fillRect(px-2,py-2,8,6)}}
  c.globalAlpha=1}})
}
