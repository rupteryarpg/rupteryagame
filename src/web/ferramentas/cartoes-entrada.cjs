// As três imagens da página "Sobre o jogo" (entrada.html), tiradas do jogo de verdade: a casa, uma caçada e uma sala de chefe.
// Uso, em src/web: CHROMIUM_PATH=... node ferramentas/cartoes-entrada.cjs [prova.png]   grava cartoes-entrada.css
// Cada linha: onde é, coluna do herói e linha dentro do andar. Rode de novo quando um desses cenários mudar.
'use strict'
const fs=require('node:fs'),path=require('node:path'),{iniciar}=require('../servidor/teste/jogo.cjs')
const CENAS=[{casa:1,x:30},{caca:6,x:40,y:34},{chefe:'w_dragon',x:27}],W=256,H=144
;(async()=>{const j=await iniciar({tela:{width:1280,height:720}}),p=j.pagina;let sai=1;try{
 await j.entrar(p,'glad','Heitor');await p.waitForTimeout(1500)
 await j.banco.sql(`update rp_pixel_private.cat_config set valor=valor||'{"sempre":true}' where chave='salas'`)
 await p.evaluate(()=>{window.damagePlayer=damagePlayer=()=>{};const P=CanvasRenderingContext2D.prototype;P.fillText=P.strokeText=()=>{}})
 const fotos=[]
 for(const c of CENAS){
  if(c.casa){await p.evaluate(()=>irParaCasa?.());await p.waitForTimeout(3000);await p.evaluate(x=>place(p,x,Math.round(p.gy)),c.x)}
  else if(c.caca){await p.evaluate(i=>{p.maxhp=p.hp=1e5;Frontier.go(i)},c.caca);await p.waitForTimeout(3500);await j.por(p,c.x,c.caca*64+c.y)}
  else{await p.evaluate(async id=>{Salas.open();await new Promise(r=>setTimeout(r,900));document.querySelectorAll('#sl-list button')[Object.keys(RPEcosDados).indexOf(id)].click();await new Promise(r=>setTimeout(r,300));document.querySelector('#sl-solo').click()},c.chefe)
   await p.waitForTimeout(3500);await p.evaluate(x=>{const b=Frontier.huntAt(p).base,m=Salas.boss();place(p,x,b+25);place(m,x+6,b+24)},c.x)}
  await p.waitForTimeout(1600)
  fotos.push(await p.evaluate(([W,H])=>{const o=document.createElement('canvas');o.width=W;o.height=H;const g=o.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(cv,0,0,W,H);return {webp:o.toDataURL('image/webp',.88),png:o.toDataURL('image/png')}},[W,H]))
 }
 fs.writeFileSync(path.join(__dirname,'..','cartoes-entrada.css'),'/* Gerado por ferramentas/cartoes-entrada.cjs. Não editar à mão. */\n'+fotos.map((f,n)=>`#rp-cover .gate-journey article:nth-child(${n+1}) i{background-image:url(${f.webp})}`).join('\n')+'\n')
 if(process.argv[2])fotos.forEach((f,n)=>fs.writeFileSync(process.argv[2].replace(/(\.png)?$/,'-'+(n+1)+'.png'),Buffer.from(f.png.split(',')[1],'base64')))
 console.log(fotos.length,'cartões ·',Math.round(fotos.reduce((s,f)=>s+f.webp.length,0)*.75/1024)+' KB · erros',JSON.stringify(j.erros).slice(0,300));sai=0
}catch(e){console.error(String(e).slice(0,500))}finally{await j.fechar();process.exit(sai)}})()
