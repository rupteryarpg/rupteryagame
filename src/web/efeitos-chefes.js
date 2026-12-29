// ───────────── Chefes ─────────────
// A cena de cada golpe de chefes-golpes.js. `aviso` toca quando o golpe começa (o que cai do céu já vem caindo e bate na hora do dano) e
// `golpe` toca em cada parte que bate. Nos Ecos a mesma cena muda de cor (TINTA).
// x: {m, h, g, s: lado, o: de onde sai, at: alvo marcado, se: ainda vale?, e: toca, v: manda voando, f: a parte, i: o número dela, casas: as dela}
const TINTA={w_gryphon:'gelo',w_rider:'raio',w_minotaur:'agua',w_medusa:'ambar',w_dragon:'gelo',w_demon:'azulada'};
const TOM_CHEFE={d_rex:'fire',q_fera:'ice',q_gosma:'slash',q_tirano:'gold',cp_sineiro:'gold',ea_mordran:'ice',nx_baltor:'slash','eco-w_gryphon':'ice','eco-w_rider':'ice','eco-w_minotaur':'ice','eco-w_medusa':'gold','eco-w_dragon':'ice','eco-w_demon':'ice'};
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
  placas:{golpe({o,casas,i,e}){xadrez(casas,i).filter(c=>c.gx%2===0).forEach((c,k)=>e('ol-cristal',c.x+16,c.y+10,{bate:.03+.008*k,flip:c.x<o.x,piso:fundo(c,o)}));for(const k of lados){const x=o.x+k*(i?120:64),y=o.y+(k<0?-20:26),q=[...casas].sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];if(q)e('ol-racha',q.x,q.y+8,{flip:k<0,piso:true})}if(!i)e('ol-onda',o.x,o.y+4)}}},
 // [/selo chefe-olho]
 // [selo cenas-10-ao-50]
 // Os chefes do dono: as folhas 'qx-' são as do pacote dele (efeitos-quests.js), no tamanho nativo. O que é magia sai da mão, da boca ou da arma (naMao).
 q_gosma:{usa:['qx-acid-glob-flight','qx-acid-glob-impact','qx-acid-pool-bubble','qx-gush','qx-puddle','qx-slime-splat','qx-landing-dust'],
  // Cada globo sai da cara dele em arco e chega na hora do dano; a poça fica borbulhando no lugar.
  cuspe:{aviso({m,h,se}){for(const f of h.fases)f.globos.forEach((q,j)=>arco('qx-acid-glob-flight',m,'olhos',q,.45,{delay:f.t-.45,alto:58,se,k:j}))},
   golpe({f,e}){f.globos.forEach((q,j)=>{e('qx-acid-glob-impact',q.x,q.y+8);respingo(q,VERDE,12);for(const [x,y] of [[-18,-10],[20,4],[-6,16]])e('qx-acid-pool-bubble',q.x+x,q.y+y+6,{volta:f.fica.seg,some:.6,surge:.15,piso:true,flip:(x+j)%2>0})})}},
  salto:{aviso({m,h,e,se}){e('qx-landing-dust',m.x,m.y+4,{delay:h.viaja[0].t,se})},
   golpe({f,g,e}){const q=g.at;
    if(f.onde===undefined){e('qx-puddle',q.x,q.y+10);e('qx-slime-splat',q.x-34,q.y+10);e('qx-slime-splat',q.x+34,q.y+10,{flip:true});respingo(q,VERDE,20);for(const [x,y] of [[-34,-8],[30,-12],[-16,14],[38,12],[2,-2]])e('qx-acid-pool-bubble',q.x+x,q.y+y+6,{volta:f.fica.seg,some:.6,surge:.15,piso:true,flip:x>0})}
    if(f.onde===0)for(const s of lados)for(const y of [-28,2,32])emit('qx-gush',q.x+s*70,q.y+y+6,{to:{x:q.x+s*270,y:q.y+y+6},duration:.6,life:.7,vel:1.5,some:.15,flip:s<0,piso:y<0})}},
  // A onda nasce na beirada e corre para o meio, uma faixa por vez.
  enchente:{aviso({m,h,e,se}){e('qx-puddle',m.x,m.y+8,{delay:.95,se});e('qx-landing-dust',m.x,m.y+4,{delay:.95,se})},
   golpe({o,casas,i,f,e}){for(const [k,l] of linhasDe(casas).entries())for(const s of lados){const v=l.filter(c=>Math.sign(c.x-o.x)===s);if(!v.length)continue;const a=s>0?v[v.length-1]:v[0],b=s>0?v[0]:v[v.length-1];if((k+i)%2===0)emit('qx-gush',a.x,a.y+10,{to:{x:b.x,y:b.y+10},duration:.5,life:.62,vel:1.6,some:.12,flip:s>0,piso:fundo(a,o)});else{const c=v[Math.floor(v.length/2)];e('qx-acid-pool-bubble',c.x,c.y+8,{volta:f.fica.seg,some:.6,surge:.2,piso:true,flip:k%4>1})}}}}},
 q_colosso:{usa:['qx-ground-uppercut-wave','qx-fogo','qx-lava-burst','qx-forge-sparks','qx-ground-slam','qx-overcharge-aura','qx-light','qx-shine','qx-cyan','qx-soul','qx-shatter','pyro-chao','mi-racha'],
  // O punho raspa o chão e a brasa corre pela faixa; onde ela passou, o chão fica aceso.
  martelo:{aviso({m,h,se}){for(const t of [1.14,2.19])tocaEm('qx-ground-uppercut-wave',m,'punho',{delay:t-.1,se,dy:26})},
   golpe({m,o,s,f,casas,e}){const y=f.faixa*32+16;if(!f.trecho){const x0=o.x+s*44,x1=o.x+s*12.5*32;for(const d of [-26,8])emit('qx-fogo',x0,y+d,{to:{x:x1,y:y+d},duration:.38,life:.42,flip:s<0,piso:d<0});e('qx-forge-sparks',x0,o.y+4,{flip:s<0})}
    linhasDe(casas).forEach((l,k)=>l.forEach((c,j)=>{if((j+k+f.trecho)%3===0)e('qx-lava-burst',c.x,c.y+10,{bate:.02*k,flip:s<0,piso:fundo(c,o)});if((j+k)%2===0)e('pyro-chao',c.x+(k%2?7:-5),c.y+10,{delay:.08,volta:f.fica.seg,some:.6,surge:.2,piso:true,flip:j%4>1})}))}},
  // O raio sai do peito, um por linha da faixa.
  nucleo:{aviso({m,h,se}){tocaEm('qx-overcharge-aura',m,'nucleo',{delay:.3,volta:h.fases.at(-1).t+.1,some:.3,surge:.4,se,dy:6});for(const f of h.fases)for(const d of [.5,.22])tocaEm('qx-shine',m,'nucleo',{delay:f.t-d,se})},
   golpe({m,s,casas,e}){const ini=worldTime;linhasDe(casas).forEach((l,k)=>{const q=s>0?l[l.length-1]:l[0];emit('qx-light',m.x,m.y,{life:.4,desenha(c,ev,now){raioDe('qx-light',c,now,ini,naMao(m,'nucleo'),{x:q.x,y:q.y-10})}});e(k%2?'qx-shine':'qx-cyan',q.x-s*10,q.y-8,{delay:.08,flip:s<0});const w=l[Math.floor(l.length/2)];e('qx-shine',w.x,w.y-6,{delay:.05})});for(const a of heroisEm(casas))respingo(a,CIANO,14)}},
  tremor:{golpe({m,o,casas,e}){e('qx-ground-slam',m.x,m.y+6);e('mi-racha',o.x,o.y+5,{piso:true});for(const k of lados)e('mi-racha',o.x+k*150,o.y+(k<0?-30:34),{piso:true,flip:k<0});xadrez(casas).filter((c,k)=>k%5===0).forEach((c,k)=>e('qx-lava-burst',c.x,c.y+9,{bate:.02+.012*k,flip:c.x<o.x,piso:fundo(c,o)}))}}},
 q_maestro:{usa:['qx-music-notes','qx-music','qx-bang','qx-rings','qx-pull','qx-spectral-chains','qx-shadow-spikes','qx-shadow-burst','qx-gloom','qx-void-implosion','ma-luz','ma-nota'],
  // Três batidas da batuta: de cada uma saem as notas que tomam as linhas; a linha livre fica muda.
  pauta:{aviso({m,h,se,o}){for(const f of h.fases){tocaEm('qx-gloom',m,'batuta',{delay:Math.max(0,f.t-.5),se});linhasDe(f.casas).forEach((l,k)=>{const q=l[Math.floor(l.length*((k*3+f.batida)%4+.5)/4)];arco(k%2?'qx-music':'qx-music-notes',m,'batuta',{x:q.x,y:q.y+4},.42,{delay:f.t-.42,alto:k%2?34:-10,se,k})})}},
   golpe({casas,i,e}){for(const [k,l] of linhasDe(casas).entries())l.forEach((c,j)=>{if((j+k*2+i)%5===0)e(j%2?'qx-rings':'qx-bang',c.x,c.y-4,{delay:.004*j,flip:j%4>1});else if((j+k*2+i)%5===2)e(j%2?'qx-music':'qx-music-notes',c.x,c.y+4,{delay:.02+.004*j})})}},
  // A batuta puxa as correntes para cada herói; o acorde final levanta as estacas em volta de onde elas prenderam.
  compasso:{aviso({m,h,se}){const [a,b]=h.fases;tocaEm('qx-gloom',m,'batuta',{delay:a.t-.55,se});for(const q of a.alvos)cometa(()=>naMao(m,'batuta'),{x:q.x,y:q.y-14},.34,ROSA,{delay:a.t-.36,arco:22,se});tocaEm('qx-gloom',m,'batuta',{delay:b.t-.5,se})},
   golpe({f,i,o,e}){for(const q of f.alvos){if(!i){e('qx-pull',q.x,q.y+8,{piso:true});e('qx-spectral-chains',q.x,q.y-14,{volta:1.1,some:.25});continue}
     e('qx-shadow-burst',q.x,q.y-14,{delay:.05});for(const [x,y] of [[0,-62],[-60,-24],[58,-28],[0,10],[-62,36],[60,34],[0,74]])e('qx-shadow-spikes',q.x+x,q.y+y+8,{bate:.02+Math.abs(x+y)*.0006,flip:x<0,piso:y<0})}}},
  holofote:{aviso({m,h,se,e}){for(const f of h.fases){e('ma-luz',f.luz.x,f.luz.y+6,{delay:f.de||0,volta:f.t-(f.de||0)+.35,some:.3,surge:.25,se});tocaEm('qx-gloom',m,'batuta',{delay:f.t-.5,se})}},
   golpe({casas,o,e}){for(const [k,l] of linhasDe(casas).entries())if(k%2===0)for(let j=(k%4)+1;j<l.length;j+=5)e('qx-shadow-spikes',l[j].x,l[j].y+8,{bate:.02+.01*(j%4),flip:j%2>0,piso:fundo(l[j],o)})}}},
 q_campeao:{usa:['qx-blades','qx-metal-clang','qx-dash-dust','qx-skid-dust','qx-rush','qx-seal','qx-divine-beam','qx-holy-sword-fall','qx-ground-slam','cp-anel','cp-corte'],
  trinca:{aviso({m,h,s,se,e}){h.viaja.forEach(v=>tocaEm('qx-dash-dust',m,null,{delay:v.t,se,dy:4}))},
   golpe({f,s,e,i}){const c=f.centro,y=f.corte*26;e('cp-corte',c.x+s*20,c.y+4+y*.6,{flip:s<0,bate:.02});e('qx-blades',c.x+s*64,c.y-8+y,{flip:s<0});e('qx-blades',c.x+s*110,c.y+y*1.3,{flip:s<0,delay:.04});e('qx-metal-clang',c.x+s*120,c.y-6+y*1.3,{flip:s<0,delay:.03});e('qx-skid-dust',c.x+s*60,c.y+6,{flip:s<0});if(i===2){e('qx-ground-slam',c.x+s*72,c.y+8);respingo({x:c.x+s*72,y:c.y},CIANO,16)}}},
  // Três faixas do chão acendem em ordem, e as espadas caem na mesma ordem.
  juizo:{aviso({m,h,se,e}){for(const f of h.fases){const X=f.faixa*32+16,ys=[...new Set(f.casas.map(c=>c.y))].sort((a,b)=>a-b);tocaEm('qx-shine',m,'ponta',{delay:f.de,se});ys.forEach((y,k)=>{if(k%3!==1)return;for(const d of [-48,48])e('qx-seal',X+d*(k%2?1:.35),y+8,{delay:f.de,ate:.9,se,piso:true})});ys.forEach((y,k)=>{const d=[-54,38,-14,60,-36,14,48][k%7];e('qx-divine-beam',X+d,y+8,{bate:f.t-.04+.02*(k%4),se});e('qx-holy-sword-fall',X+d,y+9,{bate:f.t+.02*(k%4),se})})}},
   golpe({casas,e}){for(const a of heroisEm(casas))respingo(a,OURO,16)}},
  duelo:{aviso({m,g,h,se,e}){e('cp-anel',g.at.x,g.at.y+5,{delay:h.fases[0].t-.75,se,piso:true});tocaEm('qx-shine',m,'ponta',{delay:.75,se});tocaEm('qx-dash-dust',m,null,{delay:h.viaja[0].t,se,dy:4})},
   golpe({g,i,casas,o,s,e}){if(i){e('qx-ground-slam',g.at.x,g.at.y+8);e('qx-blades',g.at.x+s*10,g.at.y-10,{flip:s<0});e('qx-metal-clang',g.at.x,g.at.y-6);respingo(g.at,CIANO,20);return}xadrez(casas).filter((c,k)=>k%4===0).forEach((c,k)=>e(k%2?'qx-skid-dust':'qx-metal-clang',c.x,c.y+4,{delay:.006*k,flip:c.x<g.at.x,piso:fundo(c,o)}))}}},
 q_leviata:{usa:['qx-water-cast','qx-water-whip','qx-tidal-wave','qx-water-dive-splash','qx-water-splash','qx-whirlpool','qx-twirl','qx-water-geyser','qx-ripple','lv-anel'],
  // A boca solta a onda, que corre a metade marcada de ponta a ponta.
  mare:{aviso({m,h,se}){for(const f of h.fases){tocaEm('qx-water-cast',m,'boca',{delay:Math.max(0,f.t-.62),se});tocaEm('qx-water-whip',m,'boca',{delay:f.t-.3,se,dy:6})}},
   golpe({o,s,casas,i,e}){for(const [k,l] of linhasDe(casas).entries()){const v=i%2?-s:s,a=v>0?l[0]:l[l.length-1],b=v>0?l[l.length-1]:l[0],n=Math.abs(b.x-a.x);for(const d of [0,.25,.5,.75])emit('qx-tidal-wave',a.x+(b.x-a.x)*(d+(k%2)*.12),a.y+11,{to:{x:a.x+(b.x-a.x)*Math.min(1,d+.36+(k%2)*.12),y:a.y+11},duration:.6,life:.72,fase:3,some:.18,flip:v<0,piso:fundo(a,o)});for(let j=1+k%3*2;j<l.length;j+=8)e(j%4?'qx-water-dive-splash':'qx-water-splash',l[j].x,l[j].y+9,{delay:.05+.01*j,flip:j%2>0,piso:fundo(l[j],o)})}}},
  // A isca joga a luz no chão, o redemoinho abre ali e sai andando; de cada parada sobe um jato.
  abismo:{aviso({m,h,se}){const J=h.fases.filter(f=>f.jato!==undefined),a=J[0].centro;cometa(()=>naMao(m,'isca'),{x:a.x,y:a.y+4},.4,OURO,{delay:.12,arco:10,se,raio:5});tocaEm('qx-shine',m,'isca',{delay:.05,se});
    for(const [n,z,y] of [['qx-whirlpool',0,0],['qx-twirl',26,-9],['qx-whirlpool',-28,-7],['qx-twirl',-14,12],['qx-whirlpool',18,11]])emit(n,a.x,a.y,{delay:.5,life:J.at(-1).t-.1,volta:1,surge:.3,some:.3,piso:true,se,onde:()=>{const t=worldTime-h.from,k=J.findIndex(f=>t<f.t),i=k<0?J.length-1:k,p=J[Math.max(0,i-1)],q=J[i],u=i?Math.min(1,Math.max(0,(t-p.t)/.5)):1;return [p.centro.x+(q.centro.x-p.centro.x)*u+z,p.centro.y+8+y]}})},
   golpe({f,e}){if(f.jato===undefined)return;const q=f.centro;e('qx-water-geyser',q.x,q.y+8,{bate:0});for(const [x,y] of [[-40,-10],[42,4],[-14,20]])e('qx-water-geyser',q.x+x,q.y+y+8,{bate:.05,flip:x<0,piso:y<0});e('qx-water-splash',q.x,q.y+12);e('qx-ripple',q.x,q.y+8,{piso:true});respingo(q,AGUA,20)}},
  aneis:{aviso({m,h,se}){for(const f of h.fases)tocaEm('qx-water-cast',m,'isca',{delay:Math.max(0,f.t-.6),se})},golpe({o,casas,i,e}){e('lv-anel',o.x,o.y+5,{alfa:.8});xadrez(casas,i).filter((c,k)=>k%3!==1).forEach((c,k)=>e(k%3?'qx-water-dive-splash':'qx-water-geyser',c.x,c.y+8,{bate:.03+.006*k,flip:c.x<o.x,piso:fundo(c,o)}))}}},
 q_fera:{usa:['qx-sun','qx-moon','qx-landing-dust','qx-dash-dust','qx-fera-gold','qx-fera-silver','qx-stars','fe-prata','fe-brasa','fe-chama','fe-eclipse'],
  // Cada salto termina em dois cortes: o do sol e o da lua.
  cacada:{aviso({m,h,se}){h.viaja.forEach(v=>tocaEm('qx-dash-dust',m,null,{delay:v.t,se,dy:4}))},golpe({f,s,m,e}){const q=f.centro,k=m.flip?-1:1;e('qx-landing-dust',q.x,q.y+6,{piso:true});e('qx-sun',q.x+k*30,q.y-22,{flip:k<0});e('qx-sun',q.x-k*22,q.y-2,{flip:k>0,delay:.05});e('qx-moon',q.x+k*36,q.y-8,{flip:k>0,delay:.15});e('qx-moon',q.x-k*10,q.y-26,{flip:k<0,delay:.18});respingo(q,OURO,8);respingo(q,PRATA,8)}},
  // As caudas soltam as duas luas; delas saltam a fera de ouro e a de prata, uma de cada lado, até a beira de onde as luas se cruzam.
  eclipse:{aviso({m,h,se,e}){const [f0,f1]=[h.fases.find(f=>!f.lua),h.fases.find(f=>f.lua)],f=f0||f1,[a,b]=f.luas;e('fe-eclipse',(a.x+b.x)/2,a.y-128,{delay:.3,volta:2.3,some:.3,surge:.5,se});
    for(const [q,n,cor,s] of [[f0,'ouro',OURO,1],[f1,'prata',PRATA,-1]]){if(!q)continue;const c=q.casas.reduce((v,w)=>w.x*s<v.x*s?w:v),x0=c.x-s*20,x1=f.meio.x-s*70,y=f.meio.y+(s>0?-10:22);tocaEm('qx-shine',m,n,{delay:q.t-1.2,se});cometa(()=>naMao(m,n),{x:x0,y:y-60},.45,cor,{delay:q.t-1.15,arco:40,se,raio:6});fantasma('fera-'+(s>0?'gold':'silver'),x0,x1,y,.55,{delay:q.t-.55,se})}},
   golpe({f,casas,o,e}){const p=!f.lua;e(p?'qx-sun':'qx-moon',f.meio.x+(p?-1:1)*70,f.meio.y-14,{flip:!p});casas.filter(c=>(c.gx*3+c.gy*5)%7===0).forEach((c,k)=>e(p?'fe-brasa':'fe-prata',c.x,c.y+8,{bate:.02+(k%4)*.02,flip:k%2>0,piso:true}))}},
  rasgo:{golpe({g,f,casas,o,e}){const q=g.at;casas.filter(c=>(c.gx+c.gy)%2===0||f.forma==='x').forEach((c,k)=>e('fe-chama',c.x,c.y+8,{delay:.012*k,volta:.9,some:.4,surge:.08,flip:c.x<q.x,piso:fundo(c,o),...(f.forma==='x'?{cor:'gelo'}:{})}));const n=f.forma==='x'?'qx-moon':'qx-sun';for(const k of lados){e(n,q.x+k*26,q.y-14,{flip:k<0});e(n,q.x+k*52,q.y+4,{flip:k>0,delay:.06})}}}}
 // [/selo cenas-10-ao-50]
 // [selo cenas-15]
 ,q_tirano:{usa:['qx-thud','qx-forge-sparks','qx-dash-dust','qx-skid-dust','qx-rush','qx-boss-roar-wave','qx-fissure','qx-earth-spike','qx-ground-slam','qx-landing-dust','qx-rock-shatter'],
  // O soco vai na frente e o chão estoura no fim da faixa, onde ela abre.
  direto:{aviso({m,h,se}){tocaEm('qx-dash-dust',m,null,{delay:h.viaja[0].t,se,dy:4});tocaEm('qx-rush',m,null,{delay:h.viaja[0].t+.04,se,dy:-34})},
   golpe({m,s,o,casas,e}){const a=naMao(m,'punho');e('qx-thud',a.x,a.y,{flip:s<0});e('qx-forge-sparks',a.x+s*14,a.y+12,{flip:s<0});e('qx-skid-dust',m.x+s*30,m.y+6,{flip:s<0});e('qx-boss-roar-wave',a.x+s*40,m.y+2);
    casas.filter(c=>(c.x-o.x)*s>4.5*32&&(c.gx+c.gy*2)%4===0).forEach((c,k)=>e(k%3?'qx-rock-shatter':'qx-skid-dust',c.x,c.y+9,{delay:.04+Math.abs(c.x-o.x)*.0004,flip:k%2>0,piso:fundo(c,o)}));for(const c of heroisEm(casas))respingo(c,OURO,12)}},
  // Os dois punhos racham o chão para a frente; depois a pedra sobe dos lados da fenda.
  fratura:{aviso({m,h,se}){tocaEm('qx-boss-roar-wave',m,null,{delay:.55,se,dy:-8,dx:20});for(const t of [1.15,2.7])tocaEm('qx-ground-slam',m,'punho',{delay:t,se,dy:12})},
   golpe({m,o,s,f,g,casas,e}){const y=g.at.y;if(f.dentro){for(const [k,l] of linhasDe(casas).entries())for(let j=1+k%3;j<l.length;j+=4)e('qx-earth-spike',l[j].x,l[j].y+9,{bate:.03+.012*j,flip:j%2>0,piso:fundo(l[j],o)});return}
    const x=o.x+s*(f.trecho*96+14);e('qx-fissure',x,y+8,{flip:s<0,piso:true});e('qx-earth-spike',x+s*46,y+10,{bate:.05,flip:f.trecho%2>0});e('qx-landing-dust',x+s*40,y+22,{delay:.06,flip:s<0})}},
  // Os punhos chamam os raptores; eles atravessam a sala correndo, fila por fila, e a poeira fica atrás.
  debandada:{aviso({m,s,h,se,e}){for(const t of [.8,2.05]){tocaEm('qx-ground-slam',m,'punho',{delay:t,se,dy:12});tocaEm('qx-boss-roar-wave',m,null,{delay:t,se,dy:0})}h.fases.filter(f=>f.bando).forEach(f=>e('qx-landing-dust',f.bando.de*32+16,f.casas[0].y+6,{delay:Math.max(0,f.t-.5),flip:f.bando.s<0,se}))},
   golpe({f,i,casas,o,e}){if(f.bando)correria(f.bando,o);const c=casas[(i*5)%casas.length];if(c&&i%2===0)e('qx-dash-dust',c.x,c.y+6,{flip:i%4>0,piso:fundo(c,o)})}}}
 // [/selo cenas-15]
 // [selo cenas-dungeons]
 // Os chefes das três dungeons. Base pixelfx, nas cores de cada um; o sino que cai, o pêndulo e a âncora são a própria arte do dono.
 ,cp_sineiro:{usa:['ca-luz','ol-onda%ambar','mi-racha','po','bt-ouro','bt-luz','aco-golpe','mi-estouro','qx-metal-clang'],
  dobre:{aviso({m,h,s,se}){for(const t of [.35,.8,1.18])toca('ca-luz',s*34,-24,{follow:m,flip:s<0,delay:t,se})},
   golpe({m,o,s,f,casas,e}){if(!f.eco){e('aco-golpe',m.x+s*46,m.y+2,{flip:s<0});e('mi-racha',m.x+s*46,m.y+6,{piso:true});e('ol-onda%ambar',m.x+s*30,m.y+4,{piso:true})
     for(const j of [0,.13,.26])ondaDeSom(o.x+s*20,o.y-8,s,9*32,.62,j)}casas.filter(c=>(c.gx*2+c.gy)%5===0).forEach((c,k)=>e(k%2?'bt-ouro':'bt-luz',c.x,c.y+8,{delay:.01*k,flip:s<0}))}},
  sinos:{aviso({h,se,e}){const [a,b]=h.fases;a.sinos.forEach((q,j)=>{sinoQueCai(q,a.t,b?b.t:a.t+.5,j,se);e('po',q.x,q.y+4,{delay:a.t,flip:j%2>0,se})})},
   golpe({f,i,casas,o,e}){f.sinos.forEach((q,j)=>{if(!i){e('mi-racha',q.x,q.y+6,{piso:true});e('aco-golpe',q.x,q.y+4,{flip:j%2>0});return}e('ol-onda%ambar',q.x,q.y+5,{piso:true});e('ca-luz',q.x-15,q.y+2)});if(i)casas.filter(c=>(c.gx+c.gy*3)%7===0).forEach((c,k)=>e(k%2?'bt-ouro':'bt-luz',c.x,c.y+8,{delay:.004*k,flip:k%4>1}))}},
  pendulo:{aviso({h,se}){for(const k of [0,1]){const l=h.fases.filter(f=>f.metade===k);if(!l.length)continue;const xs=l.flatMap(f=>f.casas.map(c=>c.x)),a=Math.min(...xs)-24,b=Math.max(...xs)+24,s=l[0].rumo;l[0].linhas.forEach((gy,j)=>j%2===0&&penduloDe(s>0?a:b,s>0?b:a,gy*32+20,l[0].t,l.at(-1).t+.1,se))}},
   golpe({casas,f,o,e}){for(const [k,l] of linhasDe(casas).entries()){const c=l[Math.floor(l.length/2)];if(k%2===0)e('po',c.x,c.y+9,{flip:f.rumo>0,piso:fundo(c,o)});else e('bt-ouro',c.x,c.y+6,{flip:f.rumo<0})}}}},
 ea_mordran:{usa:['ca-gelo','qx-water-geyser','qx-water-splash','qx-water-dive-splash','qx-tidal-wave','qx-ripple','qx-water-cast','me-poca%agua','lv-anel','mi-racha','po'],
  diluvio:{aviso({m,h,s,se,e}){h.fases.forEach((f,i)=>{toca('ca-gelo',s*42,-24,{follow:m,flip:s<0,delay:Math.max(0,f.t-.45),se});f.alvos.forEach(q=>e('qx-ripple',q.x,q.y+6,{delay:f.t-.75,piso:true,se}))})},
   golpe({f,e}){f.alvos.forEach((q,j)=>{e('qx-water-geyser',q.x,q.y+8,{bate:0,flip:j%2>0});const n=[3,5,7][f.onde];for(let k=0;k<n;k++){const a=k/n*Math.PI*2+.4,x=q.x+Math.cos(a)*f.raio*24,y=q.y+Math.sin(a)*f.raio*18;e(k%2?'qx-water-geyser':'qx-water-dive-splash',x,y+8,{bate:.05,flip:k%2>0,piso:y<q.y})}for(const [x,y] of [[0,2],[-24,12],[26,-6]].slice(0,1+f.onde))e('me-poca%agua',q.x+x,q.y+y+6,{volta:f.fica.seg,some:.5,surge:.2,piso:true});respingo(q,AGUA,12+f.onde*4)})}},
  arrasto:{aviso({m,h,s,se}){const [a,b]=h.fases;ancoraDe(m,s,a.ponta,a.t,b.t,se)},
   golpe({m,o,s,i,f,casas,e}){const q=f.ponta;if(!i){e('mi-racha',q.x,q.y+6,{piso:true,flip:s<0});e('qx-water-splash',q.x,q.y+8,{flip:s<0});casas.forEach((c,k)=>k%3===1&&e('po',c.x,c.y+8,{flip:s<0,delay:.012*k}));return}
    for(const [k,l] of linhasDe(casas).entries()){const a=s>0?l[l.length-1]:l[0],b=s>0?l[0]:l[l.length-1];emit('qx-tidal-wave',a.x,a.y+11,{to:{x:b.x,y:b.y+11},duration:.5,life:.6,fase:3,some:.18,flip:s>0,piso:fundo(a,o)});const c=l[Math.floor(l.length/2)];e('qx-water-dive-splash',c.x+k*12,c.y+9,{delay:.08,flip:k%2>0})}}},
  ressaca:{aviso({m,h,s,se}){for(const f of h.fases)toca('ca-gelo',s*42,-24,{follow:m,flip:s<0,delay:Math.max(0,f.t-.5),se})},
   golpe({o,casas,i,g,e}){const k=g.par?1:-1;if(!i)e('lv-anel',o.x,o.y+5,{alfa:.7});for(const l of linhasDe(casas))l.forEach((c,j)=>{if((j+c.gy+i)%4===0)emit('qx-tidal-wave',c.x-k*18,c.y+11,{to:{x:c.x+k*30,y:c.y+11},duration:.42,life:.54,fase:3,some:.16,flip:k<0,piso:fundo(c,o)});else if((j+c.gy+i)%4===2)e(j%3?'qx-water-dive-splash':'qx-water-geyser',c.x,c.y+9,{bate:.03+.004*j,flip:j%2>0,piso:fundo(c,o)})})}}},
 nx_baltor:{usa:['ca-acido','qx-acid-glob-flight','qx-acid-glob-impact','qx-acid-pool-bubble','cai-acido','me-nuvem','mb-mordida-acida','mi-racha','po','qx-landing-dust'],
  regurgito:{aviso({m,h,s,se}){for(const t of [.7,1.15])toca('ca-acido',s*10,-42,{follow:m,flip:s<0,delay:t,se});h.fases.forEach((f,j)=>{const l=[...f.casas].sort((a,b)=>Math.hypot(b.x-h.o.x,b.y-h.o.y)-Math.hypot(a.x-h.o.x,a.y-h.o.y));[0,.22,.45,.68,.9].forEach((q,k)=>{const c=l[Math.floor(q*l.length)];if(c)arco('qx-acid-glob-flight',m,'boca',{x:c.x,y:c.y+4},.36-.02*k,{delay:f.t-.34+.03*k,alto:58-9*k,se,k:j*5+k})})})},
   golpe({f,casas,o,e}){xadrez(casas,f.jato).filter((c,k)=>k%3===0).forEach((c,k)=>{e(k%2?'qx-acid-glob-impact':'cai-acido',c.x,c.y+8,{bate:.02+.012*k,flip:c.x<o.x,piso:fundo(c,o)});e('qx-acid-pool-bubble',c.x+(k%2?10:-8),c.y+9,{delay:.1,volta:f.fica.seg,some:.6,surge:.15,piso:true,flip:k%2>0})})}},
  bolhas:{aviso({m,h,s,se,e}){toca('ca-acido',s*10,-42,{follow:m,flip:s<0,delay:.5,se});for(const f of h.fases)f.bolhas.forEach((q,j)=>{for(const [x,y] of [[0,0],[-9,5],[10,3]])e('qx-acid-pool-bubble',q.x+x,q.y+y+6,{delay:(f.de||0)+.05*j,volta:f.t-(f.de||0)-.05*j,surge:.2,some:.08,se,flip:x<0})})},
   golpe({f,e}){f.bolhas.forEach((q,j)=>{e('cai-acido',q.x,q.y+8,{bate:0,flip:j%2>0});respingo(q,VERDE,16);for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]])for(const d of x?[1.4,3]:[1.5,2.8]){const X=q.x+x*d*32,Y=q.y+y*d*32;if(f.casas.some(c=>Math.abs(c.x-X)<=16&&Math.abs(c.y-Y)<=16))e(d>2?'qx-acid-pool-bubble':'qx-acid-glob-impact',X,Y+8,{delay:.03*d,flip:x<0,piso:y<0})}e('me-nuvem',q.x,q.y+8,{delay:.05,volta:.9,some:.5,surge:.2,alfa:.5})})}},
  fome:{aviso({m,h,se}){h.viaja.forEach(v=>{let x;toca('po',0,0,{delay:v.t,se,onde:()=>{x??=[m.x,m.y+4];return x}})})},
   golpe({f,s,m,e}){const q=f.centro,k=m.flip?-1:1,n=1+f.mordida;for(let j=0;j<n;j++)e('mb-mordida-acida',q.x+k*(26+j*22),q.y-18+(j%2?14:0),{bate:.02+j*.03,flip:k<0});e('mi-racha',q.x+k*20,q.y+6,{piso:true,flip:k<0});e('qx-landing-dust',q.x,q.y+6,{piso:true});if(n>1)for(const t of lados)e('po',q.x+t*f.raio*28,q.y+8,{flip:t<0});respingo({x:q.x+k*30,y:q.y},VERDE,8+f.mordida*6)}}}
 // [/selo cenas-dungeons]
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
// [selo mao-10-ao-50]
// Os chefes do dono trazem o ponto da mão, da boca e da arma em cada quadro (sprites-quests.js, pontos): a magia sai dali, mesmo com o braço no ar.
const VERDE=['#e2ffc2','#8df04f','#3fae38','#1c5a26'],CIANO=['#eaffff','#7dffff','#2fc7dc','#176a86'],OURO=['#fff7cf','#ffd968','#f09a2c','#9c4a16'],PRATA=['#f4fbff','#a8dcff','#5c9ae8','#2f4f9c'],ROSA=['#ffe6f4','#ff8bbd','#c13a8a','#5b1c5c'],AGUA=['#f0ffff','#9be8ff','#3fa8e8','#1f5aa8'];
const naMao=(m,nome)=>{const q=nome&&RPBestiary.ponto(m,nome),s=m.flip?-1:1;return q?{x:m.x+s*q[0],y:m.y-q[1]}:nome?boca(m,fera(m),s):{x:m.x,y:m.y}};
// Efeito preso na mão (ou no pé, sem nome) enquanto toca.
const tocaEm=(nome,m,ponto,{dx=0,dy=0,...o}={})=>{let s=0;toca(nome,m.x,m.y,{flip:m.flip,...o,onde:()=>{const q=naMao(m,ponto);s||=m.flip?-1:1;return [q.x+dx*s,q.y+dy]}})};
// Rastro de luz de um ponto a outro, em pontos de pixel que diminuem para trás.
function cometa(de,ate,t,cores,{arco=0,raio=4,...o}={}){let a=null;emit('cometa',ate.x,ate.y,{life:t+.14,...o,desenha(c,ev,now){a??=de();const k=(now-ev.start)/t;
 for(let i=13;i>=0;i--){const u=k-i*.03;if(u<0||u>1)continue;const r=Math.max(1,Math.round(raio*(1-i/14))),x=Math.round(a.x+(ate.x-a.x)*u),y=Math.round(a.y+(ate.y-a.y)*u-Math.sin(Math.PI*u)*arco);c.fillStyle=cores[Math.min(cores.length-1,Math.floor(i/14*cores.length))];c.fillRect(x-r,y-(r>>1),2*r,Math.max(1,r));c.fillRect(x-(r>>1),y-r,Math.max(1,r),2*r)}}})}
