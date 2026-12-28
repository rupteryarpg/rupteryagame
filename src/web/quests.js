// Quests por nível. A Cartógrafa, na praça, mostra a lista e conta a história; cada quest tem passos (caçar, entrar numa ruptura, libertar alguém,
// vencer um chefe, voltar). Quem aceita, conta e confere é o servidor (servidor/quests.sql): aqui fica só o que se vê e se clica.
//  · quests.json: a lista (nível, região, passos, falas) e o mapa de cada ruptura. Sem `pronta`, a quest aparece como "Em criação".
//  · a ruptura usa os andares reservados da dungeon (dungeon.js): bichos, cenas e nomes vêm de `mapas`
//  · recompensa: premios.json (itens em premios-itens.js). O servidor paga na última conversa (servidor/premios.sql); `receber` são as quests terminadas
//    que ainda não pagaram (terminou antes de haver prêmio, ou faltou lugar na mochila e no depot); `resto`, as que só devem XP, ouro e poções.
//  · em ordem (28/12/2026): uma quest só abre com todas as anteriores feitas (`anterior`). A marcada `party` não segura a fila. O servidor confere o mesmo
//    em servidor/quests-em-ordem.sql.
const RPQuests=window.RPQuests=(()=>{
 const G=/* @json quests.json */null,T=32,POR=Object.fromEntries(G.lista.map(q=>[q.id,q])),el=(n,c,t)=>{const e=document.createElement(n);if(c)e.className=c;if(t!=null)e.textContent=t;return e}
 const erros={sem_lugar:'Mochila e depot cheios. Abra espaço e receba o prêmio.',ja_recebeu:'Você já recebeu este prêmio.',longe:'Volte para a cidade e fale com a Cartógrafa.',nivel:'Seu nível ainda é baixo para esta quest.',muitas:'Você já tem '+G.maximo+' quests abertas. Termine uma antes.',em_criacao:'Esta quest ainda está em criação.',cheias:'Todas as rupturas estão ocupadas. Tente de novo em instantes.',espere:'Sua ruptura acabou de abrir. Espere um minuto para abrir outra.',guardas:'Derrote os guardas primeiro.',nao_agora:'Ainda não é a hora deste passo.',offline:'Sem conexão com o servidor.',ja_tem:'Você já aceitou esta quest.',nao_tem:'Você não está nesta quest.'}
 let minhas={},ajuda=[],receber=[],resto=[],heroi='',sel=null,d=null,pedindo=false,buscado=0,conversaAberta=null,desistindo=''
 const local=()=>!window.RPWorld?.live?.()
 const nomeDe=id=>MOB_TYPES[id]?.name||id,itemDe=id=>Armory.book.get(id)?.name||id,regiao=id=>Frontier.special[id]?.name||''
 const passo=q=>{const m=minhas[q.id];return m&&!m.f?q.passos[m.p]:null}
 // "na Ruptura de Morvane", "o Aprendiz", "a Medusa". Quest nova com nome feminino: a primeira palavra dele entra aqui.
 const FEM=/^(Arena|Astrônoma|Barda|Cartógrafa|Caçadora|Cidade|Domadora|Engrenagem|Exploradora|Fera|Medusa|Mente|Mãe|Nave|Noite|Oficina|Primeira|Prisão|Relojoeira|Ruptura|Sombra)(?= |$)/,ela=n=>FEM.test(n)
 // Em que trecho da hunt o bicho nasce, quando não é em todos: sem isso o herói procura no trecho errado.
 function trecho(k,r){const z=Frontier.special[r],Z=z&&Lateral.zonas[z.key];if(!Z)return '';const f=new Set((Z.vagas||[]).filter(v=>v.k==='rpg_'+k).map(v=>Z.faixas.findLast(f=>v.y>=f.y0)?.nome));return f.size&&f.size<Z.faixas.length?[...f].join(' e '):''}
 // Quest em criação é rascunho: nome, história e chefe só aparecem para o dono (contas do menu Dev) e nas prévias.
 const rascunho=q=>!q.pronta&&window.RPBanco?.producao!==false&&!(typeof DevMenu!=='undefined'&&DevMenu.pode?.())
 // A primeira quest que falta fazer antes desta. Quem já tinha aceitado uma mais alta segue nela.
 const anterior=q=>G.lista.find(o=>o.pronta&&!o.party&&o.nivel<q.nivel&&!minhas[o.id]?.f)
 // Em que pé está a quest para este herói.
 function estado(q){
  const m=minhas[q.id];if(m?.f)return receber.includes(q.id)?'premio':'feita';if(m)return passo(q)?.t==='falar'?'entregar':'andamento'
  return !q.pronta?'criacao':p&&p.level<q.nivel?'nivel':anterior(q)?'trancada':'nova'
 }
 const aberta=()=>G.lista.filter(q=>minhas[q.id]&&!minhas[q.id].f)
 // ---------- servidor ----------
 async function pede(acao,quest,muda){
  if(pedindo)return null;if(local()){notify('As quests precisam da conexão com o servidor.');return null}
  pedindo=true;try{const o={acao,...(quest?{quest}:{})},r=await(muda?RPWorld.passa('quest',o,muda):RPWorld.doing('quest',o));if(r.erro){notify(r.erro==='anterior'&&POR[r.falta]?'Faça antes: '+POR[r.falta].nome:erros[r.erro]||'Não foi possível agora.');return null}if(r.quests)minhas=r.quests;if(r.ajuda)ajuda=r.ajuda;if(r.receber){receber=r.receber;resto=r.resto||[]}pinta();return r}
  catch{notify('Sem resposta do servidor. Tente de novo.');return null}finally{pedindo=false}
 }
 // Chega junto com a sincronização, só quando algo mudou.
 function servidor(novas){
  for(const [id,m] of Object.entries(novas)){const q=POR[id],antes=minhas[id];minhas[id]=m;if(!q)continue
   if(antes&&m.p>antes.p)avisa(q)
   else for(const [k,n] of Object.entries(m.c||{}))if(typeof n==='number'&&n!==antes?.c?.[k]){const s=q.passos[m.p],a=(s.alvos||[]).find(a=>a[0]===k);if(a)float(p.x,p.y-58,nomeDe(k)+' '+n+'/'+a[1],'#ffe2a1');else if(s.t==='juntar'&&k==='n')float(p.x,p.y-58,itemDe(s.item)+' '+n+'/'+s.n,'#ffe2a1')}
  }
  pinta()
 }
 function avisa(q){const s=passo(q),t=s?.t==='falar'?'Volte e fale com a Cartógrafa.':s?.t==='ruptura'?'A passagem está livre: fale com a Cartógrafa para entrar.':s?.t==='juntar'?'Agora junte '+itemDe(s.item)+'.':s?.t==='dungeon'?'Agora vença a dungeon '+s.nome+'.':'Próximo passo liberado.';notify(q.nome+': '+t);log('Quest '+q.nome+': '+t,'good');window.RPSom?.fx?.('nivel',.5)}
 // ---------- conversa ----------
 // Caixa de fala no pé da tela, com o rosto de quem fala. Um toque mostra o resto da frase; outro passa para a seguinte.
 const GENTE={cartografa:'Cartógrafa',aprendiz:'Aprendiz',limpador:'Limpador do Esgoto',cacadora:'Caçadora do Bosque',escultor:'Escultor',barda:'Barda',gladiador:'Gladiador Cativo',barqueiro:'Barqueiro',astronoma:'Astrônoma'}
 function conversa(quem,falas,fim){
  conversaAberta?.fecha(false);if(!falas?.length)return fim?.()
  const c=el('div','');c.id='rp-fala';c.setAttribute('role','dialog');c.setAttribute('aria-label',GENTE[quem]);const foto=el('canvas','fl-foto'),x=el('p',''),nome=el('b','',GENTE[quem]),b=el('button','gd-ok','Continuar');b.type='button';x.setAttribute('aria-live','polite')
  const meio=el('div','fl-meio');meio.append(nome,x);c.append(foto,meio,b);(d?.open?d:document.body).append(c)
  let i=0,t0=performance.now(),vivo=true;const inteira=()=>window.RPIdioma?.traduz?.(falas[i])??falas[i]
  const mostra=()=>{const s=inteira(),n=Math.floor((performance.now()-t0)/22);x.textContent=n>=s.length?falas[i]:s.slice(0,n);b.textContent=i===falas.length-1?'Entendi':'Continuar'}
  const anda=()=>{const s=inteira();if((performance.now()-t0)/22<s.length){t0=-1e9;return mostra()}if(++i>=falas.length)return fecha(true);t0=performance.now();mostra()}
  const fecha=ok=>{if(!vivo)return;vivo=false;clearInterval(r);c.remove();removeEventListener('keydown',tecla,true);if(conversaAberta===eu)conversaAberta=null;if(ok)fim?.()}
  const tecla=e=>{if(['Enter',' ','Escape'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();anda()}},eu={fecha,quem}
  const r=setInterval(()=>{mostra();retrato(foto,quem)},60);c.onclick=anda;addEventListener('keydown',tecla,true);conversaAberta=eu;mostra();retrato(foto,quem);b.focus({preventScroll:true})
 }
 const retrato=(c,quem)=>LateralGente.retrato(c,quem,performance.now()/1000)
 // ---------- ações ----------
 const aceitar=q=>conversa('cartografa',q.falas?.aceitar,async()=>{const r=await pede('aceitar',q.id);if(r){log('Quest aceita: '+q.nome,'good');window.RPSom?.fx?.('mochila',.6)}})
 const entregar=q=>conversa('cartografa',q.falas?.fim,async()=>{const r=await pede('falar',q.id);if(r){notify('Quest concluída: '+q.nome);log('Quest concluída: '+q.nome,'good');window.RPSom?.fx?.('nivel',.8);sel=receber.includes(q.id)?q.id:proxima()?.id||q.id;pinta();ganhou(q,r.premio)}})
 async function recebe(q){const r=await pede('premio',q.id);if(r){window.RPSom?.fx?.('nivel',.8);ganhou(q,r.premio)}}
 async function entraNaRuptura(q){const r=await pede('entrar',q.id,r=>{fecha();RPDungeon.abre(r.dungeon)});if(r)log('Você entrou na ruptura: '+POR[q.id].passos.find(s=>s.mapa)?.mundo+'.','good')}
 const entrar=q=>minhas[q.id]?.c&&!Object.keys(minhas[q.id].c).length&&q.falas?.abrir?conversa('cartografa',q.falas.abrir,()=>entraNaRuptura(q)):entraNaRuptura(q)
 function cacar(q){if(!Frontier.town(p)){notify('Volte para a cidade para viajar até '+regiao(passo(q)?.regiao??q.regiao)+'.');return}const z=Frontier.special[passo(q)?.regiao??q.regiao];fecha();HuntRules.confirm(z,()=>Frontier.go(z.id))}
 async function desistir(q){if(desistindo!==q.id){desistindo=q.id;pinta();return}desistindo='';if(await pede('desistir',q.id))notify('Você desistiu: '+q.nome)}
 const proxima=()=>G.lista.find(q=>['entregar','premio'].includes(estado(q)))||G.lista.find(q=>estado(q)==='andamento')||G.lista.find(q=>estado(q)==='nova')
 // ---------- na ruptura ----------
 const mapa=()=>{const c=RPDungeon.estado().corrida;return c&&G.mapas[c.mapa]?{...G.mapas[c.mapa],c}:null}
 const lugarPreso=()=>{const m=mapa(),z=Frontier.huntAt(p);return m?.preso&&z?{x:Frontier.special[z.id].id*0+m.preso.x*T+16,y:(z.base+m.preso.y)*T+26,n:m.preso.n,gx:m.preso.x,gy:z.base+m.preso.y}:null}
 let saida=null // {t, x0}: quem foi libertado corre para a saída e some
 // O resgate aparece igual na tela de quem está na mesma ruptura: a gaiola que outro abriu também acende e solta quem estava nela.
 let viuPreso=false,soltando=false
 const luz=(x,y)=>{const {emit}=window.RPOlympFX;emit('arc-flor',x,y-4,{});for(const [a,b] of [[-20,4],[0,8],[20,4],[-12,-14],[14,-14]])emit('ol-cristal',x+a,y+b,{delay:.1});window.RPSom?.fx?.('nivel',.6)}
 const guardas=()=>{const m=mapa();return m?.preso?RPDungeon.vivos(m.preso.n):0}
 const vencida=()=>{const m=mapa();return !!m&&m.c.premier===false&&(!m.preso||!!m.c.solto)}
 // O lugar que pede um toque: a gaiola, enquanto houver alguém nela.
 function ponto(){
  const m=mapa(),l=lugarPreso();if(!m||!l||m.c.solto||conversaAberta||RPDungeon.estado().andar!==l.n)return null
  return {gx:l.gx,gy:l.gy+1,perto:Math.abs(p.x-l.x)<=70&&Math.abs(p.y-l.y)<=96,rotulo:guardas()?'DERROTE OS GUARDAS':'LIBERTAR',acao:solta}
 }
 const alvo=o=>{const l=lugarPreso();return !!l&&!mapa().c.solto&&RPDungeon.estado().andar===l.n&&Math.abs(o.x-l.x)<30&&o.y>l.y-52&&o.y<l.y+12}
 async function solta(){
  if(guardas()){notify(guardas()===1?'Falta 1 guarda':'Faltam '+guardas()+' guardas');return}
  const m=mapa(),q=POR[m.quest];soltando=true;if(!await pede('soltar',m.quest)){soltando=false;return}m.c.solto=true;RPDungeon.estado().corrida.solto=true;const l=lugarPreso();if(l)luz(l.x,l.y)
  conversa(m.preso.quem,q.falas?.preso,()=>{saida={t:worldTime,x0:l?.x||0}})
 }
 function desenha(c,z,n,x0,cx,vw,t){
  const m=mapa();if(!m?.preso||n!==m.preso.n)return;const x=x0+m.preso.x*T+16,y=(z.base+m.preso.y)*T+26;if(x<cx-300||x>cx+vw+300)return
  if(!m.c.solto){viuPreso=!soltando;LateralGente.pinta(c,'gaiola','tras',x,y,t,{sombra:false});LateralGente.pinta(c,m.preso.quem,'faz',x,y,t);LateralGente.pinta(c,'gaiola','frente',x,y,t,{sombra:false})
   const s=guardas()?0:Math.round(Math.sin(t*4)*2);if(!guardas())glifo(c,'nova',x,y-78+s);return}
  if(viuPreso&&!saida&&!soltando){viuPreso=false;luz(x,y);saida={t:worldTime,x0:x};pede('lista')}
  if(!saida){if(conversaAberta?.quem===m.preso.quem)LateralGente.pinta(c,m.preso.quem,'parado',x,y,t,{vira:p.x<x});return}
  const u=worldTime-saida.t,l=m.preso.n%2?1:-1;if(u<2.6){c.save();c.globalAlpha=Math.min(1,(2.6-u)*1.6);LateralGente.pinta(c,m.preso.quem,'anda',x+l*u*52,y,t,{vira:l<0,andou:u*52,ciclo:35.4});c.restore()} // para o lado da entrada do trecho
 }
 // O que falta neste andar, para o painel do alto: [texto, está livre?].
 function objetivo(n,vivos){
  const m=mapa(),q=vivos(n);if(!m)return ['',true]
  const preso=GENTE[m.preso?.quem]||'',chefe=nomeDe(m.chefe);if(n===3)return m.c.premier===false?[vencida()?'Ruptura vencida':ela(preso)?'Falta libertar a '+preso:'Falta libertar o '+preso,vencida()]:[ela(chefe)?'Derrote a '+chefe:'Derrote o '+chefe,false]
  if(q)return [q===1?'Falta 1 inimigo':'Faltam '+q+' inimigos',false]
  if(m.preso?.n===n&&!m.c.solto)return [ela(preso)?'Liberte a '+preso:'Liberte o '+preso,false]
  return ['Passagem aberta →',true]
 }
 // ---------- sinais ----------
 let folha=null
 function glifo(c,nome,x,y,k=1){if(!folha){folha=new Image();folha.src=QUESTS_ARTE.src}if(!folha.width)return;c.drawImage(folha,QUESTS_ARTE.nomes.indexOf(nome)*16,0,16,16,Math.round(x-8*k),Math.round(y-8*k),16*k,16*k)}
 // "!" quando há quest nova para o nível do herói, "?" quando há uma para entregar ou uma ruptura para abrir.
 function sinal(c,x,y,t){
  const l=G.lista.map(estado),abre=G.lista.some(q=>passo(q)?.t==='ruptura'),k=l.includes('entregar')||l.includes('premio')||abre?'volta':l.includes('nova')?'nova':'';if(k)glifo(c,k,x,y-8+Math.round(Math.sin(t*3.4)*2))
 }
 const icone=nome=>{const i=el('i','qs-i');i.style.backgroundImage='url('+QUESTS_ARTE.src+')';i.style.backgroundPositionX=-QUESTS_ARTE.nomes.indexOf(nome)*16+'px';i.setAttribute('aria-hidden','true');return i}
 // ---------- janela ----------
 const SINAL={feita:['feito','Concluída'],premio:['premio','Prêmio à espera'],entregar:['volta','Entregar'],andamento:['','Em andamento'],nova:['nova','Nova'],trancada:['preso','Trancada'],nivel:['','Nível baixo'],criacao:['','Em criação']}
 function tarefas(q){ // as linhas de cada passo: [ícone, verbo, o quê, contagem, pronto?]
  const m=minhas[q.id],out=[];q.passos.forEach((s,i)=>{const feito=!!m&&(m.f||m.p>i),agora=!!m&&!m.f&&m.p===i,c=agora?m.c||{}:{}
   const poe=(ic,verbo,oque,n,ok,onde='')=>out.push({ic,verbo,oque,n,ok:feito||ok,agora,onde}),derrota=(s,ok)=>poe('chefe',ela(s.nomeChefe)?'Derrotar a':'Derrotar o',s.nomeChefe,'',ok)
   if(s.t==='cacar')for(const [k,n] of s.alvos)poe('cacar','Caçar',nomeDe(k),(feito?n:c[k]||0)+' / '+n,(c[k]||0)>=n,trecho(k,q.regiao))
   else if(s.t==='juntar')poe('juntar','Juntar',itemDe(s.item),(feito?s.n:c.n||0)+' / '+s.n,(c.n||0)>=s.n,[nomeDe(s.de),trecho(s.de,q.regiao)].filter(Boolean).join(' · '))
   else if(s.t==='dungeon')poe('dungeon','Vencer a dungeon',s.nome,'',!!c.dungeon,regiao(s.regiao)+' · abre de tempos em tempos')
   else if(s.t==='ruptura'){poe('ruptura',ela(s.mundo)?'Entrar na':'Entrar no',s.mundo,'',!!(c.solto||c.chefe));if(s.preso)poe('preso',ela(s.preso)?'Libertar a':'Libertar o',s.preso,'',!!c.solto);derrota(s,!!c.chefe)}
   else if(s.t==='chefe')derrota(s,false)
   else poe('falar','Falar com a',GENTE.cartografa,'',false)});return out
 }
 function linha(q){
  const e=estado(q),b=el('button','qs-linha');b.type='button';b.dataset.estado=e;b.setAttribute('aria-pressed',String(sel===q.id));const n=el('i','qs-nivel',String(q.nivel)),t=el('span','');t.append(el('b','',rascunho(q)?'Quest em criação':q.nome),el('small','',regiao(q.regiao)))
  const f=el('em','');if(SINAL[e][0])f.append(icone(SINAL[e][0]));else if(e==='andamento'){const l=tarefas(q).filter(x=>x.agora),n=l.filter(x=>x.n).map(x=>x.n.split(' / ').map(Number)),soma=i=>n.reduce((a,x)=>a+x[i],0);f.textContent=n.length?soma(0)+' / '+soma(1):l.filter(x=>x.ok).length+' / '+l.length}else f.textContent=e==='nivel'?'Nível '+q.nivel:'Em criação'
  f.title=SINAL[e][1];b.append(n,t,f);b.onclick=()=>{sel=q.id;desistindo='';d.dataset.ver='ficha';pinta()};return b
 }
 function ficha(q){
  const e=estado(q),s=passo(q),na=Frontier.town(p),f=el('section','qs-ficha'),R=el('div','qs-rola'),raso=rascunho(q);R.append(el('h3','',raso?'Quest em criação':q.nome));const sub=el('p','qs-sub');sub.append(el('span','','Nível '+q.nivel),el('span','',regiao(q.regiao)));if(q.party&&!raso)sub.append(el('span','','Em party'));R.append(sub);if(!raso)R.append(el('p','qs-texto',q.resumo))
  const ol=el('ul','qs-passos');if(!raso)for(const l of tarefas(q)){const li=el('li',l.ok?'feito':l.agora?'agora':''),oque=el('b','',l.oque);if(l.onde)oque.append(el('small','',l.onde));li.append(icone(l.ok?'feito':l.ic),el('span','',l.verbo),oque);if(l.n)li.append(el('em','',l.n));ol.append(li)}R.append(ol)
  const so=e==='premio'&&resto.includes(q.id),lista=raso||so?[]:RPPremios.de(q.id,p?.id),pet=raso||so?[]:RPPremios.pets(q.id),g=raso?null:RPPremios.ganhos(q.id),r=el('div','qs-premio'),rt=el('p','');rt.append(icone('premio'),el('span','','Recompensa'));if(!lista.length&&!g)rt.append(el('b','',raso?'Em breve':'A definir'));r.append(rt)
  if(so)r.append(el('p','qs-pet','Os itens desta quest você já recebeu. Falta receber isto.'));if(g)r.append(ganhos(g));if(lista.length||g)r.append(pecas([...lista,...(g?.pocoes||[]).map(([id,n])=>({id,n}))]));if(pet.length){const s=el('div','qs-sorteio');for(const id of pet)s.append(RPPets.retrato(id,44));s.append(el('p','qs-pet','E um pet básico, por sorteio.'));r.append(s)}
  // Antes de aceitar, o prêmio vem primeiro: é ele que dá vontade de ir. Depois de aceitar, primeiro o que falta fazer.
  if(['nova','trancada','nivel','criacao','premio'].includes(e))ol.before(r);else R.append(r);f.append(R);R.tabIndex=-1;const mais=()=>R.toggleAttribute('data-mais',R.scrollHeight-R.clientHeight-R.scrollTop>6);R.onscroll=mais;requestAnimationFrame(mais)
  const pe=el('footer',''),bt=(t,fn,c='')=>{const b=el('button',c,t);b.type='button';b.onclick=()=>fn(q);pe.append(b);return b}
  if(e==='nova')na?bt('Aceitar quest',aceitar,'gd-ok'):pe.append(el('p','','Fale com a Cartógrafa, na praça da cidade.'))
  else if(e==='trancada'){const a=anterior(q);pe.append(el('p','','Faça antes: '+a.nome));bt('Ver essa quest',()=>{sel=a.id;pinta();d.querySelector('.qs-linha[aria-pressed=true]')?.scrollIntoView({block:'center'})})}
  else if(e==='nivel')pe.append(el('p','','Você é nível '+p.level+'. Volte no nível '+q.nivel+'.'))
  else if(e==='criacao')pe.append(el('p','',ajuda.includes(q.id)?'':'Esta quest ainda está em criação.'))
  else if(e==='premio')na?bt('Receber prêmio',recebe,'gd-ok'):pe.append(el('p','','Volte para a cidade para receber o prêmio.'))
  else if(e==='entregar')na?bt('Falar com a Cartógrafa',entregar,'gd-ok'):pe.append(el('p','','Volte para a cidade e fale com a Cartógrafa.'))
  else if(s){if(s.t==='cacar'||s.t==='juntar')bt('Ir caçar',cacar,'gd-ok');else if(s.t==='dungeon')bt('Ir para a dungeon',cacar,'gd-ok');else if(s.t==='ruptura')na?bt('Entrar na ruptura',entrar,'gd-ok'):pe.append(el('p','','A Cartógrafa abre a passagem, na praça da cidade.'));else if(s.t==='chefe')bt('Ver a sala do chefe',()=>{fecha();Salas.open(s.chefe)},'gd-ok')}
  if(ajuda.includes(q.id)&&s?.t!=='ruptura'&&na)bt('Ajudar a party na ruptura',entraNaRuptura,'gd-ok')
  if(desistindo===q.id&&anterior(q))pe.append(el('p','','Para aceitar de novo, faça antes: '+anterior(q).nome))
  if(e==='andamento')bt(desistindo===q.id?'Confirmar desistência':'Desistir',desistir,'gd-mal')
  f.append(pe);return f
 }
 // ---------- prêmio ----------
 const num=n=>Number(n).toLocaleString('pt-BR')
 // XP e ouro, lado a lado. As poções vão com as peças.
 function ganhos(g){const box=el('div','qs-ganhos'),xp=el('span','',num(g.xp)+' de XP'),o=el('span','');rkCoin(o,num(g.ouro)+' ouro');box.append(xp,o);return box}
 // Cada peça com o ícone, o nome na cor da raridade e quantas são. O toque abre a ficha dela na wiki.
 function pecas(lista){
  const box=el('div','qs-pecas');for(const {id,n} of lista){const i=Armory.book.get(id);if(!i)continue;const b=el('button','qs-peca'),t=el('span','',i.name);b.type='button';b.style.setProperty('--rc',RPPremios.cor(i.rank??0));b.append(Armory.icon(i),t);if(n>1)b.append(el('em','',n+'×'));b.onclick=()=>Armory.wiki.abrir({item:i});box.append(b)}
  return box
 }
 const junta=ids=>[...ids.reduce((m,id)=>m.set(id,(m.get(id)||0)+1),new Map())].map(([id,n])=>({id,n}))
 // O que acabou de sair do servidor: {itens, depot, pet, xp, ouro, pots, niveis} ou {erro}.
 let premio=null
 function ganhou(q,g){
  if(!g)return;if(g.erro){notify(erros[g.erro]||'Não foi possível agora.');return}
  if(!premio){premio=el('dialog','gd-win');premio.id='rp-premio';premio.setAttribute('aria-label','Recompensa');premio.addEventListener('keydown',e=>e.stopPropagation());premio.onclick=e=>{if(e.target===premio)premio.close()};document.body.append(premio)}
  const topo=el('header',''),x=el('button','','×'),corpo=el('div','gd-corpo'),sai=()=>premio.close(),pe=el('footer',''),bt=(t,fn,c='')=>{const b=el('button',c,t);b.type='button';b.onclick=fn;pe.append(b)}
  x.type='button';x.dataset.fechar='';x.setAttribute('aria-label','Fechar');x.onclick=sai;topo.append(el('b','','Recompensa'),x)
  corpo.append(el('h3','',q.nome));const itens=[...(g.itens||[]),...(g.depot||[])],todos=junta(itens);if(g.pots){const k=todos.findIndex(x=>x.id.startsWith('pocao-'));todos.splice(k<0?todos.length:k,0,{id:'pocao-de-vida',n:g.pots})}if(g.niveis>0)corpo.append(el('p','qs-aviso','Você subiu para o nível '+p.level+'.'));if(g.xp)corpo.append(ganhos(g));if(todos.length)corpo.append(pecas(todos))
  if(g.depot?.length)corpo.append(el('p','qs-aviso',g.itens.length?'A mochila encheu: o resto foi para o depot.':'A mochila está cheia: tudo foi para o depot.'))
  const L=g.pet&&RPPetsDados.LISTA[g.pet];if(L){const s=el('section','qs-meupet'),t=el('div',''),l=el('ul','');t.append(el('b','',L.nome));for(const [,v,o] of RPPetsDados.linhas(g.pet)){const m=el('small','');m.append(el('strong','',v),' ',el('span','',o));t.append(m)}
   for(const o of ['O pet anda com você e ajuda sozinho. Ele não luta, não apanha e não atrapalha.','Só um fica com você por vez. Para trocar, abra Pets no inventário.',`Outros pets caem de monstros, de chefes e do Baú do Premier, a partir do nível ${RPPetsDados.C.nivel}.`])l.append(el('li','',o))
   s.append(RPPets.retrato(g.pet,64),t);corpo.append(el('h4','','Você ganhou um pet'),s,l);bt('Ver meus pets',()=>{sai();RPPets.abre()})}
  bt('Continuar',sai,'gd-ok');premio.replaceChildren(topo,corpo,pe);if(!premio.open)premio.showModal();const mais=()=>corpo.toggleAttribute('data-mais',corpo.scrollHeight-corpo.clientHeight-corpo.scrollTop>6);corpo.onscroll=mais;requestAnimationFrame(mais);if(g.xp)log('Prêmio: '+num(g.xp)+' de XP e '+num(g.ouro)+' ouro','good');for(const {id,n} of todos)log('Prêmio: '+Armory.book.get(id)?.name+(n>1?' × '+n:''),'good')
 }
 function pinta(){
  rastreia();if(!d?.open)return;const L=d.querySelector('.qs-lista'),y=L.scrollTop;L.replaceChildren(...G.lista.map(linha));L.scrollTop=y;const q=POR[sel]||G.lista[0];const F=d.querySelector('.qs-ficha'),rolou=F.dataset.quest===q.id?F.querySelector('.qs-rola')?.scrollTop||0:0,nova=ficha(q);nova.dataset.quest=q.id;F.replaceWith(nova);nova.querySelector('.qs-rola').scrollTop=rolou
  const f=G.lista.filter(q=>minhas[q.id]?.f).length;d.querySelector('.qs-conta').textContent=f+' de '+G.lista.length+' concluídas'
 }
 function abrir(id){
  if(typeof ready==='undefined'||!ready||!p)return;if(!d){d=el('dialog','gd-win');d.id='rp-quests';d.setAttribute('aria-label','Quests')
   const h=el('header',''),foto=el('canvas','qs-foto'),t=el('div','qs-titulo'),x=el('button','','×'),v=el('button','qs-volta','‹ Lista');t.append(el('b','','Quests'),el('small','qs-conta'));x.type=v.type='button';x.dataset.fechar='';x.setAttribute('aria-label','Fechar');x.onclick=fecha;v.onclick=()=>{d.dataset.ver='lista'};h.append(foto,t,v,x)
   const c=el('div','qs-corpo');c.append(el('nav','qs-lista'),el('section','qs-ficha'));d.append(h,c);d.onclose=()=>{conversaAberta?.fecha(false);paused=antes};d.onclick=e=>{if(e.target===d&&!conversaAberta)fecha()};d.addEventListener('cancel',e=>{if(conversaAberta)e.preventDefault()});document.body.append(d);setInterval(()=>d.open&&retrato(foto,'cartografa'),110)}
  desistindo='';if(!d.open){antes=paused;keys={};d.showModal()} // o jogo segue como estava: o Auto continua ligado
  sel=id||proxima()?.id||G.lista.find(q=>estado(q)==='nivel')?.id||G.lista[0].id;d.dataset.ver=id||innerWidth>=700||estado(POR[sel])==='entregar'?'ficha':'lista';pinta();const a=d.querySelector('.qs-linha[aria-pressed=true]');a?.scrollIntoView({block:'center'});pede('lista')
 }
 let antes=false;const fecha=()=>{if(d?.open)d.close()}
 // ---------- aviso na tela ----------
 // Uma linha com o passo da vez, embaixo dos botões de viagem. O toque abre a quest.
 const chip=el('button','');chip.id='rp-quest';chip.type='button';chip.hidden=true;chip.onclick=()=>abrir(chip.dataset.quest)
 function rastreia(){
  const q=aberta().find(q=>q.id===sel)||aberta()[0],na=typeof p!=='undefined'&&p&&!RPDungeon.zona(Frontier.huntAt(p)?.id),room=typeof p!=='undefined'&&p&&Frontier.huntAt(p)?.room,off=!q||!na||room||p.dead;if(chip.hidden!==!!off)chip.hidden=!!off;if(off)return
  const l=tarefas(q).find(x=>x.agora&&!x.ok);if(!l)return;const k=[q.id,l.verbo,l.oque,l.n].join('|');chip.dataset.quest=q.id;if(chip.dataset.k===k)return;chip.dataset.k=k;chip.replaceChildren(icone(l.ic),el('span','',l.oque));if(l.n)chip.append(el('b','',l.n));chip.title=q.nome
 }
 setInterval(()=>{
  if(typeof ready==='undefined'||!ready||!p)return;if(local()){heroi='';return} // ao voltar, a lista é pedida de novo
  const eu=(window.RPWorld?.eu?.()||'')+'/'+p.id;if(eu!==heroi&&!pedindo&&performance.now()-buscado>2500){buscado=performance.now();const h=eu;pede('lista').then(r=>{if(r)heroi=h})}
  if(!mapa()){saida=null;viuPreso=soltando=false}rastreia()
 },500)
 addEventListener('load',()=>document.querySelector('#rp-idas')?.append(chip));setTimeout(()=>chip.isConnected||document.querySelector('#rp-idas')?.append(chip),1500)
 return {G,POR,estado:q=>q?estado(q):{minhas,ajuda,sel,receber},ganhou,servidor,abrir,fecha,entrar:id=>entraNaRuptura(POR[id]),sinal,desenha,alvo,ponto,vencida,objetivo,falando:()=>conversaAberta?.quem==='cartografa',conversa,passo}
})();
