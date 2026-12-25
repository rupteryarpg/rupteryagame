// Rupterya no computador (pedido do dono, 25/12/2026): o jogo do site numa janela própria, que continua desenhando e jogando quando fica atrás de
// outra janela ou é minimizada, para a live e a gravação não congelarem. Não guarda cópia do jogo: abre o endereço oficial, sempre na última versão.
'use strict'
const {app,BrowserWindow,Menu,Tray,shell,screen,powerSaveBlocker,nativeImage,session}=require('electron'),fs=require('fs'),path=require('path')
const JOGO=process.env.RUPTERYA_URL||'https://rupteryagame.vercel.app/',CASA=new URL(JOGO).origin
const ICONE=path.join(__dirname,process.platform==='win32'?'icone.ico':'icone.png'),FALHOU=path.join(__dirname,'sem-conexao.html')
const TAMANHOS=[[1280,720],[1600,900],[1920,1080]]

// O navegador para de desenhar a janela coberta. Aqui não: é o motivo de o programa existir.
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows')
app.commandLine.appendSwitch('disable-renderer-backgrounding')
app.commandLine.appendSwitch('disable-background-timer-throttling')
app.commandLine.appendSwitch('disable-features','CalculateNativeWinOcclusion')

const ARQ=()=>path.join(app.getPath('userData'),'janela.json')
let janela,bandeja,cfg={w:1280,h:720,live:true},fora=null,bom=null,saindo=false
const le=()=>{try{cfg={...cfg,...JSON.parse(fs.readFileSync(ARQ(),'utf8'))}}catch{}}
const grava=()=>{try{fs.writeFileSync(ARQ(),JSON.stringify(cfg))}catch{}}

// Lugar guardado que não cabe mais em nenhum monitor (tirou o segundo monitor) volta para o meio da tela.
const cabe=b=>screen.getAllDisplays().some(({workArea:a})=>b.x<a.x+a.width-80&&b.x+b.width>a.x+80&&b.y>=a.y-20&&b.y<a.y+a.height-80)

// Modo live: janela minimizada não é filmada pelo OBS. Por isso o botão de minimizar leva a janela inteira para baixo de todos os monitores: some da
// tela, continua viva e o OBS segue vendo. Clicar no Rupterya da barra de tarefas (ou no ícone perto do relógio) traz de volta ao mesmo lugar.
// O lugar de voltar é o último em que ela esteve à vista (`bom`): minimizada, a janela responde uma posição que não vale.
function guarda(){if(!janela||fora||janela.isMinimized())return;const cheia=janela.isFullScreen(),max=janela.isMaximized();bom={b:cheia||max?bom?.b||janela.getNormalBounds():janela.getBounds(),cheia,max}}
function esconde(){
 if(!cfg.live||fora||!janela||!bom)return
 fora={...bom,em:Date.now()}
 setTimeout(()=>{
  if(!fora||!janela)return
  janela.restore();if(janela.isFullScreen())janela.setFullScreen(false);if(janela.isMaximized())janela.unmaximize()
  const baixo=Math.max(...screen.getAllDisplays().map(d=>d.bounds.y+d.bounds.height));janela.setBounds({...fora.b,y:baixo+200});janela.blur();fora.em=Date.now()
 },60)
}
function traz(){
 if(!janela)return
 if(janela.isMinimized())janela.restore()
 if(fora){const f=fora;fora=null;const b=cabe(f.b)?f.b:null;janela.show();if(b)janela.setBounds(b);else janela.center();if(f.max)janela.maximize();if(f.cheia)janela.setFullScreen(true)}
 janela.show();janela.focus()
}
const tamanho=(w,h)=>{traz();if(janela.isFullScreen())janela.setFullScreen(false);if(janela.isMaximized())janela.unmaximize();janela.setContentSize(w,h);janela.center();lembra()}
const cheia=()=>{traz();janela.setFullScreen(!janela.isFullScreen())}
let espera;function lembra(){clearTimeout(espera);espera=setTimeout(()=>{if(!janela||fora||janela.isMinimized()||janela.isFullScreen()||janela.isMaximized())return;const [w,h]=janela.getContentSize(),[x,y]=janela.getPosition();Object.assign(cfg,{w,h,x,y});grava()},400)}

