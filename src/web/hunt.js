/* Rupterya · Auto farm e Analisador de hunt (estilo Tibia)
 * Arquivo próprio, carregado depois do jogo, dos efeitos (vfx-poly.js) e da mochila (inventory.js).
 * Não muda dano, XP, gold nem recargas: só aperta os mesmos botões que o jogador apertaria e anota os números.
 *
 * Auto farm (botão ou tecla F)
 * - Caça a partir do ponto onde foi ligado (raio de 9 SQM). Se você andar com o teclado ou com o mouse,
 *   ele espera você parar e passa a caçar a partir do novo lugar.
 * - Escolhe o monstro mais perto (quem está te atacando vem primeiro), anda até ele, usa o ataque básico
 *   e as habilidades Q, E e R quando têm mana, recarga e alvo; toma poção abaixo de 40% de vida.
 * - Desliga sozinho se você morrer, trocar de classe ou atravessar um portal.
 *
 * Analisador de hunt (botão ou tecla J)
 * - Tempo de hunt, XP e XP/h, gold e gold/h, abates por monstro, dano causado e recebido, cura, poções,
 *   níveis, mortes, maior golpe e previsão do próximo nível. "Zerar" começa uma sessão nova.
 */
(function () {
  "use strict";
  if (typeof update !== "function" || typeof damageMob !== "function" || typeof pathfind !== "function") return;

  const LEASH = 9; // SQMs em volta do ponto de caça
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
      tempoFarm: 0,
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
      S.xp += m.cfg.xp;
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
    proxPocao: 0,
    proxBusca: 0,
    status: "",
    voltando: false,
  };

  function regiao() {
    return regionOf(p);
  }
  function setAnchor() {
    F.anchor = { gx: p.gx, gy: p.gy };
    F.region = regiao();
  }
  function farmOn() {
    if (!ready || !p || p.dead) return;
    F.on = true;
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

  function podeCacar(m, raio) {
    if (!m || m.dead || m.passive || regionOf(m) !== F.region) return false;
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

  // usa as habilidades do mesmo jeito que as teclas Q, E e R
  function usarHabilidades(m) {
    if (worldTime < F.proxSkill || !m || m.dead) return;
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
          if (d <= 6 && (vizinhos(m, 2) >= 2 || m.hp > baseDamage() * 2)) k = "r";
        } else if (d <= 2 && (vizinhos(p, 3) >= 2 || m.hp > baseDamage() * 2.2)) k = "r";
      }
      if (!k && pronta("e")) {
        const atacando = monsters.some((v) => !v.dead && !v.passive && v.aggro && tileDistance(v, p) <= 2);
        if ((c.type === "tank" || c.id === "glad") && p.guard <= worldTime && (atacando || (c.id === "pal" && p.hp < p.maxhp * 0.7))) k = "e";
        else if (c.id === "hammer" && p.boost <= worldTime && d <= 2) k = "e";
        else if (c.id === "lance" && d >= 3 && d <= 4) k = "e";
        else if (c.type === "ranged" && d <= 1 && m.aggro) k = "e";
      }
      if (!k && pronta("q") && p.mp - CUSTO.q >= reservaR) {
        if (c.type === "aoe") {
          if (d <= 2) k = "q";
        } else if (d <= (c.type === "ranged" ? alcance + 1 : alcance)) k = "q";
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

  function pensar(dt) {
    if (!F.on || !p) return;
    if (p.dead) return farmOff("Auto farm desligado: você morreu");
    if (regiao() !== F.region) return farmOff("Auto farm desligado: você mudou de região");
    F.tempoAtivo = (F.tempoAtivo || 0) + dt;
    S.tempoFarm += dt;

    // cura
    if (p.hp < p.maxhp * 0.4 && p.pots > 0 && worldTime >= F.proxPocao) {
      F.proxPocao = worldTime + 1;
      potion();
    }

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

    // alvo
    if (!podeCacar(target)) {
      if (worldTime >= F.proxBusca) {
        F.proxBusca = worldTime + 0.2;
        let m = escolherAlvo();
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
    if (d < F.progresso.dist || d <= rangeSQM(p.c) || p.step) F.progresso = { alvo: target, dist: Math.min(d, F.progresso.dist), em: worldTime };
    else if (worldTime - F.progresso.em > 2.5) {
      F.bloqueados.set(target.uid, worldTime + 10);
      target = null;
      auto = false;
      path = [];
      return;
    }

    F.status = "Caçando " + target.cfg.name;
    usarHabilidades(target);
  }

  const _update = update;
  update = function (dt) {
    medirCura(() => _update(dt)); // regeneração natural
    if (!p) return;
    S.tempo += dt;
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
  btnFarm.title = "Ataca e anda até os monstros sozinho (tecla F)";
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
    setTxt(campos.xph, porHora(S.xp));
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
    setTxt(farmEl, F.on ? "Auto farm: ligado há " + fmtT(F.tempoAtivo || 0) + " · " + (F.status || "") : "Auto farm: desligado (tecla F)");
  }

  function pintar() {
    btnFarm.textContent = F.on ? "Auto farm: ON (F)" : "Auto farm: OFF (F)";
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

  // arrastar o painel pelo título
  const head = painel.querySelector("#rp-hunt-head");
  head.addEventListener("pointerdown", (e) => {
    if (e.target.closest("button")) return;
    const r = painel.getBoundingClientRect(),
      ox = e.clientX - r.left,
      oy = e.clientY - r.top;
    head.setPointerCapture(e.pointerId);
    const mover = (ev) => {
      painel.style.left = Math.max(0, Math.min(innerWidth - 60, ev.clientX - ox)) + "px";
      painel.style.top = Math.max(0, Math.min(innerHeight - 30, ev.clientY - oy)) + "px";
    };
    const soltar = () => {
      head.removeEventListener("pointermove", mover);
      head.removeEventListener("pointerup", soltar);
    };
    head.addEventListener("pointermove", mover);
    head.addEventListener("pointerup", soltar);
  });

  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    if (k === "f") {
      e.preventDefault();
      toggleFarm();
    } else if (k === "j") {
      e.preventDefault();
      abrirPainel(painel.hidden);
    }
  });

  // atalhos no quadro de controles
  const ctrl = document.querySelector(".controls");
  if (ctrl) {
    for (const [k, t] of [
      ["F", "auto farm"],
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
    versao: "hunt-2",
    sessao: () => JSON.parse(JSON.stringify(S)),
    farm: () => ({ on: F.on, status: F.status, anchor: F.anchor, region: F.region }),
    ligar: farmOn,
    desligar: () => farmOff(null),
  };
})();
