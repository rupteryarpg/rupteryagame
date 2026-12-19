/* Cópia do bosque.js do Guthierre (Bosque Animado). Mudanças só para o teste:
   personagens entram na ordem de profundidade (opcoes.extras), gid espelhado do Tiled, isWater/objetos expostos,
   e a largura/altura do objeto no Tiled vira escala (arbustos e flores menores). */
/* Rupterya · Efeitos do bosque. Renderização em pixels nativos, sem bibliotecas. */
async function criarBosque(canvas, mapa, imagens, opcoes={}) {
  const TAU=Math.PI*2, {sin,cos,max,min,round,floor,abs,hypot}=Math;
  const clamp=(v,a=0,b=1)=>max(a,min(b,v));
  let seed=opcoes.semente??398277;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const range=(a,b)=>a+(b-a)*random(),pick=a=>a[floor(random()*a.length)];
  const W=mapa.width*mapa.tilewidth,H=mapa.height*mapa.tileheight;
  // Grade de saída em quartos de pixel. As texturas continuam na escala original.
  const escala=4;
  canvas.width=W*escala;canvas.height=H*escala;
  function ctx(canvas,alpha=true){
    const c=canvas.getContext('2d',{alpha});c.imageSmoothingEnabled=false;return c
  }
  function buffer(w,h){
    const el=document.createElement('canvas');el.width=w;el.height=h;return ctx(el)
  }
  const screen=ctx(canvas,false),floorLayer=buffer(W,H);
  screen.setTransform(escala,0,0,escala,0,0);
  const sets=await Promise.all(mapa.tilesets.map(async s=>{
    const im=new Image();im.src=imagens[s.image]||s.image;await im.decode();return {...s,im}
  }));
  const frames=new Map();
  const rotulos=new Map();
  const aguaCores=[0x101542,0x062258,0x003862,0x005672,0x067782,0x039974,0x16b897];
  const green=[0x152d37,0x184641,0x146044,0x1f7a39,0x389137,0x57a727,0x7ac131,0x9ad927,0xc0e728,0xe4f52d,0xfff775];
  const rgb=(a,i)=>(a[i]<<16)|(a[i+1]<<8)|a[i+2];
  // As medidas são do atlas 1×. A primeira altura encerra a parte rígida.
  // A segunda prende a planta ao tronco ou ao solo. Os outros parâmetros
  // regulam a excursão máxima, em pixels, e a resposta da mola, em rad/s.
  const perfis = {
    arvores:           [[63,74,2.00,6.4],[62,72,2.25,7.1]],
    'arvores-extras':  [[57,66,1.75,6.0],[59,68,2.25,7.7]],
    detalhes:          [[21,29,1.25,8.3],null,null,null,
                        [27,30,.75,9.4],[25,29,1.25,9.0],
                        [25,29,1.00,9.8],[21,29,1.25,8.8]]
  };
  // Só a articulação sob a copa ou a flor cede. O desenho permanece inteiro.
  // Cada linha pertence a uma única faixa. Não há recortes nas laterais.
  function prepararPoses(h,perfil){
    const [topo,base,limite]=perfil;
    const n=round(limite*escala),poses=[];
    for(let q=-n;q<=n;q++){
      const partes=[];
      for(let y=0;y<h;y++){
        const u=clamp((base-y)/(base-topo));
        const dx=Math.sign(q)*round(abs(q)*u*u*(3-2*u))||0;
        const anterior=partes[partes.length-1];
        if(anterior&&anterior.dx===dx) anterior.h++;
        else partes.push({y,h:1,dx});
      }
      poses.push(partes);
    }
    return {poses,zero:n,limite,frequencia:perfil[3]}
  }
  function sprite(gid){
    if(frames.has(gid))return frames.get(gid);
    const espelho=gid>=0x80000000,g=gid&0x1fffffff;
    const s=sets.find(q=>g>=q.firstgid&&g<q.firstgid+q.tilecount);
    const k=g-s.firstgid,w=s.tilewidth,h=s.tileheight,src=buffer(w,h);
    if(espelho){src.translate(w,0);src.scale(-1,1)}
    src.drawImage(s.im,(k%s.columns)*w,floor(k/s.columns)*h,w,h,0,0,w,h);
    if(espelho)src.setTransform(1,0,0,1,0,0);
    const tree=s.name.startsWith('arvores'),perfil=perfis[s.name]?.[k];
    const meta={tree,w,h,leaves:[],art:perfil?prepararPoses(h,perfil):null};
    if(tree){
      // Mesma amostragem de origem das folhas soltas da versão anterior.
      const p=src.getImageData(0,0,w,h).data;
      for(let y=1;y<h-1&&y<.73*h;y++)for(let x=1;x<w-1;x++){
        const i=(x+y*w)*4;
        if(p[i+3]&&green.indexOf(rgb(p,i))>=4)meta.leaves.push([x,y])
      }
    }
    rotulos.set(gid,meta);
    frames.set(gid,src.canvas);return src.canvas
  }
  const base=mapa.layers.find(l=>l.type==='tilelayer');
  base.data.forEach((gid,i)=>floorLayer.drawImage(sprite(gid),(i%mapa.width)*mapa.tilewidth,floor(i/mapa.width)*mapa.tileheight));
  const objetos=mapa.layers.find(l=>l.type==='objectgroup').objects.map(o=>{
    const img=sprite(o.gid);
    const r=rotulos.get(o.gid);
    // Tamanho do objeto no Tiled (largura/altura) define a escala; 1 = tamanho do atlas.
    return {...r,gid:o.gid,x:o.x,y:o.y-o.height,img,esc:o.width/r.w,phase:range(0,TAU),desvio:0,vel:0,pose:0}
  });
  const vegetacao=objetos.filter(o=>o.art);
  function balancar(dt){
    for(const o of vegetacao){
      const a=o.art,centro=o.x+o.w*.5;
      // Os harmônicos completam voltas inteiras a cada ciclo de vento.
      const f=TAU*(t-centro/238)/9;
      const brisa=.92*sin(3*f+o.phase)+.31*sin(5*f+1.7*o.phase)+.18*sin(2*f+.7*o.phase);
      const alvo=a.limite*Math.tanh(wind*.66*(brisa+.15+2.25*gust(centro)));
      // Solução de uma mola com amortecimento crítico para cada intervalo.
      const w=a.frequencia,atrito=Math.exp(-w*dt),erro=o.desvio-alvo;
      const impulso=o.vel+w*erro;
      o.desvio=alvo+(erro+impulso*dt)*atrito;
      o.vel=(o.vel-w*impulso*dt)*atrito;
      // Uma pequena zona morta evita alternar quadros em torno de um limiar.
      const delta=o.desvio*escala-o.pose;
      if(abs(delta)>.58)o.pose=clamp(o.pose+Math.sign(delta),-a.zero,a.zero);
      if(!wind&&abs(o.desvio)<.001&&abs(o.vel)<.01)o.desvio=o.vel=0;
    }
  }
  function desenharObjeto(c,o){
    const e=o.esc||1;
    if(!o.art||!o.pose){c.drawImage(o.img,0,0,o.w,o.h,o.x,o.y,o.w*e,o.h*e);return}
    for(const p of o.art.poses[o.pose+o.art.zero]){
      c.drawImage(o.img,0,p.y,o.w,p.h,o.x+round(p.dx*e)/escala,o.y+p.y*e,o.w*e,p.h*e)
    }
  }
  const sources=[];
  for(const a of objetos)if(a.tree){
    for(let i=0;i<a.leaves.length;i+=11){
      const [u,v]=a.leaves[i],x=u+a.x,y=v+a.y;
      if(x>-8&&x<W-12&&y>-26&&y<H-32){sources.push([x,y]);if(x<W*.47&&y<H*.6)sources.push([x,y])}
    }
  }
  // A máscara é calculada no chão, antes de compor árvores, pedras e flores.
  const grd=floorLayer.getImageData(0,0,W,H);
  const index=new Int8Array(W*H);index.fill(-1);
  const water=[];let x0=W,x1=0,y0=H,y1=0;
  for(let i=0;i<W*H;i++){
    const k=aguaCores.indexOf(rgb(grd.data,4*i));if(k<0)continue;
    const x=i%W,y=floor(i/W);index[i]=k;water.push(i);
    x0=min(x0,x);y0=min(y0,y);x1=max(x1,x);y1=max(y1,y)
  }
  const ww=x1-x0+1,wh=y1-y0+1,waves=buffer(ww,wh),waterImg=waves.createImageData(ww,wh);
  const isWater=(x,y)=>x>=0&&x<W&&y>=0&&y<H&&index[y*W+x]>=0;
  const surface=water.filter(i=>isWater(i%W-5,floor(i/W))&&isWater(i%W+5,floor(i/W))&&isWater(i%W,floor(i/W)-4)&&isWater(i%W,floor(i/W)+4));
  const pix=water.map(i=>{
    const x=i%W,y=floor(i/W);
    return {x,y,i,d:4*((y-y0)*ww+x-x0),n:index[i],phi:x*.145+y*.53+sin(x*.09+y*.021)*1.8,psi:y*.32-x*.126,shallow:!isWater(x-2,y)||!isWater(x+2,y)||!isWater(x,y-2)||!isWater(x,y+2)}
  });
  const palette=[0x101542,0x062258,0x003862,0x005672,0x067782,0x039974,0x16b897,0x46d3b5,0x8ae5ca];
  const at=(i,v)=>index[i]>=0?index[i]:v;
  let t=0,wind=opcoes.vento??.56,manual=-100,manualPower=1;
  const pulse=(age,dur)=>age>0&&age<dur?sin(Math.PI*age/dur)**2:0;
  function gust(x){
    const q=t-x/238;
    return .83*pulse((q+89.6)%9,3.1)+.39*pulse((q+85.6)%9,2.45)+manualPower*pulse(t-manual-x/328+.16,2.25)
  }
  const leaves=[],rings=[],glints=[];
  const temp=waterImg.data;
  function ripple(x,y,scale=1){
    x=round(x);y=round(y);
    if(rings.length>=16)rings.shift();
    if(isWater(x,y))rings.push({x,y,a:0,life:1.32*scale,scale})
  }
  function drawWater(){
    const q=t*.92,waveWind=.67+.35*wind+.34*gust(62)*wind;
    for(let j=0;j<pix.length;j++){
      const p=pix[j],{i,n,d}=p;
      const a=sin(p.phi-q*2.37),b=cos(p.psi+q*1.72);
      const u=(.72*a+.26*b)*waveWind,v=(.42*b+.15*a)*waveWind;
      const m=i+(u>0?1:-1),k=i+(v>0?W:-W),l=m+k-i;
      const fx=min(.97,abs(u)),fy=min(.92,abs(v));
      const val=(n+(at(m,n)-n)*fx)*(1-fy)+(at(k,n)*(1-fx)+at(l,n)*fx)*fy;
      const crest=.66*a+.45*b+.28*sin(p.x*.275+p.y*.85-q*2.96);
      const lum=clamp(round((.3*n+.7*val)+crest*waveWind+(crest>1&&n>=3?1:0)-(p.shallow?.38:0)),0,8);
      const col=palette[lum];temp[d]=col>>16;temp[d+1]=(col>>8)&255;temp[d+2]=col&255;temp[d+3]=255;
    }
    function drop(x,y,color){
      x=round(x);y=round(y);
      if(!isWater(x,y))return;
      const d=4*((y-y0)*ww+x-x0);temp[d]=color>>16;temp[d+1]=(color>>8)&255;temp[d+2]=color&255
    }
    for(const g of glints){
      const life=g.a/g.life,v=sin(life*Math.PI),x=round(g.x+g.speed*g.a),y=g.y;
      const r=round(v*g.w),color=v>.9?0xb7fbdf:v>.68?0x5fe1d3:v>.44?0x24baba:0x08878e;
      for(let n=-r;n<=r;n++)drop(x+n,y,abs(n)===r?0x14b4ac:color);
      if(g.star&&v>.85){drop(x,y,0xf4fff6);drop(x,y-1,0xa0ffef);drop(x,y+1,0xa0ffef);
        if(v>.97){drop(x,y-2,0x65dada);drop(x,y+2,0x65dada)}}
    }
    for(const r of rings){
      for(let j=0;j<2;j++){
        const n=(r.a-.24*j)/r.life;
        if(n<0||n>=1)continue;
        const rad=(1-(1-n)**1.6)*16*r.scale+1,col=n<.26?0xb7fff4:n<.53?0x58dfce:n<.72?0x23b9ba:n<.87?0x0c8b9a:0x046784;
        const count=round(rad*6.5);
        for(let z=0;z<count;z++){
          const arc=z/count*TAU;
          if(cos(arc*3+r.x+j)+sin(arc*5+r.y)*.56<-.98+1.45*n)continue;
          drop(r.x+cos(arc)*rad+n*2,r.y+sin(arc)*rad*.39,col)
        }
      }
    }
    waves.putImageData(waterImg,0,0);
    screen.drawImage(waves.canvas,x0,y0)
  }
  const shades=[
    ['#66411f','#c18321','#f5c733','#fff698'],
    ['#583317','#b36126','#eb9734','#ffe278'],
    ['#31471c','#72901a','#bbdc31','#edfa74'],
    ['#492f14','#d69219','#ffdf44','#fff8aa'],
    ['#442621','#aa4621','#ff8f2b','#ffdc60']
  ];
  function spawn(surge=0){
    if(leaves.length>=66||!sources.length)return;
    let [x,y]=pick(sources);
    if(random()<.21){x=range(6,W*.55);y=-6}
    if(random()<.12){x=-5;y=range(22,H*.87)}
    const z=range(48,121),mass=range(.77,1.23);
    leaves.push({x,y:y+z,z,mass,a:0,vx:range(10,28)*wind+surge*4,vy:range(-2,8),vz:range(-5,2),
      size:range(.87,1.26),rot:range(0,TAU),w:range(2.45,4.8),ph:range(0,TAU),settle:0,
      color:pick(shades),onWater:false,life:range(7.8,11)})
  }
  function animateLeaf(l,dt){
    l.a+=dt;
    const p=l.ph+l.a*l.w,force=wind*(1+gust(l.x)*1.87);
    if(l.z>0){
      const swirl=sin(p*.63)*13+sin(p*1.19)*6;
      l.vx+=(force*(36+8*sin(l.ph)+swirl)+14*sin(p*.76)-l.vx)*dt*2.15;
      l.vy+=((7*cos(p*.65)+sin(p*.28)*6+1-3*force)-l.vy)*dt*2.6;
      l.vz+=(-16*l.mass+cos(p)*13+force*(6.2+10*sin(p*.49))-l.vz)*dt*3.75;
      l.z+=l.vz*dt;
      l.rot+=dt*(.83*l.w*cos(p*.83)+.75+.54*force);
      if(l.z<=0){
        l.z=0;l.onWater=isWater(round(l.x),round(l.y));
        if(l.onWater)ripple(l.x,l.y,.74)
      }
    }else{
      l.settle+=dt;
      l.vx=l.onWater?2:l.vx*Math.exp(-12*dt);
      l.vy=l.onWater?.4:0;
    }
    l.x+=l.vx*dt;l.y+=l.vy*dt;
    return l.a<l.life&&l.x<W+7&&l.x>-26&&l.y-l.z<H+6&&l.settle<(l.onWater?1.3:1.04)
  }
  function drawLeaf(l){
    const x=round(l.x),y=round(l.y-l.z),p=l.ph+l.a*l.w;
    const roll=l.z?cos(p*1.33):.77;
    const sc=l.size,ax=cos(l.rot),ay=sin(l.rot);
    const fade=min(1,l.a*3.3,(l.life-l.a)*1.28,1-l.settle/(l.onWater?1.3:1.04));
    if(fade<=0)return;
    if(l.z>0&&l.z<47&&l.y<H){
      screen.globalAlpha=fade*.27*(1-l.z/47);
      screen.fillStyle='#101333';screen.fillRect(x-1+round(l.z*.16),round(l.y),4,1)
    }
    screen.globalAlpha=round(clamp(fade)*8)/8;
    const color=l.color;
    // O comprimento gira no plano da tela. A largura projetada diminui quando a folha vira de lado.
    const len=3.86*sc,wide=(.64+1.62*abs(roll))*sc;
    const tilt=l.z?.62*sin(p*.9):.35;
    for(let v=-6;v<=6;v++)for(let u=-6;u<=6;u++){
      const a=(ax*u+ay*v)/len;
      const b=ay*u-ax*v+tilt*(a*a-.28);
      const edge=wide*(1-Math.pow(abs(a),1.55));
      const stem=a<-.66&&a>-1.38&&abs(b+.24)<.59;
      if(!stem&&abs(b)>edge)continue;
      let n=abs(b)>edge-.54?0:b>.1?2:1;
      if(abs(b)<.54&&a>-.78)n=roll>-.15?3:2;
      if(stem)n=0;
      screen.fillStyle=color[n];screen.fillRect(x+u,y+v,1,1)
    }
    screen.globalAlpha=1
  }
  let accum=.8,nextFlash=0,nextRipple=1;
  function step(dt){
    t+=dt;
    balancar(dt);
    const z=gust(65);
    accum+=dt*wind*(3.38+6.6*z);
    while(accum>=1){spawn(z);accum--}
    for(let i=leaves.length-1;i>=0;i--)if(!animateLeaf(leaves[i],dt))leaves.splice(i,1);
    for(const arr of [glints,rings])for(let i=arr.length-1;i>=0;i--){
      arr[i].a+=dt;if(arr[i].a>arr[i].life)arr.splice(i,1)
    }
    if(t>=nextFlash&&surface.length){
      const p=pick(surface);
      glints.push({x:p%W,y:floor(p/W),a:0,speed:range(.8,3.9),life:range(.54,1.42),w:range(1,3.5),star:random()<.27});
      nextFlash=t+range(.13,.3)
    }
    if(t>=nextRipple&&surface.length){
      const p=pick(surface);
      ripple(p%W,floor(p/W),range(.67,1.1));nextRipple=t+range(3.2,6.1)
    }
  }
  function draw(){
    screen.drawImage(floorLayer.canvas,0,0);drawWater();
    const lista=objetos.map((o,i)=>({y:o.y+o.h*(o.esc||1),i,f:()=>desenharObjeto(screen,o)}));
    if(opcoes.extras)for(const e of opcoes.extras())lista.push({y:e.y,i:1e6,f:()=>e.desenhar(screen)});
    lista.sort((a,b)=>a.y-b.y||a.i-b.i);for(const q of lista)q.f();
    for(const l of leaves)drawLeaf(l)
  }
  function rajada(){manual=t;manualPower=1.88;if(wind<.2)wind=.3;for(let i=0;i<5;i++)spawn(1)}
  function tocar(x,y){
    if(isWater(round(x),round(y))){ripple(x,y,1.22);return 'agua'}
    rajada();return 'vento'
  }
  for(let k=0;k<270;k++)step(1/30);
  draw();
  return {step,draw,isWater,objetos,rajada,tocar,setVento(n){wind=clamp(n)},get vento(){return wind},get tempo(){return t},
    estado(){return {folhas:leaves.length,reflexos:glints.length,ondas:rings.length,pixelsDeAgua:water.length}}}
}
