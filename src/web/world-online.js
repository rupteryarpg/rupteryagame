(()=>{
'use strict';
if(Armory.dev)return;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// ───── Outros jogadores na tela ─────
// Cada posição chega com o horário do servidor e entra numa trilha. A tela mostra a trilha um instante atrás,
// só o bastante para sempre existir a próxima posição. Assim o movimento é contínuo mesmo com a rede variando.
let skew=Infinity; // relógio desta tela menos o do servidor, pela resposta mais rápida já vista
const serverNow=()=>performance.now()-skew;
function heardClock(at){if(!(at>0))return;const s=performance.now()-at;skew=skew===Infinity?s:Math.min(s,skew+.4)}
function track(v,old){
 const t=v.t??(skew===Infinity?performance.now():serverNow()),o=old||{id:v.id,rx:v.x,ry:v.y,trail:[],cues:[],delay:260,head:null,frame:0,animUntil:0,walking:false};
 const last=o.trail.at(-1),pose={t,x:v.x,y:v.y,moving:!!v.moving,dir:v.dir,flip:!!v.flip};
 if(last&&(Math.hypot(v.x-last.x,v.y-last.y)>240||last.t<t-4000||o.hp<=0&&v.hp>0)){o.trail=[];o.head=null}
 // Aliado no canal ao vivo (ao-vivo.js): os passos dele já estão na trilha. A consulta só corrige se ele parou em outro lugar.
 const vivo=o.vivo>performance.now()-10000;if(!vivo)o.aoVivo=false;
 if(vivo&&o.trail.length&&(t<last.t+300||Math.hypot(v.x-last.x,v.y-last.y)<40)){}
 else if(!o.trail.length)o.trail.push(pose);
 else if(t>last.t+1){
  // Atraso necessário: quanto a trilha anterior já estava velha quando esta posição chegou.
  // Na cidade as posições chegam de meio em meio segundo (cadencia): sem essa folga a mais, o outro andaria aos trancos.
  const need=clamp(serverNow()-last.t+20,105,p&&Frontier.town(p)?1300:900);
  o.delay=need>o.delay?need:o.delay+(need-o.delay)*.06;
  o.trail.push(pose);if(o.trail.length>14)o.trail.shift()
 }
 const {x,y,dir,flip,moving,...rest}=v;
 return Object.assign(o,rest,{x,y,dir:o.dir??dir,flip:o.flip??!!flip})
}
function glide(o,now){
 const dt=clamp((now-(o.frame||now))/1000,0,.25),aim=serverNow()-o.delay;o.frame=now;
 // A reprodução acelera ou freia um pouco para alcançar o ponto certo, sem saltar.
 if(o.head==null||Math.abs(aim-o.head)>1500)o.head=aim;
 else o.head+=dt*1000*clamp(1+(aim-o.head)/450,.75,1.3);
 const r=o.trail;while(r.length>2&&r[1].t<=o.head)r.shift();
 const a=r[0],b=r[1]||a,k=b===a?1:clamp((o.head-a.t)/(b.t-a.t),0,1),near=k<.5?a:b;
 // Correção de rota sem salto: fora do ritmo, o corpo alcança o ponto certo correndo, em vez de pular até ele.
 // Aliado ao vivo no fim do último passo conhecido, sem aviso de que parou: a rede engasgou. Ele segue no mesmo rumo por até um quarto de segundo.
 const u=r.at(-1);
 // Se dali saiu um golpe, ele parou ali, mesmo que o aviso de parada tenha se perdido.
 for(const q of o.cues)if(q.gesture?.de&&Math.hypot(q.gesture.de.x-u.x,q.gesture.de.y-u.y)<5)u.parou=true;
 const segue=o.aoVivo&&!u.parou&&u.vx!=null&&o.head>u.t?Math.min(250,o.head-u.t):0;
 const speed=b===a||k>=1?0:Math.hypot(b.x-a.x,b.y-a.y)/Math.max(.05,(b.t-a.t)/1000);
 // Na arena do Varkhun o lugar vem em casas inteiras: o aliado vai até a última na velocidade de quem anda, sem correr e parar a cada aviso.
 const arena=window.RPVarkhun?.active();
 const px=arena?u.x:segue?u.x+u.vx*segue:a.x+(b.x-a.x)*k,py=arena?u.y:segue?u.y+u.vy*segue:a.y+(b.y-a.y)*k,ex=px-o.rx,ey=py-o.ry,falta=Math.hypot(ex,ey),anda=arena?105*clamp(falta/48,.92,1.35)*dt:Math.max(165,speed*1.35,falta*6)*dt+.5;
 if(falta>anda&&falta<160){o.rx+=ex/falta*anda;o.ry+=ey/falta*anda}else{o.rx=px;o.ry=py}
 if(arena?falta>anda:speed>12||segue&&segue<250&&(u.vx||u.vy))o.still=now;
 o.walking=now-(o.still??-1e9)<(arena?140:90);o.dir=near.dir;o.flip=arena?(Math.abs(ex)>3?ex<0:u.flip):near.flip;
 // O golpe toca no máximo .12 s depois de acontecer, mesmo com a posição ainda atrasada: assim ele cai junto com o dano.
 // Atrasado demais (a aba voltou do fundo): não toca tudo de uma vez.
 while(o.cues.length&&o.cues[0].t<=Math.max(o.head+(o.aoVivo?8:40),serverNow()-120)){
  // O herói para para bater: se ele ainda aparece a caminho, termina o passo na velocidade dele (espera até .3 s) e só então toca a pose.
  const q=o.cues[0],de=q.gesture?.de;
  if(de&&Math.hypot(de.x-o.rx,de.y-o.ry)>6&&Math.hypot(de.x-o.rx,de.y-o.ry)<70&&now-(q.chega??=now)<300)break;
  const c=o.cues.shift();if(c.t<serverNow()-2500)continue;c.fn?c.fn():cue(o,c,now)}
}
// Golpe ou magia do outro jogador, no lugar e na hora em que ele aparece na tela.
function cue(o,c,now){
 o.gesto=c.gesture?.k;if(o.gesto==='r'&&(o.class_id==='monk'||o.class_id==='dwarf'))o.corAte=worldTime+(o.class_id==='monk'?8:4);o.animUntil=now+1000*(POSE[o.class_id]?.[o.gesto]?.[1]||.45)-10;const g=c.gesture,seen={...o,gesture:g,x:o.rx,y:o.ry};
 // O golpe vem com o monstro que ele atacou (índice do spawn): o aliado vira para ele e o efeito sai nele, não no vento.
 // Vale mesmo que ele já tenha caído aqui: a morte chega antes do golpe, que toca com o atraso da posição do aliado.
 let m=monstroDoGolpe(o,g.alvo);
 // Jogo antigo, que não manda o lugar mirado: o monstro vivo mais perto à frente dele, até 7 SQMs.
 if(!m&&!g.de&&g.k!=='e'){const lado=o.flip?-1:1;m=monsters.filter(x=>!x.dead&&!x.passive&&Math.hypot(x.x-o.rx,x.y-o.ry)<=224&&(x.x-o.rx)*lado>-16).sort((a,b)=>Math.hypot(a.x-o.rx,a.y-o.ry)-Math.hypot(b.x-o.rx,b.y-o.ry))[0]||null}
 const lugar=g.mira||(m?{x:m.x,y:m.y}:null),dir=g.dx||g.dy?g.de?{dx:+g.dx||0,dy:+g.dy||0}:dir8(+g.dx||0,+g.dy||0):null,flip=lugar&&Math.abs(lugar.x-o.rx)>1?lugar.x<o.rx:dir?.dx?dir.dx<0:o.flip;
 if(lugar)o.mira={x:lugar.x,y:lugar.y,ate:now+520};
 RPFull.notePeer?.(seen);
 // tracked: o que acompanha o corpo segue o aliado. x e y são sempre os de agora.
 window.RPClassFX?.cast(g.k,{id:o.class_id,appearance:o.outfit,ref:o,tracked:o,get x(){return o.rx},get y(){return o.ry},flip,facing:dir,mira:g.mira||null,de:g.de||null,cura:g.cura||null},m)
}

// Banco: a produção só atende os endereços oficiais do jogo (banco.json → producao.hosts). Prévias da Vercel, o
// computador e os testes usam o banco de TESTE (projeto rupteryagame-teste), com contas próprias.
const BANCOS=/* @json banco.json */null,PRODUCAO=BANCOS.producao.hosts.includes(location.hostname),BANCO=PRODUCAO?BANCOS.producao:BANCOS.teste;
const URL=BANCO.url,KEY=BANCO.chave;window.RPBanco={producao:PRODUCAO};
// Selo do banco de teste: no PC, no canto de baixo; no toque, no meio da barra de cima (embaixo ficam o direcional e as habilidades).
if(!PRODUCAO){const selo=()=>{if(document.getElementById('rp-banco-teste'))return;const d=document.createElement('div'),st=document.createElement('style');d.id='rp-banco-teste';d.textContent='BANCO DE TESTE';
 st.textContent='#rp-banco-teste{position:fixed;left:6px;bottom:6px;z-index:99999;pointer-events:none;font:700 10px system-ui;letter-spacing:.08em;color:#1b1206;background:#f2b84b;border:1px solid #6b4a12;border-radius:3px;padding:2px 6px;opacity:.85}'+
  'body.rp-touch #rp-banco-teste{left:50%;bottom:auto;top:calc(env(safe-area-inset-top,0px) + 10px);transform:translateX(-50%);font-size:9px;padding:1px 5px}';
 document.head.appendChild(st);document.body.appendChild(d)};
 document.body?selo():addEventListener('DOMContentLoaded',selo,{once:true})}
const $id=id=>document.getElementById(id);
let session=null,online=false,busy=false,peers=new Map(),self=null,chosen=null,serial=0,refreshing=null;
const storage='rp-pixel-online-session-v1';
try{session=JSON.parse(localStorage.getItem(storage)||'null')}catch{}
const store=s=>{session=s;try{if(s)localStorage.setItem(storage,JSON.stringify(s));else localStorage.removeItem(storage)}catch{}};
async function req(path,body,token){const r=await fetch(URL+path,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},signal:AbortSignal.timeout(10000),body:JSON.stringify(body)});if(r.status===204)return null;const j=await r.json();if(!r.ok)throw Error(j.message||j.msg||j.error_description||j.error||'Erro de conexão');return j}
async function access(){if(!session)throw Error('Faça login');if(session.expires_at>Date.now()/1000+60)return session.access_token;if(!refreshing)refreshing=req('/auth/v1/token?grant_type=refresh_token',{refresh_token:session.refresh_token}).then(v=>{store({...v,expires_at:Date.now()/1000+v.expires_in});return v.access_token}).finally(()=>refreshing=null);return refreshing}
window.rpDono=()=>online&&session?.user?.id; // de quem é a mochila guardada neste navegador
// Entrada única do servidor. O jogo manda o que o jogador fez; a resposta é o que vale.
// A última ficha do servidor fica guardada para o nível de poder do inventário (Armory.meuPoder), igual ao do ranking.
async function rpc(op,payload={}){const r=await req('/rest/v1/rpc/rp_jogo',{op,payload:{...payload,lease}},await access());if(r?.ficha&&typeof r.ficha==='object')window.rpFicha={ficha:r.ficha,heroi:payload.class_id||p?.id};return r}
// Guilda e GvG (guilda.js, gvg.js) usam as mesmas credenciais.
async function api(fn,op,payload={}){return req('/rest/v1/rpc/'+fn,{op,payload},await access())}
const ui=document.createElement('section');ui.id='rp-online';ui.hidden=true;ui.innerHTML='<header><b>RUPTERYA • ONLINE</b><button aria-label="Fechar" id="rp-online-close">×</button></header><div id="rp-online-msg" role="status">Entre para jogar</div><div id="rp-connected" hidden><label><input type="checkbox" id="rp-protect"> Se proteger · revidar ao ser atacado</label><small id="rp-odds"></small><div id="rp-score"></div><div id="rp-peers"></div><button id="rp-hit">Atacar jogador</button><button id="rp-save">Salvar agora</button><button id="rp-logout">Sair da conta</button><button id="rp-reset" title="Este personagem volta ao nível 1 e sem itens. O ouro e o depot são da conta e ficam">Resetar personagem</button></div>';document.body.append(ui);
const btn=document.createElement('button');btn.className='small';btn.id='rp-online-btn';btn.textContent='Online';document.querySelector('.topright').append(btn);btn.onclick=()=>ui.hidden=!ui.hidden;$id('rp-online-close').onclick=()=>ui.hidden=true;
const hud=document.createElement('button');hud.id='rp-pvp-hit';hud.type='button';hud.textContent='PvP';hud.hidden=true;document.querySelector('.mobile-pad').append(hud);
function msg(s){$id('rp-online-msg').textContent=s}
function display(){btn.textContent=online?'Online '+(peers.size+1):'Online';$id('rp-connected').hidden=!online;hud.hidden=!online;const st=document.querySelector('.status');if(st)st.textContent=online?'Online · '+(peers.size+1)+' próximo(s)':'Entre para jogar';if(!online){btn.removeAttribute('data-pvp');return}updateMode()
 $id('rp-score').textContent='Vida PvP '+(self?.hp??100)+'% · K/D '+(self?.kills??0)+'/'+(self?.deaths??0);
const list=$id('rp-peers');list.replaceChildren();for(const v of peers.values()){const b=document.createElement('button');b.textContent=v.nick+' · Nv. '+v.level+' · '+(v.pvp?'PvP':'PvE')+' · '+v.hp+'%';b.className=v.id===chosen?'active':'';b.onclick=()=>{chosen=v.id;display()};list.append(b)}if(!peers.size)list.textContent='Nenhum jogador próximo.';$id('rp-hit').disabled=!canHit(chosen);refreshPartyControls();}
let imuneVista=0; // cada imunidade que o servidor dá vale uma vez aqui: quem bateu não volta a ficar imune por uma resposta atrasada
// Na cidade só aparece quem está na mesma rua. Em casa, ninguém: cada um entra na sua, que fica no mesmo lugar do mapa.
const escondido=v=>!!p&&Frontier.town(p)&&(Lateral.emCasa(Frontier.huntAt(p),p)||!mesmoTrecho({x:v.x,y:v.y},p));
// Nome, roupa, nível e guilda de quem já apareceu: na ruptura o servidor manda isso uma vez a cada 15 s por pessoa (packet.js), não a cada pedido.
const fichas=new Map(),conhecidos=()=>{const t=Date.now(),l=[];for(const [id,f] of fichas)if(t-f.em<15000)l.push(id);else if(t-f.em>60000)fichas.delete(id);return l};
function ficha(v){if(!v.class_id)return {...fichas.get(v.id)?.v,...v};const {nick,outfit,class_id,level,team,cargo,guilda,pvp,forja12}=v;fichas.set(v.id,{em:Date.now(),v:{nick,outfit,class_id,level,team,cargo,guilda,pvp,forja12}});return v}
function apply(r){if(r.self){const prior=self;self=r.self;lastRiskAt=performance.now();if(!!prior?.pvp!==!!self.pvp)trocouDeMapa();if(p&&!p.dead&&self.imune&&self.imune[0]!==imuneVista){imuneVista=self.imune[0];p.immune=worldTime+self.imune[1]/1000;float(p.x,p.y-56,'Imune por '+Math.ceil(self.imune[1]/1000)+' s','#9fd2ff')}if(((prior&&prior.hp>self.hp)||(!prior&&self.hp===0))&&p&&!p.dead){p.batalhaPvp=worldTime;float(p.x,p.y-42,'PvP -'+((prior?.hp||100)-self.hp),'#ff7777');if(self.hp===0){p.hp=0;settle(p);p.dead=true;p.moving=false;auto=false;path=[];action(p,'death',.8);$id('death').classList.add('show')}}}heardClock(r.agora);if(Array.isArray(r.players)){const next=new Map();for(let v of r.players){v=ficha(v);if(!RAW[v.class_id]||escondido(v))continue;const old=peers.get(v.id),fresh=v.gesture&&v.gesture.id!==old?.gesture?.id&&!(old&&RPLuta.novo(old)),o=track(v,old);if(!old)RPArte.chegaAliado(v.class_id);if(fresh){o.cues.push({t:o.aoVivo?v.t??serverNow():o.trail.at(-1).t,gesture:v.gesture});window.RPClerig?.receive({...v},isPartyMember(v.id))}next.set(v.id,o)}const novas=[...next.values()].some(v=>!peers.has(v.id));peers=next;if(novas)window.RPArte?.prepara();if(!peers.has(chosen))chosen=null}display();if(r.self)counter()}
const lease=crypto.randomUUID(),guest='rp-alpha-auth-v1';
let profile=null,joining=false,desired=null,batch=0,lastGood=0,badSince=0,gestos=[];
// Golpes à espera de ir para o servidor. Cada um fica até o servidor confirmar que recebeu (e mais .3 s, para quem
// consulta logo depois ainda ver) ou até 2,5 s. Antes era uma vaga só, de .5 s: com a rede lenta, golpes sumiam.
function gesto(g){gestos.push({...g,until:Date.now()+(g.k==='f'?600:2500)});if(gestos.length>3)gestos.shift()}
function proximoGesto(){const t=Date.now();while(gestos.length&&(t>gestos[0].until||gestos[0].ok&&t-gestos[0].ok>300))gestos.shift();return gestos[0]||null}
// pending: golpes por criatura [índice, geração, força]. usos: ataques e habilidades [tecla, instante].
let pending=[],usos=[],ecoHits=[],inFlight=null,lookup=new Map(),lastUpdate=0,rev=-1;
if(!session)try{session=JSON.parse(localStorage.getItem(guest)||'null')}catch{}
const veil=document.createElement('div');veil.id='rp-entry-veil';veil.hidden=true;document.body.append(veil);
const warn=document.createElement('div');warn.id='rp-connection';warn.hidden=true;warn.setAttribute('role','status');document.body.append(warn);
const nameForm=document.createElement('form');nameForm.id='rp-name';nameForm.hidden=true;
nameForm.innerHTML='<label>Nome do personagem<input id="rp-name-input" required minlength="3" maxlength="18" autocomplete="off" placeholder="De 3 a 18 caracteres"></label><button type="submit">Entrar no mundo</button>';
ui.append(nameForm);
const swap=document.createElement('button');swap.id='rp-switch';swap.hidden=true;swap.textContent='Trocar de conta';ui.append(swap);
function label(c){
 const v=profile?.characters?.[c.id];
 return v?.nick||profile?.nick||'';
}
function info(c){
 const v=profile?.characters?.[c.id];
 return v?(label(c)||c.name)+' · Nível '+(v.level||1):profile?'Novo personagem · '+c.name:'Mundo online · Entre com sua conta';
}
function promptEntry(text){
 if(!profile||!session||!desired){endSession(true,text);return}
 veil.hidden=false;ui.classList.add('rp-entry');ui.hidden=false;
 nameForm.hidden=false;swap.hidden=online;
 $id('rp-connected').hidden=true;msg(text);$id('rp-lobby').inert=true;
 const field=$id('rp-name-input');
 field.value=label(desired.c)||field.value;
 queueMicrotask(()=>field.focus({preventScroll:true}));
}
function hideEntry(){
 veil.hidden=true;ui.classList.remove('rp-entry');ui.hidden=true;nameForm.hidden=swap.hidden=true;
 $id('rp-lobby').inert=false;$id('rp-name-input').value='';
 if(!$id('rp-lobby').hidden)$id('rp-lobby-play').focus({preventScroll:true})
}
function lock(v){
 joining=v;
 for(const el of ui.querySelectorAll('input,button'))el.disabled=v;
 $id('rp-lobby-play').disabled=v;
 $id('rp-lobby-back').disabled=v;
 if(!v&&online)display()
}
function friendly(e){
 return ({'Invalid login credentials':'E-mail ou senha incorretos.','Email not confirmed':'Confirme o e-mail antes de entrar.','User already registered':'Este e-mail já tem uma conta.','Failed to fetch':'Sem conexão com o servidor. Tente novamente.',authentication_required:'Entre novamente na sua conta.',invalid_nickname:'Escolha um nome com 3 a 18 letras ou números, sem símbolos.',nome_em_uso:'Este nome já é de outro jogador. Escolha outro.',rapido_demais:'Muitos pedidos seguidos. Aguarde alguns segundos.',limite_exclusoes:'Só dá para excluir personagem 3 vezes por dia. Tente amanhã.',team_locked_in_combat:'Aguarde 10 segundos fora do combate para trocar de classe.',legacy_class:'Escolha uma classe disponível.',session_replaced:'Outra aba assumiu a sessão.'})[e.message]||e.message
}
function forget(){
 store(null);try{localStorage.removeItem(guest)}catch{}
 profile=null;desired=null;
 for(const c of classes)delete costumes[c.id];
}
async function load(){
 const r=await rpc('load');if(!r?.state?.characters)throw Error('Não foi possível carregar seus personagens.');
 profile=r.state;store(session);try{localStorage.removeItem(guest)}catch{}
 for(const c of classes){
  const look=profile.characters[c.id]?.outfit;
  if(look&&skinList(c).some(a=>a[0]===look))costumes[c.id]=look
 }
 window.rpRefreshLobby?.();
}
const expired=e=>/authentication_required|refresh token|jwt|session_expired|session_replaced/i.test(e.message);
function accountError(e){
 if(expired(e))return 'A sessão terminou. Entre novamente.';
 if(/rate limit|too many|after .*seconds/i.test(e.message))return 'Aguarde um pouco antes de tentar novamente.';
 if(/password.*(weak|at least|should|contain)/i.test(e.message))return 'Escolha uma senha mais forte, com letras e números.';
 if(/invalid.*email|email.*invalid/i.test(e.message))return 'Confira o endereço de e-mail.';
 if(/timeout|timed out|aborted/i.test(e.message))return 'O servidor demorou para responder. Tente novamente.';
 const text=friendly(e);
 return text!==e.message?text:'Não foi possível acessar a conta. Tente novamente.';
}
async function signIn(register){
 if(joining||online)throw Error('Aguarde o fim da operação atual.');
 const email=$id('rp-email').value.trim(),password=$id('rp-pass').value;
 lock(true);
 try{
  const v=await req(register?'/auth/v1/signup':'/auth/v1/token?grant_type=password',{email,password});
  if(!v.access_token){
   if(register)return false;
   throw Error('Invalid login credentials')
  }
  // Só persistir a nova sessão depois de carregar o perfil. Ainda não entrar no mundo.
  session={...v,expires_at:Date.now()/1000+v.expires_in};
  await load();
  return true
 }catch(e){
  forget();throw Error(accountError(e))
 }finally{lock(false)}
}
// Esqueci a senha: o Supabase manda o link e responde igual com ou sem conta, para ninguém descobrir quem joga.
async function pedirSenha(email){
 try{await req('/auth/v1/recover?redirect_to='+encodeURIComponent(location.origin+'/'),{email})}
 catch(e){throw Error(accountError(e))}
}
// chave: a que veio no link do e-mail. Trocada a senha, todas as sessões da conta caem, inclusive a de quem tiver entrado sem ser o dono.
async function trocarSenha(chave,password){
 let r,v;
 try{r=await fetch(URL+'/auth/v1/user',{method:'PUT',headers:{apikey:KEY,'Content-Type':'application/json',Authorization:'Bearer '+chave},signal:AbortSignal.timeout(10000),body:JSON.stringify({password})});v=await r.json()}
 catch(e){throw Error(accountError(e))}
 if(r.status===401||r.status===403)throw Error('Este link venceu ou já foi usado. Tente entrar ou peça outro em Esqueci a senha.');
 if(!r.ok)throw Error(/different from the old/i.test(v.msg||v.message)?'A senha nova precisa ser diferente da antiga.':accountError(Error(v.msg||v.message||'')));
 await req('/auth/v1/logout?scope=global',{},chave).catch(()=>{});
 return v.email||''
}
function failEntry(e){
 if(expired(e)||!profile){endSession(true,accountError(e));return}
 if(online){hideEntry();msg(friendly(e));$id('rp-lobby-status').textContent=friendly(e);return}
 promptEntry(friendly(e));
}
async function play(c,skin,go){
 if(joining)return;
 desired={c,skin,go};
 if(online&&p.id===c.id){go();return}
 if(!session||!profile){endSession(true,'Entre na sua conta para continuar.');return}
 lock(true);
 try{
  const nick=label(c);
  if(!nick){promptEntry('Escolha o nome do seu '+c.name+'.');return}
  await join(nick)
 }catch(e){failEntry(e)}finally{lock(false)}
}
async function join(nick){
 const {c,skin,go}=desired;
 // Mesma regra do servidor (reservar_nome): letras latinas, números, espaço, _ e -.
 nick=nick.normalize('NFC').replace(/[^A-Za-zÀ-ÖØ-öø-ÿ0-9 _-]/g,'').trim().slice(0,18).trim();
 if(nick.length<3)throw Error('invalid_nickname');
 msg('Entrando em Rupterya…');
 if(online){Salas.reset();if(busy)await waitForTick()}
 const result=await rpc('join',{class_id:c.id,nick});RPCalibragem.receber(result?.calibragem);
 serial++;online=false;self=null;peers.clear();chosen=null;partyState=null;drawParty();
 batch=0;arrival=null;gestos=[];pending=[];usos=[];ecoHits=[];inFlight=null;
 profile=result.state;rev=result.rev;window.RHUNT?.desligar?.();Armory.disconnect();
 window.rpAccount.load(profile,skin);
 lookup=new Map(Frontier.everyMob().filter(m=>!m.passive).map(m=>[m.index,m]));
 const first=await rpc('sync',{...state(),stellar:true});if(!first.self)throw Error('O servidor não confirmou sua entrada.');
 online=true;lastGood=Date.now();connection(true);apply(first);RPVip.receber(first.vip);window.RPFarm?.recompra(first.recompra);worldState(first);const fora=first.offline;delete first.offline;
 window.RPCaderno?.receber(result.caderno);hideEntry();go();msg('Conectado ao mundo de Rupterya');for(const r of result.premios||[])award(r);RPOffline.receber(fora);
}
nameForm.onsubmit=async e=>{e.preventDefault();if(joining)return;lock(true);try{await join($id('rp-name-input').value)}catch(e){failEntry(e)}finally{lock(false)}};
$id('rp-online-close').onclick=()=>{if(!joining)hideEntry()};
swap.onclick=()=>signOut(true);
window.addEventListener('keydown',e=>{
 if(veil.hidden)return;
 if(e.key==='Escape'&&!joining){e.preventDefault();hideEntry()}
 e.stopImmediatePropagation();
},true);
async function initial(){
 if(!session)return false;
 lock(true);
 try{await load();return true}
 catch(e){
  if(expired(e))forget();
  throw Error(accountError(e))
 }finally{lock(false)}
}
let arrival=null;
// O F do Arcanista, do Pyromancer e do Viking não passa por skill(). Observa a recarga para avisar os outros jogadores.
let fHero=null,fReady=0;
function noteF(){
 const until=p.cd?.f||0,novo=fHero===p&&until>fReady&&until>worldTime;
 fHero=p;fReady=until; // antes do aviso: se ele falhar, não se repete a cada pedido e o envio continua
 if(novo&&!gestos.some(g=>g.k==='f'&&Date.now()<g.until))
  gesto({alvo:alvoGolpe(),id:crypto.randomUUID(),k:'f'});
 if(novo){used('f');RPLuta.heroi('f',alvoGolpe())}
}
function state(){
 noteF();
 const poses=[];
 // Aba escondida sem o relógio de fundo não simula: mantém o jogador presente e deixa as criaturas para quem está vendo.
 // Vai quem está perto do herói agora, tenha nascido onde for: o servidor só aceita golpe perto da última posição que recebeu.
 // Com o jogo parado numa janela (mapa, loja) também não: os monstros passam para a tela de quem está lutando.
 // A casa é a de destino do passo: a cópia, nas outras telas, começa o mesmo passo quase junto.
 if((!document.hidden||window.rpFundo?.ativo)&&!paused)for(const m of monsters){if(m.passive||m.cfg.echo||m.cfg.room||m.cfg.dev)continue;
  if(Math.abs(m.x-p.x)>860||Math.abs(m.y-p.y)>675||m.dead||poses.length>=70)continue;
  poses.push([m.index,m.gx*32+16,m.gy*32+16,worldTime<m.actionEnd?m.action:null,!!m.flip])
 }
 if(!inFlight&&(pending.length||usos.length||ecoHits.length))inFlight={batch:++batch,hits:pending.splice(0,32),usos:usos.splice(0,40),eco:ecoHits.splice(0,4)};
 const packet=inFlight?{...inFlight,usos:aged(inFlight.usos)}:{};
 return {...RPLuta.pacote(),...window.RPPets?.pacote20(),class_id:p.id,rev,vida:Math.ceil(p.hp),morto:!!p.dead,...(n=>n?{fraco:n}:{})(window.RPWorld.fraco()),x:p.x,y:p.y,dir:p.dir||0,flip:!!p.flip,moving:!!p.moving,outfit:costumes[p.id],gesture:(g=>g?(({until,ok,...x})=>x)(g):null)(proximoGesto()),poses,...packet}
}
const aged=list=>list.map(([k,at])=>[k,Math.round(performance.now()-at)]);
function used(k){if(online&&usos.length<80){usos.push([k,performance.now()]);apressa()}try{window.RPPassivas?.uso(k)}catch(e){if(typeof RPRelato!=='undefined')RPRelato.erro(e,'passiva')}}
function connection(ok){
 if(ok){lastGood=Date.now();warn.hidden=true;delete btn.dataset.lag;badSince=0;return}
 badSince||=Date.now();
 if(Date.now()-lastGood>2800){
  btn.dataset.lag='1';btn.textContent='Reconectando…';warn.textContent='Reconectando ao mundo…';warn.hidden=false;
 }
}
// Pedido sem resposta há quase 2 s: o servidor está lento. Os golpes ficam guardados e contam quando ele responder; sem o aviso, o monstro parece imortal.
setInterval(()=>{if(online&&busy&&ultimo&&performance.now()-ultimo>1800&&!badSince&&!document.hidden){warn.textContent='O servidor está demorando. Seus golpes estão guardados e contam quando ele responder.';warn.hidden=false}},400);
function waitForTick(){return new Promise(resolve=>{const timer=setInterval(()=>{if(!busy){clearInterval(timer);resolve()}},35)})}
let cheio=0;// quando saiu o último sync completo
// Ninguém depende do jogo do outro (26/12/2026). Cada monstro é movido pela tela de um jogador; a que não está dando conta avisa, e o servidor passa os
// monstros na hora para quem está bem (sem-host.sql). 2: parada numa janela · 1: aba escondida, resposta lenta ou menos de 14 quadros por segundo · 0: bem.
let demora=80,quadro=16,lenta=false,pesada=false;
{let q=performance.now();(function f(){requestAnimationFrame(f);const n=performance.now();if(!document.hidden){quadro+=(Math.min(400,n-q)-quadro)*.04;pesada=quadro>(pesada?50:70)}q=n})()}
const mediu=ms=>{demora+=(Math.min(4000,ms)-demora)*.3;lenta=demora>(lenta?450:650)};
const fraco=()=>paused?2:document.hidden||lenta||pesada?1:0;
let recusado=0;// quantas vezes seguidas o servidor respondeu com erro ao mesmo pacote
// Quase todo monstro chega igual ao do pedido anterior. Junto com a lista o servidor manda uma marca (mk, um pedacinho por monstro); o pedido
// seguinte devolve a marca, e a resposta traz so:1 e só os monstros que mudaram (monstros-repetidos.sql). Aqui a lista volta inteira, como se
// tivesse chegado: daqui em diante nada sabe da diferença. O tempo para renascer é a única parte que corre sozinha.
let lote=null;
async function sincroniza(packet){
 const de=lote,r=await rpc('sync',{...packet,mk:de?.mk||'',...(ritmo()?{js:conhecidos()}:{})});
 if(r?.so&&de){
  const novos=new Map((r.mobs||[]).map(m=>[m[0],m])),passou=r.agora-de.agora;
  r.mobs=de.mobs.map(m=>novos.get(m[0])||(m[3]>0?[m[0],m[1],m[2],Math.max(1,m[3]-passou),...m.slice(4)]:m));
 }
 lote=r?.mobs&&(r.mk||r.so&&de)?{mk:r.mk||de.mk,agora:r.agora,mobs:r.mobs}:null;
 return r
}
async function tick(){
 if(!online||busy||joining||!ready||!p)return;
 busy=true;const stamp=serial;
 try{
  if(window.RPGvg?.active()){
    const r=await RPGvg.sync()
    if(stamp===serial&&online&&r){apply(r);RPLuta.recebe(r);connection(true)}
    return
  }
  if(Salas.active()){
    const r=await Salas.sync()
    if(stamp===serial&&online&&r){apply(r);RPLuta.recebe(r);connection(true)}
    return
  }
  // Entre um sync e outro, lutando junto: pedido leve, só com os golpes (luta-junta.sql → luta_so).
  if(!arrival&&performance.now()-cheio<(soConfirma()&&!temGolpe()?PASSO_CANAL-15:105)&&RPLuta.ligado()){
   const r=await rpc('luta',RPLuta.pacote());
   if(stamp===serial&&online){RPLuta.entregue();heardClock(r.agora);RPLuta.recebe(r);connection(true)}
   return
  }
  cheio=performance.now();
  const entry=arrival,packet=state(),vezParty=levaParty(packet);if(Date.now()-lastGood>6e4)packet.stellar=true; /* voltou depois de um tempo sem resposta: a caçada offline pode ter sido paga num pedido que se perdeu */RPChat.leva(packet);
  // O servidor só aceita a passagem de quem viu a até 160 px dela: com a rede lenta, vai antes o lugar onde o herói pisou.
  const antes=entry?.de&&self&&(entry.idas||0)<4&&Math.hypot(self.x-entry.de.x,self.y-entry.de.y)>60;
  if(antes){entry.idas=(entry.idas||0)+1;Object.assign(packet,{x:entry.de.x,y:entry.de.y,moving:true})}
  else if(entry)Object.assign(packet,{x:entry.x,y:entry.y,moving:false,...(entry.modo?{modo:entry.modo}:{})});
  const saiu=performance.now(),r=await sincroniza(packet);mediu(performance.now()-saiu);
  if(stamp!==serial||!online)return;
  inFlight=null;recusado=0;connection(true);RPLuta.entregue();trazParty(vezParty,r);RPChat.traz(r);
  // O servidor recebeu o golpe: sai da fila logo depois (proximoGesto).
  if(packet.gesture?.id){const g=gestos.find(x=>x.id===packet.gesture.id);if(g&&!g.ok)g.ok=Date.now()}
  if(entry!==arrival){progress(r);return}
  if(entry&&r.self&&!antes){
   const la=Math.hypot(r.self.x-entry.x,r.self.y-entry.y)<96;
   if(la&&(!entry.modo||!!r.self.pvp===(entry.modo==='pvp')))arrival=null;
   else if((entry.attempts=(entry.attempts||0)+1)>=5){arrival=null;lastUpdate=0;notify(la?'O mapa escolhido não foi confirmado. Tente de novo.':'O servidor corrigiu a sua posição.')}
  }
  apply(r);worldState(r);RPLuta.recebe(r);
  if(r.self&&Math.hypot(p.x-packet.x,p.y-packet.y)<220&&Math.hypot(r.self.x-packet.x,r.self.y-packet.y)>230&&Date.now()-lastUpdate>1200){
   lastUpdate=Date.now();
   const q=center(Math.floor(r.self.x/32),Math.floor(r.self.y/32));
   if(Frontier.huntAt(q)){Frontier.activateHunt(q);place(p,q.gx,q.gy);path=[];Frontier.chegou();updateCamera(0,true)}
  }
 }catch(e){
  msg(friendly(e));connection(false);
  // O pacote espera a rede voltar e vai de novo, sem contar duas vezes. Mas se o servidor responde e recusa oito vezes seguidas, o problema é o
  // próprio pacote: ele sai, para o jogo não ficar preso em "Reconectando".
  if(inFlight&&!/fetch|network|abort|timed? ?out|rapido_demais|Load failed/i.test(e.message)&&++recusado>=8){recusado=0;inFlight=null}
  if(/session_replaced|authentication_required|refresh token|jwt/i.test(e.message)){endSession(true,friendly(e))}
 }finally{busy=false}
}
function endSession(clear,note){
 Ecos.clear();Salas.reset();
 serial++;online=false;if(clear)forget();
 online=false;self=null;peers.clear();lookup.clear();inFlight=null;pending=[];usos=[];ecoHits=[];rev=-1;chosen=null;partyState=null;drawParty();
 window.RHUNT?.desligar?.();Armory.disconnect();display();hideEntry();warn.hidden=true;
 window.rpResetLobby?.();
 window.RPWelcome.home(note);
}
async function signOut(switching=false){
 if(joining)return;
 lock(true);
 try{
  if(online){
   if(busy)await waitForTick();
   if(!online)return;
   await rpc('leave');
  }
  try{if(session)await req('/auth/v1/logout?scope=local',{},await access())}catch{}
  endSession(true,switching?'Entre com outra conta.':'')
 }catch(e){
  if(expired(e))endSession(true,accountError(e));
  else msg(friendly(e))
 }finally{lock(false)}
}
$id('rp-logout').onclick=()=>signOut();
// Resetar personagem: pede a palavra RESETAR, o servidor zera o herói ativo e a página recarrega com ele no nível 1.
$id('rp-reset').onclick=async()=>{
 if(!online||!p){notify('Entre no mundo para resetar o personagem.');return}
 if(!Frontier.town(p)){notify('Volte para a cidade para resetar o personagem.');return}
 const r=prompt('Resetar '+p.c.name+'?\n\nEle volta ao nível 1, sem equipamento e com a mochila vazia. O ouro e o depot são da conta e continuam com você. Não dá para desfazer.\n\nDigite RESETAR para confirmar.');
 if(r==null)return;if(r.trim().toUpperCase()!=='RESETAR'){notify('Reset cancelado.');return}
 try{const a=await doing('recomecar',{confirma:'RESETAR'});if(a.erro){notify(a.erro==='longe_da_vila'?'Volte para a cidade para resetar o personagem.':'Não foi possível resetar agora.');return}location.reload()}catch{notify('Sem resposta do servidor. Tente de novo.')}
};
// @include excluir-heroi.js
// @include vip.js
// @include offline.js
// Lobby: "Excluir personagem" volta o herói ao começo (nível 1, kit inicial, sem abates, itens nem Poeira). Nome e skin ficam; o ouro e o depot são da conta.
// Quem zera é o servidor (op excluir). Se for o herói em uso, entra de novo com a ficha nova.
const excluirBtn=document.createElement('button');excluirBtn.type='button';excluirBtn.id='rp-lobby-excluir';excluirBtn.textContent='Excluir personagem';excluirBtn.hidden=true;
let excluirClasse=null;
window.rpLobbyEscolheu=c=>{if(!excluirBtn.isConnected)document.getElementById('rp-lobby-play')?.before(excluirBtn);excluirClasse=c;const v=profile?.characters?.[c.id];excluirBtn.hidden=!session||!v||!(v.level>1||v.xp>0||v.kills>0||(v.equipment&&Object.keys(v.equipment).length))};
excluirBtn.onclick=async()=>{
 const c=excluirClasse,v=c&&profile?.characters?.[c.id];if(!v||joining)return;
 if(!await RPExcluir.pergunta(c,v)||joining||!session)return;
 const st=document.getElementById('rp-lobby-status');lock(true);excluirBtn.disabled=true;
 try{
  const r=await rpc('excluir',{class_id:c.id});
  profile=r.state;
  if(online&&p.id===c.id){desired={c,skin:costumes[c.id]||skinList(c)[0][0],go:()=>{}};await join(v.nick||label(c))}
  window.rpLobbyEscolheu(c);if(st)st.textContent=c.name+' recomeçou do nível 1.';msg(c.name+' recomeçou do nível 1.')
 }catch(e){const t=/team_locked_in_combat/.test(e.message)?'Saia do combate antes de excluir.':friendly(e);if(st)st.textContent=t;msg(t)}
 finally{excluirBtn.disabled=false;lock(false)}
};
window.RPWorld={play,initial,signIn,signOut,pedirSenha,trocarSenha,info,api,live:()=>online,veteran:()=>!!profile?.characters?.cent,hasSession:()=>!!profile&&!!session,
 last:()=>profile?.last,user:()=>{try{return session?.user?.id||JSON.parse(atob(session.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).sub||null}catch{return null}},status:()=>({online,players:peers.size+Number(online),classId:online?p.id:null})};
let returning=false,nextReturn=0,lastRiskAt=-Infinity
function canHit(id){
 const v=peers.get(id)
 if(window.RPGvg?.active())return RPGvg.podeBater(v)
 return !!(self?.pvp&&self.hp>0&&v?.pvp&&v.hp>0&&p?.level>=50&&v.level>=50&&!isPartyMember(id))
}
function updateMode(){
 if(!online||!p)return
 const on=!!self?.pvp&&p.level>=50
 btn.toggleAttribute('data-pvp',on)
 if(on)btn.textContent='PvP · '+(p.guardHunt?'Revide ON':'Revide OFF')
 else btn.textContent='Online '+(peers.size+1)
 const guard=$id('rp-protect');guard.disabled=!on||Salas.active();guard.checked=on&&!!p.guardHunt
 const z=Frontier.huntAt(p)
 // Mapa normal: só você e a sua party. Mapa PvP: todos juntos. Quem escolhe é a Casa de Caça (regras-hunt.js); aqui só aparece qual é.
 $id('rp-odds').textContent=Salas.active()?'Sala protegida':z?.id&&!z.room?(on?'Mapa PvP':'Mapa normal')+' · '+HuntRules.description(z,on):
   p.level<50?'Mapa PvP a partir do nível 50.':'Na Casa de Caça você escolhe entre o mapa normal e o mapa PvP.'
}
async function command(op,payload){
 const stamp=serial
 if(!online||joining)return false
 while(busy)await waitForTick()
 if(!online||joining||stamp!==serial)return false
 if(payload.counter&&(!p.guardHunt||self?.attacker!==payload.target||!canHit(payload.target)))return false
 busy=true
 try{
   const r=window.RPGvg?.active()&&op==='hit'?await RPGvg.golpe(payload):await rpc(op,payload)
   if(stamp!==serial||!online)return false
   apply(r)
   if(r.hit){
     p.immune=0;if(!window.RPGvg?.active())p.batalhaPvp=worldTime
     const v=peers.get(r.hit.target)
     if(v){float(v.x,v.y-42,'-'+r.hit.damage,'#ffac77');burst(v.x,v.y-17,'#d9b17a',8);face(p,v.x-p.x,v.y-p.y);action(p,'attack',.45)}
     if(p.id==='monk'&&Number.isInteger(r.hit.mongePvp)){
      p.mongePvp=r.hit.mongePvp
      if(!p.mongePvp){
       p.duplaAte=worldTime+.27
       float(p.x,p.y-47,'Golpe Duplo','#82e9ff')
       // O servidor já somou os três impactos. Aqui só entram as duas poses.
       const dono=p
       for(let i=0;i<2;i++)RPArte.depois(.07+i*.12,()=>{
        if(p===dono&&!p.dead&&v?.hp>0&&peers.get(v.id)===v&&distPvp(v)<=1)action(p,i?'attack':'attack2',.145)
       })
      }
     }
     const text=(payload.counter?'Revide · ':window.RPGvg?.active()?'GvG · ':'PvP · ')+(v?.nick||'Adversário')+' · '+r.hit.damage+' de dano'+(r.hit.knocked_out?' · derrotado':'')
     msg(text);log(text,'bad')
   }
   return true
 }catch(e){
   const tr={safe_zone:'Na cidade ninguém é atacado',out_of_range:'Alvo fora de alcance',cooldown:'Aguarde a recarga',pvp_not_allowed:'Os dois jogadores precisam estar em PvP',pvp_level:'PvP a partir do nível 50',team_locked_in_combat:'Modo bloqueado por 10 s após combate ou 3 s após a troca',party_friendly_fire:'Jogador pertence à sua party',target_immune:'Jogador imune: acabou de chegar'}
   if(!payload.counter){msg(tr[e.message]||e.message);notify(tr[e.message]||e.message)}
   return false
 }finally{busy=false}
}
// O mapa escolhido na Casa de Caça ('pve' ou 'pvp') vai junto da chegada e fica até sair. Não dá para trocar lá dentro.
let modoMapa=null
function viajaCom(modo,viaja){modoMapa=modo;try{viaja()}finally{modoMapa=null}}
function trocouDeMapa(){
 if(self.pvp){notify('Mapa PvP · Quem não é da sua party é inimigo.');log('Mapa PvP · Quem não é da sua party é inimigo.','bad')}
 else if(p)p.guardHunt=false
 updateMode()
}
function counter(){
 if(returning||!p?.guardHunt||p.dead||!self?.risk||Salas.active()||performance.now()<nextReturn)return
 const id=self.attacker
 if(!id||!canHit(id))return
 const v=peers.get(id),reach=p.id==='arch'?7:['mage','pyro','clerig'].includes(p.id)?3:1
 if(Math.max(Math.abs(Math.floor(self.x/32)-Math.floor(v.x/32)),Math.abs(Math.floor(self.y/32)-Math.floor(v.y/32)))>reach)return
 returning=true;nextReturn=performance.now()+875
 command('hit',{target:id,counter:true}).finally(()=>{returning=false})
}
$id('rp-protect').onchange=e=>{
 if(p)p.guardHunt=!!self?.pvp&&e.target.checked
 updateMode()
 if(p?.guardHunt)counter()
}
function hit(){
 if(Salas.active()||Frontier.town(p)){notify('Área protegida');return}
 if(!canHit(chosen)){ui.hidden=false;msg(p.level<50?'PvP a partir do nível 50.':'Selecione um adversário em PvP fora da sua party.');return}
 prenderPvp(chosen);command('hit',{target:chosen})
}
// PvP de verdade: com o modo PvP ligado, clicar num jogador em PvP prende o alvo, como num monstro. O herói vira para ele,
// chega perto e bate sozinho (golpe básico a cada 0,9 s), e as habilidades usadas com ele a até 3 SQMs também o acertam.
// O servidor decide dano, alcance e recarga (world_command → hit). Esc, escolher um monstro ou o alvo sair de PvP soltam o alvo.
let alvoPvp=null,proxGolpe=0,perseguindo=false,proxRota=0
const alcancePvp=id=>({arch:7,mage:3,pyro:3,clerig:3,lance:2})[id]||1
const distPvp=v=>Math.max(Math.abs(Math.floor(p.x/32)-Math.floor(v.rx/32)),Math.abs(Math.floor(p.y/32)-Math.floor(v.ry/32)))
function prenderPvp(id){if(!canHit(id))return false;if(alvoPvp!==id){alvoPvp=id;target=null;auto=false;notify('Atacando '+(peers.get(id)?.nick||'jogador'))}return true}
function soltarPvp(){if(!alvoPvp)return;alvoPvp=null;if(perseguindo){path=[];perseguindo=false}}
function rivalPvp(){
 if(!alvoPvp)return null
 const v=peers.get(alvoPvp)
 if(!v||!canHit(alvoPvp)||Salas.active()&&!window.RPGvg?.active()||!p||p.dead){soltarPvp();return null}
 return v
}
function lutarPvp(){
 if(!online||!p||paused)return
 if(alvoPvp&&target&&!target.dead&&!target.fantasma)soltarPvp()
 const v=rivalPvp();if(!v||Frontier.town(p))return
 const d=distPvp(v),alc=alcancePvp(p.id),mao=directionInput()
 if(d<=alc){
  if(perseguindo){path=[];perseguindo=false}
  if(!p.step&&!path.length)face(p,v.rx-p.x,v.ry-p.y)
  if(!busy&&!p.step&&performance.now()>=proxGolpe){proxGolpe=performance.now()+(p.id==='monk'&&p.corAte>worldTime&&!window.RPGvg?.active()?720:900);firma(.35);command('hit',{target:alvoPvp})}
 }else if(d<=14&&!mao.dx&&!mao.dy&&(!path.length||perseguindo)&&performance.now()>=proxRota){
  proxRota=performance.now()+450
  const rota=pathfind(p,{x:v.rx,y:v.ry},alc)
  if(rota?.length){path=rota;perseguindo=true}
 }
}
setInterval(lutarPvp,100)
window.addEventListener('rp-habilidade',e=>{
 const k=e.detail;if(!['q','e','r','f'].includes(k)||p?.id==='monk'&&(k==='e'||k==='r'))return
 const v=rivalPvp();if(!v||distPvp(v)>Math.max(3,alcancePvp(p.id))||Frontier.town(p))return
 command('hit',{target:alvoPvp,tecla:k})
})
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&alvoPvp){soltarPvp();notify('Alvo solto')}})
$id('rp-hit').onclick=hit;hud.onclick=hit;$id('rp-save').onclick=()=>msg(online?'O servidor já guarda cada passo seu.':'Entre para jogar');
const prevRespawn=$id('respawn').onclick;$id('respawn').onclick=async e=>{if(online&&self?.hp===0){try{const r=await rpc('respawn');apply(r);if(self.hp===0){notify('Aguarde 8 segundos para renascer');return}}catch(err){msg(err.message);return}}prevRespawn(e);if(online)doing('renascer').then(a=>{const d=a?.detalhe;if(d?.perdeu){const m='Morte: −'+d.perdeu.toLocaleString('pt-BR')+' de XP'+(d.bencao?' (bênção usada)':'')+(d.nivel<p.level?' · nível '+d.nivel:'');notify(m);log(m,'bad')}}).catch(()=>{})};
cv.addEventListener('pointerdown',e=>{if(!online||paused||window.RPVarkhun?.active()||Frontier.town(p)&&Frontier.interactive(eventXY(e)))return;const o=eventXY(e);const v=[...peers.values()].filter(v=>v.hp>0&&Math.abs(v.rx-o.x)<24&&o.y>v.ry-48&&o.y<v.ry+8).sort((a,b)=>Math.abs(a.rx-o.x)-Math.abs(b.rx-o.x))[0];if(v){e.preventDefault();e.stopImmediatePropagation();const twice=e.button===0&&lastTap.id===v.id&&performance.now()-lastTap.t<450;lastTap={id:v.id,t:performance.now()};chosen=v.id;display();if(twice)return peerMenuOpen(v,e);if(!prenderPvp(v.id))notify(v.nick+' selecionado');if(e.button===2)hit();return}
 // Dois cliques em si mesmo: sair da party.
 if(e.button===0&&p&&partyState?.party_id&&Math.abs(p.x-o.x)<20&&o.y>p.y-48&&o.y<p.y+8){const twice=lastTap.id==='eu'&&performance.now()-lastTap.t<450;lastTap={id:'eu',t:performance.now()};if(twice){e.preventDefault();e.stopImmediatePropagation();peerMenuOpen(null,e)}}},true);
