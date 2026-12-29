window.PV=i=>i.kit?i.sellGold:Math.min(35,5+3*i.level); // o mesmo preço da tela (vender.js)
// SÓ PARA TESTE, nunca vai para o jogo: um servidor de mentira dentro da página, para ver a venda na caçada num navegador de verdade sem conta nenhuma.
(()=>{
const Q=new URLSearchParams(location.search),cena=Q.get('cena')||'teste',out=[];
if(Q.get('toque')){const mm=window.matchMedia.bind(window);window.matchMedia=q=>{const m=mm(q);if(!/pointer: ?coarse/.test(q))return m;return new Proxy(m,{get:(t,k)=>k==='matches'?(/orientation: ?landscape/.test(q)?innerWidth>innerHeight:true):typeof t[k]==='function'?t[k].bind(t):t[k]})}}
localStorage.clear();if(Q.get('lingua'))localStorage.setItem('rp-idioma',Q.get('lingua'));else localStorage.setItem('rp-idioma','pt');
localStorage.setItem('rp-pixel-online-session-v1',JSON.stringify({access_token:'sim',refresh_token:'sim',expires_at:Date.now()/1000+1e6,user:{id:'sim-conta'}}));
const S=window.SIM={rev:1,vendas:[],modo:'ok',hero:{nick:'Aurora',level:60,xp:0,gold:5000,kills:0,pots:20,hp:9999,mp:9999,bag:[],equipment:{},starKeys:{equipment:{},bag:{}},joias:{},locks:{},presets:[]}};
const real=window.fetch.bind(window),J=(o,s=200)=>new Response(s===204?null:JSON.stringify(o),{status:s,headers:{'content-type':'application/json'}}),copia=()=>JSON.parse(JSON.stringify(S.hero));
window.fetch=async(u,o={})=>{
 const url=String(u?.url||u);if(!/supabase\.co/.test(url))return real(u,o);await new Promise(r=>setTimeout(r,40));
 const b=JSON.parse(o.body||'{}'),q=url.split('?')[0],est=()=>({characters:{glad:copia()},last:'glad',nick:'Aurora'});
 if(q.endsWith('rp_pixel_party'))return J({members:[]});if(q.endsWith('rp_town_houses'))return J({homes:[]});if(q.endsWith('rp_guilda'))return J({guilda:null,convite:null});if(q.endsWith('rp_gvg'))return J({aberta:false,partida:null});
 if(!q.endsWith('rp_jogo'))return J({});const {op,payload:r}=b;
 if(op==='load')return J({state:est()});if(op==='join')return J({state:est(),rev:S.rev});
 if(op==='sync')return J({self:{x:r.x,y:r.y,id:'sim-conta',hp:100,team:'none',kills:0,deaths:0},players:[],shares:[],mobs:[],rev:S.rev,...(r.rev!==S.rev?{heroi:copia()}:{})});
 if(op==='vender_caca'){
  S.vendas.push({t:performance.now(),pecas:r.pecas,modo:S.modo});if(S.modo==='cai')return J({message:'timeout'},500);if(S.modo==='mudou'){S.modo='ok';return J({erro:'mudou',rev:S.rev,heroi:copia()})}
  const sai=new Set(),h=S.hero;let ganho=0;
  for(const [pos,id,n] of r.pecas){const i=Armory.book.get(id);if(i.slot){if(h.bag[pos]!==id||sai.has(pos))return J({erro:'mudou',rev:S.rev,heroi:copia()});sai.add(pos);ganho+=PV(i)}else{let k=n;h.bag.forEach((x,p)=>{if(x===id&&k>0){sai.add(p);k--;ganho+=PV(i)}});if(k)return J({erro:'mudou',rev:S.rev,heroi:copia()})}}
  const marcas={},velhas=h.starKeys.bag||{};let m=0;h.bag=h.bag.filter((x,p)=>{if(sai.has(p))return false;if(velhas[p])marcas[m]=velhas[p];m++;return true});h.starKeys={...h.starKeys,bag:marcas};h.gold+=ganho;S.rev++;return J({ok:true,detalhe:{itens:sai.size,ganho},rev:S.rev,heroi:copia()})}
 return J({ok:true,rev:S.rev})
};
const espera=ms=>new Promise(r=>setTimeout(r,ms)),ate=async(f,nome,ms=30000)=>{for(const fim=Date.now()+ms;Date.now()<fim;await espera(100)){try{const v=f();if(v)return v}catch{}}throw Error('esperou demais: '+nome)};
const caixa=()=>document.getElementById('sim')||(()=>{const d=document.createElement('pre');d.id='sim';d.style.cssText='position:fixed;left:4px;top:120px;z-index:999999;max-width:60vw;background:#000c;color:#9f9;font:12px monospace;padding:6px;white-space:pre-wrap;pointer-events:none';document.body.append(d);return d})();
const diz=t=>{out.push(t);if(cena==='teste')caixa().textContent=out.join('\n')},igual=(a,b,n)=>{const x=JSON.stringify(a),y=JSON.stringify(b);diz((x===y?'ok · ':'FALHOU · ')+n+(x===y?'':' → '+x.slice(0,300)+' esperado '+y.slice(0,300)))};
addEventListener('error',e=>{if(e.message)diz('ERRO NA PÁGINA · '+e.message)});addEventListener('unhandledrejection',e=>diz('ERRO NA PÁGINA · '+(e.reason?.message||e.reason)));
const poe=async h=>{Object.assign(S.hero,h);S.rev++;await ate(()=>JSON.stringify(rupteryaRPG.bag().map(x=>x.split('@')[0]))===JSON.stringify(S.hero.bag),'mochila nova');await espera(150)};
async function entra(){
 await ate(()=>typeof RPWorld==='object'&&typeof classes==='object','jogo');
 for(let k=0;k<200&&!RPWorld.live();k++){
  const v=s=>{const e=document.querySelector(s);return e&&e.getClientRects().length?e:null};
  const i=classes.findIndex(c=>c.id==='glad'),carta=v('.rp-class-card[data-index="'+i+'"]'),jogar=v('#rp-lobby-play');
  if(jogar){carta?.click();await espera(200);jogar.click();await espera(1200)}else v('.gate-login')?.click();
  const nome=v('#rp-name-input');if(nome){nome.value='Aurora';nome.form?.requestSubmit?.()}
  await espera(300)}
 if(!RPWorld.live())throw Error('não entrou')
}
const M=n=>String(n).repeat(24).slice(0,24);
function escolhe(){
 const l=[...Armory.book.values()].filter(i=>i.kit&&!i.starBase&&!/~/.test(i.id)&&!i.source&&!i.premium&&!i.echoOf),deOutro=i=>i.slot&&i.slot!=='bag'&&i.allowed&&!i.allowed.includes('glad'),rk=i=>i.rank??0;
 const pega=(r,n)=>l.filter(i=>deOutro(i)&&rk(i)===r).slice(0,n).map(i=>i.id),loot=l.filter(i=>!i.slot&&!i.group?.match(/Consum/)&&!i.joia&&!i.pet&&!/^(ferro-ritual|aco-estelar|nucleo-de-ruptura|pedra-da-guarda|selo-.+)$/.test(i.id)&&i.sellGold>0);
 return {comum:pega(0,3),incomum:pega(1,2),raro:pega(2,2),epico:pega(3,1),loot:loot.filter(i=>rk(i)<3).slice(0,3).map(i=>i.id),lootRaro:loot.filter(i=>rk(i)>=3).slice(0,1).map(i=>i.id)}
}
const vezes=(id,n)=>Array(n).fill(id),ouro=ids=>ids.reduce((a,id)=>a+PV(Armory.book.get(id)),0),bt=k=>document.querySelector('#rp-venda button[data-k='+k+']'),txt=s=>document.querySelector(s)?.textContent;
async function mochila(){
 const E=escolhe(),bag=[...E.comum,...E.incomum,...E.raro,...E.epico,...vezes(E.loot[0],12),...vezes(E.loot[1],5),...E.lootRaro,...vezes('joia-fogo-1',4),'joia-fogo-3',...vezes('ferro-ritual',20),...vezes('pocao-de-mana',6)];
 const k=bag.indexOf(E.raro[1]);await poe({bag,gold:5000,starKeys:{equipment:{},bag:{[k]:M('a')}},joias:{[M('a')]:{s:1,p:[]}},locks:{[M('a')]:true},presets:[]});return E
}
async function viaja(){RPWorld.viajaCom('pve',()=>Frontier.go(2));await ate(()=>Frontier.huntAt(p)?.id>0,'chegar na hunt');await espera(1200)}
const abre=()=>{if(document.querySelector('#rp-estilo').hidden)document.querySelector('#rp-farm-estilo').click()};
async function teste(){
 const E=await mochila();await viaja();abre();await espera(400);
 igual([...document.querySelectorAll('#rp-venda .vd-tipos button')].map(b=>[b.firstChild.textContent,b.lastChild.textContent,b.getAttribute('aria-pressed')]),[['Comum','3','false'],['Incomum','2','false'],['Raro','1','false'],['Espólio','17','false'],['Jóias','4','false']],'nada marcado, com quantos há de cada (trancado, épico, jóia grande e espólio raro de fora)');
 igual(txt('.vd-agora'),'Nada marcado. Toque no que o herói pode vender sozinho.','aviso de nada marcado');
 RHUNT.ligar();igual(RHUNT.farm().on,true,'Auto ligado');await espera(12000);igual(S.vendas.length,0,'Auto ligado sem nada marcado não vende');
 const antes=S.hero.bag.slice(),t0=performance.now();bt('comum').click();bt('espolio').click();await espera(100);
 const vai=[...E.comum,...vezes(E.loot[0],12),...vezes(E.loot[1],5)];igual(txt('.vd-agora'),'Na mochila agora: 20 itens · '+ouro(vai).toLocaleString('pt-BR')+' ouro','quanto vai sair');
 await espera(6000);igual(S.vendas.length,0,'espera um pouco depois de marcar, para desfazer um toque errado');await ate(()=>S.vendas.length,'primeira venda',12000);diz('  primeira venda '+Math.round((S.vendas[0].t-t0)/1000)+' s depois de marcar');await espera(500);
 igual(S.hero.bag,antes.filter(x=>!E.comum.includes(x)&&x!==E.loot[0]&&x!==E.loot[1]),'saíram só os comuns e o espólio marcados');igual(p.gold,5000+ouro(vai),'ouro na tela');
 igual(txt('.vd-feito span'),'Vendido nesta caçada: 20 itens · +'+ouro(vai).toLocaleString('pt-BR')+' ouro','resumo');document.querySelector('.vd-ver').click();await espera(50);igual(document.querySelectorAll('.vd-linha').length,5,'lista do que foi vendido');igual(!!document.querySelector('#log').textContent.match(/Auto farm · 20 itens vendidos/),true,'linha no registro');
 // Mochila quase cheia: vende antes do minuto
 const cap=[...Array(17)].map((_,k)=>E.comum[k%3]);await poe({bag:cap,starKeys:{equipment:{},bag:{}},joias:{},locks:{}});const n=S.vendas.length,t1=performance.now();await ate(()=>S.vendas.length>n,'venda com a mochila quase cheia',15000);diz('  mochila com 17 de 19: vendeu em '+Math.round((S.vendas.at(-1).t-t1)/1000)+' s');await espera(400);igual(S.hero.bag.length,0,'mochila livre outra vez');
 // Peça melhor que a do corpo, de preset, encantada, com Pedra da Guarda: ficam
 const meu=[...Armory.book.values()].filter(i=>i.kit&&!/[~@]/.test(i.id)&&!i.source&&!i.premium&&!i.echoOf&&i.slot==='chest'&&(i.rank??0)<=2&&(!i.allowed||i.allowed.includes('glad')));
 const boa=meu.filter(i=>i.level<=60).sort((a,b)=>b.level-a.level)[0],fraca=meu.sort((a,b)=>a.level-b.level)[0],o=E.raro[0];
 await poe({equipment:{},bag:[boa.id,o,o,o,o],starKeys:{equipment:{},bag:{1:M('b'),2:M('c'),3:M('d')}},joias:{[M('b')]:{s:0,p:[],en:{l:[]}},[M('c')]:{s:0,p:[],g:1},[M('d')]:{s:0,p:[]}},presets:[{n:'Um',e:{boots:[o,M('d')]}}]});
 igual(RPVendaCaca.lista().map(x=>x.n),[4],'melhor que a do corpo, encantada, com Pedra da Guarda e de preset ficam; só a solta vai');
 await poe({equipment:{chest:boa.id},bag:[fraca.id,boa.id],starKeys:{equipment:{},bag:{}},joias:{},presets:[]});igual(RPVendaCaca.lista().length,2,'com a boa no corpo, a fraca e a repetida podem ir');
 const alta=meu.filter(i=>i.level>10&&i.level<=20).sort((a,b)=>b.level-a.level)[0];if(alta){const L=S.hero.level;await poe({level:alta.level-2,equipment:{},bag:[alta.id]});igual(p.level,alta.level-2,'nível de teste');igual(RPVendaCaca.lista().length,0,'peça que vai servir em 2 níveis e é melhor fica');await poe({level:L})}
 // Servidor: a mochila mudou no meio → tenta de novo logo; sem resposta → avisa e espera
 for(const k of ['comum','espolio'])if(bt(k).getAttribute('aria-pressed')==='false')bt(k).click();
 S.modo='mudou';await poe({level:60,equipment:{},bag:[...cap]});const n2=S.vendas.length;await ate(()=>S.vendas.length>=n2+2,'nova tentativa',45000);diz('  "mudou" → de novo em '+Math.round((S.vendas.at(-1).t-S.vendas.at(-2).t)/1000)+' s');await espera(400);igual(S.hero.bag.length,0,'na segunda vendeu');
 S.modo='cai';await poe({bag:[...cap]});const n3=S.vendas.length;await ate(()=>S.vendas.length>n3,'venda sem resposta',20000);await espera(700);igual(txt('.vd-agora'),'A última venda não saiu. O herói tenta de novo em 1 minuto.','sem resposta: aviso, e nada some');igual(S.hero.bag.length,17,'nada some');S.modo='ok';
 // Toque no celular: com o polegar no analógico, o primeiro toque vale, uma vez só
 const b=bt('joias'),r=b.getBoundingClientRect(),T=(id,alvo,x,y)=>new Touch({identifier:id,target:alvo,clientX:x,clientY:y}),ev=(t,alvo,tt)=>alvo.dispatchEvent(new TouchEvent(t,{bubbles:true,cancelable:true,changedTouches:[tt],touches:[]})),x=r.x+r.width/2,y=r.y+r.height/2,era=b.getAttribute('aria-pressed');
 ev('touchstart',cv,T(1,cv,60,500));ev('touchstart',b,T(7,b,x,y));ev('touchend',b,T(7,b,x+6,y));igual(b.getAttribute('aria-pressed')!==era,true,'com o polegar no analógico, o primeiro toque marca');ev('touchend',cv,T(1,cv,60,500));igual(b.getAttribute('aria-pressed')!==era,true,'e marca uma vez só');b.click();
 // Outra conta no mesmo aparelho começa sem nada
 const g=JSON.parse(localStorage.getItem('rp-venda-caca-v1'));igual(Object.keys(g),['sim-conta/glad'],'a escolha é da conta e do herói');
 RHUNT.desligar();const n4=S.vendas.length;await espera(4000);igual(S.vendas.length,n4,'Auto desligado não vende');
 // Livro inteiro: tudo o que a tela venderia o servidor aceita, pelo mesmo preço
 const ok=await (await real('/simulado/aceita.json')).json(),ids=[...Armory.book.keys()].filter(id=>!id.includes('@')),vende=new Set();S.hero.level=60;let ms=0;
 for(let k=0;k<ids.length;k+=400){const parte=ids.slice(k,k+400);await poe({level:1,equipment:{},bag:parte,starKeys:{equipment:{},bag:{}},joias:{},locks:{}});const t=performance.now();for(const x of RPVendaCaca.lista())vende.add(x.i.id);ms=Math.max(ms,performance.now()-t)}
 const mais=[...vende].filter(id=>!(id in ok)),menos=Object.keys(ok).filter(id=>!vende.has(id)),preco=[...vende].filter(id=>id in ok&&ok[id]!==PV(Armory.book.get(id)));
 diz('  '+ids.length+' itens no livro · a tela venderia '+vende.size+' · o servidor aceita '+Object.keys(ok).length+' · conferir 400 itens: até '+ms.toFixed(0)+' ms');igual(mais,[],'nada que o servidor recusaria');igual(preco,[],'preços iguais');diz('  só o servidor aceitaria (melhor que a do corpo no nível 1): '+menos.length+' '+menos.slice(0,6).join(', '));
 // Custo com uma mochila cheia de peças da própria classe
 const minhas=[...Armory.book.values()].filter(i=>i.slot&&!/[@]/.test(i.id)&&(!i.allowed||i.allowed.includes('glad'))&&(i.rank??0)<=2).slice(0,60).map(i=>i.id);await poe({level:60,bag:minhas,equipment:{}});const t2=performance.now();for(let k=0;k<5;k++)RPVendaCaca.lista();diz('  60 peças da própria classe: '+((performance.now()-t2)/5).toFixed(1)+' ms por conferida');
 diz('FIM · '+out.filter(t=>/^ok/.test(t)).length+' certos · '+out.filter(t=>/^(FALHOU|ERRO)/.test(t)).length+' falhas')
}
async function foto(){
 const E=await mochila();await viaja();if(Q.get('marca')!=='0'){RPVendaCaca.marca('comum');RPVendaCaca.marca('espolio')}RHUNT.ligar();if(Q.get('vendido')){await ate(()=>S.vendas.length,'venda',20000);await espera(300);await poe({bag:[...S.hero.bag,E.comum[0],E.loot[0],E.loot[0],E.loot[2]],starKeys:S.hero.starKeys})}
 abre();await espera(400);if(Q.get('ver'))document.querySelector('.vd-ver')?.click();await espera(300);const j=document.querySelector('#rp-estilo'),v=document.querySelector('#rp-venda');if(Q.get('topo')!=='1')j.scrollTop=v.offsetTop-40;
 const q=j.getBoundingClientRect(),larg=[...v.querySelectorAll('button,small,span')].filter(e=>e.getClientRects().length&&(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline'||e.getBoundingClientRect().right>q.right+1)).map(e=>e.textContent.slice(0,40));
 const JE=document.querySelector('#rp-estilo'),R=JE.getBoundingClientRect().left+JE.clientLeft+JE.clientWidth;larg.push('rola '+(JE.scrollWidth-JE.clientWidth));for(const e of JE.querySelectorAll('*'))if(e.getBoundingClientRect().right>R-6)larg.push('fora: '+e.tagName+' '+(e.className||e.id)+' '+e.textContent.slice(0,24));const b=[...v.querySelectorAll('.vd-tipos button')].map(e=>{const r=e.getBoundingClientRect();return [Math.round(r.width),Math.round(r.height)]});document.title='PRONTO '+innerWidth+'x'+innerHeight+' janela '+Math.round(q.left)+','+Math.round(q.top)+' '+Math.round(q.width)+'x'+Math.round(q.height)+' botões '+JSON.stringify(b)+' vazou '+JSON.stringify(larg);try{parent.document.title=document.title}catch{}
}
addEventListener('load',()=>entra().then(()=>cena==='foto'?foto():teste()).catch(e=>{diz('PAROU · '+e.message);document.title='PAROU '+e.message;caixa().textContent=out.join('\n')}))
})();
