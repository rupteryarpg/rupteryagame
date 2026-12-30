// Runas do Caderno de Caça (27/12/2026, pedido do dono: os abates dão pontos, e com eles se compram runas "de diversos tipos", para ele "ver o que é melhor,
// comprar e usar"). Incluído em armory.js, antes de caderno.js, que abre esta aba. Números em runas.json, iguais aos do banco (cat_config 'runas').
// Quem conta os pontos, vende, guarda e decide a hora do golpe é o servidor (servidor/runas.sql): a resposta traz `runas` com [monstro, runa, dano, geração].
// Aqui ficam a mesma conta de pontos, para a tela, a janela e o que é do próprio herói: menos dano, esquiva, vida por abate, crítico e mana.
// Vale contra monstro, Eco e chefe; nunca entre jogadores.
const RPRunas=window.RPRunas=(()=>{
 const C=/* @json runas.json */null,R=C.runas,ORDEM=['fogo','gelo','sagrada','sombra','veneno','terra','impacto','guarda','vento','vida','mana','mira','ouro','saber']; // a ordem da folha (arte/ui/runas.py)
 const T={fogo:['Fogo','Runa do Fogo','A cada {volta} segundos, um golpe seu queima o monstro: {v}% do seu ataque em dano de fogo.'],
  gelo:['Gelo','Runa do Gelo','A cada {volta} segundos, um golpe seu congela e quebra: {v}% do seu ataque em dano de gelo.'],
  sagrada:['Sagrada','Runa Sagrada','A cada {volta} segundos, um golpe seu chama a luz: {v}% do seu ataque em dano sagrado.'],
  sombra:['Sombria','Runa Sombria','A cada {volta} segundos, um golpe seu chama as sombras: {v}% do seu ataque em dano sombrio.'],
  veneno:['Veneno','Runa do Veneno','A cada {volta} segundos, um golpe seu respinga ácido: {v}% do seu ataque em dano de veneno.'],
  terra:['Terra','Runa da Terra','A cada {volta} segundos, um golpe seu ergue uma pedra: {v}% do seu ataque em dano de natureza.'],
  impacto:['Impacto','Runa do Impacto','A cada {volta} segundos, um golpe seu bate mais pesado: {v}% do seu ataque em dano de impacto.'],
  guarda:['Guarda','Runa da Guarda','Você recebe {v}% menos dano dos monstros.'],vento:['Vento','Runa do Vento','Você esquiva de {v}% dos golpes dos monstros.'],
  vida:['Vida','Runa da Vida','Um abate recupera {v}% da vida. Recarga de 60 segundos.'],mana:['Mana','Runa da Mana','Você recupera {v}% da mana a cada 10 segundos.'],
  mira:['Mira','Runa da Mira','+{v}% de chance de crítico.'],ouro:['Ouro','Runa do Ouro','Os monstros deixam {v}% mais ouro.'],saber:['Saber','Runa do Saber','Você ganha {v}% mais XP dos monstros.']};
 const FAM=[['ataque','Ataque'],['defesa','Defesa'],['caca','Caça']],TETO=C.custo.length,num=v=>String(v).replace('.',',');
 const tem=id=>Math.min(TETO,p?.runas?.tem?.[id]|0),forca=(id,n=tem(id))=>n>0?R[id].v[n-1]:0,texto=(id,n)=>T[id][2].replace('{v}',num(forca(id,n))).replace('{volta}',C.volta);
 const usa=()=>(Array.isArray(p?.runas?.usa)?p.runas.usa:[]).filter((id,i,l)=>Object.hasOwn(R,id)&&tem(id)&&l.indexOf(id)===i).slice(0,C.vagas.length),acesa=id=>usa().includes(id)?forca(id):0;
 // ---------- pontos (servidor: caderno_pontos e runa_gasto) ----------
 const peso=id=>{const n=RPCaderno.nivel(id);return RPCaderno.tipo(id)==='comum'?C.peso.reduce((a,[de,v])=>n>=de?v:a,1):1},doGrau=(id,g)=>C.pontos[RPCaderno.tipo(id)][g-1]*peso(id);
 const ganhos=()=>Object.keys(RPCaderno.paginas()).reduce((s,id)=>{for(let g=RPCaderno.grau(id);g>0;g--)s+=doGrau(id,g);return s},RPCaderno.credito());
 const gasto=()=>ORDEM.reduce((s,id)=>s+(tem(id)?p.runas.pago?.[id]??C.antes.slice(0,tem(id)).reduce((a,v)=>a+v,0):0),0),saldo=()=>Math.max(0,ganhos()-gasto()),vagas=()=>{const g=ganhos();return C.vagas.filter(v=>v<=g).length};
 // ---------- em luta ----------
 function aplicar(s){
  let media=0;for(const id of usa()){const r=R[id],v=forca(id);if(r.el)media+=v/(2*C.volta);else if(r.ef==='crit')s.crit=Math.min(100,(s.crit||0)+v);else if(r.ef==='mana'&&s.star)s.star.mana=(s.star.mana||0)+s.mp*v/1000}
  if(media)s.passiva=(s.passiva||0)+media
 }
 const guarda=()=>1-acesa('guarda')/100,esquiva=()=>acesa('vento');
 let vidaAte=0
 function abateu(m,confirmado=false){
  if(!confirmado&&(window.RPWorld?.live()||performance.now()<vidaAte))return
  const v=acesa('vida');if(!v||!p||p.dead||m?.cfg?.dev||(m&&tileDistance(m,p)>10))return;
  if(!confirmado&&p.hp<p.maxhp)vidaAte=performance.now()+60000;
  const c=Math.ceil(p.maxhp*v/100),n=Math.min(p.maxhp-p.hp,window.RPMales?RPMales.cura(c):c);if(n>0){p.hp+=n;float(p.x,p.y-45,'+'+n,'#a5f28f')}}
 // Alguma runa em uso fere este monstro? Serve para quem bate com um elemento a que ele é imune.
 const fere=m=>{const r=rupteryaRPG.monsterTypes[m?.cfg?.ficha||m?.id]?.resist||{};return usa().some(id=>R[id].el&&!((r[R[id].el]||0)>=100))};
 // A runa bateu, segundo o servidor: o número na cor do dano e o estouro no monstro.
 function bate(m,k,n){if(!m||!R[k]?.el)return;float(m.x+(m.x<p.x?-16:16),m.y-66,'-'+n,window.RPCombate.cor(R[k].el));window.RPArte?.runa?.(k,m)}
 // ---------- janela ----------
 const arte=(id,g)=>{const c=el('i',g?'ru-arte ru-grande':'ru-arte');c.style.setProperty('--n',ORDEM.indexOf(id));c.setAttribute('aria-hidden','true');return c},conta=()=>{const c=el('i','ru-ponto');c.setAttribute('aria-hidden','true');return c};
 const pts=n=>{const s=el('span','ru-pts');s.append(conta(),el('b','',fmt(n)));s.title=fmt(n)+(n===1?' ponto':' pontos');return s},niveis=(n,cls='ru-niveis')=>{const s=el('span',cls);for(let k=0;k<TETO;k++)s.append(el('i',k<n?'ru-cheio':''));return s};
 let vista=null,pedindo=false,troca=false;
 // Página da esquerda: os pontos, as vagas e as pedras de cada família.
 function lista(S,redesenha){
  const U=usa(),livre=saldo(),abertas=vagas();if(!vista)vista=U[0]||ORDEM[0];
  const topo=el('div','ru-topo'),q=el('div','ru-saldo');q.append(conta(),el('b','',fmt(livre)),el('small','',livre===1?'ponto':'pontos'));topo.append(q);
  const V=el('div','ru-vagas');C.vagas.forEach((de,n)=>{const id=U[n],b=button('',()=>{if(id){vista=id;troca=false;redesenha(true)}},'ru-vaga'+(id?'':n<abertas?' ru-livre':' ru-fechada'));
   if(id){b.append(arte(id));b.title=T[id][1];b.setAttribute('aria-label',T[id][1])}else{b.disabled=true;if(n<abertas)b.append(el('small','','Livre'));else{b.append(pts(de));b.title='Abre com '+fmt(de)+' pontos ganhos'}}V.append(b)});
  topo.append(V);S.append(topo);
  for(const [f,rot] of FAM){
   const g=el('section','cd-lugar ru-fam'),h=el('h3'),ids=ORDEM.filter(id=>R[id].fam===f);h.append(el('b','',rot));const c=el('span','cd-feitos',ids.filter(tem).length+'/'+ids.length);h.append(c);const box=el('div','cd-cartas');
   for(const id of ids){const n=tem(id),b=button('',()=>{vista=id;troca=false;redesenha(true)},'cd-carta ru-carta'+(n?'':' ru-nova'));b.dataset.runa=id;b.setAttribute('aria-pressed',String(id===vista));b.title=T[id][1];
    b.append(arte(id),el('b','',T[id][0]),n?niveis(n):pts(C.custo[0]));if(U.includes(id)){b.classList.add('ru-uso');b.append(el('em','','Em uso'))}else if(n<TETO&&livre>=C.custo[n])b.classList.add('ru-da');box.append(b)}
   g.append(h,box);S.append(g)}
 }
 // Quem perde mais para ela, entre os monstros que ele já estudou (Grau II), os mais perto do nível dele primeiro.
 function fracos(el){return Object.keys(RPCaderno.paginas()).filter(id=>RPCaderno.grau(id)>1&&RPCaderno.temPagina(id)&&(rupteryaRPG.monsterTypes[id]?.resist?.[el]||0)<0).sort((a,b)=>Math.abs(RPCaderno.nivel(a)-p.level)-Math.abs(RPCaderno.nivel(b)-p.level))}
 function pagina(F,volta,redesenha,verMob){
  const id=vista,r=R[id],n=tem(id),U=usa(),on=U.includes(id),livre=saldo(),abertas=vagas(),topo=el('h3','cd-nome');topo.append(el('b','',T[id][1]));
  const palco=el('div','cd-palco ru-palco');palco.append(arte(id,true));
  const L=el('div','ru-trilha');C.custo.forEach((c,k)=>{const q=el('div','ru-nivel'+(k<n?' ru-tem':k===n?' ru-prox':''));q.append(el('b','',['I','II','III'][k]),el('strong','',(r.ef==='crit'||r.fam==='caca'&&r.ef!=='mana'?'+':'')+num(r.v[k])+'%'),k<n?el('small','','Sua'):pts(c));L.append(q)});
  F.append(volta,topo,palco,el('p','ru-faz',texto(id,Math.max(1,n))),L);
  const pe=el('div','cd-pe ru-pe'),custo=C.custo[n];
  if(troca&&n&&!on){
   const q=el('div','ru-troca');q.append(el('b','','Tirar qual?'));for(const o of U){const b=button('',()=>pede('usar',id,{sai:o},T[id][1]+' em uso.',redesenha),'ru-vaga');b.append(arte(o));b.title=T[o][1];b.setAttribute('aria-label',T[o][1]);b.disabled=pedindo;q.append(b)}
   pe.append(q,button('Voltar',()=>{troca=false;redesenha(true)}))
  }else{
   if(custo){const falta=custo-livre,b=button('',()=>pede('comprar',id,{custo},n?T[id][1]+' no nível '+(n+1)+'.':'Você comprou a '+T[id][1]+'.',redesenha),'gd-ok');b.append(el('span','',n?'Melhorar':'Comprar'),pts(custo));b.disabled=pedindo||falta>0;if(falta>0)b.title='Faltam '+fmt(falta)+' pontos';pe.append(b)}
   if(n){const b=on?button('Parar de usar',()=>pede('tirar',id,{},T[id][1]+' guardada.',redesenha)):button('Usar',()=>{if(U.length<abertas)pede('usar',id,{},T[id][1]+' em uso.',redesenha);else if(U.length===1)pede('usar',id,{sai:U[0]},T[id][1]+' em uso.',redesenha);else{troca=true;redesenha(true)}},custo?'':'gd-ok');b.disabled=pedindo;pe.append(b)}
   if(custo>livre)F.append(el('p','cd-dica ru-falta','Faltam '+fmt(custo-livre)+' pontos. Suba os graus dos monstros no Caderno para ganhar mais.'))
  }
  F.append(pe);
  if(r.el){
   const s=el('section','cd-nota'),h=el('h4'),l=fracos(r.el);h.append(icAtrib(r.el),el('b','','Fere mais'));s.append(h);
   if(l.length){const q=el('div','ru-fracos');for(const m of l.slice(0,8)){const b=button('',()=>verMob(m),'ru-fraco'),mais=-(rupteryaRPG.monsterTypes[m].resist[r.el]);b.append(RPCaderno.foto(m),el('small','','+'+mais+'%'));b.title=RPCaderno.nome(m)+' · +'+mais+'% de dano';q.append(b)}s.append(q)}
   else s.append(el('p','cd-dica','Abra o Grau II dos monstros para anotar quem é fraco a ela.'));
   s.append(el('p','cd-dica','Monstro imune a este tipo de dano não leva nada dela.'));F.append(s)}
 }
 async function pede(acao,runa,mais,bom,redesenha){
  if(pedindo)return;pedindo=true;redesenha(true);
  try{const r=await window.RPWorld.doing('runa',{acao,runa,...mais});notify(r.erro?Armory.problem(r.erro):bom);if(!r.erro){log(bom,'good');troca=false;window.RPSom?.oficio?.(acao==='comprar'?'altar-sela':'altar-runa',.7);window.rupteryaRPG?.recalculate?.()}}
  catch(e){notify(e.message==='invalid_operation'?'As runas ainda não chegaram a este servidor.':'Sem resposta do servidor. Tente de novo.')}
  finally{pedindo=false;redesenha(true)}
 }
 return {C,ORDEM,T,tem,usa,forca,texto,peso,doGrau,ganhos,gasto,saldo,vagas,aplicar,guarda,esquiva,abateu,fere,bate,lista,pagina,pts,ver:id=>{vista=id;troca=false},compra:()=>{const s=saldo();return ORDEM.some(id=>tem(id)<TETO&&C.custo[tem(id)]<=s)}}
})();
