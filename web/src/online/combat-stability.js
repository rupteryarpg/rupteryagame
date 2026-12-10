
const finite=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
export function posicaoCajado(heroi,pos,rot,out){
 try{
  const s=heroi?.sock?.('OrbSocket');
  if(s&&typeof s.getWorldPosition==='function'){
   s.getWorldPosition(out);
   if(finite(out))return out;
  }
 }catch(e){/* modelo incompleto: a origem alternativa continua valida */}
 const a=Number.isFinite(rot)?rot:0;
 return out.set(pos.x+Math.sin(a)*.5,1.35,pos.z+Math.cos(a)*.5);
}
export function duracaoBola(a,b){
 if(!finite(a)||!finite(b))return null;
 return Math.max(.06,Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)/13);
}
export function passoRemoto(pos,alvo,dt){
 if(!finite(pos)||!finite(alvo)||!Number.isFinite(dt)||dt<=0)return {x:pos.x,z:pos.z,vx:0,vz:0,speed:0};
 const delta=Math.min(.05,dt),dx=alvo.x-pos.x,dz=alvo.z-pos.z,d=Math.hypot(dx,dz);
 // Mesmo filtro original, sem o salto de 4m e sem buffer de rede.
 const k=d>1e-6?Math.min(1-Math.exp(-delta*10),9*delta/d):0;
 const vx=dx*k/delta,vz=dz*k/delta;
 return {x:pos.x+dx*k,z:pos.z+dz*k,vx,vz,speed:Math.hypot(vx,vz)};
}
export function executarEfeitoSeguro(nome,f,reportar){
 try{return f()}catch(e){reportar(nome,e);return undefined;}
}
