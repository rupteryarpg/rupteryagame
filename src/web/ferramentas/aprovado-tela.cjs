// Mede as janelas e os textos do jogo no ar: tamanho de letra, botões, cores, comprimento das frases. É a parte de tela da régua do que já foi aprovado.
//   RAIZ=<cópia do jogo> node ferramentas/aprovado-tela.cjs saida.json [so=<nome da janela>[,<outra>...]]
// RAIZ: pasta src/web com o jogo já montado (padrão: esta). Quem compara é aprovado.py.
'use strict'
const path=require('path'),fs=require('fs'),RAIZ=process.env.RAIZ||path.join(__dirname,'..'),{iniciar}=require(path.join(RAIZ,'servidor/teste/jogo.cjs'))
const [,,saida,so='']=process.argv,SO=so.replace('so=','')?so.replace('so=','').split(','):null
const TELAS={pc:{width:1280,height:720},pe:{width:390,height:844,celular:true},deitado:{width:844,height:390,celular:true}}
// nome · como abre · o que aparece. As que uma versão não tem ficam de fora.
const JANELAS=[['ferreiro',()=>Frontier.trade('w_blacksmith'),'#vt>section'],['alquimista',()=>Frontier.trade('w_alchemist'),'#vt>section'],['encantadora',()=>RPOficios.abrir('encanto'),'dialog[open],.of-janela,#rp-oficio'],
 ['casa de caça',()=>showGuide(),'#rp-guide,dialog[open],[role=dialog]'],['mercado',()=>RPMercado.abre(),'#rp-mercado'],['inventário',()=>Armory.open('bag',''),'dialog[open],[role=dialog]'],['quests',()=>RPQuests.abrir('q001'),'#rp-quests'],['quest longa',()=>RPQuests.abrir('q005'),'#rp-quests'],
 ['vender',()=>{RPVender.abrir('w_blacksmith');for(const b of document.querySelectorAll('.lt-atalho'))b.click()},'#kt-encanto'],['bolsa trancada',()=>RPTrancada.abrir(),'#kt-encanto'],
 ['pergunta da venda',()=>{RPVender.abrir('w_blacksmith');for(const b of document.querySelectorAll('.lt-atalho'))b.click();document.querySelector('.lt-vende').click()},'.rp-cadeado-win'],['loja',()=>RPLoja.abrir('w_blacksmith'),'#kt-encanto'],['depot',()=>RPDepot.abrir(),'#kt-encanto']]
