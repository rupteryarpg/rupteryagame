
export const SEND_MS=1000/15;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const DURACOES={fire:60,gold:12,guard:6,poison:10,heal:5,spin:2.4,hidden:3.5};
export function lerEstadoRemoto(antigo,estado,agora,vivo=true){
 const out={};
 if(!vivo)return out;
 for(const [k,total] of Object.entries(DURACOES)){
  const v=estado?.[k];if(!Number.isFinite(v)||v<=0)continue;
  const restante=clamp(v,0,total),end=agora+restante,prev=antigo?.[k];
  const start=prev&&prev.end>agora&&Math.abs(prev.end-end)<1.3?prev.start:agora-(total-restante);
  out[k]={start,end};
 }
 return out;
}
export function lerPoseRemota(prev,m,agora){
 if(![m.x,m.z,m.r,agora].every(Number.isFinite))return null;
 const modern=typeof m.ep==='string'&&Number.isSafeInteger(m.q);
 const mesma=prev&&prev.ep===m.ep&&prev.map===m.mp;
 if(modern&&prev&&prev.ep===m.ep&&m.q<=prev.seq)return null;
 let vx=0,vz=0,mode=['Idle','Walk','Run'].includes(m.ml)?m.ml:null;
 if(modern&&Number.isFinite(m.vx)&&Number.isFinite(m.vz)){vx=m.vx;vz=m.vz;}
 else if(mesma){const dt=(agora-prev.at)/1000;if(dt>.01&&dt<.5){vx=(m.x/100-prev.x)/dt;vz=(m.z/100-prev.z)/dt;}}
 if(m.d||mode==='Idle'&&!m.dash){vx=0;vz=0;}
 const speed=Math.hypot(vx,vz);
 if(speed>35){vx*=35/speed;vz*=35/speed;}
 return {x:m.x/100,z:m.z/100,r:m.r/100,vx,vz,mode,rate:Number.isFinite(m.ms)?clamp(m.ms,-2.2,2.2):1,aim:!!m.aim,dash:!!m.dash,map:m.mp,ep:m.ep,seq:m.q,at:agora};
}
export function passoPoseRemota(pos,p,agora,dt){
 if(!p||dt<=0)return {x:pos.x,z:pos.z,speed:0,vx:0,vz:0,mode:'Idle',rate:1};
 dt=clamp(dt,0,.05);const idade=Math.max(0,(agora-p.at)/1000),h=Math.min(.14,idade),viva=idade<.14;
 const x=p.x+p.vx*h,z=p.z+p.vz*h,fx=viva?p.vx*dt:0,fz=viva?p.vz*dt:0;
 const gain=1-Math.exp(-dt*(Math.hypot(p.vx,p.vz)<.15?24:16));
 let dx=fx+(x-pos.x-fx)*gain,dz=fz+(z-pos.z-fz)*gain;
 const max=Math.min(40,Math.max(7,Math.hypot(p.vx,p.vz)+6))*dt,d=Math.hypot(dx,dz);
 if(d>max){dx*=max/d;dz*=max/d;}
 if(!viva&&Math.hypot(x-pos.x,z-pos.z)<.015){dx=x-pos.x;dz=z-pos.z;}
 const speed=Math.hypot(dx,dz)/dt;
 let mode=idade>.26?'Idle':p.mode;
 if(!mode)mode=speed>.25?(speed>2.4?'Run':'Walk'):'Idle';
 if(mode==='Idle'&&!p.dash&&speed>.65&&Math.hypot(x-pos.x,z-pos.z)>.12)mode=speed>2.4?'Run':'Walk';
 return {x:pos.x+dx,z:pos.z+dz,speed,vx:dx/dt,vz:dz/dt,mode,rate:p.rate,aim:p.aim};
}
export function pontoRemoto(obj,names,pos,rot,out,y=1.35,lado=0){
 for(const name of names){
  try{const sock=obj?.sock?.(name);if(sock?.getWorldPosition){sock.getWorldPosition(out);if([out.x,out.y,out.z].every(Number.isFinite))return out;}}catch{}
 }
 return out.set(pos.x+Math.sin(rot)*.45+Math.cos(rot)*lado,y,pos.z+Math.cos(rot)*.45-Math.sin(rot)*lado);
}
