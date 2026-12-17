// Regras comuns ao combate, perfil e projeção quando a aba está fechada.
const Progressao = (() => {
  'use strict'
  // A taxa depende só do nível. Nunca diminui pelo tempo de caça.
  const taxa=n=>n<=350?35:n<=400?25:n<=450?17:13
  // PV, mana, ataque por nível, defesa física/mágica, distância preferida.
  const curvas = {
    glad:   [16,  6, 1.55, 1.35, .85, 1],
    cent:   [18,  6, 1.30, 1.55, 1.1, 1],
    dwarf:  [18,  6, 1.45, 1.50, 1.0, 1],
    viking: [14,  7, 1.90, 1.05, .70, 1],
    sam:    [11,  9, 1.40,  .80, .65, 1],
    arch:   [ 9, 13, 1.60,  .65, .80, 5],
    mage:   [ 5, 25, 1.80,  .35, 1.2, 3],
    pyro:   [ 5, 23, 1.85,  .35, 1.1, 3]
  }
  const curva = id => curvas[id] || curvas.glad
  const distancia = id => curva(id)[5]
  const nomes={magic:'Magic Level',distance:'Distance',armor:'Armor',sword:'Sword',axe:'Axe'}
  const armas={magic:'Varinha',distance:'Arco',armor:'Escudo',sword:'Espada',axe:'Machado'}
  const conjurador=id=>id==='mage'||id==='pyro'
  const principal=id=>conjurador(id)||id==='arch'?'distance':id==='viking'||id==='dwarf'?'axe':'sword'
  const treinoPadrao=id=>conjurador(id)?'magic':principal(id)
  // Décimos inteiros para nunca perder o progresso de uma prática fracionária.
  function ritmo(id,k){
    if(k==='magic')return id==='arch'?5:conjurador(id)?4:3
    if(k==='armor')return conjurador(id)?4:id==='arch'||id==='sam'?6:10
    return k===principal(id)?10:3
  }
  function praticar(j,id,k,q){
    if(!Object.hasOwn(nomes,k)||!Number.isSafeInteger(q)||q<=0)return
    j.skills[k]=Math.min(Number.MAX_SAFE_INTEGER,j.skills[k]+ritmo(id,k)*q)
  }
  function pericia(j,k){
    let nivel=0,parte=j.skills[k],meta=1000
    while(parte>=meta){parte-=meta;nivel++;meta=Math.ceil(1000*1.12**nivel)}
    return {nivel,parte:parte/10,meta:meta/10}
  }
  function niveis(j){return Object.fromEntries(Object.keys(nomes).map(k=>[k,pericia(j,k).nivel]))}
  function bonus(id,n){
    const mago=conjurador(id)
    return {atk:Math.floor(n[principal(id)]/2),mp:n.magic*(mago?4:2),
      spell:mago?n.magic*2:Math.floor(n.magic/2),def:n.armor,mdef:Math.floor(n.armor/2)}
  }
  function requisito(item,j){
    for(const [k,v] of Object.entries(item.requiresSkills||{})){
      if(!Object.hasOwn(nomes,k))return 'Requisito de skill inválido'
      const atual=j?pericia(j,k).nivel:0
      if(atual<v)return 'Exige '+nomes[k]+' '+v+' · atual '+atual
    }
    return ''
  }
  const inteiro = (n,max=1e9) => Number.isSafeInteger(n) ? Math.min(max,Math.max(0,n)) : 0
  function custo(n) { return 100 + 50*(n-1)*(n-2) }
  // Consome a base em parcelas. Se a ausência atravessar uma faixa, só o
  // saldo que sobra recebe a taxa seguinte. O custo continua crescendo sem teto.
  function avancar(h,base){
    const antes=h.level
    let xp=0
    base=inteiro(base,Number.MAX_SAFE_INTEGER)
    while(base>0){
      const fator=taxa(h.level),meta=custo(h.level)
      const lote=Math.min(base,Math.ceil((meta-h.xp)/fator))
      xp+=lote*fator;h.xp+=lote*fator;base-=lote
      if(h.xp>=meta){h.xp-=meta;h.level++}
    }
    return {ganhos:h.level-antes,xp}
  }
  // O perfil anterior guardava o saldo local do nível. Conservar a fração já ganha.
  function saldo(row,n) {
    let xp=inteiro(row.xp,Number.MAX_SAFE_INTEGER)
    if(row.jornada?.v!==1)xp=Math.floor(xp*custo(n)/(100+(n-1)*55))
    return Math.min(custo(n)-1,xp)
  }
  function crescimento(id,n) {
    const [hp,mp,atk,def,mdef]=curva(id)
    return {hp:hp*n,mp:mp*n,atk:Math.round(atk*n),def:Math.floor(def*n),mdef:Math.floor(mdef*n)}
  }
  // As criaturas do primeiro piso que antecedem o registro de Frontier.
  const iniciais={liz:1,kob:2,tiny:3,lance:3,blood:4,pal:4,hammer:5,fly:5}
  function criatura(id,n,chefe=false) {
    n=iniciais[id]||n
    if(!Number.isInteger(n)||n<1)throw Error('Criatura sem nível '+id)
    const forte=/wolf_black|wolf_red|golem|centaur|gorgon3|cerberus/.test(id)
    const leve=/witch|skull|watcher|satyr3|fly/.test(id)
    const peso=forte?1.12:leve?.9:1
    // A vida é fixa por espécie, sem escalonamento com o herói.
    const hp=Math.round(1.30*(77+13*n+.33*n*n)*peso*(chefe?2.65:1))
    const dmg=Math.round(.80*(3.6+1.05*n+.009*n*n)*(forte?1.06:1)*(chefe?1.45:1))
    const xp=Math.round((6+1.8*n+.058*n*n)*peso*(chefe?3.4:1))
    return {level:n,hp,dmg,xp}
  }
  function marcos(m) {
    if(m.boss)return [1,5,25,50]
    if(m.level<=5)return [5,25,250,5]
    if(m.level<=14)return [10,100,500,15]
    if(m.level<=34)return [25,250,1000,25]
    return [50,500,2500,50]
  }
  function ler(row,catalogo,id) {
    const j=row?.jornada, abates={}
    if(j?.v===1)for(const [id,m] of Object.entries(catalogo)){
      if(!m.passive && inteiro(j.abates?.[id]))abates[id]=inteiro(j.abates[id])
    }
    const skills={},estoque={}
    for(const k of Object.keys(nomes)){
      skills[k]=inteiro(j?.skills?.[k],Number.MAX_SAFE_INTEGER)
      estoque[k]=j?.estoque?inteiro(j.estoque[k],Number.MAX_SAFE_INTEGER):100
    }
    const foco=Object.hasOwn(nomes,j?.foco)?j.foco:treinoPadrao(id)
    return {v:1,abates,skills,estoque,foco,mana:inteiro(j?.mana,9),treino:j?.treino===true&&estoque[foco]>0,resto:inteiro(j?.resto,1999)}
  }
  function registrar(j,id,q=1) { j.abates[id]=inteiro((j.abates[id]||0)+q) }
  function pontos(j,catalogo) {
    let total=0
    for(const [id,q] of Object.entries(j.abates)){
      const m=catalogo[id]
      if(!m||m.passive)continue
      const [,,fim,valor]=marcos(m)
      if(q>=fim)total+=valor
    }
    return total
  }
  function treinar(j,id,ms){
    const k=j.foco
    if(!j.treino||!j.estoque[k])return 0
    const tempo=j.resto+inteiro(ms,Number.MAX_SAFE_INTEGER)
    const usadas=Math.min(j.estoque[k],Math.floor(tempo/2000))
    j.estoque[k]-=usadas
    praticar(j,id,k,usadas*4)
    j.treino=j.estoque[k]>0
    j.resto=j.treino?tempo%2000:0
    return usadas
  }
  // Repete somente as baixas comuns observadas no circuito, sem série ou loot raro.
  function projetar(roda,ms,catalogo) {
    if(!roda||!Array.isArray(roda.amostras)||!Number.isSafeInteger(roda.duracao)||roda.duracao<60000)return
    const amostras=roda.amostras, num=amostras.length
    if(num<5||num>120)return
    const ciclos=inteiro(ms,Number.MAX_SAFE_INTEGER)/roda.duracao
    const abates={},q=Math.min(1e9,Math.floor(ciclos*num))
    if(!q)return
    let xp=0,ouro=0
    for(let i=0;i<num;i++){
      if(!Array.isArray(amostras[i]))return
      const [id,partes]=amostras[i]
      const m=Object.hasOwn(catalogo,id)&&catalogo[id]
      if(!m||m.boss||m.passive||!inteiro(partes,100)||partes>100)return
      const vezes=Math.floor(q/num)+Number(i<q%num)
      if(!vezes)continue
      xp+=Math.max(1,Math.floor(m.xp/partes))*vezes
      ouro+=Math.max(1,Math.floor(m.gold/partes))*vezes
      abates[id]=(abates[id]||0)+vezes
    }
    // Unidades de prática antes da taxa da classe. A proporção usa abates
    // inteiros para nunca adiantar uma fração da próxima criatura.
    const pratica={}
    for(const k of ['magic','armor']){
      pratica[k]=Math.floor(inteiro(roda.pratica?.[k])*q/num)
    }
    return {q,xp,ouro,abates,pratica}
  }
  return {curvas,distancia,nomes,armas,principal,ritmo,praticar,bonus,requisito,niveis,custo,taxa,avancar,saldo,crescimento,criatura,marcos,
    ler,registrar,pontos,pericia,treinar,projetar}
})()
