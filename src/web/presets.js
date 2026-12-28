// Presets de equipamento (pedido do dono, 28/12/2026: "vou criar um preset Holy mais defesa mágica [...] pra não ter que ficar trocando toda hora").
// Incluído em armory.js. Até 6 por personagem, guardados no servidor (operação `preset`, servidor/defesas.sql): cada um é a lista das peças vestidas na hora
// de salvar, pela marca de cada peça. Um toque veste tudo de uma vez, também na caçada, 2 s depois do último golpe. Peça vendida ou guardada no depot não volta.
const RPPresets=(()=>{
 const MAX=6;let menu=-1,nomeando=-1,ocupado=false;
 const lista=()=>Array.isArray(p?.presets)?p.presets:[];
 // Cada espaço do preset está vestido agora?
 function vestido(P,s=raw()){
  if(!s)return false;const no=k=>book.get(s.equipment?.[k]);
  return Object.entries(P.e||{}).every(([k,[,marca]])=>{const bate=i=>!!i&&i.starTag===marca;return bate(no(k))||(k==='ring'||k==='ring2')&&bate(no(k==='ring'?'ring2':'ring'))})
 }
 // O desenho do botão: a defesa que mais pesa no conjunto e a proteção de elemento mais alta dele.
 function resumo(P){
  const s=raw();if(!s)return [];const tem=[...Object.values(s.equipment||{}),...(s.bag||[])].map(id=>book.get(id)).filter(i=>i?.slot),r={def:0,mdef:0},el={};
  for(const [,marca] of Object.values(P.e||{})){const i=tem.find(i=>i.starTag===marca);if(!i)continue;const st=stars.effective(i).stats||{};r.def+=st.def||0;r.mdef+=st.mdef||0;for(const [k,v] of Object.entries(st.resist||{}))el[k]=(el[k]||0)+v}
  const L=[];if(r.def||r.mdef)L.push(r.def>=r.mdef?['def','Mais defesa física']:['mdef','Mais defesa mágica']);
  const [k,v]=Object.entries(el).sort((a,b)=>b[1]-a[1])[0]||[];if(v>=5)L.push([IC.includes(k)?k:'magic','Proteção '+RPCombate.nome(k).toLowerCase()+' '+Math.round(v)+'%',RPCombate.cor(k)]);
  return L
 }
 async function pede(acao,indice,mais={}){
  if(!window.RPWorld?.live())return say('Entre no mundo online.');if(ocupado||pending)return;ocupado=true;refresh(true);
  try{const r=await RPWorld.doing('preset',{acao,...(indice!=null?{indice}:{}),...mais});
   if(r.erro)say(problem(r.erro));
   else if(acao==='vestir'){const d=r.detalhe||{};if(d.pecas)window.RPSom?.oficio?.('joia',.5);say(d.preset+': '+(d.pecas?d.pecas===1?'1 peça trocada':d.pecas+' peças trocadas':'já estava vestido')+(d.faltam?' · '+(d.faltam===1?'1 não está mais com você':d.faltam+' não estão mais com você'):'')+'.')}
   else say({salvar:'Preset salvo com o que você está usando.',nome:'Nome trocado.',apagar:'Preset apagado. As peças continuam com você.'}[acao])}
  catch{say('Sem resposta do servidor. Tente de novo.')}
  finally{ocupado=false;menu=nomeando=-1;refresh(true)}
 }
 function campo(valor,ao){
  const f=el('form','rp-pre-nome'),i=document.createElement('input');i.maxLength=14;i.value=valor;i.placeholder='Nome do preset';i.setAttribute('aria-label','Nome do preset');i.autocomplete='off';
  const ok=button('Salvar',()=>{});ok.type='submit';f.append(i,ok,button('Cancelar',()=>{nomeando=menu=-1;refresh(true)}));f.onsubmit=e=>{e.preventDefault();ao(i.value.trim())};for(const ev of ['keydown','keyup'])i.addEventListener(ev,e=>{e.stopPropagation();if(e.key==='Escape'){nomeando=menu=-1;refresh(true)}});
  setTimeout(()=>{i.focus();i.select()});return f
 }
 let visto='';
 function desenha(){
  const box=document.getElementById('kt-presets');if(!box)return;const L=lista(),s=raw(),ligado=!!window.RPWorld?.live();
  const chave=JSON.stringify([L,s?.equipment,(s?.bag||[]).length,menu,nomeando,ocupado,ligado,p?.id]);if(chave===visto)return;visto=chave;
  box.hidden=!ligado;box.replaceChildren();if(!ligado)return;
  const linha=el('div','rp-pre-linha');linha.append(el('span','rp-pre-rot','Presets'));
  L.forEach((P,n)=>{
   const g=el('span','rp-pre'+(vestido(P,s)?' rp-pre-on':'')),b=button('',()=>pede('vestir',n),'rp-pre-b'),m=button('⋯',()=>{menu=menu===n?-1:n;nomeando=-1;refresh(true)},'rp-pre-m');
   for(const [ic,t,cor] of resumo(P)){const e=icAtrib(ic);e.title=t;if(cor)e.style.setProperty('--c',cor);b.append(e)}
   b.append(el('b','',P.n));b.title=(vestido(P,s)?'Vestido agora · ':'Vestir ')+P.n+' · '+Object.keys(P.e||{}).length+' peças';b.disabled=ocupado;m.setAttribute('aria-label','Opções de '+P.n);g.append(b,m);linha.append(g)});
  if(L.length<MAX){const b=button(L.length?'+':'+ Salvar o que estou usando',()=>{nomeando=L.length;menu=-1;refresh(true)},'rp-pre-novo');b.title='Salvar o que você está usando como preset';b.disabled=ocupado;linha.append(b)}
  // O nome e as opções tomam o lugar da linha: a janela não cresce.
  if(nomeando===L.length)return box.append(campo('',nome=>pede('salvar',null,{nome})));
  if(nomeando>=0&&L[nomeando]){const n=nomeando;return box.append(campo(L[n].n,nome=>pede('nome',n,{nome})))}
  if(menu>=0&&L[menu]){const n=menu,o=el('div','rp-pre-linha'),v=button('‹',()=>{menu=-1;refresh(true)},'rp-pre-m');v.setAttribute('aria-label','Voltar');v.title='Voltar';o.append(v,el('b','rp-pre-rot',L[n].n),button('Salvar o de agora',()=>pede('salvar',n)),button('Mudar nome',()=>{nomeando=n;refresh(true)}),button('Apagar',()=>pede('apagar',n),'rp-pre-x'));return box.append(o)}
  box.append(linha);linha.querySelector('.rp-pre-on')?.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 return {desenha,vestido,lista}
})();
