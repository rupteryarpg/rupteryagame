// Uma unidade do ranking da API vale dez pontos visíveis. O servidor arredonda
// uma única vez, depois de aplicar os multiplicadores à soma inteira.
const escalaPoder=n=>10*(Number(n)||0)
// Recebe o total visível, já convertido. A cor independe do texto abreviado.
function numeroPoder(valor,texto=fmt(valor)){
 const no=el('span','pw-valor',texto)
 no.dataset.faixa=Math.min(10,Math.floor(Math.max(0,valor)/10000))
 if(valor>100000){
  // Retome a mesma fase quando o inventário for reconstruído.
  const tempo=document.timeline?.currentTime??performance.now()
  no.style.setProperty('--pw-fase',-(tempo%12000)+'ms')
  no.classList.add('pw-ciclo')
 }
 return no
}
const pesos={atk:80,def:40,mdef:30,hp:10,mp:5}
const somarValores=o=>Object.values(o||{}).reduce((a,v)=>a+(+v||0),0)
function contaPoder(f){
 const n=k=>+f[k]||0,fisico=!window.RPCombate||RPCombate.fisico(f.kind)
 const extra=somarValores(f.elementos)+(fisico?+f.fisico||0:n('magico'))+n('habilidade')*.5+n('penetra')*.4+n('sangra')*.5+n('elite')*.3+n('passiva'),vel=+f.joias?.velocidade||0,roubo=+f.roubo||0
 const mult=+f.poder||1,res=somarValores(f.resist)
 const parcelas={}
 for(const [k,peso] of Object.entries(pesos))parcelas[k]=(+f[k]||0)*peso
 // Dano extra de elemento das armas conta como ataque; resistência dos itens conta como a das jóias (servidor: poder em combate-v2.sql).
 parcelas.atk=((+f.atk||0)+n('verdadeiro')+somarValores(f.bonus))*pesos.atk*(1+extra/100)*(1+vel/100)*(1+roubo/100)
 // Crítico: o que ele rende em média sobre o ataque (chance × o dano a mais).
 parcelas.crit=parcelas.atk*n('crit')/100*(.5+n('critdano')/100)
 parcelas.res=(res+(+f.resist_itens||0)+n('bloqueio')+n('esquiva')*1.5+n('firmeza')*.5+n('vidaseg')*.8)*100
 const valor=somarValores(parcelas)*mult/10
 return {total:escalaPoder(Math.round(valor+Number.EPSILON*valor*4)),parcelas,extra,vel,roubo,mult,res}
}
const poderDe=f=>f?contaPoder(f).total:0
function fichaLocal(s){
 const resist={}
 for(const [k,v] of Object.entries(s.joias||{}))if(k.startsWith('res-'))resist[k]=v
 return {...s,elementos:s.elements,roubo:(+s.joias?.roubo||0)+(+s.rouboItens||0),resist,resist_itens:s.resistItens||0,poder:(s.star?.power||1)*(1+(s.impacto||0)/100)}
}
function fichaAtual(s){
 const r=window.rpFicha
 if(r?.ficha&&r.heroi===p?.id&&window.RPWorld?.live())return r.ficha
 const local=s||window.rupteryaRPG?.stats?.()
 return local?fichaLocal(local):null
}
function meuPoder(){return poderDe(fichaAtual())}
const sinal=n=>(n>0?'+':'')+fmt(n)
const corGanho=n=>n>0?'pw-mais':n<0?'pw-menos':''
function atributo(k,n){return fmt(n)+(['crit','haste','move'].includes(k)?'%':'')}
function diferenca(k,n){return sinal(n)+(k==='crit'?' p.p.':['haste','move'].includes(k)?'%':'')}

