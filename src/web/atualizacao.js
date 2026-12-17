// Avisa quando existe uma versão nova no ar, para ninguém ficar preso em uma antiga.
(()=>{
'use strict';
const current=document.querySelector('meta[name="rupterya-versao"]')?.content;
if(!current||!location.protocol.startsWith('http'))return;
let shown=false,last=0;
function offer(){
 shown=true;
 const b=document.createElement('button');
 b.type='button';b.id='rp-update';b.textContent='Nova versão disponível · Atualizar';
 b.style.cssText='position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:99999;padding:9px 16px;border:1px solid #d2ad6c;border-radius:6px;background:#1c2420;color:#f4db9d;font:600 14px system-ui;cursor:pointer;box-shadow:0 4px 18px #000a';
 b.onclick=()=>location.reload();document.body.append(b)
}
async function check(){
 if(shown||document.hidden||Date.now()-last<240000)return;
 last=Date.now();
 try{
  const r=await fetch('versao.json',{cache:'no-store'});
  if(r.ok&&(await r.json()).id!==current)offer()
 }catch{}
}
last=Date.now();
setInterval(check,300000);
document.addEventListener('visibilitychange',check)
})();
