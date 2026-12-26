// RUPTURA ATIVA: o evento dos dinossauros. Em horas marcadas uma ruptura abre na praça. Quem chega antes espera no acampamento, até 10 por grupo; na
// hora a passagem abre, vêm cinco hordas e o T-Rex Rubro. Regras em rupturas.json, as mesmas do servidor (servidor/rupturas.sql), que decide tudo: quem
// entra, a horda da vez, a vida de cada bicho, a vitória, o prêmio e o ovo. Aqui fica só o que se vê e se clica.
//  · usa os andares reservados da dungeon (dungeon.js pergunta a este arquivo o que é só do evento: `evento` no mapa)
//  · cenário: lateral-arte-dino.js (arte/lateral/dino.py) · bichos: sprites-dinos.js (arte/dinos/dinos.py) · golpes: chefes-golpes.js e efeitos-chefes.js
//  · ev, em cada sincronização lá dentro: [horda, quantos estão no grupo, vida dos bichos em %, hora de começar, fim: 0 lutando, 1 sem prêmio, 2 prêmio à espera, 3 pago]
const RPRuptura=window.RPRuptura=(()=>{
 const G=/* @json rupturas.json */null,T=32,CHEFE=G.hordas.length+1,MIN=6e4,el=(n,c,t)=>{const e=document.createElement(n);if(c)e.className=c;if(t!=null)e.textContent=t;return e}
 // O mapa, no formato das rupturas de quest.
 const MAPA={quest:'ruptura',evento:true,nome:G.nome,tema:G.tema,cenas:G.cenas,faixas:G.faixas,chefe:G.chefe[1],monstros:[...G.hordas.flatMap(h=>h.bichos),G.chefe]}
 const mapaDe=id=>id===G.mapa?MAPA:undefined
 const erros={fechada:'A ruptura ainda não abriu.',comecou:'O grupo já partiu. Espere a próxima ruptura.',acabou:'Esta ruptura já acabou. Espere a próxima.',cheia:'Seu grupo está cheio agora. Tente de novo em instantes.',cheias:'Todas as rupturas estão ocupadas. Tente de novo em instantes.',nivel:'A Ruptura Ativa abre no nível '+G.nivelMin+'.',longe:'Volte para a praça da cidade.',outro_heroi:'Outro herói seu já entrou nesta ruptura.',offline:'Sem conexão com o servidor.'}
 // deTeste: a ruptura que está valendo foi aberta pelo menu DEV (servidor/ruptura-teste.sql), por esta conta ou por alguém da party. Sem prêmio.
 let deTeste=false,abre=0,depois=0,visto=null,lido=0,pedindo=false,ev=null,aberto=null,avisados=new Set(),premiando=false,indo=null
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
  try{const r=await(muda?RPWorld.passa('ruptura',{acao,...mais},muda):RPWorld.doing('ruptura',{acao}));if(r.erro){if(acao==='entrar')notify(r.erro==='espere'?'Você caiu há pouco. Volte em '+r.seg+' s.':erros[r.erro]||'Não foi possível agora.');return null}return r}
  catch{if(acao==='entrar')notify('Sem resposta do servidor. Tente de novo.');return null}
  finally{pedindo=false}
 }
 async function estado(){lido=performance.now();const r=await pede('estado');if(!r){lido=performance.now()-6e5+15e3;return}abre=+r.abre||0;depois=+r.depois||0;deTeste=!!r.teste;if(r.dentro)visto=abre;if(r.premio)premio()}
 async function premio(){
  if(premiando)return;premiando=true;const r=await pede('premio').finally(()=>{premiando=false});if(!r?.premios?.length)return
  const q=r.premios[0],ovo=(q.itens||[]).includes('pet-trex')||(q.depot||[]).includes('pet-trex'),nome=id=>rupteryaRPG.items.find(i=>i.id===id)?.name||RPJoias.nome(id)
  if(ev)ev[4]=3;const l=[q.ouro.toLocaleString('pt-BR')+' de ouro',q.xp.toLocaleString('pt-BR')+' de XP',...(q.itens||[]).map(nome)]
  log('Ruptura vencida: '+l.join(', '),'good')
  if(ovo){faixa('Ovo de T-Rex!','Ele está na sua mochila. Adote o filhote ou venda no Mercado.','ovo');window.RPSom?.raro?.(5)}else faixa('T-Rex Rubro derrotado!',l.join(' · '),'rex')
 }
 async function entrar(){fecha();const r=await pede('entrar',r=>{ev=r.dungeon.ev;RPDungeon.abre(r.dungeon)});if(!r)return;visto=abre;log('Você entrou na ruptura: '+G.nome+'.','good')}
 // Menu DEV: abre uma ruptura de teste agora, para esta conta e a party, e entra nela. Só da cidade, como a de verdade.
 async function testar(){const r=await pede('entrar',r=>{ev=r.dungeon.ev;RPDungeon.abre(r.dungeon)},{teste:true});if(r){lido=-1e9;log('Ruptura de teste aberta: '+G.nome+'. Sem prêmio.','good')}return !!r}
 // ---------- lá dentro ----------
 const nv=()=>RPDungeon.estado().corrida?.nv||p.level
 // Cada herói enfrenta os bichos no próprio nível; a vida acompanha quantos estão no grupo (ev[2]).
 const vidaDe=id=>G.bichos[id]?.vida||1
 function noNivel(id,i,n){const b=Frontier.noNivel(id,n),m=G.bichos[id];b.hpBase=Math.round(b.hp*m.vida);b.hp=Math.round(b.hpBase*(ev?.[2]||100)/100);b.dmg=Math.round(b.dmg*m.dano);b.xp=Math.round(b.xp*(m.xp||1));b.gold=Math.round(b.gold*(m.ouro||1));if(id===G.chefe[1])Object.assign(b,G.golpes,{arena:true});return b}
 const doVale=z=>Frontier.everyMob().filter(m=>m.cfg.zone===z.id)
 // Ninguém nasce sozinho: todos começam caídos e o servidor acorda os da horda da vez.
 function adormece(z){for(const m of doVale(z)){m.dead=m.wDown=true;m.hp=0;m.respawn=Infinity;m.actionStart=-99;m.actionEnd=-98;m.caiu=1}}
 // Quem está acordado corre atrás do grupo, sem esperar que cheguem perto.
 function tique(z){for(const m of monsters)if(!m.dead&&!p.dead&&m.cfg.zone===z.id&&mesmoTrecho(m,p)){
  // O T-Rex se apresenta: ruge parado e só depois ataca. Dá tempo de se espalhar.
  if(m.id===G.chefe[1]&&!m.rugiu){m.rugiu=true;m.nextPath=worldTime+1.4;m.nextAtk=worldTime+2.6;m.nextSkill=worldTime+4;m.route=[];m.bite=m.wind=null;m.flip=p.x<m.x;action(m,'rugido',1.3);window.RPSom?.combat?.remote(m,'attack2')}
  // Longe e correndo atrás de outra pessoa (outra tela controla): para o auto farm daqui ele é um alvo parado, para ir até ele.
  if(RPWorld.mirror(m)&&tileDistance(m,p)>8)m.aggro=false;else if(!m.returning)m.aggro=true
 }}
 function servidor(dg){
  const z=Frontier.huntAt(p),antes=ev;ev=dg.ev;if(!ev)return
  if(!antes||antes[2]!==ev[2])for(const m of doVale(z)){const de=m.maxhp;m.cfg.hp=m.maxhp=Math.round(Math.round(m.cfg.hpBase*ev[2]/100)*(m.cfg.boss?1.4:1.25)); // a conta de Ecos.balance; `units` não muda: no banco a vida é uma fração
   if(!m.dead&&de>0)m.hp=Math.min(m.maxhp,m.hp*m.maxhp/de)}
  if(antes&&ev[0]>antes[0]){const h=ev[0];if(h===CHEFE){faixa('O T-Rex Rubro acordou','Ele está na Boca da Caldeira.','rex');shake?.(true)}
   else faixa('Horda '+h+' de '+G.hordas.length,G.hordas[h-1].nome,'')}
  if(ev[4]&&!(antes&&antes[4])){setTimeout(()=>{if(ev?.[4]===2)premio();else if(ev?.[4]===3&&deTeste)notify('Ruptura de teste vencida. Sem prêmio.');else if(ev?.[4]===1&&!deTeste)notify('A ruptura foi vencida, mas você quase não feriu o T-Rex: sem prêmio desta vez.')},2600)}
 }
 const saiu=()=>{ev=null;if(deTeste)lido=-1e9}
 const horda=()=>ev?.[0]||0,vencida=()=>!!ev?.[4]
 // A passagem do andar n para o seguinte: o acampamento abre na hora; os outros, quando as duas hordas do andar caem.
 const passa=n=>horda()>=2*n+1
 function porque(n,vivos){if(n===0)return 'A passagem abre em '+mm(ev?ev[3]-agora():0);const q=vivos(n);return q?q===1?'Falta 1 inimigo para a passagem abrir':'Faltam '+q+' inimigos para a passagem abrir':'Outra horda está chegando'}
 function objetivo(n,vivos){
  if(!ev)return ['',true];const q=vivos(n),h=horda()
  if(vencida())return ['Ruptura vencida',true]
  if(n===0&&!h)return [ev[1]===1?'1 de '+G.maximo+' no acampamento':ev[1]+' de '+G.maximo+' no acampamento',false]
  if(n===3&&h===CHEFE)return ['Derrote o T-Rex Rubro',false]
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
 let folha=null
 function praca(c,z,n,yh,cx,vw,t){
  if(n!==0)return;const A=LATERAL_DINO.entrada;if(!A||PX<cx-140||PX>cx+vw+140)return
  if(!folha){folha=new Image();folha.src=A.src}
  const f=fase(),acesa=f==='campo'||f==='aviso'||f==='luta'&&entra()
  if(acesa&&folha.naturalWidth){
   c.drawImage(folha,Math.floor(t*9)%A.n*A.w,0,A.w,A.h,PX-(A.w>>1),yh+A.pe-A.h,A.w,A.h)
   const y=yh+PY,g=c.createRadialGradient(PX,y,6,PX,y,96);g.addColorStop(0,'#ff9a5c');g.addColorStop(1,'transparent');c.save();c.globalCompositeOperation='lighter';c.globalAlpha=(f==='aviso'?.10:.20)+.05*Math.sin(t*2.3);c.fillStyle=g;c.fillRect(PX-96,y-96,192,192);c.restore()
  }
  // O nome fica na borda da fonte, na altura dos olhos de quem chega.
  const [a,b,cor]=letreiro(f);c.font='13px Jersey,monospace';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#1c1410'
  for(const [s,y,k] of [[a,yh+3,cor],[b,yh+15,'#fff0d4']])if(s){c.strokeText(s,PX,y);c.fillStyle=k;c.fillText(s,PX,y)}
 }
 const hora=ms=>new Date(ms).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})
 function letreiro(f){
  if(f==='nada'||!abre)return ['Ruptura Ativa','','#c9b6f2']
  if(f==='luta')return entra()?['Entrar na ruptura?',visto===abre?'Seu grupo está lá dentro':'O grupo parte em '+mm(abre+G.entradaMin*MIN-agora()),'#e2ccff']:['Ruptura em andamento','Próxima às '+hora(depois),'#c9b6f2']
  if(f==='campo')return ['Entrar na ruptura?',(deTeste?'Teste · começa em ':'Começa em ')+mm(abre-agora()),'#e2ccff']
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
  const d=el('dialog');d.id='rp-dg-janela';d.className='rp-rup';d.setAttribute('aria-label','Ruptura Ativa')
  const topo=el('header',''),rex=el('canvas','rup-rex');rex.width=241;rex.height=147;topo.append(el('small','','Ruptura Ativa'),el('h2','',G.nome),rex);const conta=el('span','rup-conta','');topo.append(conta);d.append(topo)
  const l=el('ul','dg-loot');for(const t of ['Até '+G.maximo+' pessoas por grupo. Vocês esperam juntos no acampamento até a hora','Vençam as '+G.hordas.length+' hordas e o T-Rex Rubro. Os bichos vêm no seu nível','Quem ajuda a derrubar o T-Rex ganha o prêmio de chefe',chanceDoOvo()+'% de chance do Ovo de T-Rex, que dá para chocar ou vender','Quem cai volta para a praça e pode entrar de novo'])l.append(el('li','',t));d.append(l)
  const pe=el('footer',''),vai=el('button','dg-vai','Entrar na ruptura'),nao=el('button','','Agora não'),r=el('small','','');vai.type=nao.type='button';vai.onclick=entrar;nao.onclick=fecha;pe.append(r,nao,vai);d.append(pe)
  d.onclose=()=>{d.remove();if(aberto===d)aberto=null};d.onclick=e=>{if(e.target===d)fecha()};Object.assign(d,{conta,r,vai,rex});document.body.append(d);aberto=d;d.showModal();nao.focus({preventScroll:true});d.scrollTop=0;pinta();if(!abre||performance.now()-lido>6e4)estado()
 }
 let ruge=0
 function pinta(){
  if(!aberto)return;const f=fase(),pode=entra()&&p.level>=G.nivelMin,s=f==='campo'?'Começa em '+mm(abre-agora()):f==='luta'?entra()?visto===abre?'Seu grupo está lá dentro':'O grupo parte em '+mm(abre+G.entradaMin*MIN-agora()):'Em andamento. A próxima é às '+hora(depois):abre?'Abre em '+(abre-agora()>36e5?Math.floor((abre-agora())/36e5)+' h '+Math.ceil((abre-agora())%36e5/MIN)+' min':mm(abre-agora()))+', às '+hora(abre):'Sem ruptura marcada'
  if(aberto.conta.textContent!==s)aberto.conta.textContent=s;aberto.vai.disabled=!pode;const n=p.level<G.nivelMin?'A partir do nível '+G.nivelMin:f==='campo'||pode?'':'O acampamento abre '+G.acampamentoMin+' min antes';if(aberto.r.textContent!==n)aberto.r.textContent=n
  const K=RAW.d_rex,t=performance.now()/1000;if(!K?.anims?.idle)return;const u=(t-ruge)%9,an=u<.95?'rugido':'idle',a=K.anims[an];folhas[an]??=Object.assign(new Image(),{src:a.src});const im=folhas[an];if(!im.naturalWidth)return;const q=an==='rugido'?Math.min(a.n-1,Math.floor(u/.95*a.n)):Math.floor(t*7)%a.n,g=aberto.rex.getContext('2d');g.clearRect(0,0,241,147);g.imageSmoothingEnabled=false;g.drawImage(im,q*K.w,0,K.w,a.h||147,0,0,K.w,a.h||147)
 }
 const folhas={}
 setInterval(()=>{if(aberto)pinta()},80)
 // ---------- avisos ----------
 // Faixa no alto da tela, por uns segundos. arte: 'rex', 'ovo' ou nada.
 const aviso=el('div','');aviso.id='rp-rup-aviso';aviso.hidden=true;aviso.setAttribute('role','status');let some=0
 function faixa(titulo,texto,arte){
  if(!aviso.isConnected)document.querySelector('.arena-panel')?.append(aviso);aviso.replaceChildren();if(arte==='ovo'){const i=el('img');i.src=RPDinos.ovo;i.alt='';aviso.append(i)}else if(arte==='rex')aviso.append(cabeca())
  const t=el('span','');t.append(el('b','',titulo),el('small','',texto));aviso.append(t);aviso.hidden=false;aviso.classList.remove('entra');void aviso.offsetWidth;aviso.classList.add('entra');clearTimeout(some);some=setTimeout(()=>{aviso.hidden=true},arte==='ovo'?9000:6500)
 }
 // A cabeça do T-Rex, no pixel da folha dele.
 function cabeca(){const c=el('canvas');c.width=84;c.height=62;const K=RAW.d_rex,a=K?.anims?.idle;if(a?.src){const i=new Image();i.onload=()=>{const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(i,150,K.foot-K.alto+20,84,62,0,0,84,62)};i.src=a.src}return c}
 function avisa(){
  if(!abre||p.level<G.nivelMin)return;const f=abre-agora()
  for(const m of [...G.avisos,0]){
   const k=abre+'/'+m;if(avisados.has(k)||f>m*MIN||f<=(m?m*MIN-MIN*.9:-20e3))continue;avisados.add(k)
   const dentro=!!ev,txt=m===0?dentro?['A passagem abriu!','Sigam para a Mata das Cachoeiras.']:['A ruptura começou','Ainda dá para entrar por '+G.entradaMin+' minutos, na praça.']:m<=G.acampamentoMin?m===G.acampamentoMin?['O acampamento da ruptura abriu','A luta começa em '+m+' minutos. A entrada fica na praça.']:['A ruptura começa em '+m+(m===1?' minuto':' minutos'),dentro?'Fiquem perto da saída do acampamento.':'A entrada fica na praça.']:['Próxima ruptura abre em '+m+' minutos','Prepare poções e chame o seu grupo.']
   faixa(txt[0],txt[1],'rex');log(txt[0]+'. '+txt[1],'good');window.RPSom?.fx?.('nivel',.5);break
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
  const venceu=abre&&agora()>abre+G.duracaoMin*MIN;// Na praça e em party, pergunta mais vezes: alguém dela pode ter aberto uma de teste.
  const espera=window.RPWorld.party?.()&&!ev&&naPraca()?3e4:6e5;if(!pedindo&&(performance.now()-lido>espera||venceu&&performance.now()-lido>2e4))estado()
  const z=Frontier.huntAt(p);if(ev&&RPDungeon.zona(z?.id))tique(z);else if(ev&&!RPDungeon.zona(z?.id))ev=null
  avisa();contagem();if(indo){if(pertoDaPorta()){indo=null;janela()}else if(worldTime>indo.ate||!path.length&&!p.step&&p.gx!==indo.x)indo=null}
  if(aberto&&(p.dead||ev))fecha()
 },500)
 window.addEventListener('rp-hunt-travel',()=>{indo=null;fecha()})
 // De quanto em quanto tempo falar com o servidor: devagar na espera do acampamento; com gente junto na luta, um passo fixo. 0: o ritmo de sempre.
 const ritmo=n=>!ev||!RPDungeon.estado().corrida?.ev?0:!horda()?G.ritmoMs[0]:n?G.ritmoMs[n>4?2:1]:0
 const esperaHorda=()=>{const n=RPDungeon.estado().andar;return !!ev&&!vencida()&&(n===3||!passa(n))}
 return {G,MAPA,mapaDe,ritmo,esperaHorda,noNivel,adormece,servidor,saiu,passa,porque,objetivo,relogio,limpo,vencida,desenha,praca,alvoDaPraca,clique,pertoDaPorta,podeEntrar:()=>pertoDaPorta()&&vivo(),janela,entrar,testar,deTeste:()=>deTeste,estado,faixa,falta:()=>abre-agora(),alvo:()=>false,ponto:()=>null,ver:()=>({abre,depois,ev,visto,fase:fase(),entra:entra()}),rex:()=>monsters.find(m=>m.id===G.chefe[1])}
})();
