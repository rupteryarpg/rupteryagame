// Relatos do alpha (incluído no fim de world-online.js). Duas entradas, as duas só com login (servidor/relatos.sql):
//  · erro: o que quebrar no navegador (erro solto, promessa recusada, quadro ignorado do laço) vai sozinho, uma vez
//    por mensagem e no máximo 10 por sessão. Antes do login fica numa fila de até 5.
//  · bug: o botão "Bug", ao lado do Editor, abre uma caixa para o jogador descrever o problema.
// O texto vai com a versão do site, a página, o navegador e onde o herói estava. O dono lê na tabela rp_pixel_private.relatos.
const RPRelato=(()=>{
 const versao=()=>document.querySelector('meta[name="rupterya-versao"]')?.content||'';
 const vistos=new Set(),fila=[];let enviados=0,caixa=null,botao=null;
 function onde(){try{return p?{heroi:p.id,nivel:p.level,x:Math.round(p.x),y:Math.round(p.y),morto:!!p.dead}:{}}catch{return {}}}
 const comum=()=>({versao:versao(),pagina:location.pathname+location.search.slice(0,80),navegador:navigator.userAgent.slice(0,300),onde:{...onde(),tela:innerWidth+'x'+innerHeight}});
 async function mandar(tipo,dados){return window.RPWorld.api('rp_relato',tipo,{...comum(),...dados})}
 const logado=()=>{try{return !!window.RPWorld?.hasSession?.()}catch{return false}};
 function erro(e,origem){
  try{
   const texto=String(e?.message||e?.reason?.message||e?.reason||e||'erro').slice(0,500);
   const chave=texto+'|'+(origem||'');if(vistos.has(chave)||enviados>=10)return;vistos.add(chave);
   const item={texto:(origem?origem+': ':'')+texto,pilha:String(e?.stack||e?.reason?.stack||e?.error?.stack||'').slice(0,4000)};
   if(!logado()){if(fila.length<5)fila.push(item);return}
   enviados++;mandar('erro',item).catch(()=>{});
  }catch{}
 }
 addEventListener('error',e=>erro(e.error||e,'erro'+(e.filename?' em '+e.filename.split('/').pop()+':'+e.lineno:'')));
 addEventListener('unhandledrejection',e=>erro(e.reason,'promessa'));
 // Depois do login, manda o que ficou na fila.
 setInterval(()=>{while(fila.length&&logado()&&enviados<10){enviados++;mandar('erro',fila.shift()).catch(()=>{})}},10000);

 function abrir(){
  if(!logado()){notify('Entre na conta para reportar um bug.');return}
  if(!caixa){
   caixa=document.createElement('dialog');caixa.id='rp-relato';
   caixa.innerHTML='<form method="dialog"><h3>Reportar bug</h3><p>Conte o que aconteceu e o que você esperava. Onde você está e a versão do jogo vão junto.</p>'+
    '<textarea maxlength="1000" rows="6" placeholder="Ex.: matei o Grifo e o prêmio não apareceu"></textarea><small></small>'+
    '<div><button type="button" value="fechar">Fechar</button><button type="button" value="enviar">Enviar</button></div></form>';
   document.body.appendChild(caixa);
   const st=document.createElement('style');st.textContent='#rp-relato{max-width:420px;width:calc(100vw - 32px);background:#1b1610;color:#f3e6c8;border:2px solid #85714c;border-radius:6px;padding:12px;font:13px system-ui}'+
    '#rp-relato::backdrop{background:#0008}#rp-relato h3{margin:0 0 6px;font-size:15px;color:#ffdd9b}#rp-relato p{margin:0 0 8px;color:#cdbb95}'+
    '#rp-relato textarea{width:100%;box-sizing:border-box;background:#0f0c08;color:#f3e6c8;border:1px solid #6b5a3a;border-radius:3px;padding:6px;font:13px system-ui;resize:vertical}'+
    '#rp-relato small{display:block;min-height:16px;margin:4px 0;color:#f2b36f}#rp-relato div{display:flex;gap:8px;justify-content:flex-end}'+
    '#rp-relato button{background:#2a2921;color:#ffdd9b;border:1px solid #85714c;border-radius:3px;padding:6px 12px;font:600 13px system-ui;cursor:pointer}';
   document.head.appendChild(st);
   const [fechar,enviar]=caixa.querySelectorAll('button'),txt=caixa.querySelector('textarea'),aviso=caixa.querySelector('small');
   fechar.onclick=()=>caixa.close();
   enviar.onclick=async()=>{
    const texto=txt.value.trim();if(texto.length<5){aviso.textContent='Escreva um pouco mais.';return}
    enviar.disabled=true;aviso.textContent='Enviando…';
    try{const r=await mandar('bug',{texto});
     if(r?.erro){aviso.textContent=r.erro==='limite'?'Muitos relatos seguidos. Tente daqui a alguns minutos.':'Não foi possível enviar.';return}
     txt.value='';caixa.close();notify('Bug enviado. Obrigado!');
    }catch{aviso.textContent='Falha na conexão. Tente de novo.'}finally{enviar.disabled=false}
   };
   // Digitar na caixa não aciona atalhos do jogo.
   addEventListener('keydown',e=>{if(caixa.open&&caixa.contains(e.target)&&e.key!=='Escape')e.stopImmediatePropagation()},true);
  }
  caixa.querySelector('small').textContent='';caixa.showModal();caixa.querySelector('textarea').focus();
 }
 function poeBotao(){
  if(botao){botao.hidden=!logado();return}
  const edit=document.getElementById('rp-edit-map');if(!edit)return;
  botao=document.createElement('button');botao.className='small';botao.id='rp-bug';botao.type='button';botao.textContent='Bug';
  botao.title='Reportar um bug';botao.onclick=abrir;botao.hidden=!logado();edit.before(botao);
 }
 setInterval(poeBotao,2000);
 return {erro,abrir};
})();
