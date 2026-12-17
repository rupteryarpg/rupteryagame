/* Rupterya · Rotação pelas quatro clareiras. RAW é a base sem o bônus de série. */
(function () {
  "use strict";
  if (typeof update !== "function" || typeof damageMob !== "function" || typeof pathfind !== "function") return;

  const LEASH = 14; // SQMs em volta do ponto de caça
  const BUSCA = 30; // se não houver nada perto, procura até esta distância
  const CUSTO = { q: 15, e: 22, r: 40 };
  const fmtN = (n) => Math.round(n).toLocaleString("pt-BR");
  const fmtT = (s) => {
    s = Math.max(0, Math.floor(s));
    const h = Math.floor(s / 3600),
      m = Math.floor((s % 3600) / 60),
      ss = s % 60;
    return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0") + ":" + String(ss).padStart(2, "0");
  };

  // ------------------------------------------------------------------ sessão do analisador
  let S;
  function novaSessao() {
    S = {
      tempo: 0,
      tempoFarm: 0,raw:0,chain:0,best:0,until:-1,chainRegion:null,
      xp: 0,
      gold: 0,
      abates: 0,
      porMonstro: {},
      danoCausado: 0,
      danoRecebido: 0,
      cura: 0,
      pocoes: 0,
      niveis: 0,
      mortes: 0,
      maiorGolpe: 0,
      maiorGolpeEm: "",
    };
  }
  novaSessao();

  // ------------------------------------------------------------------ ganchos (por cima dos efeitos e da mochila)
  const _damageMob = damageMob;
  damageMob = function (m, n) {
    const vivo = m && !m.dead && !m.passive;
    const hp0 = vivo ? m.hp : 0,
      gold0 = p ? p.gold : 0,
      lvl0 = p ? p.level : 0;
    _damageMob(m, n);
    if (!vivo) return;
    const dano = hp0 - m.hp;
    if (dano > 0) {
      S.danoCausado += dano;
      if (dano > S.maiorGolpe) {
        S.maiorGolpe = dano;
        S.maiorGolpeEm = m.cfg.name;
      }
    }
    if (m.dead) {
      S.abates++;
      S.raw+=m.cfg.xp;S.xp += m.reward??m.cfg.xp;
      S.porMonstro[m.cfg.name] = (S.porMonstro[m.cfg.name] || 0) + 1;
      if (p) {
        S.gold += Math.max(0, p.gold - gold0);
        S.niveis += Math.max(0, p.level - lvl0);
      }
    }
  };

  const _damagePlayer = damagePlayer;
  damagePlayer = function (n, m) {
    const vivo = p && !p.dead,
      hp0 = vivo ? p.hp : 0;
    _damagePlayer(n, m);
    if (!vivo) return;
    S.danoRecebido += Math.max(0, hp0 - p.hp);
    if (p.dead) S.mortes++;
  };

  // vida que sobe sem ser por subir de nível conta como cura
  function medirCura(fn) {
    const vivo = p && !p.dead,
      hp0 = vivo ? p.hp : 0,
      lvl0 = vivo ? p.level : 0,
      rec0 = S.danoRecebido;
    const r = fn();
    if (vivo && p && !p.dead && p.level === lvl0) {
      const ganho = p.hp - hp0 + (S.danoRecebido - rec0);
      if (ganho > 0.0001) S.cura += ganho;
    }
    return r;
  }
  const _potion = potion;
  potion = function () {
    const n0 = p ? p.pots : 0;
    medirCura(() => _potion());
    if (p && p.pots < n0) S.pocoes++;
  };
  const _skill = skill;
  skill = function (key) {
    return medirCura(() => _skill(key));
  };

  const _selectClass = selectClass;
  selectClass = function (i, a) {
    farmOff(null);
    novaSessao();
    return _selectClass(i, a);
  };

  // ------------------------------------------------------------------ auto farm
  const F = {
    on: false,
    anchor: null,
    region: "",
    manualAte: 0,
    andandoManual: false,
    ultimoWalkGoal: null,
    bloqueados: new Map(),
    progresso: { alvo: null, dist: 0, em: 0 },
    proxSkill: 0,
    saindoAte:0,
    ultimaDose:'',
    doses:{cinto:0,bolsa:0,mana:0},
    proxBusca: 0,
    status: "",
    voltando: false,
  };

  function medirRota(){
    F.inicio=F.ativacao=worldTime
    F.referencia={...p.jornada.skills}
    F.roda=[];F.box=null;F.puxar=null;F.status='Procurando alvos';F.saida=false;F.retomar=0;F.saindoAte=0
    F.doses={cinto:0,bolsa:0,mana:0};F.dosesBase={...F.doses}
    F.ultimaDose=''
  }
  function configurar(raw){
    if(!p||p.dead)return
    const b=Progressao.regras(p.id,raw)
    if(JSON.stringify(b)===JSON.stringify(p.jornada.bot))return
    p.jornada.bot=b
    if(F.on){
      medirRota()
      if(!F.andandoManual){target=null;path=[];auto=false}
      F.proxBusca=0
    }
    window.rpSaveTown?.()
  }
  function tomarPocao(){
    const b=p.jornada.bot
    if(worldTime<(p.ultimaPocao??-Infinity)+b.intervalo)return
    if(p.hp*100>p.maxhp*b.hp&&p.mp*100>p.maxmp*b.mp)return
    const r=window.rupteryaRPG,k=Progressao.dose(b,p,r.doses())
    if(!k)return
    if(k==='cinto')potion()
    else{
      if(!medirCura(()=>r.gastarDose(k)))return
      S.pocoes++
      float(p.x,p.y-40,k==='mana'?'+Mana':'+Vida',k==='mana'?'#8ec9ff':'#a5e29a')
    }
    F.doses[k]++
    F.ultimaDose=k==='mana'?'Mana · mochila':k==='bolsa'?'Vida · mochila':'Vida · tecla H'
    p.ultimaPocao=worldTime
  }
  function descontarAusencia(previsao){
    const estoque=window.rupteryaRPG.doses(),desconto={}
    for(const k of ['cinto','bolsa','mana']){
      desconto[k]=Math.min(previsao[k],Math.max(0,estoque[k]-p.jornada.bot.reserva))
    }
    p.pots-=desconto.cinto
    return desconto.cinto+window.rupteryaRPG.descontarDoses(desconto)
  }
  function huntArea(){return Frontier.locate(p)}
function regiao(){
    const z=huntArea();return z?'front-'+z.id:regionOf(p)
  }
  // Quatro clareiras em circuito. A entrada é a primeira parada de cada volta.
  function sector(z,o){
    const deep=z.hunt?(o.gy-z.base>=24):(o.gy-70)*z.sign>=18;
    return o.gx<z.cx?(deep?1:0):(deep?2:3)
  }
  function rotate(z){
    const options=monsters.filter(m=>podeCacar(m,BUSCA));
    if(z.hunt){
      const custo=m=>tileDistance(p,m)+(m.aggro?-10:0)+(m.cfg.boss?9:0)+Math.max(0,m.cfg.level-p.level-1)*3+(p.level<6&&z.id===1&&m.home.gx>31?8:0)
      // Entre dois destinos de risco parecido a linha de frente prefere o grupo.
      const nota=new Map()
      for(const m of options){
        const b=p.jornada.bot
        const grupo=b.modo==='box'&&p.hp>=.65*p.maxhp&&!m.cfg.boss?
          options.filter(v=>v!==m&&v.cfg.range===1&&!v.cfg.boss&&tileDistance(v,m)<=4).length:0
        const ajuste=Math.min(b.grupo-1,grupo)*.9-Math.max(0,grupo+1-b.grupo)*1.4
        nota.set(m,custo(m)-ajuste)
      }
      const ordered=options.sort((a,b)=>nota.get(a)-nota.get(b));
      // Depois de uma box, prefira a próxima clareira aos mesmos respawns.
      if(F.saida&&p.hp>.55*p.maxhp){
        F.saida=false
        const proximo=ordered.find(m=>tileDistance(p,m)>=3&&tileDistance(p,m)<=12&&
          !m.cfg.boss&&m.cfg.level<=p.level+2&&pathfind(p,m,1).length)
        if(proximo){F.turn=proximo.group;F.retomar=worldTime+1.5;return proximo}
      }
      for(const m of ordered.slice(0,12)){
       if(tileDistance(p,m)<=rangeSQM(p.c)&&Frontier.sight(p,m)||pathfind(p,m,1).length){F.turn=m.group;return m}
      }
      return null
    }
    const close=options.filter(m=>m.aggro&&tileDistance(m,p)<=5).sort((a,b)=>tileDistance(p,a)-tileDistance(p,b))[0];
    if(close)return close;
    if(F.count>=4){F.turn=(F.turn+1)%4;F.count=0}
    for(let n=0;n<4;n++){
     const k=(F.turn+n)%4,group=options.filter(m=>sector(z,m.home)===k);
     if(!group.length)continue;
     if(F.turn!==k)F.count=0;
     F.turn=k;F.count++;
     return group.sort((a,b)=>tileDistance(p,a)-tileDistance(p,b))[0]
    }
    return null
  }
  function setAnchor() {
    F.anchor = { gx: p.gx, gy: p.gy };
    F.region = regiao();
  }
  function farmOn() {
    if (!ready || !p || p.dead) return;
    if(!huntArea()||Frontier.town(p)){notify('Saia pelo portão ou visite a Casa de Caça.');return}
    if(F.on)return
    medirRota()
    F.on=true;F.turn=0;F.count=0;F.proxBusca=0;F.proxSkill=0;
    F.bloqueados.clear();
    F.manualAte = 0;
    F.andandoManual = false;
    walkGoal = null;
    F.ultimoWalkGoal = null;
    F.voltando = false;
    setAnchor();
    notify("Auto farm ligado");
    log("Auto farm ligado. Caçando em volta deste ponto.", "good");
    pintar();
  }
  function farmOff(motivo) {
    if (!F.on) return;
    F.on=false;F.roda=[];F.box=null;F.puxar=null;F.status=''
    F.voltando = false;
    if (p && !p.dead) {
      auto = false;
      path = [];
    }
    if (motivo) {
      notify(motivo);
      log(motivo, "bad");
    } else log("Auto farm desligado.", "");
    pintar();
  }
  function toggleFarm() {
    F.on ? farmOff(null) : farmOn();
  }

  function podeCacar(m, raio) {
    if (!m || m.dead || m.passive || m.returning || regionOf(m) !== F.region) return false;
    if(!m.aggro&&m.cfg.boss&&p.jornada.bot.evitarChefes)return false
    if(!m.aggro && (m.cfg.boss ? m.cfg.level>p.level : m.cfg.level>p.level+6))return false
    const ate = F.bloqueados.get(m.uid);
    if (ate && worldTime < ate) return false;
    // quem está batendo em você sempre vale; os outros só dentro da área de caça
    if (m.aggro && tileDistance(m, p) <= 4) return true;
    return tileDistance(m, raio ? p : F.anchor) <= (raio || LEASH);
  }

  function escolherAlvo(raio) {
    let melhor = null,
      nota = Infinity;
    for (const m of monsters) {
      if (!podeCacar(m, raio)) continue;
      let d = tileDistance(p, m);
      if (m.aggro && d <= 3) d -= 5; // defende primeiro
      if (d < nota) {
        nota = d;
        melhor = m;
      }
    }
    return melhor;
  }

  function vizinhos(centro, raio) {
    let n = 0;
    for (const m of monsters) if (!m.dead && !m.passive && tileDistance(centro, m) <= raio) n++;
    return n;
  }

  function pronta(k) {
    return worldTime >= (p.cd[k] || 0) && p.mp >= CUSTO[k];
  }

  function podeProvocar(){
    const b=p.jornada.bot
    if(b.modo!=='box'||b.grupo===1)return false
    const visiveis=monsters.filter(m=>!m.dead&&!m.passive&&tileDistance(p,m)<=5&&RPCombat.clear(p,m))
    return visiveis.length<=b.grupo&&!visiveis.some(m=>m.cfg.boss)
  }

  // usa as habilidades do mesmo jeito que as teclas Q, E e R
  function usarHabilidades(m){if(Frontier.sheltered(p))return;
 if(p&&window.RPCombat?.custom(p.id)&&m&&!m.dead){
  if(worldTime<F.proxSkill||!RPCombat.clear(p,m))return;
  const id=p.id,d=tileDistance(p,m),many=vizinhos(m,2)>=2;
  const puxar=p.jornada.bot.modo==='box'&&p.jornada.bot.grupo>1
  const options={glad:[['r',puxar&&d>1&&d<=4],['e',many&&d<=4&&podeProvocar()],['f',many&&d<=2],['q',d===1]],cent:[['e',many&&d<=4&&podeProvocar()],['f',many&&d<=4],['r',d===1&&p.hp<p.maxhp*.6],['q',d===1]],arch:[['f',many&&d<=7],['r',many&&d<=6],['q',d<=7]],dwarf:[['r',p.hp<p.maxhp*.7],['e',puxar&&!F.box&&podeProvocar()&&(d>1&&d<=3||many&&d<=1)],['f',many&&d<=4],['q',d<=3]],sam:[['f',many&&d<=3],['r',many&&d<=5],['q',d<=2]]};
  for(const [key,use] of options[id]){const s=RPCombat.book[id][key];if(use&&p.mp>=s.cost&&worldTime>=(p.cd[key]||0)){F.proxSkill=worldTime+.48;skill(key);break}}
  return
 }
    if (worldTime < F.proxSkill || !m || m.dead||m.cfg.front&&(!Frontier.locate(p)||!Frontier.sight(p,m))) return;
    const c = p.c,
      d = tileDistance(p, m),
      alcance = rangeSQM(c);
    if(p.id==='viking'){
      const k=d<=1&&(!p.vkRune||p.vkRune.until<=worldTime)&&p.hp>p.maxhp*.6&&pronta('q')?'q':
              d<=1&&pronta('e')?'e':d<=5&&pronta('r')?'r':null
      if(k){F.proxSkill=worldTime+.48;skill(k)}
      return
    }
    const reservaR = (p.cd.r || 0) - worldTime < 2.5 ? CUSTO.r : 0; // guarda mana para o R
    let k = null;
    if (p.id === "sam") {
      if (p.samDash || worldTime < (p.samLock || 0)) return;
      if (pronta("r") && d <= 4 && (vizinhos(p, 4) >= 2 || m.hp > baseDamage() * 2)) k = "r";
      else if (pronta("q") && d <= 2 && p.mp - CUSTO.q >= reservaR) k = "q";
    } else {
      if (pronta("r")) {
        if (c.type === "ranged") {
          if (d <= (p.id==="pyro"?3:7) && (vizinhos(m, 3) >= 2 || m.hp > baseDamage() * 2)) k = "r";
        } else if (d <= 2 && (vizinhos(p, 3) >= 2 || m.hp > baseDamage() * 2.2)) k = "r";
      }
      if (!k && pronta("e")) {
        const atacando = monsters.some((v) => !v.dead && !v.passive && v.aggro && tileDistance(v, p) <= 2);
        if ((c.type === "tank" || c.id === "glad") && p.guard <= worldTime && (atacando || (c.id === "pal" && p.hp < p.maxhp * 0.7))) k = "e";
        else if (c.id === "viking" && p.boost <= worldTime && d <= 2) k = "e";
        else if (c.id === "lance" && d >= 3 && d <= 4) k = "e";

      }
      if (!k && pronta("q") && p.mp - CUSTO.q >= reservaR) {
        if (c.type === "aoe") {
          if (d <= 2) k = "q";
        } else if (d <= (c.type === "ranged" ? 7 : alcance)) k = "q";
      }
    }
    if (!k) return;
    F.proxSkill = worldTime + 0.35;
    skill(k); // a versão com os efeitos visuais
  }

  function andarAte(t) {
    const destino = center(t.gx, t.gy);
    path = pathfind(p, destino, 0, true);
  }

  // O recuo automático usa as mesmas colisões e o mesmo alcance do jogador.
  function recuar(m) {
    const b=p.jornada.bot,ideal=b.distancia
    if(b.modo!=='kite'||p.step||p.pendingHit||Frontier.sheltered(p))return false
    const perto=monsters.filter(v=>!v.dead&&!v.passive&&!v.returning&&regionOf(v)===F.region&&tileDistance(v,p)<=8)
    const colados=perto.filter(v=>tileDistance(v,p)===1).length
    const melee=rangeSQM(p.c)===1
    // Com tolerância zero, antecipar a aproximação. Com tolerância positiva,
    // deixar o primeiro grupo bater e recuar quando passar do limite.
    if(colados>b.encostados)F.saindoAte=worldTime+1.3
    if(worldTime>=F.saindoAte&&(b.encostados>0||
       !perto.some(v=>v.cfg.range===1&&tileDistance(v,p)<ideal&&(v===m||v.aggro||tileDistance(v,p)<=2))))return false
    // Um lutador só recua entre golpes. Nunca ganha alcance extra para atacar.
    if(melee&&p.nextAtk-worldTime<.18)return false
    const alcance=melee?ideal:rangeSQM(p.c)
    function risco(t){
      const d=tileDistance(t,m)
      let valor=Math.abs(d-ideal)*1.4
      for(const v of perto){
        const r=tileDistance(t,v)
        if(r===1)valor+=40;else if(v.cfg.range===1)valor+=r===2?9:r<ideal?2:0
        if(v!==m&&!v.aggro&&r<=Math.max(v.cfg.boss?7:v.cfg.level<8?4:5,v.cfg.range)&&RPCombat.clear(t,v))valor+=v.cfg.boss?35:8
      }
      return valor
    }
    let melhor=risco(p),passo=null
    for(const [dx,dy] of DIRS){
      const x=p.gx+dx,y=p.gy+dy
      if(!canStep(p,p.gx,p.gy,dx,dy)||portalAt(x,y))continue
      const t=center(x,y)
      if(Frontier.sheltered(t)||Frontier.locate(t)!==huntArea()||tileDistance(t,m)>alcance||!RPCombat.clear(t,m))continue
      const nota=risco(t)+(dx&&dy?1:0)
      if(nota<melhor){melhor=nota;passo=[dx,dy]}
    }
    if(!passo)return false
    path=[];return startStep(p,...passo,p.c.speed)
  }
  function registrar(m,count){
    if(F.box?.grupo.delete(m))F.box.abatidos++
    if(!F.on||F.andandoManual||m.cfg.boss||regiao()!==F.region)return
    F.roda.push({id:m.id,count,t:worldTime,skills:{...p.jornada.skills},doses:{...F.doses}})
    if(F.roda.length>120){
      const saiu=F.roda.shift()
      F.inicio=saiu.t;F.referencia=saiu.skills;F.dosesBase=saiu.doses
    }
  }
  function circuito(){
    if(!p||p.dead||!F.on||F.andandoManual||F.region!==regiao()||p.hp<p.maxhp*.45||F.roda.length<5||
       worldTime-F.ativacao<60||worldTime-F.roda.at(-1).t>30||paused||Frontier.sheltered(p))return null
    const pratica={}
    for(const k of ['magic','armor']){
      pratica[k]=Math.floor((F.roda.at(-1).skills[k]-F.referencia[k])/Progressao.ritmo(p.id,k))
    }
    const doses={}
    for(const k of ['cinto','bolsa','mana'])doses[k]=F.doses[k]-F.dosesBase[k]
    return {pratica,doses,duracao:Math.max(60000,Math.round((worldTime-F.inicio)*1000)),amostras:F.roda.map(v=>[v.id,v.count])}
  }
  // Estende a puxada por poucos passos. Escolhe uma casa que atraia mais
  // inimigos sem levar o grupo atual para fora do limite de perseguição.
  function puxarGrupo(grupo,meta){
    if(grupo.length>=meta||!grupo.length||p.hp<p.maxhp*.72||grupo.some(m=>m.cfg.boss))return false
    const candidatos=monsters.filter(m=>!m.aggro&&m.cfg.range===1&&tileDistance(m,p)<=7&&
      !m.cfg.boss&&podeCacar(m,7)&&RPCombat.clear(p,m))
    if(!candidatos.length)return false
    const plano=F.puxar??={ate:worldTime+1.6,visitadas:new Set()}
    if(worldTime>=plano.ate||plano.visitadas.size>=4)return false
    const perigos=monsters.filter(m=>!m.passive&&!m.dead&&!m.aggro&&tileDistance(p,m)<=8&&
      (m.cfg.boss||m.cfg.level>p.level+6))
    let passo=null,melhor=0
    for(const [dx,dy] of DIRS){
      const x=p.gx+dx,y=p.gy+dy
      if(plano.visitadas.has(x+','+y)||!canStep(p,p.gx,p.gy,dx,dy)||portalAt(x,y))continue
      const t=center(x,y)
      if(Frontier.sheltered(t)||Frontier.locate(t)!==huntArea()||
         grupo.some(v=>tileDistance(t,v.home)>7||tileDistance(t,v)>5||!RPCombat.clear(t,v))||
         perigos.some(v=>tileDistance(t,v)<=Math.max(v.cfg.range,v.cfg.boss?7:5)&&RPCombat.clear(t,v)))continue
      let atrair=0,aproxima=0
      for(const v of candidatos){
        const d=tileDistance(v,t)
        if(!RPCombat.clear(t,v))continue
        if(d<=(v.cfg.level<8?4:5))atrair++
        if(d<tileDistance(p,v))aproxima++
      }
      const falta=meta-grupo.length
      const nota=4*Math.min(atrair,falta)-5*Math.max(0,atrair-falta)+Math.min(aproxima,falta)-((dx&&dy) ? .15 : 0)
      if(nota>melhor){melhor=nota;passo=[dx,dy]}
    }
    if(!passo)return false
    plano.visitadas.add(p.gx+','+p.gy)
    target=null;path=[];auto=false
    F.status='Puxando grupo · '+grupo.length+' / '+meta
    return startStep(p,...passo,p.c.speed)
  }
  // Só segura a posição contra inimigos que realmente podem encostar.
  // Nenhum teleporte de criaturas, provocação gratuita ou ataque fora do alcance.
  function fecharBox(){
    const b=p.jornada.bot,meta=b.grupo
    if(F.puxar&&p.step)return true
    if(b.modo!=='box'||p.step||Frontier.sheltered(p)||worldTime<F.retomar)return false
    const perto=monsters.filter(v=>!v.dead&&!v.passive&&!v.returning&&v.aggro&&
      tileDistance(v,p)<=4&&regionOf(v)===F.region&&RPCombat.clear(p,v))
    let corpo=perto.filter(v=>tileDistance(p,v)===1)
    let chegando=perto.filter(v=>tileDistance(p,v)>1&&(v.cfg.range===1||v.tauntUntil>worldTime))
    if(!F.box){
      if(!perto.some(m=>m.cfg.boss)&&puxarGrupo([...corpo,...chegando],meta))return true
      F.puxar=null
      if(!corpo.length&&(meta===1||chegando.length<2))return false
      const reunir=meta>corpo.length&&p.hp>=p.maxhp*.6&&perto.length>1&&!perto.some(v=>v.cfg.boss)
      if(!reunir&&!corpo.length)return false
      F.box={ate:worldTime+(reunir?1.15+meta*.2:0),ultimo:worldTime,grupo:new Set(corpo),abatidos:0}
      // O grito consome mana e segue a recarga normal da classe.
      if(reunir&&podeProvocar()&&['glad','cent'].includes(p.id)&&worldTime>=F.proxSkill){
        const grito=RPCombat.book[p.id].e
        if(p.mp>=grito.cost&&worldTime>=(p.cd.e||0)){skill('e');F.proxSkill=worldTime+.48}
      }
    }
    const box=F.box
    if(worldTime<box.ate)for(const v of [...corpo,...chegando])box.grupo.add(v)
    for(const v of box.grupo)if(v.dead||v.returning)box.grupo.delete(v)
    if(box.abatidos>=Math.min(meta,2)&&p.hp>.55*p.maxhp){
      corpo=corpo.filter(m=>box.grupo.has(m))
      chegando=chegando.filter(m=>box.grupo.has(m))
    }else for(const v of corpo)box.grupo.add(v)
    if(corpo.length)box.ultimo=worldTime
    const formando=chegando.length&&corpo.length<meta&&worldTime<box.ate&&p.hp>.55*p.maxhp
    if((formando&&box.abatidos===0)||(!corpo.length&&chegando.length&&worldTime-box.ultimo<.8)){
      target=null;auto=false;path=[]
      F.status='Fechando box · '+corpo.length+' · meta '+meta
      return true
    }
    if(!corpo.length){
      F.saida=box.abatidos>=Math.min(meta,2);F.box=null;F.retomar=worldTime+.65;F.proxBusca=0
      target=null;auto=false;path=[]
      F.status='Buscando outro grupo'
      return false
    }
    // Não largar os últimos adjacentes para perseguir quem ataca de longe.
    if(corpo.length>=meta)box.ate=0
    const m=corpo.includes(target)?target:corpo.sort((a,b)=>a.hp-b.hp)[0]
    if(target!==m||!auto)pick(m,true)
    F.status='Limpando box · '+corpo.length+' · meta '+meta
    usarHabilidades(m)
    return true
  }
  function pensar(dt) {
    if (!F.on || !p) return;
    if (p.dead) return farmOff("Auto farm desligado: você morreu");
    if (regiao() !== F.region) return farmOff("Auto farm desligado: você mudou de região");
    F.tempoAtivo = (F.tempoAtivo || 0) + dt;
    S.tempoFarm += dt;

    tomarPocao()

    // o jogador manda: teclado ou clique no chão pausam o auto farm até ele parar
    const dir = directionInput();
    if (dir.dx || dir.dy || pendingDir) {
      F.manualAte = worldTime + 0.8;
      F.andandoManual = true;
    }
    if (walkGoal && walkGoal !== F.ultimoWalkGoal) {
      F.ultimoWalkGoal = walkGoal;
      if (path.length) F.andandoManual = true;
    }
    if (F.andandoManual) {
      F.box=null;F.puxar=null
      if (worldTime < F.manualAte || p.step || (walkGoal === F.ultimoWalkGoal && path.length && !auto)) {
        F.status = "Pausado enquanto você anda";
        return;
      }
      F.andandoManual = false;
      walkGoal = null;
      F.ultimoWalkGoal = null;
      setAnchor();
      log("Auto farm: novo ponto de caça.", "good");
    }

    if(fecharBox())return
    // Interrompa uma perseguição longa se um oponente fechar o caminho.
    if(p.jornada.bot.modo==='kite'&&target&&tileDistance(p,target)>2){
      const ameaca=monsters.find(v=>v.aggro&&v.cfg.range===1&&tileDistance(p,v)===1&&podeCacar(v,BUSCA))
      if(ameaca)pick(ameaca,true)
    }
    // alvo
    if (!podeCacar(target,huntArea()?BUSCA:null)) {
      if (worldTime >= F.proxBusca) {
        F.proxBusca = worldTime + 0.2;
        const z=huntArea();let m = z?rotate(z):escolherAlvo();if(z&&m)F.anchor={gx:m.gx,gy:m.gy};
        if (!m) {
          // nada em volta: vai até o monstro mais perto e passa a caçar ali
          m = escolherAlvo(BUSCA);
          if (m) {
            F.anchor = { gx: m.gx, gy: m.gy };
            log("Auto farm: indo até " + m.cfg.name + ".", "good");
          }
        }
        if (m) {
          F.voltando = false;
          pick(m, true);
          F.progresso = { alvo: m, dist: tileDistance(p, m), em: worldTime };
        } else {
          target = null;
          auto = false;
          if (tileDistance(p, F.anchor) > 1) {
            if (!F.voltando || (!path.length && !p.step)) {
              F.voltando = true;
              andarAte(F.anchor);
            }
            F.status = "Voltando ao ponto de caça";
          } else {
            F.voltando = false;
            F.status = "Esperando monstros nascerem";
          }
        }
      }
      return;
    }
    if (!auto) pick(target, true);

    // preso atrás de algo? troca de alvo
    const d = tileDistance(p, target);
    if (F.progresso.alvo !== target) F.progresso = { alvo: target, dist: d, em: worldTime };
    if (d < F.progresso.dist || (d <= rangeSQM(p.c)&&(!target.cfg.front||Frontier.sight(p,target)&&Frontier.locate(p))) || p.step) F.progresso = { alvo: target, dist: Math.min(d, F.progresso.dist), em: worldTime };
    else if (worldTime - F.progresso.em > 2.5) {
      F.bloqueados.set(target.uid, worldTime + 10);
      target = null;
      auto = false;
      path = [];
      return;
    }

    F.status = (huntArea()?"Grupo · "+(F.turn+1)+"/"+(huntArea()?.areas?.length||4)+" · ":"Caçando ")+target.cfg.name;
    if(recuar(target)){F.status="Recuando · "+target.cfg.name;return}
    usarHabilidades(target);
  }

  const _update = update;
  update = function (dt) {
    medirCura(() => _update(dt)); // regeneração natural
    if (!p) return;
    if(hunting()&&!p.dead)S.tempo += dt;else S.until=-1;
    try {
      pensar(dt);
    } catch (err) {
      console.warn("auto farm", err);
    }
  };

  // ------------------------------------------------------------------ interface
  const css = document.createElement("style");
  css.textContent = `
.rp-hunt-btn{border-radius:0;border:1px solid #ae8843;background:#242520;box-shadow:inset 0 0 0 1px #131512;color:#e6c58a;padding:6px 9px;font:700 11px monospace}
.rp-hunt-btn.on{background:#24402a;border-color:#7fd88f;color:#c9ffd2;box-shadow:inset 0 0 0 1px #0c1a10,0 0 10px #5fd27a66}
#rp-farm-badge{position:absolute;left:12px;bottom:9px;z-index:3;pointer-events:none;display:flex;align-items:center;gap:7px;padding:5px 9px;background:#0f2416e6;border:1px solid #6fd486;border-radius:3px;font:700 10px monospace;color:#d6ffdc;letter-spacing:.5px;box-shadow:0 0 12px #3fbf5f55}
#rp-farm-badge[hidden]{display:none}
#rp-farm-badge i{width:8px;height:8px;background:#6dff8e;box-shadow:0 0 8px #6dff8e;animation:rpPulse 1s steps(2) infinite}
#rp-farm-badge small{font-weight:400;color:#a9dcb3;letter-spacing:0}
@keyframes rpPulse{50%{opacity:.25}}
#rp-hunt{position:fixed;left:12px;top:65px;z-index:24;width:250px;max-width:calc(100vw - 20px);background:#1b1f1b;border:2px solid #8b7347;box-shadow:inset 0 0 0 2px #101511,2px 4px 8px #000b;color:#e2d6b8;font:11px monospace}
#rp-hunt[hidden]{display:none}
#rp-hunt-head{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 7px;background:#2c2a20;border-bottom:1px solid #6d5b39;cursor:move;user-select:none;touch-action:none}
#rp-hunt-head b{color:#f0cf86;letter-spacing:1px}
#rp-hunt-head button{border-radius:0;padding:1px 6px;font:700 10px monospace;background:#1d201b;border-color:#6d5b39}
#rp-hunt-body{padding:6px 8px 8px}
#rp-hunt .rw{display:flex;justify-content:space-between;gap:8px;padding:2px 0;border-bottom:1px dotted #33382f}
#rp-hunt .rw span{color:#a9b2a4}
#rp-hunt .rw b{color:#f0e2bd;font-weight:700;text-align:right}
#rp-hunt .rw b.g{color:#9ee6a6}#rp-hunt .rw b.r{color:#f0a08e}#rp-hunt .rw b.y{color:#f0cf86}
#rp-hunt h4{margin:8px 0 3px;font:700 10px monospace;color:#c9a96a;letter-spacing:1.5px;text-transform:uppercase}
#rp-hunt-mobs .rw span{color:#d8ccb0}
#rp-hunt-mobs .vazio{color:#7d877b;padding:2px 0}
#rp-hunt-farm{margin-top:7px;padding:4px 6px;border:1px solid #3b4a3c;background:#141a15;color:#a9dcb3;min-height:20px}
@media(max-width:670px){#rp-hunt{top:48px;left:6px;width:220px;font-size:10px;max-height:calc(100dvh - 60px);overflow:auto}.rp-hunt-btn{min-height:32px;font-size:10px;padding:4px 6px}#rp-farm-badge{left:6px;bottom:6px;font-size:9px}}
`;
  document.head.append(css);

  const coins = document.querySelector(".coins");
  const btnFarm = document.createElement("button");
  btnFarm.className = "rp-hunt-btn";
  btnFarm.id = "rp-farm-toggle";
  btnFarm.title = "T · Ligar ou desligar. Shift + T · Configurar bot";
  const btnHunt = document.createElement("button");
  btnHunt.className = "rp-hunt-btn";
  btnHunt.id = "rp-hunt-toggle";
  btnHunt.textContent = "Analisador (J)";
  btnHunt.title = "Analisador de hunt (tecla J)";
  btnHunt.setAttribute("aria-expanded", "false");
  if (coins) coins.append(btnFarm, btnHunt);

  const badge = document.createElement("div");
  badge.id = "rp-farm-badge";
  badge.hidden = true;
  badge.setAttribute("role", "status");
  badge.innerHTML = "<i></i><span>AUTO FARM LIGADO</span><small></small>";
  const view = document.getElementById("view");
  if (view) view.append(badge);

  const painel = document.createElement("section");
  painel.id = "rp-hunt";
  painel.hidden = true;
  painel.setAttribute("aria-label", "Analisador de hunt");
  painel.innerHTML = `<div id="rp-hunt-head"><b>ANALISADOR DE HUNT</b><span><button id="rp-hunt-reset" title="Começar uma sessão nova">Zerar</button> <button id="rp-hunt-close" aria-label="Fechar analisador">x</button></span></div>
<div id="rp-hunt-body">
<div class="rw"><span>Tempo de hunt</span><b class="y" data-k="tempo"></b></div>
<div class="rw"><span>XP ganha</span><b data-k="xp"></b></div>
<div class="rw"><span>XP por hora</span><b class="g" data-k="xph"></b></div>
<div class="rw"><span>XP RAW</span><b data-k="raw"></b></div>
<div class="rw"><span>RAW/h</span><b data-k="rawh"></b></div>
<div class="rw"><span>Melhor série</span><b data-k="chain"></b></div>
<div class="rw"><span>Próximo nível em</span><b data-k="prox"></b></div>
<div class="rw"><span>Gold (loot)</span><b class="y" data-k="gold"></b></div>
<div class="rw"><span>Gold por hora</span><b class="g" data-k="goldh"></b></div>
<div class="rw"><span>Abates</span><b data-k="abates"></b></div>
<div class="rw"><span>Abates por hora</span><b data-k="abatesh"></b></div>
<h4>Combate</h4>
<div class="rw"><span>Dano causado</span><b data-k="dano"></b></div>
<div class="rw"><span>Dano por segundo</span><b data-k="dps"></b></div>
<div class="rw"><span>Maior golpe</span><b data-k="maior"></b></div>
<div class="rw"><span>Dano recebido</span><b class="r" data-k="recebido"></b></div>
<div class="rw"><span>Cura</span><b class="g" data-k="cura"></b></div>
<div class="rw"><span>Poções usadas</span><b data-k="pocoes"></b></div>
<div class="rw"><span>Níveis ganhos</span><b data-k="niveis"></b></div>
<div class="rw"><span>Mortes</span><b class="r" data-k="mortes"></b></div>
<h4>Monstros mortos</h4>
<div id="rp-hunt-mobs"></div>
<div id="rp-hunt-farm"></div>
</div>`;
  document.body.append(painel);
  const campos = {};
  painel.querySelectorAll("[data-k]").forEach((el) => (campos[el.dataset.k] = el));
  const mobsEl = painel.querySelector("#rp-hunt-mobs"),
    farmEl = painel.querySelector("#rp-hunt-farm");

  function porHora(v) {
    return S.tempo >= 10 ? fmtN((v / S.tempo) * 3600) : "-";
  }
  function setTxt(el, v) {
    if (el.textContent !== v) el.textContent = v;
  }
  let mobsChave = "";
  function pintarPainel() {
    if (painel.hidden || !p) return;
    setTxt(campos.tempo, fmtT(S.tempo));
    setTxt(campos.xp, fmtN(S.xp));
    setTxt(campos.xph, porHora(S.xp));setTxt(campos.raw,fmtN(S.raw));setTxt(campos.rawh,porHora(S.raw));setTxt(campos.chain,fmtN(S.best));
    const faltam = needXP() - p.xp,
      ritmo = S.tempo >= 10 ? S.xp / S.tempo : 0;
    setTxt(campos.prox, ritmo > 0 ? fmtT(faltam / ritmo) + " (" + fmtN(faltam) + " XP)" : fmtN(faltam) + " XP");
    setTxt(campos.gold, fmtN(S.gold));
    setTxt(campos.goldh, porHora(S.gold));
    setTxt(campos.abates, fmtN(S.abates));
    setTxt(campos.abatesh, porHora(S.abates));
    setTxt(campos.dano, fmtN(S.danoCausado));
    setTxt(campos.dps, S.tempo >= 1 ? (S.danoCausado / S.tempo).toFixed(1).replace(".", ",") : "-");
    setTxt(campos.maior, S.maiorGolpe ? fmtN(S.maiorGolpe) + " · " + S.maiorGolpeEm : "-");
    setTxt(campos.recebido, fmtN(S.danoRecebido));
    setTxt(campos.cura, fmtN(S.cura));
    setTxt(campos.pocoes, fmtN(S.pocoes));
    setTxt(campos.niveis, fmtN(S.niveis));
    setTxt(campos.mortes, fmtN(S.mortes));
    const lista = Object.entries(S.porMonstro).sort((a, b) => b[1] - a[1]);
    const chave = JSON.stringify(lista);
    if (chave !== mobsChave) {
      mobsChave = chave;
      mobsEl.innerHTML = "";
      if (!lista.length) mobsEl.innerHTML = '<div class="vazio">Nenhum ainda</div>';
      for (const [nome, n] of lista) {
        const r = document.createElement("div");
        r.className = "rw";
        const a = document.createElement("span");
        a.textContent = nome;
        const b = document.createElement("b");
        b.textContent = "x" + n;
        r.append(a, b);
        mobsEl.append(r);
      }
    }
    setTxt(farmEl, F.on ? "Auto farm: ligado há " + fmtT(F.tempoAtivo || 0) + " · " + (F.status || "") : "Auto farm: desligado (tecla T)");
  }

  const meter=document.createElement('section');
  meter.id='kt-meter';meter.hidden=true;
  meter.innerHTML='<header><b>HUNT</b><span></span></header><div>XP/h <b></b></div><div>RAW/h <b></b></div><div>Ouro/h <b></b></div><footer></footer><progress max="100" value="0"></progress>';
  view?.append(meter);
  const values=meter.querySelectorAll(':scope > div > b'),line=meter.querySelector('header span'),info=meter.querySelector('footer'),xpBar=meter.querySelector('progress');
  let prevKills=0;
  function meterTick(){
    meter.hidden=!ready||!p||p.dead||!painel.hidden||mapOpen||paused||!hunting()||document.body.classList.contains('kit-open');
    if(meter.hidden)return;
    const active=S.until>worldTime,left=active?Math.min(20,(S.chain-1)*4):0;
    setTxt(meter.querySelector('header b'),F.on?'FARM '+(huntArea()?(F.turn+1)+'/'+(huntArea()?.areas?.length||4)+'':''):'HUNT');setTxt(line,S.abates+' abates');
    setTxt(values[0],porHora(S.xp));setTxt(values[1],porHora(S.raw));setTxt(values[2],porHora(S.gold));
    setTxt(info,active?S.chain+' em série · +'+left+'% XP':'Nv. '+p.level+' · '+Math.floor(p.xp*100/needXP())+'%');
    xpBar.value=p.xp*100/needXP();
    if(S.abates>prevKills&&!matchMedia('(prefers-reduced-motion:reduce)').matches)meter.animate([{borderColor:'#ffda78',backgroundColor:'#325943'},{borderColor:'#9b8750',backgroundColor:'#0e1b19dc'}],{duration:440});
    prevKills=S.abates
  }
  function hunting(){
    return p&&!!Frontier.locate(p)
  }
  function reward(base){
    S.chain=S.until>=worldTime&&S.chainRegion===regionOf(p)?S.chain+1:1;
    S.until=worldTime+8;S.chainRegion=regionOf(p);
    S.best=Math.max(S.best,S.chain);
    return Math.round(base*(1+Math.min(20,(S.chain-1)*4)/100))
  }

  function pintar() { meterTick();
    btnFarm.textContent = F.on ? "Auto farm: ON (T)" : "Auto farm: OFF (T)";
    btnFarm.classList.toggle("on", F.on);
    btnFarm.setAttribute("aria-pressed", String(F.on));
    badge.hidden = !F.on;
    if (!F.on) F.tempoAtivo = 0;
    const st = badge.querySelector("small");
    setTxt(st, F.on && F.status ? "· " + F.status : "");
    pintarPainel();
  }
  pintar();
  setInterval(pintar, 250);

  function abrirPainel(abrir) {
    painel.hidden = !abrir;
    btnHunt.setAttribute("aria-expanded", String(abrir));
    btnHunt.classList.toggle("on", abrir);
    pintarPainel();
  }
  btnFarm.onclick = (e) => {
    e.currentTarget.blur();
    if(e.shiftKey)window.abrirBot();else toggleFarm();
  };
  btnHunt.onclick = (e) => {
    e.currentTarget.blur();
    abrirPainel(painel.hidden);
  };
  painel.querySelector("#rp-hunt-close").onclick = () => abrirPainel(false);
  painel.querySelector("#rp-hunt-reset").onclick = () => {
    novaSessao();
    mobsChave = "";
    log("Analisador de hunt zerado.", "good");
    pintarPainel();
  };

  // Cabeçalho móvel compartilhado com as outras janelas.
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (k==="t") {
      e.preventDefault();
      if(e.shiftKey)window.abrirBot();else toggleFarm();
    } else if (k === "j") {
      e.preventDefault();
      abrirPainel(painel.hidden);
    }
  });

  // atalhos no quadro de controles
  const ctrl = document.querySelector(".controls");
  if (ctrl) {
    for (const [k, t] of [
      ["T","auto farm"],["Shift + T","configurar bot"],
      ["J", "analisador de hunt"],
    ]) {
      const s = document.createElement("span");
      const kb = document.createElement("kbd");
      kb.textContent = k;
      s.append(kb, t);
      ctrl.append(s);
    }
  }

  // se o personagem já foi criado antes deste arquivo carregar, refaz a barra para os botões usarem as versões novas
  if (typeof ready !== "undefined" && ready && p) {
    try {
      createSkills();
      updateUI();
    } catch (err) {}
  }

  window.RHUNT = {
    shared(m,gold,levels,count){
      S.abates++; S.raw+=Math.max(1,Math.floor(m.cfg.xp/count)); S.xp+=m.reward||0;
      S.porMonstro[m.cfg.name]=(S.porMonstro[m.cfg.name]||0)+1;
      S.gold+=gold;S.niveis+=levels
    },
    configurar,descontarAusencia,
    segurar:()=>!!F.box,versao: "hunt-5",reward,registrar,circuito,
    sessao: () => JSON.parse(JSON.stringify(S)),
    farm: () => ({ on: F.on, status: F.status, anchor: F.anchor, region: F.region, ultimaDose:F.ultimaDose, doses:{...F.doses} }),
    ligar: farmOn,
    desligar: () => farmOff(null),
  };
})();