// Uma folha que voa da mão até o lugar, em arco.
function arco(nome,m,ponto,ate,t,{alto=40,k=0,...o}={}){let a=null;const A=EFEITOS[nome];emit(nome,ate.x,ate.y,{life:t,...o,desenha(c,ev,now){a??=naMao(m,ponto);const u=Math.min(1,(now-ev.start)/t);window.RPOlympFX.sprite(c,nome,Math.floor((now-ev.start)*50+k*7)%A.n,a.x+(ate.x-a.x)*u,a.y+(ate.y-a.y)*u-Math.sin(Math.PI*u)*alto,{flip:ate.x<a.x})}})}
// Gotas ou faíscas que saltam do ponto e caem, em pontos de pixel.
function respingo(q,cores,n=14){const x0=q.x,y0=(q.y??0)-10,L=Array.from({length:n},(_,i)=>{const a=i*2.399,v=46+(i*37%60);return [Math.cos(a)*v,-70-(i*53%90),cores[i%cores.length],1+(i*7%3===0)]});emit('respingo',x0,y0,{life:.55,desenha(c,ev,now){const t=now-ev.start;for(const [vx,vy,cor,r] of L){const y=y0+vy*t+260*t*t;if(y>y0+24)continue;c.fillStyle=cor;c.fillRect(Math.round(x0+vx*t),Math.round(y),r+1,r+1)}}})}
// A fera de luz corre de um lado até a beira do miolo, deixando duas sombras dela atrás.
function fantasma(qual,x0,x1,y,t,o){const nome='qx-'+qual,A=EFEITOS[nome],s=Math.sign(x1-x0)||1;emit(nome,x1,y,{life:t+.16,...o,desenha(c,ev,now){const k=(now-ev.start)/t;for(const j of [2,1,0]){const u=k-j*.07;if(u<0||k>1&&j)continue;const w=Math.min(1,u);c.globalAlpha=(j?.3-.1*j:.95)*Math.min(1,(1.29-k)*4);window.RPOlympFX.sprite(c,nome,Math.min(A.n-1,Math.floor(w*A.n)),x0+(x1-x0)*w,y-Math.sin(Math.PI*w)*26,{flip:s<0})}c.globalAlpha=1}})}
// A queda de cada um, no tempo da folha de derrota: `m` caiu agora.
const QUEDA={
 q_gosma(m){toca('qx-puddle',m.x,m.y+8,{delay:.3});toca('qx-acid-pool-bubble',m.x,m.y+6,{delay:.35,volta:2,some:.6,surge:.3,piso:true})},
 q_tirano(m){toca('qx-landing-dust',m.x,m.y+6,{delay:.55});toca('qx-skid-dust',m.x+30,m.y+6,{delay:.8})},
 q_colosso(m,s){toca('qx-soul',m.x+s*8,m.y-46,{delay:.05});toca('qx-shatter',m.x,m.y+4,{delay:.4});toca('qx-landing-dust',m.x,m.y+6,{delay:.6})},
 q_maestro(m){toca('qx-void-implosion',m.x,m.y-34,{delay:.4});for(const [x,t] of [[-20,.5],[14,.75],[-4,1]])toca('qx-music-notes',m.x+x,m.y-30,{delay:t})},
 q_campeao(m,s){toca('qx-metal-clang',m.x+s*30,m.y-4,{delay:.6});toca('qx-landing-dust',m.x,m.y+6,{delay:.6})},
 q_leviata(m){toca('qx-twirl',m.x,m.y+4,{delay:.2,volta:1.7,some:.4,surge:.3,piso:true});toca('qx-water-dive-splash',m.x+24,m.y+8,{delay:.5});toca('qx-water-dive-splash',m.x-46,m.y+8,{delay:.85});toca('qx-ripple',m.x,m.y+8,{delay:.95,piso:true})},
 q_fera(m){toca('qx-landing-dust',m.x,m.y+6,{delay:.4});toca('qx-stars',m.x,m.y-30,{delay:.55})}
};
// [/selo mao-10-ao-50]
// [selo queda-tres-chefes]
// A queda dos três com a arte nova do dono (29/12/2026), no tempo da folha dela: a gosma se espalha; a chama apaga e só depois a armadura desaba; o Leviatã afunda.
CHEFES.q_campeao.usa.push('qx-soul');
Object.assign(QUEDA,{
 q_gosma(m,s){toca('qx-puddle',m.x,m.y+3,{delay:.4});toca('qx-slime-splat',m.x+s*15,m.y+6,{delay:.82,flip:s<0});toca('qx-acid-pool-bubble',m.x,m.y+2,{delay:.6,volta:1.8,some:.6,surge:.3,piso:true})},
 q_campeao(m,s){toca('qx-soul',m.x+s*19,m.y-68,{delay:.65});toca('qx-metal-clang',m.x+s*35,m.y-4,{delay:1.3});toca('qx-landing-dust',m.x,m.y+6,{delay:1.3})},
 q_leviata(m,s){toca('qx-water-dive-splash',m.x-s*18,m.y+8,{delay:.73});toca('qx-twirl',m.x,m.y+4,{delay:.95,volta:1.25,some:.4,surge:.3,piso:true});toca('qx-water-splash',m.x,m.y+10,{delay:1.2});toca('qx-ripple',m.x,m.y+8,{delay:1.4,piso:true})}
});
// [/selo queda-tres-chefes]
// [selo desenhos-dungeons]
// O que as cenas das três dungeons desenham com a arte do próprio dono: o sino caído do Sino Voraz e a âncora do Mordran (sprites-dungeons.js).
const sinoDe=(c,x,y,flip)=>RPFull.draw(c,'cp_sino','death',2,x,y,1,flip);
// O som do sino: três arcos em pontos de 2 px que correm para a frente e abrem com a distância.
function ondaDeSom(x,y,s,alcance,t,atraso){emit('som',x,y,{delay:atraso,life:t,desenha(c,ev,now){const u=(now-ev.start)/t,r=24+alcance*u;c.globalAlpha=Math.min(1,(1-u)*2.4);
 for(let a=-31;a<=31;a+=Math.max(.6,110/r)){const q=a/180*Math.PI,X=Math.round((x+s*Math.cos(q)*r)/2)*2,Y=Math.round((y+Math.sin(q)*r*.92)/2)*2;c.fillStyle='#7a4312';c.fillRect(X-s*4,Y,4,4);c.fillStyle=Math.abs(a)>24?'#f0a93c':'#ffd968';c.fillRect(X-2,Y,4,4);if(Math.abs(a)<18){c.fillStyle='#fff7cf';c.fillRect(X,Y,2,2)}}c.globalAlpha=1}})}
