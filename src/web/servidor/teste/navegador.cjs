// Abre o jogo montado em dist/ num Chromium. Nenhum pedido sai da máquina: o que iria ao Supabase cai em `responder`.
'use strict'
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const DIST=path.join(__dirname,'..','..','dist')
const TIPOS={html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp',png:'image/png',svg:'image/svg+xml',ttf:'font/ttf',mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg'}
async function abrir({responder,tela={width:1280,height:720},preparar}={}){
 const {chromium}=require('playwright')
 const site=http.createServer((q,r)=>{
  const nome=decodeURIComponent(q.url.split('?')[0]),arquivo=path.join(DIST,nome.endsWith('/')?nome+'index.html':nome)
  if(!arquivo.startsWith(DIST)||!fs.existsSync(arquivo)){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':TIPOS[arquivo.split('.').pop()]||'application/octet-stream'});fs.createReadStream(arquivo).pipe(r)
 })
 await new Promise(ok=>site.listen(0,'127.0.0.1',ok))
 const url='http://127.0.0.1:'+site.address().port+'/'
 const navegador=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--host-resolver-rules=MAP *.supabase.co 127.0.0.1:9']})
 const erros=[]
 async function aba(quem){
  const contexto=await navegador.newContext({locale:tela.lingua||process.env.LINGUA||'pt-BR',viewport:{width:tela.width,height:tela.height},...(tela.celular?{hasTouch:true,isMobile:true,deviceScaleFactor:tela.escala||2.6}:{})})
  if(preparar)await preparar(contexto) // antes de abrir a página (canais de WebSocket em duo.cjs)
  const pagina=await contexto.newPage()
  pagina.on('pageerror',e=>erros.push(e.message+'\n'+(e.stack||'').slice(0,300)))
  pagina.on('console',m=>{if(m.type()==='error'&&/Quadro ignorado/.test(m.text()))erros.push(m.text())})
  await pagina.route(/^https?:/,async r=>{
   const req=r.request(),u=new URL(req.url())
   if(u.hostname==='127.0.0.1')return r.continue()
   if(!responder||!u.hostname.endsWith('.supabase.co'))return r.abort()
   try{const {status=200,json}=await responder(u.pathname+u.search,req.postDataJSON()||{},quem);return await r.fulfill(json===undefined?{status:204}:{status,json})}
   catch(e){if(!/closed|handled/i.test(e.message))erros.push('responder: '+e.message);return r.abort().catch(()=>{})}
  })
  // Endereço que as regras de segurança da página (CSP) barram: no jogo publicado ele não funcionaria.
  await pagina.addInitScript(()=>addEventListener('securitypolicyviolation',e=>console.error('Quadro ignorado: CSP barrou '+e.blockedURI)))
  await pagina.goto(url,{timeout:60000})
  await pagina.waitForSelector('#gate-submit:enabled',{state:'attached',timeout:60000})
  return pagina
 }
 return {pagina:await aba(0),aba,erros,url,fechar:async()=>{await navegador.close();site.close()}}
}
module.exports={abrir}
