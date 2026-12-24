// Quests por nível. A Cartógrafa, na praça, mostra a lista e conta a história; cada quest tem passos (caçar, entrar numa ruptura, libertar alguém,
// vencer um chefe, voltar). Quem aceita, conta e confere é o servidor (servidor/quests.sql): aqui fica só o que se vê e se clica.
//  · quests.json: a lista (nível, região, passos, falas) e o mapa de cada ruptura. Sem `pronta`, a quest aparece como "Em criação".
//  · a ruptura usa os andares reservados da dungeon (dungeon.js): bichos, cenas e nomes vêm de `mapas`
//  · recompensa: o dono ainda não definiu. A tela diz "a definir" e o servidor não paga nada por terminar.
const RPQuests=window.RPQuests=(()=>{
 const G=/* @json quests.json */null,T=32,POR=Object.fromEntries(G.lista.map(q=>[q.id,q])),el=(n,c,t)=>{const e=document.createElement(n);if(c)e.className=c;if(t!=null)e.textContent=t;return e}
 const erros={longe:'Volte para a cidade e fale com a Cartógrafa.',nivel:'Seu nível ainda é baixo para esta quest.',muitas:'Você já tem '+G.maximo+' quests abertas. Termine uma antes.',em_criacao:'Esta quest ainda está em criação.',cheias:'Todas as rupturas estão ocupadas. Tente de novo em instantes.',guardas:'Derrote os guardas primeiro.',nao_agora:'Ainda não é a hora deste passo.',offline:'Sem conexão com o servidor.',ja_tem:'Você já aceitou esta quest.',nao_tem:'Você não está nesta quest.'}
 let minhas={},ajuda=[],heroi='',sel=null,d=null,pedindo=false,buscado=0,conversaAberta=null,desistindo=''
 const local=()=>!window.RPWorld?.live?.()
 const nomeDe=id=>MOB_TYPES[id]?.name||id,regiao=id=>Frontier.special[id]?.name||''
 const passo=q=>{const m=minhas[q.id];return m&&!m.f?q.passos[m.p]:null}
 // Em que pé está a quest para este herói.
 function estado(q){
  const m=minhas[q.id];if(m?.f)return 'feita';if(m)return passo(q)?.t==='falar'?'entregar':'andamento'
  return !q.pronta?'criacao':p&&p.level<q.nivel?'nivel':'nova'
 }
 const aberta=()=>G.lista.filter(q=>minhas[q.id]&&!minhas[q.id].f)
 // ---------- servidor ----------
 async function pede(acao,quest,muda){
  if(pedindo)return null;if(local()){notify('As quests precisam da conexão com o servidor.');return null}
  pedindo=true;try{const o={acao,...(quest?{quest}:{})},r=await(muda?RPWorld.passa('quest',o,muda):RPWorld.doing('quest',o));if(r.erro){notify(erros[r.erro]||'Não foi possível agora.');return null}if(r.quests)minhas=r.quests;if(r.ajuda)ajuda=r.ajuda;pinta();return r}
  catch{notify('Sem resposta do servidor. Tente de novo.');return null}finally{pedindo=false}
 }
 // Chega junto com a sincronização, só quando algo mudou.
 function servidor(novas){
  for(const [id,m] of Object.entries(novas)){const q=POR[id],antes=minhas[id];minhas[id]=m;if(!q)continue
   if(antes&&m.p>antes.p)avisa(q)
   else for(const [k,n] of Object.entries(m.c||{}))if(typeof n==='number'&&n!==antes?.c?.[k]){const a=(q.passos[m.p].alvos||[]).find(a=>a[0]===k);if(a)float(p.x,p.y-58,nomeDe(k)+' '+n+'/'+a[1],'#ffe2a1')}
  }
  pinta()
 }
 function avisa(q){const s=passo(q),t=s?.t==='falar'?'Volte e fale com a Cartógrafa.':s?.t==='ruptura'?'A passagem está livre: fale com a Cartógrafa para entrar.':'Próximo passo liberado.';notify(q.nome+': '+t);log('Quest '+q.nome+': '+t,'good');window.RPSom?.fx?.('nivel',.5)}
 // ---------- conversa ----------
 // Caixa de fala no pé da tela, com o rosto de quem fala. Um toque mostra o resto da frase; outro passa para a seguinte.
 const GENTE={cartografa:'Cartógrafa',aprendiz:'Aprendiz'}
 function conversa(quem,falas,fim){
  conversaAberta?.fecha(false);if(!falas?.length)return fim?.()
  const c=el('div','');c.id='rp-fala';c.setAttribute('role','dialog');c.setAttribute('aria-label',GENTE[quem]);const foto=el('canvas','fl-foto'),x=el('p',''),nome=el('b','',GENTE[quem]),b=el('button','gd-ok','Continuar');foto.width=foto.height=48;b.type='button';x.setAttribute('aria-live','polite')
  const meio=el('div','fl-meio');meio.append(nome,x);c.append(foto,meio,b);(d?.open?d:document.body).append(c)
  let i=0,t0=performance.now(),vivo=true;const inteira=()=>window.RPIdioma?.traduz?.(falas[i])??falas[i]
  const mostra=()=>{const s=inteira(),n=Math.floor((performance.now()-t0)/22);x.textContent=n>=s.length?falas[i]:s.slice(0,n);b.textContent=i===falas.length-1?'Entendi':'Continuar'}
  const anda=()=>{const s=inteira();if((performance.now()-t0)/22<s.length){t0=-1e9;return mostra()}if(++i>=falas.length)return fecha(true);t0=performance.now();mostra()}
  const fecha=ok=>{if(!vivo)return;vivo=false;clearInterval(r);c.remove();removeEventListener('keydown',tecla,true);if(conversaAberta===eu)conversaAberta=null;if(ok)fim?.()}
  const tecla=e=>{if(['Enter',' ','Escape'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();anda()}},eu={fecha,quem}
  const r=setInterval(()=>{mostra();retrato(foto,quem,'parado')},60);c.onclick=anda;addEventListener('keydown',tecla,true);conversaAberta=eu;mostra();retrato(foto,quem,'parado');b.focus({preventScroll:true})
 }
 // O rosto: a mesma folha do mapa, no mesmo pixel, recortada do peito para cima.
 const FOTO={cartografa:[8,47],aprendiz:[2,43]}
 function retrato(c,quem,anim){const g=c.getContext('2d'),[x,y]=FOTO[quem];g.clearRect(0,0,c.width,c.height);g.save();g.scale(c.width/36,c.height/36);LateralGente.pinta(g,quem,anim,18-x,y+4,performance.now()/1000,{sombra:false});g.restore()}
 // ---------- ações ----------
 const aceitar=q=>conversa('cartografa',q.falas?.aceitar,async()=>{const r=await pede('aceitar',q.id);if(r){log('Quest aceita: '+q.nome,'good');window.RPSom?.fx?.('mochila',.6)}})
 const entregar=q=>conversa('cartografa',q.falas?.fim,async()=>{const r=await pede('falar',q.id);if(r){notify('Quest concluída: '+q.nome);log('Quest concluída: '+q.nome,'good');window.RPSom?.fx?.('nivel',.8);sel=proxima()?.id||q.id;pinta()}})
 async function entraNaRuptura(q){const r=await pede('entrar',q.id,r=>{fecha();RPDungeon.abre(r.dungeon)});if(r)log('Você entrou na ruptura: '+POR[q.id].passos.find(s=>s.mapa)?.mundo+'.','good')}
 const entrar=q=>minhas[q.id]?.c&&!Object.keys(minhas[q.id].c).length&&q.falas?.abrir?conversa('cartografa',q.falas.abrir,()=>entraNaRuptura(q)):entraNaRuptura(q)
 function cacar(q){if(!Frontier.town(p)){notify('Volte para a cidade para viajar até '+regiao(q.regiao)+'.');return}const z=Frontier.special[q.regiao];fecha();HuntRules.confirm(z,()=>Frontier.go(z.id))}
 async function desistir(q){if(desistindo!==q.id){desistindo=q.id;pinta();return}desistindo='';if(await pede('desistir',q.id))notify('Você desistiu: '+q.nome)}
 const proxima=()=>G.lista.find(q=>estado(q)==='entregar')||G.lista.find(q=>estado(q)==='andamento')||G.lista.find(q=>estado(q)==='nova')
 // ---------- na ruptura ----------
 const mapa=()=>{const c=RPDungeon.estado().corrida;return c&&G.mapas[c.mapa]?{...G.mapas[c.mapa],c}:null}
 const lugarPreso=()=>{const m=mapa(),z=Frontier.huntAt(p);return m?.preso&&z?{x:Frontier.special[z.id].id*0+m.preso.x*T+16,y:(z.base+m.preso.y)*T+26,n:m.preso.n,gx:m.preso.x,gy:z.base+m.preso.y}:null}
 let saida=null // {t, x0}: quem foi libertado corre para a saída e some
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
  const m=mapa(),q=POR[m.quest];if(!await pede('soltar',m.quest))return;m.c.solto=true;RPDungeon.estado().corrida.solto=true;const l=lugarPreso()
  if(l){const {emit}=window.RPOlympFX;emit('arc-flor',l.x,l.y-4,{});for(const [x,y] of [[-20,4],[0,8],[20,4],[-12,-14],[14,-14]])emit('ol-cristal',l.x+x,l.y+y,{delay:.1})}
  window.RPSom?.fx?.('nivel',.6);conversa('aprendiz',q.falas?.preso,()=>{saida={t:worldTime,x0:l?.x||0}})
 }
 function desenha(c,z,n,x0,cx,vw,t){
  const m=mapa();if(!m?.preso||n!==m.preso.n)return;const x=x0+m.preso.x*T+16,y=(z.base+m.preso.y)*T+26;if(x<cx-300||x>cx+vw+300)return
  if(!m.c.solto){LateralGente.pinta(c,'gaiola','tras',x,y,t,{sombra:false});LateralGente.pinta(c,m.preso.quem,'faz',x,y,t);LateralGente.pinta(c,'gaiola','frente',x,y,t,{sombra:false})
   const s=guardas()?0:Math.round(Math.sin(t*4)*2);if(!guardas())glifo(c,'nova',x,y-78+s);return}
  if(!saida)return LateralGente.pinta(c,m.preso.quem,'parado',x,y,t,{vira:p.x<x});const u=worldTime-saida.t;if(u<2.6){c.save();c.globalAlpha=Math.min(1,(2.6-u)*1.6);LateralGente.pinta(c,m.preso.quem,'anda',x+u*66,y,t,{andou:u*66,ciclo:27.9});c.restore()}
 }
 // O que falta neste andar, para o painel do alto: [texto, está livre?].
 function objetivo(n,vivos){
  const m=mapa(),q=vivos(n);if(!m)return ['',true]
  if(n===3)return m.c.premier===false?[vencida()?'Ruptura vencida':'Falta libertar o '+GENTE[m.preso.quem],vencida()]:['Derrote o '+nomeDe(m.chefe),false]
  if(q)return [q===1?'Falta 1 inimigo':'Faltam '+q+' inimigos',false]
  if(m.preso?.n===n&&!m.c.solto)return ['Liberte o '+GENTE[m.preso.quem],false]
  return ['Passagem aberta '+(n===1?'←':'→'),true]
 }
 // ---------- sinais ----------
 let folha=null
 function glifo(c,nome,x,y,k=1){if(!folha){folha=new Image();folha.src=QUESTS_ARTE.src}if(!folha.width)return;c.drawImage(folha,QUESTS_ARTE.nomes.indexOf(nome)*16,0,16,16,Math.round(x-8*k),Math.round(y-8*k),16*k,16*k)}
 // "!" quando há quest nova para o nível do herói, "?" quando há uma para entregar ou uma ruptura para abrir.
 function sinal(c,x,y,t){
  const l=G.lista.map(estado),abre=G.lista.some(q=>passo(q)?.t==='ruptura'),k=l.includes('entregar')||abre?'volta':l.includes('nova')?'nova':'';if(k)glifo(c,k,x,y-8+Math.round(Math.sin(t*3.4)*2),1.25)
 }
 const icone=nome=>{const i=el('i','qs-i');i.style.backgroundImage='url('+QUESTS_ARTE.src+')';i.style.backgroundPositionX=-QUESTS_ARTE.nomes.indexOf(nome)*16+'px';i.setAttribute('aria-hidden','true');return i}
 // ---------- janela ----------
 const SINAL={feita:['feito','Concluída'],entregar:['volta','Entregar'],andamento:['','Em andamento'],nova:['nova','Nova'],nivel:['','Nível baixo'],criacao:['','Em criação']}
 function tarefas(q){ // as linhas de cada passo: [ícone, verbo, o quê, contagem, pronto?]
  const m=minhas[q.id],out=[];q.passos.forEach((s,i)=>{const feito=!!m&&(m.f||m.p>i),agora=!!m&&!m.f&&m.p===i,c=agora?m.c||{}:{}
   const poe=(ic,verbo,oque,n,ok)=>out.push({ic,verbo,oque,n,ok:feito||ok,agora})
   if(s.t==='cacar')for(const [k,n] of s.alvos)poe('cacar','Caçar',nomeDe(k),(feito?n:c[k]||0)+' / '+n,(c[k]||0)>=n)
   else if(s.t==='ruptura'){poe('ruptura','Entrar em',s.mundo,'',!!(c.solto||c.chefe));if(s.preso)poe('preso','Libertar',s.preso,'',!!c.solto);poe('chefe','Derrotar',s.nomeChefe,'',!!c.chefe)}
   else if(s.t==='chefe')poe('chefe','Derrotar',s.nomeChefe,'',false)
   else poe('falar','Falar com',GENTE.cartografa,'',false)});return out
 }
 function linha(q){
  const e=estado(q),b=el('button','qs-linha');b.type='button';b.dataset.estado=e;b.setAttribute('aria-pressed',String(sel===q.id));const n=el('i','qs-nivel',String(q.nivel)),t=el('span','');t.append(el('b','',q.nome),el('small','',regiao(q.regiao)))
  const f=el('em','');if(SINAL[e][0])f.append(icone(SINAL[e][0]));else if(e==='andamento'){const l=tarefas(q);f.textContent=l.filter(x=>x.ok).length+' / '+l.length}else f.textContent=e==='nivel'?'Nível '+q.nivel:'Em criação'
  f.title=SINAL[e][1];b.append(n,t,f);b.onclick=()=>{sel=q.id;desistindo='';d.dataset.ver='ficha';pinta()};return b
 }
 function ficha(q){
  const e=estado(q),s=passo(q),na=Frontier.town(p),f=el('section','qs-ficha');f.append(el('h3','',q.nome));const sub=el('p','qs-sub');sub.append(el('span','','Nível '+q.nivel),el('span','',regiao(q.regiao)));if(q.party)sub.append(el('span','','Em party'));f.append(sub,el('p','qs-texto',q.resumo))
  const ol=el('ul','qs-passos');for(const l of tarefas(q)){const li=el('li',l.ok?'feito':l.agora?'agora':'');li.append(icone(l.ok?'feito':l.ic),el('span','',l.verbo),el('b','',l.oque));if(l.n)li.append(el('em','',l.n));ol.append(li)}f.append(ol)
  const r=el('p','qs-premio');r.append(icone('premio'),el('span','','Recompensa'),el('b','','A definir'));f.append(r)
  const pe=el('footer',''),bt=(t,fn,c='')=>{const b=el('button',c,t);b.type='button';b.onclick=()=>fn(q);pe.append(b);return b}
  if(e==='nova')na?bt('Aceitar quest',aceitar,'gd-ok'):pe.append(el('p','','Fale com a Cartógrafa, na praça da cidade.'))
  else if(e==='nivel')pe.append(el('p','','Você é nível '+p.level+'. Volte no nível '+q.nivel+'.'))
  else if(e==='criacao')pe.append(el('p','',ajuda.includes(q.id)?'':'Esta quest ainda está em criação.'))
  else if(e==='entregar')na?bt('Falar com a Cartógrafa',entregar,'gd-ok'):pe.append(el('p','','Volte para a cidade e fale com a Cartógrafa.'))
  else if(s){if(s.t==='cacar')bt('Ir caçar',cacar,'gd-ok');else if(s.t==='ruptura')na?bt('Entrar na ruptura',entrar,'gd-ok'):pe.append(el('p','','A Cartógrafa abre a passagem, na praça da cidade.'));else if(s.t==='chefe')bt('Ver a sala do chefe',()=>{fecha();Salas.open(s.chefe)},'gd-ok')}
  if(ajuda.includes(q.id)&&s?.t!=='ruptura'&&na)bt('Ajudar a party na ruptura',entraNaRuptura,'gd-ok')
  if(e==='andamento'||e==='entregar')bt(desistindo===q.id?'Confirmar desistência':'Desistir',desistir)
  f.append(pe);return f
 }
 function pinta(){
  rastreia();if(!d?.open)return;const L=d.querySelector('.qs-lista'),y=L.scrollTop;L.replaceChildren(...G.lista.map(linha));L.scrollTop=y;const q=POR[sel]||G.lista[0];d.querySelector('.qs-ficha').replaceWith(ficha(q))
  const f=G.lista.filter(q=>estado(q)==='feita').length;d.querySelector('.qs-conta').textContent=f+' de '+G.lista.length+' concluídas'
 }
 function abrir(id){
  if(typeof ready==='undefined'||!ready||!p)return;if(!d){d=el('dialog','gd-win');d.id='rp-quests';d.setAttribute('aria-label','Quests')
   const h=el('header',''),foto=el('canvas','qs-foto'),t=el('div','qs-titulo'),x=el('button','','×'),v=el('button','qs-volta','‹ Lista');foto.width=foto.height=48;t.append(el('b','','Quests'),el('small','qs-conta'));x.type=v.type='button';x.dataset.fechar='';x.setAttribute('aria-label','Fechar');x.onclick=fecha;v.onclick=()=>{d.dataset.ver='lista'};h.append(foto,t,v,x)
   const c=el('div','qs-corpo');c.append(el('nav','qs-lista'),el('section','qs-ficha'));d.append(h,c);d.onclose=()=>{conversaAberta?.fecha(false);paused=antes};d.onclick=e=>{if(e.target===d&&!conversaAberta)fecha()};d.addEventListener('cancel',e=>{if(conversaAberta)e.preventDefault()});document.body.append(d);setInterval(()=>d.open&&retrato(foto,'cartografa','parado'),110)}
  if(!d.open){antes=paused;keys={};path=[];target=null;if(window.RHUNT?.farm().on)window.RHUNT.desligar();d.showModal()}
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
  if(typeof ready==='undefined'||!ready||!p||local())return
  const eu=(window.RPWorld?.eu?.()||'')+'/'+p.id;if(eu!==heroi&&!pedindo&&performance.now()-buscado>2500){buscado=performance.now();const h=eu;pede('lista').then(r=>{if(r)heroi=h})}
  if(!mapa())saida=null;rastreia()
 },500)
 addEventListener('load',()=>document.querySelector('#rp-idas')?.append(chip));setTimeout(()=>chip.isConnected||document.querySelector('#rp-idas')?.append(chip),1500)
 return {G,servidor,abrir,fecha,entrar:id=>entraNaRuptura(POR[id]),sinal,desenha,alvo,ponto,vencida,objetivo,falando:()=>conversaAberta?.quem==='cartografa',conversa,estado:()=>({minhas,ajuda,sel}),passo}
})();