// O sino despenca na hora do dano, fica no chão tremendo e bate de novo quando a sala toda soa.
function sinoQueCai(q,cai,soa,j,se){const x=q.x,y=q.y+10,de=Math.max(0,cai-.5);
 emit('sino-sombra',x,y,{life:cai,piso:true,se,desenha(c,ev,now){const u=(now-ev.start)/cai;c.globalAlpha=.15+.35*u;c.fillStyle='#0d0a12';c.beginPath();c.ellipse(x,y,6+16*u,2+5*u,0,0,7);c.fill();c.globalAlpha=1}});
 emit('sino-cai',x,y,{delay:de,life:soa-de+.7,se,desenha(c,ev,now){const t=now-ev.start+de;let dx=0,dy=0;if(t<cai){const u=(cai-t)/(cai-de);dy=-300*u*(2-u)}else if(t<cai+.18)dy=-Math.round(6*Math.sin((t-cai)/.18*Math.PI));
   if(t>soa-.35&&t<soa+.25)dx=Math.round(Math.sin(t*46))*2;if(t>soa+.2)c.globalAlpha=Math.max(0,1-(t-soa-.2)/.5);sinoDe(c,x+dx,y+dy,j%2>0);c.globalAlpha=1}})}
// Um sino pendurado passa de um lado ao outro da linha, baixo no meio e alto nas pontas.
function penduloDe(x0,x1,y,de,ate,se){const antes=.45,s=Math.sign(x1-x0);emit('pendulo',(x0+x1)/2,y,{delay:Math.max(0,de-antes),life:ate-de+antes+.35,se,desenha(c,ev,now){const t=now-ev.start-antes,u=clamp(t/(ate-de),0,1),X=x0+(x1-x0)*u,sobe=v=>-Math.round(54*(2*v-1)**2),Y=y+6+sobe(u)-(t<0?Math.round(-t*150):0),cx=(x0+x1)/2,ty=y-300;
  c.globalAlpha=Math.min(1,(t+antes)*5,(ate-de+.35-t)*4);if(c.globalAlpha<=0)return;c.fillStyle='#2a1c14';for(let k=0;k<=1;k+=.045)c.fillRect(Math.round((cx+(X-cx)*k)/2)*2-1,Math.round((ty+(Y-34-ty)*k)/2)*2,2,6);
  c.save();c.globalAlpha*=.3;c.fillStyle='#0d0a12';c.beginPath();c.ellipse(X,y+8,16,5,0,0,7);c.fill();c.restore();sinoDe(c,Math.round(X),Y,s<0);c.globalAlpha=1}})}
