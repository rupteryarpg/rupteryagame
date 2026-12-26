// Passiva dos itens Lendários e Míticos. Pedidos do dono, 26/12/2026: "item lendário pra cima já pode começar a ter uma passiva que aumenta quanto mais
// item do mesmo chefe tem"; "todo o set tem que ter a passiva se eu pegar um capacete ele vai ter a passiva la e se eu completar o set a passiva completa,
// deve ser diminuida um pouco começa nos 5%". Incluído em armory.js. A tabela única é passivas.json:
//  · `chefes`: peça do mesmo chefe (o Eco conta junto). `sets`: peça do conjunto (`ids`) ou solta da mesma família (`pecas`); os dois conjuntos de cada
//    classe, o Lendário e o Mítico, contam juntos. `v` é a força cheia com 1, 2, 3... peças vestidas.
//  · A passiva acende com uma peça Lendária ou melhor (`rank`); peça de chefe de raridade menor não acende, mas conta para crescer.
//  · Passivas diferentes somam no mesmo golpe, até `teto`. Vale contra monstros, não entre jogadores. `media` é quanto dela conta no Poder.
//  · `tipo`: cheia/fraca (vida do alvo), sangra, mesmo (golpes seguidos no alvo), racha (uma janela a cada `volta`), brasa (depois de habilidade), cura.
// O servidor faz a mesma conta com a mesma tabela (cat_config 'passivas', servidor/passiva-do-set.sql: passiva_ficha, passiva_golpe, passiva_uso).
const RPPassivas=window.RPPassivas=(()=>{
 const C=/* @json passivas.json */null,CH=C.chefes,G={...CH,...C.sets},POR=new Map()
 for(const [k,s] of Object.entries(C.sets))for(const x of [...s.ids,...s.pecas||[]])POR.set(x,k)
 const chefe=i=>{const k=String(i?.source||'').match(/^(?:w_|eco-|d_)(\w+)$/)?.[1];return CH[k]?k:null}
 // De qual passiva a peça é: a do chefe que a solta ou a do conjunto dela. O id vem como base~versão@chave; a peça vestida tem a chave.
 const qual=i=>chefe(i)||POR.get(i?.setId)||POR.get(String(i?.id||'').split(/[~@]/)[0])||null
 const forca=(k,n)=>{const v=G[k].v;return v[Math.min(v.length,Math.max(1,n))-1]}
 // {passiva:[peças, força]} do que está vestido.
 function conta(pecas){
  const n={},acende={},out={}
  for(const i of pecas||[]){const k=i?.slot&&qual(i);if(!k)continue;n[k]=(n[k]||0)+1;if((i.rank|0)>=C.rank)acende[k]=true}
  for(const k in acende)out[k]=[n[k],forca(k,n[k])]
  return out
 }
 const media=o=>{let d=0,c=0;for(const [k,[,v]] of Object.entries(o||{}))if(G[k].tipo==='cura')c+=v*G[k].media;else d+=v*G[k].media;return Math.min(C.teto,d)+c}
 // ── Em luta. Tudo aqui é por instante, sem sorteio, para o jogo e o servidor chegarem à mesma conta.
 let em={},visto=new WeakMap()
 const hora=()=>typeof worldTime==='number'?worldTime:0
 const sinal=(m,k)=>{const j=visto.get(m)||{},g=G[k];if(j[k]>hora())return;j[k]=hora()+(g.tipo==='mesmo'||g.tipo==='racha'?3:20);visto.set(m,j);if(typeof float==='function')float(m.x,m.y-70,g.sinal,'#ffcf5c');window.RPArte?.passiva?.(k,m)}
 // Quanto o golpe neste monstro cresce (1 = nada). Servidor: passiva_golpe.
 function golpe(m,s){
  const P=s?.passivas;if(!P||!m)return 1
  const t=hora(),vida=m.cfg?.peca?50:m.maxhp>0?100*m.hp/m.maxhp:100;let q=0 // ovo e harpia da sala: vida 50 fixa, como no servidor
  for(const k in P){const g=G[k],v=P[k][1],e=em[k];let vale=false
   switch(g.tipo){
    case 'cheia':if(vale=vida>=g.vida)q+=v;break
    case 'fraca':if(vale=vida<=g.vida)q+=v;break
    case 'sangra':if(vale=m.sangraAte>t)q+=v;break
    case 'mesmo':{const n=e?.m===m&&e.ate>t?e.n:0;q+=v*n/g.pilhas;if(n===0||t-e.em>.3)em[k]={m,n:Math.min(g.pilhas,n+1),ate:t+g.dura,em:t};vale=n===g.pilhas;break}
    case 'racha':if(e?.m===m&&e.ate>t)q+=v;else if(!(e?.volta>t)){em[k]={m,ate:t+g.dura,volta:t+g.volta};q+=v;vale=true}break
    case 'brasa':if(e?.ate>t)q+=v*e.n/g.pilhas}
   if(vale)sinal(m,k)}
  return 1+Math.min(C.teto,q)/100
 }
 // Habilidade usada (Q, E, R ou F): as passivas de `brasa` sobem.
 function uso(tecla,s=window.rupteryaRPG?.stats()){
  if(tecla==='a')return;const t=hora()
  for(const k in s?.passivas||{}){const g=G[k];if(g.tipo!=='brasa'||g.teclas&&!g.teclas.includes(tecla))continue
   em[k]={n:Math.min(g.pilhas,(em[k]?.ate>t?em[k].n:0)+1),ate:t+g.dura};window.RPArte?.passiva?.(k,p)}
 }
 // Golpe crítico: o que volta em vida. `dano` é o golpe inteiro.
 function critico(dano,s=window.rupteryaRPG?.stats()){const v=s?.passivas?.demon?.[1];if(!v||!p||p.dead)return 0;const n=Math.min(p.maxhp-p.hp,Math.max(1,Math.round(dano*v/100)));if(n>0){ganha(p,'hp',n);float(p.x,p.y-44,'+'+n,'#7bed9f');window.RPArte?.passiva?.('demon',p)}return n}
 const texto=(k,v)=>G[k].faz.replace('{v}',v)
 return {C,G,chefe,qual,forca,conta,media,golpe,uso,critico,texto,zera(){em={}}}
})();