// Clique duplo num jogador: menu com as ações de party.
let lastTap={id:null,t:0};
const peerMenu=document.createElement('div');peerMenu.id='rp-peer-menu';peerMenu.hidden=true;peerMenu.setAttribute('role','menu');document.body.append(peerMenu);
{const st=document.createElement('style');st.textContent='#rp-peer-menu{position:fixed;z-index:100000;min-width:168px;padding:5px;display:grid;gap:4px;background:linear-gradient(#171821f7,#0e0f14f7);border:1px solid #a68956;border-radius:4px;box-shadow:0 6px 16px #000a;color:#efe2c2;font:600 12px/1.2 system-ui}#rp-peer-menu[hidden]{display:none}#rp-peer-menu b{padding:3px 6px 5px;border-bottom:1px solid #34374b;color:#fff3d4;font-size:12px;white-space:nowrap}#rp-peer-menu button{all:unset;box-sizing:border-box;width:100%;padding:8px 9px;border-radius:3px;cursor:pointer;color:#efe2c2;font:600 12px/1.2 system-ui}#rp-peer-menu button:hover,#rp-peer-menu button:focus-visible{background:#2c2e3c;color:#fff}#rp-peer-menu span{padding:6px 9px;color:#a9a48d;font-weight:500}';document.head.append(st)}
function peerMenuOpen(v,e){
 const mine=!!partyState?.party_id,leader=mine&&mandaNaParty(),member=!!v&&isPartyMember(v.id),rows=[];
 if(v&&!member)rows.push(!mine||leader?['Convidar para a party',()=>partyRequest('invite',{target:v.id})]:['Só o líder da party convida']);
 if(v&&member)rows.push(leader?['Remover da party',()=>partyRequest('kick',{target:v.id})]:[v.id===partyState.leader?'Líder da sua party':'Está na sua party']);
 if(mine)rows.push(['Sair da party',()=>partyRequest('leave')]);
 if(v&&window.RPGuilda){peerMenu.hidden=true;RPGuilda.inspecionar(v,rows);return}
 if(!rows.length)return;
 peerMenu.replaceChildren();const h=document.createElement('b');h.textContent=v?v.nick+' · Nv. '+v.level:(p.nick||p.c.name)+' · você';peerMenu.append(h);
 for(const [text,fn] of rows){const b=document.createElement(fn?'button':'span');b.textContent=text;if(fn){b.type='button';b.setAttribute('role','menuitem');b.onclick=()=>{peerMenu.hidden=true;fn()}}peerMenu.append(b)}
 peerMenu.hidden=false;
 peerMenu.style.left=Math.max(6,Math.min(innerWidth-peerMenu.offsetWidth-6,e.clientX+8))+'px';peerMenu.style.top=Math.max(6,Math.min(innerHeight-peerMenu.offsetHeight-6,e.clientY+8))+'px'
}
document.addEventListener('pointerdown',e=>{if(!peerMenu.hidden&&!e.target.closest('#rp-peer-menu')&&performance.now()-lastTap.t>60)peerMenu.hidden=true},true);
window.addEventListener('keydown',e=>{if(e.key==='Escape')peerMenu.hidden=true});
window.addEventListener('keydown',e=>{if(!online||paused||/INPUT|TEXTAREA/.test(e.target?.tagName||''))return;if(e.key?.toLowerCase()==='v'){e.preventDefault();hit()}},true);

