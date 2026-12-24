(()=>{
'use strict';
// Reused from 3D branch preview-mobile-moba-hud, remote-state.js. Pure math only.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function passoPoseRemota(pos,p,agora,dt){
 if(!p||dt<=0)return {x:pos.x,z:pos.z,speed:0,vx:0,vz:0,mode:'Idle',rate:1};
 dt=clamp(dt,0,.05);const idade=Math.max(0,(agora-p.at)/1000),h=Math.min(.14,idade),viva=idade<.14;
 const x=p.x+p.vx*h,z=p.z+p.vz*h,fx=viva?p.vx*dt:0,fz=viva?p.vz*dt:0;
 const gain=1-Math.exp(-dt*(Math.hypot(p.vx,p.vz)<.15?24:16));
 let dx=fx+(x-pos.x-fx)*gain,dz=fz+(z-pos.z-fz)*gain;
 const max=Math.min(40,Math.max(7,Math.hypot(p.vx,p.vz)+6))*dt,d=Math.hypot(dx,dz);
 if(d>max){dx*=max/d;dz*=max/d;}
 if(!viva&&Math.hypot(x-pos.x,z-pos.z)<.015){dx=x-pos.x;dz=z-pos.z;}
 const speed=Math.hypot(dx,dz)/dt;
 let mode=idade>.26?'Idle':p.mode;
 if(!mode)mode=speed>.25?(speed>2.4?'Run':'Walk'):'Idle';
 if(mode==='Idle'&&!p.dash&&speed>.65&&Math.hypot(x-pos.x,z-pos.z)>.12)mode=speed>2.4?'Run':'Walk';
 return {x:pos.x+dx,z:pos.z+dz,speed,vx:dx/dt,vz:dz/dt,mode,rate:p.rate,aim:p.aim};
}

function samplePose(old,v,now){
 const x=v.x/32,z=v.y/32,dt=old?(now-old.pose.at)/1000:0;
 const valid=old&&dt>.05&&dt<1.5&&Math.hypot(v.x-old.x,v.y-old.y)<384&&old.hp>0&&v.hp>0;
 let vx=valid&&v.moving?(x-old.pose.x)/dt:0,vz=valid&&v.moving?(z-old.pose.z)/dt:0;
 const speed=Math.hypot(vx,vz);if(speed>7){vx*=7/speed;vz*=7/speed;}
 return {x,z,vx,vz,at:now,mode:v.moving?'Walk':'Idle',rate:1,aim:false,dash:false};
}

const URL='https://kbyxdrogqqskjpmlxrgl.supabase.co',KEY="sb_publishable_VLhB4nn_-bN_CQxlWDsj3w_gbM5ic1n";
const $id=id=>document.getElementById(id);
let session=null,online=false,busy=false,peers=new Map(),self=null,chosen=null,saveAt=0,serial=0,refreshing=null;
const storage='rp-pixel-online-session-v1';
try{session=JSON.parse(localStorage.getItem(storage)||'null')}catch{}
const store=s=>{session=s;try{if(s)localStorage.setItem(storage,JSON.stringify(s));else localStorage.removeItem(storage)}catch{}};
async function req(path,body,token){const r=await fetch(URL+path,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)});const j=await r.json();if(!r.ok)throw Error(j.message||j.msg||j.error_description||j.error||'Erro de conexão');return j}
async function access(){if(!session)throw Error('Faça login');if(session.expires_at>Date.now()/1000+60)return session.access_token;if(!refreshing)refreshing=req('/auth/v1/token?grant_type=refresh_token',{refresh_token:session.refresh_token}).then(v=>{store({...v,expires_at:Date.now()/1000+v.expires_in});return v.access_token}).finally(()=>refreshing=null);return refreshing}
async function rpc(op,payload={}){return req('/rest/v1/rpc/rp_pixel_preview',{op,payload},await access())}
const ui=document.createElement('section');ui.id='rp-online';ui.hidden=true;ui.innerHTML='<header><b>RUPTERYA • ONLINE</b><button id="rp-online-close">×</button></header><div id="rp-online-msg" role="status">Modo local</div><form id="rp-login"><label>E-mail<input id="rp-email" type="email" required autocomplete="email"></label><label>Senha<input id="rp-pass" type="password" minlength="6" required autocomplete="current-password"></label><button type="submit">Entrar</button><button type="button" id="rp-register">Criar conta</button></form><div id="rp-connected" hidden><div class="rp-teams"><button data-team="none">PvE</button><button data-team="red">Vermelho</button><button data-team="blue">Azul</button></div><div id="rp-score"></div><div id="rp-peers"></div><button id="rp-hit">Atacar jogador</button><button id="rp-save">Salvar agora</button><button id="rp-logout">Sair da conta</button></div>';document.body.append(ui);
const btn=document.createElement('button');btn.className='small';btn.id='rp-online-btn';btn.textContent='Online';document.querySelector('.topright').append(btn);btn.onclick=()=>ui.hidden=!ui.hidden;$id('rp-online-close').onclick=()=>ui.hidden=true;
const hud=document.createElement('button');hud.id='rp-pvp-hit';hud.type='button';hud.textContent='PvP';hud.hidden=true;document.querySelector('.mobile-pad').append(hud);
function msg(s){$id('rp-online-msg').textContent=s}
function display(){btn.textContent=online?'Online '+(peers.size+1):'Online';$id('rp-login').hidden=online;$id('rp-connected').hidden=!online;hud.hidden=!online;const st=document.querySelector('.status');if(st)st.textContent=online?'Online · '+(peers.size+1)+' próximo(s)':'Modo local';if(!online)return;const team=self?.team||'none';for(const b of ui.querySelectorAll('[data-team]'))b.classList.toggle('active',b.dataset.team===team);$id('rp-score').textContent='Equipe: '+({none:'PvE',red:'Vermelha',blue:'Azul'}[team])+' · PvP HP: '+(self?.hp??100)+'% · K/D '+(self?.kills??0)+'/'+(self?.deaths??0);
const list=$id('rp-peers');list.replaceChildren();for(const v of peers.values()){const b=document.createElement('button');b.textContent=v.nick+' · Nv. '+v.level+' · '+v.team+' · '+v.hp+'%';b.className=v.id===chosen?'active':'';b.onclick=()=>{chosen=v.id;display()};list.append(b)}if(!peers.size)list.textContent='Nenhum jogador próximo.';$id('rp-hit').disabled=!chosen||!self||self.team==='none'||isPartyMember(chosen);refreshPartyControls();}
function apply(r){if(r.self){const prior=self;self=r.self;if(prior&&prior.hp>self.hp&&p&&!p.dead){float(p.x,p.y-42,'PvP -'+(prior.hp-self.hp),'#ff7777');if(self.hp===0){p.hp=0;settle(p);p.dead=true;p.moving=false;auto=false;path=[];action(p,'death',.8);$id('death').classList.add('show')}}}if(Array.isArray(r.players)){const next=new Map();for(const v of r.players){if(!RAW[v.class_id])continue;const old=peers.get(v.id),now=performance.now(),snap=!old||Math.hypot(v.x-old.rx,v.y-old.ry)>384||(old.hp<=0&&v.hp>0);next.set(v.id,{...v,rx:snap?v.x:old.rx,ry:snap?v.y:old.ry,pose:samplePose(old,v,now),renderAt:snap?now:old.renderAt})}peers=next;if(!peers.has(chosen))chosen=null}display()}
function state(){if(!p)return null;const out={nick:p.nick||p.c.name,class_id:p.id,level:p.level,x:p.x,y:p.y,dir:p.dir||0,flip:!!p.flip,moving:!!p.moving};return out}
function capture(){if(!p)return null;let all={};try{all=JSON.parse(localStorage.getItem('rupterya-pixel-profile-v1')||'{}').characters||{}}catch{};all[p.id]={level:p.level,xp:p.xp,gold:p.gold,kills:p.kills,pots:p.pots,hp:Math.ceil(p.hp),mp:Math.ceil(p.mp),equipment:window.rupteryaRPG?.equipment()||{},bag:window.rupteryaRPG?.bag()||[]};return {nick:p.nick||'',last:p.id,characters:all}}
async function save(){if(!online||!p)return;await rpc('save',{state:capture()});saveAt=Date.now();msg('Progresso salvo na conta')}
function restore(v){if(!v||!v.characters)return;window.rpCloudRestore?.(v)}
async function connect(){const seq=++serial;try{msg('Conectando...');const r=await rpc('load');if(seq!==serial)return;if(r.state)restore(r.state);online=true;display();msg('Conectado • PvP experimental');await tick()}catch(e){online=false;msg(e.message);display()}}
async function login(register=false){const email=$id('rp-email').value.trim(),password=$id('rp-pass').value;if(!email||password.length<6){msg('Preencha e-mail e senha de 6 ou mais caracteres.');return}try{msg('Autenticando...');const v=await req(register?'/auth/v1/signup':'/auth/v1/token?grant_type=password',{email,password});$id('rp-pass').value='';if(!v.access_token){msg('Confirme o e-mail e depois entre.');return}store({...v,expires_at:Date.now()/1000+v.expires_in});await connect()}catch(e){msg(e.message)}}
$id('rp-login').onsubmit=e=>{e.preventDefault();login()};$id('rp-register').onclick=()=>login(true);
async function tick(){if(!online||busy||!ready||!p||document.hidden)return;busy=true;try{apply(await rpc('sync',state()));if(Date.now()-saveAt>15000)await save()}catch(e){msg('Conexão: '+e.message)}finally{busy=false}}
async function command(op,payload){if(!online||busy)return;busy=true;try{const r=await rpc(op,payload);apply(r);if(r.hit){const v=peers.get(r.hit.target);if(v){float(v.x,v.y-42,'-'+r.hit.damage,'#ffac77');burst(v.x,v.y-17,'#d9b17a',8);face(p,v.x-p.x,v.y-p.y);action(p,'attack',.45)}msg('PvP: '+r.hit.damage+' de dano'+(r.hit.knocked_out?' · derrotado':''))}}catch(e){const tr={safe_zone:'Zona protegida',out_of_range:'Alvo fora de alcance',cooldown:'Aguarde a recarga',pvp_not_allowed:'Escolha um adversário de outra equipe',team_locked_in_combat:'Equipe bloqueada durante combate',party_friendly_fire:'Jogador pertence à sua party'};msg(tr[e.message]||e.message);notify(tr[e.message]||e.message)}finally{busy=false}}
for(const b of ui.querySelectorAll('[data-team]'))b.onclick=()=>command('team',{team:b.dataset.team});
function hit(){if(chosen&&isPartyMember(chosen)){msg('Este jogador pertence à sua party.');return;}if(chosen)command('hit',{target:chosen});else{ui.hidden=false;msg('Selecione um jogador adversário.')}}
$id('rp-hit').onclick=hit;hud.onclick=hit;$id('rp-save').onclick=()=>save().catch(e=>msg(e.message));
$id('rp-logout').onclick=async()=>{try{await save();await rpc('leave')}catch{}serial++;online=false;self=null;peers.clear();chosen=null;store(null);display();msg('Desconectado')};
const prevRespawn=$id('respawn').onclick;$id('respawn').onclick=async e=>{if(online&&self?.hp===0){try{const r=await rpc('respawn');apply(r);if(self.hp===0){notify('Aguarde 8 segundos para renascer');return}}catch(err){msg(err.message);return}}prevRespawn(e)};
cv.addEventListener('pointerdown',e=>{if(!online)return;const o=eventXY(e);const v=[...peers.values()].filter(v=>v.hp>0&&Math.abs(v.rx-o.x)<24&&o.y>v.ry-48&&o.y<v.ry+8).sort((a,b)=>Math.abs(a.rx-o.x)-Math.abs(b.rx-o.x))[0];if(v){e.preventDefault();e.stopImmediatePropagation();chosen=v.id;display();notify(v.nick+' selecionado');if(e.button===2)hit()}},true);
window.addEventListener('keydown',e=>{if(!online||/INPUT|TEXTAREA/.test(e.target?.tagName||''))return;if(e.key?.toLowerCase()==='v'){e.preventDefault();hit()}},true);

