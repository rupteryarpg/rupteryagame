// Lobby do Rupterya: aura dourada ascendente e brisa independente.
// O cenario, os tres altares e o modelo 3D permanecem intactos.
export const ALTARES=Object.freeze([.298,.501,.704]);
const PISO=.529, TAU=Math.PI*2;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const fract=n=>n-Math.floor(n);
const fade=t=>Math.sin(Math.PI*t)**1.5;

export function criarEfeitosDoLobby(canvas){
  const ctx=canvas.getContext('2d');
  let selected=-1,tempo=0,idade=0;
  function selecionar(i){
    const next=Number.isInteger(i)&&i>=0&&i<ALTARES.length?i:-1;
    if(next===selected)return;
    selected=next;idade=0;
    if(ctx)ctx.clearRect(0,0,canvas.width,canvas.height);
  }
  function brisa(w,h,s){
    // Each gust crosses the meadow, fades at its edges and never moves the altar.
    ctx.save();ctx.globalCompositeOperation='source-over';ctx.lineCap='round';
    for(let j=0;j<5;j++){
      const f=fract(tempo/(9.8+j*.76)+j*.213);
      const x=(-.22+1.44*f)*w;
      const y=(.654+j*.043+.013*Math.sin(f*TAU+j))*h;
      const len=(.096+j*.011)*w, a=fade(f)*(.17+(j%2)*.08);
      const g=ctx.createLinearGradient(x-len*.5,y,x+len*.5,y);
      g.addColorStop(0,'rgba(232,247,207,0)');
      g.addColorStop(.35,'rgba(236,250,213,'+(a*.78)+')');
      g.addColorStop(.65,'rgba(246,255,222,'+a+')');
      g.addColorStop(1,'rgba(232,247,207,0)');
      ctx.strokeStyle=g;ctx.lineWidth=1.15*s;
      ctx.beginPath();ctx.moveTo(x-len*.5,y+3*s);
      ctx.bezierCurveTo(x-len*.17,y-10*s,x+len*.17,y+9*s,x+len*.5,y-2*s);
      ctx.stroke();
      ctx.globalAlpha=.55;
      ctx.beginPath();ctx.moveTo(x-len*.29,y+12*s);
      ctx.bezierCurveTo(x-len*.06,y+6*s,x+len*.18,y+16*s,x+len*.43,y+10*s);
      ctx.stroke();ctx.globalAlpha=1;
    }
    // A few very small grass-colored airborne flecks, not tree leaves.
    for(let j=0;j<9;j++){
      const f=fract(tempo/(7.5+j*.36)+j*.117);
      const x=(-.08+1.16*f)*w,y=(.64+j%4*.055+.012*Math.sin(f*TAU*2+j))*h;
      ctx.globalAlpha=.30*fade(f);ctx.fillStyle=j%3===0?'#f6edbc':'#d9e8b5';
      ctx.beginPath();ctx.ellipse(x,y,1.9*s,.58*s,.3+Math.sin(f*TAU)*.4,0,TAU);ctx.fill();
    }
    ctx.restore();
  }
  function aura(w,h,s){
    const cx=ALTARES[selected]*w,cy=PISO*h;
    const strength=clamp(idade*3.2,0,1),pulse=.88+.12*Math.sin(idade*1.8);
    const rx=.060*w,ry=.021*h;
    // A restrained contact glow and warm, thin elliptical rim.
    ctx.save();ctx.translate(cx,cy);ctx.scale(1,ry/rx);
    const base=ctx.createRadialGradient(0,0,rx*.16,0,0,rx*1.38);
    base.addColorStop(0,'rgba(255,226,145,0.06)');
    base.addColorStop(.58,'rgba(255,217,132,0.12)');
    base.addColorStop(.75,'rgba(255,223,145,0.25)');
    base.addColorStop(1,'rgba(255,215,119,0)');
    ctx.globalAlpha=strength*pulse;ctx.fillStyle=base;
    ctx.beginPath();ctx.arc(0,0,rx*1.38,0,TAU);ctx.fill();
    ctx.shadowColor='#ffd774';ctx.shadowBlur=8*s;ctx.strokeStyle='rgba(255,223,151,.78)';ctx.lineWidth=2.1*s;
    ctx.beginPath();ctx.arc(0,0,rx,0,TAU);ctx.stroke();
    ctx.restore();

    // Six independent tapered threads travel upwards in slow spirals around the hero.
    // Keep most light on the sides, with transparent cores so the costume is readable.
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
    for(let j=0;j<6;j++){
      const life=3.2+(j%3)*.55;
      const f=fract(idade/life+j/6);
      const side=j%2===0?-1:1;
      const y0=cy-(.012+f*.173)*h;
      const y1=y0-(.031+.020*Math.sin(Math.PI*f))*h;
      const angle=idade*1.05+j*1.67+f*3.1;
      const offset=(.035+.008*Math.cos(angle))*w;
      const x0=cx+side*offset,x1=cx+side*(.030+.009*Math.sin(angle+.9))*w;
      const a=fade(f)*strength*(.41+.1*(j%2));
      const grad=ctx.createLinearGradient(x0,y0,x1,y1);
      grad.addColorStop(0,'rgba(255,217,105,0)');
      grad.addColorStop(.32,'rgba(255,218,125,'+(a*.7)+')');
      grad.addColorStop(.70,'rgba(255,241,183,'+a+')');
      grad.addColorStop(1,'rgba(255,243,199,0)');
      const path=()=>{
        ctx.beginPath();ctx.moveTo(x0,y0);
        ctx.bezierCurveTo(x0+side*.010*w,y0-.011*h,x1-side*.011*w,y1+.015*h,x1,y1);
      };
      ctx.strokeStyle=grad;ctx.shadowColor='rgba(255,201,83,.8)';ctx.shadowBlur=11*s;
      ctx.lineWidth=4.2*s;ctx.globalAlpha=.48;path();ctx.stroke();
      ctx.shadowBlur=3*s;ctx.globalAlpha=1;ctx.lineWidth=1.15*s;path();ctx.stroke();
    }
    ctx.restore();

    // Tiny luminous motes rise with the threads; they fade before the next loop.
    ctx.save();
    for(let j=0;j<25;j++){
      const f=fract(idade/(2.6+(j%6)*.37)+j/25);
      const a=fade(f)*strength*.85,theta=idade*.68+j*2.399+f*1.5;
      const x=cx+Math.cos(theta)*(.024+.016*(1-f))*w;
      const y=cy-(.008+f*(.16+(j%4)*.012))*h;
      const r=(.65+(j%4)*.38)*s;
      ctx.globalAlpha=a*.52;ctx.fillStyle='#ffca68';ctx.shadowColor='#ffce73';ctx.shadowBlur=7*s;
      ctx.beginPath();ctx.arc(x,y,r*1.8,0,TAU);ctx.fill();
      ctx.shadowBlur=0;ctx.globalAlpha=a;ctx.fillStyle='#fff3bd';ctx.beginPath();ctx.arc(x,y,r*.72,0,TAU);ctx.fill();
    }
    ctx.restore();
  }
  function quadro(dt){
    if(!ctx)return;
    const w=canvas.width,h=canvas.height,s=w/1254;
    if(!w||!h)return;
    const delta=Number.isFinite(dt)?clamp(dt,0,.05):0;
    tempo+=delta;idade+=delta;
    ctx.clearRect(0,0,w,h);
    brisa(w,h,s);
    if(selected>=0)aura(w,h,s);
  }
  function limpar(){
    selected=-1;idade=0;tempo=0;
    if(ctx)ctx.clearRect(0,0,canvas.width,canvas.height);
  }
  return {selecionar,quadro,limpar,selecionado:()=>selected};
}
