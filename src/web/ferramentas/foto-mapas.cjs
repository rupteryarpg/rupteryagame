// Fotos do jogo de verdade, com HUD e monstros, em cada trecho das caçadas.
// node ferramentas/foto-mapas.cjs <pc|deitado|pe> <ids das caçadas, com vírgula> [colunas=12,32,52]   -> $OUT/<tela>-<mapa><trecho>-<coluna>.png
// ids: 11 Morvane · 14 Esgotos · 12 Sylvaren · 19 Cnossos · 2 Altheon · 17 Átrio · 4 Nerethis · 3 Éter · 15 Harpias · 5 Muralhas · 16 Coroa · 6 Vorgath
const {iniciar}=require('../servidor/teste/jogo.cjs'),fs=require('fs'),OUT=(process.env.OUT||require('path').join(require('os').tmpdir(),'fotos-rupterya'))+'/'
;(async()=>{const m=process.argv[2]||'pc',ids=process.argv[3].split(',').map(Number),xs=(process.argv[4]||'12,32,52').split(',').map(Number)
 fs.mkdirSync(OUT,{recursive:true})
 const j=await iniciar({tela:{pc:{width:1280,height:720},deitado:{width:844,height:390,celular:true},pe:{width:390,height:844,celular:true}}[m]}),p=j.pagina;try{
 await j.entrar(p,'glad','Ver');await p.waitForTimeout(1500);await p.evaluate(()=>{window.damagePlayer=damagePlayer=()=>{}})
 for(const i of ids){await p.evaluate(i=>{window.p&&0;p.maxhp=p.hp=1e5;Frontier.go(i)},i);await p.waitForTimeout(3500)
  const L=await p.evaluate(()=>{const z=Frontier.huntAt(p);return {k:z.key,f:Lateral.zonas[z.key].faixas.map(f=>[f.y0??f[0],f.cena??f[1]])}}).catch(e=>({erro:String(e).slice(0,200)}))
  if(L.erro){console.log(i,L.erro);continue}
  for(const [n,[y0,cena]] of L.f.entries())for(const x of xs){await j.por(p,x,i*64+y0+2);await p.waitForTimeout(1300)
   const r=await p.evaluate(()=>{const z=Frontier.huntAt(p),v=viewport,f=Lateral.faixa(z,p),t=monsters.filter(m=>!m.dead&&Lateral.faixa(z,m)===f);return {trecho:t.length,tela:t.filter(m=>Math.abs(m.x-(camera.x+v.width/2))<v.width/2+16).length,tipos:[...new Set(t.map(m=>m.cfg.name))].join(', ')}})
   await p.screenshot({path:`${OUT}${m}-${L.k}${n+1}-${x}.png`});if(x===xs[0])console.log(L.k,n+1,cena,JSON.stringify(r))}}
 console.log('erros',JSON.stringify(j.erros).slice(0,500))
}catch(e){console.log('erro',String(e).slice(0,400))}finally{await j.fechar();process.exit(0)}})()
