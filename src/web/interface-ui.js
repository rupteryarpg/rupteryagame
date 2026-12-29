// Janela Interface: teclas de atalho, Battle Log dentro do Analisador e botões visíveis do painel de ações.
// Completa a janela de ajuste da HUD (armory.js), que já cuida da escala, de mover e de redimensionar.
(()=>{
'use strict';
const SAVE='rp-interface-v1',$=id=>document.getElementById(id),body=document.body;
let cfg={bl:true,ocultos:[]};
try{cfg={...cfg,...JSON.parse(localStorage.getItem(SAVE)||'{}')}}catch{}
const salva=()=>{try{localStorage.setItem(SAVE,JSON.stringify(cfg))}catch{}};
// Um estado efetivo para as folhas CSS, o personagem da mochila e o cenário da loja.
// Só consulte a preferência do sistema quando o jogador escolher esse modo.
const reduzido=matchMedia('(prefers-reduced-motion: reduce)');
const modoAtual=()=>['auto','nao'].includes(cfg.animar)?cfg.animar:'sim';
function movimento(){
 const modo=modoAtual(),ativo=modo==='sim'||(modo==='auto'&&!reduzido.matches);
 document.documentElement.dataset.rpAnimar=ativo?'sim':'nao';
 if($('rp-animacoes'))$('rp-animacoes').value=modo;
 for(const b of document.querySelectorAll('#kt .rp-efeitos')){
  b.dataset.ativo=String(ativo);
  b.title=(ativo?'Pausar':'Animar')+' efeitos de itens e lojas';
  b.setAttribute('aria-label',b.title)
 }
}
function definirMovimento(modo){cfg.animar=modo;movimento();salva()}
reduzido.addEventListener('change',()=>{if(modoAtual()==='auto')movimento()});
movimento();
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n};
const desk=()=>body.classList.contains('rp-moba')&&!body.classList.contains('rp-touch');

// Battle Log junto do Analisador: com o Analisador aberto a lista vai para dentro dele;
// fechado, vai para baixo do resumo da hunt (XP/h). Fora da hunt volta para a janela própria.
let secao=null,secaoResumo=null;
function cabeca(id){
 const s=el('div','rp-bl-sec');s.id=id;
 const h=el('h4');const t=el('span','','Battle Log');const prox=el('button','','Tab ›');prox.type='button';prox.title='Próximo alvo';
 prox.onclick=()=>$('bl-next')?.click();h.append(t,prox);s.append(h);return s;
}
function battle(){
 const hunt=$('rp-hunt'),box=$('battle-log'),list=$('bl-list'),corpo=$('rp-hunt-body'),meter=$('kt-meter');
 if(!hunt||!box||!list||!corpo)return;
 if(!secao){
  secao=cabeca('rp-hunt-bl');
  const olha=n=>n&&new MutationObserver(battle).observe(n,{attributes:true,attributeFilter:['hidden']});
  olha(box);olha(hunt);olha(meter);
 }
 if(meter&&!secaoResumo){secaoResumo=cabeca('rp-meter-bl');meter.append(secaoResumo)}
 if(secao.parentElement!==corpo||corpo.firstElementChild!==secao)corpo.prepend(secao);
 if(secaoResumo&&secaoResumo.parentElement!==meter)meter.append(secaoResumo);
 const pode=cfg.bl&&desk();
 const alvo=pode&&!hunt.hidden?secao:pode&&meter&&!meter.hidden&&secaoResumo?secaoResumo:box;
 if(list.parentElement!==alvo)alvo.append(list);
 body.classList.toggle('rp-bl-dentro',alvo!==box);
 meter?.classList.toggle('rp-com-bl',alvo===secaoResumo);
 for(const s of [secao,secaoResumo]){if(!s)continue;s.hidden=s!==alvo;s.classList.toggle('rp-bl-vazio',box.hidden)}
}

// Botões do painel de ações (Gold, Abates, Equipar, Auto farm...) que o jogador quer ver.
const chave=n=>n.id||n.querySelector('strong[id]')?.id||(n.textContent||'').split(/[:(]/)[0].replace(/[\d.,]/g,'').trim();
const rotulo=n=>(n.textContent||'').split(/[:(]/)[0].replace(/[\d.,]+/g,'').replace(/^[^\p{L}]+/u,'').trim();
function botoes(){
 const c=document.querySelector('.coins');if(!c)return[];
 const a=[...c.children].filter(n=>!n.classList.contains('rw-grip'));
 for(const n of a)n.classList.toggle('rp-oculto',cfg.ocultos.includes(chave(n)));
 return a;
}

// Monta as seções novas dentro da janela de ajuste da HUD.
let montado=false,lista=null,listaBotoes=null;
function teclas(){
 if(!lista||!window.RPTeclas)return;
 lista.replaceChildren(...RPTeclas.acoes().map(a=>{
  const linha=el('div','rp-if-tecla');const b=el('button','',RPTeclas.nome(a.tecla));b.type='button';
  b.title='Trocar a tecla de '+a.nome;b.setAttribute('aria-label',a.nome+': '+RPTeclas.nome(a.tecla)+'. Clique para trocar.');
  b.onclick=()=>{
   for(const x of lista.querySelectorAll('button.ouvindo'))x.classList.remove('ouvindo');
   b.classList.add('ouvindo');b.textContent='Aperte…';
   RPTeclas.escutar(k=>{b.classList.remove('ouvindo');const r=RPTeclas.definir(a.id,k);teclas();if(typeof r==='string')aviso(a.nome+' em '+RPTeclas.nome(k)+'; '+r+' ficou com a tecla antiga.');else if(!r)aviso('Essa tecla não pode ser usada.')});
  };
  linha.append(el('span','',a.nome),b);return linha;
 }));
}
let avisoEl=null;
function aviso(t){if(avisoEl){avisoEl.textContent=t;clearTimeout(aviso.t);aviso.t=setTimeout(()=>avisoEl.textContent='',4000)}}
function pintaBotoes(){
 if(!listaBotoes)return;
 listaBotoes.replaceChildren(...botoes().map(n=>{
  const k=chave(n),l=el('label','rp-if-check'),c=el('input');c.type='checkbox';c.checked=!cfg.ocultos.includes(k);
  c.onchange=()=>{cfg.ocultos=cfg.ocultos.filter(x=>x!==k);if(!c.checked)cfg.ocultos.push(k);salva();botoes()};
  l.append(c,el('span','',rotulo(n)||k));return l;
 }));
}
function monta(){
 const janela=$('kt-hud'),corpo=janela?.querySelector('.rw-content');
 if(!corpo)return false;
 if(montado)return true;montado=true;
 const t=janela.querySelector('.rw-bar strong');if(t)t.textContent='Interface';
 const bt=$('kt-hud-toggle');if(bt){bt.textContent='Interface';bt.title='Tamanho, posição, teclas e botões da interface'}
 const arr=$('kt-arrange');if(arr)arr.textContent='Mover e mudar o tamanho das partes';
 const s1=el('section','rp-if');s1.append(el('h5','','Analisador'));
 const l=el('label','rp-if-check'),c=el('input');c.type='checkbox';c.checked=cfg.bl;
 c.onchange=()=>{cfg.bl=c.checked;salva();battle()};l.append(c,el('span','','Mostrar o Battle Log dentro do Analisador'));
 s1.append(l,el('small','','Puxe o canto dourado do Analisador para baixo para ver tudo.'));
 const sc=el('section','rp-if'),lc=el('label','rp-if-check'),cc=el('input');cc.type='checkbox';cc.id='rp-if-chat';cc.checked=window.RPChat?.ligado()!==false;cc.onchange=()=>window.RPChat?.ligar(cc.checked);
 lc.append(cc,el('span','','Mostrar o chat'));sc.append(el('h5','','Chat'),lc,el('small','','Enter abre a escrita e envia; Esc volta para o jogo.'));
 const s2=el('section','rp-if');s2.append(el('h5','','Botões do painel de ações'));listaBotoes=el('div','rp-if-botoes');s2.append(listaBotoes);
 const s3=el('section','rp-if');s3.append(el('h5','','Teclas de atalho'));lista=el('div','rp-if-teclas');
 avisoEl=el('small','rp-if-aviso');avisoEl.setAttribute('role','status');
 const rest=el('button','','Restaurar teclas');rest.type='button';rest.onclick=()=>{RPTeclas?.restaurar();teclas();aviso('Teclas originais de volta.')};
 s3.append(lista,avisoEl,rest,el('small','','W, A, S e D só servem de atalho no movimento por clique; nos outros modos elas andam.'));
 const s0=el('section','rp-if');s0.append(el('h5','','Gráficos'));
 for(const [v,t] of [['leve','Leve: mais FPS (recomendado no celular)'],['alta','Alta: mais nitidez']]){
  const l0=el('label','rp-if-check'),r=el('input');r.type='radio';r.name='rp-graficos';r.value=v;r.checked=window.rpGraficosAtual?.()===v;
  r.onchange=()=>{if(r.checked){window.rpGraficos?.(v);aviso(v==='leve'?'Gráficos leves.':'Gráficos em alta.')}};l0.append(r,el('span','',t));s0.append(l0);
 }
 const anim=el('section','rp-if'),modo=el('select');
 modo.id='rp-animacoes';
 const rotuloAnim=el('label','','Animações de itens e lojas');
 rotuloAnim.htmlFor=modo.id;
 for(const [v,t] of [['auto','Seguir o sistema'],['sim','Ligadas'],['nao','Desligadas']]){
  const opt=el('option','',t);opt.value=v;modo.append(opt)
 }
 modo.onchange=()=>definirMovimento(modo.value);
 anim.append(rotuloAnim,modo);
 const s00=el('section','rp-if');s00.append(el('h5','','Idioma'),RPIdioma.seletor());
 corpo.append(s00,s0,anim,s1,sc,s2,s3);
 for(const alvo of [$('kt-load'),$('kt-catalog')?.querySelector('.rw-min')]){
  if(!alvo)continue;
  const atalho=el('button','rp-efeitos','Efeitos');atalho.type='button';
  atalho.onclick=()=>definirMovimento(document.documentElement.dataset.rpAnimar==='sim'?'nao':'sim');
  alvo.before(atalho)
 }
 movimento();
 teclas();pintaBotoes();
 new MutationObserver(()=>{if(!janela.hidden){pintaBotoes();teclas()}else RPTeclas?.parar()}).observe(janela,{attributes:true,attributeFilter:['hidden']});
 return true;
}
window.addEventListener('rp-teclas',()=>teclas());
let olhando=false;
const espera=setInterval(()=>{
 battle();botoes();
 const c=document.querySelector('.coins');
 if(c&&!olhando){olhando=true;new MutationObserver(()=>{botoes();pintaBotoes()}).observe(c,{childList:true})}
 if(monta()&&secao&&olhando)clearInterval(espera);
},700);
new MutationObserver(()=>battle()).observe(body,{attributes:true,attributeFilter:['class']});
})();
