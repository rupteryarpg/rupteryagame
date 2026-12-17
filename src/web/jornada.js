// Uma atividade por personagem. Durante a ausência só o último personagem ativo progride.
window.Jornada=(()=>{
  'use strict'
  let espera=null,servidor=0,fracao=0,relato=''
  const fmt=n=>n.toLocaleString('pt-BR')
  function snapshot(){
    return {jornada:structuredClone(p.jornada),circuito:p.jornada.treino?null:window.RHUNT?.circuito(),
      ...(window.RP_LOCAL?{relogio:Date.now()}:{})}
  }
  function parar(){
    if(p?.jornada?.treino){p.jornada.treino=false;window.rpSaveTown?.()}
  }
  function voltar(row,ms){
    relato=''
    if(!Number.isFinite(ms)||ms<=0||p.dead)return
    ms=Math.trunc(ms)
    const j=p.jornada
    if(j.treino){
      const antes=j.skills[j.foco],inicio=j.bloqueios
      const n=Progressao.treinar(j,p.id,ms)
      if(j.skills[j.foco]>antes)relato='Treino · '+fmt(n)+' cargas · '+
        (j.foco==='armor'?fmt(j.bloqueios-inicio)+' bloqueios · ':'')+
        '+'+fmt((j.skills[j.foco]-antes)/10)+' de prática'
    }else{
      const ganho=Progressao.projetar(row.circuito,ms,MOB_TYPES)
      if(!ganho)return
      for(const [id,q] of Object.entries(ganho.abates))Progressao.registrar(j,id,q)
      Progressao.praticar(j,p.id,Progressao.principal(p.id),ganho.q)
      for(const [k,n] of Object.entries(ganho.pratica))Progressao.praticar(j,p.id,k,n)
      p.kills=Math.min(1e9,p.kills+ganho.q);p.gold=Math.min(1e9,p.gold+ganho.ouro)
      const gastas=window.RHUNT.descontarAusencia(ganho.doses)
      ganho.xp=evoluir(ganho.xp)
      relato='Caça idle · '+fmt(ganho.q)+' abates · +'+fmt(ganho.xp)+' XP · +'+fmt(ganho.ouro)+' ouro'+(gastas?' · '+fmt(gastas)+' poções':'')
    }
    p.reverSkills=true;window.rupteryaRPG?.stats()
    if(relato){log(relato,'good');notify(relato)}
  }
  function suspender(){
    if(!p||espera||(!window.RP_LOCAL&&!window.RPWorld?.live()))return
    espera={dono:p,dados:snapshot(),inicio:window.RP_LOCAL?Date.now():servidor}
  }
  function retomar(){
    if(!espera||document.hidden)return
    const e=espera;espera=null
    if(p!==e.dono||!e.inicio)return
    voltar(e.dados,(window.RP_LOCAL?Date.now():servidor)-e.inicio)
    window.rpSaveTown?.();updateUI()
  }
  function limpar(){
    espera=null;servidor=0;fracao=0;relato=''
  }
  function sincronizar(agora){
    servidor=agora
    if(!document.hidden)retomar()
  }
  function tick(dt){
    if(!p.jornada.treino||espera)return
    if(!Frontier.town(p)||p.step||p.dead||window.RHUNT?.farm().on){parar();return}
    fracao+=dt*1000
    const inteiro=Math.floor(fracao)
    fracao-=inteiro
    const antes=p.jornada.bloqueios
    if(Progressao.treinar(p.jornada,p.id,inteiro)||antes!==p.jornada.bloqueios){
      p.reverSkills=true;window.rupteryaRPG.stats()
      if(!p.jornada.treino)notify('Treino concluído')
    }
  }
  return {limpar,snapshot,voltar,parar,tick,suspender,retomar,sincronizar,suspensa:()=>!!espera,relato:()=>relato}
})()
