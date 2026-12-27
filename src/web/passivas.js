// Passiva dos itens Lendários e Míticos. Pedidos do dono, 26/12/2026: "item lendário pra cima já pode começar a ter uma passiva que aumenta quanto mais
// item do mesmo chefe tem"; "todo o set tem que ter a passiva se eu pegar um capacete ele vai ter a passiva la e se eu completar o set a passiva completa,
// deve ser diminuida um pouco começa nos 5%". Incluído em armory.js. A tabela única é passivas.json:
//  · `chefes`: peça do mesmo chefe (o Eco conta junto). `sets`: peça do conjunto (`ids`) ou solta da mesma família (`pecas`); os dois conjuntos de cada
//    classe, o Lendário e o Mítico, contam juntos. `v` é a força cheia com 1, 2, 3... peças vestidas.
//  · A passiva acende com uma peça Lendária ou melhor (`rank`); peça de chefe de raridade menor não acende, mas conta para crescer.
//  · Passivas diferentes somam no mesmo golpe, até `teto`. Vale contra monstros, não entre jogadores. `media` é quanto dela conta no Poder.
//  · `tipo`: cheia/fraca (vida do alvo), sangra, mesmo (golpes seguidos no alvo), racha (uma janela a cada `volta`), brasa (depois de habilidade), cura.
//  · `cheios`: o conjunto inteiro do mesmo nome acende um efeito só dele, que não é dano (pedido do dono, 26/12/2026: "podia também criar passivas
//    diferentes para sets diferentes nao precisava ser só dano [...] o set de mago por exemplo equipando todo o set poderia da mais dano magico regen de
//    mana ou um um escudo"). Vida e escudo são contados aqui, como os dos pets; mana (fonte) e defesa ignorada (fura) também no
//    servidor (set-completo.sql). No mapa PvP só o fura vale, porque é só contra monstro, como o resto das passivas.
//  · `coringa`: a peça Rúpnica (pedido do dono, 26/12/2026: "os itens rupnicos eles podem ter passivas completa sem depender de set de bonus e ainda
//    aservir para ocmpletar o set de bonus [...] item coringa"). `troca`: a Rúpnica de mago tem a penetração mágica no lugar da do sangramento.
// O servidor faz a mesma conta com a mesma tabela (cat_config 'passivas', servidor/passiva-do-set.sql: passiva_ficha, passiva_golpe, passiva_uso).
const RPPassivas=window.RPPassivas=(()=>{
 const C=/* @json passivas.json */null,CH=C.chefes,G={...CH,...C.sets},POR=new Map()
 for(const [k,s] of Object.entries(C.sets))for(const x of [...s.ids,...s.pecas||[]])POR.set(x,k)
 const chefe=i=>{const k=String(i?.source||'').match(/^(?:w_|eco-|d_)(\w+)$/)?.[1];return CH[k]?CH[k].troca?.[String(i.id).split(/[~@]/)[0]]||k:null}
 // Peça Rúpnica: a passiva dela já vem no máximo e ela conta como mais uma peça do conjunto da classe, até para completar.
 const coringa=i=>!!i?.slot&&i.source===C.coringa,classe=k=>C.cheios[G[k]?.ids?.[0]]?1:0
 // De qual passiva a peça é: a do chefe que a solta ou a do conjunto dela. O id vem como base~versão@chave; a peça vestida tem a chave.
 const qual=i=>chefe(i)||POR.get(i?.setId)||POR.get(String(i?.id||'').split(/[~@]/)[0])||null
 const forca=(k,n)=>{const v=G[k].v;return v[Math.min(v.length,Math.max(1,n))-1]}
 // {passiva:[peças, força]} do que está vestido.
 function conta(pecas){
  const n={},acende={},out={},mais=(pecas||[]).some(coringa)?1:0
  for(const i of pecas||[]){const k=i?.slot&&qual(i);if(!k)continue;n[k]=(n[k]||0)+1;if((i.rank|0)>=C.rank)acende[k]=true}
  for(const k in acende){n[k]+=mais*classe(k);out[k]=[n[k],forca(k,n[k])]}
  return out
 }
 // Fora do teto: a cura e as duas das Rúpnicas, que não são o bônus de dano dos conjuntos e dos chefes.
 const FORA=['cura','sangra','fura'],media=(o,cheio)=>{let d=0,c=0;for(const [k,[,v]] of Object.entries(o||{}))if(FORA.includes(G[k].tipo))c+=v*G[k].media;else d+=v*G[k].media;return Math.min(C.teto,d)+c+(C.cheios[cheio]?.media||0)}
 // ── Em luta. Tudo aqui é por instante, sem sorteio, para o jogo e o servidor chegarem à mesma conta.
 let em={},visto=new WeakMap()
 const hora=()=>typeof worldTime==='number'?worldTime:0
 const sinal=(m,k)=>{const j=visto.get(m)||{},g=G[k];if(j[k]>hora())return;j[k]=hora()+(g.tipo==='mesmo'||g.tipo==='racha'?3:20);visto.set(m,j);if(typeof float==='function')float(m.x,m.y-70,g.sinal,'#ffcf5c');window.RPArte?.passiva?.(k,m)}
 // Quanto o golpe neste monstro cresce (1 = nada). Servidor: passiva_golpe.
 function golpe(m,s){
  E.bateu=hora();const P=s?.passivas;if(!P||!m)return 1
  const t=hora(),vida=m.cfg?.peca?50:m.maxhp>0?100*m.hp/m.maxhp:100;let q=0,fora=0 // ovo e harpia da sala: vida 50 fixa, como no servidor
  for(const k in P){const g=G[k],v=P[k][1],e=em[k];let vale=false
   switch(g.tipo){
    case 'cheia':if(vale=vida>=g.vida)q+=v;break
    case 'fraca':if(vale=vida<=g.vida)q+=v;break
    case 'sangra':if(vale=m.sangraAte>t)fora+=v;break
    case 'mesmo':{const n=e?.m===m&&e.ate>t?e.n:0;q+=v*n/g.pilhas;if(n===0||t-e.em>.3)em[k]={m,n:Math.min(g.pilhas,n+1),ate:t+g.dura,em:t};vale=n===g.pilhas;break}
    case 'racha':if(e?.m===m&&e.ate>t)q+=v;else if(!(e?.volta>t)){em[k]={m,ate:t+g.dura,volta:t+g.volta};q+=v;vale=true}break
    case 'brasa':if(e?.ate>t)q+=v*e.n/g.pilhas}
   if(vale)sinal(m,k)}
  return 1+(Math.min(C.teto,q)+fora)/100
 }
 // Habilidade usada (Q, E, R ou F): as passivas de `brasa` sobem.
 function uso(tecla,s=window.rupteryaRPG?.stats()){
  if(tecla==='a')return;const t=hora(),g0=ativo();if(g0?.tipo==='uso')cura(g0.v)
  for(const k in s?.passivas||{}){const g=G[k];if(g.tipo!=='brasa'||g.teclas&&!g.teclas.includes(tecla))continue
   em[k]={n:Math.min(g.pilhas,(em[k]?.ate>t?em[k].n:0)+1),ate:t+g.dura};window.RPArte?.passiva?.(k,p)}
 }
 // Golpe crítico: o que volta em vida. `dano` é o golpe inteiro.
 function critico(dano,s=window.rupteryaRPG?.stats()){const v=s?.passivas?.demon?.[1];if(!v||!p||p.dead)return 0;const n=Math.min(p.maxhp-p.hp,Math.max(1,Math.round(dano*v/100)));if(n>0){ganha(p,'hp',n);float(p.x,p.y-44,'+'+n,'#7bed9f');window.RPArte?.passiva?.('demon',p)}return n}
 const texto=(k,v)=>G[k].faz.replace('{v}',v)

 // ── Conjunto completo. Um por vez: são nove espaços (oito no Anão, que não tem mão secundária).
 const CC=C.cheios,inteiro=id=>G[POR.get(id)].v.length
 // Quais espaços do conjunto estão vestidos, e o conjunto que está completo.
 const tem=(pecas,id)=>new Set((pecas||[]).filter(i=>i?.slot&&i.setId===id).map(i=>i.slot))
 function completo(pecas){const mais=(pecas||[]).some(coringa)?1:0;for(const id of new Set((pecas||[]).map(i=>i?.setId)))if(CC[id]&&tem(pecas,id).size+mais>=inteiro(id))return id;return null}
 // Quanto da defesa mágica do monstro o golpe ignora: o Olhar Rubro e a Chama Penetrante. Servidor: `pen` na ficha.
 const fura=(o,cheio)=>Object.entries(o||{}).reduce((a,[k,[,v]])=>a+(G[k].tipo==='fura'?v:0),CC[cheio]?.tipo==='fura'?CC[cheio].v:0)
 const textoCheio=id=>CC[id].faz.replace(/\{(\w+)\}/g,(_,k)=>CC[id][k])
 // E: escudo que sobra (n) e até quando, quando ele volta, último golpe dado e o que já está aceso.
 let E={}
 function ativo(){const id=typeof p!=='undefined'&&p?.rpg?.cheio;if(!id||p.dead||window.RPWorld?.pvp?.())return null;if(E.dono!==p||E.id!==id)E={dono:p,id,n:0,ate:0,prox:0,bateu:-99,aceso:false,mostra:-99};return CC[id]}
 const teto=g=>Math.ceil(p.maxhp*g.v/100),lampejo=(espera=0)=>{const t=hora();if(t<E.mostra+espera)return;E.mostra=t;window.RPArte?.passiva?.(E.id,p)}
 function cura(pc){const n=Math.min(p.maxhp-p.hp,window.RPMales?RPMales.cura(Math.ceil(p.maxhp*pc/100)):Math.ceil(p.maxhp*pc/100));if(n>0){p.hp+=n;float(p.x,p.y-45,'+'+n,'#a5f28f');lampejo(3)}}
 function tick(dt){
  const g=ativo();if(!g||Frontier.town(p)){E.n=0;return}
  const t=hora();if(E.n>0&&E.ate<=t)E.n=0
  let liga=false
  switch(g.tipo){
   case 'escudo':if(t>=E.prox&&E.n<teto(g)){E.n=teto(g);E.ate=Infinity}break
   case 'fonte':ganha(p,'mp',dt*p.maxmp*g.v/100/g.volta);break
   case 'firme':liga=!!g.abaixo&&100*p.hp/p.maxhp<g.abaixo;break
   case 'regenera':liga=p.hp<p.maxhp&&(g.quando==='luta'?t-Math.max(E.bateu,p.batalhaEm??-99)<g.espera:t-(p.batalhaEm??-99)>=g.espera);if(liga)ganha(p,'hp',dt*p.maxhp*g.v/100)}
  if(liga&&!E.aceso)lampejo(8);E.aceso=liga
 }
 // Golpe de monstro: quanto dele chega (firme), a chance de esquivar e, já calculado, o que o escudo deixa passar.
 const firme=()=>{const g=ativo();return g?.tipo==='firme'&&(!g.abaixo||100*p.hp/p.maxhp<g.abaixo)?1-g.v/100:1}
 const esquiva=()=>{const g=ativo();return g?.tipo==='esquiva'?g.v:0}
 function recebe(val){
  const g=ativo();if(!g)return val;const t=hora()
  if(g.tipo==='bastiao'&&t>=E.prox&&p.hp-val<p.maxhp*g.abaixo/100){E.n=teto(g);E.ate=t+g.dura;E.prox=t+g.volta;E.mostra=-99}
  if(!(E.n>0)||E.ate<=t)return val
  const c=Math.min(val,E.n);E.n-=c;if(g.tipo==='escudo'&&E.prox<=t)E.prox=t+g.volta
  float(p.x,p.y-52,'Escudo '+c,'#a9cdf2');lampejo(E.n>0?1.5:.4);return val-c
 }
 // Golpe que derrubaria: a hora da próxima vez fica guardada por herói, então recarregar a página não zera.
 const kVolta=()=>'rp-set-renasce:'+p.id,falta=()=>{try{return Math.max(0,(+localStorage.getItem(kVolta())||0)-Date.now())/1000}catch{return 0}}
 function salva(){
  const g=ativo();if(g?.tipo!=='renasce'||falta()>0)return false
  try{localStorage.setItem(kVolta(),Date.now()+g.volta*60000)}catch{}
  p.hp=teto(g);p.immune=hora()+2;E.mostra=-99;lampejo();float(p.x,p.y-60,'Renasceu!','#ffd765');log(g.nome+': você voltou com '+p.hp+' de vida.','good');return true
 }
 const abateu=m=>{const g=ativo();if(g?.tipo==='abate'&&!m.cfg?.dev&&tileDistance(m,p)<=10)cura(g.v)}
 // Clériga: quanto a cura dela cresce e o que passou da vida cheia.
 const curaMais=()=>{const g=ativo();return g?.tipo==='cura'?g.v:0}
 function sobrou(n){const g=ativo();if(g?.tipo!=='sobra'||!(n>0))return;const antes=E.n;E.n=Math.min(teto(g),E.n+Math.round(n));E.ate=hora()+g.dura;if(!antes)lampejo(3)}
 // Faixa azul em cima da barra de vida do herói: o escudo que sobra.
 function barra(c,x,y,w){if(!(E.n>0)||E.dono!==p||p.dead)return;const n=Math.max(1,Math.min(w,Math.round(w*E.n/p.maxhp)));c.fillStyle='#e6f6ff';c.fillRect(x,y,n,1);c.fillStyle='#7cc0f7';c.fillRect(x,y+1,n,1)}
 return {C,G,chefe,qual,forca,conta,media,golpe,uso,critico,texto,zera(){em={};E={}},
  completo,tem,inteiro,textoCheio,tick,firme,esquiva,recebe,salva,abateu,curaMais,sobrou,fura,coringa,classe,barra,escudo:()=>E.n||0}
})();
