const q=new URLSearchParams(location.search),j=q.get('j')||'mochila',F=window.FOTO
document.body.className=F.corpo.replace(innerWidth>innerHeight?'':'rp-landscape-docks','');document.body.style.cssText='background:#2b3a2b;margin:0;height:100vh;overflow:hidden'
document.body.insertAdjacentHTML('beforeend',F[j]||'<p>sem foto</p>')
const D={'.al-lado':1,'.cd-lista':1,'#rp-pets':1,'#sl-room':1,'#ol-guide section':1,'#ol-dest':1,'.of-forja':1},S=['#kt-cargo','.rw-cargo','#kt-rows','.dp-lado .al-grade','.lt-rola','.of-lista','#kt-joi-l','#mk-l','.wk-lista']
const ligar=()=>{for(const s of [...S,...Object.keys(D)])for(const e of document.querySelectorAll(s)){if(s==='.dp-lado .al-grade'&&e.closest('.lt-rola'))continue;if(!e.closest('[hidden]'))RPPassa.liga(e,{dentro:!!D[s]}),RPPassa.mede(e)}}
const d=document.querySelector('dialog');if(d){d.removeAttribute('open');d.showModal();d.classList.remove('lt-vazio')}
const lugar=()=>{const n=document.getElementById('kt-gear');if(!n)return;const edge=innerWidth-12,top=innerHeight<525?42:60,b=(v,a,c)=>Math.max(a,Math.min(c,v)),w=b(520,Math.min(320,innerWidth-8),innerWidth-8);let h=700;if(w<=445)h=document.getElementById('kt-cargo').classList.contains('rp-passando')?710:666;if(innerHeight<520)h=Math.min(h,innerHeight-top-6);h=b(h,Math.min(240,innerHeight-8),innerHeight-8)
 for(const [k,v] of Object.entries({zoom:1,position:'fixed',right:'auto',bottom:'auto',left:b(edge-w,4,innerWidth-4-w)+'px',top:b(top,4,innerHeight-4-h)+'px',width:w+'px',height:h+'px'}))n.style.setProperty(k,v,'important')}
if(j!=='bolsas')for(const n of document.querySelectorAll('.rw-window:not(#kt-gear)'))n.hidden=true
lugar();ligar();lugar();setTimeout(()=>{ligar();lugar()},300)
if(q.get('p'))setTimeout(()=>{for(let n=0;n<+q.get('p');n++)document.querySelectorAll('.pa-vai').forEach(b=>b.click())},500)
