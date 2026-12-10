
export function limitarPresenca(intervalo=12000){
 let proximo=0;const pendentes=new Map(),enviados=new Map();
 const chave=d=>JSON.stringify(d);
 return {
  registrar(c,d,agora){pendentes.delete(c);enviados.set(c,chave(d));proximo=agora+intervalo;},
  pedir(c,d){if(enviados.get(c)===chave(d))pendentes.delete(c);else pendentes.set(c,{...d});},
  remover(c,agora){pendentes.delete(c);enviados.delete(c);proximo=Math.max(proximo,agora+intervalo);},
  retirar(agora){if(agora<proximo||!pendentes.size)return null;const [c,d]=pendentes.entries().next().value;this.registrar(c,d,agora);return {c,d};},
  falhou(c){enviados.delete(c);}
 };
}
export function proximoEnvio(prev,now,intervalo){return prev>0&&now>=prev&&now-prev<intervalo?prev+intervalo:now+intervalo;}
export function mediaEnvio(valores){const a=valores.filter(v=>Number.isFinite(v)&&v>0&&v<5000);return a.length?1000*a.length/a.reduce((s,v)=>s+v,0):0;}
export function podeEnviarFoto(conectado,estado){return conectado&&estado==='joined';}
