// RUPTURA ATIVA. Em horas marcadas uma ruptura abre na praça, cada vez para um mundo: os sete das quests do 10 ao 45, com o chefe de cada um, o vale do
// T-Rex e os três mapas de pesadelo do dono, cada um com o seu assassino. Quem chega antes espera na entrada, até 10 por grupo; na hora a passagem abre, vêm cinco hordas e o chefe. Regras em rupturas.json, as mesmas
// do servidor (servidor/rupturas-mundos.sql), que decide tudo: o mundo da vez, quem entra, a horda, a vida de cada bicho, a vitória, o prêmio e o ovo.
// Aqui fica só o que se vê e se clica.
//  · usa os andares reservados da dungeon (dungeon.js pergunta a este arquivo o que é só do evento: `evento` no mapa)
//  · mundo com `mapaQuest`: nome, cenas e trechos vêm de quests.json · o vale do T-Rex: lateral-arte-dino.js e sprites-dinos.js
//  · o que se vê de cada mundo pela ruptura (praça e dungeon do mapa): rupturas-arte.js (arte/lateral/janelas.py)
//  · ruptura de teste (contas do menu DEV): `teste()` monta os botões, na janela da praça e no menu Dev. Abre qualquer mundo na hora e não paga nada
//  · ev, em cada sincronização lá dentro: [horda, quantos estão no grupo, vida dos bichos em %, hora de começar, fim: 0 lutando, 1 sem prêmio, 2 prêmio à espera, 3 pago, 4 era de teste]
const RPRuptura=window.RPRuptura=(()=>{
 const G=/* @json rupturas.json */null,T=32,CHEFE=G.hordas.length+1,MIN=6e4,el=(n,c,t)=>{const e=document.createElement(n);if(c)e.className=c;if(t!=null)e.textContent=t;return e}
 // Cada mundo, no formato das rupturas de quest.
 const MUNDOS={},CHAVES=[...new Set(G.rodizio)],CHEFES=new Set(Object.values(G.mundos).map(m=>m.chefe)),porMapa=id=>Object.keys(G.mundos).find(k=>G.mundos[k].mapa===id)
 function mundo(k){
  const w=G.mundos[k];if(!w)return null
  return MUNDOS[k]??=(()=>{const q=w.mapaQuest?RPQuests.G.mapas[w.mapaQuest]:w,v=([i,papel,x,y])=>[i,w.bichos[papel],x,y];return {quest:'ruptura',evento:true,mundo:k,nome:q.nome,tema:q.tema,cenas:q.cenas,faixas:q.faixas,chefe:w.chefe,monstros:[...G.hordas.flatMap(h=>h.bichos.map(v)),[G.chefe[0],w.chefe,G.chefe[2],G.chefe[3]]]}})()
 }
 const mapaDe=id=>{const k=porMapa(id);return k?mundo(k):undefined},nomeChefe=k=>MOB_TYPES[G.mundos[k].chefe].name
 // O mundo de quem está lá dentro; de fora, o da próxima abertura.
 const deDentro=()=>RPDungeon.estado().corrida?.mapa,aqui=()=>ev&&porMapa(deDentro())||daVez
 const erros={fechada:'A ruptura ainda não abriu.',comecou:'O grupo já partiu. Espere a próxima ruptura.',acabou:'Esta ruptura já acabou. Espere a próxima.',cheia:'Seu grupo está cheio agora. Tente de novo em instantes.',cheias:'Todas as rupturas estão ocupadas. Tente de novo em instantes.',nivel:'A Ruptura Ativa abre no nível '+G.nivelMin+'.',longe:'Volte para a praça da cidade.',outro_heroi:'Outro herói seu já entrou nesta ruptura.',offline:'Sem conexão com o servidor.',sem_permissao:'O servidor só aceita isso da conta do dono.'}
 let abre=0,depois=0,daVez=CHAVES[0],proximo=CHAVES[0],testando=0,direto=true,visto=null,lido=0,pedindo=false,ev=null,aberto=null,avisados=new Set(),premiando=false,indo=null
 const mm=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
 const agora=()=>RPDungeon.agora(),vivo=()=>!!window.RPWorld?.live?.()
 const naPraca=()=>{const z=Frontier.huntAt(p);return z?.id===0&&Lateral.faixa(z,p)===Lateral.zonas[z.key].faixas[0]}
 // fase da ruptura vista de fora: longe, aviso (falta pouco), campo (o acampamento está aberto), luta (já começou)
 function fase(){
  if(!abre)return 'nada';const f=abre-agora();if(f<=-G.duracaoMin*MIN)return 'nada'
  return f<=0?'luta':f<=G.acampamentoMin*MIN?'campo':f<=G.avisos[0]*MIN?'aviso':'longe'
 }
 // Dá para entrar: do acampamento até entradaMin depois do começo. Quem já estava no grupo pode voltar até o fim.
 const entra=()=>{const f=abre-agora();return !!abre&&f<=G.acampamentoMin*MIN&&f>-G.duracaoMin*MIN&&(f>-G.entradaMin*MIN||visto===abre)}
 // ---------- servidor ----------
 async function pede(acao,muda,mais){
  if(pedindo)return null;if(!vivo()){notify('A Ruptura Ativa precisa da conexão com o servidor.');return null}
  pedindo=true
  try{const quer=acao==='entrar'||acao==='testar',r=await(muda?RPWorld.passa('ruptura',{acao,...mais},muda):RPWorld.doing('ruptura',{acao}));if(r.erro){if(quer)notify(r.erro==='espere'?'Você caiu há pouco. Volte em '+r.seg+' s.':erros[r.erro]||'Não foi possível agora.');return null}return r}
  catch{if(acao==='entrar'||acao==='testar')notify('Sem resposta do servidor. Tente de novo.');return null}
  finally{pedindo=false}
 }
 async function estado(){lido=performance.now();const r=await pede('estado');if(!r){lido=performance.now()-6e5+15e3;return}abre=+r.abre||0;depois=+r.depois||0;daVez=G.mundos[r.mundo]?r.mundo:daVez;proximo=G.mundos[r.mundo_depois]?r.mundo_depois:daVez;testando=+r.teste||0;if(r.dentro)visto=abre;if(r.premio)premio()}
 async function premio(){
  if(premiando)return;premiando=true;const r=await pede('premio').finally(()=>{premiando=false});if(!r?.premios?.length)return
  const q=r.premios[0],ovo=(q.itens||[]).includes('pet-trex')||(q.depot||[]).includes('pet-trex'),nome=id=>rupteryaRPG.items.find(i=>i.id===id)?.name||RPJoias.nome(id)
  if(ev)ev[4]=3;const l=[q.ouro.toLocaleString('pt-BR')+' de ouro',q.xp.toLocaleString('pt-BR')+' de XP',...(q.itens||[]).map(nome)]
  log('Ruptura vencida: '+l.join(', '),'good')
  // Peça Primitiva (primitivos.json): com a mochila cheia, ela espera na bolsa trancada.
  const prim=[...(q.itens||[]),...(q.depot||[])].find(RPPrimitivos.tem)
  if(prim){faixa('Item Rúpnico!',nome(prim)+((q.itens||[]).includes(prim)?'':' · Mochila cheia: ele espera por você no depot.'),'primitivo',prim);if(!matchMedia('(prefers-reduced-motion: reduce)').matches)RPArte.raro(p,6);window.RPSom?.raro?.(6)}
  else if(ovo){faixa('Ovo de T-Rex!','Ele está na sua mochila. Adote o filhote ou venda no Mercado.','ovo');window.RPSom?.raro?.(5)}else faixa('Ruptura vencida',l.join(' · '),'chefe',Object.keys(G.mundos).find(k=>G.mundos[k].chefe===q.criatura))
 }
 const passar=r=>{ev=r.dungeon.ev;RPDungeon.abre(r.dungeon)},entrou=()=>log('Você entrou na ruptura: '+mundo(aqui()).nome+'.','good')
 async function entrar(){fecha();if(!await pede('entrar',passar))return;visto=abre;entrou()}
 // Entrou atrás do líder da party (segue-lider.js): o servidor já conferiu. Numa abertura de verdade, dá para voltar até o fim, como quem entrou pela praça.
 const seguiu=r=>{fecha();passar(r);setTimeout(estado,1500)}
 // Sem mundo: entra na de teste que já está aberta, a minha ou a de alguém da party.
 async function testar(k){fecha();if(await pede('testar',passar,k?{mundo:k,direto}:{}))entrou()}
 // ---------- lá dentro ----------
 const nv=()=>RPDungeon.estado().corrida?.nv||p.level
 // Cada herói enfrenta os bichos no próprio nível; a vida acompanha quantos estão no grupo (ev[2]).
 const vidaDe=id=>G.bichos[id]?.vida||1
 function noNivel(id,i,n){const b=Frontier.noNivel(id,n),m=G.bichos[id];b.hpBase=Math.round(b.hp*m.vida);b.hp=Math.round(b.hpBase*(ev?.[2]||100)/100);b.dmg=Math.round(b.dmg*m.dano);b.xp=Math.round(b.xp*(m.xp||1));b.gold=Math.round(b.gold*(m.ouro||1));if(CHEFES.has(id))Object.assign(b,m.golpes,{arena:true});return b}
 const doVale=z=>Frontier.everyMob().filter(m=>m.cfg.zone===z.id)
 // Ninguém nasce sozinho: todos começam caídos e o servidor acorda os da horda da vez.
 function adormece(z){for(const m of doVale(z)){m.dead=m.wDown=true;m.hp=0;m.respawn=Infinity;m.actionStart=-99;m.actionEnd=-98;m.caiu=1}}
 // Quem está acordado corre atrás do grupo, sem esperar que cheguem perto.
 function tique(z){for(const m of monsters)if(!m.dead&&!p.dead&&m.cfg.zone===z.id&&mesmoTrecho(m,p)){
  // O chefe se apresenta parado e só depois ataca. Dá tempo de se espalhar.
  if(CHEFES.has(m.id)&&!m.rugiu){m.rugiu=true;m.nextPath=worldTime+1.4;m.nextAtk=worldTime+2.6;m.nextSkill=worldTime+4;m.route=[];m.bite=m.wind=null;m.flip=p.x<m.x;action(m,RAW[m.id].anims.rugido?'rugido':'attack2',1.3);window.RPSom?.combat?.remote(m,'attack2')}
  // Longe e correndo atrás de outra pessoa (outra tela controla): para o auto farm daqui ele é um alvo parado, para ir até ele.
  if(RPWorld.mirror(m)&&tileDistance(m,p)>8)m.aggro=false;else if(!m.returning)m.aggro=true
 }}
 function servidor(dg){
  const z=Frontier.huntAt(p),antes=ev;ev=dg.ev;if(!ev)return
  RPRupMec.recebe(dg.mec,ev[4])
  if(!antes||antes[2]!==ev[2])for(const m of doVale(z)){const de=m.maxhp;m.cfg.hp=m.maxhp=Math.round(Math.round(m.cfg.hpBase*ev[2]/100)*(m.cfg.boss?1.4:1.25)); // a conta de Ecos.balance; `units` não muda: no banco a vida é uma fração
   if(!m.dead&&de>0)m.hp=Math.min(m.maxhp,m.hp*m.maxhp/de)}
  if(antes&&ev[0]>antes[0]){const h=ev[0];if(h===CHEFE){faixa(nomeChefe(aqui()),'O chefe da ruptura acordou.','chefe');shake?.(true)}
   else faixa('Horda '+h+' de '+G.hordas.length,G.mundos[aqui()].hordas?.[h-1]||mundo(aqui()).faixas[G.hordas[h-1].andar],'')}
  if(ev[4]&&!(antes&&antes[4])){setTimeout(()=>{if(ev?.[4]===2)premio();else if(ev?.[4]===1)notify('A ruptura foi vencida, mas você quase não feriu o chefe: sem prêmio desta vez.');else if(ev?.[4]===4)faixa('Ruptura de teste vencida','Ruptura de teste não dá prêmio.','chefe')},2600)}
 }
 const saiu=()=>{ev=null;RPRupMec.limpa()}
 const horda=()=>ev?.[0]||0,vencida=()=>!!ev?.[4]
 // A passagem do andar n para o seguinte: o acampamento abre na hora; os outros, quando as duas hordas do andar caem.
 const passa=n=>horda()>=2*n+1
 function porque(n,vivos){if(n===0)return 'A passagem abre em '+mm(ev?ev[3]-agora():0);const q=vivos(n);return q?q===1?'Falta 1 inimigo para a passagem abrir':'Faltam '+q+' inimigos para a passagem abrir':'Outra horda está chegando'}
 function objetivo(n,vivos){
  if(!ev)return ['',true];const q=vivos(n),h=horda()
  if(vencida())return ['Ruptura vencida',true]
  if(n===0&&!h)return [ev[1]===1?'1 de '+G.maximo+' no acampamento':ev[1]+' de '+G.maximo+' no acampamento',false]
  if(n===3&&h===CHEFE){const c=nomeChefe(aqui()).replace(/^O /,'');return [G.mundos[aqui()].ela?'Derrote a '+c:'Derrote o '+c,false]}
  if(passa(n)&&n<3)return ['Passagem aberta →',true]
  return ['Horda '+h+' de '+G.hordas.length+' · '+(q===1?'falta 1':q?'faltam '+q:'chegando'),false]
 }
 // Relógio do painel: no acampamento, quanto falta para começar; depois, quanto falta para a ruptura fechar.
 const relogio=fim=>ev&&!horda()?ev[3]:fim
 const limpo=n=>horda()>=2*n+1
 // Barreira de energia na saída do acampamento, até a hora. É a mesma luz da ruptura da praça.
 function desenha(c,z,n,x0,cx,vw,t){
  if(!ev||n!==0||horda())return;const x=x0+2016,y=z.base*T+32;if(x<cx-90||x>cx+vw+90)return
  c.save();c.globalCompositeOperation='lighter'
  for(let i=0;i<26;i++){const u=(t*.55+i*.618)%1,a=Math.sin(u*Math.PI),X=Math.round((x-14+((i*37)%29)+Math.sin(t*2.2+i)*3)/2)*2,Y=Math.round((y+150-u*156)/2)*2;c.globalAlpha=a*.8;c.fillStyle=i%3?'#a878ff':'#f4ecff';c.fillRect(X,Y,2,i%3?8:4)}
  for(let k=0;k<3;k++){c.globalAlpha=.13+.05*Math.sin(t*3+k*2);c.fillStyle='#7a3cd8';c.fillRect(x-16+k*4,y-2,32-k*8,156)}
  c.restore()
 }
 // ---------- a praça ----------
 // A porta é a ruptura presa no anel da fonte, no meio da praça. Perto da hora ela para de trocar de mundo e mostra o vale.
 const PX=G.porta[0]*T+16,PY=-63 // meio da boca; altura dela em relação ao horizonte
 // O mundo da vez aparece dentro do anel: a janela dele (rupturas-arte.js) recortada pela boca da praça, que é a do vale (LATERAL_DINO.entrada).
 const bocas={};let vale=null
 function boca(k){
  const A=LATERAL_DINO.entrada;if(!A)return null;vale??=Object.assign(new Image(),{src:A.src});if(!vale.naturalWidth)return null
  if(k==='dino'||!RUPTURAS_ARTE[k])return vale
  const b=bocas[k]??={im:Object.assign(new Image(),{src:RUPTURAS_ARTE[k].src})};if(b.c)return b.c;if(!b.im.naturalWidth)return null
  const c=b.c=document.createElement('canvas');c.width=A.w*A.n;c.height=A.h;const g=c.getContext('2d');g.drawImage(b.im,0,0);g.globalCompositeOperation='destination-in';g.drawImage(vale,0,0);return c
 }
 function praca(c,z,n,yh,cx,vw,t){
  if(n!==0)return;const A=LATERAL_DINO.entrada;if(!A||PX<cx-140||PX>cx+vw+140)return
  const f=fase(),acesa=f==='campo'||f==='aviso'||f==='luta'&&entra(),folha=acesa&&boca(daVez)
  if(folha){
   c.drawImage(folha,Math.floor(t*9)%A.n*A.w,0,A.w,A.h,PX-(A.w>>1),yh+A.pe-A.h,A.w,A.h)
   const y=yh+PY,g=c.createRadialGradient(PX,y,6,PX,y,96);g.addColorStop(0,G.mundos[daVez].luz);g.addColorStop(1,'transparent');c.save();c.globalCompositeOperation='lighter';c.globalAlpha=(f==='aviso'?.10:.20)+.05*Math.sin(t*2.3);c.fillStyle=g;c.fillRect(PX-96,y-96,192,192);c.restore()
  }
  // O nome fica na borda da fonte, na altura dos olhos de quem chega.
  const [a,b,cor]=letreiro(f);c.font='13px Jersey,monospace';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#1c1410'
  for(const [s,y,k] of [[a,yh+3,cor],[b,yh+15,'#fff0d4']])if(s){c.strokeText(s,PX,y);c.fillStyle=k;c.fillText(s,PX,y)}
 }
 const hora=ms=>new Date(ms).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})
 function letreiro(f){
  if(f==='nada'||!abre)return ['Ruptura Ativa','','#c9b6f2']
  if(f==='luta')return entra()?['Entrar na ruptura?',visto===abre?'Seu grupo está lá dentro':'O grupo parte em '+mm(abre+G.entradaMin*MIN-agora()),'#e2ccff']:['Ruptura em andamento','Próxima às '+hora(depois),'#c9b6f2']
  if(f==='campo')return ['Entrar na ruptura?','Começa em '+mm(abre-agora()),'#e2ccff']
  return ['Ruptura Ativa',f==='aviso'?'Abre em '+mm(abre-agora()):'Próxima às '+hora(abre),'#c9b6f2']
 }
 const pertoDaPorta=()=>!!p&&!p.dead&&naPraca()&&Math.abs(p.x-PX)<=72
 const alvoDaPraca=o=>{if(!p||!naPraca())return false;const z=Frontier.huntAt(p),y=(z.base+Lateral.zonas[z.key].faixas[0].y0)*T;return Math.abs(o.x-PX)<46&&o.y>y+PY-56&&o.y<y+18}
 function clique(){if(pertoDaPorta())return janela();const z=Frontier.huntAt(p),q=center(G.porta[0],z.base+Lateral.zonas[z.key].faixas[0].y0+1);indo={ate:worldTime+20,x:q.gx};Frontier.routeStep(q)}
 // ---------- janela "Entrar na ruptura?" ----------
 function fecha(){aberto?.close();aberto=null}
 // A chance vem de pets.json (trex → quedas: 1 em 33,3333).
 const chanceDoOvo=()=>(Math.round(1000/RPPets.LISTA.trex.quedas[0][1])/10).toLocaleString('pt-BR')
 function janela(){
  if(aberto||typeof ready==='undefined'||!ready||!p)return
  const k=daVez,M=mundo(k),d=el('dialog');d.id='rp-dg-janela';d.className='rp-rup';d.setAttribute('aria-label','Ruptura Ativa')
  const topo=el('header',''),rex=el('canvas','rup-rex');topo.append(el('small','','Ruptura Ativa'),el('h2','',M.nome),rex);const conta=el('span','rup-conta','');topo.append(conta);d.append(topo)
  const l=el('ul','dg-loot');for(const t of ['Até '+G.maximo+' pessoas por grupo. Vocês esperam juntos no acampamento até a hora','Vençam as '+G.hordas.length+' hordas e o chefe: '+nomeChefe(k)+'. Os bichos vêm no seu nível','Quem ajuda a derrubar o chefe ganha o prêmio de chefe'+(RPCalibragem.promete('ruptura')?', com '+RPCalibragem.promete('ruptura'):''),...(G.mundos[k].pet?[chanceDoOvo()+'% de chance do Ovo de T-Rex, que dá para chocar ou vender']:[]),...(G.mundos[k].chefe===RPPrimitivos.G.chefe?['Só ele solta os itens Rúpnicos, um para cada herói','Também deixa Dente, Couraça e Troféu de T-Rex, que valem ouro no Ferreiro']:[]),'Quem cai volta para a praça e pode entrar de novo',...(depois&&proximo!==k?['Depois desta, às '+hora(depois)+': '+mundo(proximo).nome]:[])])l.append(el('li','',t));d.append(l)
  if(testando){const b=el('button','rup-party','Entrar na ruptura de teste: '+mapaDe(testando)?.nome);b.type='button';b.onclick=()=>testar();l.after(b)}
  if(podeTestar())d.append(teste())
  const pe=el('footer',''),vai=el('button','dg-vai','Entrar na ruptura'),nao=el('button','','Agora não'),r=el('small','','');vai.type=nao.type='button';vai.onclick=entrar;nao.onclick=fecha;pe.append(r,nao,vai);d.append(pe)
  d.onclose=()=>{d.remove();if(aberto===d)aberto=null};d.onclick=e=>{if(e.target===d)fecha()};Object.assign(d,{conta,r,vai,rex,k,testando});document.body.append(d);aberto=d;d.showModal();nao.focus({preventScroll:true});d.scrollTop=0;pinta();if(!abre||performance.now()-lido>5e3)estado().then(()=>{if(aberto===d&&(d.k!==daVez||d.testando!==testando)){fecha();janela()}})
 }
 // ---------- ruptura de teste ----------
 // Só para as contas do menu DEV; quem confere é o servidor (conta_dev). Um botão por mundo, com o nome do chefe.
 const podeTestar=()=>typeof DevMenu!=='undefined'&&DevMenu.pode()
 function teste(){
  const s=el('section','rup-teste'),g=el('div','rup-mundos'),m=el('label',''),c=el('input','');c.type='checkbox';c.checked=direto;c.onchange=()=>{direto=c.checked};m.append(c,el('span','','Ir direto para o chefe, sem as hordas'))
  for(const k of CHAVES){const b=el('button','dv');b.type='button';b.dataset.mundo=k;b.append(el('b','',nomeChefe(k)),el('small','',mundo(k).nome));b.onclick=()=>testar(k);g.append(b)}
  s.append(el('h3','','Abrir uma ruptura para testar'),g,m,el('p','','Abre na hora, em qualquer nível. Quem segue você na party vai junto; os outros entram pela praça. Não dá prêmio, XP nem ouro.'));return s
 }
 // ---------- o chefe na janela ----------
 // O quadro certo de uma folha: em tira ou em grade (cols), com ordem própria (seq).
 const quadro=(a,q)=>{const n=a.seq?a.seq[q%a.seq.length]:q%a.n,c=a.cols||a.n;return [n%c,Math.floor(n/c)]}
 function pintaChefe(t){
  const id=G.mundos[aberto.k].chefe,K=RAW[id];if(!K?.anims?.idle)return;const u=(t-ruge)%9,an=K.anims.rugido&&u<.95?'rugido':'idle',a=K.anims[an],im=folhas[id+an]??=Object.assign(new Image(),{src:a.src});if(!im.naturalWidth)return
  const w=a.w||K.w,h=a.h||K.h,q=an==='rugido'?Math.min(a.n-1,Math.floor(u/.95*a.n)):Math.floor(t*7),[x,y]=quadro(a,q),c=aberto.rex;if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  const g=c.getContext('2d');g.clearRect(0,0,w,h);g.imageSmoothingEnabled=false;g.drawImage(im,x*w,y*h,w,h,0,0,w,h)
 }
 let ruge=0
 function pinta(){
  if(!aberto)return;const f=fase(),pode=entra()&&p.level>=G.nivelMin,s=f==='campo'?'Começa em '+mm(abre-agora()):f==='luta'?entra()?visto===abre?'Seu grupo está lá dentro':'O grupo parte em '+mm(abre+G.entradaMin*MIN-agora()):'Em andamento. A próxima é às '+hora(depois):abre?'Abre em '+(abre-agora()>36e5?Math.floor((abre-agora())/36e5)+' h '+Math.ceil((abre-agora())%36e5/MIN)+' min':mm(abre-agora()))+', às '+hora(abre):'Sem ruptura marcada'
  if(aberto.conta.textContent!==s)aberto.conta.textContent=s;aberto.vai.disabled=!pode;const n=p.level<G.nivelMin?'A partir do nível '+G.nivelMin:f==='campo'||pode?'':'O acampamento abre '+G.acampamentoMin+' min antes';if(aberto.r.textContent!==n)aberto.r.textContent=n
  pintaChefe(performance.now()/1000)
 }
 const folhas={}
 setInterval(()=>{if(aberto)pinta()},80)
 // ---------- avisos ----------
 // Faixa no alto da tela, por uns segundos. arte: 'chefe' (a cabeça do chefe do mundo), 'ovo' ou nada.
 const aviso=el('div','');aviso.id='rp-rup-aviso';aviso.hidden=true;aviso.setAttribute('role','status');let some=0
 function faixa(titulo,texto,arte,k=aqui()){
  if(!aviso.isConnected)document.querySelector('.arena-panel')?.append(aviso);aviso.replaceChildren();aviso.classList.toggle('primitivo',arte==='primitivo');if(arte==='ovo'){const i=el('img');i.src=RPDinos.ovo;i.alt='';aviso.append(i)}else if(arte==='primitivo')aviso.append(Armory.icon(Armory.book.get(k)));else if(arte==='chefe')aviso.append(cabeca(k))
  const t=el('span','');t.append(el('b','',titulo),el('small','',texto));aviso.append(t);aviso.hidden=false;aviso.classList.remove('entra');void aviso.offsetWidth;aviso.classList.add('entra');clearTimeout(some);some=setTimeout(()=>{aviso.hidden=true},arte==='ovo'||arte==='primitivo'?9000:6500)
 }
 // A cabeça do chefe, no pixel da folha dele. `cabeca` em rupturas.json: o canto do recorte de 84 × 62 no primeiro quadro parado.
 function cabeca(k){const c=el('canvas');c.width=84;c.height=62;const a=RAW[G.mundos[k].chefe]?.anims?.idle;if(a?.src){const [x,y]=G.mundos[k].cabeca,i=new Image();i.onload=()=>{const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(i,x,y,84,62,0,0,84,62)};i.src=a.src}return c}
 function avisa(){
  if(!abre||p.level<G.nivelMin)return;const f=abre-agora()
  for(const m of [...G.avisos,0]){
   const k=abre+'/'+m;if(avisados.has(k)||f>m*MIN||f<=(m?m*MIN-MIN*.9:-20e3))continue;avisados.add(k)
   const dentro=!!ev,txt=m===0?dentro?['A passagem abriu!','Sigam pela passagem.']:['A ruptura começou','Ainda dá para entrar por '+G.entradaMin+' minutos, na praça.']:m<=G.acampamentoMin?m===G.acampamentoMin?['O acampamento da ruptura abriu','A luta começa em '+m+' minutos. A entrada fica na praça.']:['A ruptura começa em '+m+(m===1?' minuto':' minutos'),dentro?'Fiquem perto da saída do acampamento.':'A entrada fica na praça.']:['Próxima ruptura abre em '+m+' minutos',mundo(daVez).nome+'. Prepare poções e chame o seu grupo.']
   faixa(txt[0],txt[1],'chefe');log(txt[0]+'. '+txt[1],'good');window.RPSom?.fx?.('nivel',.5);break
  }
 }
 // Uma linha com a contagem, embaixo dos botões de viagem, a partir do aviso de 30 minutos.
 const chip=el('button','');chip.id='rp-rup';chip.type='button';chip.hidden=true;chip.onclick=janela
 function contagem(){
  const f=fase(),some=p.level<G.nivelMin||!!RPDungeon.zona(Frontier.huntAt(p)?.id)||Frontier.huntAt(p)?.room||p.dead||!(f==='aviso'||f==='campo'||f==='luta'&&entra());if(chip.hidden!==!!some)chip.hidden=!!some;if(some)return
  if(!chip.isConnected){const q=document.querySelector('#rp-idas');if(!q)return;q.append(chip)}
  const t=f==='luta'?'aberta':mm(abre-agora());if(chip.dataset.k===t)return;chip.dataset.k=t;chip.replaceChildren(el('span','','Ruptura'),el('b','',t))
 }
 // ---------- relógio ----------
 let heroi=''
 setInterval(()=>{
  if(typeof ready==='undefined'||!ready||!p)return;if(!vivo()){heroi='';return}
  const eu=p.id+'/'+(window.RPWorld.eu?.()||'');if(eu!==heroi){heroi=eu;visto=null;lido=-1e9}
  // Pergunta a hora ao entrar, quando uma abertura acaba e a cada 10 minutos: o servidor manda no horário.
  const venceu=abre&&agora()>abre+G.duracaoMin*MIN;if(!pedindo&&(performance.now()-lido>6e5||venceu&&performance.now()-lido>2e4))estado()
  const z=Frontier.huntAt(p);if(ev&&RPDungeon.zona(z?.id))tique(z);else if(ev&&!RPDungeon.zona(z?.id))ev=null
  avisa();contagem();if(indo){if(pertoDaPorta()){indo=null;janela()}else if(worldTime>indo.ate||!path.length&&!p.step&&p.gx!==indo.x)indo=null}
  if(aberto&&(p.dead||ev))fecha()
 },500)
 window.addEventListener('rp-hunt-travel',()=>{indo=null;fecha()})
 // De quanto em quanto tempo falar com o servidor: devagar na espera do acampamento; com gente junto na luta, um passo fixo. 0: o ritmo de sempre.
 const ritmo=n=>!ev||!RPDungeon.estado().corrida?.ev?0:!horda()?G.ritmoMs[0]:n?G.ritmoMs[n>4?2:1]:0
 const esperaHorda=()=>{const n=RPDungeon.estado().andar;return !!ev&&!vencida()&&(n===3||!passa(n))}
 return {G,mundo,mapaDe,podeTestar,teste,testar,ritmo,esperaHorda,noNivel,adormece,servidor,saiu,passa,porque,objetivo,relogio,limpo,vencida,desenha,praca,alvoDaPraca,clique,pertoDaPorta,podeEntrar:()=>pertoDaPorta()&&vivo(),janela,entrar,seguiu,estado,faixa,falta:()=>abre-agora(),alvo:o=>RPRupMec.alvo(o),ponto:()=>RPRupMec.ponto(),ver:()=>({abre,depois,daVez,proximo,testando,ev,visto,fase:fase(),entra:entra()}),chefe:()=>monsters.find(m=>CHEFES.has(m.id)&&m.cfg.arena)}
})();
