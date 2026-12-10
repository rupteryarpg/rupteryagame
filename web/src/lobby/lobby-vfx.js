// The illustration is a fixed plate; wind and altar magic are live transparent layers.
export const ALTARES = Object.freeze([.298,.501,.704]);
const PISO = .510;
const rand = (a,b)=>a+Math.random()*(b-a);
export function criarEfeitosDoLobby(canvas){
  const ctx=canvas.getContext('2d');
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let selected=-1, elapsed=0;
  const folhas=Array.from({length:16},(_,i)=>({x:rand(-.15,1.05),y:rand(.06,.83),v:rand(.021,.044),s:rand(2.2,6),fase:rand(0,6.283),cor:i%5===0?'#cc7892':i%4===0?'#d5c67a':'#91b85b'}));
  let faiscas=[];
  function selecionar(i){
    if(i===selected)return;
    selected=i;elapsed=0;faiscas=[];
    if(i>=0&&i<ALTARES.length)faiscas=Array.from({length:32},(_,j)=>({fase:j/32,vida:rand(2.4,5.0),dx:rand(-.057,.057),altura:rand(.085,.19),s:rand(.7,2.4),onda:rand(0,6.283)}));
    if(ctx)ctx.clearRect(0,0,canvas.width,canvas.height);
  }
  function quadro(dt){
    if(!ctx)return;
    const w=canvas.width,h=canvas.height,t=Math.min(Math.max(dt,0),.05);
    elapsed+=t;ctx.clearRect(0,0,w,h);
    if(!reduced.matches){
      for(const f of folhas){
        f.fase+=t*1.75;f.x+=f.v*t;f.y+=t*(.004+.010*Math.sin(f.fase));
        if(f.x>1.10||f.y>.94){f.x=rand(-.16,-.03);f.y=rand(.08,.74);}
        const x=f.x*w,y=(f.y+.006*Math.sin(f.fase))*h,sz=f.s*w/1254;
        ctx.save();ctx.translate(x,y);ctx.rotate(.3+Math.sin(f.fase)*.82);ctx.scale(1,.50+.24*Math.cos(f.fase));
        ctx.globalAlpha=.6;ctx.fillStyle=f.cor;ctx.beginPath();ctx.moveTo(-sz,0);ctx.quadraticCurveTo(-sz*.25,-sz*.95,sz,0);ctx.quadraticCurveTo(sz*.15,sz*.72,-sz,0);ctx.fill();
        ctx.globalAlpha=.25;ctx.strokeStyle='#fff0ba';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(-sz*.7,0);ctx.lineTo(sz*.75,0);ctx.stroke();ctx.restore();
      }
    }
    if(selected<0||selected>=ALTARES.length)return;
    const cx=ALTARES[selected]*w,cy=PISO*h,rx=.0635*w,ry=.022*h;
    const strength=reduced.matches?1:Math.min(1,elapsed*4);
    const pulse=strength*(reduced.matches?.86:.86+.14*Math.sin(elapsed*2.2));
    ctx.save();ctx.globalCompositeOperation='screen';ctx.translate(cx,cy);ctx.scale(1,ry/rx);
    const g=ctx.createRadialGradient(0,0,rx*.1,0,0,rx*1.5);
    g.addColorStop(0,'rgba(255,207,113,0.045)');g.addColorStop(.64,'rgba(255,199,97,0.16)');g.addColorStop(.75,'rgba(255,215,139,0.29)');g.addColorStop(1,'rgba(255,197,85,0)');
    ctx.globalAlpha=pulse;ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,rx*1.5,0,Math.PI*2);ctx.fill();
    ctx.shadowColor='#ffc66e';ctx.shadowBlur=9;ctx.strokeStyle='#ffd68a';ctx.lineWidth=2.3;ctx.beginPath();ctx.arc(0,0,rx,0,Math.PI*2);ctx.stroke();ctx.restore();
    if(reduced.matches)return;
    ctx.save();ctx.globalCompositeOperation='screen';
    for(const p of faiscas){
      // Particles fade in/out, rise and drift in the same selected altar only.
      const age=elapsed/p.vida+p.fase, f=age-Math.floor(age);
      const opacity=Math.sin(Math.PI*f)**1.5*strength*.85;
      if(opacity<.01)continue;
      const x=cx+(p.dx+.008*Math.sin(f*5+p.onda))*w,y=cy-f*p.altura*h;
      const radius=p.s*w/1254;
      ctx.globalAlpha=opacity;ctx.shadowColor='#ffbf62';ctx.shadowBlur=8;ctx.fillStyle='#ffdd9b';ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);ctx.fill();
      ctx.shadowBlur=0;ctx.globalAlpha=opacity*.85;ctx.fillStyle='#fff9d5';ctx.beginPath();ctx.arc(x,y,radius*.45,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  function limpar(){selecionar(-1);if(ctx)ctx.clearRect(0,0,canvas.width,canvas.height);}
  return {selecionar,quadro,limpar,selecionado:()=>selected};
}