function menu(){
 const t=TAMANHOS.map(([w,h])=>({label:`${w} × ${h}`,click:()=>tamanho(w,h)}))
 bandeja.setContextMenu(Menu.buildFromTemplate([{label:'Mostrar o jogo',click:traz},{label:'Tamanho da janela',submenu:t},{label:'Tela cheia (F11)',click:cheia},{type:'separator'},
  {label:'Modo live: ao minimizar, o jogo continua na gravação',type:'checkbox',checked:cfg.live,click:i=>{cfg.live=i.checked;grava();if(!cfg.live)traz()}},
  {label:'Recarregar o jogo (F5)',click:()=>{traz();janela.loadURL(JOGO)}},{type:'separator'},{label:'Sair',click:()=>{saindo=true;app.quit()}}]))
}

function abre(){
 janela=new BrowserWindow({width:cfg.w,height:cfg.h,useContentSize:true,minWidth:640,minHeight:400,...(cfg.x!==undefined&&cabe({x:cfg.x,y:cfg.y,width:cfg.w,height:cfg.h})?{x:cfg.x,y:cfg.y}:{}),
  title:'Rupterya',icon:ICONE,backgroundColor:'#0b0d14',autoHideMenuBar:true,show:false,
  webPreferences:{backgroundThrottling:false,contextIsolation:true,sandbox:true,nodeIntegration:false,spellcheck:false}})
 janela.setMenu(null);const mostra=()=>{if(janela&&!janela.isVisible()&&!fora){janela.show();guarda()}};janela.once('ready-to-show',mostra);setTimeout(mostra,5000) // internet lenta não deixa a pessoa sem janela
 const w=janela.webContents
 // Só o jogo abre aqui dentro. Qualquer outro endereço vai para o navegador da pessoa.
 const la=u=>{try{if(new URL(u).protocol==='https:')shell.openExternal(u)}catch{}}
 w.setWindowOpenHandler(({url})=>{la(url);return {action:'deny'}})
 w.on('will-navigate',(e,u)=>{let o='';try{o=new URL(u).origin}catch{};if(o!==CASA){e.preventDefault();la(u)}})
 w.on('did-fail-load',(e,cod,txt,url,principal)=>{if(principal&&cod!==-3)janela.loadFile(FALHOU,{query:{jogo:JOGO}})})
 w.on('render-process-gone',()=>{if(!saindo)janela.loadURL(JOGO)}) // a página caiu no meio da caçada: abre de novo sozinha
 w.on('before-input-event',(e,i)=>{if(i.type!=='keyDown')return;if(i.key==='F11'||i.key==='Enter'&&i.alt){e.preventDefault();cheia()}else if(i.key==='F5'){e.preventDefault();janela.loadURL(JOGO)}})
 janela.on('page-title-updated',e=>e.preventDefault())   // o nome não muda: o OBS acha a janela por ele
 janela.on('minimize',esconde);janela.on('focus',()=>{if(fora&&Date.now()-fora.em>400)traz()})
 for(const e of ['resize','move'])janela.on(e,()=>{guarda();lembra()});for(const e of ['maximize','unmaximize','enter-full-screen','leave-full-screen'])janela.on(e,guarda);janela.on('closed',()=>{janela=null})
 janela.loadURL(JOGO)
}

if(!app.requestSingleInstanceLock())app.quit()
else{
 app.on('second-instance',traz);app.setAppUserModelId('com.rupterya.jogo')
 app.whenReady().then(()=>{
  le();session.defaultSession.setPermissionRequestHandler((w,p,ok)=>ok(p==='fullscreen'||p==='pointerLock'||p==='clipboard-sanitized-write'))
  powerSaveBlocker.start('prevent-app-suspension') // o computador não dorme no meio do farm; a tela pode apagar
  abre();bandeja=new Tray(process.platform==='win32'?ICONE:nativeImage.createFromPath(ICONE).resize({width:22}));bandeja.setToolTip('Rupterya');bandeja.on('click',traz);menu()
 })
 app.on('window-all-closed',()=>app.quit())
}
if(process.env.RUPTERYA_TESTE)global.prova={esconde,traz,get janela(){return janela},get fora(){return fora}}
