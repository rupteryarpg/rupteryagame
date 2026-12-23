// Confere a regra dos números jogando de verdade com cada classe (quatro habilidades, poções, cura, roubo de vida, regeneração e janelas):
// 1. dano, vida, mana e cura são inteiros na tela e por dentro (herói e monstros, a cada quadro);
// 2. chance e porcentagem podem ter decimal, com uma casa no máximo (3,5%), e as jóias mostram o valor que têm;
// 3. nenhum número de casas sem fim (3,4999999) em lugar nenhum. Lê o que o canvas escreve e o texto das janelas.
// node ferramentas/sem-decimais.cjs [classes] [segundos de luta=12] [nivel=45]      ·  JOGO=<pasta src/web de outra versão> para comparar
const {iniciar}=require((process.env.JOGO||require('path').join(__dirname,'..'))+'/servidor/teste/jogo.cjs')
const classes=(process.argv[2]||'glad,arch,viking,mage,clerig,monk').split(','),SEG=+(process.argv[3]||12),NIVEL=+(process.argv[4]||45)
// Decimais que podem ficar: ritmo e passo por segundo, tempo, distância, multiplicador de XP, ouro e drop, peso e chance.
const PODE=/ataques?\/s|por s$|ataques \/ s|SQMs?\/s|segundos?|recarga|dura|atordoa|lentid|provoca|XP ×|Ouro ×|Drop ×|XP:|chance|peso|kg|versão|\d s\b|sqm/i
;(async()=>{let ruins=0;for(const classe of classes){const j=await iniciar({}),p=j.pagina,eu=()=>j.contas[0].id;p.setDefaultTimeout(20000);try{
 await j.entrar(p,classe,'Conta')
 const eq=await p.evaluate(L=>{const c=classes.find(c=>c.id===p.c.id),eq={};p.level=L;for(const s of Object.keys(Armory.slots)){if(['bag','loot','extra'].includes(s))continue;const l=rupteryaRPG.items.filter(i=>i.slot===s&&i.minLevel<=L&&i.rank<=2&&!i.premium&&!i.dropSource&&(!i.allowed||i.allowed.includes(c.id))).sort((a,b)=>b.level-a.level||b.rank-a.rank);if(l.length)eq[s]=l[0].id}rupteryaRPG.stats();rupteryaRPG.restore({equipment:eq,bag:[]});return Object.fromEntries(Object.entries(rupteryaRPG.equipment()).filter(([,v])=>v))},NIVEL)
 const bolsa=await p.evaluate(()=>['vida','mana'].flatMap(t=>POCOES[t].filter(i=>i!=='pocoes').flatMap(i=>[i,i,i,i])))
 await j.banco.sql(`update rp_pixel_private.world_accounts set data=jsonb_set(data,array['characters',$2],(data->'characters'->$2)||$1::jsonb),rev=rev+1 where user_id=$3`,[JSON.stringify({level:NIVEL,xp:0,pots:100,equipment:{...eq,bag:'mochila-de-couro'},bag:bolsa,gold:5000}),classe,eu()])
 await p.evaluate(()=>document.querySelector('#rp-logout').click());await p.waitForSelector('body[data-cover]');await j.entrar(p,classe);await p.waitForFunction(L=>p.level===L,NIVEL)
 await p.evaluate(fonte=>{const PODE=new RegExp(fonte,'i');window.__dec=new Map()
  const nota=(onde,t)=>{t=String(t).replace(/\s+/g,' ').trim();const m=t.replace(/\d+[.,]\d\s?%/g,'%').match(/\d+(?:[.,]\d+)+(?:e-?\d+)?|\d+e-\d+/g),semFim=/\d[.,]\d{4,}/.test(t)||/[.,]\d{2,}\s?%/.test(t);if(!m||!m.some(x=>!/^\d{1,3}(\.\d{3})+$/.test(x))||!semFim&&PODE.test(t))return;const k=onde+' '+t.replace(/\d+/g,'#').slice(0,90);if(!__dec.has(k))__dec.set(k,onde+': '+t.slice(0,150))}
  for(const f of ['fillText','strokeText']){const a=CanvasRenderingContext2D.prototype[f];CanvasRenderingContext2D.prototype[f]=function(t,...r){nota('tela',t);return a.call(this,t,...r)}}
  window.__varre=()=>{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);for(let n;n=w.nextNode();){const e=n.parentElement;if(!e||e.closest('script,style,#rp-editor,#rp-seed,[hidden]')||!e.getClientRects().length)continue;const linha=e.closest('li,p,button,td,dd,small,span,b,strong,div')||e;nota('janela',linha.childElementCount<6?linha.textContent:n.data)}
   for(const e of document.querySelectorAll('[title],[aria-label]')){if(!e.getClientRects().length||e.closest('#rp-editor'))continue;nota('dica',e.title||'');nota('dica',e.getAttribute('aria-label')||'')}}
  setInterval(__varre,250)
  // Por dentro: vida e mana do herói e vida dos monstros, em todo quadro. Cada um aparece uma vez só no relatório.
  const dentro=(quem,v)=>{if(!Number.isInteger(v)&&!__dec.has(quem))__dec.set(quem,'por dentro: '+quem+' = '+v)};window.__quadros=0
  const olha=()=>{requestAnimationFrame(olha);if(!p)return;__quadros++;for(const k of ['hp','mp','maxhp','maxmp'])dentro('herói '+k,p[k]);for(const m of monsters){dentro(m.id+' vida',m.hp);dentro(m.id+' vida máxima',m.maxhp)}};olha()
  // Jóias: o texto traz o valor de verdade, com vírgula.
  for(const i of Armory.entries)if(i.joia){const g=RPJoias.ler(i.id),t=RPJoias.efeito(g,'ataque')+' '+RPJoias.efeito(g,'defesa'),v=String(g.v).replace('.',',')+'%';if(!t.includes(v))__dec.set(i.id,'jóia: '+i.id+' vale '+v+' e mostra '+t)}
 },PODE.source)
 await p.evaluate(()=>Frontier.go(4));await p.waitForTimeout(3000)
 const teclas=['q','e','r','f','1','2'],t0=Date.now();let n=0
 while(Date.now()-t0<SEG*1000){await p.evaluate(n=>{if(!p||p.dead){document.querySelector('#respawn')?.click();return}if(n%6===0)p.hp=Math.max(1,Math.round(p.maxhp*.41));if(n%6===3)p.mp=Math.round(p.maxmp*.6);if(p.rpg?.star)Object.assign(p.rpg.star,{leech:.035,life:3,mana:4});for(const k of 'qer')if(p.cd[k]>worldTime+1)p.cd[k]=worldTime;const m=monsters.filter(m=>!m.dead&&!m.passive&&mesmoTrecho(m,p)).sort((a,b)=>tileDistance(a,p)-tileDistance(b,p))[0];if(m){target=m;auto=true}},n);await p.keyboard.press(teclas[n++%teclas.length]);await p.waitForTimeout(320)}
 // janelas: cada botão visível do painel de ações e do topo que abre janela, os cartões das habilidades e a ficha de cada peça
 for(const f of [()=>document.querySelector('#rp-inv-toggle')?.click(),()=>document.querySelector('#kt-status')?.click(),()=>document.querySelector('#rp-hunt-toggle')?.click(),()=>Frontier.showGuide?.(19),()=>{document.querySelector('#ol-close')?.click();window.Salas?.open?.()},()=>window.closeWindow?.()]){await p.evaluate(f).catch(()=>{});await p.waitForTimeout(700);await p.evaluate(()=>__varre())}
 for(const k of ['space','q','e','r','f'])await p.hover('#sk-'+k,{force:true,timeout:1500}).then(()=>p.waitForTimeout(350)).then(()=>p.evaluate(()=>__varre())).catch(()=>{})
 for(const s of ['weapon','offhand','helmet','chest','ring','neck']){await p.evaluate(s=>{const e=document.querySelector(`#kt-gear [data-slot="${s}"],#kt-gear [data-cell="${s}"]`);e?.dispatchEvent(new PointerEvent('pointerenter',{bubbles:true}));e?.dispatchEvent(new PointerEvent('pointermove',{bubbles:true}));e?.dispatchEvent(new MouseEvent('mouseover',{bubbles:true}))},s).catch(()=>{});await p.waitForTimeout(250);await p.evaluate(()=>__varre())}
 const l=await p.evaluate(()=>[...__dec.values()]);ruins+=l.length;console.log('== '+classe+': '+(l.length?l.length+' fora da regra':'dentro da regra')+' · '+await p.evaluate(()=>__quadros)+' quadros');for(const t of l)console.log('   '+t);if(j.erros.length)console.log('   erros',JSON.stringify(j.erros).slice(0,300))
}catch(e){console.log(classe,'erro',String(e.message||e).slice(0,300))}finally{await j.fechar()}}
 console.log(ruins?ruins+' números fora da regra':'OK · dano, vida e mana inteiros na tela e por dentro; porcentagem com uma casa no máximo');process.exit(ruins?1:0)})()
