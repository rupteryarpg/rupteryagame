// @include tatica.js
/* Rupterya · Rotação pelas quatro clareiras. RAW é a base sem o bônus de série. */
(function () {
  "use strict";
  if (typeof update !== "function" || typeof damageMob !== "function" || typeof pathfind !== "function") return;

  const LEASH = 14; // SQMs em volta do ponto de caça
  const BUSCA = 30; // se não houver nada perto, procura até esta distância
  const naDungeon = () => !!window.RPDungeon?.zona(huntArea()?.id); // lá ninguém renasce: procura no andar inteiro
  const CUSTO = { q: 15, e: 22, r: 40 };
  const fmtN = (n) => Math.round(n).toLocaleString("pt-BR"),fmtVida = (n) => paraCima(n).toLocaleString("pt-BR");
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
      espolio: 0, // valor de venda dos itens que caíram
      gastoPocoes: 0, // ouro das poções de vida (5 cada) e dos consumíveis da mochila usados
      consumiveis: null,
      niveis: 0,
      mortes: 0,
      maiorGolpe: 0,
      maiorGolpeEm: "",
    };
    window.RPVendaCaca?.zera();window.RPFiltro?.zera();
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
      S.raw+=m.regionalXP??m.cfg.xp;S.xp += m.reward??m.cfg.xp;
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
  potion = function (id) {
    const n0 = p ? p.pots : 0;
    medirCura(() => _potion(id));
    if (p && p.pots < n0) {S.pocoes++;S.gastoPocoes+=5}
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
    proxPocao: 0,
    proxBusca: 0,
    status: "",
    voltando: false,
  };

  // ------------------------------------------------------------------ estilo de caça (kite, box, um por vez)
  const ESTILOS={
   longe:{kite:['Kite','Mantém distância: anda, para, bate e volta a andar'],parado:['Parado','Bate de longe sem sair do lugar']},
   perto:{box:['Fechar box','Junta os monstros e luta cercado'],um:['Um por vez','Puxa o mais isolado e evita os outros']}
  };
  const MAX_JUNTAR=8,guarda='rp-estilo-caca-v1';
  let escolhas={};try{escolhas=JSON.parse(localStorage.getItem(guarda)||'{}')||{}}catch{}
  const familia=()=>rangeSQM(p.c)>1?'longe':'perto';
  // Alvo do bot: quem ele escolhe quando precisa de um alvo novo (o alvo atual fica até morrer).
  const ALVOS={perto:'Mais perto',fraco:'Menos vida',forte:'Mais vida',longe:'Atirador',dano:'Mais dano'};
  function estilo(){
    const opcoes=ESTILOS[familia()],e=escolhas[p.id]||{},tipo=opcoes[e.tipo]?e.tipo:Object.keys(opcoes)[0];
    return {tipo,juntar:Math.max(1,Math.min(MAX_JUNTAR,Math.floor(+e.juntar)||3)),nome:opcoes[tipo][0],opcoes,alvo:ALVOS[e.alvo]?e.alvo:'perto'}
  }
  // Ordem de preferência entre candidatos, conforme o modo de alvo. Empate: o mais perto.
  function ordem(modo){
    const d=m=>tileDistance(p,m),passa=m=>(window.RPAfinidade?.passa(m)??1)*window.RPCalibragem.contra(m),tiro=m=>+(m.cfg.range>1);
    if(modo==='longe')return (a,b)=>tiro(b)-tiro(a)||d(a)-d(b)||a.hp-b.hp;
    if(modo==='dano')return (a,b)=>passa(b)-passa(a)||d(a)-d(b)||a.hp-b.hp;
    return modo==='fraco'?(a,b)=>a.hp-b.hp||d(a)-d(b):modo==='forte'?(a,b)=>b.hp-a.hp||d(a)-d(b):(a,b)=>d(a)-d(b)||a.hp-b.hp
  }
  // Farm manager: em que % de vida e de mana o auto farm bebe poção, e qual tamanho prefere (0 = auto: a maior que o nível deixa).
  // A mesma escolha vale para a tecla H e para a mana pela poção da barra. Se o tamanho escolhido acabar, usa a que tiver.
  const TAMANHOS=['Auto','Pequena','Média','Grande'],PADRAO={vida:40,mana:20};
  function gestor(){
    const e=escolhas[p.id]||{},um=t=>{const pct=Number.isFinite(+e[t+'Pct'])?Math.max(0,Math.min(90,Math.round(+e[t+'Pct']/5)*5)):PADRAO[t],tam=Math.max(0,Math.min(3,Math.floor(+e[t+'Tam'])||0));
      return {pct,tam,id:tam?POCOES[t][tam-1]:null}};
    return {vida:um('vida'),mana:um('mana')}
  }
  window.RPFarm={pocao:t=>p?gestor()[t].id:null,gestor:()=>p?gestor():null};
  function escolher(novo){
    escolhas[p.id]={...escolhas[p.id],...novo};F.fase='';
    try{localStorage.setItem(guarda,JSON.stringify(escolhas))}catch{}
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
      const ordered=options.sort((a,b)=>Number(!!b.aggro)-Number(!!a.aggro)||tileDistance(p,a)-tileDistance(p,b));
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
  const vazio = () => naDungeon() ? window.RPRuptura?.esperaHorda() ? 'Esperando a próxima horda' : 'Andar limpo · siga para a descida' : 'Esperando monstros nascerem';
  // O ponto de caça nunca fica em cima das setas do chão.
  function foraDaSeta() { let gx = p.gx; while (portalAt(gx, p.gy)) gx += gx > 31 ? -1 : 1; return { gx, gy: p.gy }; }
  function setAnchor() {
    F.anchor = foraDaSeta();
    F.region = regiao();
  }
  function farmOn() {
    if (!ready || !p || p.dead) return;
    if(!huntArea()){notify('Entre numa hunt pela Casa de Caça para ligar o Auto farm.');return}
    const nada=!huntArea().room&&nadaSente();if(nada){notify(nada);return}
    F.on = true;F.fase='';F.ultimoPasso=null;F.fimLugar=worldTime+3;F.turn=0;F.count=0;F.proxBusca=0;F.proxSkill=0;
    F.bloqueados.clear();
    F.manualAte = 0;
    F.andandoManual = false;
    walkGoal = null;
    F.ultimoWalkGoal = null;
    F.voltando = false;
    setAnchor();
    window.RPConsumiveis?.doBot('vida');window.RPConsumiveis?.doBot('mana');
    notify(huntArea().room?'Auto farm ligado':HuntRules.pvp()?'⚠ PvP · Jogadores e elites podem te matar. Revide '+(p.guardHunt?'ligado':'desligado')+'.':'⚠ Auto farm · Elites podem surgir e matar seu personagem.');
    log(huntArea().room?'Auto farm ligado.':'⚠ Elites brancos, azuis, vermelhos e Premier podem surgir durante o farm. O Premier, de aura dourada, é o mais forte.',huntArea().room?'good':'bad');
    pintar();
  }
  function farmOff(motivo) {
    if (!F.on) return;
    F.on = false;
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

  // Quem é imune ao golpe do herói não vira alvo: bater nele não tira vida (afinidade.js).
  const sente = m => !window.RPAfinidade || RPAfinidade.passa(m) > 0;
  const nadaSente = () => { const h = window.RPAfinidade?.hunt(huntArea()); return h?.zero ? h.presa ? 'A sua classe só bate com magia, e aqui só golpe físico fere. Escolha outra hunt.' : 'Seu golpe não fere ninguém nesta hunt. Troque a arma, o imbuimento, a infusão ou as jóias antes de ligar o Auto farm.' : ''; };
  function podeCacar(m, raio) {
    if (!m || m.dead || m.passive || !sente(m)) return false;
    // O alvo travado vale até 12 SQMs, mesmo se fugir para outra parte da caçada.
    if (m === F.fixo && tileDistance(m, p) <= 12) return true;
    if (regionOf(m) !== F.region || !mesmoTrecho(m, p)) return false;
    const ate = F.bloqueados.get(m.uid);
    if (ate && worldTime < ate) return false;
    // quem está batendo em você sempre vale; os outros só dentro da área de caça
    if (m.aggro && tileDistance(m, p) <= 4) return true;
    return tileDistance(m, raio ? p : F.anchor) <= (raio && naDungeon() ? 64 : raio || LEASH);
  }

  function escolherAlvo(raio) {
    const modo=estilo().alvo;
    if(modo!=='perto'){
      // Quem já está batendo em você (até 3 SQMs) vem primeiro; entre eles e entre os outros, a ordem do modo.
      const cands=monsters.filter(m=>podeCacar(m,raio)),perigo=cands.filter(m=>m.aggro&&tileDistance(p,m)<=3);
      return (perigo.length?perigo:cands).sort(ordem(modo))[0]||null;
    }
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
    return !window.RPNivel?.trancada(k) && worldTime >= (p.cd[k] || 0) && p.mp >= CUSTO[k];
  }

  // Clériga: Prece e Milagre saem pela vida de quem ela escolheu curar, com ou sem monstro ao alcance (clerig-fx.js → foco, pede). Antes só contava a vida dela.
  // Depois de uma cura espera 1,2 s: a vida nova do aliado leva um instante para chegar aqui, e sem isso as duas curas sairiam juntas.
  function curarParty() {
    if (p.id !== "clerig" || p.step || worldTime < F.proxSkill || worldTime < (F.proxCura || 0) || Frontier.sheltered(p)) return;
    for (const k of RPClerig.pede(vizinhos(p, 2) >= 4)) {
      if (window.RPNivel?.trancada(k) || worldTime < (p.cd[k] || 0) || p.mp < custoMana(k, RPCombat.book.clerig[k].cost)) continue;
      F.proxSkill = worldTime + 0.48; F.proxCura = worldTime + 1.2; skill(k); return;
    }
  }

  // usa as habilidades do mesmo jeito que as teclas Q, E e R
  function usarHabilidades(m){if(Frontier.sheltered(p))return;
 if(p&&window.RPCombat?.custom(p.id)&&m&&!m.dead){
  if(worldTime<F.proxSkill||!RPCombat.clear(p,m))return;
  const id=p.id,d=tileDistance(p,m),many=vizinhos(m,2)>=2;
  const forte=m.hp>baseDamage()*6,fugir=d<=1&&m.aggro&&p.hp<p.maxhp*.55;
  const options={monk:[['r',d<=1],['f',d<=3&&(forte||many)],['q',d<=3]],mage:[['e',fugir],['f',d<=7&&(vizinhos(m,3)>=2||forte)],['r',d<=7&&(many||forte)],['q',d<=7]],pyro:[['f',d<=7&&(many||forte)],['e',d<=7&&(many||forte)],['r',d<=5&&(vizinhos(p,5)>=2||forte)],['q',d<=7]],clerig:[['r',d<=2&&vizinhos(p,2)>=2],['q',d<=7]],glad:[['r',d>1&&d<=4],['e',many&&d<=4],['f',many&&d<=2],['q',d===1]],cent:[['e',many&&d<=4],['f',many&&d<=4],['r',d===1&&p.hp<p.maxhp*.6],['q',d===1]],arch:[['e',many&&d<=7],['f',many&&d<=7],['r',many&&d<=6],['q',d<=7]],dwarf:[['r',p.hp<p.maxhp*.7||vizinhos(p,1)>=4],['f',vizinhos(p,3)>=3],['e',d>1&&d<=5],['q',d<=1]],sam:[['f',many&&d<=3],['r',many&&d<=5],['q',d<=2]]};
  for(const [key,use] of options[id]){const s=RPCombat.book[id][key];if(use&&!window.RPNivel?.trancada(key)&&p.mp>=custoMana(key,s.cost)&&worldTime>=(p.cd[key]||0)){F.proxSkill=worldTime+.48;skill(key);break}}
  return
 }
    if (worldTime < F.proxSkill || !m || m.dead||m.cfg.front&&(!Frontier.locate(p)||!Frontier.sight(p,m))) return;
    const c = p.c,
      d = tileDistance(p, m),
      alcance = rangeSQM(c);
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
        else if (c.type === "ranged" && p.hp<p.maxhp*.55 && d <= 1 && m.aggro) k = "e";
      }
      // A Runa do Trovão custa 5% da vida, dura 30 s e não soma: o Viking só renova quando ela está acabando.
      if (!k && pronta("q") && p.mp - CUSTO.q >= reservaR && !(c.id === "viking" && p.vkRune?.until > worldTime + 1)) {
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

  const passo=(gx,gy,dx,dy)=>canStep(p,gx,gy,dx,dy)&&!Frontier.desvia(gx+dx,gy+dy,{gx,gy});
  function andar(d){
    auto=false;path=[];walkGoal=null;
    if(d&&podeAndar()&&startStep(p,d[0],d[1],p.c.speed))F.ultimoPasso=d;
  }
  // Bate em quem estiver ao alcance. O herói para para bater (game.js): no meio de um passo, só escolhe o alvo.
  function bater(lista){
    const alcance=rangeSQM(p.c),ao=lista.filter(m=>tileDistance(p,m)<=alcance&&Frontier.sight(p,m)&&sente(m));
    // Quem já é o alvo continua sendo; depois dele, o alvo que estava sendo perseguido (F.fixo).
    const modo=estilo().alvo,m=ao.includes(target)?target:ao.includes(F.fixo)?F.fixo:ao.sort(modo==='perto'?(a,b)=>a.hp-b.hp||tileDistance(p,a)-tileDistance(p,b):ordem(modo))[0];
    if(!m)return null;
    target=m;auto=false;if(!p.step){attack();usarHabilidades(m)}return m
  }
  // Golpe pronto: para e bate. Só vale se o golpe (ou uma habilidade) saiu mesmo; senão o herói segue andando.
  function atira(lista){if(!lista.length||worldTime<p.nextAtk)return false;bater(lista);return worldTime<(p.firme||0)}
  function cacar(e){
    // Ferido: abaixo de 30% da vida ou fugindo. O Auto farm termina quem está assim antes de puxar outros.
    const ferido=m=>m&&!m.dead&&m.hp<m.maxhp*Math.max(.3,Tatica.FOGE[m.id]||0);
    const vivos=monsters.filter(m=>podeCacar(m,BUSCA)),atras=vivos.filter(m=>(m.aggro||m===F.fixo&&ferido(m))&&tileDistance(m,p)<=(m===F.fixo?12:9)),dormindo=vivos.filter(m=>!m.aggro);
    const saude=p.hp/p.maxhp,quantos=e.tipo==='um'?1:e.juntar,n=atras.length;
    const kite=e.tipo==='kite',vel=m=>m.cfg.speed/p.c.speed,visao=m=>({gx:m.gx,gy:m.gy,casa:m.home,vel:vel(m)});
    // 1. Puxar até juntar a quantidade escolhida. Para antes se a vida cair ou se alguém for desistir de seguir.
    if(F.fase!=='puxar'&&n<=Math.floor(quantos/4)&&(saude>.6||!n)&&!atras.some(ferido)){F.fase='puxar';F.fimPuxar=worldTime+12}
    // Herói corpo a corpo contra atirador: não adianta puxar mais, o atirador não vem. Luta com o que já acordou.
    if(F.fase==='puxar'&&n&&(n>=quantos||saude<.5||atras.some(ferido)||worldTime>F.fimPuxar||rangeSQM(p.c)<=1&&atras.some(m=>m.cfg.range>1)||atras.some(m=>tileDistance(m,m.home)>=Tatica.CASA-1)))F.fase='lutar';
    // Kite: a folga que o herói quer ter de quem vem encostar. Quem é bem mais lento pode chegar perto: sobra tempo para bater.
    const colados=atras.filter(m=>m.cfg.range<=1),alcance=rangeSQM(p.c),rapido=Math.max(0,...colados.map(vel));
    const folga=alcance>3?3:rapido<.88?1:2,perto=Math.min(9,...colados.map(m=>tileDistance(p,m)));
    if(p.step)return;
    if(F.fase==='puxar'){
      if(kite&&perto>folga&&atira(atras))return;
      const soltos=dormindo.filter(m=>atras.every(a=>tileDistance(m,a.home)<Tatica.CASA));
      const nota=m=>tileDistance(p,m)+(e.tipo==='um'?3*dormindo.filter(o=>o!==m&&tileDistance(o,m)<=4).length:0);
      soltos.sort((a,b)=>nota(a)-nota(b));
      let rota=null,m=null;
      for(m of soltos.slice(0,5)){
        // Monstro controlado por outro jogador não vem sozinho: entra na briga batendo nele.
        const longe=tileDistance(p,m);if(longe<=rangeSQM(p.c)&&Frontier.sight(p,m)){rota=[];break}
        rota=pathfind(p,m,rangeSQM(p.c));if(rota.length)break;rota=null
      }
      if(rota){
        F.status=n?'Puxando · '+n+'/'+quantos:'Indo até '+m.cfg.name;F.voltando=false;
        if(rota.length)andar([Math.sign(rota[0].gx-p.gx),Math.sign(rota[0].gy-p.gy)]);else bater([m]);
        return
      }
      if(!n){
        target=null;auto=false;
        if(tileDistance(p,F.anchor)>1){F.status='Voltando ao ponto de caça';if(!path.length&&!p.step)andarAte(F.anchor)}
        else F.status=vazio();
        return
      }
      F.fase='lutar'
    }
    F.anchor=foraDaSeta();
    // 2. Kite: com o golpe pronto, para e bate; enquanto ele recarrega, anda se alguém está perto demais. Da área marcada sai antes de tudo.
    if(kite){
      const marcado=atras.some(m=>m.bite?.big&&tileDistance(m.bite.at,p)<=1||m.wind?.cells.some(c=>same(c,p)));
      F.status='Kite · '+n+' atrás';
      // Machucado, com alguém colado e mais lento que ele: primeiro abre distância. Contra quem corre igual não adianta fugir.
      const aperto=perto<=1&&saude<.5&&rapido<.95;
      if(!marcado&&!aperto&&atira(atras))return;
      if(perto<=folga||marcado){
        const fuga=Tatica.fugir({p,passo,atras:(colados.length?colados:atras).map(visao),dormindo,ultimo:F.ultimoPasso});
        if((!fuga||fuga.folga<.6)&&perto<=1&&p.id!=='clerig'&&pronta('e')&&worldTime>=F.proxSkill){target=colados.find(m=>tileDistance(p,m)<=1)||target;F.proxSkill=worldTime+.5;skill('e')}
        else if(fuga)andar(fuga.dir)
      }
      if(p.step||perto<=folga||atras.some(m=>tileDistance(p,m)<=alcance&&Frontier.sight(p,m)))return;
      // Ninguém ao alcance e ninguém perto: atiradores param longe, então chega neles.
      const alvo=atras.sort((a,b)=>tileDistance(p,a)-tileDistance(p,b))[0],rota=pathfind(p,alvo,alcance,true);
      if(rota.length)andar([Math.sign(rota[0].gx-p.gx),Math.sign(rota[0].gy-p.gy)]);return
    }
    // 3. Corpo a corpo: num lugar aberto para o box, ou longe do resto do grupo para lutar com um só.
    const juntos=atras.filter(m=>tileDistance(p,m)<=1);
    F.status=e.tipo==='box'?'Box · '+juntos.length+' em volta':'Lutando · '+n;
    // Contra atirador não adianta procurar lugar aberto: ele não vem, e o herói ficava indo e voltando (pior em pontes).
    const atirador=atras.some(m=>m.cfg.range>1);
    if(!p.step&&!juntos.length&&!atirador&&!atras.some(ferido)){
      const lugar=e.tipo==='um'?saude>.35&&Tatica.afastar({p,passo,dormindo}):Tatica.abrir({p,passo});
      if(lugar&&worldTime<(F.fimLugar||0)){andar(lugar.dir);return}
    }
    // O alvo escolhido fica até morrer. Sem isso, contra atiradores o mais perto mudava a cada passo e o herói ficava trocando de alvo.
    // Na hora de escolher: o alvo atual, depois quem está encostado (o de menos vida), depois o mais perto.
    // Com "Menos vida" ou "Mais vida" escolhidos, vale a ordem do modo entre quem está atrás de você.
    if(!atras.includes(F.fixo))F.fixo=atras.includes(target)?target:e.alvo!=='perto'?atras.slice().sort(ordem(e.alvo))[0]||null:atras.find(ferido)||juntos.slice().sort((a,b)=>a.hp-b.hp)[0]||atras.slice().sort((a,b)=>tileDistance(p,a)-tileDistance(p,b))[0]||null;
    const alvo=F.fixo;if(!alvo)return;
    if(juntos.length){F.espera=worldTime+1.2;F.fimLugar=worldTime+3}
    if(tileDistance(p,alvo)<=rangeSQM(p.c)&&Frontier.sight(p,alvo)){F.caca=null;bater([alvo]);return}
    if(p.step)return;
    // Corpo a corpo vem até você; atirador não. Depois de uma espera curta, vai até ele.
    if(alvo.cfg.range<=1&&!ferido(alvo)&&worldTime<(F.espera||0)&&!juntos.length){auto=false;path=[];return}
    // Perseguição: só desiste se passar 6 s sem chegar mais perto (preso atrás de algo). Aí troca de alvo por 8 s.
    const dAlvo=tileDistance(p,alvo);
    if(F.caca?.m!==alvo)F.caca={m:alvo,d:dAlvo,t:worldTime};
    else if(dAlvo<F.caca.d){F.caca.d=dAlvo;F.caca.t=worldTime}
    else if(worldTime-F.caca.t>6){F.bloqueados.set(alvo.uid,worldTime+8);F.fixo=null;F.caca=null;return}
    target=alvo;usarHabilidades(alvo);
    const rota=pathfind(p,alvo,1,true);if(rota.length)andar([Math.sign(rota[0].gx-p.gx),Math.sign(rota[0].gy-p.gy)])
  }

  // Em party, quem não é o líder segue o líder e ataca o mesmo monstro (o alvo vem no status da party).
  // Sem alvo do líder, fica a até 3 SQMs dele e só bate em quem vier para cima.
  // Líder em outra área ou offline: caça sozinho como antes.
  const PERTO_DO_LIDER = 3, LONGE_DO_LIDER = 8;
  const casa = (o) => ({ gx: Math.floor(o.x / 32), gy: Math.floor(o.y / 32) });
  function liderDaParty() {
    const w = window.RPWorld;
    if (!w?.party?.() || w.souLider?.()) return null;
    const id = w.lider?.(), l = (w.grupo?.() || []).find((m) => m.id === id);
    if (!l || !l.online || !Number.isFinite(l.x) || !Number.isFinite(l.y)) return null;
    // Um no mapa normal e o outro no PvP: é o mesmo lugar, mas eles não se veem.
    return Frontier.huntAt(casa(l)) === huntArea() && (l.pvp === undefined || !!l.pvp === !!w.pvp?.()) ? l : null;
  }
  function passoPara(rota) { if (rota.length) andar([Math.sign(rota[0].gx - p.gx), Math.sign(rota[0].gy - p.gy)]); }
  function seguirLider() {
    const l = liderDaParty();
    if (!l) { if (F.seguindo) { F.seguindo = null; setAnchor(); log("Auto farm: caçando por conta própria.", ""); } return false; }
    if (F.seguindo !== l.id) { F.seguindo = l.id; log("Auto farm: seguindo " + l.nick + " (líder da party).", "good"); }
    const pos = casa(l), dLider = tileDistance(p, pos);
    F.anchor = foraDaSeta();
    let alvo = Number.isInteger(l.alvo) ? monsters.find((m) => m.index === l.alvo && !m.dead && !m.passive && sente(m)) : null;
    // O alvo do líder chega com até meio segundo de atraso: enquanto isso, ajuda com quem está colado nele.
    if (!alvo) alvo = monsters.filter((m) => !m.dead && !m.passive && sente(m) && tileDistance(m, pos) <= 2).sort((a, b) => tileDistance(a, pos) - tileDistance(b, pos))[0] || null;
    // Longe demais do líder: primeiro chega perto dele.
    if (dLider > LONGE_DO_LIDER || (!alvo && dLider > PERTO_DO_LIDER)) {
      F.status = "Seguindo " + l.nick;
      const atacando = monsters.filter((m) => !m.dead && !m.passive && m.aggro && tileDistance(m, p) <= rangeSQM(p.c));
      if (!p.step && worldTime >= (F.proxRota || 0)) { F.proxRota = worldTime + 0.12; passoPara(pathfind(p, pos, PERTO_DO_LIDER - 1, true)); }
      bater(atacando);
      return true;
    }
    if (alvo) {
      F.status = "Atacando com " + l.nick + " · " + alvo.cfg.name;
      if (target !== alvo) target = alvo;
      if (bater([alvo])) return true;
      if (!p.step && worldTime >= (F.proxRota || 0)) { F.proxRota = worldTime + 0.12; passoPara(pathfind(p, alvo, rangeSQM(p.c), true)); }
      return true;
    }
    // Perto do líder e ele sem alvo: espera e só se defende.
    F.status = "Com " + l.nick + " · esperando";
    const vindo = monsters.filter((m) => !m.dead && !m.passive && m.aggro && tileDistance(m, p) <= Math.max(2, rangeSQM(p.c)));
    if (!bater(vindo)) { target = null; auto = false; }
    return true;
  }

  function pensar(dt) {
    if (!F.on || !p) return;
    if (p.dead) return farmOff("Auto farm desligado: você morreu");
    if (regiao() !== F.region) return farmOff("Auto farm desligado: você mudou de região");
    F.tempoAtivo = (F.tempoAtivo || 0) + dt;
    S.tempoFarm += dt;

    // poções, pelo Farm manager (Y): % de vida e de mana e o tamanho preferido
    const g = gestor(), cura = RPPocao.config();
    // A cura leva segundos (pocao-vida.js): esperar o limite chega tarde. Pelo que o herói vem perdendo por segundo, bebe quando a vida passaria do limite antes de a cura acabar.
    { const r = Math.max(0, S.danoRecebido - (F.recebido ?? S.danoRecebido)); F.recebido = S.danoRecebido; F.perda = (F.perda || 0) + (r - (F.perda || 0) * dt) / 8; }
    if (g.vida.pct > 0 && worldTime >= F.proxPocao) {
      const limite = p.maxhp * g.vida.pct / 100, id = p.hp < p.maxhp ? escolhePocao("vida", g.vida.id) : null, dose = id ? RPPocao.total(id) : 0;
      if (id && !RPPocao.espera(id) && (p.hp < limite || cura && !RPPocao.ativa() && p.maxhp - p.hp >= dose / 3 && p.hp - F.perda * cura.segundos < limite)) {
        F.proxPocao = worldTime + 1;
        potion(id);
      }
    }
    if (g.mana.pct > 0 && p.mp < p.maxmp * g.mana.pct / 100 && worldTime >= (F.proxMana || 0)) {
      F.proxMana = worldTime + 1;
      const id = escolhePocao("mana", g.mana.id);
      if (id) manaPotion(id);
    }
    // PvP: com um jogador preso como alvo, o auto farm só cuida das poções e não troca para monstro (world-online.js luta sozinho).
    if (window.RPWorld?.alvoPvp?.()) return;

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

    curarParty();
    if (seguirLider()) return;

    // Vida baixa e ninguém em cima: espera a poção curar antes de chamar mais monstro (a cura leva segundos).
    if (cura && RPPocao.ativa() && p.hp < p.maxhp * (F.respira ? .75 : .6) && !monsters.some((m) => !m.dead && !m.passive && m.aggro && tileDistance(m, p) <= 7)) {
      F.respira = true; target = null; auto = false; path = []; F.status = "Esperando a poção curar"; return;
    }
    F.respira = false;

    // hunts usam o estilo escolhido; salas de chefe e mapas livres seguem o alvo mais perto
    const e=huntArea()&&!huntArea().room?estilo():null;
    if(e&&e.tipo!=='parado'){cacar(e);return}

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
            F.status = vazio();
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
    usarHabilidades(target);
  }

  const _update = update;
  update = function (dt) {
    medirCura(() => _update(dt)); // regeneração natural
    if (!p) return;
    if(hunting()&&!p.dead)S.tempo += dt;else S.until=-1;
    // Consumíveis da mochila (poção de mana, antídoto): cada um que some durante a caçada entra no gasto pelo preço de compra.
    {const cons={};for(const id of window.rupteryaRPG?.bag?.()||[]){const i=Armory.book.get(id);if(i?.group==='Consumíveis')cons[id]=(cons[id]||0)+1}
     if(S.consumiveis&&hunting())for(const [id,n] of Object.entries(S.consumiveis))if((cons[id]||0)<n)S.gastoPocoes+=(n-(cons[id]||0))*(Armory.book.get(id)?.price||0);
     S.consumiveis=cons}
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
.rp-hunt-btn.on{background:#232533;border-color:#7fd88f;color:#c9ffd2;box-shadow:inset 0 0 0 1px #0c0d14,0 0 10px #5fd27a66}
#rp-farm-badge{position:absolute;left:12px;bottom:9px;z-index:3;pointer-events:none;display:flex;align-items:center;gap:7px;padding:5px 9px;background:#11121be6;border:1px solid #6fd486;border-radius:3px;font:700 10px monospace;color:#d6ffdc;letter-spacing:.5px;box-shadow:0 0 12px #3fbf5f55}
#rp-farm-badge[hidden]{display:none}
#rp-farm-badge i{width:8px;height:8px;background:#6dff8e;box-shadow:0 0 8px #6dff8e;animation:rpPulse 1s steps(2) infinite}
#rp-farm-badge small{font-weight:400;color:#a9dcb3;letter-spacing:0}
@keyframes rpPulse{50%{opacity:.25}}
#rp-hunt{position:fixed;left:12px;top:65px;z-index:24;width:250px;max-width:calc(100vw - 20px);background:#1b1f1b;border:2px solid #8b7347;box-shadow:inset 0 0 0 2px #0e0e12,2px 4px 8px #000b;color:#e2d6b8;font:11px monospace}
#rp-hunt[hidden]{display:none}
#rp-hunt-head{display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 7px;background:#1c1d26;border-bottom:1px solid #3b3e54;cursor:move;user-select:none;touch-action:none}
#rp-hunt-head b{color:#f0cf86;letter-spacing:1px}
#rp-hunt-head button{border-radius:0;padding:1px 6px;font:700 10px monospace;background:#1d201b;border-color:#3b3e54}
#rp-hunt-body{padding:6px 8px 8px}
#rp-hunt .rw{display:flex;justify-content:space-between;gap:8px;padding:2px 0;border-bottom:1px dotted #33382f}
#rp-hunt .rw span{color:#a9b2a4}
#rp-hunt .rw b{color:#f0e2bd;font-weight:700;text-align:right}
#rp-hunt .rw b.g{color:#9ee6a6}#rp-hunt .rw b.r{color:#f0a08e}#rp-hunt .rw b.y{color:#f0cf86}
#rp-hunt h4{margin:8px 0 3px;font:700 10px monospace;color:#c9a96a;letter-spacing:1.5px;text-transform:uppercase}
#rp-hunt-mobs .rw span{color:#d8ccb0}
#rp-hunt-mobs .vazio{color:#7d877b;padding:2px 0}
#rp-hunt-farm{margin-top:7px;padding:4px 6px;border:1px solid #333440;background:#111216;color:#a9dcb3;min-height:20px}
#rp-estilo{position:fixed;right:12px;bottom:118px;z-index:60;width:272px;max-width:calc(100vw - 20px);max-height:calc(100dvh - 70px);overflow:auto;background:#1b1f1b;border:2px solid #8b7347;box-shadow:inset 0 0 0 2px #0e0e12,2px 4px 8px #000b;color:#e2d6b8;font:12px monospace}
#rp-estilo[hidden],#rp-estilo .qt[hidden]{display:none}
#rp-estilo header{display:flex;justify-content:space-between;align-items:center;padding:4px 4px 4px 9px;background:#1c1d26;border-bottom:1px solid #3b3e54}
#rp-estilo header b{color:#f0cf86;letter-spacing:1px}
#rp-estilo button{border-radius:0;border:1px solid #3b3e54;background:#1d201b;color:#e2d6b8;font:inherit;min-width:36px;min-height:34px}
#rp-estilo button:disabled{opacity:.4}
#rp-estilo .op{display:grid;gap:6px;padding:8px}
#rp-estilo .op button{display:grid;gap:3px;text-align:left;padding:8px 10px}
#rp-estilo .op button[aria-pressed=true]{background:#232533;border-color:#7fd88f;color:#d6ffdc}
#rp-estilo small{color:#a9b2a4;font-size:11px}
#rp-estilo .qt{display:flex;align-items:center;gap:8px;padding:0 8px 8px}
#rp-estilo .qt span{flex:1;color:#a9b2a4}#rp-estilo .qt b{min-width:82px;text-align:center}
#rp-estilo h5{margin:0;padding:8px 9px 0;color:#f0cf86;font:bold 11px monospace;letter-spacing:1px;text-transform:uppercase}
#rp-estilo .pc{border-top:1px solid #3b3e54;margin-top:2px;padding-bottom:8px}
#rp-estilo .pc .qt{padding:6px 8px 4px}#rp-estilo .pc .qt b{min-width:96px;font-size:11px}
#rp-estilo .tm{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:0 8px 4px}#rp-estilo .tm button{min-width:0;font-size:11px;padding:0 2px}
#rp-estilo .tm button[aria-pressed=true]{background:#232533;border-color:#7fd88f;color:#d6ffdc}
#rp-estilo .pc-nota{display:block;padding:4px 9px 0}
#rp-estilo .al{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:6px 8px 8px}#rp-estilo .al button{min-width:0;font-size:11px;padding:0 2px}
#rp-estilo .al button[aria-pressed=true]{background:#232533;border-color:#7fd88f;color:#d6ffdc}
@media(max-width:670px){#rp-hunt{top:48px;left:6px;width:220px;font-size:10px;max-height:calc(100dvh - 60px);overflow:auto}.rp-hunt-btn{min-height:32px;font-size:10px;padding:4px 6px}#rp-farm-badge{left:6px;bottom:6px;font-size:9px}}
`;
  document.head.append(css);

  const coins = document.querySelector(".coins");
  const btnFarm = document.createElement("button");
  btnFarm.className = "rp-hunt-btn";
  btnFarm.id = "rp-farm-toggle";
  btnFarm.title = "Ataca e anda até os monstros sozinho (tecla T)";
  const btnHunt = document.createElement("button");
  btnHunt.className = "rp-hunt-btn";
  btnHunt.id = "rp-hunt-toggle";
  btnHunt.textContent = "Analisador (J)";
  btnHunt.title = "Analisador de hunt (tecla J)";
  btnHunt.setAttribute("aria-expanded", "false");
  const btnEstilo=document.createElement('button');
  btnEstilo.className='rp-hunt-btn';btnEstilo.id='rp-farm-estilo';btnEstilo.title='Farm manager: estilo de caça, venda e poções (tecla Y)';btnEstilo.setAttribute('aria-expanded','false');
  if (coins) coins.append(btnFarm, btnEstilo, btnHunt);
  const janela=document.createElement('section');janela.id='rp-estilo';janela.hidden=true;janela.setAttribute('role','dialog');janela.setAttribute('aria-label','Farm manager');
  janela.innerHTML='<header><b>FARM MANAGER</b><button type="button" aria-label="Fechar">×</button></header><h5>Estilo de caça</h5><div class="op"></div><div class="qt"><span>Juntar até</span><button type="button" aria-label="Menos">−</button><b aria-live="polite"></b><button type="button" aria-label="Mais">+</button></div>';
  document.body.append(janela);
  const [fechar,menos,mais]=janela.querySelectorAll('button'),opcoesEl=janela.querySelector('.op'),numero=janela.querySelector('.qt b');
  const alvoEl=document.createElement('div');alvoEl.className='al';
  const alvoTit=document.createElement('h5');alvoTit.textContent='Alvo do bot';
  janela.querySelector('.qt').after(alvoTit,alvoEl);
  // A janela se atualiza sozinha várias vezes por segundo. Só redesenha o que mudou: trocar o botão no meio do toque perdia o clique.
  function pintarAlvo(){
    const e=estilo(),k=p.id+e.alvo;if(alvoEl.dataset.k===k)return;alvoEl.dataset.k=k;alvoEl.replaceChildren(...Object.entries(ALVOS).map(([k,nome])=>{
      const b=document.createElement('button');b.type='button';b.textContent=nome;b.setAttribute('aria-pressed',String(k===e.alvo));
      b.title={perto:'Bate no monstro mais perto',fraco:'Bate no monstro com menos vida',forte:'Bate no monstro com mais vida',longe:'Bate primeiro em quem ataca de longe',dano:'Bate primeiro em quem sofre mais com o seu golpe'}[k];
      b.onclick=()=>{escolher({alvo:k});pintarAlvo()};return b}))
  }
  // Clériga: quem recebe a cura. A mesma escolha do painel da party (party-ui.js).
  const curaEl=document.createElement('div');curaEl.className='al';curaEl.id='rp-farm-cura';
  const curaTit=document.createElement('h5');curaTit.textContent='Quem curar';
  const curaNota=document.createElement('small');curaNota.className='pc-nota';curaNota.textContent='O escolhido vem primeiro. Quem estiver quase caindo passa na frente.';
  alvoEl.after(curaTit,curaEl,curaNota);
  function pintarCura(){
    const ela=p.id==='clerig';for(const e of [curaTit,curaEl,curaNota])e.style.display=ela?'':'none';if(!ela)return;
    const l=RPClerig.opcoes(),k=JSON.stringify([RPClerig.escolha(),l]);if(curaEl.dataset.k===k)return;curaEl.dataset.k=k;
    curaEl.replaceChildren(...l.map(([id,nome,nick])=>{const b=document.createElement('button');b.type='button';b.textContent=nome;b.translate=!nick;b.setAttribute('aria-pressed',String(id===RPClerig.escolha()));b.onclick=()=>{RPClerig.escolher(id);pintarCura()};return b}))
  }
// @include recompra-vip.js
  // Poções: para vida e mana, a % que dispara e o tamanho.
  const pocoesEl=document.createElement('div');pocoesEl.className='pc';janela.append(pocoesEl,recompra.painel);
  function pintarPocoes(){
    const g=gestor(),blocos=[],qtd=Object.values(POCOES).flat().map(id=>id==='pocoes'?p.pots:(window.rupteryaRPG?.bag?.()||[]).filter(v=>v===id).length);
    const chave=JSON.stringify([p.id,p.level,g,qtd]);if(pocoesEl.dataset.k===chave)return;pocoesEl.dataset.k=chave;
    for(const [t,rotulo] of [['vida','Poção de vida'],['mana','Poção de mana']]){
      const c=g[t],box=document.createElement('div');box.className='pc-'+t;
      const h=document.createElement('h5');h.textContent=rotulo;
      const linha=document.createElement('div');linha.className='qt';
      const txt=document.createElement('span');txt.textContent=c.pct?'Beber abaixo de':'Desligada';
      const m=document.createElement('button'),n=document.createElement('b'),x=document.createElement('button');
      m.type=x.type='button';m.textContent='−';x.textContent='+';m.setAttribute('aria-label','Menos');x.setAttribute('aria-label','Mais');
      n.textContent=c.pct?c.pct+'% '+(t==='vida'?'de vida':'de mana'):'—';n.setAttribute('aria-live','polite');
      m.disabled=c.pct<=0;x.disabled=c.pct>=90;
      m.onclick=()=>{escolher({[t+'Pct']:c.pct-5});pintarPocoes()};x.onclick=()=>{escolher({[t+'Pct']:c.pct+5});pintarPocoes()};
      linha.append(txt,m,n,x);
      const tam=document.createElement('div');tam.className='tm';
      TAMANHOS.forEach((nome,k)=>{
        const b=document.createElement('button');b.type='button';b.textContent=nome;b.setAttribute('aria-pressed',String(c.tam===k));
        if(k){const id=POCOES[t][k-1],lv=fichaPocao(id)?.level||1;if(lv>p.level){b.disabled=true;b.title='Nível '+lv}else b.title=(id==='pocoes'?p.pots:(window.rupteryaRPG?.bag?.()||[]).filter(v=>v===id).length)+' na mochila'}
        else b.title='A maior que o seu nível deixa usar';
        b.onclick=()=>{escolher({[t+'Tam']:k});window.RPConsumiveis?.doBot(t);pintarPocoes()};tam.append(b)
      });
      box.append(h,linha,tam);blocos.push(box)
    }
    const nota=document.createElement('small');nota.className='pc-nota';nota.textContent=RPPocao.config()?'Vale também para a tecla H. A escolhida vai para o atalho. Se acabar, usa a que tiver. Se apanhar muito, bebe antes.':'Vale também para a tecla H. A poção escolhida vai para o atalho, com quantas restam. Se acabar, usa a que tiver.';
    pocoesEl.replaceChildren(...blocos,nota)
  }
  // O que pegar, item por item, só VIP (filtro-caca.js). Depois, vender na caçada: a escolha e o que já foi vendido (venda-caca.js).
  if(window.RPFiltro)pocoesEl.before(RPFiltro.painel());
  if(window.RPVendaCaca)pocoesEl.before(RPVendaCaca.painel());
  // Farm offline: se já dá para sair do jogo, a estamina e quanto duram as poções (offline.js, que é carregado depois).
  let offlineEl=null;
  function pintarEstilo(){
    if(!p)return;const e=estilo();
    setTxt(btnEstilo,'Farm: '+e.nome+(e.tipo==='kite'||e.tipo==='box'?' '+e.juntar:'')+' (Y)');
    if(janela.hidden)return;
    pintarPocoes();recompra.pinta();pintarAlvo();pintarCura();window.RPFiltro?.pinta();window.RPVendaCaca?.pinta();if(!offlineEl&&window.RPOffline){offlineEl=RPOffline.painel();opcoesEl.previousElementSibling.before(offlineEl)}window.RPOffline?.pinta();
    const chave=p.id+e.tipo;if(opcoesEl.dataset.k!==chave){opcoesEl.dataset.k=chave;opcoesEl.replaceChildren(...Object.entries(e.opcoes).map(([tipo,[nome,texto]])=>{
      const b=document.createElement('button'),t=document.createElement('strong'),d=document.createElement('small');b.type='button';t.textContent=nome;d.textContent=texto;b.append(t,d);
      b.setAttribute('aria-pressed',String(tipo===e.tipo));b.onclick=()=>{escolher({tipo});pintarEstilo()};return b}))}
    janela.querySelector('.qt').hidden=!(e.tipo==='kite'||e.tipo==='box');setTxt(numero,e.juntar+(e.juntar>1?' monstros':' monstro'));
    menos.disabled=e.juntar<=1;mais.disabled=e.juntar>=MAX_JUNTAR
  }
  function abrirEstilo(v){if(v&&!p)return;janela.hidden=!v;btnEstilo.setAttribute('aria-expanded',String(v));pintarEstilo()}
  btnEstilo.onclick=e=>{e.currentTarget.blur();abrirEstilo(janela.hidden)};fechar.onclick=()=>abrirEstilo(false);
  menos.onclick=()=>{escolher({juntar:estilo().juntar-1});pintarEstilo()};mais.onclick=()=>{escolher({juntar:estilo().juntar+1});pintarEstilo()};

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
<div class="rw"><span>Espólio (valor de venda)</span><b class="y" data-k="espolio"></b></div>
<div class="rw"><span>Vendido pelo Auto farm</span><b class="y" data-k="vendido"></b></div>
<div class="rw"><span>Gasto com poções</span><b data-k="gasto"></b></div>
<div class="rw"><span>Lucro</span><b class="g" data-k="lucro"></b></div>
<div class="rw"><span>Lucro por hora</span><b class="g" data-k="lucroh"></b></div>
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
    {const lucro=S.gold+S.espolio-S.gastoPocoes;setTxt(campos.espolio,fmtN(S.espolio));setTxt(campos.vendido,fmtN(window.RPVendaCaca?.vendido().v||0));setTxt(campos.gasto,fmtN(S.gastoPocoes));setTxt(campos.lucro,(lucro<0?'−':'')+fmtN(Math.abs(lucro)));setTxt(campos.lucroh,S.tempo>=10?(lucro<0?'−':'')+fmtN(Math.abs(lucro)/S.tempo*3600):'-')}
    setTxt(campos.abates, fmtN(S.abates));
    setTxt(campos.abatesh, porHora(S.abates));
    setTxt(campos.dano, fmtVida(S.danoCausado));
    setTxt(campos.dps, S.tempo >= 1 ? fmtVida(S.danoCausado / S.tempo) : "-");
    setTxt(campos.maior, S.maiorGolpe ? fmtVida(S.maiorGolpe) + " · " + S.maiorGolpeEm : "-");
    setTxt(campos.recebido, fmtVida(S.danoRecebido));
    setTxt(campos.cura, fmtVida(S.cura));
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
    setTxt(meter.querySelector('header b'),HuntRules.pvp()&&!huntArea()?.room?(F.on?'FARM PvP':'HUNT PvP'):F.on?'FARM '+(huntArea()?(F.turn+1)+'/'+(huntArea()?.areas?.length||4)+'':''):'HUNT');setTxt(line,S.abates+' abates');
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
    btnFarm.setAttribute("aria-pressed", String(F.on));pintarEstilo();
    badge.hidden = !F.on;
    if (!F.on) F.tempoAtivo = 0;
    const st = badge.querySelector("small");
    setTxt(st, F.on && F.status ? "· " + F.status : "");
    pintarPainel();
  }
  pintar();
  setInterval(pintar, 250);
  setInterval(()=>{
    const zona=F.on&&huntArea(),cacando=!!zona&&!zona.room;
    window.RPVendaCaca?.tique(cacando);recompra.tique(!!huntArea()&&!huntArea().room) // com a opção ligada, compra também com o Auto farm parado
  },1000);
  setInterval(()=>window.RPOffline?.tique(!!huntArea()&&!huntArea().room),1000);

  function abrirPainel(abrir) {
    painel.hidden = !abrir;
    btnHunt.setAttribute("aria-expanded", String(abrir));
    btnHunt.classList.toggle("on", abrir);
    pintarPainel();
  }
  btnFarm.onclick = (e) => {
    e.currentTarget.blur();
    toggleFarm();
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
    const k = e.key?.toLowerCase();
    if (k==="t") {
      e.preventDefault();
      toggleFarm();
    } else if (k === "y") {
      e.preventDefault();
      abrirEstilo(janela.hidden);
    } else if (k === "j") {
      e.preventDefault();
      abrirPainel(painel.hidden);
    }
  });

  // atalhos no quadro de controles
  const ctrl = document.querySelector(".controls");
  if (ctrl) {
    for (const [k, t] of [
      ["T","auto farm"],
      ["Y","estilo de caça"],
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
    // Recompensa confirmada pelo servidor, inclusive a série de abates.
    shared(m,r){
      S.abates++;S.raw+=r.raw;S.xp+=r.xp;S.gold+=r.ouro+(r.troca||0);S.niveis+=r.niveis;
      for(const id of [...(r.itens||[]),...(r.depot||[])])S.espolio+=Armory.book.get(id)?.sellGold||0;
      S.porMonstro[m.cfg.name]=(S.porMonstro[m.cfg.name]||0)+1;
      S.chain=r.serie;S.best=Math.max(S.best,r.serie);S.until=worldTime+8;S.chainRegion=regionOf(p)
    },
    versao: "hunt-3",reward,
    sessao: () => JSON.parse(JSON.stringify(S)),
    farm: () => ({ on: F.on, status: F.status, anchor: F.anchor, region: F.region, fase: F.fase }),sozinho:()=>F.on&&!F.andandoManual,estilo:()=>estilo(),escolher,
    ligar: farmOn,
    desligar: () => farmOff(null),
  };
})();