// Party: authenticated server-side membership, invitations and leader controls.
const partyStyle=document.createElement('style');partyStyle.textContent='#rp-party{margin-top:8px;padding:7px;border:1px solid #957b50;background:#171821;color:#ebd7ae;font-size:11px}#rp-party-members{display:grid;gap:4px;margin:4px 0}#rp-party-status,#rp-party-invite,#rp-party-out{margin:4px 0;line-height:1.4}.rp-party-member{display:flex;align-items:center;justify-content:space-between;gap:6px}.rp-party-member span{overflow-wrap:anywhere}#rp-party button{min-height:29px;margin:2px;border:1px solid #856c42;background:#25262f;color:#eedbb6}#rp-party-invite span{display:block;color:#f6cf83}#rp-party-invite:empty,#rp-party-out:empty{display:none}';
document.head.append(partyStyle);
const partyBox=document.createElement('section');partyBox.id='rp-party';partyBox.innerHTML='<b>Party (5 jogadores)</b><div id="rp-party-status"></div><div id="rp-party-members"></div><div id="rp-party-invite"></div><div id="rp-party-out"></div><button id="rp-party-send" type="button">Convidar alvo</button><button id="rp-party-leave" type="button">Sair da party</button>';
$id('rp-connected').append(partyBox);
let partyState=null,partyBusy=false,lastInvite='',partySignature='';
// O status da party vai de carona no pedido do jogo (`pt`, servidor/menos-peso.sql): mesma resposta e mesmo ritmo de rp_pixel_party, sem um
// pedido à parte a cada meio segundo. semCarona: até quando perguntar pelo caminho antigo (servidor ainda sem isso, ou arena da GvG).
let partyAt=0,partyVista=-1e9,partyVez=0,semCarona=0;
const partyPacote=()=>({alvo:myTarget(),...(window.RPDev?{dev:RPDev.lista(),golpes:RPDev.golpes()}:{})});
function levaParty(packet){
 const t=performance.now();if(partyBusy||t<semCarona||t-partyAt<Math.max(430,ritmoParty()-70))return null;
 partyAt=t;packet.pt=partyPacote();return partyVez
}
// vez: a que levaParty devolveu. Um convite, aceite ou saída no meio do caminho vale mais que esta resposta.
function trazParty(vez,r){
 if(vez==null)return;
 if(!r||typeof r.pt!=='object'||!r.pt){semCarona=performance.now()+30000;return}
 partyVista=performance.now();if(vez===partyVez&&!partyBusy)partyNova(r.pt)
}
function partyNova(next){partyState=next;if(next)next.visto=performance.now();try{window.RPDev?.party(next?.members)}catch{};drawParty();window.dispatchEvent(new Event('rp-party'))}
const errors={enter_online_first:'Entre no mundo primeiro.',target_offline:'Jogador offline.',already_in_party:'Jogador já está em uma party.',leader_only:'Somente o líder pode convidar ou remover.',party_full:'Party cheia.',party_level_gap:'A diferença entre o maior e o menor nível da PT pode ser de até 5 níveis.',invite_pending:'Este jogador já tem um convite.',invite_expired:'Convite expirado.',leader_offline:'Líder offline.',rapido_demais:'Muitos pedidos seguidos. Aguarde alguns segundos.'};
function isPartyMember(id){return !!id&&!!partyState?.members?.some(m=>m.id===id)}
// Com o líder fora do jogo, qualquer um da party convida e remove; o servidor passa a liderança para ele (sem-host.sql).
function mandaNaParty(){return partyState?.leader===self?.id||!!partyState?.party_id&&!partyState.members?.find(m=>m.id===partyState.leader)?.online}
function refreshPartyControls(){const send=$id('rp-party-send');if(!send)return;send.disabled=!online||!chosen||isPartyMember(chosen)||(!!partyState?.party_id&&!mandaNaParty());$id('rp-party-leave').hidden=!partyState?.party_id;}
async function partyRequest(op,payload={}){
 if(!online||op==='status'&&partyBusy)return;
 // Um clique nunca se perde: espera a consulta automática em andamento.
 for(let i=0;i<80&&partyBusy;i++)await new Promise(ok=>setTimeout(ok,50));
 if(!online||partyBusy)return;const sequence=serial;partyBusy=true;partyVez++;refreshPartyControls();
 try{const next=await req('/rest/v1/rpc/rp_pixel_party',{op,payload},await access());if(sequence!==serial||!online)return;partyNova(next);if(op!=='status')msg(op==='invite'?'Convite enviado.':op==='accept'?'Entrou na party.':op==='leave'?'Saiu da party.':'Party atualizada.');}
 catch(e){if(op!=='status'&&sequence===serial){msg(errors[e.message]||e.message);partyToast(errors[e.message]||e.message)}}
 finally{partyBusy=false;refreshPartyControls();}
}
// Convite de party na tela: cartão no topo, com Aceitar/Recusar e o tempo que resta, e avisos curtos do que mudou no grupo.
const partyPop=document.createElement('section');partyPop.id='rp-party-pop';partyPop.hidden=true;partyPop.setAttribute('role','alertdialog');partyPop.setAttribute('aria-live','assertive');
partyPop.innerHTML='<small>Convite de party</small><b id="rp-pop-nick" translate="no"></b><span id="rp-pop-text">chamou você para o grupo</span><i id="rp-pop-bar"><em></em></i><div><button type="button" class="ok" data-op="accept">Aceitar</button><button type="button" data-op="decline">Recusar</button></div>';
document.body.append(partyPop);
const partyToastBox=document.createElement('div');partyToastBox.id='rp-party-toast';partyToastBox.setAttribute('aria-live','polite');document.body.append(partyToastBox);
let popTimer=0,popKey='',seenOut=new Set(),seenMembers=null,seenParty=false;
function partyToast(text){const t=document.createElement('p');t.textContent=text;partyToastBox.append(t);setTimeout(()=>t.classList.add('fora'),3600);setTimeout(()=>t.remove(),4100);while(partyToastBox.children.length>3)partyToastBox.firstChild.remove()}
for(const b of partyPop.querySelectorAll('button'))b.onclick=()=>{partyPop.hidden=true;popKey='';clearInterval(popTimer);partyRequest(b.dataset.op)};
function partyScreen(){
 const inv=partyState?.invitation,key=inv?inv.from+'|'+inv.expires_at:'';
 if(key!==popKey){popKey=key;clearInterval(popTimer);partyPop.hidden=!inv;
  if(inv){$id('rp-pop-nick').textContent=inv.nick;const end=Date.parse(inv.expires_at)||Date.now()+30000,total=Math.max(1000,end-Date.now()),bar=partyPop.querySelector('em');
   const tick=()=>{const left=end-Date.now();bar.style.width=Math.max(0,left/total*100)+'%';if(left<=0){clearInterval(popTimer);partyPop.hidden=true}};tick();popTimer=setInterval(tick,250)}}
 const out=new Set((partyState?.outgoing||[]).map(v=>v.nick));for(const n of out)if(!seenOut.has(n))partyToast('Convite enviado para '+n+' · aguardando resposta');seenOut=out;
 const mem=new Set((partyState?.members||[]).filter(m=>m.id!==self?.id).map(m=>m.nick)),inParty=!!partyState?.party_id;
 if(inParty&&!seenParty&&seenMembers)partyToast('Você entrou na party');else if(inParty&&seenMembers)for(const n of mem)if(!seenMembers.has(n))partyToast(n+' entrou na party');
 seenMembers=partyState?mem:null;seenParty=inParty;
}
function drawParty(){
 const signature=JSON.stringify(partyState);if(signature!==partySignature){partySignature=signature;
 const st=$id('rp-party-status'),members=$id('rp-party-members'),invite=$id('rp-party-invite'),out=$id('rp-party-out');
 const limite=window.RPCalibragem?.config()?.party?.distancia,grupo=partyState?.members||[],minimo=Math.max(1,Math.max(...grupo.map(m=>m.level))-limite);
 st.textContent=partyState?.party_id?'Grupo ativo · '+grupo.length+'/'+RPDungeon.G.party.max:'Sem grupo';
 if(limite)st.textContent+=grupo.some(m=>m.level<minimo)?' · Abaixo do nível '+minimo+' caça separado.':' · Diferença máxima de '+limite+' níveis';
 members.replaceChildren();invite.replaceChildren();out.replaceChildren();
 for(const m of partyState?.members||[]){const row=document.createElement('div');row.className='rp-party-member';const name=document.createElement('span');name.textContent=(m.leader?'★ ':'')+m.nick+' · Nv. '+m.level+' · '+(m.online?m.hp+'%':'Offline');row.append(name);
 if(mandaNaParty()&&m.id!==self?.id){const k=document.createElement('button');k.type='button';k.textContent='Remover';k.onclick=()=>partyRequest('kick',{target:m.id});row.append(k)}members.append(row);}
 if(partyState?.invitation){const inv=partyState.invitation,t=document.createElement('span');t.textContent=inv.nick+' convidou você';invite.append(t);for(const [label,op] of [['Aceitar','accept'],['Recusar','decline']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>partyRequest(op);invite.append(b)}const key=inv.from+'|'+inv.expires_at;if(key!==lastInvite)lastInvite=key;}
 else lastInvite='';
 if(partyState?.outgoing?.length)out.textContent='Convites pendentes: '+partyState.outgoing.map(v=>v.nick).join(', ');

 partyScreen();
 }
 refreshPartyControls();$id('rp-hit').disabled=!canHit(chosen);
}
$id('rp-party-send').onclick=()=>chosen&&partyRequest('invite',{target:chosen});
$id('rp-party-leave').onclick=()=>partyRequest('leave');
// Em party o status vem a cada 0,5 s (posição, vida, mana e alvo de cada membro, servidor/grupo.sql); fora dela, a cada 2,5 s.
// Cada um manda o próprio alvo, que o auto farm de quem segue o líder usa. Quase sempre vai de carona (levaParty); o pedido à parte fica para
// a arena da GvG, para o servidor sem a carona e para quando o pedido do jogo está há 3 s sem resposta.
// O monstro do golpe: o que o ataque ou a habilidade acabou de mirar (p.alvoGolpe, posto em game.js e arts.js); senão, o alvo marcado.
// O monstro do golpe: o que o ataque ou a habilidade acabou de mirar (p.alvoGolpe, posto em game.js e arts.js); senão, o alvo marcado.
// Monstro da caçada: o número dele (igual em todas as telas). Monstro de teste do menu Dev (número negativo, de cada tela):
// 500000 + o número dele, se é meu; 700000 + o número no jogo do dono, se é a cópia do de outro (veja monstroDoGolpe).
function alvoGolpe(){
 const u=p?.alvoGolpe;return numeroDoMonstro(u&&u.ate>worldTime?u.m:typeof target!=='undefined'?target:null)
}
function numeroDoMonstro(t){
 if(!t||!Number.isInteger(t.index))return undefined;
 if(t.index>=0)return t.index<500000?t.index:undefined;
 const n=Math.abs(t.devDono?t.devU:t.index);return Number.isInteger(n)&&n<200000?(t.devDono?700000:500000)+n:undefined
}
function monstroDoGolpe(o,alvo){
 if(!Number.isInteger(alvo))return null;
 if(alvo<500000)return monsters.find(x=>x.index===alvo)||null;
 if(alvo<700000){const u=-(alvo-500000);return monsters.find(x=>x.devDono===o.id&&x.devU===u)||null}
 const u=-(alvo-700000);return monsters.find(x=>!x.devDono&&x.cfg?.dev&&x.index===u)||monsters.find(x=>x.devU===u&&x.devDono!==o.id)||null
}
// @include ao-vivo.js
// @include chat.js
function myTarget(){try{return target&&!target.dead&&!target.cfg?.room&&Number.isInteger(target.index)?target.index:null}catch{return null}}
// De quanto em quanto tempo pergunta pela party: com monstro de teste na tela, meio segundo; todos por perto e no canal ao vivo, 1,5 s.
const ritmoParty=()=>{const l=partyState?.party_id&&partyState.members;return !l?2500:window.RPDev?.lista?.()?.length||l.some(m=>m.dev?.length)?0:noCanal()&&l.every(m=>m.id===self?.id||peers.has(m.id))?1450:950};
setInterval(()=>{if(online){if(window.RPVarkhun?.active())return;const t=performance.now(),direto=t<semCarona||!!window.RPGvg?.active();if(t-partyAt>=(direto?Math.max(450,ritmoParty()):Math.max(3000,partyVista-partyAt+3000))){partyAt=t;partyRequest('status',partyPacote())}}else if(partyState){partyState=null;drawParty();window.dispatchEvent(new Event('rp-party'))}},500);

// Vida de um jogador por perto, em %: a que ele mandou na luta (luta-junta.js) ou, na sala de chefe, a da sala. Fora disso não se sabe por aqui.
const vidaViva=v=>!v?null:v.vp!=null&&performance.now()-(v.lutaEm||0)<2500?v.vp:Salas.active()?v.hp:null;

// O corpo entra na ordem de profundidade do mapa, junto com criaturas e objetos. O nome fica por cima.
// Party em azul: nome e barra de vida (os meus também, quando estou em party).
const PARTY_BLUE='#3f9dff',PARTY_NAME='#9fd2ff';
function peerActors(){
 if(!online||!p)return [];
 const now=performance.now(),out=[];
 for(const v of peers.values()){
  glide(v,now);if(inView(v.rx-48,v.ry-80,96,100))out.push({kind:'peer',y:v.ry,v,now})
 }
 return out
}
// Pose de cada tecla no corpo do aliado, quando não é a de ataque, e quanto ela dura.
const POSE={clerig:{q:['attack',.5],a:['attack',.5]},arch:{f:['alto',.45]},monk:{q:['sopro',.72]}};
function drawPeer({v,now}){
 // Voltou a andar: a pose do golpe acaba (o herói para para bater, game.js).
 const pose=(POSE[v.class_id]?.[v.gesto]?.[1]||.45)*1000,solto=v.walking&&now-((v.animUntil||-1e9)+10-pose)>190;
 const soCor=v.gesto==='r'&&(v.class_id==='monk'||v.class_id==='dwarf'),casting=(v.attacking||v.animUntil>now&&!soCor)&&!solto,doi=!casting&&v.dorAte>now,[qual,dura]=doi?['hurt',.24]:v.animUntil>now&&POSE[v.class_id]?.[v.gesto]||['attack',.45],furia=v.class_id==='viking'&&v.furiaAte>worldTime&&v.hp>0;
 const o={id:v.class_id,dono:v,corAte:v.corAte,appearance:v.outfit,x:v.rx,y:v.ry,dir:v.dir,flip:v.flip,moving:v.walking,dead:v.hp<=0,phase:0,action:casting||doi?qual:null,actionStart:worldTime-(doi?dura-(v.dorAte-now)/1000:v.animUntil>now?dura-(v.animUntil-now)/1000:.17),actionEnd:worldTime+.1,actionDur:dura,furia};
 if(furia&&v.corpo)RPArte.viking.furia(v.corpo);
 if(!o.dead)ellipse(ctx,o.x,o.y,13,5,'#242b2266');
 if(v.mira&&v.mira.ate>now&&!o.dead&&!solto)face(o,v.mira.x-o.x,v.mira.y-o.y);
 RPFull.remote(o,v);window.RPClerig?.pose(o,v);
 if(solto){if(o.fullMotion&&o.fullMotion.k!=='throw')o.fullMotion=null;RPFull.solta?.(o)}
 // Jogador selecionado: contorno verde em volta do corpo, como o contorno dos elites (antes era um quadrado no chão).
 if(v.id===alvoPvp&&!o.dead)Elites.contorno(ctx,o,worldTime,'#ff5a4a');else if(v.id===chosen&&!o.dead)Elites.contorno(ctx,o,worldTime,'#5fe07a');
 sprite(ctx,o,worldTime)
}
const oldRender=render;render=function(){
 oldRender();if(!online||!p||!peers.size)return;
 ctx.save();cameraTransform(1,0,0,1,-camera.drawX,-camera.drawY);ctx.textAlign='center';ctx.font='12px Jersey,monospace';
 const escolhido=p.id==='clerig'?window.RPClerig?.escolha():null;
 for(const v of peers.values()){
  if(!inView(v.rx-48,v.ry-80,96,100))continue;
  const x=Math.round(v.rx),y=Math.round(v.ry),ally=isPartyMember(v.id),sobe=barraHeroi(v.class_id,v.outfit)-47,gvg=window.RPGvg?.active()&&v.lado,color=gvg?(v.lado===RPGvg.lado()?PARTY_NAME:'#ff8a7a'):ally?PARTY_NAME:v.pvp?'#ff9a8a':'#bfe1b2';
  ctx.lineWidth=2;ctx.strokeStyle='#141917';ctx.cru=true;ctx.strokeText(v.nick,x,y-51-sobe);ctx.fillStyle=color;ctx.fillText(v.nick,x,y-51-sobe);ctx.cru=false;
  window.rpTagGuilda?.(ctx,v.guilda,v.cargo,x,y-62-sobe);ctx.font='12px Jersey,monospace';
  ctx.fillStyle='#151917';ctx.fillRect(x-18,y-47-sobe,36,5);const vida=ally?(vidaViva(v)??partyState?.members?.find(m=>m.id===v.id)?.vida??v.hp):v.hp;ctx.fillStyle=ally?PARTY_BLUE:color;ctx.fillRect(x-17,y-46-sobe,34*Math.max(0,Math.min(100,vida))/100,3);
  // Clériga: a cruz ao lado da vida marca quem ela escolheu curar.
  if(ally&&escolhido===v.id){ctx.fillStyle='#141917';ctx.fillRect(x-29,y-49-sobe,9,9);ctx.fillStyle='#a5f28f';ctx.fillRect(x-26,y-48-sobe,3,7);ctx.fillRect(x-28,y-46-sobe,7,3)}
 }
 ctx.restore()
};
// The browser predicts a nonlethal hit. The server resolves simultaneous kills and rewards.
// `mudo`: golpe que não fere (imune), mandado só para a runa (runas.js) ter a vez dela.
function registerHit(m,n,force,mudo){
 if(!online||m.dead||m.passive||!Number.isFinite(n)||n<=0&&!mudo||pending.length>90)return;
 if(m.cfg.room){Salas.hit(m,n,force);return}
 force=Math.round(force*1e4)/1e4;
 if(m.cfg.echo){
  const it=ecoHits.find(v=>v[0]===m.sid);if(it)it[1]+=force;else ecoHits.push([m.sid,force])
 }else{
  const it=pending.find(v=>v[0]===m.index&&v[1]===(m.wGeneration||0));
  if(it)it[2]+=force;else pending.push([m.index,m.wGeneration||0,force])
 }
 apressa();if(mudo)return;
 m.hp=Math.max(1,m.hp-n);window.RPSom?.combat?.impact(m,true);m.aggro=true;
 float(m.x,m.y-42,'-'+n,'#ffe3ae');burst(m.x,m.y-20,'#e8b276',6);
 if(!m.pendingHit&&!m.bite&&!m.wind)action(m,'hurt',.24)
}
function mirror(m){
 if(!online||m.passive)return false;
 if(m.devDono)return true;// monstro de teste de um aliado: quem o move é a tela dele
 if(m.cfg.echo)return false;
 if(m.dead&&m.wDown)return true;
 return m.wReplica>performance.now()
}
// O que o servidor decidiu: ficha, recompensas, críticos, mana e Poeira. `rev` antiga é descartada.
function progress(r){
 window.RPRecargas?.receber(r)
 if(p?.id==='monk'&&!usos.length&&Number.isInteger(r.monge3))p.sequencia=r.monge3
 if(p?.id==='monk'&&r.recusas?.includes('r'))p.corAte=0
 if(r.stellar)Armory.stars.receive(r.stellar);
 for(const prize of r.premios||[])award(prize);
 if(r.caderno)window.RPCaderno?.receber(r.caderno);
 if(r.offline?.ultimo&&!joining)RPOffline.receber(r.offline,true); // o aparelho dormiu com a caçada aberta
 // Recompensa por ajuda (salas de chefe): ouro deixado por outra conta ou devolvido pelo servidor.
 for(const k of r.creditos||[]){
  const t=(k.motivo==='ajuda_recebida'?'Recompensa por ajuda'+(k.nota?.nick?' de '+k.nota.nick:''):'Recompensa por ajuda devolvida')+': +'+Math.floor(k.ouro).toLocaleString('pt-BR')+' ouro'
  notify(t);log(t,'good')
 }
 if(r.heroi&&r.rev>=rev){rev=r.rev;profile.characters[p.id]=r.heroi;window.rpAccount.update(r.heroi,!!r.erro)}
 for(const [i,n] of r.criticos||[]){
  const m=i==='eco'?Ecos.live():i==='sala'?Salas.boss():typeof i==='string'&&i.startsWith('sala:')?RPMecanicas.bicho(+i.slice(5)):lookup.get(i);
  if(m)float(m.x,m.y-57,n>0?'Crítico +'+n:'Crítico','#ffd65c');
  {const s=p?.rpg,q=.5+(s?.critdano||0)/100;if(s?.passivas?.demon)RPPassivas.critico(n*(1+q)/q,s)} // o servidor manda só o que o crítico somou
 }
 for(const [i,k,n,g] of r.runas||[]){const m=i==='eco'?Ecos.live():i==='sala'?Salas.boss():lookup.get(i);if(m&&(g==null||g===(m.wGeneration||0)))window.RPRunas?.bate(m,k,n)}
 for(const [i,n,g] of r.sangrias||[]){
  const m=i==='eco'?Ecos.live():i==='sala'?Salas.boss():lookup.get(i);
  if(m&&(g==null||g===m.wGeneration))RPEncantos.sangria(m,n)
 }
 if(r.recusas?.length||r.mp!=null&&!usos.length&&Math.abs(p.mp-r.mp)>p.maxmp*.12)p.mp=Math.min(p.maxmp,Math.max(0,Math.round(+r.mp)));
}
function award(r){
 const m=r.modo==='eco'?Ecos.live():r.i==='ruptura'?RPRuptura.chefe():r.modo==='sala'?Salas.boss():lookup.get(r.i);
 if(m)rpClaim(m,r);
 else log(MOB_TYPES[r.criatura]?.name+' derrotado · +'+r.xp+' XP · +'+r.ouro+' ouro','good');
 if(r.modo==='eco')Ecos.paid();
 window.rupteryaRPG.received(r,m||p);window.RHUNT.shared(m||{cfg:{name:MOB_TYPES[r.criatura]?.name||'Criatura'}},r);
 if(r.partes>1)log('Party · recompensa dividida entre '+r.partes+' jogadores','good')
}
// A interface usa posições da lista visível. Só os pedidos da mochila usam as posições da ficha.
// A bolsa trancada e os troféus da casa têm listas próprias. Nunca procure outra cópia pelo nome.
function pedidoMochila(op,data){
 const pos=window.rupteryaRPG.posicaoMochila;
 if((op==='vender_lote'||op==='vender_caca')&&Array.isArray(data.pecas))
  return {...data,pecas:data.pecas.map(([n,...resto])=>[pos(n),...resto])};
 if(Number.isInteger(data.posicao)&&data.item&&!op.startsWith('trancada_'))
  return {...data,posicao:pos(data.posicao)};
 return data
}
// Ação avulsa: mochila, loja, forja, poção, descanso. Sempre termina com a ficha do servidor.
async function doing(op,data={}){
 if(!online||!p)throw Error('offline');
 const hero=p,stamp=serial,r=await rpc(op,pedidoMochila(op,data));
 if(stamp!==serial||hero!==p||!online)throw Error('session_replaced');
 progress(r);return r
}
// Troca de lugar que o servidor decide (entrar numa ruptura). Espera o pedido de posição que está no ar e segura os próximos até o herói estar no
// lugar novo: um deles chegando depois, com a posição da praça, valeria como "voltei para a cidade" e tiraria o herói de lá.
async function passa(op,data,muda){
 // `arrival`: acabou de viajar e o servidor ainda não confirmou o lugar
 for(const t=performance.now();busy||arrival&&performance.now()-t<3000;)await new Promise(ok=>setTimeout(ok,30))
 busy=true
 try{const r=await doing(op,data);if(!r.erro)muda(r);return r}finally{busy=false}
}
async function room(op,data={}){
 if(op!=='fight')return rpc('sala',{...data,op});
 noteF();
 data.usos??=usos.splice(0,40);
 const stamp=serial,packet={...data,op,rev,usos:aged(data.usos)},vezParty=levaParty(packet),r=await rpc('sala',(RPChat.leva(packet),packet));
 if(stamp===serial&&online){trazParty(vezParty,r);RPChat.traz(r);progress(r);if(r.quests)window.RPQuests?.servidor(r.quests)}
 return r
}
function worldState(r){
 progress(r);Ecos.server(r.eco);window.RPDungeon?.servidor(r);if(r.quests)window.RPQuests?.servidor(r.quests);
 RPCalibragem.juntos(r.cal||1); // quantos da party caçam juntos (servidor/hunts-party.sql): muda a vida e o golpe dos monstros, logo abaixo, em Elites.assign
 for(const [i,gen,units,wait,x,y,mine,act,flip,grade] of r.mobs||[]){
  const m=lookup.get(i);if(!m)continue;
  if(gen!==m.wGeneration){m.carry=0;m.warned=false;m.wHp=null}
  if(!wait)Elites.assign(m,grade);
  const hp=Ecos.toLife(m,units);if(wait>0&&!m.dead&&gen>m.wGeneration)window.RPSom?.combat?.remote(m,'death');
  m.wGeneration=gen;
  if(wait>0){
   if(!m.dead){settle(m);action(m,'death',.85)}
   m.wDown=m.dead=true;m.hp=0;m.moving=false;m.pendingHit=0;m.wind=m.bite=null;m.respawn=worldTime+wait/1000;
   if(target===m){target=null;auto=false;path=[]}continue
  }
  if(m.wDown){m.wDown=false;resetMob(m)}if(m.hp>hp&&x!=null&&!mine)window.RPSom?.combat?.remote(m,'hurt');
  // Só mostra dano quando a vida no servidor caiu desde a última atualização (golpe de outro jogador).
  // Se a vida do servidor não mudou, o número não se repete a cada atualização.
  if(m.hp>hp&&(m.wHp==null||hp<m.wHp))float(m.x,m.y-42,'-'+paraCima(m.hp-hp),'#ffcf8a');
  m.hp=hp;m.wHp=hp;
  if(x!=null&&!mine&&!m.dead){
   // Outra tela controla este monstro: aqui ele é uma cópia, que anda junto e repete cada golpe avisado (luta-junta.js).
   if(!mirror(m))RPLuta.vira(m);m.wReplica=performance.now()+1700;RPLuta.segue(m,x,y);// o servidor só passa o monstro para outro depois de 1,6 s
   if(!m.step&&!m.bite&&!m.wind)m.flip=!!flip;
   // Quem controla ainda está no jogo antigo e não avisa os golpes: toca só a pose do ataque, como antes.
   const golpe=act&&act!=='hurt',avisa=[...peers.values()].every(v=>RPLuta.novo(v));
   if(act&&!(golpe&&avisa)&&!m.bite&&!m.wind&&(!m.action||worldTime>=m.actionEnd)){if(golpe)window.RPSom?.combat?.remote(m,act);action(m,act,.38)}
  }else{if(m.wReplica)m.fila=[];m.wReplica=0}
 }
}
Object.assign(window.RPWorld,{
 // Ficha de um herói da conta (nível, ouro…), para o Lobby mostrar o nível em cada cartão.
 ficha:id=>profile?.characters?.[id]||null,
 aoVivo:()=>Vivo.estado(),classesPerto:()=>[...new Set([...peers.values()].map(v=>v.class_id))],
 // Para varkhun.js, que manda os próprios golpes: [[tecla, ms atrás]], e quantos deles o servidor já recebeu.
 usos:()=>aged(usos),usosFoi:n=>{usos.splice(0,n)},
 peerActors,drawPeer,doing,passa,registerHit,mirror,room,fraco,mediu,basicoMonge:()=>used('a'),
 // Para luta-junta.js: os jogadores por perto, os monstros pelo número, o relógio do servidor e o pedido adiantado.
 pares:()=>[...peers.values()],par:id=>peers.get(id),monstro:i=>lookup.get(i),monstroDe:monstroDoGolpe,relogio:serverNow,eu:()=>self?.id||session?.user?.id,daParty:isPartyMember,adianta,cobra,
 // O golpe também vai pelo canal ao vivo da party (ao-vivo.js), que chega antes; tem: este jogador está falando pelo canal.
 canal:(...x)=>Vivo.lance(...x),canalPet:(id,agiu)=>Vivo.pet(id,agiu),canalCura:n=>Vivo.cura(n),noCanal:v=>Vivo.tem(v),
 updateMode,viajaCom,pvp:()=>!!self?.pvp,alvoPvp:()=>{const v=rivalPvp();return v?{id:alvoPvp,x:v.rx,y:v.ry,nick:v.nick}:null},risk:()=>!!self?.risk&&performance.now()-lastRiskAt<2400,
 party:()=>partyState?.party_id,
 // Membros da party, menos eu. Quem está perto usa a posição ao vivo; os outros, a do último status.
 // A vida de quem está perto é a da luta, que chega a cada pedido (vidaViva); a do status é a de quem está longe.
 grupo:()=>(partyState?.party_id?partyState.members:[]).filter(m=>m.id!==self?.id).map(m=>{const v=peers.get(m.id);return {...m,online:m.online||!!v,perto:!!v,vida:vidaViva(v)??m.vida,x:v?v.rx:m.x,y:v?v.ry:m.y}}),
 lider:()=>partyState?.party_id?partyState.leader:null,
 // Onde o líder está e onde este herói está, vistos pelo servidor (servidor/segue-lider.sql). Só para quem segue: segue-lider.js.
 lugares:()=>partyState?.party_id&&'lugar' in partyState?{party:partyState.party_id,lider:partyState.lugar,eu:partyState.eu,visto:partyState.visto,nick:partyState.members.find(m=>m.leader)?.nick||''}:null,avisoParty:partyToast,
 souLider:()=>!!partyState?.party_id&&partyState.leader===self?.id,
 allies:()=>[...peers.values()].filter(v=>v.hp>0&&isPartyMember(v.id)).map(v=>({id:v.id,x:v.rx,y:v.ry}))
});
window.addEventListener('rp-map-applied',()=>{
 lookup=new Map(Frontier.everyMob().filter(m=>!m.passive).map(m=>[m.index,m]));
 if(online){pending=[];gestos=[];lastUpdate=Date.now();setTimeout(tick,15)}
});
const rawAction=action;
action=function(actor,k,d){
 if(actor===p&&online&&['attack','attack2'].includes(k))gesto({alvo:alvoGolpe(),id:crypto.randomUUID(),k:'a'});
 return rawAction(actor,k,d)
};
// O ataque básico vai para a tela dos aliados quando sai de verdade; a pose de uma habilidade (action acima) não conta como ataque.
const rawAttack=attack;
attack=function(){const out=rawAttack();if(out===true){if(p.id!=='monk')used('a');RPLuta.heroi('a',alvoGolpe())}return out};
const rawSkill=skill;
skill=function(k){const before=p?.cd?.[k];const out=rawSkill(k);
 if(k!=='f'&&p?.cd?.[k]!==before){used(k);RPLuta.heroi(k,alvoGolpe())}
 if(online&&p?.cd?.[k]!==before)gesto({alvo:alvoGolpe(),id:crypto.randomUUID(),k,...(p.id==='dwarf'?{dx:p.facing?.dx||0,dy:p.facing?.dy||0}:{})});
 return out
};
// Escondeu a aba com alguém por perto: avisa já, para os monstros não ficarem presos nesta tela.
document.addEventListener('visibilitychange',()=>{if(!document.hidden||peers.size)tick()});
window.addEventListener('rp-hunt-travel',event=>{arrival=online?{...event.detail,modo:modoMapa}:null;peers.clear();chosen=null;alvoPvp=null;pending=[];ecoHits=[];gestos=[];lastUpdate=Date.now();if(online){display();setTimeout(tick,15)}});
// Um pedido por vez. Sozinho e sem golpe para mandar, a cada 240 ms: ninguém está vendo, e o servidor atende o dobro de gente. Sozinho
// lutando (ou em sala de chefe, GvG e viagem), a cada 120 ms: o golpe apressa o pedido (apressa). Com outro jogador por perto, a cada 90 ms; e lutando
// junto (golpe de alguém nos últimos 3 s), a cada 60 ms, para o golpe do outro aparecer aqui quase na hora.
// Golpe novo não espera: o pedido sai na hora (adianta), até 18 por segundo (a porta do servidor aceita 20).
// Party inteira no canal ao vivo: passo e golpe já chegam por ele, e o pedido só confirma. Então basta um a cada 150 ms (240 ms sem luta), e o golpe
// adianta no máximo para 100 ms. Dois jogadores pediam 26 vezes por segundo e o banco do plano grátis parava por 1 a 3 minutos (medido em 26/12/2026):
// os golpes não eram contados e o monstro parecia imortal.
// Com a aba escondida o jogo segue em segundo plano (rpFundo, em game.js): os pedidos continuam, um pouco mais espaçados.
let relogio=0,quer=false,feitos=[],ultimo=0;
const cabe=()=>{const t=performance.now();while(feitos.length&&t-feitos[0]>10000)feitos.shift();return feitos.length<(RPLuta.ligado()?180:105)};
// Todos por perto estão no canal ao vivo da party: o golpe chega por lá, e o pedido só confirma.
const noCanal=()=>peers.size>0&&[...peers.values()].every(v=>Vivo.tem(v));
// Sem ninguém fora do canal, o gesto do golpe não tem quem veja pelo servidor: não segura o passo calmo.
const calmo=()=>(!peers.size||noCanal()&&!RPLuta.quente())&&!pending.length&&!usos.length&&!ecoHits.length&&!inFlight&&!arrival&&!p?.dead&&!Salas.active()&&!window.RPGvg?.active();
// Mais de 3 s sem resposta boa: tenta uma vez por segundo, em vez de insistir 8 vezes por segundo num servidor cheio ou sem rede.
// Na cidade e em casa ninguém luta: duas perguntas por segundo bastam, e cabem cinco vezes mais jogadores na praça (medido em 24/12/2026).
// Na Ruptura Ativa são até 10 juntos por 25 minutos: um pedido só a cada passo do evento, para caber no limite de dados (rupturas.json, ritmoMs).
// Contra o Varkhun o servidor diz de quanto em quanto tempo quer o pedido, conforme quantos estão lutando (varkhun.json, ritmoMs).
const ritmo=()=>window.RPVarkhun?.ritmo()||window.RPRuptura?.ritmo(peers.size)||0;
// Party inteira no canal, fora de sala de chefe, GvG e viagem: um pedido completo a cada 240 ms, o mesmo passo de quem está sozinho. O meu golpe não
// espera por ele (apressa), e o golpe de outro que ainda falta confirmar também não (cobra). Assim o pedido só sai mais cedo quando tem o que dizer.
const PASSO_CANAL=240,temGolpe=()=>pending.length+usos.length+ecoHits.length>0;
const soConfirma=()=>peers.size>0&&!arrival&&!Salas.active()&&!window.RPGvg?.active()&&Vivo.estado().ligado&&[...peers.values()].every(v=>isPartyMember(v.id)&&(Vivo.tem(v)||!RPLuta.quente()));
// Pede que o próximo pedido saia em até `ms`. Só muda alguma coisa nesse passo: nos outros ele já sai antes disso.
let cobrado=Infinity,proximo=Infinity;
function cobra(ms){
 if(!soConfirma())return;const em=performance.now()+ms;if(em<cobrado)cobrado=em;
 if(em<proximo&&relogio&&!busy&&!badSince&&!document.hidden&&cabe()){clearTimeout(relogio);proximo=em;relogio=setTimeout(pulse,Math.max(0,ms))}
}
const cadencia=()=>badSince?Date.now()-badSince>3000?1000:250:ritmo()?ritmo():p&&Frontier.town(p)&&!pending.length?500:calmo()?240:!peers.size?120:noCanal()?150:peers.size<=8&&RPLuta.quente()&&feitos.length<165?60:90;
const folego=()=>noCanal()?Math.max(0,100-(performance.now()-ultimo)):0;
function adianta(){if(ritmo())return;if(soConfirma())return cobra(80);if(busy){quer=true;return}if(relogio&&!badSince&&cabe()&&!document.hidden){clearTimeout(relogio);relogio=setTimeout(pulse,folego())}}
// Golpe ou habilidade com o jogador sozinho: não espera o passo calmo, sai com 120 ms do último pedido.
function apressa(){if(soConfirma())return cobra(Math.max(0,cheio+110-performance.now()));if(!ritmo()&&!busy&&relogio&&!badSince&&!peers.size&&!document.hidden&&cabe()){clearTimeout(relogio);relogio=setTimeout(pulse,Math.max(0,120-(performance.now()-ultimo)))}}
async function pulse(){
 relogio=0;quer=false;cobrado=proximo=Infinity;const at=ultimo=performance.now();if(online)feitos.push(at);await tick();
 if(document.hidden&&window.rpFundo?.ativo)window.rpFundo.depois(pulse,p&&Frontier.town(p)&&!arrival&&!pending.length?2000:250); // escondido na cidade: só marca presença
 else{
  const t=performance.now(),falta=document.hidden?1500:quer&&!badSince&&cabe()?Math.max(8,folego()):Math.max(peers.size?16:30,soConfirma()&&!badSince&&!ritmo()&&!Frontier.town(p)?Math.min(cheio+(temGolpe()?110:PASSO_CANAL),cobrado)-t:cadencia()-(t-at));
  proximo=t+falta;relogio=setTimeout(pulse,falta)
 }
}
pulse();display();
})();
// @include party-ui.js
// @include segue-lider.js
// @include guilda.js
// @include ranking.js
// @include varkhun-regras.js
// @include varkhun-robos.js
// @include varkhun-arte.js
// @include varkhun-chefe.js
// @include varkhun.js
// @include gvg.js
// @include relatos.js