// Peças para as janelas que mostram a mochila e a bolsa trancada.
const PECAS="select id from rp_pixel_private.cat_itens where base=id and kit and not eco and fonte is null and slot in('weapon','chest','boots','ring','helmet') and nivel<=60 and raridade"
const menu=['Chefes','Guilda','Ranking','GvG','Wiki']
const mede=(raizes,vw,vh)=>{
 const vis=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>2&&r.height>2&&c.visibility!=='hidden'&&c.display!=='none'&&+c.opacity>.05}
 const jan=[...document.querySelectorAll(raizes)].filter(vis).sort((a,b)=>b.getBoundingClientRect().width*b.getBoundingClientRect().height-a.getBoundingClientRect().width*a.getBoundingClientRect().height)[0]
 if(!jan)return null
 const r=jan.getBoundingClientRect(),textos=[],fontes={},cores={},cortados=[];const w=document.createTreeWalker(jan,NodeFilter.SHOW_TEXT)
 while(w.nextNode()){const n=w.currentNode,s=n.nodeValue.replace(/\s+/g,' ').trim(),e=n.parentElement;if(s.length<2||!e||!vis(e)||e.closest('option'))continue
  const c=getComputedStyle(e),t=parseFloat(c.fontSize),g=document.createRange();g.selectNodeContents(n);const q=g.getBoundingClientRect();if(!q.width)continue
  const linhas=Math.max(1,Math.round(q.height/(parseFloat(c.lineHeight)||t*1.25)));fontes[c.fontFamily.split(',')[0].replace(/["']/g,'')]=1;cores[c.color]=(cores[c.color]||0)+1
  if(e.scrollWidth>e.clientWidth+2&&c.overflow!=='visible'&&c.textOverflow!=='ellipsis')cortados.push(s.slice(0,40))
  textos.push({s,t,linhas,botao:!!e.closest('button')})}
 // s: a linha mais comprida escrita no botão. Um item de lista tem duas ou três linhas curtas, e é cada uma que precisa caber.
 const linha=b=>{const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);let m=0;while(w.nextNode())m=Math.max(m,w.currentNode.nodeValue.trim().length);return m}
 const botoes=[...jan.querySelectorAll('button')].filter(vis).map(b=>{const q=b.getBoundingClientRect();return {w:Math.round(q.width),h:Math.round(q.height),s:linha(b)}}).filter(b=>b.s>1)
 // O botão da ação principal tem de estar à vista sem rolar.
 const escondidos=[...jan.querySelectorAll('.gd-ok,.of-acao')].filter(vis).filter(b=>{const q=b.getBoundingClientRect(),e=document.elementFromPoint(q.left+q.width/2,q.top+q.height/2);return !e||!b.contains(e)&&!e.contains(b)}).map(b=>b.textContent.trim().slice(0,40))
 return {larg:+(r.width/vw).toFixed(2),alt:+(r.height/vh).toFixed(2),fora:r.left<-1||r.top<-1||r.right>vw+1||r.bottom>vh+1,textos,fontes:Object.keys(fontes),cores:Object.keys(cores).length,botoes,cortados,escondidos}
}
;(async()=>{const tudo={}
 for(const [tela,t] of Object.entries(TELAS)){const j=await iniciar({tela:t}),p=j.pagina;p.setDefaultTimeout(8000);await j.entrar(p,'glad','Medida')
  await j.banco.sql(`update rp_pixel_private.world_accounts set data=jsonb_set(data,'{characters,glad}',(data->'characters'->'glad')||'{"level":60,"gold":52000}'),rev=rev+1 where user_id=$1`,[j.contas[0].id]);await p.waitForTimeout(2600)
  if(SO?.some(n=>/vender|venda|trancada|loja|depot/.test(n))){const [m,v]=[(await j.banco.sql(PECAS+'<3 order by md5(id) limit 12')).map(x=>x.id),(await j.banco.sql(PECAS+'>2 order by md5(id) limit 9')).map(x=>x.id)]
   await j.banco.sql(`update rp_pixel_private.world_accounts set data=jsonb_set(data,'{characters,glad,bag}',$2::jsonb),rev=rev+1 where user_id=$1`,[j.contas[0].id,JSON.stringify([...m,...Array(40).fill('ferro-ritual'),...Array(7).fill('gosma-de-ossyr')])]);await j.banco.sql(`insert into rp_pixel_private.deposito(user_id,trancados) values($1,$2) on conflict(user_id) do update set trancados=excluded.trancados`,[j.contas[0].id,JSON.stringify(v.map(x=>[x,null,1,null]))]);await p.waitForTimeout(1200)}
  const fecha=async()=>{for(let i=0;i<3;i++)await p.keyboard.press('Escape');await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());document.querySelector('#vt-close')?.click()}).catch(()=>{});await p.waitForTimeout(250)}
  const guarda=async(nome,sel)=>{await p.waitForTimeout(900);const m=await p.evaluate(({f,a})=>eval('('+f+')')(...a),{f:mede.toString(),a:[sel,t.width,t.height]});if(m&&m.textos.length>2){(tudo[nome]??={})[tela]=m}await fecha()}
  for(const [nome,abre,sel] of JANELAS){if(SO&&!SO.includes(nome))continue;try{await p.evaluate(abre)}catch{continue}await guarda(nome,sel)}
  if(!SO)for(const nome of menu){const foi=await p.evaluate(n=>{const b=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===n||b.title===n||b.getAttribute('aria-label')===n);b?.click();return !!b},nome);if(foi)await guarda(nome.toLowerCase(),'dialog[open],[role=dialog]:not([hidden]),#rp-bosses')}
  console.log(tela,Object.entries(tudo).filter(([,v])=>v[tela]).map(([k,v])=>k+' '+v[tela].larg+'×'+v[tela].alt+' '+v[tela].textos.length+'t').join(' · '),JSON.stringify(j.erros).slice(0,200));await j.fechar()}
 fs.writeFileSync(saida,JSON.stringify(tudo));process.exit(0)})().catch(e=>{console.log('FALHOU',String(e.stack||e).slice(0,600));process.exit(1)})
