// Encantamento: a tabela de encantos.json (a mesma do servidor, cat_config 'encantamento', servidor/encantos.sql) com nome, ícone, cor e
// conta de cada bônus. O servidor sorteia; aqui se mostra. Uma peça guarda em p.joias[marca].en = {q: raridade da quantidade,
// l: [{k, v, r, e}]}; a peça encantada antes de 24/12/2026 tem um bônus só, {k, v, r, e}, e continua valendo (`linhas` lê os dois).
const RPEncantos=window.RPEncantos=(()=>{
 const C=/* @json encantos.json */null;
 const FISICOS=['slash','pierce','blunt','physical'],TIPOS=['magic','fire','ice','holy','dark','nature','poison'];
 // Os bônus que só o encantamento dá. Os outros (vida, crítico, resistência…) somam nos atributos que a peça já tem.
 const NOVOS=['magico','verdadeiro','critdano','habilidade','sangra','penetra','elite','bloqueio','esquiva','firmeza','vidaseg'];
 const INFO={fisico:['Dano físico','fisico','#f2ead8'],magico:['Dano mágico','magic','#b77cff'],atk:['Ataque','atk','#ffb36b'],verdadeiro:['Dano verdadeiro','verdadeiro','#ff8fe6'],
  crit:['Chance de crítico','crit','#ffa65c'],critdano:['Dano crítico','critdano','#ffcf5c'],habilidade:['Dano de habilidade','habilidade','#8fd0ff'],sangra:['Chance de sangrar','sangra','#ff6a78'],
  haste:['Vel. de ataque','haste','#74ead6'],penetra:['Penetração','penetra','#ffc48a'],elite:['Dano em Elite e chefe','elite','#ff9a6a'],roubo:['Roubo de vida','roubo','#ff7d95'],
  def:['Defesa','def','#a9cdf2'],mdef:['Def. mágica','mdef','#c3a4ff'],hp:['Vida','hp','#ff8a90'],mp:['Mana','mp','#74bcff'],cura:['Cura','cura','#86eba4'],vidaseg:['Vida por segundo','vidaseg','#86eba4'],
  bloqueio:['Chance de bloquear','bloqueio','#a9cdf2'],esquiva:['Chance de esquivar','esquiva','#b9e87e'],firmeza:['Defesa contra Elite e chefe','firmeza','#ffd38a'],move:['Movimento','move','#b9e87e']};
 // O que o bônus faz, para a dica.
 const FAZ={verdadeiro:'Ignora defesa e resistência do alvo.',critdano:'Aumenta o que o crítico soma ao golpe.',habilidade:'Vale para Q, E, R e F.',sangra:'O dano do golpe se repete em '+C.sangra.segundos+' s.',
  penetra:'Ignora parte da defesa do alvo (até '+C.limites.penetra+'%).',bloqueio:'Bloquear corta o golpe pela metade (até '+C.limites.bloqueio+'%).',esquiva:'Esquivar anula o golpe (até '+C.limites.esquiva+'%).',
  firmeza:'Menos dano de Elite e chefe (até '+C.limites.firmeza+'%).',elite:'Mais dano em Elite, Eco e chefe.'};
 const tipo=e=>(window.RPCombate?RPCombate.nome(e):e).toLowerCase(),pct=k=>!!C.valores[k]?.p||k==='resist';
 const nome=(k,e)=>k==='bonus'?'Adicional '+(['fogo','gelo','veneno','natureza'].includes(tipo(e))?'de ':'')+tipo(e):k==='resist'?'Resist. '+(['fogo','gelo','veneno','natureza'].includes(tipo(e))?'a ':'')+tipo(e):INFO[k]?.[0]||k;
 // Nome de uma ou duas palavras, para a lista do que pode sair.
 const CURTO={crit:'Crítico',habilidade:'Habilidade',sangra:'Sangramento',elite:'Elites',haste:'Velocidade',verdadeiro:'Verdadeiro',vidaseg:'Vida por s',bloqueio:'Bloqueio',esquiva:'Esquiva',firmeza:'Anti-chefe'};
 const curto=(k,e)=>k==='bonus'?(e?'Dano '+tipo(e):'Outro tipo'):k==='resist'?(e?nome(k,e):'Resistência'):CURTO[k]||nome(k,e);
 const icone=(k,e)=>k==='bonus'||k==='resist'?e:INFO[k]?.[1]||'afixo';
 const cor=(k,e)=>k==='bonus'||k==='resist'?(window.RPCombate?RPCombate.cor(e):'#f2ead8'):INFO[k]?.[2]||'#f2ead8';
 const numero=(k,v)=>'+'+(pct(k)?porCento(v)+'%':Math.round(v).toLocaleString('pt-BR'));
 const texto=l=>nome(l.k,l.e)+' '+numero(l.k,l.v);
 const linhas=en=>Array.isArray(en?.l)?en.l:en?.k?[en]:[];
 // Lista da peça e o dano dela: aljava, grimório e orbe (mão secundária que acompanha arma de duas mãos) dão dano, como a arma.
 const lista=i=>i?.slot==='offhand'&&i.hands===-1?'arma':C.slots[i?.slot]||null;
 const proprio=i=>{const k=i?.stats?.kind;return k?FISICOS.includes(k)?'fisico':'magico':i?.allowed?.some(c=>['mage','pyro','clerig'].includes(c))?'magico':'fisico'};
 const pode=i=>!!lista(i)&&!i.echo;
 function valor(k,nivel,r){
  const f=C.valores[k],L=Math.max(1,nivel||1),b=f.m?Math.round(f.b+f.m*L):f.b+Math.floor(L/f.d);
  return f.p?Math.round(b*C.mult[r]*10)/10:Math.max(Math.round(b*C.mult[r]),b+r)
 }
 // O que pode sair na peça: [{k, e, chance, de, ate}], do mais comum ao mais raro. `e` só quando o tipo é fixo.
 const podeSair=i=>(C.listas[lista(i)]||[]).map(([k0,chance,e])=>{const k=k0==='proprio'?proprio(i):k0;return {k,e,chance,de:valor(k,i.level,0),ate:valor(k,i.level,4)}}).sort((a,b)=>b.chance-a.chance);
 const chances=selo=>{const g=C.selos[selo]||0;return C.chances.map((c,n)=>n?c+g:c-4*g)};
 const ouro=i=>C.ouro+C.ouroNivel*(i.level||1);
 // Atributos da peça com todos os bônus (atributos_peca no servidor).
 const somar=(stats,en)=>linhas(en).reduce((s,l)=>RPAfixos.somar(s,l.k==='bonus'||l.k==='resist'?{[l.k]:{[l.e]:l.v}}:{[l.k]:l.v},1),stats);
 const forte=m=>!!(m?.cfg&&(m.cfg.elite||m.cfg.boss||m.cfg.room||m.cfg.echo));
 // Sangramento. Online o servidor sorteia e cobra; chega [alvo, dano] e dano 0 quer dizer que começou agora.
 function sangria(m,n){
  if(!m||m.dead)return;
  if(!n){window.RPArte?.viking?.sangra(m,C.sangra.segundos);window.RPLuta?.estado(m,'s',C.sangra.segundos);return}
  m.hp=Math.max(1,m.hp-n);float(m.x+9,m.y-33,'-'+paraCima(n),'#ff5a6a')
 }
 // Fora do mundo online (testes e monstros do menu DEV), a mesma conta aqui.
 const soltas=new Map();
 function sangraLocal(m,total){
  const seg=C.sangra.segundos,novo=total*C.sangra.dano/100/seg,a=soltas.get(m);
  soltas.set(m,{dps:Math.max(novo,a?.dps||0),ate:worldTime+seg,vez:a?.vez||worldTime+1});if(!a)sangria(m,0)
 }
 function tick(){for(const [m,s] of soltas){if(m.dead||worldTime>s.ate+.05){soltas.delete(m);continue}if(worldTime>=s.vez){s.vez+=1;m.hp-paraCima(s.dps)>0?sangria(m,s.dps):damageMob(m,s.dps)}}}
 return {C,NOVOS,FISICOS,TIPOS,FAZ,nome,curto,icone,cor,numero,texto,linhas,lista,proprio,pode,valor,podeSair,chances,ouro,somar,forte,sangria,sangraLocal,tick,pct}
})();
