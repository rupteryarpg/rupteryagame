const el=k=>root.getElementById(k)
let last=0,bank=0,raf=0,rec=null,videoURL='',saved=null,finish=0,visible=false,loaded=false,profile=null
let wakeTimer=0
function paintLobby(){
 const p=profile
 if(!p)return
 el('me').textContent=p.name+' • '+classes[p.job][0]
 el('myGroup').textContent=p.guild+' • Nv. 100'
 const b=bonusUntil(p.guild)
 el('details').textContent=b>Date.now()?'Bênção ativa • +10% de dano e defesa até '+new Date(b).toLocaleString('pt-BR'):'Prévia • Bênção de 48 h só neste navegador'
 if(!loaded)return
 const c=el('hero').getContext('2d'),id=p.skin==='skel'&&p.job==='mage'?'skel':p.job
 c.imageSmoothingEnabled=false;c.clearRect(0,0,78,88)
 RPFull.draw(c,id,'idle',0,39,77,RPFull.kits[id].scale*1.28,!!RPFull.kits[id].mirror,portraits.get(id+'/idle'))
}
function selected(){
 if(profile.online)return
 profile.name=el('nick').value.trim()||'Pancada'
 profile.job=el('job').value;profile.guild=el('guild').value;profile.skin=profile.job
 paintLobby()
}
async function loadMedia(){
 const load=async src=>{const im=new Image();im.src=src;await im.decode();return im}
 const model=fetch(asset.model).then(r=>{if(!r.ok)throw Error('Modelo indisponível');return r.json()})
 await Promise.all([document.fonts.load('24px Jersey'),document.fonts.load('30px Jacquard'),
  ...Object.entries(asset.files).map(async([name,url])=>{imgs[name]=await load(url)}),
  ...Object.keys(classes).concat('skel').map(async id=>{
   const kit=RPFull.kits[id],a=kit.anims
   const keys=['idle','hurt','death',a.walk?'walk':'run',a.attack?'attack':'attack1']
   if(id==='clerig')keys.push('heal')
   for(const k of keys){
    const part=a[k];if(!part)throw Error('Falta pose '+id+' '+k)
    portraits.set(id+'/'+k,await load(part.src))
   }
  })
 ])
 asset.field=await model
 Vark.prepare();loaded=true;paintLobby()
}
function showLobby(){
 const a=el('actions')
 a.hidden=true;el('hall').hidden=false;el('frame').className=''
 visible=false;keys.clear();cancelAnimationFrame(raf)
 el('enter').textContent=loaded?'Entrar':'Preparando arena…'
 el('enter').disabled=!loaded
 el('classic').hidden=!profile.online
 el('pick').hidden=profile.online
 game=create(23,profile);game.mode='ready';anim=.2;stageClock=-1
 paintLobby()
 if(loaded){
  background()
  const c=el('portrait').getContext('2d')
  c.imageSmoothingEnabled=false;c.drawImage(layer,0,0)
 }
}
function close(){
 if(rec){endRecording();return}
 if(!el('review').hidden){return closePlayer()}
 if(visible&&game.mode!=='result'){showLobby();return}
 exit()
}
function exit(){
 visible=false;cancelAnimationFrame(raf);keys.clear();clearTimeout(wakeTimer)
 if(document.fullscreenElement===host||root.fullscreenElement)document.exitFullscreen().catch(()=>{})
 host.close();host.remove();game=null;profile=null
}
function mainPower(){const t=game.teams[0];power(t,t.heroes[0])}
function start(){
 if(!loaded||rec)return
 selected()
 if(profile.online&&!isSafe()){
  el('tip').textContent='Volte à cidade para entrar sem deixar seu herói em combate.'
  return
 }
 game=create(crypto.getRandomValues(new Uint32Array(1))[0],profile)
 imgs.glyph=RPCombat.glyph(profile.job,'q')
 visible=true;keys.clear();anim=0;stageClock=-1;bank=finish=0
 el('hall').hidden=true;el('actions').hidden=false
 for(let k of ['download','watch','retry'])el(k).hidden=true
 el('feedback').textContent=''
 el('frame').className='play';el('leave').textContent='Sair'
 el('enter').blur()
 screen.tabIndex=-1;screen.focus({preventScroll:true})
 draw()
 if(el('capture').checked)beginRecording()
 last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)
}
function loop(now){
 if(!visible)return
 const dt=clamp((now-last)/1000,0,.22)
 last=now;bank+=dt
 while(bank>=DT){bank-=DT;anim+=DT;tick()}
 draw()
 if(game.mode==='result'){
  finish+=dt
  if(finish>4&&rec)endRecording()
  if(!rec)finishUI()
 }
 raf=requestAnimationFrame(loop)
}
function finishUI(){
 if(el('frame').className==='ended')return
 el('frame').className='ended';el('retry').hidden=false
}
function wake(){
 if(!visible||game.mode==='result')return
 el('frame').classList.add('wake');clearTimeout(wakeTimer)
 wakeTimer=setTimeout(()=>el('frame').classList.remove('wake'),1900)
}
function beginRecording(){
 let stream
 try{
  if(!window.MediaRecorder||!screen.captureStream)throw Error('Gravador indisponível')
  const format=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4'].find(v=>MediaRecorder.isTypeSupported(v))
  if(!format)throw Error('Sem formato compatível')
  const chunks=[]
  stream=screen.captureStream(30)
  const file=new MediaRecorder(stream,{mimeType:format,videoBitsPerSecond:4500000})
  file.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
  file.onstop=()=>{
   stream.getTracks().forEach(t=>t.stop());rec=null
   el('leave').textContent='Sair'
   if(chunks.length){
    if(videoURL)URL.revokeObjectURL(videoURL)
    saved=new Blob(chunks,{type:file.mimeType})
    videoURL=URL.createObjectURL(saved)
    const link=el('download')
    link.href=videoURL;link.download='Varkhun-'+game.seed+(format.includes('mp4')?'.mp4':'.webm')
    link.hidden=false;el('watch').hidden=false
    el('feedback').textContent='Gravação pronta'
   }else el('feedback').textContent='Use a captura de tela do dispositivo.'
   if(game.mode==='result')finishUI();else wake()
  }
  file.start(1000);rec=file
  el('feedback').textContent='Gravando • 9:16';el('leave').textContent='Parar gravação'
 }catch{
  stream?.getTracks().forEach(t=>t.stop())
  el('feedback').textContent='Use a captura de tela do dispositivo.';wake()
 }
}
function endRecording(){
 if(rec?.state==='recording')rec.stop()
}
el('download').onclick=async e=>{
 if(!saved||typeof window.showSaveFilePicker!=='function')return
 e.preventDefault()
 try{
  const h=await window.showSaveFilePicker({suggestedName:el('download').download})
  const w=await h.createWritable();await w.write(saved);await w.close()
  el('feedback').textContent='Vídeo salvo'
 }catch(err){
  if(err.name!=='AbortError')el('feedback').textContent='Salve pelo player em Rever vídeo.'
 }
}
el('watch').onclick=()=>{
 el('review').hidden=false;el('movie').src=videoURL
 el('movie').play().catch(()=>{})
}
function closePlayer(){
 const player=el('movie')
 player.pause();player.removeAttribute('src');player.load();el('review').hidden=true
}
function fullscreen(){
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 else if(el('frame').requestFullscreen)el('frame').requestFullscreen().catch(()=>el('feedback').textContent='Use F11 para ampliar.')
}
function key(e){
 if(!host.open)return
 if(e.type==='keyup'){keys.delete(e.key.toLowerCase());return}
 if(e.key==='Escape'){e.preventDefault();close();return}
 if(!visible||!el('review').hidden||e.altKey||e.ctrlKey||e.metaKey)return
 const k=e.key.toLowerCase()
 if(e.repeat&&['h','shift','q','f'].includes(k))return
 if(['arrowdown','arrowup','arrowleft','arrowright',' '].includes(k))e.preventDefault()
 keys.add(k)
 if(k==='shift')dash()
 if(k==='q')mainPower()
 if(k==='h')potion()
 if(k==='f')fullscreen()
}
function aim(e,press){
 const b=screen.getBoundingClientRect(),x=(e.clientX-b.left)*540/b.width,y=(e.clientY-b.top)*960/b.height
 if(y<134){if(press)wake();return}
 if(game.mode!=='play')return
 if(y>=801){if(press){if(x<220)mainPower();else if(x<320)dash();else potion()}return}
 const p=game.teams[0].heroes[0]
 p.target=point(clamp((x-13)/42.8,.43,11.57),clamp((y-490)/59,.46,4.76))
}
screen.addEventListener('pointerdown',e=>{if(!visible)return;screen.setPointerCapture(e.pointerId);aim(e,true)})
screen.addEventListener('pointermove',e=>{if(visible&&e.buttons&&screen.hasPointerCapture(e.pointerId))aim(e,false)})
el('frame').addEventListener('pointermove',e=>{if(e.pointerType==='mouse')wake()})
el('leave').onclick=close;el('exit').onclick=exit
el('enter').onclick=start;el('retry').onclick=showLobby
el('full').onclick=fullscreen;el('back').onclick=closePlayer
el('classic').onclick=()=>{exit();classic()}
for(const [id,a] of Object.entries(classes))el('job').add(new Option(a[0],id))
for(const n of guildNames)el('guild').add(new Option(n,n))
for(const k of ['nick','job','guild'])el(k).oninput=selected
window.addEventListener('blur',()=>keys.clear())
host.addEventListener('cancel',e=>{e.preventDefault();close()})
host.addEventListener('keydown',e=>{e.stopPropagation();key(e)})
host.addEventListener('keyup',e=>{e.stopPropagation();key(e)})
let loading=null
function open(info){
 if(host.open)return
 profile={...info}
 const mount=profile.online?document.body:document.getElementById('rp-cover')
 mount.append(host);host.showModal()
 if(!profile.online)selected()
 showLobby()
 if(!loaded){
  if(!loading)loading=loadMedia()
  loading.then(()=>{if(host.open)showLobby()}).catch(err=>{
   loading=null;console.error(err)
   el('tip').textContent='Falha ao carregar a arena. Feche e tente de novo.'
  })
 }
}
