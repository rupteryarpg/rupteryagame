(function runtime(data,damage,stats){
 'use strict';
 // Tipos de dano, cores e papéis das classes. Mesmas regras do servidor (servidor/combate-v2.sql).
 // Físico (corte, perfuração, impacto) bate na defesa física; os elementos batem na defesa mágica e na resistência de cada um.
 const TIPOS={physical:['Físico','#f2ead8'],slash:['Corte','#f2ead8'],pierce:['Perfuração','#f2ead8'],blunt:['Impacto','#f2ead8'],
  magic:['Mágico','#b77cff'],fire:['Fogo','#ff8a3d'],ice:['Gelo','#7fd8ff'],holy:['Sagrado','#ffd75a'],dark:['Sombrio','#e0566e'],nature:['Natureza','#c9a35b'],poison:['Veneno','#8ee04f'],true:['Verdadeiro','#fff6c2']};
 const FISICOS=new Set(['slash','pierce','blunt','physical']);
 // Papel de cada classe: crescimento por nível e passiva. tanque aguenta, físico e mágico causam dano, suporte cura.
 const PAPEIS={
  tanque:{nome:'Tanque',cresce:{atk:2.2,def:.6,mdef:.5,hp:14,mp:8},passiva:'Recebe 15% menos dano',reducao:15},
  fisico:{nome:'Dano físico',cresce:{atk:3.4,def:.25,mdef:.25,hp:10,mp:9},passiva:'+5% de chance de crítico',crit:5},
  magico:{nome:'Dano mágico',cresce:{atk:3.6,def:.15,mdef:.8,hp:8,mp:15},passiva:'Ignora 25% da defesa mágica do alvo',pen:25},
  suporte:{nome:'Suporte',cresce:{atk:2.6,def:.25,mdef:.8,hp:10,mp:15},passiva:'+20% de cura',curaPct:20}};
 const CLASSE={glad:['tanque'],dwarf:['tanque'],cent:['tanque'],pal:['tanque'],viking:['fisico'],monk:['fisico'],sam:['fisico'],arch:['fisico'],hammer:['fisico'],lance:['fisico'],
  mage:['magico','magic'],pyro:['magico','fire'],clerig:['suporte','holy']};
 const papel=id=>{const [k,elemento]=CLASSE[id]||['fisico'];return {id:k,elemento,...PAPEIS[k]}};
 window.RPCombate={TIPOS,PAPEIS,papel,fisico:k=>FISICOS.has(k),cor:k=>(TIPOS[k]||TIPOS.physical)[1],nome:k=>(TIPOS[k]||[k])[0],
  canal:k=>FISICOS.has(k)?'Físico':'Mágico',
  // Texto pintado com a cor do tipo de dano. Usado na ficha, na mochila e no alvo.
  tinta(texto,k){const e=document.createElement('span');e.className='rp-tipo';e.style.color=window.RPCombate.cor(k);e.textContent=texto;return e}};
 data.classes.mage=[4,8,"magic"];data.classes.pyro=[3,7,"fire"];data.classes.dwarf=[14,8,"slash"];data.classes.clerig=[6,9,"holy"];data.classes.monk=[9,7,"blunt"];
data.items.push({...data.items.find(i=>i.id==='short_bow'),id:'apprentice_staff',name:'Cajado do Aprendiz',allowed:['mage','pyro','clerig'],stats:{atk:5,kind:'magic'},art:'staff'});

data.classes.viking=[8,4,'blunt'];
for(const item of data.items){
 if(item.allowed?.includes('hammer'))item.allowed.push('viking','dwarf');
}
Object.assign(data.mobs,{
 // Elementos: número positivo resiste, negativo é fraqueza, 100 é imune. reflete devolve essa % do dano do elemento a quem bateu.
 w_rat:{level:2,family:'Fera',def:6,mdef:3,kind:'pierce',resist:{fire:-15,poison:20}},
 w_rat_gigante:{level:7,family:'Fera',def:11,mdef:6,kind:'pierce',resist:{fire:-15,blunt:-10,poison:30}},
 w_slime:{level:12,family:'Gosma',def:16,mdef:10,kind:'poison',resist:{poison:100,nature:40,pierce:35,slash:20,fire:-30,ice:-15}},
 w_slime_azul:{level:20,family:'Gosma',def:22,mdef:16,kind:'ice',resist:{ice:100,poison:40,pierce:35,slash:20,fire:-35,magic:-15}},
 lance:{level:5,family:'Humanoide',def:10,mdef:8,kind:'pierce',resist:{}},
 hammer:{level:14,family:'Humanoide',def:18,mdef:14,kind:'blunt',resist:{}},
 pal:{level:10,family:'Humanoide',def:14,mdef:11,kind:'slash',resist:{}}
});

 for(const item of data.items){
  if(['short_bow','ice_bow'].includes(item.id))item.hands=2;
  Armory.book.set(item.id,item)
 }
 data.items.push(...Armory.entries,...Armory.improved);
 for(const i of data.items)if(i.slot&&i.stats)i.stats=window.RPDefesas.unica(i.stats); // uma defesa só, também nas peças do começo
 const byId=Object.fromEntries(data.items.map(i=>[i.id,i])), slots={"Colar":"neck","Capacete":"helmet","Mochila":"bag","Arma principal":"weapon","Peitoral":"chest","Arma secundária / escudo":"offhand","Anel":"ring","Calça":"legs","Munição / acessório":"extra","Botas":"boots"};
 const starts={monk:"iron_sword",pyro:"apprentice_staff",clerig:"apprentice_staff",dwarf:"iron_hammer",viking:"iron_hammer",mage:"apprentice_staff",glad:"iron_sword",cent:"iron_sword",arch:"short_bow",hammer:"iron_hammer",lance:"iron_spear",pal:"iron_sword",sam:"iron_katana"};
 const label={...Armory.slots,weapon:"Arma",helmet:"Capacete",chest:"Peitoral",legs:"Calça",boots:"Botas",offhand:"Secundária",neck:"Colar",ring:"Anel",bag:"Mochila",extra:"Acessório"};
 const panel=document.getElementById("rp-inv"), grid=document.getElementById("rp-bag-grid"), art=document.getElementById("rp-inv-art");
 let lastOwner=null,lastLevel=0,lastCombat=-100,gear={},bag=[],posicoes=null,s=null,lastTarget=null,lastDraw="";
 const style=document.createElement("style");style.textContent=`#rp-rpg-summary{margin-top:4px;border:1px solid #80683d;background:#171c19;color:#e9d6a8;font:11px monospace;padding:6px}#rp-rpg-summary summary{cursor:pointer;color:#f0d29a;font-weight:bold}#rp-rpg-stats{display:grid;grid-template-columns:1fr auto;gap:4px 8px;margin-top:7px}#rp-rpg-stats b{color:#f6e2b9;text-align:right}#rp-rpg-types{font-size:10px;line-height:1.5;padding-top:6px;color:#c7bb9d}#rp-inv.collapsed #rp-rpg-summary{display:none}#rp-inv-art button.rp-has-item{display:grid;place-items:center}#rp-inv-art button.rp-has-item .rp-slot-icon{width:86%;height:86%;display:grid;place-items:center;background:#1d1e26;border:1px solid #434760;pointer-events:none}#rp-inv-art button.rp-has-item .rp-item-icon{width:87%;height:87%;max-width:44px;max-height:44px}#rp-inv .rp-item-icon{display:block;width:32px;height:32px;background-image:url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNTYiIGhlaWdodD0iMTI4IiB2aWV3Qm94PSIwIDAgMjU2IDEyOCIgc2hhcGUtcmVuZGVyaW5nPSJjcmlzcEVkZ2VzIj48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgwIDApIj48cGF0aCBkPSJNMjcgMkgzMFY4TDE0IDI0TDggMThaIiBmaWxsPSIjMTUxYjIxIi8+PHBhdGggZD0iTTI3IDRIMjhWN0wxNCAyMUwxMSAxOFoiIGZpbGw9IiM4OTk2YTEiLz48cGF0aCBkPSJNMjcgNEgyOFY2TDEzIDIxTDEyIDE5WiIgZmlsbD0iI2NmZGFlMCIvPjxwYXRoIGQ9Ik04IDE2TDE2IDI0TDEzIDI3TDUgMTlaIiBmaWxsPSIjMTUxYjIxIi8+PHBhdGggZD0iTTggMThMMTQgMjRMMTMgMjVMNyAxOVoiIGZpbGw9IiNiNThiNTEiLz48cGF0aCBkPSJNMTAgMjJMMTIgMjRMNiAzMEwyIDI3TDQgMjRaIiBmaWxsPSIjMTUxYjIxIi8+PHBhdGggZD0iTTkgMjRMMTAgMjVMNiAyOEw0IDI3TDYgMjVaIiBmaWxsPSIjNTA1OTY1Ii8+PHJlY3QgeD0iMyIgeT0iMjciIHdpZHRoPSIyIiBoZWlnaHQ9IjIiIGZpbGw9IiNiNThiNTEiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMzIgMCkiPjxwYXRoIGQ9Ik0yNiAySDMwVjZMMjUgMTRMMjEgMTVMNSAzMUwxIDI3TDE4IDEwTDE5IDZaIiBmaWxsPSIjMTUxYjIxIi8+PHBhdGggZD0iTTI1IDRMMjggM0wyNyA3TDIzIDEyTDIwIDExTDIxIDdaIiBmaWxsPSIjODk5NmExIi8+PHBhdGggZD0iTTI2IDRMMjcgNEwyMyAxMEwyMSAxMVoiIGZpbGw9IiNjZmRhZTAiLz48cGF0aCBkPSJNMTggMTJMMjEgMTVMNSAyOUwzIDI3WiIgZmlsbD0iI2I1OGI1MSIvPjxwYXRoIGQ9Ik0xNyAxM0wxOSAxNUw1IDI3TDQgMjZaIiBmaWxsPSIjNTA1OTY1Ii8+PHBhdGggZD0iTTE4IDEwTDIzIDE1TDIxIDE3TDE2IDEyWiIgZmlsbD0iIzg5OTZhMSIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSg2NCAwKSI+PHBhdGggZD0iTTggMkgxOUwyNiA4TDI5IDE4TDI1IDI1TDE3IDMwSDZMNSAyN0wxMiAyNUwyMCAyMEwyMiAxNEwxOCA4TDExIDZINVoiIGZpbGw9IiMyNTFiMTgiLz48cGF0aCBkPSJNOSA0SDE4TDI0IDlMMjcgMThMMjMgMjRMMTcgMjhIOEwxNCAyNUwyMSAyMEwyNCAxNEwyMCA4TDEzIDVaIiBmaWxsPSIjNjg0MzJlIi8+PHBhdGggZD0iTTEwIDRIMTdMMjMgOUwyNSAxN0wyMyAyMEwyNCAxNEwyMCA3WiIgZmlsbD0iI2RiYWM2OCIvPjxwYXRoIGQ9Ik02IDVIOFYyN0g2WiIgZmlsbD0iI2EzNmQ0MSIvPjxwYXRoIGQ9Ik00IDE0SDI1VjE2SDRaIiBmaWxsPSIjYThhZDkxIi8+PHBhdGggZD0iTTI0IDExTDMwIDE1TDI0IDE5WiIgZmlsbD0iI2RiYWM2OCIvPjxyZWN0IHg9IjYiIHk9IjEzIiB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjMjUxYjE4Ii8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDk2IDApIj48cGF0aCBkPSJNMTYgMkgyM0wzMCA5VjE1TDI1IDIwTDE3IDE5TDYgMzFMMSAyNkwxMyAxNEwxMiA4WiIgZmlsbD0iIzE1MWIyMSIvPjxwYXRoIGQ9Ik0xNiA0SDIyTDI4IDEwVjE0TDI0IDE4TDE3IDE3TDE0IDEzVjhaIiBmaWxsPSIjODk5NmExIi8+PHBhdGggZD0iTTE2IDRIMjJMMjYgOEwyMCA4TDE2IDEyTDE0IDEwWiIgZmlsbD0iI2NmZGFlMCIvPjxwYXRoIGQ9Ik0yMCA5TDI4IDEwVjE0TDI0IDE4TDIwIDE2WiIgZmlsbD0iIzUwNTk2NSIvPjxwYXRoIGQ9Ik0xNCAxNUwxOCAxOEw2IDI5TDMgMjZaIiBmaWxsPSIjYjU4YjUxIi8+PHBhdGggZD0iTTEyIDE4TDE0IDIwTDcgMjdMNSAyNVoiIGZpbGw9IiM1MDU5NjUiLz48cmVjdCB4PSIxNiIgeT0iOSIgd2lkdGg9IjIiIGhlaWdodD0iMiIgZmlsbD0iI2I1OGI1MSIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxMjggMCkiPjxwYXRoIGQ9Ik0yNyAySDMwVjhMMjcgMTJMMTQgMjRMMTEgMjFMMjMgMTBaIiBmaWxsPSIjMTUxYjIxIi8+PHBhdGggZD0iTTI3IDRIMjhWOEwyNSAxMkwxNCAyMkwxMiAyMUwyNCA5WiIgZmlsbD0iIzg5OTZhMSIvPjxwYXRoIGQ9Ik0yNyA0SDI4VjZMMTMgMjFMMTIgMTlaIiBmaWxsPSIjY2ZkYWUwIi8+PHBhdGggZD0iTTggMTZMMTYgMjRMMTMgMjdMNSAxOVoiIGZpbGw9IiMxNTFiMjEiLz48cGF0aCBkPSJNOCAxOEwxNCAyNEwxMyAyNUw3IDE5WiIgZmlsbD0iI2I1OGI1MSIvPjxwYXRoIGQ9Ik0xMCAyMkwxMiAyNEw2IDMwTDIgMjdMNCAyNFoiIGZpbGw9IiMxNTFiMjEiLz48cGF0aCBkPSJNOSAyNEwxMCAyNUw2IDI4TDQgMjdMNiAyNVoiIGZpbGw9IiM1MDU5NjUiLz48cmVjdCB4PSIzIiB5PSIyNyIgd2lkdGg9IjIiIGhlaWdodD0iMiIgZmlsbD0iI2I1OGI1MSIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxNjAgMCkiPjxwYXRoIGQ9Ik0yNyAySDMwVjhMMTQgMjRMOCAxOFoiIGZpbGw9IiMxNzIxMjkiLz48cGF0aCBkPSJNMjcgNEgyOFY3TDE0IDIxTDExIDE4WiIgZmlsbD0iIzk0YjNjMyIvPjxwYXRoIGQ9Ik0yNyA0SDI4VjZMMTMgMjFMMTIgMTlaIiBmaWxsPSIjZTBmMWVlIi8+PHBhdGggZD0iTTggMTZMMTYgMjRMMTMgMjdMNSAxOVoiIGZpbGw9IiMxNzIxMjkiLz48cGF0aCBkPSJNOCAxOEwxNCAyNEwxMyAyNUw3IDE5WiIgZmlsbD0iI2Q1YjE2ZSIvPjxwYXRoIGQ9Ik0xMCAyMkwxMiAyNEw2IDMwTDIgMjdMNCAyNFoiIGZpbGw9IiMxNzIxMjkiLz48cGF0aCBkPSJNOSAyNEwxMCAyNUw2IDI4TDQgMjdMNiAyNVoiIGZpbGw9IiM1MjZmODEiLz48cmVjdCB4PSIzIiB5PSIyNyIgd2lkdGg9IjIiIGhlaWdodD0iMiIgZmlsbD0iI2Q1YjE2ZSIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxOTIgMCkiPjxwYXRoIGQ9Ik0yNyAySDMwVjhMMTQgMjRMOCAxOFoiIGZpbGw9IiMzNzI3MTgiLz48cGF0aCBkPSJNMjcgNEgyOFY3TDE0IDIxTDExIDE4WiIgZmlsbD0iI2QzYWQ1MCIvPjxwYXRoIGQ9Ik0yNyA0SDI4VjZMMTMgMjFMMTIgMTlaIiBmaWxsPSIjZmZmMGFkIi8+PHBhdGggZD0iTTggMTZMMTYgMjRMMTMgMjdMNSAxOVoiIGZpbGw9IiMzNzI3MTgiLz48cGF0aCBkPSJNOCAxOEwxNCAyNEwxMyAyNUw3IDE5WiIgZmlsbD0iI2ZkZjRkNiIvPjxwYXRoIGQ9Ik0xMCAyMkwxMiAyNEw2IDMwTDIgMjdMNCAyNFoiIGZpbGw9IiMzNzI3MTgiLz48cGF0aCBkPSJNOSAyNEwxMCAyNUw2IDI4TDQgMjdMNiAyNVoiIGZpbGw9IiM5NjcwMmUiLz48cmVjdCB4PSIzIiB5PSIyNyIgd2lkdGg9IjIiIGhlaWdodD0iMiIgZmlsbD0iI2ZkZjRkNiIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgyMjQgMCkiPjxwYXRoIGQ9Ik0yNiAySDMwVjZMMjUgMTRMMjEgMTVMNSAzMUwxIDI3TDE4IDEwTDE5IDZaIiBmaWxsPSIjMzYxYzE4Ii8+PHBhdGggZD0iTTI1IDRMMjggM0wyNyA3TDIzIDEyTDIwIDExTDIxIDdaIiBmaWxsPSIjZTM2YjM2Ii8+PHBhdGggZD0iTTI2IDRMMjcgNEwyMyAxMEwyMSAxMVoiIGZpbGw9IiNmZmUxOGIiLz48cGF0aCBkPSJNMTggMTJMMjEgMTVMNSAyOUwzIDI3WiIgZmlsbD0iI2Y0YTIzYSIvPjxwYXRoIGQ9Ik0xNyAxM0wxOSAxNUw1IDI3TDQgMjZaIiBmaWxsPSIjOTQzYjI3Ii8+PHBhdGggZD0iTTE4IDEwTDIzIDE1TDIxIDE3TDE2IDEyWiIgZmlsbD0iI2UzNmIzNiIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgwIDMyKSI+PHBhdGggZD0iTTggMkgxOUwyNiA4TDI5IDE4TDI1IDI1TDE3IDMwSDZMNSAyN0wxMiAyNUwyMCAyMEwyMiAxNEwxOCA4TDExIDZINVoiIGZpbGw9IiMxNzI4MzciLz48cGF0aCBkPSJNOSA0SDE4TDI0IDlMMjcgMThMMjMgMjRMMTcgMjhIOEwxNCAyNUwyMSAyMEwyNCAxNEwyMCA4TDEzIDVaIiBmaWxsPSIjM2Y2Yzk1Ii8+PHBhdGggZD0iTTEwIDRIMTdMMjMgOUwyNSAxN0wyMyAyMEwyNCAxNEwyMCA3WiIgZmlsbD0iI2Q3ZmNmZiIvPjxwYXRoIGQ9Ik02IDVIOFYyN0g2WiIgZmlsbD0iIzhhYzhkZiIvPjxwYXRoIGQ9Ik00IDE0SDI1VjE2SDRaIiBmaWxsPSIjZDhlNGVkIi8+PHBhdGggZD0iTTI0IDExTDMwIDE1TDI0IDE5WiIgZmlsbD0iI2Q3ZmNmZiIvPjxyZWN0IHg9IjYiIHk9IjEzIiB3aWR0aD0iNCIgaGVpZ2h0PSI0IiBmaWxsPSIjMTcyODM3Ii8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDMyIDMyKSI+PHBhdGggZD0iTTI3IDJIMzBWOEwyNyAxMkwxNCAyNEwxMSAyMUwyMyAxMFoiIGZpbGw9IiMyNDFhMmQiLz48cGF0aCBkPSJNMjcgNEgyOFY4TDI1IDEyTDE0IDIyTDEyIDIxTDI0IDlaIiBmaWxsPSIjOTc3M2JiIi8+PHBhdGggZD0iTTI3IDRIMjhWNkwxMyAyMUwxMiAxOVoiIGZpbGw9IiNkYWM1ZmEiLz48cGF0aCBkPSJNOCAxNkwxNiAyNEwxMyAyN0w1IDE5WiIgZmlsbD0iIzI0MWEyZCIvPjxwYXRoIGQ9Ik04IDE4TDE0IDI0TDEzIDI1TDcgMTlaIiBmaWxsPSIjZTBiM2VmIi8+PHBhdGggZD0iTTEwIDIyTDEyIDI0TDYgMzBMMiAyN0w0IDI0WiIgZmlsbD0iIzI0MWEyZCIvPjxwYXRoIGQ9Ik05IDI0TDEwIDI1TDYgMjhMNCAyN0w2IDI1WiIgZmlsbD0iIzU5NDA3NyIvPjxyZWN0IHg9IjMiIHk9IjI3IiB3aWR0aD0iMiIgaGVpZ2h0PSIyIiBmaWxsPSIjZTBiM2VmIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDY0IDMyKSI+PHBhdGggZD0iTTExIDNIMjFWNUgyNVY4SDI4VjI2TDI0IDI5SDhMNCAyNlY4SDdWNUgxMVoiIGZpbGw9IiMxNTFiMjEiLz48cGF0aCBkPSJNMTEgNUgyMFY3SDI0VjEwSDI2VjI0TDIzIDI3SDlMNiAyNFYxMEg4VjdIMTFaIiBmaWxsPSIjNTA1OTY1Ii8+PHBhdGggZD0iTTEyIDVIMTlWOEgyM1YxMUg5VjhIMTJaIiBmaWxsPSIjODk5NmExIi8+PHBhdGggZD0iTTEyIDVIMThWN0gxMlogTTggMTFIMjRWMTNIOFoiIGZpbGw9IiNjZmRhZTAiLz48cGF0aCBkPSJNOCAxNUgxM1YyNkg5TDggMjNaIE0xOSAxNUgyNFYyM0wyMyAyNkgxOVoiIGZpbGw9IiM4OTk2YTEiLz48cGF0aCBkPSJNMTUgMTJIMTdWMjdIMTVaIiBmaWxsPSIjYjU4YjUxIi8+PHBhdGggZD0iTTEwIDE2SDE0VjE5SDEwWiBNMTggMTZIMjJWMTlIMThaIiBmaWxsPSIjMTUxYjIxIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDk2IDMyKSI+PHBhdGggZD0iTTExIDNIMjFWNUgyNVY4SDI4VjI2TDI0IDI5SDhMNCAyNlY4SDdWNUgxMVoiIGZpbGw9IiMxNzIxMjkiLz48cGF0aCBkPSJNMTEgNUgyMFY3SDI0VjEwSDI2VjI0TDIzIDI3SDlMNiAyNFYxMEg4VjdIMTFaIiBmaWxsPSIjNTI2ZjgxIi8+PHBhdGggZD0iTTEyIDVIMTlWOEgyM1YxMUg5VjhIMTJaIiBmaWxsPSIjOTRiM2MzIi8+PHBhdGggZD0iTTEyIDVIMThWN0gxMlogTTggMTFIMjRWMTNIOFoiIGZpbGw9IiNlMGYxZWUiLz48cGF0aCBkPSJNOCAxNUgxM1YyNkg5TDggMjNaIE0xOSAxNUgyNFYyM0wyMyAyNkgxOVoiIGZpbGw9IiM5NGIzYzMiLz48cGF0aCBkPSJNMTUgMTJIMTdWMjdIMTVaIiBmaWxsPSIjZDViMTZlIi8+PHBhdGggZD0iTTEwIDE2SDE0VjE5SDEwWiBNMTggMTZIMjJWMTlIMThaIiBmaWxsPSIjMTcyMTI5Ii8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDEyOCAzMikiPjxwYXRoIGQ9Ik0xMCAzSDIyTDI1IDZIMjlMMzEgMTJMMjcgMThMMjQgMTZMMjMgMjlIOUw4IDE2TDUgMThMMSAxMkwzIDZIN1oiIGZpbGw9IiMyNTFiMTgiLz48cGF0aCBkPSJNMTAgNUgxM0wxNiA5TDE5IDVIMjJMMjUgOEgyOEwyOSAxMkwyNiAxNUwyMyAxMkwyMiAyN0gxMEw5IDEyTDYgMTVMMyAxMkw0IDhIN1oiIGZpbGw9IiM2ODQzMmUiLz48cGF0aCBkPSJNMTAgOEwxNiAxMkwyMiA4TDIzIDEzTDIwIDE4SDEyTDkgMTNaIiBmaWxsPSIjYTM2ZDQxIi8+PHBhdGggZD0iTTUgOEg4VjEwSDVaIE0yNCA4SDI3VjEwSDI0WiBNMTEgMTBMMTYgMTNMMjEgMTBWMTJMMTYgMTVMMTEgMTJaIiBmaWxsPSIjZGJhYzY4Ii8+PHBhdGggZD0iTTEwIDE4SDIyVjIwSDEwWiBNMTEgMjNIMjFWMjVIMTFaIiBmaWxsPSIjYThhZDkxIi8+PHJlY3QgeD0iMTUiIHk9IjE4IiB3aWR0aD0iMiIgaGVpZ2h0PSIzIiBmaWxsPSIjZGJhYzY4Ii8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDE2MCAzMikiPjxwYXRoIGQ9Ik0xMCAzSDIyTDI1IDZIMjlMMzEgMTJMMjcgMThMMjQgMTZMMjMgMjlIOUw4IDE2TDUgMThMMSAxMkwzIDZIN1oiIGZpbGw9IiMxNzIxMjkiLz48cGF0aCBkPSJNMTAgNUgxM0wxNiA5TDE5IDVIMjJMMjUgOEgyOEwyOSAxMkwyNiAxNUwyMyAxMkwyMiAyN0gxMEw5IDEyTDYgMTVMMyAxMkw0IDhIN1oiIGZpbGw9IiM1MjZmODEiLz48cGF0aCBkPSJNMTAgOEwxNiAxMkwyMiA4TDIzIDEzTDIwIDE4SDEyTDkgMTNaIiBmaWxsPSIjOTRiM2MzIi8+PHBhdGggZD0iTTUgOEg4VjEwSDVaIE0yNCA4SDI3VjEwSDI0WiBNMTEgMTBMMTYgMTNMMjEgMTBWMTJMMTYgMTVMMTEgMTJaIiBmaWxsPSIjZTBmMWVlIi8+PHBhdGggZD0iTTEwIDE4SDIyVjIwSDEwWiBNMTEgMjNIMjFWMjVIMTFaIiBmaWxsPSIjZDViMTZlIi8+PHJlY3QgeD0iMTUiIHk9IjE4IiB3aWR0aD0iMiIgaGVpZ2h0PSIzIiBmaWxsPSIjZTBmMWVlIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDE5MiAzMikiPjxwYXRoIGQ9Ik01IDNIMjdMMjggOUwyNiAyOUgxN0wxNiAxN0wxNSAyOUg2TDQgOVoiIGZpbGw9IiMyNTFiMTgiLz48cGF0aCBkPSJNNiA1SDI2VjEwTDI0IDI3SDE5TDE3IDE0SDE1TDEzIDI3SDhMNiAxMFoiIGZpbGw9IiM2ODQzMmUiLz48cGF0aCBkPSJNNyAxMEgxM1YxNkwxMSAyM0g4WiBNMTkgMTBIMjVMMjQgMjNIMjFMMTkgMTZaIiBmaWxsPSIjYTM2ZDQxIi8+PHBhdGggZD0iTTYgNkgyNlY5SDZaIiBmaWxsPSIjYThhZDkxIi8+PHJlY3QgeD0iMTQiIHk9IjYiIHdpZHRoPSI0IiBoZWlnaHQ9IjMiIGZpbGw9IiNkYmFjNjgiLz48cGF0aCBkPSJNOCAxN0gxMlYxOUg4WiBNMjAgMTdIMjRWMTlIMjBaIiBmaWxsPSIjZGJhYzY4Ii8+PHBhdGggZD0iTTggMjNIMTJWMjZIOFogTTIwIDIzSDI0VjI2SDIwWiIgZmlsbD0iIzY4NDMyZSIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgyMjQgMzIpIj48cGF0aCBkPSJNNSAzSDI3TDI4IDlMMjYgMjlIMTdMMTYgMTdMMTUgMjlINkw0IDlaIiBmaWxsPSIjMTcyMTI5Ii8+PHBhdGggZD0iTTYgNUgyNlYxMEwyNCAyN0gxOUwxNyAxNEgxNUwxMyAyN0g4TDYgMTBaIiBmaWxsPSIjNTI2ZjgxIi8+PHBhdGggZD0iTTcgMTBIMTNWMTZMMTEgMjNIOFogTTE5IDEwSDI1TDI0IDIzSDIxTDE5IDE2WiIgZmlsbD0iIzk0YjNjMyIvPjxwYXRoIGQ9Ik02IDZIMjZWOUg2WiIgZmlsbD0iI2Q1YjE2ZSIvPjxyZWN0IHg9IjE0IiB5PSI2IiB3aWR0aD0iNCIgaGVpZ2h0PSIzIiBmaWxsPSIjZTBmMWVlIi8+PHBhdGggZD0iTTggMTdIMTJWMTlIOFogTTIwIDE3SDI0VjE5SDIwWiIgZmlsbD0iI2UwZjFlZSIvPjxwYXRoIGQ9Ik04IDIzSDEyVjI2SDhaIE0yMCAyM0gyNFYyNkgyMFoiIGZpbGw9IiM1MjZmODEiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMCA2NCkiPjxwYXRoIGQ9Ik00IDNIMTRMMTUgMTZMMTMgMjBMMTYgMjZMMTQgMzBIMUwwIDI2TDMgMjBaIE0xOCAzSDI4TDI5IDIwTDMyIDI2TDMxIDMwSDE4TDE2IDI2TDE5IDIwTDE3IDE2WiIgZmlsbD0iIzI1MWIxOCIvPjxwYXRoIGQ9Ik01IDVIMTNWMTZMMTEgMjFMMTQgMjZWMjhIMlYyNkw1IDIwWiBNMTkgNUgyN0wyNyAyMEwzMCAyNlYyOEgxOFYyNkwyMSAyMUwxOSAxNloiIGZpbGw9IiM2ODQzMmUiLz48cGF0aCBkPSJNNiA2SDEyVjE1SDZaIE0yMCA2SDI2VjE1SDIwWiBNNSAyMUwxMCAyMUwxMiAyNkgzWiBNMjIgMjFIMjdMMjkgMjZIMjBaIiBmaWxsPSIjYTM2ZDQxIi8+PHBhdGggZD0iTTUgOEgxM1YxMEg1WiBNMTkgOEgyN1YxMEgxOVogTTUgMTVIMTNWMTdINVogTTE5IDE1SDI3VjE3SDE5WiIgZmlsbD0iI2E4YWQ5MSIvPjxwYXRoIGQ9Ik0zIDI3SDEzVjI4SDNaIE0xOSAyN0gyOVYyOEgxOVoiIGZpbGw9IiNkYmFjNjgiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMzIgNjQpIj48cGF0aCBkPSJNNCAzSDE0TDE1IDE2TDEzIDIwTDE2IDI2TDE0IDMwSDFMMCAyNkwzIDIwWiBNMTggM0gyOEwyOSAyMEwzMiAyNkwzMSAzMEgxOEwxNiAyNkwxOSAyMEwxNyAxNloiIGZpbGw9IiMxNTI5MWUiLz48cGF0aCBkPSJNNSA1SDEzVjE2TDExIDIxTDE0IDI2VjI4SDJWMjZMNSAyMFogTTE5IDVIMjdMMjcgMjBMMzAgMjZWMjhIMThWMjZMMjEgMjFMMTkgMTZaIiBmaWxsPSIjNDU2MDQ0Ii8+PHBhdGggZD0iTTYgNkgxMlYxNUg2WiBNMjAgNkgyNlYxNUgyMFogTTUgMjFMMTAgMjFMMTIgMjZIM1ogTTIyIDIxSDI3TDI5IDI2SDIwWiIgZmlsbD0iIzgzYTY2YiIvPjxwYXRoIGQ9Ik01IDhIMTNWMTBINVogTTE5IDhIMjdWMTBIMTlaIE01IDE1SDEzVjE3SDVaIE0xOSAxNUgyN1YxN0gxOVoiIGZpbGw9IiNlN2JlNjMiLz48cGF0aCBkPSJNMyAyN0gxM1YyOEgzWiBNMTkgMjdIMjlWMjhIMTlaIiBmaWxsPSIjY2NlMmEwIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDY0IDY0KSI+PHBhdGggZD0iTTE2IDJMMjkgN1YxN0wyNCAyNEwxNiAzMEw4IDI0TDMgMTdWN1oiIGZpbGw9IiMxNTFiMjEiLz48cGF0aCBkPSJNMTYgNEwyNyA5VjE3TDIyIDIzTDE2IDI3TDEwIDIzTDUgMTdWOVoiIGZpbGw9IiNiNThiNTEiLz48cGF0aCBkPSJNMTYgN0wyNCAxMVYxN0wyMSAyMkwxNiAyNUwxMSAyMkw4IDE3VjExWiIgZmlsbD0iIzUwNTk2NSIvPjxwYXRoIGQ9Ik0xNiA3VjI1TDExIDIyTDggMTdWMTFaIiBmaWxsPSIjODk5NmExIi8+PHBhdGggZD0iTTE1IDlIMTdWMjRIMTVaIE0xMCAxNEgyMlYxNkgxMFoiIGZpbGw9IiNjZmRhZTAiLz48cmVjdCB4PSIxNCIgeT0iMTMiIHdpZHRoPSI0IiBoZWlnaHQ9IjQiIGZpbGw9IiNiNThiNTEiLz48cmVjdCB4PSIxNSIgeT0iMTQiIHdpZHRoPSIyIiBoZWlnaHQ9IjIiIGZpbGw9IiNjZmRhZTAiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoOTYgNjQpIj48cGF0aCBkPSJNMTYgMkwyOSA3VjE3TDI0IDI0TDE2IDMwTDggMjRMMyAxN1Y3WiIgZmlsbD0iIzM3MjcxOCIvPjxwYXRoIGQ9Ik0xNiA0TDI3IDlWMTdMMjIgMjNMMTYgMjdMMTAgMjNMNSAxN1Y5WiIgZmlsbD0iI2ZkZjRkNiIvPjxwYXRoIGQ9Ik0xNiA3TDI0IDExVjE3TDIxIDIyTDE2IDI1TDExIDIyTDggMTdWMTFaIiBmaWxsPSIjOTY3MDJlIi8+PHBhdGggZD0iTTE2IDdWMjVMMTEgMjJMOCAxN1YxMVoiIGZpbGw9IiNkM2FkNTAiLz48cGF0aCBkPSJNMTUgOUgxN1YyNEgxNVogTTEwIDE0SDIyVjE2SDEwWiIgZmlsbD0iI2ZmZjBhZCIvPjxyZWN0IHg9IjE0IiB5PSIxMyIgd2lkdGg9IjQiIGhlaWdodD0iNCIgZmlsbD0iI2ZkZjRkNiIvPjxyZWN0IHg9IjE1IiB5PSIxNCIgd2lkdGg9IjIiIGhlaWdodD0iMiIgZmlsbD0iI2ZmZjBhZCIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxMjggNjQpIj48cGF0aCBkPSJNMTIgM0gyMEwyNCA3VjEzTDI4IDE3VjIzTDI0IDI4SDhMNCAyM1YxN0w4IDEzVjdaIiBmaWxsPSIjMjUxYjE4Ii8+PHBhdGggZD0iTTEwIDE0SDIyTDI2IDE4VjIyTDIzIDI2SDlMNiAyMlYxOFogTTEwIDE4VjIySDIyVjE4WiIgZmlsbC1ydWxlPSJldmVub2RkIiBmaWxsPSIjYThhZDkxIi8+PHBhdGggZD0iTTEyIDVIMjBMMjIgOFYxMkwxOSAxNUgxM0wxMCAxMlY4WiIgZmlsbD0iIzY4NDMyZSIvPjxwYXRoIGQ9Ik0xMyA2SDE5TDIxIDhMMTkgMTBIMTNMMTEgOFoiIGZpbGw9IiNkYmFjNjgiLz48cGF0aCBkPSJNMTMgMTBIMTlWMTNIMTNaIiBmaWxsPSIjYTM2ZDQxIi8+PHBhdGggZD0iTTcgMThIOVYyMkg3WiBNMTAgMjRIMjJWMjZIMTBaIiBmaWxsPSIjZGJhYzY4Ii8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDE2MCA2NCkiPjxwYXRoIGQ9Ik0xMiAzSDIwTDI0IDdWMTNMMjggMTdWMjNMMjQgMjhIOEw0IDIzVjE3TDggMTNWN1oiIGZpbGw9IiMxNTI5MWUiLz48cGF0aCBkPSJNMTAgMTRIMjJMMjYgMThWMjJMMjMgMjZIOUw2IDIyVjE4WiBNMTAgMThWMjJIMjJWMThaIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGZpbGw9IiNlN2JlNjMiLz48cGF0aCBkPSJNMTIgNUgyMEwyMiA4VjEyTDE5IDE1SDEzTDEwIDEyVjhaIiBmaWxsPSIjNDU2MDQ0Ii8+PHBhdGggZD0iTTEzIDZIMTlMMjEgOEwxOSAxMEgxM0wxMSA4WiIgZmlsbD0iI2NjZTJhMCIvPjxwYXRoIGQ9Ik0xMyAxMEgxOVYxM0gxM1oiIGZpbGw9IiM4M2E2NmIiLz48cGF0aCBkPSJNNyAxOEg5VjIySDdaIE0xMCAyNEgyMlYyNkgxMFoiIGZpbGw9IiNjY2UyYTAiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMTkyIDY0KSI+PHBhdGggZD0iTTEyIDNIMjBMMjQgN1YxM0wyOCAxN1YyM0wyNCAyOEg4TDQgMjNWMTdMOCAxM1Y3WiIgZmlsbD0iIzM2MWMxOCIvPjxwYXRoIGQ9Ik0xMCAxNEgyMkwyNiAxOFYyMkwyMyAyNkg5TDYgMjJWMThaIE0xMCAxOFYyMkgyMlYxOFoiIGZpbGwtcnVsZT0iZXZlbm9kZCIgZmlsbD0iI2Y0YTIzYSIvPjxwYXRoIGQ9Ik0xMiA1SDIwTDIyIDhWMTJMMTkgMTVIMTNMMTAgMTJWOFoiIGZpbGw9IiM5NDNiMjciLz48cGF0aCBkPSJNMTMgNkgxOUwyMSA4TDE5IDEwSDEzTDExIDhaIiBmaWxsPSIjZmZlMThiIi8+PHBhdGggZD0iTTEzIDEwSDE5VjEzSDEzWiIgZmlsbD0iI2UzNmIzNiIvPjxwYXRoIGQ9Ik03IDE4SDlWMjJIN1ogTTEwIDI0SDIyVjI2SDEwWiIgZmlsbD0iI2ZmZTE4YiIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgyMjQgNjQpIj48cGF0aCBkPSJNOCAzSDI0TDI5IDhWMTVMMjQgMjBMMjAgMjFMMjMgMjZMMTkgMzBIMTNMOSAyNkwxMiAyMUw4IDIwTDMgMTVWOFoiIGZpbGw9IiMxNzIxMjkiLz48cGF0aCBkPSJNOCA1SDI0TDI3IDlWMTRMMjMgMThMMTggMjBIMTRMOSAxOEw1IDE0VjlaIE05IDdMNyAxMFYxM0wxMSAxNkwxNiAxOEwyMSAxNkwyNSAxM1YxMEwyMyA3WiIgZmlsbC1ydWxlPSJldmVub2RkIiBmaWxsPSIjZDViMTZlIi8+PHBhdGggZD0iTTE2IDIwTDIxIDI1TDE4IDI4SDE0TDExIDI1WiIgZmlsbD0iIzk0YjNjMyIvPjxwYXRoIGQ9Ik0xNiAyMUwxOCAyNUwxNiAyNkwxNCAyNFoiIGZpbGw9IiNlMGYxZWUiLz48cmVjdCB4PSI3IiB5PSI5IiB3aWR0aD0iMiIgaGVpZ2h0PSIyIiBmaWxsPSIjZTBmMWVlIi8+PHJlY3QgeD0iMjMiIHk9IjkiIHdpZHRoPSIyIiBoZWlnaHQ9IjIiIGZpbGw9IiNlMGYxZWUiLz48cmVjdCB4PSIxNSIgeT0iMTgiIHdpZHRoPSIyIiBoZWlnaHQ9IjIiIGZpbGw9IiNlMGYxZWUiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMCA5NikiPjxwYXRoIGQ9Ik04IDNIMjRMMjkgOFYxNUwyNCAyMEwyMCAyMUwyMyAyNkwxOSAzMEgxM0w5IDI2TDEyIDIxTDggMjBMMyAxNVY4WiIgZmlsbD0iIzM3MjcxOCIvPjxwYXRoIGQ9Ik04IDVIMjRMMjcgOVYxNEwyMyAxOEwxOCAyMEgxNEw5IDE4TDUgMTRWOVogTTkgN0w3IDEwVjEzTDExIDE2TDE2IDE4TDIxIDE2TDI1IDEzVjEwTDIzIDdaIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGZpbGw9IiNmZGY0ZDYiLz48cGF0aCBkPSJNMTYgMjBMMjEgMjVMMTggMjhIMTRMMTEgMjVaIiBmaWxsPSIjZDNhZDUwIi8+PHBhdGggZD0iTTE2IDIxTDE4IDI1TDE2IDI2TDE0IDI0WiIgZmlsbD0iI2ZmZjBhZCIvPjxyZWN0IHg9IjciIHk9IjkiIHdpZHRoPSIyIiBoZWlnaHQ9IjIiIGZpbGw9IiNmZmYwYWQiLz48cmVjdCB4PSIyMyIgeT0iOSIgd2lkdGg9IjIiIGhlaWdodD0iMiIgZmlsbD0iI2ZmZjBhZCIvPjxyZWN0IHg9IjE1IiB5PSIxOCIgd2lkdGg9IjIiIGhlaWdodD0iMiIgZmlsbD0iI2ZmZjBhZCIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgzMiA5NikiPjxwYXRoIGQ9Ik04IDNIMjRMMjkgOFYxNUwyNCAyMEwyMCAyMUwyMyAyNkwxOSAzMEgxM0w5IDI2TDEyIDIxTDggMjBMMyAxNVY4WiIgZmlsbD0iIzI0MWEyZCIvPjxwYXRoIGQ9Ik04IDVIMjRMMjcgOVYxNEwyMyAxOEwxOCAyMEgxNEw5IDE4TDUgMTRWOVogTTkgN0w3IDEwVjEzTDExIDE2TDE2IDE4TDIxIDE2TDI1IDEzVjEwTDIzIDdaIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGZpbGw9IiNlMGIzZWYiLz48cGF0aCBkPSJNMTYgMjBMMjEgMjVMMTggMjhIMTRMMTEgMjVaIiBmaWxsPSIjOTc3M2JiIi8+PHBhdGggZD0iTTE2IDIxTDE4IDI1TDE2IDI2TDE0IDI0WiIgZmlsbD0iI2RhYzVmYSIvPjxyZWN0IHg9IjciIHk9IjkiIHdpZHRoPSIyIiBoZWlnaHQ9IjIiIGZpbGw9IiNkYWM1ZmEiLz48cmVjdCB4PSIyMyIgeT0iOSIgd2lkdGg9IjIiIGhlaWdodD0iMiIgZmlsbD0iI2RhYzVmYSIvPjxyZWN0IHg9IjE1IiB5PSIxOCIgd2lkdGg9IjIiIGhlaWdodD0iMiIgZmlsbD0iI2RhYzVmYSIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSg2NCA5NikiPjxwYXRoIGQ9Ik03IDJIMTFWN0wxMyAxMEwyMCAySDI0VjlMMjIgMTJIMjdWMTZMMjAgMzBIMTBMNSAxNlYxMkg4WiIgZmlsbD0iIzI1MWIxOCIvPjxwYXRoIGQ9Ik04IDEzSDI1TDE5IDI4SDExWiIgZmlsbD0iIzY4NDMyZSIvPjxwYXRoIGQ9Ik05IDE1SDIzTDE5IDE4SDExWiBNMTIgMjBIMTlMMTcgMjdIMTNaIiBmaWxsPSIjYTM2ZDQxIi8+PHBhdGggZD0iTTggM0gxMFY4SDhaIE0yMCAzSDIzVjhMMjAgMTBaIiBmaWxsPSIjZGJhYzY4Ii8+PHBhdGggZD0iTTkgMThIMjNMMjIgMjBIMTBaIiBmaWxsPSIjYThhZDkxIi8+PHJlY3QgeD0iMTQiIHk9IjIwIiB3aWR0aD0iNCIgaGVpZ2h0PSIzIiBmaWxsPSIjZGJhYzY4Ii8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDk2IDk2KSI+PHBhdGggZD0iTTcgMkgxMVY3TDEzIDEwTDIwIDJIMjRWOUwyMiAxMkgyN1YxNkwyMCAzMEgxMEw1IDE2VjEySDhaIiBmaWxsPSIjMTUyOTFlIi8+PHBhdGggZD0iTTggMTNIMjVMMTkgMjhIMTFaIiBmaWxsPSIjNDU2MDQ0Ii8+PHBhdGggZD0iTTkgMTVIMjNMMTkgMThIMTFaIE0xMiAyMEgxOUwxNyAyN0gxM1oiIGZpbGw9IiM4M2E2NmIiLz48cGF0aCBkPSJNOCAzSDEwVjhIOFogTTIwIDNIMjNWOEwyMCAxMFoiIGZpbGw9IiNjY2UyYTAiLz48cGF0aCBkPSJNOSAxOEgyM0wyMiAyMEgxMFoiIGZpbGw9IiNlN2JlNjMiLz48cmVjdCB4PSIxNCIgeT0iMjAiIHdpZHRoPSI0IiBoZWlnaHQ9IjMiIGZpbGw9IiNjY2UyYTAiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMTI4IDk2KSI+PHBhdGggZD0iTTExIDJIMjFWNUgyNkwyOSAxMFYyNkwyNSAzMEg3TDMgMjZWMTBMNiA1SDExWiIgZmlsbD0iIzI1MWIxOCIvPjxwYXRoIGQ9Ik0xMiA0SDIwVjdIMjRMMjcgMTFWMjVMMjQgMjhIOEw1IDI1VjExTDggN0gxMloiIGZpbGw9IiM2ODQzMmUiLz48cGF0aCBkPSJNOCA4SDI0TDI2IDExVjE1TDIyIDE5SDEwTDYgMTVWMTFaIiBmaWxsPSIjYTM2ZDQxIi8+PHBhdGggZD0iTTkgOEgyM1YxMEg5WiBNNyAxMkg5VjE1SDdaIiBmaWxsPSIjZGJhYzY4Ii8+PHBhdGggZD0iTTkgMjBIMjNWMjVMMjEgMjdIMTFMOSAyNVoiIGZpbGw9IiNhMzZkNDEiLz48cGF0aCBkPSJNMTQgMTVIMThWMjRIMTRaIiBmaWxsPSIjYThhZDkxIi8+PHJlY3QgeD0iMTQiIHk9IjE4IiB3aWR0aD0iNCIgaGVpZ2h0PSIzIiBmaWxsPSIjMjUxYjE4Ii8+PHJlY3QgeD0iMTUiIHk9IjE5IiB3aWR0aD0iMiIgaGVpZ2h0PSIxIiBmaWxsPSIjZGJhYzY4Ii8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDE2MCA5NikiPjxwYXRoIGQ9Ik0xMSAySDIxVjVIMjZMMjkgMTBWMjZMMjUgMzBIN0wzIDI2VjEwTDYgNUgxMVoiIGZpbGw9IiMxNTI5MWUiLz48cGF0aCBkPSJNMTIgNEgyMFY3SDI0TDI3IDExVjI1TDI0IDI4SDhMNSAyNVYxMUw4IDdIMTJaIiBmaWxsPSIjNDU2MDQ0Ii8+PHBhdGggZD0iTTggOEgyNEwyNiAxMVYxNUwyMiAxOUgxMEw2IDE1VjExWiIgZmlsbD0iIzgzYTY2YiIvPjxwYXRoIGQ9Ik05IDhIMjNWMTBIOVogTTcgMTJIOVYxNUg3WiIgZmlsbD0iI2NjZTJhMCIvPjxwYXRoIGQ9Ik05IDIwSDIzVjI1TDIxIDI3SDExTDkgMjVaIiBmaWxsPSIjODNhNjZiIi8+PHBhdGggZD0iTTE0IDE1SDE4VjI0SDE0WiIgZmlsbD0iI2U3YmU2MyIvPjxyZWN0IHg9IjE0IiB5PSIxOCIgd2lkdGg9IjQiIGhlaWdodD0iMyIgZmlsbD0iIzE1MjkxZSIvPjxyZWN0IHg9IjE1IiB5PSIxOSIgd2lkdGg9IjIiIGhlaWdodD0iMSIgZmlsbD0iI2NjZTJhMCIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxOTIgOTYpIj48cGF0aCBkPSJNMTYgMkgyM0wzMCA5VjE1TDI1IDIwTDE3IDE5TDYgMzFMMSAyNkwxMyAxNEwxMiA4WiIgZmlsbD0iIzE3MjgzNyIvPjxwYXRoIGQ9Ik0xNiA0SDIyTDI4IDEwVjE0TDI0IDE4TDE3IDE3TDE0IDEzVjhaIiBmaWxsPSIjOGFjOGRmIi8+PHBhdGggZD0iTTE2IDRIMjJMMjYgOEwyMCA4TDE2IDEyTDE0IDEwWiIgZmlsbD0iI2Q3ZmNmZiIvPjxwYXRoIGQ9Ik0yMCA5TDI4IDEwVjE0TDI0IDE4TDIwIDE2WiIgZmlsbD0iIzNmNmM5NSIvPjxwYXRoIGQ9Ik0xNCAxNUwxOCAxOEw2IDI5TDMgMjZaIiBmaWxsPSIjZDhlNGVkIi8+PHBhdGggZD0iTTEyIDE4TDE0IDIwTDcgMjdMNSAyNVoiIGZpbGw9IiMzZjZjOTUiLz48cmVjdCB4PSIxNiIgeT0iOSIgd2lkdGg9IjIiIGhlaWdodD0iMiIgZmlsbD0iI2Q4ZTRlZCIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgyMjQgOTYpIj48cGF0aCBkPSJNMTMgMkgxOVY3TDIyIDEwSDI4VjE2SDIyTDIwIDE4VjI4TDE2IDMxTDEyIDI4VjE4TDEwIDE2SDRWMTBIMTBMMTMgN1oiIGZpbGw9IiMzNzI3MTgiLz48cGF0aCBkPSJNMTQgNEgxOFYxMEwyMSAxMkgyNlYxNEgyMUwxOCAxN1YyN0wxNiAyOUwxNCAyN1YxN0wxMSAxNEg2VjEySDExTDE0IDEwWiIgZmlsbD0iI2ZkZjRkNiIvPjxwYXRoIGQ9Ik0xNiA5TDIxIDE0TDE2IDE5TDExIDE0WiIgZmlsbD0iI2QzYWQ1MCIvPjxwYXRoIGQ9Ik0xNiAxMUwxOSAxNEwxNiAxNkwxMyAxNFoiIGZpbGw9IiNmZmYwYWQiLz48L2c+PC9zdmc+');background-size:800% 400%;image-rendering:pixelated;background-repeat:no-repeat;pointer-events:none}#rp-bag-grid .rp-item-cell{position:relative;min-width:0;min-height:0;aspect-ratio:1;display:grid;place-items:center;padding:0;border:1px solid #434761;border-radius:0;background:#131317;box-shadow:inset 1px 1px #0a0b09,inset -1px -1px #2e303c}#rp-bag-grid .rp-item-cell:hover,#rp-bag-grid .rp-item-cell:focus-visible{border-color:#e6c575}#rp-bag-grid .rp-item-cell .rp-item-icon{width:88%;height:88%}#rp-bag-grid .rp-item-cell[data-rarity=incomum]{border-color:#82ab72}#rp-bag-grid .rp-item-cell[data-rarity=raro]{border-color:#729acb}#rp-gear-note{font-size:10px;color:#c8b998;line-height:1.35;margin:5px 0}#rp-bag-remove{font:10px monospace;margin-top:6px;padding:4px 6px;border-radius:0}#rp-rpg-loot{margin:4px 0;color:#ddc18c;font:10px monospace}#rp-inv.collapsed #rp-gear-note{display:none}@media(max-width:670px){#rp-inv #rp-rpg-summary{font-size:10px}#rp-inv #rp-bag-grid .rp-item-cell .rp-item-icon{width:82%;height:82%}}`;
 document.head.append(style);
 const detail=document.createElement("details");detail.id="rp-rpg-summary";detail.innerHTML='<summary>Atributos do personagem</summary><div id="rp-rpg-stats"></div><div id="rp-rpg-types"></div>';
 panel?.insertBefore(detail,document.getElementById("rp-bag"));
 const bagPanel=document.getElementById("rp-bag");
 const info=document.createElement("p");info.id="rp-gear-note";info.textContent="Clique/toque no item para equipar. Toque no slot equipado para devolver à mochila.";
 bagPanel?.insertBefore(info,grid);
 const removePack=document.createElement("button");removePack.id="rp-bag-remove";removePack.type="button";removePack.textContent="Desequipar mochila";removePack.hidden=true;bagPanel?.append(removePack);
 const hint=document.getElementById("rp-inv-hint");
 function message(msg){if(hint){hint.textContent=msg;hint.hidden=false;}if(p&&!p.dead)notify(msg);}
 function icon(item){if(item.kit)return Armory.icon(item);const el=document.createElement("i");el.className="rp-item-icon";el.setAttribute("aria-hidden","true");el.style.backgroundPosition=(item.index%8/7*100)+"% "+(Math.floor(item.index/8)/3*100)+"%";return el;}
 const keys={atk:"Poder",def:"Defesa física",mdef:"Defesa mágica",hp:"Vida",mp:"Mana",haste:"Vel. ataque",move:"Vel. movimento",capacity:"Espaços",cura:"Cura"};
 function itemDescription(item){let a=[item.name,(item.slot?"Nv. "+item.level+" · "+(label[item.slot]||item.slot):item.group||"Material")+" · "+item.rarity];for(const [k,v] of Object.entries(item.stats)){if(keys[k])a.push("+"+v+(k==="haste"||k==="move"?"%":"")+" "+keys[k]);else if(k==="elements"||k==="resist")for(const [kind,val] of Object.entries(v))a.push("+"+val+"% "+(k==="resist"?"resistência a ":"dano de ")+(data.labels[kind]||kind));}const cs=label[item.slot]&&item.allowed?classes.filter(c=>item.allowed.includes(c.id)):[];if(cs.length&&cs.length<classes.length)a.push("Classe: "+cs.map(c=>c.name).join(", "));if(item.joia)a.push(RPJoias.descricao(item));const jo=RPJoias.texto(item);if(jo)a.push("Jóias "+jo);return a.join(" · ");}
 let encantos={};setInterval(()=>{if(Object.keys(encantos).length)recalc()},60000);
 // A simulação usa as mesmas regras sem vestir itens, curar ou gastar recursos.
 // `limpo`: sem pet nem runa, para a batalha em que todos entram com o mesmo preparo (varkhun.js).
 function calcular(base,nivel,pecas,simular,limpo){
  const s=stats(base,nivel,pecas,data);
  Armory.applyTraining(s,p.id);Armory.stars.apply(s,pecas,simular);RPJoias.aplicar(s,pecas);if(!limpo){window.RPPets?.aplicar(s,base);window.RPRunas?.aplicar(s)}
  // Encantamento: resistência a físico vale para corte, perfuração e impacto; vida por segundo soma à das estrelas.
  if(s.resist.physical)for(const k of ['slash','pierce','blunt'])s.resist[k]=(s.resist[k]||0)+(s.resistFisica||0);
  if(s.vidaseg&&s.star)s.star.life=(s.star.life||0)+s.vidaseg;
  // Afixos dos itens: físico soma ao das jóias; roubo de vida soma ao das estrelas.
  s.fisico+=s.fisicoItens||0;if(s.rouboItens&&s.star)s.star.leech=(s.star.leech||0)+s.rouboItens/100;
  // Encantamentos ativos (Armory.encanto): a arma ganha parte do golpe como o elemento; as outras peças, proteção a ele.
  for(const [slot,e] of Object.entries(encantos))if(e?.ate*1000>Date.now()&&pecas[slot]){const alvo=slot==='weapon'?s.elements:s.resist;alvo[e.el]=(alvo[e.el]||0)+(slot==='weapon'?Armory.encanto.arma:Armory.encanto.protecao)}
  return s
 }
 function prever(ids,nivel=p.level){
  const pecas=Object.fromEntries(Object.entries(ids).map(([k,id])=>[k,Armory.book.get(id)]).filter(([,i])=>i))
  return calcular(classes.find(c=>c.id===p.id),nivel,pecas,true)
 }
 function celeste(){return p?.id==='monk'&&p.corAte>worldTime}
 function critAtual(){return Math.min(100,(s.crit||0)+(celeste()?15:0))}
 function recalc(){
  if(!p)return;
  const base=classes.find(c=>c.id===p.id);if(!base)return;
  const pronto=window.RPVarkhun?.preparo();
  s=pronto?calcular(base,pronto.nivel,{},false,true):calcular(base,p.level,gear,false);
  if(pronto){s.mp=pronto.mana;s.rate=pronto.ritmo;s.speed=pronto.passo}
  else{const b=window.RPVarkhun?.bonus();if(b){s.star.power*=b.dano;s.def*=b.defesa;s.mdef*=b.defesa}} // guilda que venceu o Varkhun (servidor: varkhun_ficha)
  const oldHp=p.maxhp,oldMp=p.maxmp;
  p.maxhp=s.hp;p.maxmp=s.mp;
  if(!p.dead){p.hp=Math.max(1,Math.min(p.maxhp,p.hp));p.mp=Math.max(0,Math.min(p.maxmp,p.mp));}
  p.c={...base,rate:s.rate,speed:s.speed};
  p.rpg=s;p.forja12=gear.weapon?.tier===12;lastLevel=p.level;
 }
 function ensure(){
  if(!p)return false;
  if(lastOwner!==p){
   lastOwner=p;gear={};posicoes=null;bag=(Armory.starting[p.id]||[]).map(id=>byId[id]);lastCombat=-100;lastTarget=null;lastDraw="";recalc();drawBag();drawSlots();
  }else if(lastLevel!==p.level){const v=state();lastLevel=p.level;restore(v)}
  return !!s;
 }
 function canChange(){if(!p||p.dead)return false;return !p.pendingHit&&!shots.some(q=>!q.done)&&worldTime-lastCombat>=2.5;}

 const state=()=>({equipment:Object.fromEntries(Object.entries(gear).map(([k,v])=>[k,v.id])),bag:bag.map(i=>i.id)});
 function restore(saved){
   if(!ensure()||!saved)return false;
   if('encantos' in saved||'gold' in saved)encantos=saved.encantos&&typeof saved.encantos==='object'?saved.encantos:{};
   // Jóias das peças (decididas no servidor): {marca: {s: encaixes, p: [jóias]}}.
   if('presets' in saved||'gold' in saved)p.presets=Array.isArray(saved.presets)?saved.presets:[];
   if('joias' in saved||'gold' in saved)p.joias=saved.joias&&typeof saved.joias==='object'?saved.joias:{};
   // Cadeados (servidor): {marca ou '#id': true}. Item trancado não vende, não é jogado fora nem anunciado.
   if('locks' in saved||'gold' in saved)p.locks=saved.locks&&typeof saved.locks==='object'?saved.locks:{};
   // Pets do herói (servidor): {tem: [...], ativo}.
   if('petXP' in saved||'gold' in saved)p.petXP=saved.petXP||{}
   if('pets' in saved||'gold' in saved)p.pets=saved.pets&&typeof saved.pets==='object'?saved.pets:null;
   if('runas' in saved||'gold' in saved)p.runas=saved.runas&&typeof saved.runas==='object'?saved.runas:null;
   const checked=Armory.normalize(saved,p.id,p.level);
   gear=Object.fromEntries(Object.entries(checked.equipment).map(([k,id])=>[k,Armory.book.get(id)]));
   posicoes=checked.posicoes;
   bag=checked.bag.map(id=>Armory.book.get(id));recalc();lastDraw="";drawBag();drawSlots();drawStats(true);return true
 }
 // Online, o servidor decide. Aqui só vai o pedido e volta a mensagem.
 const orders={equip:'equipar',remove:'retirar',quick:'auto_equipar',upgrade:'forjar',use:'usar',buy:'comprar',discard:'descartar'};
 // Poção: nível mínimo e 1 s entre doses do mesmo tipo (vida ou mana), como no Tibia. A tecla H e o auto farm passam por aqui também.
 function pocaoBarrada(i){
   if(!i||i.group!=='Consumíveis')return '';
   if((i.level||1)>p.level)return 'Nível '+i.level+' para usar '+i.name+'.';
   const tipo=i.values?.heal?'vida':i.values?.refill?'mana':'';
   if(tipo&&worldTime<(p.pocaoAte?.[tipo]||0))return 'Aguarde a poção anterior.';
   return tipo==='vida'?RPPocao.espera(i.id):''
 }
 function marcaPocao(i){const tipo=i.values?.heal?'vida':i.values?.refill?'mana':'';if(tipo){p.pocaoAte??={};p.pocaoAte[tipo]=worldTime+1}}
 async function request(op,key,quantas=1){
   const i=op==='equip'||op==='use'||op==='discard'?bag[key]:op==='buy'?byId[key]||Armory.book.get(key):gear[key];
   if(!orders[op]||op!=='quick'&&!i)return 'A mochila mudou. Confira os itens.';
   if(op==='use'&&i.values?.heal&&p.hp>=p.maxhp)return 'Vida cheia.';
   if(op==='use'&&i.values?.refill&&p.mp>=p.maxmp)return 'Mana cheia.';
   if(op==='use'){const b=pocaoBarrada(i);if(b)return b;marcaPocao(i)}
   let r;
   try{r=await window.RPWorld.doing(orders[op],{item:i?.starBase||i?.id,...(op==='discard'||op==='buy'?{quantas}:{}),...(Number.isInteger(key)?{posicao:key,...(op==='equip'&&Armory.aim?.()?{slot:Armory.aim()}:{})}:{slot:key})})}catch{return 'Sem resposta do servidor. Tente de novo.'}
   if(r.erro)return Armory.problem(r.erro);
   if(op==='upgrade'&&r.detalhe?.falhou)return 'A forja falhou · o ouro e o ferro foram gastos e a peça continua como estava.';
   if(op==='use'){
     if(i.values.heal)RPPocao.bebe(i.id);
     if(i.values.refill)p.mp=Math.min(p.maxmp,p.mp+i.values.refill);
     if(i.values.cure){p.cleanUntil=worldTime+12;return 'Proteção contra veneno por 12 s.'}
     return i.name+' usada.'
   }
   if(op==='discard'){const n=r.detalhe?.quantas||1;return 'Jogou fora: '+(n>1?n+' × ':'')+i.name+'.'}
   if(op==='buy'&&(r.detalhe?.quantas||1)>1)return r.detalhe.quantas+' × '+i.name+' na mochila.';
   const made=Armory.book.get(r.detalhe?.item);
   return op==='equip'?'Equipado · '+i.name:op==='remove'?'Item devolvido à mochila.':op==='buy'?i.name+' na mochila.':op==='upgrade'?'Forja · '+made.name:r.detalhe.pecas===1?'1 peça equipada.':r.detalhe.pecas+' peças equipadas.'
 }
 let avisado={};
 // Saque que o servidor sorteou. Os itens já estão na mochila que veio junto.
 function received(r,at){
   window.RPFiltro?.recebe(r); // o que ficou no chão pelo filtro da caçada
   for(const id of r.itens){
     const i=Armory.book.get(id);if(!i)continue;
     log('Loot · '+i.name,'good');Brilho.show(i);
     if(i.pet){float(at.x,at.y-78,'★ '+i.name,'#ffd765');notify('Um pet caiu: '+i.name+'!');log('Pet · '+i.name+', '+i.rarity,'good')}else if(i.joia)float(at.x,at.y-72,'◆ '+i.name,(RPJoias.ler(i.id)?.t.cor||'#ffdb8a'));else if(i.source&&i.rank<3)float(at.x,at.y-72,i.name,'#ffe077');else if(!i.slot&&!i.source&&i.rank>=3){float(at.x,at.y-72,'★ '+i.name,'#ffd765');log('Espólio raro: '+i.name,'good')}
   }
   // Mochila cheia: o que se perderia vai para o depot da conta (servidor, revisao-geral.sql); o espólio vira ouro; sem lugar em nenhum dos dois, perde.
   // Tudo fica no registro de batalha; o aviso no meio da tela não se repete a cada abate.
   const nomes=l=>{const n=new Map();for(const id of l){const i=Armory.book.get(id);if(i)n.set(i.name,(n.get(i.name)||0)+1)}return [...n].map(([k,q])=>(q>1?q+' × ':'')+k).join(', ')};
   const avisa=(tipo,text,seg)=>{log(text,tipo==='perde'?'bad':'good');if(worldTime>=(avisado[tipo]||0)){avisado[tipo]=worldTime+seg;notify(text)}};
   // Peça Épica ou melhor: bolsa trancada (trancada.js). É rara, então o aviso sai toda vez.
   const vale=id=>RPTrancada.vale(Armory.book.get(id)),guardou=(r.depot||[]).filter(vale),noDepot=(r.depot||[]).filter(id=>!vale(id));
   if(guardou.length){for(const id of guardou){const i=Armory.book.get(id);float(at.x,at.y-72,'★ '+i.name,Armory.rarities[i.rank]?.color||'#ffd765')}avisa('trancada','Mochila cheia · na bolsa trancada: '+nomes(guardou),0);RPTrancada.chegou()}
   if(noDepot.length)avisa('depot','Mochila cheia · no depot: '+nomes(noDepot),45);
   const troca=r.troca>0?r.perdidos.filter(id=>{const i=Armory.book.get(id);return i&&!i.joia&&!/^(ferro-ritual|aco-estelar|nucleo-de-ruptura|pedra-da-guarda|selo-.+)$/.test(id)&&(r.modo==='eco'||!i.slot)}):[],some=r.perdidos.filter(id=>!troca.includes(id));
   if(troca.length)avisa('troca','Mochila cheia · '+nomes(troca)+' virou '+Number(r.troca).toLocaleString('pt-BR')+' ouro',r.modo==='eco'?0:60);
   const semBolsa=some.filter(vale),semDepot=some.filter(id=>!vale(id));
   if(semBolsa.length)avisa('perdeBolsa','Mochila e bolsa trancada cheias · perdido: '+nomes(semBolsa),0);
   if(semDepot.length)avisa('perde','Mochila e depot cheios · perdido: '+nomes(semDepot),20)
 }
 let lastKit='';
 // Aplica a ficha do servidor. A mochila só é redesenhada quando muda.
 function sync(c,force){
   if(!ensure())return;
   const kit=JSON.stringify([c.level,c.equipment,c.bag,c.starKeys,c.joias,c.locks,c.pets,c.petXP,c.runas,c.presets,p.id]);
   if(!force&&kit===lastKit&&lastOwner===p){updateUI();return}
   const mudouXP=JSON.stringify(p.petXP)!==JSON.stringify(c.petXP||{})
   lastKit=kit;restore(c);if(mudouXP)window.RPPets?.atualizar();updateUI()
 }
 function change(op,key,quantas=1){
   if(!ensure()||p.dead)return 'Personagem indisponível.';
   if(Armory.dev&&(op==='trial'||op==='devbag')){
     const i=Armory.book.get(key);
     if(!i?.slot||!i.kit||i.premium||!i.allowed.includes(p.id))return 'Peça incompatível com a classe.';
     const v=state();
     if(op==='devbag'){
       if(i.slot!=='bag')return 'Mochila inválida.';
       if(Armory.used(v.bag)>=s.capacity)return 'Libere um espaço na mochila.';
       v.bag.push(i.id)
     }else{
       const remove=slot=>{if(v.equipment[slot]){v.bag.push(v.equipment[slot]);delete v.equipment[slot]}};
       const n=v.bag.indexOf(i.id);if(n>=0)v.bag.splice(n,1);
       if(i.hands===2)remove('offhand');
       if(i.slot==='offhand'&&Armory.book.get(v.equipment.weapon)?.hands===2)remove('weapon');
       remove(i.slot);v.equipment[i.slot]=i.id;
       if(i.level>p.level){p.level=i.level;p.xp=0}
     }
     restore(v);window.rpSaveTown?.();updateUI();
     return (op==='devbag'?'Nova bolsa · ':'Equipado · ')+i.name
   }
   if(window.RPWorld?.live())return request(op,key,quantas);
   if(op!=='use'&&!Armory.dev&&!canChange())return 'Aguarde 2,5 s fora de combate.';
   const current=state();
   if(op==='upgrade'){
     if(!Frontier.town(p))return 'Volte para a cidade para usar a forja.';
     const out=Armory.upgrade(current,key,p.gold);
     if(out.error)return out.error;
     p.gold-=out.cost;restore(out);window.rpSaveTown?.();updateUI();return out.message
   }
   if(op==='use'){
     const i=bag[key];if(i?.group!=='Consumíveis')return 'Não consumível.';
     {const b=pocaoBarrada(i);if(b)return b}
     if(i.values.heal){if(p.hp>=p.maxhp)return 'Vida cheia.';RPPocao.bebe(i.id)}
     else if(i.values.refill){if(p.mp>=p.maxmp)return 'Mana cheia.';p.mp=Math.min(p.maxmp,p.mp+i.values.refill)}
     else if(i.values.cure){p.cleanUntil=worldTime+12}
     else return 'Item indisponível.';
     marcaPocao(i);bag.splice(key,1);drawBag();updateUI();window.rpSaveTown?.();return i.values.cure?'Proteção contra veneno por 12 s.':i.name+' usada.'
   }
   if(op==='discard'){
    // Fora do servidor: tira da mochila local (num lote, até `quantas` iguais, a da posição primeiro).
    const i=bag[key];if(!i)return 'A mochila mudou. Confira os itens.';
    let n=i.slot?1:Math.max(1,Math.min(100,quantas|0)),fora=0;
    if(n--){bag.splice(key,1);fora++}
    for(let k=bag.length-1;k>=0&&n>0;k--)if(bag[k].id===i.id){bag.splice(k,1);n--;fora++}
    drawBag();updateUI();window.rpSaveTown?.();return 'Jogou fora: '+(fora>1?fora+' × ':'')+i.name+'.'
   }
   if(op==='buy'){
    const i=Armory.book.get(key);
    if(!Frontier.town(p)||!i?.kit||(!i.slot&&i.id!=='ferro-ritual'&&i.group!=='Consumíveis')||i.baseId||i.source||i.premium||!i.price)return 'Compre equipamentos na cidade.';
    if(p.gold<i.price)return 'Ouro insuficiente.';
    if(Armory.used(bag)>=s.capacity)return 'Mochila cheia.';
    p.gold-=i.price;bag.push(i);drawBag();updateUI();window.rpSaveTown?.();return i.name+' na mochila.'
   }
   const next=Armory.next(current,p.id,p.level,op,key,Armory.aim?.());
   if(next.error)return next.error;
   restore(next);window.rpSaveTown?.();updateUI();return next.message
 }
 const told=out=>Promise.resolve(out).then(message);
 function equip(i){told(change('equip',i))}
 function unequip(k){told(change('remove',k))}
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
  const signature=[p.id,p.level,celeste(),...Object.values(gear).map(x=>x.id),JSON.stringify(s.joias||{}),target?.id,!!target?.dead].join("|");if(!force&&signature===lastDraw)return;lastDraw=signature;
  const st=document.getElementById("rp-rpg-stats");
  const C=window.RPCombate,pp=C.papel(p.id);
  // Cada valor ligado a um tipo de dano vem na cor dele: físico branco, mágico roxo, fogo laranja, sagrado dourado, veneno verde.
  const vals=[["Papel",pp.nome],["Passiva",pp.passiva],["Poder físico",[RPDefesas.magico(p.id)?0:s.atk,"physical"]],["Poder mágico",[RPDefesas.magico(p.id)?s.atk:s.chi||0,"magic"]],...(s.chi?[["Cajado Celeste",[celeste()?"batendo com os dois poderes":"o R solta o poder mágico","magic"]]]:[]),["Tipo de dano",[C.nome(s.kind)+" ("+C.canal(s.kind).toLowerCase()+")",s.kind]],["Ataques / s",((celeste()?1.25:1)/s.rate).toFixed(2)],["Movimento",(s.speed/32).toFixed(2)+" SQM/s"],["Def. física",[s.def,"physical"]],["Def. mágica",[s.mdef,"magic"]],["Vida máxima",s.hp],["Mana máxima",s.mp],...(critAtual()?[["Crítico",critAtual()+"%"]]:[]),...(s.cura?[["Cura","+"+s.cura+" por poção e cura"]]:[])];
  if(st){st.replaceChildren();for(const [name,value] of vals){const a=document.createElement("span"),b=document.createElement("b");a.textContent=name;if(Array.isArray(value))b.append(C.tinta(String(value[0]),value[1]));else b.textContent=value;st.append(a,b);}}
  const types=document.getElementById("rp-rpg-types");if(types){types.replaceChildren();const text=(...partes)=>{const d=document.createElement("div");for(const x of partes)d.append(typeof x==="string"?x:x);types.append(d);};
   const t=(v,k)=>C.tinta(v,k),um=porCento;
   for(const [k,v] of Object.entries(s.bonus||{}))text(t("+"+paraCima(v)+" de dano "+C.nome(k).toLowerCase(),k));
   for(const [k,v] of Object.entries(s.elements))text(t("+"+um(v)+"% do golpe como "+C.nome(k).toLowerCase(),k));
   for(const [k,v] of Object.entries(s.resist))if(v)text(t("Resistência a "+C.nome(k).toLowerCase()+": "+(v>0?"+":"")+um(Math.min(RPJoias.resMax,v))+"%"+(v>RPJoias.resMax?" (máx.)":""),k));
   if(s.fisico)text(t("+"+um(s.fisico)+"% de dano físico","physical"));if(s.impacto)text("+"+um(s.impacto)+"% de dano total");if(s.star?.leech)text(um(s.star.leech*100)+"% do dano volta como vida");
   for(const k of window.RPEncantos.NOVOS)if(s[k])text(window.RPEncantos.texto({k,v:s[k]}));
   if(targetStats){text("Alvo: "+target.cfg.name+" · Nv. "+targetStats.level+" · "+targetStats.family);
    const mix=targetStats.ataque||{[targetStats.kind]:100},ataque=Object.entries(mix);text("Bate com ",...ataque.flatMap(([k,v],i)=>[...(i?[" + "]:[]),t(v+"% "+C.nome(k).toLowerCase(),k)]));
    if(targetStats.armadura){const b=document.createElement("b");b.style.color=C.cor(targetStats.armadura==="f"?"physical":"magic");b.textContent=RPDefesas.NOME[targetStats.armadura];text(b)}
    text("Defesa ",t(String(targetStats.def),"physical")," física · ",t(String(targetStats.mdef),"magic")," mágica");
    const A=window.RPAfinidade,r=A.resumo(targetStats.resist),passa=A.passa(target)*window.RPCalibragem.contra(target),junta=(L,fn)=>L.flatMap(([k,n,v],i)=>[...(i?[", "]:[]),t(fn(n,v),k)]);
    if(r.fraco.length)text("Fraco a ",...junta(r.fraco,(n,v)=>n+" "+(-v)+"%"));
    if(r.imune.length)text("Imune a ",...junta(r.imune,n=>n));
    if(r.resiste.length)text("Resiste a ",...junta(r.resiste,(n,v)=>n+" "+v+"%"));
    if(Math.abs(passa-1)>.04){const b=document.createElement("b");b.style.color=A.cor(passa);b.textContent=A.pc(passa);text("Seu golpe: ",b)}
    for(const [k,v] of Object.entries(targetStats.reflete||{}))text(t(C.nome(k)+": reflete "+v+"%",k));}
  }
  const d=document.getElementById("statDmg"),sp=document.getElementById("statSpeed"),hp=document.getElementById("statHp");if(d)d.textContent=s.atk;if(sp)sp.textContent=(s.speed/32).toFixed(2)+" SQM/s";if(hp)hp.textContent=s.hp;
 }
 function drop(m){if(!s)return;
   const award=i=>{
     if(!i)return;
     if(Armory.full(bag,i.id,s.capacity)){
       if(!i.source||Armory.full(bag,i.id,s.capacity+3)){log("Mochila cheia · "+i.name,"bad");return}
       log("Reserva de chefe · venda itens na cidade.","good")
     }
     bag.push(i);drawBag();log("Loot · "+i.name,"good");Brilho.show(i);
     if(i.source&&i.rank<3)float(m.x,m.y-72,i.name,'#ffe077')
   };
   if(m.cfg.echo){
     // Um único rolo de saque por encontro, mesmo quando a party recebe XP.
     const loot=m.echoLoot;m.echoLoot=null;
     for(const item of loot||[]){
       if(!item?.echo)continue;
       if(Armory.full(bag,item.id,s.capacity+(item.slot?3:0))){
         p.gold+=item.sellGold;
         const msg='Mochila cheia · '+item.name+' convertido em '+item.sellGold.toLocaleString('pt-BR')+' ouro';
         log(msg,'good');notify(msg)
       }else award(item)
     }
     window.rpSaveTown?.();return
   }
   if(m.cfg.elite)Armory.stars.localDust(Elites.rows[m.cfg.elite].dust);
   if(m.cfg.boss)for(const i of Armory.entries)if(i.source===m.id&&!Armory.saque.fora.includes(i.slot)&&Math.random()<i.chance)award(i);
   if(p.kills%5===0)award(byId['ferro-ritual']);
   // Espólio próprio do monstro (Armory.espolio): cada item tem a sua chance por abate.
   for(const [id,chance] of Armory.espolio[m.id]||[])if(Math.random()<HuntRules.rate(m,chance)){const it=byId[id];award(it);if(it.rank>=3){float(m.x,m.y-72,'★ '+it.name,'#ffd765');log('Espólio raro: '+it.name,'good')}}
   if(Armory.used(bag)>=s.capacity||Math.random()>=Elites.equipmentRate(m))return;const lvl=data.mobs[m.id]?.level||1;const eligible=data.items.filter(i=>i.kit&&!i.baseId&&!i.source&&i.slot&&!Armory.saque.fora.includes(i.slot)&&(m.cfg.boss||(i.rank||0)<=Armory.saque.tetoHunt)&&!i.premium&&i.level<=Elites.lootLimit(m,lvl)&&i.allowed.includes(p.id));if(!eligible.length)return;
  const rare=eligible.filter(i=>i.level>=Math.max(5,p.level-10)),common=eligible.filter(i=>!rare.includes(i)),pool=rare.length&&Math.random()<.22?rare:common.length?common:eligible;
  const item=pool[Math.floor(Math.random()*pool.length)];award(item);
 }
 // Um número por tipo de dano, cada um na cor dele (físico branco, mágico roxo, fogo laranja…), empilhados.
 // O dano recebido usa contorno vermelho; o causado, contorno escuro.
 function partir(index,parts,stroke){
  const f=floaters[index];if(!f||!/^-\d+$/.test(f.text))return;
  const total=+f.text.slice(1);let pecas=Object.entries(parts).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
  if(!pecas.length)return;
  if(pecas.length>3){const fora=pecas.slice(3).reduce((a,[,v])=>a+v,0);pecas=pecas.slice(0,3);pecas[0]=[pecas[0][0],pecas[0][1]+fora]}
  const soma=pecas.reduce((a,[,v])=>a+v,0);let resto=total;const linhas=[];
  pecas.forEach(([k,v],i)=>{const n=i===pecas.length-1?resto:Math.min(resto,Math.round(total*v/soma));resto-=n;if(n>0)linhas.push([k,n])});
  floaters.splice(index,1,...linhas.map(([k,n],i)=>({...f,text:'-'+n,color:window.RPCombate.cor(k),stroke,y:f.y-i*13,x:f.x+(linhas.length>1?(i%2?9:-9):0)})));
 }
 const oldDamageMob=damageMob,oldDamagePlayer=damagePlayer;
 // Dano de habilidade (encantamento) vale enquanto uma tecla Q, E, R ou F está acontecendo; o servidor soma o mesmo em registrar_usos.
 baseDamage=function(){if(!ensure())return 0;const G=window.RPGrau,k=G?.atual();return s.atk*(G?.fator()||1)*(k&&G.libera[k]?1+(s.habilidade||0)/100:1)};
 damageMob=function(m,n){if(!m||m.dead||m.passive||!ensure()||!Number.isFinite(n)||n<=0)return;
  lastCombat=worldTime;n*=s.star.power;const parts={[s.kind]:n*(window.RPCombate.fisico(s.kind)?1:1+(s.magico||0)/100)};for(const [kind,percent] of Object.entries(s.elements))parts[kind]=(parts[kind]||0)+n*percent/100;RPJoias.golpe(parts,s);
  for(const [kind,flat] of Object.entries(s.bonus))parts[kind]=(parts[kind]||0)+flat*n/Math.max(1,s.atk);
  if(s.chi&&celeste())parts.magic=(parts.magic||0)+s.chi*n/Math.max(1,s.atk);
  golpeForca=n/s.star.power/Math.max(1,s.atk);
  const chance=critAtual(),local=!window.RPWorld?.live(),critico=local&&chance>0&&Math.random()*100<chance,vezes=(window.RPEncantos.forte(m)?1+(s.elite||0)/100:1)*window.RPPassivas.golpe(m,s)*(window.RPPets?.golpe(m)??1)*window.RPCalibragem.contra(m)*(1+(window.RPCaderno?.bonus(m.cfg?.ficha||m.id)||0)/100)*(critico?1.5+(s.critdano||0)/100:1);
  const alvo=data.mobs[m.cfg?.ficha||m.id]||{def:0,mdef:0,resist:{}},result=damage(parts,alvo,100,s.pen,s.penetra);
  // Dano verdadeiro: por fora de defesa e resistência (servidor: forca). O do encantamento é um número; o do pet, parte do ataque. Depois, o bônus contra Elite e chefe (e, fora do mundo online, o crítico).
  if(s.verdadeiro||s.verdadeiroPet){const v=(s.verdadeiro||0)*n/Math.max(1,s.atk)+n*(1+(s.impacto||0)/100)*(s.verdadeiroPet||0)/100;result.parts.true=v;result.total=Math.max(1,Math.round(result.total+v))}
  if(vezes!==1){for(const k of Object.keys(result.parts))result.parts[k]*=vezes;result.total=Math.round(result.total*vezes)}
  // No Cais, a abertura contra um comum de vida cheia deixa pelo menos 10% até o nível 62.
  // No modo online o servidor faz o corte final, com a runa e o crítico, em ritmo-cais.sql.
  if(p.level<=62&&!m.cfg?.elite&&m.hp===m.maxhp&&['cs_cao','cs_viuva','cs_guarda'].includes(m.id))
   result.total=Math.min(result.total,Math.floor(m.maxhp*.9));
  // Reflexo: o monstro devolve parte do dano do elemento (ex.: morto-vivo devolve 300% do dano sombrio). O jogador defende com a própria ficha.
  for(const [kind,pc] of Object.entries(alvo.reflete||{}))if(parts[kind]>0&&!p.dead){const volta=damage({[kind]:parts[kind]*pc/100},s,RPJoias.resMax).total;float(p.x,p.y-58,'Refletido',data.colors[kind]);oldDamagePlayer(volta,m)}
  // Imune ao golpe do herói, mas não à runa dele: o golpe segue sem dano, para o servidor ver se é a vez dela.
  if(!result.total){float(m.x,m.y-42,'Imune','#c8d0dc');RPAfinidade.imune(m);if(!m.cfg?.room&&window.RPWorld?.live()&&window.RPRunas?.fere(m))window.RPWorld.registerHit(m,0,golpeForca,true);return}
  const index=floaters.length;window.RPCalibragem.avisa(m);
  const life=m.hp;oldDamageMob(m,result.total);partir(index,result.parts,'#181c18');
  if(critico)window.RPPassivas.critico(result.total,s);
  if(local&&s.sangra&&!m.dead&&Math.random()*100<s.sangra)window.RPEncantos.sangraLocal(m,result.total);
  if(m.hp<life){Ecos.contact(m);Armory.stars.drain(life-m.hp)}
  if(m.dead){if(m.cfg.room)Salas.localWin(m);if(lastLevel!==p.level)recalc();drop(m);drawStats(true);}
 };
 // O antídoto segura o veneno dos monstros; no chefe e no Eco, só as poças do chão (game.js), senão 16 de ouro venciam a Medusa.
 // Chefe de sala e Eco tiram pelo menos uma parte da vida cheia (cfg.piso, em salas.json): defesa alta ajuda, mas não anula a luta. O chefe de sala também tem
 // um máximo por golpe (cfg.teto): pouca defesa dói mais, mas ninguém cai de vida cheia num golpe só.
 // Monstros 10% mais fortes: com a defesa vindo dos itens, ir à hunt sem o equipamento do nível pesa.
 damagePlayer=function(n,m){if(!ensure()||p.dead||!Number.isFinite(n)||n<=0)return;const df=p.fragilAte>worldTime?{...s,def:s.def*RPMales.defesa()}:s;if(m?.cfg?.kind==='poison'&&!m.cfg.piso&&p.cleanUntil>worldTime)return;lastCombat=worldTime;
  // Encantamento da armadura: esquiva anula, bloqueio corta pela metade e a defesa contra Elite e chefe reduz.
  const E=window.RPEncantos,lim=E.C.limites;
  const foge=(s.esquiva||0)+window.RPPassivas.esquiva()+(window.RPRunas?.esquiva()||0);if(m&&foge&&Math.random()*100<Math.min(lim.esquiva,foge)){float(p.x,p.y-58,'Esquivou','#b9e87e');return}if(m)n*=window.RPRunas?.guarda()??1;
  if(m&&s.bloqueio&&Math.random()*100<Math.min(lim.bloqueio,s.bloqueio)){n*=.5;float(p.x,p.y-70,'Bloqueou','#a9cdf2')}
  if(s.firmeza&&E.forte(m))n*=1-Math.min(lim.firmeza,s.firmeza)/100;if(m)n*=window.RPPassivas.firme()*window.RPCalibragem.apanha(m);
  if(m?.cfg?.room)n*=Salas.peso();n*=1.1;const ficha=data.mobs[m?.cfg?.ficha||m?.id],mix=ficha?.ataque||{[ficha?.kind||"physical"]:100},kind=Object.entries(mix).sort((a,b)=>b[1]-a[1])[0][0];const v=damage(Object.fromEntries(Object.entries(mix).map(([k,pc])=>[k,n*pc/100])),df,RPJoias.resMax),index=floaters.length;const fam=k=>window.RPCombate.fisico(k)?'physical':['dark','death'].includes(k)?'death':'element',partes={};let total=0;for(const [k,val] of Object.entries(v.parts)){const r=val*(1-(df.star?.[fam(k)]||0))*(1-(df.reducao||0)/100);partes[k]=r;total+=r}if(m?.cfg?.piso){const q=n/1.1/m.cfg.dmg,T=m.cfg.teto;total=Math.max(total,s.hp*m.cfg.piso/100*q);if(T)total=Math.min(total,s.hp*Math.min(T[0]*q,T[1])/100)}const vida=p.hp;if(v.total>0)oldDamagePlayer(Math.max(1,Math.round(total)),m);partir(index,partes,'#5c1010');window.RPMales?.golpe(m,vida-p.hp)};
 const prevUI=updateUI;updateUI=function(){ensure();prevUI();drawStats();};
 const prevUpdate=update;update=function(dt){ensure();Armory.stars.tick(dt);window.RPPassivas.tick(dt);window.RPEncantos.tick();window.RPMales?.tick();RPPocao.tick();prevUpdate(dt);};
 const oldSelect=selectClass;selectClass=function(i,announce){oldSelect(i,announce);ensure();drawStats(true);};
 const posicaoMochila=n=>posicoes?.[n]??n;
 window.rupteryaRPG={posicaoMochila,prever,encantos:()=>encantos,collect:drop,received,sync,classBase:data.classes,labels:data.labels,items:data.items,monsterTypes:data.mobs,stats:()=>ensure()?JSON.parse(JSON.stringify(s)):null,equipment:()=>Object.fromEntries(Object.entries(gear).map(([k,v])=>[k,v.id])),bag:()=>bag.map(v=>v.id),calculateDamage:damage,restore,change,canChange,recalculate:recalc};
 if(typeof p!=="undefined"&&p){ensure();drawStats(true);}
})({"classes":{"glad":[9,5,"slash"],"cent":[15,8,"blunt"],"arch":[4,4,"pierce"],"hammer":[8,4,"blunt"],"lance":[8,5,"pierce"],"pal":[12,11,"slash"],"sam":[5,5,"slash"]},"mobs":{"inf_condenado":{"level":132,"family":"Condenado","def":124,"mdef":96,"kind":"blunt","resist":{"holy":-30,"fire":20,"dark":25,"ice":-10}},"inf_diabrete":{"level":145,"family":"Demonio","def":136,"mdef":106,"kind":"fire","resist":{"fire":40,"dark":30,"holy":-30,"ice":-20}},"inf_cranio":{"level":150,"family":"Demonio","def":140,"mdef":109,"kind":"fire","resist":{"fire":45,"holy":-30,"ice":-20,"dark":20}},"inf_olho":{"level":158,"family":"Demonio","def":147,"mdef":115,"kind":"fire","resist":{"fire":40,"holy":-30,"dark":20,"pierce":-10}},"inf_ardente":{"level":165,"family":"Condenado","def":154,"mdef":119,"kind":"fire","resist":{"fire":50,"holy":-25,"ice":-30,"dark":20}},"inf_anciao":{"level":178,"family":"Demonio","def":165,"mdef":129,"kind":"fire","resist":{"fire":40,"dark":30,"holy":-35,"ice":-15}},"liz":{"level":2,"family":"Reptil","def":7,"mdef":5,"kind":"pierce","resist":{"slash":-10,"pierce":10,"blunt":-5,"fire":-15,"ice":10,"poison":25,"nature":10}},"kob":{"level":8,"family":"Humanoide","def":12,"mdef":10,"kind":"slash","resist":{"blunt":-15,"pierce":10,"fire":5,"ice":-10}},"fly":{"level":165,"family":"Demonio","def":154,"mdef":119,"kind":"fire","resist":{"fire":45,"holy":-35,"ice":-20,"dark":25}},"tiny":{"level":150,"family":"Demonio","def":140,"mdef":109,"kind":"blunt","resist":{"fire":35,"holy":-30,"ice":-15,"dark":20}},"blood":{"level":178,"family":"Sangue","def":165,"mdef":129,"kind":"slash","resist":{"slash":10,"holy":-25,"fire":-20,"poison":35,"dark":40,"nature":-10}},"pg_mosca":{"level":120,"family":"Praga","def":113,"mdef":88,"kind":"pierce","resist":{"poison":60,"fire":-35,"ice":-15,"blunt":15}},"pg_inchado":{"level":128,"family":"Praga","def":120,"mdef":94,"kind":"poison","resist":{"poison":60,"fire":-30,"holy":-25,"pierce":-10}},"pg_varejeira":{"level":138,"family":"Praga","def":129,"mdef":101,"kind":"pierce","resist":{"poison":65,"fire":-35,"ice":-20,"blunt":10}},"pg_putrido":{"level":148,"family":"Praga","def":138,"mdef":108,"kind":"poison","resist":{"poison":70,"fire":-30,"holy":-30,"ice":10}},"inf_cabeca":{"level":182,"family":"Demonio","def":169,"mdef":131,"kind":"fire","resist":{"fire":50,"dark":25,"holy":-30,"ice":-25}},"inf_retorcido":{"level":186,"family":"Condenado","def":172,"mdef":134,"kind":"slash","resist":{"fire":30,"dark":25,"holy":-30,"ice":-15}},"inf_vela":{"level":190,"family":"Demonio","def":176,"mdef":137,"kind":"fire","resist":{"fire":60,"holy":-25,"ice":-30,"blunt":-10}},"inf_azul":{"level":194,"family":"Condenado","def":180,"mdef":140,"kind":"fire","resist":{"fire":65,"ice":20,"holy":-30,"dark":20}},"inf_cranio_azul":{"level":198,"family":"Demonio","def":183,"mdef":143,"kind":"fire","resist":{"fire":65,"ice":20,"holy":-30,"dark":20}},"inf_arvore":{"level":203,"family":"Condenado","def":188,"mdef":146,"kind":"fire","resist":{"fire":40,"nature":40,"ice":-25,"slash":-15,"holy":-20}},"inf_mina":{"level":207,"family":"Demonio","def":191,"mdef":149,"kind":"fire","resist":{"fire":55,"pierce":25,"blunt":-15,"holy":-25,"ice":-20}},"inf_krampus":{"level":213,"family":"Demonio","def":197,"mdef":153,"kind":"fire","resist":{"fire":60,"ice":25,"holy":-35,"dark":30}},"inf_caldeirao":{"level":220,"family":"Demonio","def":203,"mdef":158,"kind":"fire","resist":{"fire":75,"dark":35,"holy":-30,"ice":-30}}},"items":[{"id":"iron_sword","name":"Espada de Ferro","slot":"weapon","art":"sword","palette":"iron","level":1,"stats":{"atk":6,"kind":"slash"},"allowed":["glad","cent","pal"],"index":0,"x":0,"y":0,"rarity":"comum"},{"id":"iron_spear","name":"Lança de Ferro","slot":"weapon","art":"spear","palette":"iron","level":1,"stats":{"atk":7,"kind":"pierce"},"allowed":["lance"],"index":1,"x":32,"y":0,"rarity":"comum"},{"id":"short_bow","name":"Arco Curto","slot":"weapon","art":"bow","palette":"wood","level":1,"stats":{"atk":5,"kind":"pierce"},"allowed":["arch"],"index":2,"x":64,"y":0,"rarity":"comum"},{"id":"iron_hammer","name":"Martelo de Ferro","slot":"weapon","art":"hammer","palette":"iron","level":1,"stats":{"atk":8,"kind":"blunt"},"allowed":["hammer"],"index":3,"x":96,"y":0,"rarity":"comum"},{"id":"iron_katana","name":"Katana de Ferro","slot":"weapon","art":"katana","palette":"iron","level":1,"stats":{"atk":6,"kind":"slash"},"allowed":["sam"],"index":4,"x":128,"y":0,"rarity":"comum"},{"id":"steel_sword","name":"Espada de Aço","slot":"weapon","art":"sword","palette":"steel","level":5,"stats":{"atk":13,"kind":"slash","haste":4},"allowed":["glad","cent","pal"],"index":5,"x":160,"y":0,"rarity":"incomum"},{"id":"holy_sword","name":"Espada da Aurora","slot":"weapon","art":"sword","palette":"holy","level":8,"stats":{"atk":15,"kind":"slash","elements":{"holy":20}},"allowed":["glad","cent","pal"],"index":6,"x":192,"y":0,"rarity":"raro"},{"id":"fire_spear","name":"Lança das Brasas","slot":"weapon","art":"spear","palette":"fire","level":8,"stats":{"atk":16,"kind":"pierce","elements":{"fire":20}},"allowed":["lance"],"index":7,"x":224,"y":0,"rarity":"raro"},{"id":"ice_bow","name":"Arco Glacial","slot":"weapon","art":"bow","palette":"ice","level":8,"stats":{"atk":13,"kind":"pierce","elements":{"ice":20},"haste":5},"allowed":["arch"],"index":8,"x":0,"y":32,"rarity":"raro"},{"id":"shadow_katana","name":"Katana Sombria","slot":"weapon","art":"katana","palette":"dark","level":8,"stats":{"atk":15,"kind":"slash","elements":{"dark":20},"haste":5},"allowed":["sam"],"index":9,"x":32,"y":32,"rarity":"raro"},{"id":"iron_helm","name":"Elmo de Ferro","slot":"helmet","art":"helmet","palette":"iron","level":1,"stats":{"def":6,"hp":10},"allowed":null,"index":10,"x":64,"y":32,"rarity":"comum"},{"id":"steel_helm","name":"Elmo de Aço","slot":"helmet","art":"helmet","palette":"steel","level":5,"stats":{"def":12,"mdef":3,"hp":20},"allowed":null,"index":11,"x":96,"y":32,"rarity":"incomum"},{"id":"leather_armor","name":"Peitoral de Couro","slot":"chest","art":"armor","palette":"wood","level":1,"stats":{"def":7,"mdef":2,"hp":15},"allowed":null,"index":12,"x":128,"y":32,"rarity":"comum"},{"id":"steel_armor","name":"Armadura de Aço","slot":"chest","art":"armor","palette":"steel","level":5,"stats":{"def":17,"mdef":5,"hp":35},"allowed":null,"index":13,"x":160,"y":32,"rarity":"incomum"},{"id":"leather_legs","name":"Calças de Couro","slot":"legs","art":"legs","palette":"wood","level":1,"stats":{"def":4,"hp":5},"allowed":null,"index":14,"x":192,"y":32,"rarity":"comum"},{"id":"steel_legs","name":"Grevas de Aço","slot":"legs","art":"legs","palette":"steel","level":5,"stats":{"def":11,"mdef":3,"hp":15},"allowed":null,"index":15,"x":224,"y":32,"rarity":"incomum"},{"id":"leather_boots","name":"Botas de Couro","slot":"boots","art":"boots","palette":"wood","level":1,"stats":{"def":3,"move":4},"allowed":null,"index":16,"x":0,"y":64,"rarity":"comum"},{"id":"swift_boots","name":"Botas do Vento","slot":"boots","art":"boots","palette":"nature","level":5,"stats":{"def":6,"move":12},"allowed":null,"index":17,"x":32,"y":64,"rarity":"incomum"},{"id":"iron_shield","name":"Escudo de Ferro","slot":"offhand","art":"shield","palette":"iron","level":1,"stats":{"def":9,"mdef":3},"allowed":["glad","cent","pal"],"index":18,"x":64,"y":64,"rarity":"comum"},{"id":"ward_shield","name":"Escudo do Guardião","slot":"offhand","art":"shield","palette":"holy","level":6,"stats":{"def":18,"mdef":12,"resist":{"holy":10,"dark":10}},"allowed":["glad","cent","pal"],"index":19,"x":96,"y":64,"rarity":"incomum"},{"id":"copper_ring","name":"Anel de Cobre","slot":"ring","art":"ring","palette":"wood","level":1,"stats":{"atk":2,"hp":8},"allowed":null,"index":20,"x":128,"y":64,"rarity":"comum"},{"id":"venom_ring","name":"Anel Venenoso","slot":"ring","art":"ring","palette":"nature","level":5,"stats":{"atk":3,"elements":{"poison":12}},"allowed":null,"index":21,"x":160,"y":64,"rarity":"incomum"},{"id":"ember_ring","name":"Anel de Brasa","slot":"ring","art":"ring","palette":"fire","level":5,"stats":{"atk":3,"elements":{"fire":12}},"allowed":null,"index":22,"x":192,"y":64,"rarity":"incomum"},{"id":"silver_neck","name":"Colar de Prata","slot":"neck","art":"neck","palette":"steel","level":1,"stats":{"mdef":5,"mp":10},"allowed":null,"index":23,"x":224,"y":64,"rarity":"comum"},{"id":"holy_neck","name":"Colar da Luz","slot":"neck","art":"neck","palette":"holy","level":6,"stats":{"mdef":9,"mp":18,"elements":{"holy":10},"resist":{"dark":15}},"allowed":null,"index":24,"x":0,"y":96,"rarity":"incomum"},{"id":"shadow_neck","name":"Colar Sombrio","slot":"neck","art":"neck","palette":"dark","level":6,"stats":{"mdef":9,"mp":18,"elements":{"dark":10},"resist":{"fire":10}},"allowed":null,"index":25,"x":32,"y":96,"rarity":"incomum"},{"id":"arrow_quiver","name":"Aljava de Caça","slot":"extra","art":"quiver","palette":"wood","level":1,"stats":{"atk":4,"haste":3},"allowed":["arch"],"index":26,"x":64,"y":96,"rarity":"comum"},{"id":"nature_quiver","name":"Aljava Espinhosa","slot":"extra","art":"quiver","palette":"nature","level":6,"stats":{"atk":7,"elements":{"nature":15}},"allowed":["arch"],"index":27,"x":96,"y":96,"rarity":"incomum"},{"id":"cloth_pack","name":"Mochila de Couro","slot":"bag","art":"bag","palette":"wood","level":1,"stats":{"capacity":4},"allowed":null,"index":28,"x":128,"y":96,"rarity":"comum"},{"id":"hunter_pack","name":"Mochila do Caçador","slot":"bag","art":"bag","palette":"nature","level":5,"stats":{"capacity":8},"allowed":null,"index":29,"x":160,"y":96,"rarity":"incomum"},{"id":"storm_hammer","name":"Martelo da Tempestade","slot":"weapon","art":"hammer","palette":"ice","level":8,"stats":{"atk":20,"kind":"blunt","elements":{"ice":20}},"allowed":["hammer"],"index":30,"x":192,"y":96,"rarity":"raro"},{"id":"bronze_charm","name":"Talismã de Bronze","slot":"extra","art":"charm","palette":"holy","level":1,"stats":{"mdef":4,"mp":8},"allowed":null,"index":31,"x":224,"y":96,"rarity":"comum"}],"colors":{"slash":"#f2ead8","pierce":"#f2ead8","blunt":"#f2ead8","physical":"#f2ead8","fire":"#ff8a3d","ice":"#7fd8ff","holy":"#ffd75a","dark":"#e0566e","nature":"#c9a35b","poison":"#8ee04f","magic":"#b77cff"},"labels":{"slash":"Corte","pierce":"Perfuração","blunt":"Impacto","physical":"Físico","magic":"Mágico","fire":"Fogo","ice":"Gelo","holy":"Sagrado","dark":"Sombrio","nature":"Natureza","poison":"Veneno"}},function calculateDamage(parts,defender,teto=100,pen=0,penetra=0){
 const physical=new Set(["slash","pierce","blunt","physical"]);
 const result={total:0,parts:{}};
 for(const [kind,value] of Object.entries(parts)){
  const raw=Math.max(0,Number(value)||0);if(!raw)continue;
  const defense=Math.max(0,Number(physical.has(kind)?defender.def:defender.mdef*(1-Math.min(90,pen)/100))||0)*(1-Math.min(60,penetra||0)/100);
  const resistance=Math.max(-100,Math.min(teto,Number(defender.resist?.[kind])||0));// 100 = imune; −100 = dano dobrado
  const final=raw*100/(100+defense)*(1-resistance/100);
  result.parts[kind]=final;result.total+=final;
 }
 result.total=result.total>0?Math.max(1,Math.round(result.total)):0;return result;
},function getStats(base,level,equipment,data){
 const c=data.classes[base.id]||[5,5,"slash"];
 const n=Math.max(0,level-1);
 const pp=window.RPCombate.papel(base.id),g=pp.cresce;
 const out={atk:base.dmg+Math.floor(g.atk*n),def:c[0]+Math.floor(g.def*n),mdef:c[1]+Math.floor(g.mdef*n),kind:c[2],hp:base.hp+Math.round(g.hp*n),mp:base.mp+Math.round(g.mp*n),haste:0,move:0,capacity:19,crit:0,cura:0,fisicoItens:0,rouboItens:0,resistItens:0,bonus:{},elements:{},resist:{}};
 for(const item of Object.values(equipment)){
  if(!item)continue;
  const s=Armory.stars.effective(item).stats;
  for(const k of ["atk","def","mdef","hp","mp","haste","move","capacity","crit","cura"])out[k]+=(s[k]||0);
  out.fisicoItens+=s.fisico||0;out.rouboItens+=s.roubo||0;for(const v of Object.values(s.resist||{}))out.resistItens+=v;
  out.resistFisica=(out.resistFisica||0)+(s.resist?.physical||0);for(const k of window.RPEncantos.NOVOS)if(s[k])out[k]=(out[k]||0)+s[k];
  if(s.kind)out.kind=s.kind;
  for(const k of ["elements","resist","bonus"])for(const [type,value] of Object.entries(s[k]||{}))out[k][type]=(out[k][type]||0)+value;
 }
 // Arcanista, Pyromancer e Clériga batem com o elemento da classe, qualquer que seja o cajado. As outras classes batem com o tipo físico da arma.
 if(pp.elemento)out.kind=pp.elemento;else if(!window.RPCombate.fisico(out.kind))out.kind=c[2];
 out.passivas=window.RPPassivas.conta(Object.values(equipment));out.cheio=window.RPPassivas.completo(Object.values(equipment));out.passiva=window.RPPassivas.media(out.passivas,out.cheio);
 out.chi=base.id==='monk'?RPDefesas.chi(level):0; // poder mágico do Monge: só entra no golpe com o R aceso
 out.papel=pp.id;out.crit=Math.min(100,out.crit+(pp.crit||0));out.pen=(pp.pen||0)+window.RPPassivas.fura(out.passivas,out.cheio);out.reducao=pp.reducao||0;out.curaPct=pp.curaPct||0;
 out.haste=Math.min(40,out.haste);out.move=Math.min(30,out.move);
 out.rate=Math.max(.45,base.rate/(1+out.haste/100));out.speed=base.speed*(1+out.move/100);
 return out;
});