// Party: authenticated server-side membership, invitations and leader controls.
const partyStyle=document.createElement('style');partyStyle.textContent='#rp-party{margin-top:8px;padding:7px;border:1px solid #957b50;background:#171821;color:#ebd7ae;font-size:11px}#rp-party-members{display:grid;gap:4px;margin:4px 0}#rp-party-status,#rp-party-invite,#rp-party-out{margin:4px 0;line-height:1.4}.rp-party-member{display:flex;align-items:center;justify-content:space-between;gap:6px}.rp-party-member span{overflow-wrap:anywhere}#rp-party button{min-height:29px;margin:2px;border:1px solid #856c42;background:#25262f;color:#eedbb6}#rp-party-invite span{display:block;color:#f6cf83}#rp-party-invite:empty,#rp-party-out:empty{display:none}';
document.head.append(partyStyle);
const partyBox=document.createElement('section');partyBox.id='rp-party';partyBox.innerHTML='<b>Party (4 jogadores)</b><div id="rp-party-status"></div><div id="rp-party-members"></div><div id="rp-party-invite"></div><div id="rp-party-out"></div><button id="rp-party-send" type="button">Convidar alvo</button><button id="rp-party-leave" type="button">Sair da party</button>';
$id('rp-connected').append(partyBox);
let partyState=null,partyBusy=false,lastInvite='',partySignature='';
const errors={enter_online_first:'Entre no mundo primeiro.',target_offline:'Jogador offline.',already_in_party:'Jogador já está em uma party.',leader_only:'Somente o líder pode convidar ou remover.',party_full:'Party cheia.',invite_pending:'Este jogador já tem um convite.',invite_expired:'Convite expirado.',leader_offline:'Líder offline.'};
function isPartyMember(id){return !!id&&!!partyState?.members?.some(m=>m.id===id)}
function refreshPartyControls(){const send=$id('rp-party-send');if(!send)return;send.disabled=!online||!chosen||isPartyMember(chosen)||(!!partyState?.party_id&&partyState.leader!==self?.id)||partyBusy;$id('rp-party-leave').hidden=!partyState?.party_id;}
async function partyRequest(op,payload={}){
 if(!online||partyBusy)return;const sequence=serial;partyBusy=true;refreshPartyControls();
 try{const next=await req('/rest/v1/rpc/rp_pixel_party',{op,payload},await access());if(sequence!==serial||!online)return;partyState=next;drawParty();if(op!=='status')msg(op==='invite'?'Convite enviado.':op==='accept'?'Entrou na party.':op==='leave'?'Saiu da party.':'Party atualizada.');}
 catch(e){if(op!=='status'&&sequence===serial)msg(errors[e.message]||e.message);}
 finally{partyBusy=false;refreshPartyControls();}
}
function drawParty(){
 const signature=JSON.stringify(partyState);if(signature!==partySignature){partySignature=signature;
 const st=$id('rp-party-status'),members=$id('rp-party-members'),invite=$id('rp-party-invite'),out=$id('rp-party-out');
 st.textContent=partyState?.party_id?'Grupo ativo · '+partyState.members.length+'/4':'Sem grupo';members.replaceChildren();invite.replaceChildren();out.replaceChildren();
 for(const m of partyState?.members||[]){const row=document.createElement('div');row.className='rp-party-member';const name=document.createElement('span');name.textContent=(m.leader?'★ ':'')+m.nick+' · Nv. '+m.level+' · '+(m.online?m.hp+'%':'Offline');row.append(name);
 if(partyState.leader===self?.id&&m.id!==self.id){const k=document.createElement('button');k.type='button';k.textContent='Remover';k.onclick=()=>partyRequest('kick',{target:m.id});row.append(k)}members.append(row);}
 if(partyState?.invitation){const inv=partyState.invitation,t=document.createElement('span');t.textContent=inv.nick+' convidou você';invite.append(t);for(const [label,op] of [['Aceitar','accept'],['Recusar','decline']]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>partyRequest(op);invite.append(b)}const key=inv.from+'|'+inv.expires_at;if(key!==lastInvite){lastInvite=key;ui.hidden=false;notify(inv.nick+' convidou você para uma party');}}
 else lastInvite='';
 if(partyState?.outgoing?.length)out.textContent='Convites pendentes: '+partyState.outgoing.map(v=>v.nick).join(', ');
 }
 refreshPartyControls();$id('rp-hit').disabled=!chosen||!self||self.team==='none'||isPartyMember(chosen);
}
$id('rp-party-send').onclick=()=>chosen&&partyRequest('invite',{target:chosen});
$id('rp-party-leave').onclick=()=>partyRequest('leave');
setInterval(()=>{if(online&&!document.hidden)partyRequest('status');else if(!online&&partyState){partyState=null;drawParty()}},2500);

