// Prova do launcher no Electron de verdade: xvfb-run -a sh -c 'openbox & sleep 1; <electron> --no-sandbox teste.cjs'
// Conta os quadros desenhados por segundo com a janela à vista, coberta por outra, escondida pelo modo live e de volta ao lugar.
'use strict'
const http=require('http'),{app,BrowserWindow}=require('electron'),os=require('os'),fs=require('fs'),path=require('path')
const PAG='<title>outro nome</title><canvas id=c></canvas><a id=fora href="https://example.com/">x</a><script>let n=0,x=c.getContext("2d");(function q(){n++;x.fillStyle=n%2?"#f00":"#00f";x.fillRect(0,0,300,150);requestAnimationFrame(q)})();window.t=0;setInterval(()=>t++,100)</script>'
const espera=ms=>new Promise(r=>setTimeout(r,ms)),s=http.createServer((q,r)=>{r.setHeader('content-type','text/html');r.end(PAG)})
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'rupterya-')))
s.listen(0,'127.0.0.1',()=>{process.env.RUPTERYA_URL='http://127.0.0.1:'+s.address().port+'/';process.env.RUPTERYA_TESTE='1';require('./principal.js');app.whenReady().then(prova).catch(e=>{console.log('FALHOU',e);app.exit(1)})})
async function prova(){
 await espera(2500);const P=global.prova,j=P.janela,w=j.webContents,ruim=[],ok=(c,t)=>{console.log(c?'ok ':'RUIM',t);if(!c)ruim.push(t)}
 const mede=async nome=>{const v=()=>w.executeJavaScript('[n,t,document.hidden]'),a=await v();await espera(3000);const b=await v(),q=Math.round((b[0]-a[0])/3),r=(b[1]-a[1])/3;ok(q>=25&&r>=8&&!b[2],`${nome}: ${q} quadros por segundo, ${r.toFixed(1)} batidas de relógio por segundo, escondida para a página: ${b[2]}`)}
 ok(j.getTitle()==='Rupterya','o nome da janela não muda com a página');await mede('à vista');const lugar=j.getBounds()
 const outra=new BrowserWindow({...lugar,width:lugar.width+40,height:lugar.height+40});outra.loadURL('about:blank');outra.show();outra.focus();await espera(800);await mede('coberta por outra janela')
 j.minimize();await espera(1200);ok(P.fora&&!j.isMinimized(),'minimizar vira modo live');ok(j.getBounds().y>=require('electron').screen.getPrimaryDisplay().bounds.height-60,'saiu da tela: y '+j.getBounds().y);await mede('modo live')
 P.traz();await espera(800);const v=j.getBounds();ok(Math.abs(v.x-lugar.x)<40&&Math.abs(v.y-lugar.y)<60&&v.width===lugar.width,'volta ao lugar: '+[v.x,v.y,v.width,v.height]+' (era '+[lugar.x,lugar.y,lugar.width,lugar.height]+')')
 j.minimize();await espera(1200);j.focus();await espera(900);ok(!P.fora&&Math.abs(j.getBounds().y-lugar.y)<60,'clicar nela na barra de tarefas também traz de volta')
 j.maximize();await espera(700);j.minimize();await espera(1200);P.traz();await espera(800);ok(j.isMaximized(),'maximizada volta maximizada');j.unmaximize();await espera(500)
 let saiu='';require('electron').shell.openExternal=u=>{saiu=u;return Promise.resolve()};await w.executeJavaScript('document.getElementById("fora").click()');await espera(700);ok(w.getURL().startsWith('http://127.0.0.1')&&saiu==='https://example.com/','outro site não abre dentro do jogo')
 console.log(ruim.length?'REPROVOU':'Launcher OK');app.exit(ruim.length?1:0)
}
