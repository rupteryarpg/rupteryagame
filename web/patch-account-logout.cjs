
const fs=require('node:fs'),p='src/online/account.js';let s=fs.readFileSync(p,'utf8');
function once(a,b){if(s.split(a).length!==2)throw Error('Trecho de logout nao localizado: '+a);s=s.replace(a,b);}
s="import { salvarESair } from './account-logout.js';\n"+s;
once("  if(!window.confirm('Salvar o progresso e sair da conta?'))return;\n  $('rpLogout').disabled=true;", "  if($('rpLogout').disabled)return;\n  $('rpLogout').disabled=true;\n  $('rpLogout').textContent='Salvando…';\n  status('Salvando progresso…');");
once("try{window.__jogo?.congelar?.(true);window.rpFlushGame?.();if(!(await flush())&&dirty){status('Não foi possível salvar. Reconecte antes de sair.',true);window.__jogo?.congelar?.(false);return;}const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;location.reload();}",
"try{window.__jogo?.congelar?.(true);const ok=await salvarESair({persistir:()=>window.rpFlushGame?.(),sincronizar:flush,sair:async()=>{status('Encerrando sessão…');const {error}=await client.auth.signOut({scope:'local'});if(error)throw error;}});if(!ok){status(conflict?'Outro dispositivo salvou. Recarregue para sincronizar.':'Não foi possível salvar. Reconecte antes de sair.',true);if(!conflict)window.__jogo?.congelar?.(false);return;}location.reload();}");
once("catch{status('Não foi possível sair. Tente novamente.',true);window.__jogo?.congelar?.(false);}","catch{status('Não foi possível sair. Tente novamente.',true);if(!conflict)window.__jogo?.congelar?.(false);}");
once("finally{$('rpLogout').disabled=false;}","finally{$('rpLogout').disabled=false;$('rpLogout').textContent='Sair';}");
once("window.__jogo?.congelar?.(true);remember();status('Sessão encerrada. Recarregue para entrar.',true);","window.__jogo?.congelar?.(true);if(dirty)remember();status('Sessão encerrada. Recarregue para entrar.',true);");
if(s.includes('window.confirm('))throw Error('Confirmacao de navegador restante na conta');
fs.writeFileSync(p,s);
console.log('Logout automatico com salvamento antes da sessao: OK');
