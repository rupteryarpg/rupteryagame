// Efeitos negativos no herói (males.js, males.json): quem causa, com que chance, o que a resistência segura e o que cada um faz; e cada um acende o ícone, conta o tempo, explica ao passar o mouse e apaga quando acaba.
// Na sala da Medusa os efeitos vêm da luta de verdade. FOTO=pasta guarda as telas; CEL=1 roda no celular.
const assert=require('node:assert/strict'),{iniciar}=require('./jogo.cjs'),FOTO=process.env.FOTO,CEL=!!process.env.CEL
;(async()=>{const j=await iniciar({tela:CEL?{width:844,height:390,celular:true,escala:1}:{width:1280,height:720,escala:1}}),p=j.pagina;try{
 const foto=n=>FOTO&&p.screenshot({path:`${FOTO}/${CEL?'cel-':''}${n}.png`}),ids=()=>p.evaluate(()=>document.getElementById('rp-males')?.hidden!==false?[]:[...document.querySelectorAll('#rp-males .rp-mal')].map(b=>b.dataset.mal))
 await j.entrar(p,'glad','Males');await p.waitForTimeout(1500)
 await p.evaluate(()=>{window.__dano=damagePlayer;window.damagePlayer=damagePlayer=()=>{};Frontier.go(5)});await p.waitForTimeout(2500)
 assert.deepEqual(await ids(),[],'sem efeito, nada na tela')
 // ───── A regra ─────
 const R=await p.evaluate(()=>{const C=RPMales.C,o={},S=rupteryaRPG.stats,M=(id,cfg={})=>({id,cfg:{name:'Teste',...cfg}}),A=Armory;let res={};rupteryaRPG.stats=()=>({...S(),resist:res});const F=float,L=log;float=()=>{};
  const zera=()=>{p.males=null;p.venenoAte=p.fragilAte=0;p.sangue=null;p.cleanUntil=0;p.dead=false};
  const taxa=(m,n=6000,perdeu=100)=>{let k=0;for(let i=0;i<n;i++){zera();RPMales.golpe(m,perdeu);if(p.venenoAte||p.fragilAte||p.sangue)k++}return 100*k/n};
  o.vermelho=taxa(M('liz',{elite:3}));res={poison:50};o.meia=taxa(M('liz',{elite:3}));res={poison:200};o.teto=taxa(M('liz',{elite:3}));res={slash:75,pierce:75,blunt:75};o.outra=taxa(M('liz',{elite:3}));res={poison:-60};o.fraqueza=taxa(M('liz',{elite:3}));res={};
  o.premier=taxa(M('w_wolf',{elite:4}));o.chefe=taxa(M('w_medusa',{room:true}));o.eco=taxa(M('w_golem',{echo:true}));o.comum=taxa(M('w_cyclops_patio'));o.laser=taxa({...M('w_cyclops'),laser:true});
  o.nunca=[M('liz'),M('w_satyr',{elite:4}),M('w_slime_azul',{elite:4}),M('w_rat',{elite:4}),M('w_dragon',{room:true})].map(m=>taxa(m,800));o.semDano=taxa(M('liz',{elite:4}),800,0);
  // Um sorteio por janela, respiro depois de acabar, antídoto.
  const R=Math.random,liz=M('liz',{elite:4});zera();Math.random=()=>.99;RPMales.golpe(liz,9);Math.random=()=>0;RPMales.golpe(liz,9);o.janela=!!p.venenoAte;zera();RPMales.golpe(liz,9);o.pegou=p.venenoAte>worldTime;p.venenoAte=0;p.males.prox={};RPMales.golpe(liz,9);o.respiro=!!p.venenoAte;
  zera();p.cleanUntil=worldTime+5;RPMales.golpe(liz,9);o.antidoto=!!p.venenoAte;zera();RPMales.golpe(liz,9);p.cleanUntil=worldTime+5;RPMales.tick();o.cura=!!p.venenoAte;zera();
  // O que cada um faz: a cura pela metade, a defesa 30% menor e o sangue por segundo.
  p.maxhp=1e5;const cura=()=>{p.hp=1000;p.sobra={};return ganha(p,'hp',200)};o.inteira=cura();p.venenoAte=worldTime+9;o.cortada=cura();o.pocao=RPMales.cura(65);zera();o.defesa=[RPMales.defesa(),(p.fragilAte=worldTime+9,RPMales.defesa())];zera();
  RPMales.golpe(M('w_wolf',{elite:4}),1000);o.sangue=p.sangue.n;zera();Math.random=R;float=F;rupteryaRPG.stats=S;return o});
 console.log('chance medida (%):',R);const perto=(v,q,f=2.2)=>assert(Math.abs(v-q)<f,v+' longe de '+q)
 perto(R.vermelho,26);perto(R.meia,13);perto(R.teto,6.5);perto(R.outra,26);perto(R.fraqueza,26);perto(R.premier,35);perto(R.chefe,40);perto(R.eco,30);perto(R.comum,6);perto(R.laser,18)
 assert.deepEqual(R.nunca,[0,0,0,0,0]);assert.equal(R.semDano,0);assert.equal(R.janela,false,'dois sorteios na mesma janela');assert(R.pegou);assert.equal(R.respiro,false,'pegou de novo sem respiro');assert.equal(R.antidoto,false);assert.equal(R.cura,false,'o antídoto não curou')
 assert.equal(R.inteira,200);assert.equal(R.cortada,100);assert.equal(R.pocao,32);assert.deepEqual(R.defesa,[1,.7]);assert.equal(R.sangue,100)
 // Sangrando no jogo: um pingo por segundo, seis no total, sem segurar a volta para casa.
 const s0=await p.evaluate(()=>{p.maxhp=1e5;p.hp=5e4;p.batalhaEm=-99;const g=ganha;window.__ganha=g;ganha=()=>0;p.sangue=null;p.males=null;RPMales.aplica('sangue',{id:'w_wolf',cfg:{name:'Lobisomem'}},1000);return {t:worldTime,hp:p.hp}})
 await p.waitForFunction(()=>p.sangue===null,null,{timeout:20000});const s1=await p.evaluate(()=>{ganha=__ganha;return {hp:p.hp,bat:p.batalhaEm}});assert.equal(s0.hp-s1.hp,600,'sangue total');assert.equal(s1.bat,-99,'pingo contou como golpe')
 // ───── Os ícones ─────
 // Armadura Quebrada: ícone, contagem e texto.
 await p.evaluate(()=>{p.fragilAte=0;RPMales.aplica('armadura',{id:'w_cyclops',cfg:{name:'Ciclope'}})});await p.waitForTimeout(250);assert.deepEqual(await ids(),['armadura'])
 const b=p.locator('#rp-males [data-mal=armadura]');if(CEL)await b.tap();else await b.hover();await p.waitForTimeout(150)
 const t=await p.locator('#rp-mal-dica').innerText();assert(/Armadura Quebrada[\s\S]*Defesa física −30%[\s\S]*Ciclope[\s\S]*Resistência física diminui a chance[\s\S]*Acaba em [3-6] s/.test(t),t);await foto('armadura')
 // Todos juntos: nenhum cobre a caveira, a barra de XP nem um botão da tela, e a explicação cabe na tela.
 await p.evaluate(()=>{window.__v=setInterval(()=>{p.fragilAte=worldTime+4.2;p.slowUntil=worldTime+1;p.presoAte=worldTime+2;p.venenoAte=worldTime+7;p.sangue={ate:worldTime+3,prox:worldTime+1,n:31};p.males={prox:{},livre:{},quem:{veneno:'Bruxa',sangue:'Lobisomem',armadura:'Ciclope'}};p.chao={ate:worldTime+1,kind:'fire',dano:148};p.curaAos={total:650,n:15,k:0,deu:0,seg:43.3,prox:worldTime+9,ate:worldTime+9}},50)});await p.waitForTimeout(400)
 assert.deepEqual((await ids()).sort(),['armadura','chao','cura','lento','pedra','sangue','veneno'])
 const cobre=()=> p.evaluate(()=>{const r=[];for(const m of document.querySelectorAll('#rp-males .rp-mal')){const q=m.getBoundingClientRect();if(q.left<0||q.top<0||q.right>innerWidth||q.bottom>innerHeight)r.push('fora da tela');
  for(const e of document.querySelectorAll('button,.xp,.area-tag,.rp-player,#target:not([hidden])')){if(e.closest('#rp-males')||!e.offsetParent&&getComputedStyle(e).position!=='fixed')continue;const c=e.getBoundingClientRect();if(c.width&&c.left<q.right-1&&c.right>q.left+1&&c.top<q.bottom-1&&c.bottom>q.top+1&&getComputedStyle(e).visibility!=='hidden')r.push(m.dataset.mal+' × '+(e.id||e.className||e.textContent)+' '+[q.left,q.right,q.top,q.bottom,c.left,c.right,c.top,c.bottom].map(Math.round))}}return r})
 for(const [w,h] of CEL?[[667,375],[740,360],[932,430],[390,844],[360,640],[768,1024],[844,390]]:[[1920,1080],[1024,640],[1280,720]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(1200);assert.deepEqual(await cobre(),[],w+'x'+h);await foto('todos-'+w)}
 for(const m of ['pedra','armadura','sangue','veneno','lento','chao','cura']){const b=p.locator(`#rp-males [data-mal=${m}]`);if(CEL)await b.tap();else await b.hover();await p.waitForTimeout(200);const q=await p.evaluate(()=>{const r=document.getElementById('rp-mal-dica').getBoundingClientRect();return [r.left>=0,r.top>=0,r.right<=innerWidth,r.bottom<=innerHeight]});assert(q.every(Boolean),m+' com a explicação fora da tela');await foto('junto-'+m)}
 await p.evaluate(()=>{clearInterval(__v);p.fragilAte=p.slowUntil=p.presoAte=p.venenoAte=0;p.sangue=p.chao=p.curaAos=null});await p.waitForTimeout(300);assert.deepEqual(await ids(),[],'acabou, some')
 if(!CEL){
  // Medusa de verdade: parado perto dela, de frente. As poças envenenam e deixam lento; o olhar petrifica.
  await j.banco.sql(`update rp_pixel_private.cat_config set valor=valor||'{"sempre":true}' where chave='salas'`);await j.banco.sql(`update rp_pixel_private.world_accounts set data=jsonb_set(data,array['characters','glad','level'],'120'),rev=rev+1`)
  await p.evaluate(()=>{window.damagePlayer=damagePlayer=__dano;p.level=120;setInterval(()=>{if(!p.dead)p.maxhp=p.hp=1e6},30);Frontier.go(-1)});await p.waitForTimeout(1200);await p.evaluate(()=>Salas.open('w_medusa'));await p.waitForSelector('#sl-solo:enabled');await p.click('#sl-solo');await p.waitForFunction(()=>Salas.active())
  await p.evaluate(()=>{const m=Salas.boss();place(p,m.gx-2,m.gy);path=[];pick(m,true);window.__vi={};setInterval(()=>{for(const b of document.querySelectorAll('#rp-males .rp-mal'))__vi[b.dataset.mal]=b.getAttribute('aria-label')},100)})
  const quero=['chao','lento','pedra','veneno'],vi={};for(let i=0;i<450&&!quero.every(k=>vi[k]);i++){await p.waitForTimeout(200);Object.assign(vi,await p.evaluate(()=>__vi));if(FOTO&&(await ids()).length>1&&!vi.f){vi.f=1;await foto('medusa')}}
  console.log("na luta com a Medusa:",vi,await p.evaluate(()=>[p.dead,Salas.active(),Salas.boss()?.hp,p.gx-Salas.boss()?.gx]));assert(quero.every(k=>vi[k]),'faltou '+quero.filter(k=>!vi[k]));assert(/^Poça de veneno\. −[\d.]+ de vida a cada 0,7 s$/.test(vi.chao),vi.chao)
 }
 // A wiki conta o efeito, a chance de cada grau e o que segura; quem não causa não mostra nada.
 const wiki=await p.evaluate(()=>{const t=id=>{RPWiki.abrir({mob:id});return document.querySelector('#rp-wiki .wk-male')?.innerText||''};return {medusa:t('w_medusa'),satiro:t('w_satyr'),ciclope:t('w_cyclops')}});await p.waitForTimeout(400);await foto('wiki')
 assert(/Quebra de armadura[\s\S]*Resistência física[\s\S]*Comum\s*6%[\s\S]*Premier\s*35%/.test(wiki.ciclope),wiki.ciclope);assert.equal(wiki.satiro,'');assert(/Veneno[\s\S]*Chefe\s*40%/.test(wiki.medusa),wiki.medusa)
 assert.deepEqual(j.erros,[]);console.log('Efeitos negativos OK')
}finally{await j.fechar()}process.exit(0)})().catch(e=>{console.error(e);process.exit(1)})
