// Passiva de cada chefe (pedido do dono, 26/12/2026: "item lendário pra cima já pode começar a ter uma passiva que aumenta quanto mais item do mesmo chefe
// tem"). Incluído em armory.js. A tabela única é passivas.json: `v` é a força com 1, 2, 3 e 4 peças do mesmo chefe vestidas; o Eco dele conta junto.
//  · A passiva acende com uma peça Lendária ou melhor (`rank`) do chefe; peça de raridade menor não acende, mas conta para crescer.
//  · Vale contra monstros, não entre jogadores. `media` é quanto dela conta no Poder, já que a condição nem sempre está valendo.
// O servidor faz a mesma conta com a mesma tabela (cat_config 'passivas', servidor/classes-itens.sql: passiva_ficha, passiva_golpe).
const RPPassivas=window.RPPassivas=(()=>{
 const C=/* @json passivas.json */null,CH=C.chefes
 const chefe=i=>{const k=String(i?.source||'').match(/^(?:w_|eco-|d_)(\w+)$/)?.[1];return CH[k]?k:null}
 // {chefe:[peças, força]} do que está vestido.
 function conta(pecas){
  const n={},acende={},out={}
  for(const i of pecas||[]){const k=i?.slot&&chefe(i);if(!k)continue;n[k]=(n[k]||0)+1;if((i.rank|0)>=C.rank)acende[k]=true}
  for(const k in acende)out[k]=[n[k],CH[k].v[Math.min(C.max,n[k])-1]]
  return out
 }
 const media=o=>Object.entries(o||{}).reduce((a,[k,[,v]])=>a+v*CH[k].media,0)
 // ── Em luta. Tudo aqui é por instante, sem sorteio, para o jogo e o servidor chegarem à mesma conta.
 let min={},med={},dra={n:0,ate:0},visto=new WeakMap()
 const hora=()=>typeof worldTime==='number'?worldTime:0,sinal=(m,k,txt)=>{const j=visto.get(m)||{};if(j[k]>hora())return;j[k]=hora()+(k==='minotaur'||k==='medusa'?3:20);visto.set(m,j);if(typeof float==='function')float(m.x,m.y-70,txt,'#ffcf5c');window.RPArte?.passiva?.(k,m)}
 // Quanto o golpe neste monstro cresce (1 = nada). Servidor: passiva_golpe.
 function golpe(m,s){
  const P=s?.passivas;if(!P||!m)return 1
  const t=hora(),v=k=>P[k]?.[1]||0,vida=m.cfg?.peca?50:m.maxhp>0?100*m.hp/m.maxhp:100;let q=0 // ovo e harpia da sala: sem Mergulho nem Ceifa, como no servidor
  if(v('gryphon')&&vida>=CH.gryphon.acima){q+=v('gryphon');sinal(m,'gryphon','Mergulho')}
  if(v('rider')&&vida<=CH.rider.abaixo){q+=v('rider');sinal(m,'rider','Ceifa')}
  if(v('rex')&&m.sangraAte>t){q+=v('rex');sinal(m,'rex','Faro')}
  if(v('minotaur')){const c=CH.minotaur,n=min.m===m&&min.ate>t?min.n:0;q+=v('minotaur')*n;if(n===0||t-min.em>.3)min={m,n:Math.min(c.pilhas,n+1),ate:t+c.dura,em:t};if(n===c.pilhas)sinal(m,'minotaur','Fúria')}
  if(v('medusa')){const c=CH.medusa;if(med.m===m&&med.ate>t)q+=v('medusa');else if(!(med.volta>t)){med={m,ate:t+c.dura,volta:t+c.volta};q+=v('medusa');sinal(m,'medusa','Pedra')}}
  if(v('dragon')&&dra.ate>t)q+=v('dragon')*dra.n
  return 1+q/100
 }
 // Habilidade usada (Q, E, R ou F): a brasa do Dragão sobe.
 function uso(k,s=window.rupteryaRPG?.stats()){if(k==='a'||!s?.passivas?.dragon)return;const t=hora(),c=CH.dragon;dra={n:Math.min(c.pilhas,(dra.ate>t?dra.n:0)+1),ate:t+c.dura};window.RPArte?.passiva?.('dragon',p)}
 // Golpe crítico: o que volta em vida. `dano` é o golpe inteiro.
 function critico(dano,s=window.rupteryaRPG?.stats()){const v=s?.passivas?.demon?.[1];if(!v||!p||p.dead)return 0;const n=Math.min(p.maxhp-p.hp,Math.max(1,Math.round(dano*v/100)));if(n>0){ganha(p,'hp',n);float(p.x,p.y-44,'+'+n,'#7bed9f');window.RPArte?.passiva?.('demon',p)}return n}
 const texto=(k,v)=>CH[k].faz.replace('{v}',v)
 return {C,chefe,conta,media,golpe,uso,critico,texto,zera(){min={};med={};dra={n:0,ate:0}}}
})();
