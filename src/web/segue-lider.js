// A party segue o líder (pedido do dono, 26/12/2026): onde o líder entrar, dungeon, hunt, quest, sala de chefe ou ruptura (a de teste também), os membros vão
// junto, sem clicar em nada. O status da party (a cada 0,5 s) traz onde o líder está (`lugar`) e onde este herói está (`eu`), vistos pelo servidor
// (servidor/segue-lider.sql). Lugar diferente: aparece um cartão com 3 s de contagem e o botão Ficar aqui, e depois a tela viaja.
//  · cada mudança do líder vale uma vez (`feito`). Quem fica, ou sai sozinho depois, só é chamado de novo quando o líder mudar de lugar; o botão
//    "Ir até o líder", no painel da party, leva a qualquer hora.
//  · hunt e cidade: a mesma viagem da Casa de Caça. Sala: a mesma entrada "Com a party". Dungeon, quest e ruptura: op 'seguir'. Quem decide é o servidor.
//  · mapa PvP: nunca sozinho. O cartão espera a pessoa escolher, a não ser que ela já esteja num mapa PvP.
//  · espera: 3 s sem levar golpe (a regra do botão da cidade), janela aberta, herói caído, partida de GvG, ou um lugar com prêmio ainda por ganhar.
//  · volta do líder para a cidade: vai junto só quem estava com ele. Se ele voltou porque caiu, ninguém sai.
const RPSegue=window.RPSegue=(()=>{
 const W=()=>window.RPWorld,CONTA=3000,GUARDA='rp-segue-lider',el=(n,c,t)=>{const e=document.createElement(n);if(c)e.className=c;if(t!=null)e.textContent=t;return e}
 let ligado=true;try{ligado=localStorage.getItem(GUARDA)!=='0'}catch{}
 // feito: último lugar do líder já resolvido (fui, fiquei ou não deu). junto: na última notícia eu estava com ele. ate: fim da contagem.
 let chave='',feito=null,junto=false,ate=0,indo=false,adia=0,falhas=0,farmava=false,chegou=-1e9,pvpDe=null,avisado='',mostrado=''
 // ---------- textos ----------
 const zona=()=>Frontier.huntAt(p),dungeon=()=>!!RPDungeon.zona(zona()?.id)
 function nome(L){
  if(L.t==='hunt')return Frontier.special[L.z]?.name||'Hunt'
  if(L.t==='sala')return MOB_TYPES[L.boss]?.name||'Sala de chefe'
  if(L.t==='ruptura')return RPRuptura.mapaDe(L.mapa)?.nome||'Ruptura Ativa'
  if(L.t==='quest')return RPQuests.G.mapas[L.mapa]?.nome||'Ruptura'
  if(L.t==='dungeon'&&L.teste)return RPDungeon.nome(L.mapa,L.w)||'Dungeon'
  if(L.t==='dungeon'){const e=RPDungeon.estado().entrada;return e?.mapa===L.mapa?e.M.nome:RPDungeon.G.mapas[L.mapa]?.nome||'Dungeon'}
  return 'Cidade'
 }
 const erros={party:'Entre em uma party pelo painel Online.',fechada:'A entrada já fechou.',ja_foi:'Este herói já explorou esta dungeon. Espere a próxima entrada abrir.',cheia:'Seu grupo está cheio agora. Tente de novo em instantes.',cheias:'Todas as rupturas estão ocupadas. Tente de novo em instantes.',
  comecou:'O grupo já partiu. Espere a próxima ruptura.',outro_heroi:'Outro herói seu já entrou nesta ruptura.',acabou:'O chefe de lá já caiu.',outra_sala:'Você já tem lugar em outra sala deste mapa.',nao_agora:'Não foi possível agora.'}
 const porque=(r,L)=>r.erro==='nivel'?L.t==='ruptura'?'A Ruptura Ativa abre no nível '+RPRuptura.G.nivelMin+'.':'As dungeons abrem no nível '+RPDungeon.G.nivelMin+'.':r.erro==='espere'&&r.seg?'Você caiu há pouco. Volte em '+r.seg+' s.':r.erro==='batalha'?'Em batalha: espere '+(rpEmBatalha()||18)+' s sem levar golpe para sair':erros[r.erro]||'Não foi possível agora.'
 // ---------- o que segura ----------
 // Sair daqui agora perderia alguma coisa: chefe de sala, dungeon, quest ou ruptura ainda por vencer ou com prêmio por pegar. A de teste não paga nada.
 function preso(eu){
  if(Salas.active())return !Salas.teste()
  if(!dungeon()||eu?.teste)return false
  const c=RPDungeon.estado().corrida;if(!c)return false
  if(RPRuptura.mapaDe(c.mapa))return ![1,3,4].includes(RPRuptura.ver().ev?.[4])
  return RPQuests.G.mapas[c.mapa]?!RPQuests.vencida():!c.bau
 }
 const janela=()=>paused||mapOpen||!!document.querySelector('dialog[open]')
 // Quantos segundos faltam sem levar golpe. A dungeon do próprio mapa e a saída da ruptura de teste não pedem isso: hoje também não pedem.
 const batalha=(L,eu)=>eu?.teste||L.t==='dungeon'&&zona()?.id===(L.sai??L.mapa)&&!W().pvp()?0:rpEmBatalha()
 // ---------- cartão ----------
 const card=el('section');card.id='rp-segue';card.hidden=true;card.setAttribute('role','status')
 const topo=el('small'),lugar=el('b'),linha=el('span'),barra=el('i'),cheia=el('em'),botoes=el('div'),vai=el('button','ok','Ir já'),fica=el('button','','Ficar aqui')
 vai.type=fica.type='button';barra.append(cheia);botoes.append(vai,fica);card.append(topo,lugar,linha,barra,botoes);document.getElementById('rp-party-toast').before(card)
 const poe=(e,k,v)=>{if(e[k]!==v)e[k]=v}
 function mostra(L,nick,modo,texto,parte){
  poe(topo,'textContent',modo==='pvp'?'Mapa PvP':'Indo com '+nick);poe(lugar,'textContent',nome(L));poe(linha,'textContent',texto);poe(linha,'hidden',!texto)
  poe(vai,'textContent',modo==='pvp'?'Ir para o PvP':'Ir já');poe(vai,'hidden',modo==='espera');poe(barra,'hidden',modo!=='conta');cheia.style.width=Math.max(0,Math.min(100,parte*100))+'%';poe(card,'hidden',false);mostrado=L.k
 }
 function esconde(){if(!card.hidden)card.hidden=true;ate=0}
 fica.onclick=()=>{feito=mostrado;junto=farmava=false;chegou=-1e9;esconde()}
 vai.onclick=()=>{const q=dados();if(q?.lider){pvpDe=q.lider.k;ir(q.lider,q.nick)}}
 const diz=t=>{W().avisoParty(t);log(t,'')}
 // ---------- a viagem ----------
 async function viaja(L){
  if(Salas.active()){Salas.exit();await Salas.saiu()}
  if(L.t==='sala')return Salas.seguir(L.boss)
  if(L.t==='hunt'||L.t==='cidade'){
   const quer=L.t==='cidade'?0:L.z
   // Da dungeon para o mapa em que ela se abriu: volta pela entrada, que é onde o líder está.
   const c=dungeon()&&RPDungeon.estado().corrida;if(c&&(c.sai??c.mapa)===quer&&quer)await RPDungeon.sair()
   else W().viajaCom(L.pvp?'pvp':'pve',()=>Frontier.go(quer||-1))
   return zona()?.id===quer?'':'Não foi possível agora.'
  }
  const r=await W().passa('seguir',{},r=>L.t==='ruptura'?RPRuptura.seguiu(r):RPDungeon.abre(r.dungeon))
  if(r.erro==='mudou'||r.erro==='offline')throw Error(r.erro)
  if(r.quests)RPQuests.servidor(r.quests)
  return r.erro?porque(r,L):''
 }
 async function ir(L,nick){
  if(indo||!p||p.dead)return;const s=batalha(L,dados()?.eu);if(s){notify('Em batalha: espere '+s+' s sem levar golpe para sair');return}
  indo=true;esconde();farmava=!!window.RHUNT?.farm().on||farmava&&junto
  try{
   const erro=await viaja(L);feito=L.k;falhas=0;if(!erro){junto=true;chegou=performance.now()}
   if(erro){farmava=false;diz(erro)}
   else{log('Você foi com '+nick+': '+nome(L)+'.','good');if(L.t!=='cidade'&&farmava){farmava=false;setTimeout(()=>{if(p&&!p.dead&&!RHUNT.farm().on&&Frontier.locate(p))RHUNT.ligar()},900)}}
  }catch(e){adia=performance.now()+1500;if(++falhas>3){feito=L.k;falhas=0;diz('Não foi possível seguir o líder agora.')}}
  finally{indo=false}
 }
 // ---------- a cada notícia ----------
 function dados(){const q=W()?.lugares?.();return q&&performance.now()-q.visto<4000?q:null}
 function passo(){
  if(typeof ready==='undefined'||!ready||!p||!W()?.live?.())return esconde()
  const q=dados(),c=q?q.party+'/'+p.id:'';if(!q||W().souLider()){if(!W().party?.()||W().souLider()){chave='';feito=null;junto=false;farmava=false}return esconde()}
  if(c!==chave){chave=c;feito=null;junto=false;farmava=false}
  const {lider:L,eu,nick}=q;if(indo||performance.now()<adia)return
  if(!L)return esconde()
  if(eu&&L.k===eu.k){feito=L.k;junto=true;return esconde()}
  if(L.k===feito){if(performance.now()-chegou>2500)junto=farmava=false;return esconde()} // logo depois da viagem, o status ainda traz o lugar de antes
  if(!ligado){feito=L.k;return esconde()}
  if(L.t==='cidade'&&(!junto||L.caiu||preso(eu))){feito=L.k;return esconde()}
  if(L.t==='sala'&&!L.grupo){feito=L.k;diz(nick+' entrou na sala de chefe sem a party.');return esconde()}
  if(L.pvp&&p.level<50){feito=L.k;diz(nick+' foi para o mapa PvP, que abre no nível 50.');return esconde()}
  if(p.dead||window.RPGvg?.active())return esconde()
  if(preso(eu)){if(avisado!==L.k){avisado=L.k;diz(nick+' saiu daqui. Você vai quando terminar.')}return esconde()}
  if(L.pvp&&!W().pvp()&&pvpDe!==L.k){ate=0;return mostra(L,nick,'pvp','Quem não é da sua party é inimigo.')}
  const s=batalha(L,eu);if(s){ate=0;return mostra(L,nick,'espera','Em batalha: espere '+s+' s sem levar golpe para sair')}
  if(janela()){ate=0;return mostra(L,nick,'espera','Feche a janela para ir junto.')}
  const t=performance.now();ate||=t+CONTA;if(t>=ate)return ir(L,nick)
  const nv=L.t==='hunt'?Frontier.special[L.z]?.level:'';mostra(L,nick,'conta',nv?'Nv. '+nv+(p.level<+nv.split('–')[0]?' · acima do seu nível':''):'',(ate-t)/CONTA)
 }
 setInterval(passo,200)
 // ---------- no painel da party (party-ui.js) ----------
 const pe=el('footer','gs'),chaveBt=el('button'),irBt=el('button','','Ir até o líder');chaveBt.type=irBt.type='button';pe.append(chaveBt,irBt)
 chaveBt.onclick=()=>{ligado=!ligado;try{localStorage.setItem(GUARDA,ligado?'1':'0')}catch{};if(ligado)feito=null;else esconde();rodape()}
 irBt.onclick=()=>{const q=dados();if(!q?.lider)return;feito=null;pvpDe=null;if(q.lider.pvp&&!W().pvp()){mostra(q.lider,q.nick,'pvp','Quem não é da sua party é inimigo.');return}ir(q.lider,q.nick)}
 function rodape(){
  const q=dados(),some=!W()?.party?.()||W().souLider();if(some)return null
  poe(chaveBt,'textContent',ligado?'Seguir o líder: ligado':'Seguir o líder: desligado');chaveBt.setAttribute('aria-pressed',String(ligado))
  const L=q?.lider;irBt.hidden=!L||indo||!p||p.dead||L.t==='cidade'||L.k===q.eu?.k||L.t==='sala'&&!L.grupo||L.pvp&&p.level<50||!card.hidden;return pe
 }
 return {rodape,ir:()=>irBt.onclick(),ver:()=>({ligado,feito,junto,indo,cartao:!card.hidden,...dados()}),ligar:v=>{if(v!==ligado)chaveBt.onclick()}}
})();
