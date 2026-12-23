// ───────────── Chefes ─────────────
// Cada habilidade tem a sua cena: `aviso` toca junto com a área acesa no chão (o que cai do céu já vem caindo e bate na hora do dano) e `golpe` toca no dano.
// Nos Ecos a mesma cena muda de cor (TINTA). c: {m, h, s: lado, u: direção, o: de onde sai, at: alvo marcado, t: segundos até o dano, se: ainda vale?}
const TINTA={w_gryphon:'gelo',w_rider:'raio',w_minotaur:'agua',w_medusa:'ambar',w_dragon:'gelo',w_demon:'rosa'};
const TOM_CHEFE={'eco-w_gryphon':'ice','eco-w_rider':'ice','eco-w_minotaur':'ice','eco-w_medusa':'gold','eco-w_dragon':'ice','eco-w_demon':'slash'};
const tresPontos=at=>[[0,0],[-64,64],[64,-64]].map(([x,y])=>({x:at.x+x,y:at.y+y}));
// Os pontos da chuva fora do piso não caem: o efeito só vai onde há casa marcada.
const naArea=(h,q)=>h.cells.some(c=>Math.abs(c.x-q.x)<=20&&Math.abs(c.y-q.y)<=20);
const lados=[-1,1];
const CHEFES={
 w_gryphon:{usa:['gr-rajada','tr-vento','gr-tornado','gr-onda','gr-penas','gr-plumas'],
  line:{golpe({o,u,e}){e('gr-rajada',o.x+u.x*10,o.y-26+u.y*10,{...giraXY(u.x,u.y)});for(const [i,j] of [[0,0],[1,-12],[2,12]])voa('tr-vento',{x:o.x+u.x*20-u.y*j,y:o.y-24+u.y*20+u.x*j},{x:o.x+u.x*186-u.y*j,y:o.y-24+u.y*186+u.x*j},.3,{delay:i*.05})}},
  ring:{golpe({o,e}){e('gr-onda',o.x,o.y+4);for(const s of lados)e('gr-tornado',o.x+s*98,o.y+8,{volta:1.1,some:.35,surge:.12,flip:s<0,piso:s<0})}},
  rain:{aviso({h,s,t,se,e}){tresPontos(h.at).filter(q=>naArea(h,q)).forEach((q,i)=>e('gr-penas',q.x,q.y+6,{bate:t+i*.03,flip:s<0,se}))},golpe({h,e}){e('gr-plumas',h.at.x,h.at.y-30)}}},
 w_rider:{usa:['cv-ceifa','cv-chamas','cv-lanca','cai-sombra','cv-almas'],
  arc:{golpe({o,s,e}){e('cv-ceifa',o.x+s*8,o.y+4,{flip:s<0,bate:0});e('bt-sombra',o.x+s*44,o.y-24,{flip:s<0})}},
  line:{golpe({o,u,casas,e}){e('cv-lanca',o.x,o.y-26,giraXY(u.x,u.y));casas.forEach((c,i)=>e('cv-chamas',c.x,c.y+8,{delay:.03*i,volta:1.1,some:.4,surge:.1,piso:c.y<o.y-4,flip:i%2>0}))}},
  rain:{aviso({h,s,t,se,e}){tresPontos(h.at).filter(q=>naArea(h,q)).forEach((q,i)=>e('cai-sombra',q.x,q.y+6,{bate:t+i*.03,flip:i%2>0,se}))},golpe({h,e}){e('cv-almas',h.at.x,h.at.y+4,{volta:1.6,some:.5,surge:.2})}}},
 w_minotaur:{usa:['mi-chifre','mi-fenda','mi-machado','mi-racha','mi-espinho','po'],
  line:{golpe({o,u,s,e}){e('po',o.x,o.y+4);e('mi-chifre',o.x,o.y-26,giraXY(u.x,u.y));e('mi-fenda',o.x+u.x*100,o.y+4+u.y*100,{piso:true,flip:s<0})}},
  arc:{golpe({o,s,e}){e('mi-machado',o.x,o.y+4,{flip:s<0,bate:0});e('mi-racha',o.x+s*46,o.y+5,{flip:s<0})}},
  ring:{golpe({o,casas,e}){e('mi-racha',o.x,o.y+5,{piso:true});casas.forEach((c,i)=>e('mi-espinho',c.x,c.y+8,{bate:.05+.02*i,flip:c.x<o.x,piso:c.y<o.y-4}))}}},
 w_medusa:{usa:['me-olhar','me-poeira','me-pedra','cai-acido','me-poca','me-nuvem','me-chicote','me-espinhos','me-onda'],
  fan:{golpe({m,h,s,e}){// três raios em leque saem dos olhos e a pedra sobe por onde passam
    const [ox,oy]=fera(m).olho,ini=worldTime;emit('me-olhar',m.x,m.y,{life:.55,desenha(c,ev,now){const a={x:m.x+s*ox,y:m.y-oy};for(const j of [-1,0,1]){const b={x:h.o.x+s*176,y:h.o.y-10+j*44};c.save();raioDe('me-olhar',c,now,ini,a,b);c.restore()}}});
    for(const j of [-1,0,1])e('me-poeira',h.o.x+s*(118+j*j*10),h.o.y+6+j*34,{delay:.1,piso:j<0,flip:s<0});
    const a=h.quem||p,l=lugarDe(a);if(!a.dead&&h.cells.some(q=>q.gx===Math.floor(l.x/32)&&q.gy===Math.floor(l.y/32)))e('me-pedra',0,0,{follow:a,delay:.12})}},
  pool:{aviso({h,s,t,se,e}){e('cai-acido',h.at.x,h.at.y+4,{bate:t,flip:s<0,se})},golpe({h,e}){e('me-poca',h.at.x,h.at.y+6,{volta:2.25,some:.4,surge:.2,piso:true});e('me-nuvem',h.at.x,h.at.y+8,{volta:2.25,some:.6,surge:.4,alfa:.75})}},
  ring:{golpe({o,e}){e('me-onda',o.x,o.y+4);for(const s of lados){e('me-chicote',o.x+s*20,o.y+4,{flip:s<0,bate:.02});e('me-espinhos',o.x+s*66,o.y+8,{flip:s<0,delay:.04})}}}},
 w_dragon:{usa:['dr-sopro','pyro-chao','dr-anel','dr-coluna','mi-racha','pyro-meteoro'],
  fan:{golpe({m,h,s,casas,e}){const a=boca(m,fera(m),s);e('dr-sopro',a.x,a.y,{...giraXY(Math.max(110,Math.abs(h.at.x-a.x))*s,h.at.y-10-a.y),volta:1,some:.25,surge:.1});casas.forEach((c,i)=>i%2||e('pyro-chao',c.x,c.y+10,{delay:.1+.03*i,volta:1.1,some:.5,surge:.2,piso:true}))}},
  ring:{golpe({o,e}){e('mi-racha',o.x,o.y+5,{piso:true});e('dr-anel',o.x,o.y+4);for(const s of lados)e('dr-coluna',o.x+s*98,o.y+8,{bate:.06,flip:s<0,piso:s<0})}},
  rain:{aviso({h,s,t,se,e}){tresPontos(h.at).filter(q=>naArea(h,q)).forEach((q,i)=>e('pyro-meteoro',q.x,q.y+6,{bate:t+i*.04,flip:s<0,se}))},golpe({h,e}){e('pyro-chao',h.at.x,h.at.y+10,{volta:1.5,some:.6,surge:.3,piso:true})}}},
 w_demon:{usa:['de-tentaculos','de-fenda','de-selo','de-chamas','de-explosao','de-buraco'],
  line:{golpe({o,u,s,e}){e('de-fenda',o.x+u.x*100,o.y+5+u.y*100,{piso:true,flip:s<0});for(const [i,d] of [[0,58],[1,132]])e('de-tentaculos',o.x+u.x*d,o.y+6+u.y*d,{bate:.02+i*.08,flip:i>0})}},
  ring:{aviso({o,t,se,e}){e('de-selo',o.x,o.y+4,{ate:Math.max(.5,t),se,piso:true})},golpe({o,casas,e}){casas.forEach((c,i)=>e('de-chamas',c.x,c.y+8,{delay:.02*i,volta:1.1,some:.4,surge:.1,piso:c.y<o.y-4}));for(const s of lados)e('de-explosao',o.x+s*98,o.y+4,{bate:.05,flip:s<0})}},
  rain:{aviso({h,s,t,se,e}){e('de-buraco',h.at.x,h.at.y-52,{delay:Math.max(0,t-.95),life:.95,surge:.35,some:.1,se});tresPontos(h.at).filter(q=>naArea(h,q)).forEach((q,i)=>e('de-explosao',q.x,q.y+5,{bate:t+i*.05,flip:s<0,se}))}}}
};
const chefe=m=>CHEFES[m.id]?m.id:window.RP_VARIANTES?.[m.id];
function chefao(m,h,fase,se,casas=[]){
 const C=CHEFES[chefe(m)]?.[h.skill.type],s=Math.sign(h.at.x-h.o.x)||lado(m),cor=m.cfg.echo?TINTA[m.id]:undefined;
 C?.[fase]?.({m,h,s,u:h.at.x===h.o.x&&h.at.y===h.o.y?{x:s,y:0}:unitario(h.o,h.at),o:h.o,at:h.at,t:h.dur,se,casas,e:(n,x,y,o)=>toca(n,x,y,{cor,...o})})
}
