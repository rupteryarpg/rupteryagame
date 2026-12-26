// Guildas, inspeção de jogadores e rankings. Tudo passa pelo servidor (servidor/guildas.sql):
// criar (nível 50 + 50.000 de ouro), convidar, cargos, sair; inspecionar só quem está perto; rankings
// de nível, poder e GvG (guildas e heróis), com filtro por classe.
(()=>{
'use strict';
const W=()=>window.RPWorld,by=id=>document.getElementById(id);
const NOME={monk:'Monge',clerig:'Clériga',pyro:'Pyromancer',dwarf:'Anão',mage:'Arcanista',glad:'Knight',cent:'Centurião',arch:'Arqueiro',viking:'Viking',sam:'Samurai',lance:'Lanceiro',pal:'Paladino'};
const CARGO={lider:'Líder',oficial:'Oficial',membro:'Membro'};
const ERRO={ja_tem_guilda:'Já está em uma guilda.',nome_guilda_invalido:'Nome de 3 a 16 letras, números, espaço, _ ou -.',nome_em_uso:'Esse nome já existe.',nivel_baixo:'Precisa de nível 50.',sem_ouro:'Precisa de 50.000 de ouro.',
 so_lider_ou_oficial:'Só o líder ou um oficial pode fazer isso.',so_lider:'Só o líder pode fazer isso.',target_offline:'Jogador offline.',guilda_cheia:'Guilda cheia (30).',invite_pending:'Ele já tem um convite de outra guilda.',
 invite_expired:'Convite expirado.',sem_guilda:'Você não está em uma guilda.',passe_a_lideranca:'Passe a liderança antes de sair (ou saia por último).',fora_da_guilda:'Jogador de outra guilda.',sem_permissao:'Sem permissão.',
 em_gvg:'Em partida de GvG.',longe_demais:'Chegue mais perto para ver.',enter_online_first:'Entre no mundo primeiro.',rapido_demais:'Muitos pedidos seguidos. Aguarde.'};
const erro=e=>ERRO[e?.message]||'Não deu certo agora.';
async function pedir(op,payload={}){return W().api('rp_guilda',op,payload)}
let estado=null,aba='guilda',filtro='',tipo='nivel';
window.RPGuildaEstado=()=>estado;

const css=document.createElement('style');css.textContent=`
.gd-win{width:min(560px,96vw);max-height:92dvh;padding:0;background:#14151d;color:#dfdac7;border:1px solid #a98b56;box-shadow:0 8px 55px #000b;font:13px system-ui;overflow:auto}
.gd-win::backdrop{background:#0709119e}
.gd-win header{position:sticky;top:0;z-index:2;display:flex;gap:6px;align-items:center;padding:9px 12px;background:#0f1015;border-bottom:1px solid #665433}
.gd-win header b{font:700 18px Georgia;color:#ffdf96;margin-right:auto}
.gd-win button{font:600 12px system-ui;border:1px solid #383a48;background:#1e1f27;color:#e9d3a0;cursor:pointer;padding:7px 10px;min-height:30px;border-radius:3px}
.gd-win button:enabled:hover,.gd-win button[aria-pressed=true]{background:#252836;color:#ffe6a9;border-color:#c6a161}
.gd-win button:disabled{opacity:.55;cursor:default}
.gd-win .gd-ok{background:#e0ba70;color:#1b1c22}
.gd-win .gd-mal{border-color:#8a3a33;color:#ffb3a8}
.gd-win section{padding:12px 14px}
.gd-win h3{font:600 13px system-ui;color:#f3c875;margin:12px 0 6px}
.gd-win p{margin:6px 0;color:#c4c9be;line-height:1.45}
.gd-win input,.gd-win select{background:#0d0e14;color:#efe2c2;border:1px solid #3b3e54;padding:7px;border-radius:3px;font:13px system-ui}
.gd-lista{display:grid;gap:4px}
.gd-linha{display:flex;gap:8px;align-items:center;padding:6px 8px;background:#1a1b22;border:1px solid #282a32;border-radius:3px}
.gd-linha.eu{border-color:#c6a161;background:#2a2a21}
.gd-linha span{flex:1;min-width:0;overflow-wrap:anywhere}
.gd-linha small{color:#a9b7a5}
.gd-linha em{font-style:normal;color:#ffd98c;font-variant-numeric:tabular-nums;min-width:22px;text-align:right}
.gd-on{width:8px;height:8px;border-radius:50%;background:#56d06a;flex:none}.gd-off{background:#5b5f5b}
.gd-abas{display:flex;gap:4px;flex-wrap:wrap;padding:8px 14px 0}
.gd-slots{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
.gd-slot{display:flex;gap:7px;align-items:center;padding:5px;background:#1a1b22;border:1px solid #282a32;border-radius:3px;min-height:40px}
.gd-slot small{display:block;color:#93a39a;font-size:10px}
.gd-slot .kt-icon{flex:none}
.gd-acoes{display:flex;gap:5px;flex-wrap:wrap;margin-top:10px}
#gd-tag-guilda{color:#ffd98c}
@media(max-width:560px){.gd-slots{grid-template-columns:1fr}}
`;document.head.append(css);

function janela(id,titulo){
 let d=by(id);if(d)return d;
 d=document.createElement('dialog');d.id=id;d.className='gd-win';
 d.innerHTML='<header><b>'+titulo+'</b><button data-fechar aria-label="Fechar">×</button></header><div class="gd-corpo"></div>';
 d.querySelector('[data-fechar]').onclick=()=>d.close();
 d.addEventListener('keydown',e=>e.stopPropagation());
 document.body.append(d);return d;
}
// Nome de jogador ou de guilda: não se traduz.
const dito=n=>{const x=document.createElement('bdi');x.translate=false;x.textContent=n;return x};
const el=(tag,txt,cl)=>{const x=document.createElement(tag);if(txt!=null)x.textContent=txt;if(cl)x.className=cl;return x};
const botao=(txt,fn,cl)=>{const b=el('button',txt,cl);b.type='button';b.onclick=async()=>{b.disabled=true;try{await fn()}finally{b.disabled=false}};return b};
const aviso=t=>{try{notify(t)}catch{}};

// ───── Janela da guilda ─────
async function status(){try{estado=await pedir('status');window.dispatchEvent(new Event('rp-guilda'))}catch{}return estado}
async function acao(op,payload,ok){
 try{estado=await pedir(op,payload);if(ok)aviso(ok);window.dispatchEvent(new Event('rp-guilda'));if(estado?.ouro!=null&&p){p.gold=Number(estado.ouro);Armory.refresh?.()}pintar()}
 catch(e){aviso(erro(e));const h=by('gd-msg');if(h)h.textContent=erro(e)}
}
function pintar(){
 const d=by('gd-janela');if(!d?.open)return;const c=d.querySelector('.gd-corpo');c.replaceChildren();
 const abas=el('nav',null,'gd-abas');
 for(const [k,t] of [['guilda','Guilda'],['ranking','Rankings']]){const b=botao(t,()=>{aba=k;pintar()});b.setAttribute('aria-pressed',String(aba===k));abas.append(b)}
 c.append(abas);
 const s=el('section');c.append(s);
 if(aba==='ranking'){rankings(s);return}
 const g=estado?.guilda,cv=estado?.convite;
 if(cv){const box=el('div',null,'gd-linha');box.append(el('span','Convite da guilda '+cv.guilda+' (por '+cv.por+')'),botao('Aceitar',()=>acao('aceitar',{},'Você entrou na guilda '+cv.guilda),'gd-ok'),botao('Recusar',()=>acao('recusar')));s.append(box)}
 if(!g){
  s.append(el('h3','Criar guilda'),el('p','Custa 50.000 de ouro e pede nível 50. Até 30 membros. O nome da guilda aparece acima do nome de todos os membros.'));
  const f=el('div',null,'gd-acoes'),nome=el('input');nome.maxLength=16;nome.placeholder='Nome da guilda';nome.id='gd-nome';
  f.append(nome,botao('Criar · 50.000 ouro',()=>acao('criar',{nome:nome.value.trim()},'Guilda criada!'),'gd-ok'));s.append(f,el('p','','',));
  s.lastChild.id='gd-msg';
  s.append(el('p','Sem guilda? Peça a um líder ou oficial para dar dois cliques em você e escolher “Convidar para a guilda”.'));
  return;
 }
 const topo=el('div');topo.append(el('h3',g.nome+' · '+g.membros.length+'/30'),el('p','Seu cargo: '+CARGO[g.cargo]+' · GvG: '+g.semana+' pts na semana · '+g.pontos+' no total · '+g.vitorias+'V '+g.empates+'E '+g.derrotas+'D'));s.append(topo);
 const lista=el('div',null,'gd-lista');
 for(const m of g.membros){
  const l=el('div',null,'gd-linha'+(m.id===W().user()?' eu':''));const on=el('i',null,'gd-on'+(m.online?'':' gd-off'));
  const t=el('span');t.append(dito(m.nick),el('small',' · '+CARGO[m.cargo]+' · '+(NOME[m.classe]||m.classe||'')+' · Nv. '+m.nivel));l.append(on,t);
  if(m.id!==W().user()){
   if(g.cargo==='lider'){
    if(m.cargo==='membro')l.append(botao('Oficial',()=>acao('promover',{target:m.id},m.nick+' agora é oficial')));
    if(m.cargo==='oficial')l.append(botao('Membro',()=>acao('rebaixar',{target:m.id},m.nick+' agora é membro')));
    l.append(botao('Líder',()=>{if(confirm('Passar a liderança para '+m.nick+'?'))return acao('lideranca',{target:m.id},m.nick+' é o novo líder')}));
   }
   if(g.cargo==='lider'&&m.cargo!=='lider'||g.cargo==='oficial'&&m.cargo==='membro')l.append(botao('Expulsar',()=>{if(confirm('Expulsar '+m.nick+'?'))return acao('expulsar',{target:m.id},m.nick+' saiu da guilda')},'gd-mal'));
  }
  lista.append(l);
 }
 s.append(lista);
 const pe=el('div',null,'gd-acoes');
 pe.append(botao('GvG',()=>{d.close();window.RPGvg?.abrir()}),botao('Rankings',()=>{aba='ranking';pintar()}),
  botao(g.cargo==='lider'&&g.membros.length===1?'Desfazer guilda':'Sair da guilda',()=>{if(confirm(g.cargo==='lider'&&g.membros.length===1?'Desfazer a guilda '+g.nome+'? O ouro não volta.':'Sair da guilda '+g.nome+'?'))return acao('sair',{},'Você saiu da guilda')},'gd-mal'));
 s.append(pe,el('p','Para convidar: dois cliques no jogador → “Convidar para a guilda”.'));
 const m=el('p');m.id='gd-msg';s.append(m);
}
async function abrir(qual='guilda'){
 if(!W()?.live()){aviso('Entre no mundo primeiro.');return}
 aba=qual;const d=janela('gd-janela','Guilda');if(!d.open)d.showModal();
 d.querySelector('.gd-corpo').replaceChildren(el('section','Carregando…'));await status();pintar();
}

// ───── Rankings ─────
async function rankings(s){
 const abas=el('div',null,'gd-acoes');
 for(const [k,t] of [['nivel','Nível'],['poder','Poder'],['gvg_guildas','GvG Guildas'],['gvg_herois','GvG Heróis']]){const b=botao(t,()=>{tipo=k;pintar()});b.setAttribute('aria-pressed',String(tipo===k));abas.append(b)}
 const sel=el('select');sel.append(new Option('Todas as classes',''));for(const [k,n] of Object.entries(NOME))sel.append(new Option(n,k));sel.value=filtro;sel.onchange=()=>{filtro=sel.value;pintar()};
 if(tipo!=='gvg_guildas')abas.append(sel);
 s.append(abas);
 const lista=el('div','Carregando…','gd-lista');s.append(lista);
 try{
  const r=await pedir('ranking',{tipo,classe:tipo==='gvg_guildas'?'':filtro});lista.textContent='';
  if(!r.ranking.length)lista.append(el('p',tipo.startsWith('gvg')?'Ninguém pontuou na GvG nesta semana ainda.':'Nada por aqui ainda.'));
  r.ranking.forEach((v,i)=>{
   const l=el('div',null,'gd-linha'+(v.eu?' eu':''));l.append(el('em',(i+1)+'º'));
   let nome,info,valor;
   if(tipo==='gvg_guildas'){nome=v.nome;info=v.membros+' membros · '+v.vitorias+'V '+v.empates+'E '+v.derrotas+'D · total '+v.total;valor=v.semana+' pts'}
   else if(tipo==='gvg_herois'){nome=v.nick;info=(NOME[v.classe]||v.classe)+(v.guilda?' · '+v.guilda:'')+' · '+v.abates+' abates · '+v.partidas+' partidas';valor=v.semana+' pts'}
   else{nome=v.nick;info=(NOME[v.classe]||v.classe)+(v.guilda?' · '+v.guilda:'')+(tipo==='poder'?' · Nv. '+v.nivel:'');valor=tipo==='poder'?Armory.numeroPoder(Armory.escalaPoder(v.poder)):'Nv. '+v.nivel}
   const t=el('span'),total=el('b');total.append(valor);t.append(dito(nome),el('small',' · '+info));l.append(t,total);lista.append(l);
  });
  if(tipo.startsWith('gvg'))s.append(el('p','Semana de sábado a sexta. No fim de semana, quem jogou pega o prêmio na janela da GvG.'));
 }catch(e){lista.textContent=erro(e)}
}

// ───── Inspecionar (dois cliques em outro jogador) ─────
async function inspecionar(v,acoesParty=[]){
 const d=janela('gd-inspecao','Jogador');if(!d.open)d.showModal();
 const c=d.querySelector('.gd-corpo');c.replaceChildren(el('section','Carregando…'));
 let j=null;try{j=(await pedir('inspecionar',{target:v.id})).jogador}catch(e){c.replaceChildren(el('section',erro(e)))}
 const s=el('section');
 if(j){
  d.querySelector('header b').translate=false;d.querySelector('header b').textContent=j.nick;
  const poder=Armory.escalaPoder(j.poder);
  const resumo=el('p',(NOME[j.classe]||j.classe)+' · Nível '+j.nivel+' · Poder ')
  resumo.append(Armory.numeroPoder(poder),j.guilda?' · '+CARGO[j.cargo]+' de '+j.guilda:' · Sem guilda')
  s.append(resumo)
  s.append(el('h3','Equipamento'));
  // O mesmo boneco do inventário, com nível e poder (Armory.boneco). Passe o mouse para ver a peça e as jóias.
  const g=Armory.boneco(j.equipamento||{},{marcas:j.marcas||{},joias:j.joias||{},nivel:j.nivel,poder});
  const pet=window.RPPets?.LISTA[j.pet],lp=el('div',null,'gd-linha');
  if(pet){const t=el('span');t.append(el('b',pet.nome),el('small',' · '+pet.passiva));lp.append(Armory.icon(Armory.book.get('pet-'+j.pet)),t)}
  s.append(g,el('h3','Pet'),pet?lp:el('p','Sem pet.'));
  const graus=Object.entries(j.graus||{}).filter(([,n])=>n>1);
  if(graus.length)s.append(el('p','Habilidades: '+graus.map(([k,n])=>k.toUpperCase()+' grau '+n).join(' · ')));
 }
 const a=el('div',null,'gd-acoes');
 for(const [txt,fn] of acoesParty)a.append(fn?botao(txt,()=>{d.close();fn()}):el('small',txt));
 const g=estado?.guilda;
 if(j&&!j.guilda&&g&&g.cargo!=='membro')a.append(botao('Convidar para a guilda',()=>acao('convidar',{target:v.id},'Convite de guilda enviado a '+j.nick),'gd-ok'));
 s.append(a);c.replaceChildren(s);
}

// ───── Botões e convites ─────
function instalar(){
 const salas=by('sl-open');if(!salas){setTimeout(instalar,500);return}
 if(by('gd-open'))return;
 const b=el('button','Guilda','small');b.id='gd-open';b.onclick=()=>abrir('guilda');
 const r=el('button','Ranking','small');r.id='gd-rank';r.onclick=()=>abrir('ranking');
 salas.after(b,r);
}
instalar();
// Consulta leve: avisa de convite novo (ele vale 60 s) e mantém o nome da guilda em dia.
let avisado='';
setInterval(async()=>{
 if(!W()?.live()||document.hidden)return;
 const r=await status();const cv=r?.convite;
 if(cv&&avisado!==cv.expira){avisado=cv.expira;aviso('Convite da guilda '+cv.guilda+' · abra Guilda para aceitar');}
},30000);
window.addEventListener('rp-online',()=>status());
// Nome da guilda acima do nome do personagem: “Líder · Hunter” em letra dourada com contorno, na fonte de títulos do jogo (Jersey).
const TOM={lider:'#ffd56a',oficial:'#ffe7a8',membro:'#e9d7a8'};
window.rpTagGuilda=(ctx,nome,cargo,x,y)=>{
 if(!nome)return;const t=(CARGO[cargo]||'Membro')+' · '+nome;
 ctx.save();ctx.textAlign='center';ctx.font='14px Jersey,Georgia,serif';ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle='#1a120a';ctx.strokeText(t,x,y);
 const g=ctx.createLinearGradient(0,y-10,0,y);g.addColorStop(0,'#fff6d2');g.addColorStop(1,TOM[cargo]||TOM.membro);ctx.fillStyle=g;ctx.fillText(t,x,y);ctx.restore();
};
window.RPGuilda={abrir,inspecionar,status,estado:()=>estado};
})();
