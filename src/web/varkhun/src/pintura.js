const pi=Math.PI,tau=pi*2,round=Math.round
function box(x,y,w,h,color){g.fillStyle=color;g.fillRect(round(x),round(y),round(w),round(h))}
function line(ax,ay,bx,by,c,w=1){
 g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(round(ax)+.5,round(ay)+.5);g.lineTo(round(bx)+.5,round(by)+.5);g.stroke()
}
function gem(x,y,h,c){for(let i=-h;i<=h;i++){let r=h-Math.abs(i);box(x-r,y+i,2*r+1,1,c)}}
function text(s,x,y,c='#fff',size=10){
 g.textAlign='center';g.font='bold '+size+'px system-ui,sans-serif';g.textBaseline='middle';g.lineWidth=2;g.strokeStyle='#0a111c';g.strokeText(s,round(x),round(y));g.fillStyle=c;g.fillText(s,round(x),round(y))
}
function light(x,y,r,color,a=1){
 g.save();g.globalAlpha=a;g.globalCompositeOperation='lighter'
 const gr=g.createRadialGradient(x,y,1,x,y,r)
 gr.addColorStop(0,color);gr.addColorStop(1,color+'00')
 g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);g.restore()
}
function vfx(id,x,y,u,z=1){
 let f=asset.defs[id],n=Math.min(Math.floor(u*f.n),f.n-1)
 if(n<0)return
 g.drawImage(imgs[id],n%f.cols*f.w,Math.floor(n/f.cols)*f.h,f.w,f.h,Math.round(x-f.px*z),Math.round(y-f.py*z),Math.round(f.w*z),Math.round(f.h*z))
}
