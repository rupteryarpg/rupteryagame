// Afinidade: quanto do golpe do herói passa por cada monstro: fraqueza, resistência e imunidade da ficha dele, e a armadura, física ou mágica (defesas.js),
// comparada com a de um monstro comum do mesmo nível.
// Usam: a Casa de Caça (game.js → openGuide, que avisa antes da viagem), o farm automático (hunt.js), a ficha do alvo (rpg-system.js) e a wiki.
const RPAfinidade=window.RPAfinidade=(()=>{
 const T=window.RP_TIPOS,FIS=['slash','pierce','blunt'],guarda=new Map();let velho=0,mundo=0;
 const resist=m=>window.rupteryaRPG?.monsterTypes?.[m?.cfg?.ficha||m?.id||m]?.resist||{},corta=v=>1-Math.max(-100,Math.min(100,v||0))/100;
 // Do que é feito o golpe agora: a arma, o que os itens, as jóias, o imbuimento e a infusão somam. Dano verdadeiro passa por tudo.
 function partes(){
  const s=window.rupteryaRPG?.stats?.();if(!s)return null;
  const P={[s.kind]:RPCombate.fisico(s.kind)?100:100+(s.magico||0)};for(const [k,v] of Object.entries(s.elements||{}))P[k]=(P[k]||0)+v;RPJoias.golpe(P,s);
  for(const [k,v] of Object.entries(s.bonus||{}))P[k]=(P[k]||0)+v*100/Math.max(1,s.atk);
  if(s.chi&&p?.corAte>worldTime)P.magic=(P.magic||0)+s.chi*100/Math.max(1,s.atk);
  const v=(s.verdadeiroPet||0)+(s.verdadeiro||0)*100/Math.max(1,s.atk);if(v>0)P.true=v;return P
 }
 // A armadura forte segura mais e a fraca segura menos do que a média: é o que muda de um herói físico para um mágico.
 function couraca(id,k){
  const t=window.rupteryaRPG?.monsterTypes?.[id];if(!t?.armadura||k==='true')return 1;
  const f=RPCombate.fisico(k),M=RPDefesas.C.monstro,L=MOB_TYPES[id]?.boss?M.chefe:[M.forte,M.fraca],v=f?t.def:t.mdef;
  return (100+v*100/(t.armadura===(f?'f':'m')?L[0]:L[1]))/(100+v)
 }
 // 1 = golpe inteiro, 1,15 = fraqueza nas hunts de 55 a 100, 0 = imune. A conta vale por 1 s: o farm automático pergunta de cada monstro a cada quadro.
 function passa(m){
  const agora=performance.now();if(agora-velho>1000||!mundo){velho=agora;mundo=partes();guarda.clear()}
  if(!mundo)return 1;const id=m?.cfg?.ficha||m?.id||m;let v=guarda.get(id);
  if(v===undefined){const r=resist(m);let a=0,b=0;for(const [k,n] of Object.entries(mundo)){a+=n;b+=n*corta(r[k])*couraca(id,k)}guarda.set(id,v=a?b/a:1)}
  return v
 }
 // A ficha em palavras: quando o grupo inteiro é imune, uma linha só ("todo golpe físico", "toda magia") no lugar de quatro ou sete.
 function resumo(r={}){
  const fora=new Set(),imune=[],cheio=l=>l.every(k=>(r[k]||0)>=100);
  if(cheio(FIS)){imune.push(['physical','todo golpe físico']);for(const k of T.fisico)fora.add(k)}
  if(cheio(T.magia)){imune.push(['magic','toda magia']);for(const k of T.magia)fora.add(k)}
  const L=Object.entries(r).filter(([k,v])=>v&&!fora.has(k)),nome=k=>RPCombate.nome(k);
  imune.push(...L.filter(([,v])=>v>=100).map(([k])=>[k,nome(k)]));
  return {imune,fraco:L.filter(([,v])=>v<0).sort((a,b)=>a[1]-b[1]).map(([k,v])=>[k,nome(k),v]),resiste:L.filter(([,v])=>v>0&&v<100).sort((a,b)=>b[1]-a[1]).map(([k,v])=>[k,nome(k),v])}
 }
 // Uma hunt inteira: o que rende e o que não passa, para este herói.
 function hunt(z){
  velho=0;const L=(z?.kinds||[]).filter(id=>MOB_TYPES[id]&&!MOB_TYPES[id].passive&&!MOB_TYPES[id].boss),n=L.map(passa);if(!L.length||!mundo)return null;
  const conta={},veda=new Set();for(const id of L){const r=resist(id);for(const [k,v] of Object.entries(r))if(v<0)conta[k]=(conta[k]||0)+1;else if(v>=100)veda.add(k)}
  const bons=Object.entries(conta).filter(([k])=>!veda.has(k)).sort((a,b)=>b[1]-a[1]).map(([k])=>k),tipo=Object.entries(mundo).sort((a,b)=>b[1]-a[1])[0][0];
  return {zero:n.every(v=>v<=0),presa:!!RPCombate.papel(p.id).elemento&&!!bons.length&&bons.every(k=>RPCombate.fisico(k)),pior:Math.min(...n),media:n.reduce((a,b)=>a+b,0)/n.length,bons,tipo,imunes:L.filter((_,i)=>n[i]<=0)}
 }
 const cor=v=>v<=0?'#ff7a6b':v<.95?'#e2b25c':v>1.05?'#8fe07a':'#d8d2c0',pc=v=>Math.round(v*100)+'%';
 // O aviso da Casa de Caça, em cima da lista de monstros. Aparece sempre que o golpe rende muito menos ou muito mais que o normal.
 function aviso(z,el){
  const h=hunt(z);el.hidden=!h||h.media>.85&&h.media<1.12&&!h.imunes.length;el.replaceChildren();if(el.hidden)return h;
  const t=document.createElement('b'),x=document.createElement('small'),lista=h.bons.slice(0,4).flatMap((k,i)=>[...(i?[', ']:[]),RPCombate.tinta(RPCombate.nome(k),k)]);el.dataset.tom=h.zero?'zero':h.media<1?'pouco':'bom';
  t.textContent=h.zero?'Seu golpe não fere ninguém nesta hunt':h.media<1?'Seu golpe rende pouco nesta hunt: '+pc(h.media):'Seu golpe rende mais nesta hunt: '+pc(h.media);
  if(h.zero&&h.presa){const s=document.createElement('span');s.textContent='A sua classe só bate com magia, e aqui só golpe físico fere. Escolha outra hunt ou vá com um amigo de golpe físico.';x.append(s)}
  else if(h.media<1){const a=document.createElement('span'),b=document.createElement('span');a.textContent='O seu golpe é';b.textContent='Aqui funcionam:';x.append(a,' ',RPCombate.tinta(RPCombate.nome(h.tipo),h.tipo),'. ',b,' ',...lista,'. ');
   const c=document.createElement('span');c.textContent='Troque a arma, o imbuimento, a infusão ou as jóias.';x.append(c)}
  el.append(t,x);return h
 }
 // No golpe que não tira vida: o "Imune" sobe do monstro (rpg-system.js) e, uma vez por espécie, o diário diz o porquê.
 const ditos=new Set();
 function imune(m){const id=m?.id;if(!id||ditos.has(id))return;ditos.add(id);const r=resumo(resist(m));log(m.cfg.name+' é imune ao seu golpe. Imune a: '+r.imune.map(x=>x[1]).join(', ')+'.'+(r.fraco.length?' Fraco a: '+r.fraco.map(x=>x[1]).join(', ')+'.':''),'bad')}
 return {partes,passa,resumo,hunt,aviso,imune,cor,pc,novo:()=>{velho=0}}
})();