// A âncora sai da mão dele, crava na ponta da linha e volta raspando o chão, presa na corrente.
function ancoraDe(m,s,q,vai,volta,se){const sai=vai-.24;emit('ancora',q.x,q.y,{delay:sai,life:volta-sai+.18,se,desenha(c,ev,now){const t=now-ev.start+sai,a={x:m.x+s*(t<volta-.42?25:20),y:m.y-24},cravada=t>=vai&&t<volta-.42,u=t<vai?(t-sai)/.24:cravada?1:1-Math.min(1,(t-volta+.42)/.5),x=a.x+(q.x-a.x)*u,y=t<vai?a.y+(q.y+4-a.y)*u-Math.sin(u*Math.PI)*26:q.y+4+(cravada?0:Math.round(Math.sin(t*50)));
  corrente(c,a,{x:x-s*8,y:y-14},cravada?.6:0);RPFull.draw(c,'ea_mordran','ancora',0,Math.round(x),Math.round(y+4),1,s<0)}})}
// A queda dos três chefes das dungeons.
Object.assign(QUEDA,{
 cp_sineiro(m,s){toca('qx-metal-clang',m.x+s*34,m.y-4,{delay:.3});toca('ol-onda%ambar',m.x+s*34,m.y+4,{delay:.32,piso:true});toca('po',m.x,m.y+4,{delay:.45})},
 ea_mordran(m,s){toca('qx-landing-dust',m.x-s*10,m.y+6,{delay:.55});toca('qx-water-dive-splash',m.x-s*26,m.y+8,{delay:.6});toca('qx-ripple',m.x,m.y+8,{delay:.65,piso:true})},
 nx_baltor(m,s){toca('qx-landing-dust',m.x,m.y+6,{delay:.5});toca('qx-acid-pool-bubble',m.x+s*20,m.y+6,{delay:.5,volta:1.6,some:.6,surge:.3,piso:true})}
});
// [/selo desenhos-dungeons]
// [selo correria-15]
// Os raptores da debandada: a mesma arte dos que moram no vale, um por linha e outro atrás, no passo da área que machuca.
function correria({linhas,s,de,ate,n},o){
 const RAPTOR='w_raptor_fenda',u=RPFull.kits[RAPTOR],q=u?.anims.walk;if(!q)return;const casa=n/3*.085/n,ini=worldTime,x0=de*32+16-s*20,fim=n*casa+.75;
 linhas.forEach((gy,k)=>{for(let j=0;j<2;j++){const atraso=j*.26+(k*7%4)*.015,y=gy*32+26;emit('bando',x0,y,{piso:y<o.y-4,life:fim+atraso,desenha(c,ev,now){const t=now-ini-atraso;if(t<0)return;const x=x0+s*t/casa*32,a=Math.min(1,t*9,(fim-t)*5);if(a<=0)return;c.globalAlpha=.3*a;c.fillStyle='#120c08';c.beginPath();c.ellipse(x,y,22,5,0,0,7);c.fill();c.globalAlpha=a;RPFull.draw(c,RAPTOR,'walk',Math.floor((now+k*.13+j*.2)*17)%q.n,x,y,1,s<0);c.globalAlpha=1}})}})
}
// [/selo correria-15]
// @include efeitos-pesadelos.js
// Por onde o T-Rex passou correndo: terra levantada atrás dele e o baque na parede do fim.
const trilha=(casas,s,e)=>{const l=linhasDe(casas),q=[...l[Math.floor(l.length/2)]].sort((a,b)=>(a.x-b.x)*s),n=q.length;q.forEach((c,k)=>k%3||e('po',c.x,c.y+8,{flip:s<0,delay:.42*k/n,piso:k%2>0}));const f=q[n-1];e('mi-racha',f.x-s*18,f.y+6,{flip:s<0,delay:.42});for(const d of [-26,8])e('mi-espinho',f.x-s*10,f.y+d,{flip:s>0,bate:.46})};
const chefe=m=>CHEFES[m.id]?m.id:window.RP_VARIANTES?.[m.id];
function chefao(m,h,quando,se,f,i){
 // Com o chefe colado na ponta do mapa, uma das luas da Fera fica sem chão: a cena do aviso não conta com ela (sem isto, o Eclipse quebrava).
 if(quando==='aviso'&&h.fases.some(v=>v.onda==='luas'&&!v.casas.length))h={...h,fases:h.fases.filter(v=>v.casas.length)};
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