const oldRender=render;render=function(){oldRender();if(!online||!p)return;ctx.save();ctx.setTransform(1,0,0,1,-camera.drawX,-camera.drawY);for(const v of peers.values()){const now=performance.now(),dt=clamp((now-(v.renderAt??now-16))/1000,.001,.05);v.renderAt=now;const step=passoPoseRemota({x:v.rx/32,z:v.ry/32},v.pose,now,dt);v.rx=step.x*32;v.ry=step.z*32;if(!inView(v.rx-48,v.ry-80,96,100))continue;const o={id:v.class_id,x:v.rx,y:v.ry,dir:v.dir,flip:v.flip,moving:v.moving,dead:v.hp<=0,phase:0,action:v.attacking?'attack':null,actionStart:worldTime-.17,actionEnd:worldTime+.1,actionDur:.45};sprite(ctx,o,worldTime);const color=v.team==='red'?'#f38c80':v.team==='blue'?'#8dc5ff':'#bfe1b2';ctx.textAlign='center';ctx.font='12px Jersey,monospace';ctx.lineWidth=2;ctx.strokeStyle='#141917';ctx.cru=true;ctx.strokeText(v.nick+' '+v.level,v.rx,v.ry-51);ctx.fillStyle=color;ctx.fillText(v.nick+' '+v.level,v.rx,v.ry-51);ctx.cru=false;ctx.fillStyle='#151917';ctx.fillRect(v.rx-18,v.ry-47,36,5);ctx.fillStyle=color;ctx.fillRect(v.rx-17,v.ry-46,34*v.hp/100,3);if(v.id===chosen){ctx.strokeStyle=color;ctx.strokeRect(v.rx-16,v.ry-16,32,32)}}ctx.restore()};
setInterval(tick,500);document.addEventListener('visibilitychange',()=>{if(document.hidden&&online)save().catch(()=>{});else tick()});if(session?.refresh_token){const timer=setInterval(()=>{if(ready&&p){clearInterval(timer);connect()}},200)}display();
})();