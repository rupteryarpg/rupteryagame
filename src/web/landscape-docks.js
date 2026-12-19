(()=>{
'use strict';
const body=document.body, by=id=>document.getElementById(id);
const mq=matchMedia('(orientation:landscape) and (pointer:coarse), (orientation:landscape) and (max-height:600px)');
const visible=el=>!!el&&!el.hidden&&getComputedStyle(el).display!=='none'&&getComputedStyle(el).visibility!=='hidden';
let hunt=null, inv=null, hpbar=null, skillgroup=null, frame=0, active=false;
const root=()=>document.fullscreenElement||document.querySelector('.shell')||body;
const hud=document.createElement('section');hud.id='rp-landscape-vitals';hud.hidden=true;hud.setAttribute('aria-label','Vida, mana e experiência');
hud.innerHTML='<div class="rp-ls-name"><b></b><span></span></div><div class="rp-ls-meter rp-ls-hp"><i></i><span></span></div><div class="rp-ls-meter rp-ls-mp"><i></i><span></span></div><div class="rp-ls-xp"><i></i><span></span></div>';
body.append(hud);
function chooseHunt(){
 const direct=['rp-hunt-panel','rp-hunt-window','rp-hunt-analyzer','rp-hunt-analyser','rp-hunt-analisador','rp-hunt-overlay','huntPanel','huntAnalyzer','rp-hunt'].map(by).filter(Boolean);
 const extra=[...document.querySelectorAll('[id],[class]')].filter(el=>{const s=String(el.id)+' '+String(el.className);return /hunt|analisador/i.test(s)&&/panel|window|analy|analis|overlay|card/i.test(s);});
 return [...new Set([...direct,...extra])].filter(el=>!['BUTTON','INPUT','A','SPAN','LABEL','I'].includes(el.tagName)&&el!==body&&el.querySelector('button')&&el.querySelectorAll('div,span,td').length>=4).sort((a,b)=>{
 const score=x=>((/panel|window|overlay/i.test(x.id)?5:0)+(/hunt|anali/i.test(x.id)?4:0)+(x.querySelectorAll('button').length>1?2:0)+(x.hidden?1:0));return score(b)-score(a);
 })[0]||null;
}
function chooseHealth(){
 const named=[...document.querySelectorAll('[id],[class]')].filter(el=>{
  const s=String(el.id)+' '+String(el.className);
  return /rp-(?:moba-)?(?:vitals|health|player-status|player-hud|status-card|player-card)(?:\s|$)/i.test(s)&&el!==hud&&el.querySelectorAll('div,span,i').length>2;
 });
 const exact=named.find(el=>!el.querySelector('button')&&!el.contains(by('skills')));
 if(exact)return exact;
 const hp=by('hpText'),mp=by('mpText');
 if(hp&&mp){let x=hp.parentElement;while(x&&x!==body){if(x.contains(mp)){if(!x.querySelector('button')&&!x.contains(by('skills')))return x;break;}x=x.parentElement;}}
 return null;
}
function sync(){
 const name=by('playerName')?.textContent||'Aventureiro',level=by('level')?.textContent||'Nv. 1';
 const vals=[name,level,by('hpText')?.textContent||'',by('mpText')?.textContent||'',by('xpText')?.textContent||''];
 const set=(el,value)=>{if(el.textContent!==value)el.textContent=value;};
 set(hud.querySelector('b'),vals[0]);set(hud.querySelector('.rp-ls-name span'),vals[1]);
 const rows=[['hpFill','.rp-ls-hp',vals[2]],['mpFill','.rp-ls-mp',vals[3]],['xpFill','.rp-ls-xp',vals[4]]];
 for(const [id,sel,text] of rows){const row=hud.querySelector(sel),fill=by(id);set(row.querySelector('span'),text);let value=fill?.style.width;if(!value&&fill&&fill.parentElement&&fill.parentElement.clientWidth)value=100*fill.clientWidth/fill.parentElement.clientWidth+'%';if(value&&row.firstElementChild.style.width!==value)row.firstElementChild.style.width=value;}
}
function update(){
 frame=0;const on=mq.matches&&body.classList.contains('rp-moba');
 if(on!==active){active=on;body.classList.toggle('rp-landscape-docks',active);hud.hidden=!active;}
 if(!on){body.classList.remove('rp-ls-inv-open','rp-ls-hunt-open');return;}
 inv=by('rp-inv');
 const agora=performance.now(),procurar=agora-busca>2000
 if((!hunt||!hunt.isConnected)&&procurar){hunt=chooseHunt();if(hunt)hunt.classList.add('rp-ls-hunt');}
 if((!hpbar||!hpbar.isConnected)&&procurar){hpbar=chooseHealth();if(hpbar)hpbar.classList.add('rp-ls-original-health');}
 if(procurar)busca=agora;
 const top=document.querySelector('.top'),bounds=(document.fullscreenElement||document.documentElement).getBoundingClientRect();
 const header=top?Math.ceil(top.getBoundingClientRect().bottom+4):42;
 body.style.setProperty('--rp-ls-top',Math.max(8,header)+'px');
 body.classList.toggle('rp-ls-inv-open',visible(inv));body.classList.toggle('rp-ls-hunt-open',visible(hunt));
 if(document.fullscreenElement&&!document.fullscreenElement.contains(hud))document.fullscreenElement.append(hud);
 else if(!document.fullscreenElement&&hud.parentElement!==body)body.append(hud);
 sync();
}
let busca=-1e9,adiado=0;
function schedule(){if(!frame)frame=requestAnimationFrame(update);}
// Mudanças no DOM (textos de vida, números de dano) acontecem em quase todo quadro; ler o layout em cada uma
// travava o celular. Elas agora juntam e rodam no máximo 4 vezes por segundo.
function scheduleLater(){if(frame||adiado)return;adiado=setTimeout(()=>{adiado=0;schedule()},250);}
mq.addEventListener?.('change',schedule);window.addEventListener('resize',schedule);document.addEventListener('fullscreenchange',schedule);
const watch=new MutationObserver(mutations=>{if(mutations.some(m=>!hud.contains(m.target)&&!(m.target===body&&m.attributeName==='style')))scheduleLater();});
watch.observe(body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class','style'],characterData:true});
setInterval(()=>{if(active){sync();if(visible(inv)!==body.classList.contains('rp-ls-inv-open')||visible(hunt)!==body.classList.contains('rp-ls-hunt-open'))schedule();}},250);
schedule();
})();