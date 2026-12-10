
import {createClient} from '@supabase/supabase-js';
import {SUPABASE} from './config.js';
import {criarArmazemConta} from './account-storage.js';
import './account.css';
const client=createClient(SUPABASE.url,SUPABASE.chave,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:'rupterya-auth-v1'}});
const TABLE='rupterya_account_saves';
const MAX_BYTES=262144;
let uid=null,revision=0,dirty=false,writing=null,timer=null,conflict=false,started=false,mode='login',busy=false,entering=false;
export let gameStorage=criarArmazemConta();
const nativeStorage=window.localStorage;
const gate=document.createElement('div');
gate.id='rpAccountGate';
gate.innerHTML='<main class="rp-account-card"><div class="rp-account-mark">✦</div><p class="rp-account-kicker">REINO DOS HERÓIS</p><h1>RUPTERYA</h1><p class="rp-account-sub">Sua aventura, sua conta.</p><div class="rp-account-tabs"><button id="rpLoginTab" type="button" aria-pressed="true">Entrar</button><button id="rpRegisterTab" type="button" aria-pressed="false">Criar conta</button></div><form id="rpAccountForm"><label for="rpEmail">E-mail</label><input id="rpEmail" type="email" autocomplete="email" required maxlength="254" placeholder="Seu e-mail"><label for="rpPassword">Senha</label><input id="rpPassword" type="password" autocomplete="current-password" required minlength="8" maxlength="128" placeholder="Sua senha"><div id="rpConfirmWrap" hidden><label for="rpConfirm">Repita a senha</label><input id="rpConfirm" type="password" autocomplete="new-password" maxlength="128"></div><button id="rpAccountSubmit" type="submit">Entrar no jogo</button></form><button id="rpRetry" type="button" hidden>Tentar carregar personagens novamente</button><button id="rpSwitch" type="button" hidden>Sair da conta</button><p id="rpAccountMessage" role="status" aria-live="polite"></p><small>O progresso fica vinculado à sua conta. Beta de salvamento online.</small></main>';
document.body.append(gate);
const $=id=>document.getElementById(id);
const form=$('rpAccountForm'),email=$('rpEmail'),password=$('rpPassword'),confirm=$('rpConfirm'),msg=$('rpAccountMessage');
let badge=null;
function notice(t,error=false){msg.textContent=t;msg.classList.toggle('erro',error);}
function status(t,error=false){if(!badge)return;badge.querySelector('span').textContent=t;badge.classList.toggle('erro',error);}
function setBusy(v){busy=v;for(const e of gate.querySelectorAll('button,input'))e.disabled=v;}
function tabs(m){mode=m;const reg=m==='register';$('rpLoginTab').setAttribute('aria-pressed',String(!reg));$('rpRegisterTab').setAttribute('aria-pressed',String(reg));$('rpConfirmWrap').hidden=!reg;confirm.required=reg;password.autocomplete=reg?'new-password':'current-password';$('rpAccountSubmit').textContent=reg?'Criar minha conta':'Entrar no jogo';notice('');}
$('rpLoginTab').onclick=()=>tabs('login');$('rpRegisterTab').onclick=()=>tabs('register');
function backupKey(){return 'rp-cloud-draft-v1:'+uid;}
function remember(){if(!uid)return;try{nativeStorage.setItem(backupKey(),JSON.stringify({revision,state:gameStorage.snapshot()}));}catch{}}
function schedule(){if(!uid)return;dirty=true;remember();status('Alterações a salvar');if(!timer&&!conflict)timer=setTimeout(()=>{timer=null;void flush();},5000);}
function errorText(e){if(e?.code==='PGRST205'||e?.code==='42P01'||e?.code==='42501')return 'Salvamento online ainda não foi ativado no banco de dados. Nenhum personagem foi alterado.';return 'Não foi possível acessar o salvamento online. Confira a conexão e tente novamente.';}
async function flush(){
 if(writing){await writing;return !dirty||(!conflict&&flush());}
 if(!uid||!dirty||conflict)return !dirty;
 if(timer){clearTimeout(timer);timer=null;}
 const state=gameStorage.snapshot(),serialized=JSON.stringify(state),before=revision;
 if(new TextEncoder().encode(serialized).length>MAX_BYTES){status('Limite de salvamento excedido',true);return false;}
 dirty=false;
 writing=(async()=>{
  try{
   const {data,error}=await client.from(TABLE).update({state,revision:before+1,updated_at:new Date().toISOString()}).eq('user_id',uid).eq('revision',before).select('revision').maybeSingle();
   if(error)throw error;
   if(!data){dirty=true;conflict=true;remember();status('Outro dispositivo salvou. Recarregue para sincronizar.',true);window.__jogo?.congelar?.(true);return false;}
   revision=data.revision;
   if(dirty)remember();else{try{nativeStorage.removeItem(backupKey());}catch{}}
   status(dirty?'Alterações a salvar':'Progresso salvo na nuvem');return true;
  }catch(e){dirty=true;remember();status('Sem sincronização — tentando novamente',true);return false;}
 })();
 const ok=await writing;writing=null;
 if(dirty&&!conflict&&!timer)timer=setTimeout(()=>{timer=null;void flush();},10000);
 return ok&&!dirty;
}
async function load(user){
 const result=await client.from(TABLE).select('state,revision').eq('user_id',user.id).maybeSingle();
 if(result.error)throw result.error;
 let row=result.data;
 if(!row){
  const created=await client.from(TABLE).insert({user_id:user.id,state:{},revision:0}).select('state,revision').single();
  if(created.error){
   if(created.error.code==='23505'){const retry=await client.from(TABLE).select('state,revision').eq('user_id',user.id).single();if(retry.error)throw retry.error;row=retry.data;}
   else throw created.error;
  }else row=created.data;
 }
 uid=user.id;revision=row.revision;
 let state=row.state;
 try{
  const draft=JSON.parse(nativeStorage.getItem(backupKey())||'null');
  if(draft&&draft.revision===revision&&draft.state&&typeof draft.state==='object'){
   if(window.confirm('Existe um progresso não sincronizado desta conta neste dispositivo. Recuperar esse progresso?')){state=draft.state;dirty=true;}
   else nativeStorage.removeItem(backupKey());
  }
 }catch{}
 gameStorage=criarArmazemConta(state,schedule);
}
function addBadge(){
 badge=document.createElement('div');badge.id='rpAccountBadge';
 badge.innerHTML='<span>Progresso salvo na nuvem</span><button type="button" id="rpLogout">Sair</button>';
 document.body.append(badge);$('rpLogout').onclick=async()=>{
  if(!window.confirm('Salvar o progresso e sair da conta?'))return;
  $('rpLogout').disabled=true;
  try{window.__jogo?.congelar?.(true);window.rpFlushGame?.();if(!(await flush())&&dirty){status('Não foi possível salvar. Reconecte antes de sair.',true);window.__jogo?.congelar?.(false);return;}const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;location.reload();}
  catch{status('Não foi possível sair. Tente novamente.',true);window.__jogo?.congelar?.(false);}
  finally{$('rpLogout').disabled=false;}
 };
}
async function enter(){
 if(started||entering)return;entering=true;setBusy(true);notice('Buscando sua conta e seus personagens…');
 try{
  const {data,error}=await client.auth.getUser();if(error||!data.user)throw error||new Error('Sessão inválida.');
  await load(data.user);
  started=true;gate.remove();addBadge();if(dirty)schedule();
  await import('../main.js');
 }catch(e){
  if(started){status('Erro ao iniciar o jogo. Recarregue a página.',true);return;}
  form.hidden=true;$('rpLoginTab').hidden=true;$('rpRegisterTab').hidden=true;$('rpRetry').hidden=false;$('rpSwitch').hidden=false;notice(errorText(e),true);
 }finally{entering=false;setBusy(false);}
}
$('rpRetry').onclick=()=>void enter();
$('rpSwitch').onclick=async()=>{setBusy(true);try{const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;location.reload();}catch{notice('Não foi possível sair. Tente novamente.',true);setBusy(false);}};
form.onsubmit=async e=>{
 e.preventDefault();if(busy||started)return;
 const address=email.value.trim(),secret=password.value;
 if(mode==='register'&&secret!==confirm.value){notice('As senhas precisam ser iguais.',true);return;}
 setBusy(true);notice(mode==='register'?'Criando sua conta…':'Autenticando…');
 try{
  const {data,error}=mode==='register'?await client.auth.signUp({email:address,password:secret,options:{emailRedirectTo:location.origin+'/'}}):await client.auth.signInWithPassword({email:address,password:secret});
  password.value='';confirm.value='';
  if(error){notice(mode==='register'?'Não foi possível criar a conta. Confira o e-mail e a senha ou tente entrar.':'Não foi possível entrar. Confira seus dados e se o e-mail foi confirmado.',true);return;}
  if(data.session){await enter();}else{tabs('login');notice('Verifique sua caixa de e-mail para confirmar a conta. Depois, entre com sua senha.');}
 }catch{notice('Falha de conexão. Tente novamente.',true);}
 finally{setBusy(false);}
};
client.auth.onAuthStateChange((event,session)=>{if(started&&(!session||session.user.id!==uid)){window.__jogo?.congelar?.(true);remember();status('Sessão encerrada. Recarregue para entrar.',true);}});
window.addEventListener('online',()=>{if(started)void flush();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&started){window.rpFlushGame?.();void flush();}});
window.addEventListener('pagehide',()=>{if(started){window.rpFlushGame?.();if(dirty)remember();}});
(async()=>{setBusy(true);notice('Verificando sessão…');try{const {data,error}=await client.auth.getSession();if(error)throw error;if(data.session)await enter();else notice('');}catch{notice('Não foi possível verificar a sessão. Tente entrar.',true);}finally{setBusy(false);}})();
// O salão (public/salao.js) é um script comum e não enxerga o armazenamento da conta: sem isto ele lia e apagava no
// localStorage do navegador, onde os personagens não estão, e "Excluir personagem" não fazia nada.
window.rpLerDado=k=>gameStorage.getItem(k);
window.rpExcluirPersonagem=async slot=>{
 const chave='rupterya-personagens-v1';
 let perfis;try{perfis=JSON.parse(gameStorage.getItem(chave)||'[]');}catch{perfis=[];}
 if(!Array.isArray(perfis)||!perfis[slot])return false;
 window.__jogo?.congelar?.(true);
 window.rpFlushGame=()=>{};                       // o jogo aberto não regrava o save que está sendo apagado
 perfis[slot]=null;
 gameStorage.setItem(chave,JSON.stringify(perfis));
 gameStorage.removeItem('rupterya-personagem-save-'+(slot+1));
 dirty=true;
 const ok=await flush();
 if(!ok)remember();                                // sem conexão: fica no rascunho deste aparelho e sobe depois
 return true;
};
