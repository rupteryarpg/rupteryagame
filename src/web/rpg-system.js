(function runtime(data,damage,stats){
 'use strict';
 const byId=Object.fromEntries(data.items.map(i=>[i.id,i])), slots={"Colar":"neck","Capacete":"helmet","Mochila":"bag","Arma principal":"weapon","Peitoral":"chest","Arma secundária / escudo":"offhand","Anel":"ring","Calça":"legs","Munição / acessório":"extra","Botas":"boots"};
 const starts={glad:"iron_sword",cent:"iron_sword",arch:"short_bow",hammer:"iron_hammer",lance:"iron_spear",pal:"iron_sword",sam:"iron_katana"};
 const label={weapon:"Arma",helmet:"Capacete",chest:"Peitoral",legs:"Calça",boots:"Botas",offhand:"Secundária",neck:"Colar",ring:"Anel",bag:"Mochila",extra:"Acessório"};
 const panel=document.getElementById("rp-inv"), grid=document.getElementById("rp-bag-grid"), art=document.getElementById("rp-inv-art");
 let lastOwner=null,lastLevel=0,lastCombat=-100,gear={},bag=[],s=null,lastTarget=null,lastDraw="";
 const style=document.createElement("style");style.textContent=`#rp-rpg-summary{margin-top:4px;border:1px solid #80683d;background:#171c19;color:#e9d6a8;font:11px monospace;padding:6px}#rp-rpg-summary summary{cursor:pointer;color:#f0d29a;font-weight:bold}#rp-rpg-stats{display:grid;grid-template-columns:1fr auto;gap:4px 8px;margin-top:7px}#rp-rpg-stats b{color:#f6e2b9;text-align:right}#rp-rpg-types{font-size:10px;line-height:1.5;padding-top:6px;color:#c7bb9d}#rp-inv.collapsed #rp-rpg-summary{display:none}#rp-inv-art button.rp-has-item{display:grid;place-items:center}#rp-inv-art button.rp-has-item .rp-slot-icon{width:86%;height:86%;display:grid;place-items:center;background:#292c22;border:1px solid #7a6744;pointer-events:none}#rp-inv-art button.rp-has-item .rp-item-icon{width:87%;height:87%;max-width:44px;max-height:44px}#rp-inv .rp-item-icon{display:block;width:32px;height:32px;background-image:url('items.svg?v=1');background-size:800% 400%;image-rendering:pixelated;background-repeat:no-repeat;pointer-events:none}#rp-bag-grid .rp-item-cell{position:relative;min-width:0;min-height:0;aspect-ratio:1;display:grid;place-items:center;padding:0;border:1px solid #796846;border-radius:0;background:#171b16;box-shadow:inset 1px 1px #0a0b09,inset -1px -1px #464236}#rp-bag-grid .rp-item-cell:hover,#rp-bag-grid .rp-item-cell:focus-visible{border-color:#e6c575}#rp-bag-grid .rp-item-cell .rp-item-icon{width:88%;height:88%}#rp-bag-grid .rp-item-cell[data-rarity=incomum]{border-color:#82ab72}#rp-bag-grid .rp-item-cell[data-rarity=raro]{border-color:#729acb}#rp-gear-note{font-size:10px;color:#c8b998;line-height:1.35;margin:5px 0}#rp-bag-remove{font:10px monospace;margin-top:6px;padding:4px 6px;border-radius:0}#rp-rpg-loot{margin:4px 0;color:#ddc18c;font:10px monospace}#rp-inv.collapsed #rp-gear-note{display:none}@media(max-width:670px){#rp-inv #rp-rpg-summary{font-size:10px}#rp-inv #rp-bag-grid .rp-item-cell .rp-item-icon{width:82%;height:82%}}`;
 document.head.append(style);
 const detail=document.createElement("details");detail.id="rp-rpg-summary";detail.innerHTML='<summary>Atributos do personagem</summary><div id="rp-rpg-stats"></div><div id="rp-rpg-types"></div>';
 panel?.insertBefore(detail,document.getElementById("rp-bag"));
 const bagPanel=document.getElementById("rp-bag");
 const info=document.createElement("p");info.id="rp-gear-note";info.textContent="Clique/toque no item para equipar. Toque no slot equipado para devolver à mochila.";
 bagPanel?.insertBefore(info,grid);
 const removePack=document.createElement("button");removePack.id="rp-bag-remove";removePack.type="button";removePack.textContent="Desequipar mochila";removePack.hidden=true;bagPanel?.append(removePack);
 const hint=document.getElementById("rp-inv-hint");
 function message(msg){if(hint){hint.textContent=msg;hint.hidden=false;}if(p&&!p.dead)notify(msg);}
 function icon(item){const el=document.createElement("i");el.className="rp-item-icon";el.setAttribute("aria-hidden","true");el.style.backgroundPosition=(item.index%8/7*100)+"% "+(Math.floor(item.index/8)/3*100)+"%";return el;}
 const keys={atk:"Dano",def:"Defesa física",mdef:"Defesa mágica",hp:"Vida",mp:"Mana",haste:"Vel. ataque",move:"Vel. movimento",capacity:"Espaços"};
 function itemDescription(item){let a=[item.name,"Nv. "+item.level+" · "+label[item.slot]+" · "+item.rarity];for(const [k,v] of Object.entries(item.stats)){if(keys[k])a.push("+"+v+(k==="haste"||k==="move"?"%":"")+" "+keys[k]);else if(k==="elements"||k==="resist")for(const [kind,val] of Object.entries(v))a.push("+"+val+"% "+(k==="resist"?"resistência a ":"dano de ")+(data.labels[kind]||kind));}if(item.allowed)a.push("Classe: "+item.allowed.map(id=>classes.find(c=>c.id===id)?.name||id).join(", "));return a.join(" · ");}
 function recalc(){
  if(!p)return;
  const base=classes.find(c=>c.id===p.id);if(!base)return;
  s=stats(base,p.level,gear,data);
  const oldHp=p.maxhp,oldMp=p.maxmp;
  p.maxhp=s.hp;p.maxmp=s.mp;
  if(!p.dead){p.hp=Math.max(1,Math.min(p.maxhp,p.hp+Math.max(0,p.maxhp-oldHp)));p.mp=Math.max(0,Math.min(p.maxmp,p.mp+Math.max(0,p.maxmp-oldMp)));}
  p.c={...base,rate:s.rate,speed:s.speed};
  p.rpg=s;lastLevel=p.level;
 }
 function ensure(){
  if(!p)return false;
  if(lastOwner!==p){
   lastOwner=p;gear={};bag=[byId[starts[p.id]],byId.leather_armor,byId.leather_boots,byId.copper_ring,byId.cloth_pack].filter(Boolean);lastCombat=-100;lastTarget=null;lastDraw="";recalc();drawBag();drawSlots();
  }else if(lastLevel!==p.level)recalc();
  return !!s;
 }
 function canChange(){if(!p||p.dead)return false;return !p.pendingHit&&!shots.some(q=>!q.done)&&worldTime-lastCombat>=2.5;}
 function equip(index){
  if(!ensure())return;const item=bag[index];if(!item)return;
  if(!canChange()){message("Aguarde sair do combate para trocar equipamentos.");return;}
  if(p.level<item.level){message("Nível "+item.level+" necessário.");return;}
  if(item.allowed&&!item.allowed.includes(p.id)){message("Item incompatível com sua classe.");return;}
  const old=gear[item.slot], newCapacity=19+(item.slot==="bag"?(item.stats.capacity||0):(gear.bag?.stats.capacity||0));
  const remaining=bag.length-(old?0:1);if(remaining>newCapacity){message("Mochila sem espaço para a troca.");return;}
  if(old)bag[index]=old;else bag.splice(index,1);gear[item.slot]=item;recalc();drawBag();drawSlots();drawStats(true);message(item.name+" equipado.");
 }
 function unequip(key){
  if(!ensure()||!gear[key])return;
  if(!canChange()){message("Aguarde sair do combate para trocar equipamentos.");return;}
  const cap=key==="bag"?19:s.capacity;if(bag.length+1>cap){message("Mochila cheia.");return;}
  const old=gear[key];delete gear[key];bag.push(old);recalc();drawBag();drawSlots();drawStats(true);message(old.name+" removido.");
 }
 function drawBag(){
  if(!grid||!s)return;
  while(grid.children.length>1)grid.lastChild.remove();
  for(let i=0;i<s.capacity;i++){
   const item=bag[i],cell=document.createElement("button");cell.type="button";cell.className="rp-item-cell";
   if(item){cell.dataset.rarity=item.rarity;cell.title=itemDescription(item);cell.setAttribute("aria-label","Equipar "+item.name);cell.append(icon(item));cell.onclick=()=>equip(i);cell.addEventListener("contextmenu",e=>{e.preventDefault();message(itemDescription(item));});}
   else{cell.disabled=true;cell.setAttribute("aria-label","Espaço vazio");}grid.append(cell);
  }removePack.hidden=!gear.bag;
 }
 function drawSlots(){
  if(!art)return;
  for(const b of art.querySelectorAll("button")){
   const key=slots[b.getAttribute("aria-label")];if(!key)continue;
   b.querySelector(".rp-slot-icon")?.remove();
   const item=gear[key];b.classList.toggle("rp-has-item",!!item);
   if(item){const layer=document.createElement("span");layer.className="rp-slot-icon";layer.append(icon(item));b.append(layer);b.title=itemDescription(item);}
   else b.title=Object.keys(slots).find(n=>slots[n]===key)+" · vazio";
  }
 }
 art?.addEventListener("click",e=>{
  const b=e.target.closest("button"),key=b&&slots[b.getAttribute("aria-label")];
  if(!key||key==="bag"||!gear[key])return;
  e.stopImmediatePropagation();e.preventDefault();unequip(key);
 },true);
 removePack.onclick=()=>unequip("bag");
 function drawStats(force=false){
  if(!p||!s)return;
  const targetStats=target&&!target.dead?data.mobs[target.id]:null;
  const signature=[p.id,p.level,...Object.values(gear).map(x=>x.id),target?.id,!!target?.dead].join("|");if(!force&&signature===lastDraw)return;lastDraw=signature;
  const st=document.getElementById("rp-rpg-stats");
  const vals=[["Dano base",s.atk],["Tipo físico",data.labels[s.kind]],["Ataques / s",(1/s.rate).toFixed(2)],["Movimento",(s.speed/32).toFixed(2)+" SQM/s"],["Def. física",s.def],["Def. mágica",s.mdef],["Vida máxima",s.hp],["Mana máxima",s.mp]];
  if(st){st.replaceChildren();for(const [name,value] of vals){const a=document.createElement("span"),b=document.createElement("b");a.textContent=name;b.textContent=value;st.append(a,b);}}
  const types=document.getElementById("rp-rpg-types");if(types){types.replaceChildren();const text=(v)=>{const d=document.createElement("div");d.textContent=v;types.append(d);};
   for(const [k,v] of Object.entries(s.elements))text("+"+v+"% de "+data.labels[k]);for(const [k,v] of Object.entries(s.resist))text("Resistência "+data.labels[k]+": +"+v+"%");
   if(targetStats){text("Alvo: "+target.cfg.name+" · Nv. "+targetStats.level+" · "+targetStats.family);text("Dano: "+data.labels[targetStats.kind]+" | Def. "+targetStats.def+" / "+targetStats.mdef);for(const [k,v] of Object.entries(targetStats.resist))if(v)text(data.labels[k]+": "+(v>0?"resiste "+v+"%":"fraco "+(-v)+"%"));}
  }
  const d=document.getElementById("statDmg"),sp=document.getElementById("statSpeed"),hp=document.getElementById("statHp");if(d)d.textContent=s.atk;if(sp)sp.textContent=(s.speed/32).toFixed(2)+" SQM/s";if(hp)hp.textContent=s.hp;
 }
 function drop(m){if(!s||bag.length>=s.capacity||Math.random()>.20)return;const lvl=data.mobs[m.id]?.level||1;const eligible=data.items.filter(i=>i.level<=Math.min(8,lvl+3)&&(!i.allowed||i.allowed.includes(p.id)));if(!eligible.length)return;
  const rare=eligible.filter(i=>i.level>=5),common=eligible.filter(i=>i.level<5),pool=rare.length&&Math.random()<.22?rare:common.length?common:eligible;
  const item=pool[Math.floor(Math.random()*pool.length)];bag.push(item);drawBag();log("Loot: "+item.name,"good");
 }
 const oldDamageMob=damageMob,oldDamagePlayer=damagePlayer;
 baseDamage=function(){return ensure()?s.atk:0;};
 damageMob=function(m,n){if(!m||m.dead||m.passive||!ensure()||!Number.isFinite(n)||n<=0)return;
  lastCombat=worldTime;const parts={[s.kind]:n};for(const [kind,percent] of Object.entries(s.elements))parts[kind]=(parts[kind]||0)+n*percent/100;
  const result=damage(parts,data.mobs[m.id]||{def:0,mdef:0,resist:{}});const index=floaters.length;
  oldDamageMob(m,result.total);if(floaters[index]){const elemental=Object.keys(parts).find(k=>k!==s.kind);if(elemental)floaters[index].color=data.colors[elemental];}
  if(m.dead){if(lastLevel!==p.level)recalc();drop(m);drawStats(true);}
 };
 damagePlayer=function(n,m){if(!ensure()||p.dead||!Number.isFinite(n)||n<=0)return;lastCombat=worldTime;const kind=data.mobs[m?.id]?.kind||"physical";const v=damage({[kind]:n},s),index=floaters.length;oldDamagePlayer(v.total,m);if(floaters[index]&&["fire","dark","ice","holy","nature","poison"].includes(kind))floaters[index].color=data.colors[kind];};
 const prevUI=updateUI;updateUI=function(){ensure();prevUI();drawStats();};
 const prevUpdate=update;update=function(dt){ensure();prevUpdate(dt);};
 const oldSelect=selectClass;selectClass=function(i,announce){oldSelect(i,announce);ensure();drawStats(true);};
 window.rupteryaRPG={items:data.items,monsterTypes:data.mobs,stats:()=>ensure()?JSON.parse(JSON.stringify(s)):null,equipment:()=>Object.fromEntries(Object.entries(gear).map(([k,v])=>[k,v.id])),bag:()=>bag.map(v=>v.id),calculateDamage:damage,restore:function(saved){if(!ensure()||!saved)return false;const next={};for(const [key,id] of Object.entries(saved.equipment||{})){const item=byId[id];if(item&&item.slot===key&&item.level<=p.level&&(!item.allowed||item.allowed.includes(p.id)))next[key]=item;}gear=next;recalc();bag=(Array.isArray(saved.bag)?saved.bag:[]).slice(0,s.capacity).map(id=>byId[id]).filter(Boolean);lastDraw="";drawBag();drawSlots();drawStats(true);return true;}};
 if(typeof p!=="undefined"&&p){ensure();drawStats(true);}
})({"classes":{"glad":[9,5,"slash"],"cent":[15,8,"blunt"],"arch":[4,4,"pierce"],"hammer":[8,4,"blunt"],"lance":[8,5,"pierce"],"pal":[12,11,"slash"],"sam":[5,5,"slash"]},"mobs":{"liz":{"level":1,"family":"Reptil","def":9,"mdef":4,"kind":"pierce","resist":{"slash":-10,"pierce":10,"blunt":-5,"fire":-15,"ice":10,"poison":25,"nature":10}},"kob":{"level":2,"family":"Humanoide","def":13,"mdef":6,"kind":"slash","resist":{"blunt":-15,"pierce":10,"fire":5,"ice":-10}},"fly":{"level":5,"family":"Demonio","def":12,"mdef":17,"kind":"fire","resist":{"fire":45,"holy":-35,"ice":-20,"dark":25}},"tiny":{"level":3,"family":"Demonio","def":14,"mdef":10,"kind":"blunt","resist":{"fire":35,"holy":-30,"ice":-15,"dark":20}},"blood":{"level":4,"family":"Sangue","def":16,"mdef":12,"kind":"dark","resist":{"slash":10,"holy":-25,"fire":-20,"poison":35,"dark":40,"nature":-10}}},"items":[{"id":"iron_sword","name":"Espada de Ferro","slot":"weapon","art":"sword","palette":"iron","level":1,"stats":{"atk":6,"kind":"slash"},"allowed":["glad","cent","pal"],"index":0,"x":0,"y":0,"rarity":"comum"},{"id":"iron_spear","name":"Lança de Ferro","slot":"weapon","art":"spear","palette":"iron","level":1,"stats":{"atk":7,"kind":"pierce"},"allowed":["lance"],"index":1,"x":32,"y":0,"rarity":"comum"},{"id":"short_bow","name":"Arco Curto","slot":"weapon","art":"bow","palette":"wood","level":1,"stats":{"atk":5,"kind":"pierce"},"allowed":["arch"],"index":2,"x":64,"y":0,"rarity":"comum"},{"id":"iron_hammer","name":"Martelo de Ferro","slot":"weapon","art":"hammer","palette":"iron","level":1,"stats":{"atk":8,"kind":"blunt"},"allowed":["hammer"],"index":3,"x":96,"y":0,"rarity":"comum"},{"id":"iron_katana","name":"Katana de Ferro","slot":"weapon","art":"katana","palette":"iron","level":1,"stats":{"atk":6,"kind":"slash"},"allowed":["sam"],"index":4,"x":128,"y":0,"rarity":"comum"},{"id":"steel_sword","name":"Espada de Aço","slot":"weapon","art":"sword","palette":"steel","level":5,"stats":{"atk":13,"kind":"slash","haste":4},"allowed":["glad","cent","pal"],"index":5,"x":160,"y":0,"rarity":"incomum"},{"id":"holy_sword","name":"Espada da Aurora","slot":"weapon","art":"sword","palette":"holy","level":8,"stats":{"atk":15,"kind":"slash","elements":{"holy":20}},"allowed":["glad","cent","pal"],"index":6,"x":192,"y":0,"rarity":"raro"},{"id":"fire_spear","name":"Lança das Brasas","slot":"weapon","art":"spear","palette":"fire","level":8,"stats":{"atk":16,"kind":"pierce","elements":{"fire":20}},"allowed":["lance"],"index":7,"x":224,"y":0,"rarity":"raro"},{"id":"ice_bow","name":"Arco Glacial","slot":"weapon","art":"bow","palette":"ice","level":8,"stats":{"atk":13,"kind":"pierce","elements":{"ice":20},"haste":5},"allowed":["arch"],"index":8,"x":0,"y":32,"rarity":"raro"},{"id":"shadow_katana","name":"Katana Sombria","slot":"weapon","art":"katana","palette":"dark","level":8,"stats":{"atk":15,"kind":"slash","elements":{"dark":20},"haste":5},"allowed":["sam"],"index":9,"x":32,"y":32,"rarity":"raro"},{"id":"iron_helm","name":"Elmo de Ferro","slot":"helmet","art":"helmet","palette":"iron","level":1,"stats":{"def":6,"hp":10},"allowed":null,"index":10,"x":64,"y":32,"rarity":"comum"},{"id":"steel_helm","name":"Elmo de Aço","slot":"helmet","art":"helmet","palette":"steel","level":5,"stats":{"def":12,"mdef":3,"hp":20},"allowed":null,"index":11,"x":96,"y":32,"rarity":"incomum"},{"id":"leather_armor","name":"Peitoral de Couro","slot":"chest","art":"armor","palette":"wood","level":1,"stats":{"def":7,"mdef":2,"hp":15},"allowed":null,"index":12,"x":128,"y":32,"rarity":"comum"},{"id":"steel_armor","name":"Armadura de Aço","slot":"chest","art":"armor","palette":"steel","level":5,"stats":{"def":17,"mdef":5,"hp":35},"allowed":null,"index":13,"x":160,"y":32,"rarity":"incomum"},{"id":"leather_legs","name":"Calças de Couro","slot":"legs","art":"legs","palette":"wood","level":1,"stats":{"def":4,"hp":5},"allowed":null,"index":14,"x":192,"y":32,"rarity":"comum"},{"id":"steel_legs","name":"Grevas de Aço","slot":"legs","art":"legs","palette":"steel","level":5,"stats":{"def":11,"mdef":3,"hp":15},"allowed":null,"index":15,"x":224,"y":32,"rarity":"incomum"},{"id":"leather_boots","name":"Botas de Couro","slot":"boots","art":"boots","palette":"wood","level":1,"stats":{"def":3,"move":4},"allowed":null,"index":16,"x":0,"y":64,"rarity":"comum"},{"id":"swift_boots","name":"Botas do Vento","slot":"boots","art":"boots","palette":"nature","level":5,"stats":{"def":6,"move":12},"allowed":null,"index":17,"x":32,"y":64,"rarity":"incomum"},{"id":"iron_shield","name":"Escudo de Ferro","slot":"offhand","art":"shield","palette":"iron","level":1,"stats":{"def":9,"mdef":3},"allowed":["glad","cent","pal"],"index":18,"x":64,"y":64,"rarity":"comum"},{"id":"ward_shield","name":"Escudo do Guardião","slot":"offhand","art":"shield","palette":"holy","level":6,"stats":{"def":18,"mdef":12,"resist":{"holy":10,"dark":10}},"allowed":["glad","cent","pal"],"index":19,"x":96,"y":64,"rarity":"incomum"},{"id":"copper_ring","name":"Anel de Cobre","slot":"ring","art":"ring","palette":"wood","level":1,"stats":{"atk":2,"hp":8},"allowed":null,"index":20,"x":128,"y":64,"rarity":"comum"},{"id":"venom_ring","name":"Anel Venenoso","slot":"ring","art":"ring","palette":"nature","level":5,"stats":{"atk":3,"elements":{"poison":12}},"allowed":null,"index":21,"x":160,"y":64,"rarity":"incomum"},{"id":"ember_ring","name":"Anel de Brasa","slot":"ring","art":"ring","palette":"fire","level":5,"stats":{"atk":3,"elements":{"fire":12}},"allowed":null,"index":22,"x":192,"y":64,"rarity":"incomum"},{"id":"silver_neck","name":"Colar de Prata","slot":"neck","art":"neck","palette":"steel","level":1,"stats":{"mdef":5,"mp":10},"allowed":null,"index":23,"x":224,"y":64,"rarity":"comum"},{"id":"holy_neck","name":"Colar da Luz","slot":"neck","art":"neck","palette":"holy","level":6,"stats":{"mdef":9,"mp":18,"elements":{"holy":10},"resist":{"dark":15}},"allowed":null,"index":24,"x":0,"y":96,"rarity":"incomum"},{"id":"shadow_neck","name":"Colar Sombrio","slot":"neck","art":"neck","palette":"dark","level":6,"stats":{"mdef":9,"mp":18,"elements":{"dark":10},"resist":{"fire":10}},"allowed":null,"index":25,"x":32,"y":96,"rarity":"incomum"},{"id":"arrow_quiver","name":"Aljava de Caça","slot":"extra","art":"quiver","palette":"wood","level":1,"stats":{"atk":4,"haste":3},"allowed":["arch"],"index":26,"x":64,"y":96,"rarity":"comum"},{"id":"nature_quiver","name":"Aljava Espinhosa","slot":"extra","art":"quiver","palette":"nature","level":6,"stats":{"atk":7,"elements":{"nature":15}},"allowed":["arch"],"index":27,"x":96,"y":96,"rarity":"incomum"},{"id":"cloth_pack","name":"Mochila de Couro","slot":"bag","art":"bag","palette":"wood","level":1,"stats":{"capacity":4},"allowed":null,"index":28,"x":128,"y":96,"rarity":"comum"},{"id":"hunter_pack","name":"Mochila do Caçador","slot":"bag","art":"bag","palette":"nature","level":5,"stats":{"capacity":8},"allowed":null,"index":29,"x":160,"y":96,"rarity":"incomum"},{"id":"storm_hammer","name":"Martelo da Tempestade","slot":"weapon","art":"hammer","palette":"ice","level":8,"stats":{"atk":20,"kind":"blunt","elements":{"ice":20}},"allowed":["hammer"],"index":30,"x":192,"y":96,"rarity":"raro"},{"id":"bronze_charm","name":"Talismã de Bronze","slot":"extra","art":"charm","palette":"holy","level":1,"stats":{"mdef":4,"mp":8},"allowed":null,"index":31,"x":224,"y":96,"rarity":"comum"}],"colors":{"slash":"#ffe3ae","pierce":"#ffe3ae","blunt":"#ffe3ae","physical":"#ffe3ae","fire":"#ff9651","ice":"#8edcff","holy":"#ffe683","dark":"#bc8cff","nature":"#99dd75","poison":"#c895ec","magic":"#a3b9ff"},"labels":{"slash":"Corte","pierce":"Perfuração","blunt":"Impacto","physical":"Físico","magic":"Mágico","fire":"Fogo","ice":"Gelo","holy":"Sagrado","dark":"Sombrio","nature":"Natureza","poison":"Veneno"}},function calculateDamage(parts,defender){
 const physical=new Set(["slash","pierce","blunt","physical"]);
 const result={total:0,parts:{}};
 for(const [kind,value] of Object.entries(parts)){
  const raw=Math.max(0,Number(value)||0);if(!raw)continue;
  const defense=Math.max(0,Number(physical.has(kind)?defender.def:defender.mdef)||0);
  const resistance=Math.max(-60,Math.min(80,Number(defender.resist?.[kind])||0));
  const final=raw*100/(100+defense)*(1-resistance/100);
  result.parts[kind]=final;result.total+=final;
 }
 result.total=Math.max(1,Math.round(result.total));return result;
},function getStats(base,level,equipment,data){
 const c=data.classes[base.id]||[5,5,"slash"];
 const n=Math.max(0,level-1);
 const out={atk:base.dmg+3*n,def:c[0]+n,mdef:c[1]+Math.floor(.8*n),kind:c[2],hp:base.hp+15*n,mp:base.mp+8*n,haste:0,move:0,capacity:19,elements:{},resist:{}};
 for(const item of Object.values(equipment)){
  if(!item)continue;
  const s=item.stats;
  for(const k of ["atk","def","mdef","hp","mp","haste","move","capacity"])out[k]+=(s[k]||0);
  if(s.kind)out.kind=s.kind;
  for(const k of ["elements","resist"])for(const [type,value] of Object.entries(s[k]||{}))out[k][type]=(out[k][type]||0)+value;
 }
 out.haste=Math.min(40,out.haste);out.move=Math.min(30,out.move);
 out.rate=Math.max(.45,base.rate/(1+out.haste/100));out.speed=base.speed*(1+out.move/100);
 return out;
});