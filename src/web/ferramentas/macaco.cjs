// Joga ao acaso e procura erro: anda, bate, usa golpe e poção, abre janela, toca no que estiver à vista, viaja e volta. A mesma semente repete a mesma partida.
// node ferramentas/macaco.cjs [classe=glad] [LxA=1280x720] [segundos=60] [semente=1]   ·   monte antes (node build.cjs)
'use strict'
const {iniciar}=require('../servidor/teste/jogo.cjs'),[,,classe='glad',T='1280x720',S='60',N='1']=process.argv,[W,H]=T.split('x').map(Number),cel=Math.min(W,H)<600&&W<900
let g=+N*7919+13;const r=()=>(g=(g*1103515245+12345)%2147483648)/2147483648,um=l=>l[Math.floor(r()*l.length)],espera=ms=>new Promise(ok=>setTimeout(ok,ms))
const NUNCA=/sair|logout|excluir|apagar|trocar de personagem|tela cheia|reportar|lobby/i
;(async()=>{const j=await iniciar({tela:{width:W,height:H,...(cel?{celular:true}:{})}}),p=j.pagina,feito={};p.setDefaultTimeout(4000);let fim=0
 const conta=n=>{feito[n]=(feito[n]||0)+1}
 try{
  await j.entrar(p,classe,'Macaco');await j.banco.sql(`update rp_pixel_private.world_accounts set data=jsonb_set(data,array['characters',$1::text],(data->'characters'->$1::text)||'{"level":30,"gold":50000}'),rev=rev+1 where user_id=$2`,[classe,j.contas[0].id]);await espera(2500)
  fim=Date.now()+S*1000
  while(Date.now()<fim){const k=r()
   try{
    if(k<.24){conta('anda');const t=um(['w','a','s','d']);await p.keyboard.down(t);await espera(150+r()*500);await p.keyboard.up(t)}
    else if(k<.40){conta('golpe');await p.keyboard.press(um(['q','e','r','f','1','2',' ','Tab']))}
    else if(k<.48){conta('mapa');await p.evaluate(x=>{const m=cv.getBoundingClientRect();for(const t of ['pointerdown','pointerup','click'])document.elementFromPoint(m.left+m.width*x[0],m.top+m.height*x[1])?.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,clientX:m.left+m.width*x[0],clientY:m.top+m.height*x[1]}))},[r(),r()])}
    else if(k<.80){const b=await p.evaluate(([x,nunca])=>{const re=new RegExp(nunca,'i'),l=[...document.querySelectorAll('button,[role=button],summary,select')].filter(b=>{const q=b.getBoundingClientRect();if(q.width<8||q.height<8||q.top<0||q.left<0||q.bottom>innerHeight||q.right>innerWidth||b.disabled)return false;const e=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);return e&&(b===e||b.contains(e))&&!re.test((b.id+' '+b.title+' '+b.textContent+' '+(b.getAttribute('aria-label')||'')))});const b=l[Math.floor(x*l.length)];if(!b)return null;const q=b.getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2,(b.id||b.textContent.trim()).slice(0,24)]},[r(),NUNCA.source]);if(b){conta('toca');await (cel?p.touchscreen.tap(b[0],b[1]):p.mouse.click(b[0],b[1]))}}
    else if(k<.86){conta('viaja');await p.evaluate(x=>{const l=Frontier.special.filter(z=>z&&z.spawns?.length&&!z.room);p.batalhaEm=null;Frontier.go(x<.35?0:l[Math.floor(x*l.length)].id)},r())}
    else if(k<.92){conta('auto');await p.evaluate(()=>RHUNT.farm().on?RHUNT.desligar():RHUNT.ligar())}
    else if(k<.96){conta('fecha');await p.keyboard.press('Escape');await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()))}
    else{conta('quest');await p.evaluate(x=>RPQuests.abrir(x<.5?undefined:RPQuests.G.lista[Math.floor(x*RPQuests.G.lista.length)].id),r()).catch(()=>{})}
    if(await p.evaluate(()=>!!window.p?.dead||typeof p!=='undefined'&&p?.dead).catch(()=>false)){conta('morreu');await p.evaluate(()=>[...document.querySelectorAll('button')].find(b=>/renascer|voltar/i.test(b.textContent)&&b.offsetParent)?.click())}
   }catch(e){if(/closed|crash/i.test(String(e)))throw e;conta('passou')}
   await espera(60)}
  const vivo=await p.evaluate(()=>({quadro:typeof worldTime==='number'&&worldTime,online:!!window.RPWorld?.live?.(),lugar:Frontier.huntAt(p)?.name}))
  await espera(400);const d=await p.evaluate(t=>worldTime-t,vivo.quadro),erros=[...new Set(j.erros.map(String))]
  console.log(`${classe} ${T} semente ${N} · ${JSON.stringify(feito)} · ${vivo.lugar} · ${vivo.online?'online':'FORA DO AR'} · ${d>0?'jogo andando':'JOGO PARADO'} · ${erros.length?'ERROS '+JSON.stringify(erros.slice(0,4)).slice(0,900):'sem erro'}`)
 }catch(e){console.log('FALHOU',classe,T,N,String(e.stack||e).slice(0,400),JSON.stringify(j.erros).slice(0,300))}
 await j.fechar();process.exit()})()
