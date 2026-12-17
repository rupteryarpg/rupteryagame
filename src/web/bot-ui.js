// Controles da aba Bot. Os perfis da classe são imutáveis. A ficha guarda
// uma cópia das regras em uso, inclusive se o jogador ainda não lhes deu nome.
function montarBot(painel){
  'use strict'
  const faixa=(k,titulo,min,max,sufixo='')=>
    `<label class="bt-faixa"><span>${titulo}</span><output id="bt-${k}-valor"></output>
      <input type="range" id="bt-${k}" data-regra="${k}" data-unidade="${sufixo}" min="${min}" max="${max}" step="1"></label>`
  painel.innerHTML=`
    <article>
      <div class="bt-linha"><small id="bt-heroi"></small><span id="bt-situacao"></span></div>
      <div class="bt-linha">
        <select id="bt-perfil" aria-label="Predefinição de caça"></select>
        <button id="bt-novo">Salvar como</button>
        <button id="bt-opcoes" hidden>Editar</button>
      </div>
      <div id="bt-editor" hidden>
        <input id="bt-nome" type="text" maxlength="24" autocomplete="off" placeholder="Nome da caçada" aria-label="Nome da predefinição">
        <div class="bt-linha"><button id="bt-salvar"></button><button id="bt-cancelar">Cancelar</button><button id="bt-excluir">Excluir</button></div>
      </div>
      <div class="bt-linha"><span role="status" id="bt-aviso"></span><button id="bt-repor" hidden>Restaurar</button></div>
    </article>
    <article>
      <div class="bt-linha"><b>Movimento</b>
        <div class="bt-modos"><button id="bt-box">Box</button><button id="bt-kite">Kite</button></div>
      </div>
      <div id="bt-agrupar">${faixa('grupo','Monstros por box',1,8)}</div>
      <div id="bt-recuar" class="bt-dupla">
        ${faixa('distancia','Distância',2,7,' SQMs')}${faixa('encostados','Podem encostar',0,8)}
      </div>
      <div id="bt-explica"></div>
      <label class="bt-check"><input type="checkbox" id="bt-evitarChefes" data-regra="evitarChefes"> Evitar iniciar luta com chefes</label>
    </article>
    <article>
      <div class="bt-linha"><b>Poções</b><span id="bt-usos"></span></div>
      <div class="bt-dupla">
        <div class="bt-vida">
          ${faixa('hp','Vida até',1,100,'%')}
          <select id="bt-vida" data-regra="vida" aria-label="Poção de vida">
            <option value="auto">H e depois mochila</option><option value="cinto">Tecla H · +65 PV</option>
            <option value="bolsa">Mochila · +60 PV</option><option value="off">Desligada</option>
          </select>
          <div id="bt-estoque-vida"></div>
        </div>
        <div class="bt-mana">
          ${faixa('mp','Mana até',1,100,'%')}
          <select id="bt-mana" data-regra="mana" aria-label="Poção de mana">
            <option value="sim">Mochila · +45 MP</option><option value="nao">Desligada</option>
          </select>
          <div id="bt-estoque-mana"></div>
        </div>
      </div>
      <div class="bt-dupla bt-limites">
        <label>Intervalo (s)<input id="bt-intervalo" data-regra="intervalo" type="number" inputmode="numeric" min="1" max="10"></label>
        <label>Reserva<input id="bt-reserva" data-regra="reserva" type="number" inputmode="numeric" min="0" max="99"></label>
      </div>
      <div class="bt-nota">Vida tem prioridade. A reserva vale por tipo. No idle, as doses seguem a média da caça.</div>
      <details id="bt-feira">
        <summary>Repor poções na praça</summary>
        <div id="bt-saldo"></div>
        <div class="bt-linha"><button id="bt-cinto">5 de H · 22</button><button id="bt-cura">1 de vida · 30</button><button id="bt-refil">1 de mana · 30</button></div>
        <span id="bt-compra" role="status"></span>
      </details>
    </article>
    <div class="bt-linha bt-rodape"><span id="bt-estado"></span><button id="bt-ligar"></button></div>`
  const el=id=>painel.querySelector('#bt-'+id)
  const campos=[...painel.querySelectorAll('[data-regra]')]
  const opcoes=()=>[...Progressao.modelos(p.id),...p.jornada.perfis]
  const texto=(k,t)=>{if(el(k).textContent!==t)el(k).textContent=t}
  const fecharEditor=()=>{el('editor').hidden=true;texto('excluir','Excluir')}
  const alterado=()=>JSON.stringify(p.jornada.bot)!==JSON.stringify(opcoes()[p.jornada.perfil].bot)
  function aviso(msg=''){
    const mudou=alterado()
    el('repor').hidden=!mudou
    texto('aviso',msg||(mudou?'Ajustes ativos · predefinição preservada':RHUNT.farm().on?'Mudar regras reinicia a medição idle.':'Em uso · salvo neste personagem'))
  }
  function refletir(){
    const b=p.jornada.bot,box=b.modo==='box'
    el('agrupar').hidden=!box;el('recuar').hidden=box
    el('box').setAttribute('aria-pressed',String(box))
    el('kite').setAttribute('aria-pressed',String(!box))
    el('hp').disabled=b.vida==='off';el('mp').disabled=!b.mana
    el('distancia').max=Progressao.maxDistancia(p.id)
    for(const campo of campos){
      const k=campo.dataset.regra
      if(campo.type==='checkbox')campo.checked=b[k]
      else campo.value=k==='mana'?(b.mana?'sim':'nao'):String(b[k])
      if(campo.type==='range')texto(k+'-valor',campo.value+campo.dataset.unidade)
    }
    texto('explica',box?
      (b.grupo===1?'Ataca o primeiro alvo sem esperar reforços.':'Tenta juntar '+b.grupo+', para e limpa a box. Com pouca vida, ataca antes.'):
      (b.encostados?'Recua a partir de '+(b.encostados+1)+' em contato.':'Tenta recuar antes do contato.')+
      (Progressao.distancia(p.id)===1?' No corpo a corpo, recua entre golpes.':' Procura manter '+b.distancia+' SQMs.'))
    if(!box&&b.encostados===8)texto('explica','Aceita os oito vizinhos. Sem recuo automático por contato.')
    aviso()
  }
  function aplicar(k,v){
    RHUNT.configurar({...p.jornada.bot,[k]:v})
    refletir()
  }
  for(const campo of campos){
    const k=campo.dataset.regra
    if(campo.type==='range')campo.oninput=()=>texto(k+'-valor',campo.value+campo.dataset.unidade)
    campo.onchange=()=>{
      if(campo.value===''){refletir();return}
      const v=campo.type==='checkbox'?campo.checked:k==='mana'?campo.value==='sim':
        k==='vida'?campo.value:Math.round(Number(campo.value))
      aplicar(k,v)
    }
  }
  for(const k of ['box','kite'])el(k).onclick=()=>aplicar('modo',k)
  function lista(){
    const j=p.jornada,select=el('perfil')
    select.replaceChildren()
    const base=document.createElement('optgroup'),custom=document.createElement('optgroup')
    base.label=p.c.name;custom.label='Minhas predefinições'
    opcoes().forEach((v,i)=>(i<3?base:custom).append(new Option(v.nome,String(i))))
    select.append(base);if(j.perfis.length)select.append(custom)
    select.value=String(j.perfil)
    el('opcoes').hidden=j.perfil<3
    fecharEditor()
    refletir()
  }
  function escolher(i){
    p.jornada.perfil=i
    RHUNT.configurar(opcoes()[i].bot)
    lista();window.rpSaveTown?.()
  }
  el('perfil').onchange=()=>escolher(Number(el('perfil').value))
  el('repor').onclick=()=>escolher(p.jornada.perfil)
  let editar=false
  function editor(alterar){
    editar=alterar
    el('editor').hidden=false
    el('nome').value=editar?opcoes()[p.jornada.perfil].nome:''
    el('excluir').hidden=!editar
    texto('excluir','Excluir');texto('salvar',editar?'Atualizar':'Criar')
    el('nome').focus()
  }
  el('novo').onclick=()=>editor(false)
  el('opcoes').onclick=()=>editor(true)
  el('cancelar').onclick=()=>{fecharEditor();aviso()}
  el('salvar').onclick=()=>{
    const j=p.jornada,nome=Progressao.nomePerfil(el('nome').value)
    if(!nome)return aviso('Digite um nome.')
    if(!editar&&j.perfis.length>=12)return aviso('12 perfis salvos. Edite ou exclua um deles.')
    if(opcoes().some((v,i)=>(!editar||i!==j.perfil)&&v.nome.toLowerCase()===nome.toLowerCase()))return aviso('Escolha outro nome.')
    const idx=editar?j.perfil-3:j.perfis.length
    j.perfis[idx]={nome,bot:{...j.bot}}
    escolher(idx+3)
  }
  el('excluir').onclick=()=>{
    if(!editar||p.jornada.perfil<3)return
    if(el('excluir').textContent==='Excluir'){texto('excluir','Confirmar');return}
    p.jornada.perfis.splice(p.jornada.perfil-3,1)
    escolher(0)
  }
  function atualizar(){
    const f=RHUNT.farm(),s=rupteryaRPG.doses(),cidade=Frontier.town(p)
    texto('situacao',f.on?'● Ligado':'Desligado')
    texto('estoque-vida',s.cinto+' em H · '+s.bolsa+' na mochila')
    texto('estoque-mana',s.mana+' na mochila')
    texto('usos',f.on&&f.ultimaDose?'Última · '+f.ultimaDose:'')
    texto('estado',cidade?'Praça da Fonte':f.on?f.status:'T para iniciar a caça')
    texto('ligar',cidade?'Ir aos Arredores':f.on?'Desligar bot':'Ligar bot')
    texto('saldo',cidade?p.gold.toLocaleString('pt-BR')+' de ouro · vida e mana ocupam espaço na mochila.':'Volte à Praça da Fonte para comprar.')
    for(const k of ['cinto','cura','refil'])el(k).disabled=!cidade||p.gold<(k==='cinto'?22:30)
  }
  function comprar(k){
    if(!Frontier.town(p)||p.dead)return
    if(k==='cinto'){
      if(p.gold<22||p.pots>999995)return
      p.gold-=22;p.pots+=5;updateUI();window.rpSaveTown?.()
      texto('compra','5 poções para a tecla H.')
    }else texto('compra',rupteryaRPG.change('buy',k==='cura'?'pocao-de-vida':'pocao-de-mana'))
    atualizar()
  }
  for(const k of ['cinto','cura','refil'])el(k).onclick=()=>comprar(k)
  el('ligar').onclick=()=>document.getElementById('jr-cacar').click()
  return {atualizar,mostrar(){
    texto('heroi',p.c.name+' · Predefinições')
    texto('compra','');el('feira').open=false
    lista();atualizar()
  }}
}