// Compara a ficha inteira para considerar os limites, brincos antigos, Ecos,
// joias da peça substituída e o segundo anel. Nunca chama uma ação de jogo.
function projetar(s,slot,id,nivel=p.level){
 const eq={...s.equipment}
 if(id)eq[slot]=id
 else delete eq[slot]
 const atual=nivel===p.level,antes=atual?s.stats:rupteryaRPG.prever(s.equipment,nivel)
 const depois=rupteryaRPG.prever(eq,nivel)
 const de=atual?fichaAtual(antes):fichaLocal(antes),para=fichaLocal(depois)
 const total=poderDe(para),ganho=total-poderDe(de)
 return {antes:{...antes,...de},depois:para,resistencias:depois.resist,total,ganho,nivel}
}
// Para escolher peça sozinho (Vestir o melhor, venda em lote): a conta daqui dos dois lados. A ficha do servidor pode chegar um instante depois
// da mudança, e comparar com a antiga faria uma peça pior parecer melhor.
const melhora=(s,slot,id)=>poderDe(fichaLocal(rupteryaRPG.prever({...s.equipment,[slot]:id})))-poderDe(fichaLocal(rupteryaRPG.prever(s.equipment)))
function mostrarGanho(copy,titulo,r){
 const linha=el('div','pw-troca',titulo+' · Poder ')
 linha.dataset.poder=r.total
 const total=el('b');total.append(numeroPoder(r.total))
 linha.append(total,el('b',corGanho(r.ganho),r.ganho?' ('+sinal(r.ganho)+')':' (=)'))
 copy.append(linha)
}
function comparar(copy,s,i,slot,retirar){
 const r=projetar(s,slot,retirar?null:i.id),anel=i.slot==='ring'
 mostrarGanho(copy,(retirar?'Ao retirar':'Ao equipar')+(anel?' · '+slotName(slot,i):''),r)
 const lista=el('div','pw-deltas')
 for(const k of Object.keys(statNames)){
  const a=+r.antes[k]||0,b=+r.depois[k]||0
  if(a===b)continue
  const linha=el('div','',nomeAtrib(k))
  linha.append(el('span','',atributo(k,a)+' → '+atributo(k,b)),el('b',corGanho(b-a),diferenca(k,b-a)))
  lista.append(linha)
 }
 if(lista.childNodes.length)copy.append(lista)
 const outros=el('details','pw-extra')
 for(const [k,nome] of [['bonus','Dano'],['elements','Dano'],['resist','Resist.']]){
  const de=s.stats[k]||{},para=k==='resist'?r.resistencias:r.depois[k]||{}
  for(const tipo of new Set([...Object.keys(de),...Object.keys(para)])){
   const a=de[tipo]||0,b=para[tipo]||0,un=k==='bonus'?'':'%'
   if(a===b)continue
   const linha=el('div','',nome+' '+(rupteryaRPG.labels[tipo]||tipo)+' ')
   linha.append(el('span',corGanho(b-a),fmt(a)+un+' → '+fmt(b)+un))
   outros.append(linha)
  }
 }
 if(outros.childNodes.length){
  outros.prepend(el('summary','','Dano e resistências'))
  copy.append(outros)
 }
 if(!retirar&&anel&&ring2Live&&slot==='ring'&&s.equipment.ring2)
  mostrarGanho(copy,'No 2º anel',projetar(s,'ring2',i.id))
}
function abrirAtributos(){
 const s=raw()
 if(s)atributos(s)
 reveal(attributes)
 attributes.body.scrollTop=0
}
function atributos(s){
 const box=get('stats'),aberto=box.querySelector('details')?.open
 const f=fichaAtual(s.stats),base=rupteryaRPG.prever({}),c=contaPoder(f)
 const faixa=el('div','pw-total','Poder')
 const total=el('strong');total.append(numeroPoder(c.total));faixa.append(total)
 const t=el('table'),tr=t.createTHead().insertRow()
 for(const titulo of ['Atributo','Base','Bônus','Total','Poder'])tr.append(el('th','',titulo))
 const corpo=t.createTBody()
 for(const k of [...Object.keys(pesos),'crit']){
  const a=+base[k]||0,n=+f[k]||0,b=n-a
  const row=corpo.insertRow()
  const rotulo=el('th','',nomeAtrib(k));if(pesos[k])rotulo.append(el('span','',' ×'+pesos[k]))
  row.append(rotulo,el('td','',atributo(k,a)),el('td',corGanho(b),b?sinal(b):'—'),
   el('td','',atributo(k,n)),el('td','',fmt(Math.round(c.parcelas[k]*c.mult))))
 }
 // Monge: o poder mágico só sai com o Cajado Celeste (R) aceso; não entra no Poder.
 if(f.chi){const r=corpo.insertRow(1);r.append(el('th','','Poder mágico'),el('td','',fmt(f.chi)),el('td','','—'),el('td','',fmt(f.chi)),el('td','','com R'));r.title='Só bate com o Cajado Celeste (R) aceso. Cresce com o nível, não com os itens.'}
 box.replaceChildren(faixa,t)
 const ajuste=c.total-Object.values(c.parcelas).reduce((v,n)=>v+Math.round(n*c.mult),0)
 if(ajuste)box.append(el('div','pw-arredonda','Arredondamento '+sinal(ajuste)))
 if(c.res||c.parcelas.res)box.append(el('div','pw-nota','Resistências das jóias e dos itens · '+sinal(Math.round(c.parcelas.res*c.mult))+' Poder'))
 if(s.stats.cura)box.append(el('div','pw-nota','Cura · +'+fmt(s.stats.cura)+' de vida por cura ou poção'))
 const reducao=k=>porCento(100*f[k]/(100+f[k]))+'%'
 box.append(el('div','pw-nota','Redução pela defesa · '+reducao('def')+' física e '+reducao('mdef')+' mágica, antes das resistências.'))
 if(p.level<200){
  const prox=rupteryaRPG.prever(s.equipment,p.level+1),lin=el('div','pw-nivel')
  lin.append(el('strong','','Nível '+(p.level+1)+' · '+sinal(poderDe(fichaLocal(prox))-c.total)+' Poder'))
  lin.append(el('div','',Object.keys(pesos).filter(k=>prox[k]!==s.stats[k]).map(k=>sinal(prox[k]-s.stats[k])+' '+nomeAtrib(k)).join(' · ')))
  box.append(lin)
 }
 const d=el('details');d.open=!!aberto
 d.append(el('summary','','Como calcular o Poder'))
 const nota=txt=>d.append(el('p','',txt))
 nota('Base da classe e do nível + bônus das peças, forja, estrelas e joias = total. Multiplique o total pelo peso de cada linha. Cada ponto percentual de crítico vale 60.')
 nota('Seu ataque vale '+fmt(f.atk)+' × 80 = '+fmt(f.atk*80)+' pontos antes dos bônus percentuais.')
 nota('Aplique ao ataque, um após o outro, os bônus de dano físico e elemental ('+fmt(c.extra)+'%), velocidade das joias ('+fmt(c.vel)+'%) e roubo de vida ('+fmt(c.roubo)+'%).')
 nota('Cada 1% de resistência das joias vale 100 pontos. Estrelas e Impacto multiplicam a soma por '+fmt(c.mult)+'. O Poder final é arredondado à dezena mais próxima.')
 nota('Dano elemental fixo e resistências da armadura afetam o combate sem somar Poder.')
 box.append(d)
 d.ontoggle=()=>{if(d.open&&!aberto)d.scrollIntoView({block:'nearest'})}
}
