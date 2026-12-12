// Efeitos das habilidades do Vampiro e do Necromante.
// Vampiro (hemomante): sangue fosco e molhado, sem brilho nenhum. Lança torcida com gotas em volta, sigilo de sangue
// que se desenha no chão e espinhos que rompem da poça.
// Necromante: almas verde-menta e roxo profano, com brilho. Orbe com cauda e lascas em órbita, ritual de invocação
// com almas subindo em espiral, fendas que correm pelo chão até onde cada esqueleto nasce e chamas na borda do
// círculo da maldição.
export function criarTrevas(THREE, cena, FX) {
  const rnd = (a, b) => a + Math.random() * (b - a);
  const efeitos = [];
  function efeito(dur, tick, fim) { const e = {t:0, dur, tick, fim}; efeitos.push(e); tick(0, 0, e); return e; }
  function cancelar(e) { if (e) e.fora = true; }
  function atualizar(dt) {
    for (let i = efeitos.length - 1; i >= 0; i--) {
      const e = efeitos[i]; e.t += dt; const u = Math.min(1, e.t / e.dur);
      if (!e.fora) e.tick(u, dt, e);
      if (u >= 1 || e.fora) { e.fim?.(); efeitos.splice(i, 1); }
    }
  }
  function limpar() { for (const e of efeitos) e.fim?.(); efeitos.length = 0; }
  const tirar = o => { cena.remove(o); o.traverse(x => { if (x.userData.proprio) { x.geometry?.dispose(); x.material?.dispose(); } }); };
  const proprio = m => { m.userData.proprio = true; return m; };

  // ------------------------------------------------------------------ materiais e formas
  const sangue = new THREE.MeshStandardMaterial({color:'#8a0d16', roughness:.28, metalness:0, flatShading:true});
  const sangueEscuro = new THREE.MeshStandardMaterial({color:'#4f060b', roughness:.4, metalness:0, flatShading:true});
  const chaoSangue = () => new THREE.MeshBasicMaterial({color:'#4a060b', transparent:true, opacity:0, depthWrite:false});
  const luz = (cor, k) => new THREE.MeshBasicMaterial({color:new THREE.Color(cor).multiplyScalar(k), toneMapped:false});
  const necro = luz('#7dffcf', 1.8), necroMiolo = new THREE.MeshBasicMaterial({color:'#0c3a30'}), roxo = luz('#c26aff', 1.6);
  const cauda = new THREE.MeshBasicMaterial({color:new THREE.Color('#7dffcf').multiplyScalar(1.3), transparent:true, opacity:.5, depthWrite:false, blending:THREE.AdditiveBlending, toneMapped:false});
  const geoPonta = new THREE.ConeGeometry(.115, 1.05, 6).rotateX(Math.PI / 2).translate(0, 0, .25);
  const geoCabo = new THREE.ConeGeometry(.115, .42, 6).rotateX(-Math.PI / 2).translate(0, 0, -.48);
  const geoGota = new THREE.OctahedronGeometry(.055, 0);
  const geoOrbe = new THREE.IcosahedronGeometry(.17, 0), geoMiolo = new THREE.IcosahedronGeometry(.1, 0), geoLasca = new THREE.TetrahedronGeometry(.07, 0);
  const geoCauda = new THREE.ConeGeometry(.15, .95, 6, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -.55);
  const geoEspinho = new THREE.ConeGeometry(1, 1, 5).translate(0, .5, 0);

  // ------------------------------------------------------------------ projéteis
  // lança de sangue: ponta facetada, cabo curto e três gotas girando em volta
  function lanca() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geoPonta, sangue), new THREE.Mesh(geoCabo, sangueEscuro));
    const gotas = new THREE.Group();
    for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(geoGota, sangue); const a = k / 3 * Math.PI * 2; m.position.set(Math.cos(a) * .2, Math.sin(a) * .2, -.1 - k * .14); gotas.add(m); }
    g.add(gotas); g.userData.gira = gotas; g.userData.t = 0;
    return g;
  }
  // orbe do necromante: miolo escuro dentro do cristal aceso, três lascas em órbita e uma cauda de luz
  function orbe() {
    const g = new THREE.Group(), nucleo = new THREE.Group();
    nucleo.add(new THREE.Mesh(geoOrbe, necro), new THREE.Mesh(geoMiolo, necroMiolo));
    const lascas = new THREE.Group();
    for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(geoLasca, k === 1 ? roxo : necro); m.userData.a = k / 3 * Math.PI * 2; lascas.add(m); }
    const c = new THREE.Mesh(geoCauda, cauda); c.renderOrder = 7;
    g.add(nucleo, lascas, c); Object.assign(g.userData, {nucleo, lascas, cauda:c, t:0, anel:0});
    return g;
  }
  // chamado a cada quadro para cada projétil no ar (r = {m, p, v, sangue})
  function voo(r, dt, semTela) {
    const m = r.m, ud = m.userData; ud.t += dt;
    if (r.sangue) {
      ud.gira.rotation.z += dt * 11;
      if (!semTela) FX.emitir('solido', {x:r.p.x - r.v.x * .05, y:r.p.y, z:r.p.z - r.v.z * .05, vy:rnd(-.2, .1), g:1.5, vida:rnd(.2, .32), s0:rnd(.12, .17), s1:.02, forma:'dot', pal:'sangue', u0:0, u1:.8});
    } else {
      ud.nucleo.rotation.x += dt * 7; ud.nucleo.rotation.y += dt * 9;
      ud.lascas.children.forEach((l, k) => { const a = l.userData.a + ud.t * (5 + k); l.position.set(Math.cos(a) * .3, Math.sin(a) * .3 * (k === 1 ? .5 : 1), Math.sin(a + k) * .12); l.rotation.set(a, a * 1.3, 0); });
      const p = .85 + .25 * Math.sin(ud.t * 30); ud.cauda.scale.set(p, p, .8 + .35 * Math.sin(ud.t * 19));
      if (!semTela && ud.t > ud.anel) { ud.anel = ud.t + .1; FX.emitir('brilho', {x:r.p.x, y:r.p.y, z:r.p.z, vida:.36, s0:.14, s1:.62, forma:'ring', pal:'necro', u0:.25, u1:.9, a:.7, modo:'some', chao:false}); }
    }
  }
  function disparo(o, dir, ehSangue) {
    if (ehSangue) { // anel de sangue que abre em volta da mão
      const m = proprio(new THREE.Mesh(new THREE.TorusGeometry(.2, .035, 5, 14), sangue.clone())); m.material.transparent = true;
      m.position.copy(o); m.lookAt(o.x + dir.x, o.y, o.z + dir.z); cena.add(m);
      efeito(.28, u => { m.scale.setScalar(.5 + 2.2 * (1 - (1 - u) ** 2)); m.material.opacity = 1 - u; }, () => tirar(m));
    } else {
      FX.estrelas(o, 'necro', 4, .3, .4, .3);
      FX.emitir('brilho', {x:o.x, y:o.y, z:o.z, vida:.3, s0:.2, s1:1.1, forma:'ring', pal:'maldicao', u0:.2, u1:.9, a:.8, modo:'some', chao:false});
    }
  }
  function estouro(p, v, ehSangue, k = 1) {
    if (ehSangue) coroa(new THREE.Vector3(p.x, 0, p.z), .5 * k, 6, .5);
    else {
      FX.onda(new THREE.Vector3(p.x, 0, p.z), 1.15 * k, 'necro', .4, .3);
      for (let i = 0; i < 4; i++) FX.emitir('brilho', {x:p.x + rnd(-.15, .15), y:p.y, z:p.z + rnd(-.15, .15), vy:rnd(3, 5.2), arr:1.6, vida:rnd(.4, .65), s0:rnd(.3, .42), s1:.05,
        forma:'streak', estica:8, orienta:true, pal:'necro', u0:.1, u1:.9, modo:'some', chao:false});
      for (let i = 0; i < 3; i++) FX.emitir('solido', {x:p.x + rnd(-.2, .2), y:p.y + rnd(-.1, .2), z:p.z + rnd(-.2, .2), vy:rnd(.4, .9), vida:rnd(.5, .8), s0:.22, s1:rnd(.6, .85), pal:'sombra', a:.7, chao:false});
    }
  }

  // ------------------------------------------------------------------ Vampiro: Sangria
  // espinhos de sangue que rompem do chão, param um instante e afundam (n espinhos num raio)
  function coroa(p, raio, n, alt, centro = false) {
    const g = new THREE.Group(); g.position.copy(p); cena.add(g);
    const pecas = [];
    const novo = (x, z, h, larg, tombo, rumo, atraso) => {
      const m = new THREE.Mesh(geoEspinho, Math.random() < .35 ? sangueEscuro : sangue), eixo = new THREE.Group();
      eixo.position.set(x, 0, z); eixo.rotation.y = rumo; m.rotation.z = -tombo; eixo.add(m); g.add(eixo);
      pecas.push({m, h, larg, atraso});
    };
    if (centro) novo(0, 0, alt * 1.35, raio * .1, 0, 0, 0);
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2 + rnd(-.25, .25), d = raio * (centro ? rnd(.38, .9) : rnd(.55, 1));
      novo(Math.cos(a) * d, Math.sin(a) * d, alt * rnd(.55, 1.1), raio * rnd(.045, .085), rnd(.12, .5), -a, rnd(0, .14));
    }
    const dur = centro ? .9 : .55;
    efeito(dur, (u, dt, e) => {
      for (const q of pecas) {
        const t = e.t - q.atraso, sobe = Math.max(0, Math.min(1, t / .11)), desce = Math.max(0, Math.min(1, (e.t - dur + .32) / .32));
        const k = (sobe < 1 ? 1.18 * (1 - (1 - sobe) ** 2) : 1 + .18 * Math.max(0, 1 - (t - .11) / .1)) * (1 - desce * desce);
        q.m.scale.set(q.larg, Math.max(.001, q.h * k), q.larg); q.m.visible = t > 0;
      }
    }, () => tirar(g));
  }
  // sigilo no chão durante o aviso: anel, triângulo girando ao contrário, gotas subindo e uma veia que vem do vampiro
  function sigilo(centro, raio, dur, origem) {
    const g = new THREE.Group(); g.position.set(centro.x, .07, centro.z); cena.add(g);
    const anel = proprio(new THREE.Mesh(new THREE.RingGeometry(raio * .88, raio, 40).rotateX(-Math.PI / 2), chaoSangue()));
    const tri = proprio(new THREE.Mesh(new THREE.RingGeometry(raio * .58, raio * .68, 3).rotateX(-Math.PI / 2), chaoSangue()));
    const tri2 = proprio(new THREE.Mesh(new THREE.RingGeometry(raio * .58, raio * .68, 3).rotateX(-Math.PI / 2), chaoSangue())); tri2.rotation.y = Math.PI;
    for (const m of [anel, tri, tri2]) { m.renderOrder = 3; g.add(m); }
    // veia: manchas que avançam do vampiro até a borda do sigilo
    const veia = [], dx = centro.x - origem.x, dz = centro.z - origem.z, dist = Math.hypot(dx, dz), passos = Math.max(0, Math.floor((dist - raio) / .32));
    for (let k = 1; k <= passos; k++) {
      const f = k * .32 / dist, lado = rnd(-.1, .1);
      const m = proprio(new THREE.Mesh(new THREE.CircleGeometry(rnd(.07, .14), 7).rotateX(-Math.PI / 2), chaoSangue()));
      m.position.set(origem.x + dx * f - dz / dist * lado - centro.x, -.01, origem.z + dz * f + dx / dist * lado - centro.z); m.renderOrder = 3; g.add(m); veia.push(m);
    }
    return efeito(dur + .5, (u, dt, e) => {
      const k = Math.min(1, e.t / dur), sai = e.t > dur ? Math.max(0, 1 - (e.t - dur) / .5) : 1;
      anel.material.opacity = (.35 + .5 * k) * sai; tri.material.opacity = tri2.material.opacity = .75 * k * sai;
      tri.rotation.y = -e.t * 1.6; tri2.rotation.y = Math.PI + e.t * 1.1;
      veia.forEach((m, i) => { m.material.opacity = (k * 2.2 * passos > i ? .85 : 0) * sai; });
      if (e.t < dur) for (let i = 0; i < 2; i++) { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * raio * .9;
        FX.emitir('solido', {x:centro.x + Math.cos(a) * d, y:.08, z:centro.z + Math.sin(a) * d, vy:rnd(.5, 1.3) * (1 + k), g:-1.2, vida:rnd(.35, .6), s0:rnd(.07, .12), s1:.02, forma:'dot', pal:'sangue', u0:0, u1:.7, chao:false}); }
    }, () => tirar(g));
  }
  function espinhos(p, raio) {
    const c = new THREE.Vector3(p.x, 0, p.z);
    coroa(c, raio * .95, 13, 1.3, true);
    FX.detritos(c, 18, 'sangue', 1.35); FX.poeira(c, 10, raio * .6, 'sangueNevoa', .9);
    const m = proprio(new THREE.Mesh(new THREE.RingGeometry(.82, 1, 36).rotateX(-Math.PI / 2), chaoSangue())); m.position.set(c.x, .075, c.z); m.renderOrder = 3; cena.add(m);
    efeito(.4, u => { m.scale.setScalar(raio * (.4 + 1.1 * (1 - (1 - u) ** 2))); m.material.opacity = .8 * (1 - u); }, () => tirar(m));
  }

  // ------------------------------------------------------------------ Necromante: invocação e maldição
  // ritual em volta do necromante enquanto ele invoca: dois círculos girando ao contrário e almas subindo em espiral
  function ritual(p, dur, raio) {
    const c = new THREE.Vector3(p.x, 0, p.z);
    FX.circulo(c, raio * 1.25, 'maldicao', dur + .35, -1.3, 1, 'profano'); FX.circulo(c, raio * .7, 'necro', dur + .35, 2.2, .85);
    return efeito(dur, (u, dt, e) => {
      for (let i = 0; i < 2; i++) {
        const a = e.t * 5 + i * Math.PI + rnd(-.2, .2), d = raio * (1.15 - .75 * u);
        FX.emitir('brilho', {x:c.x + Math.cos(a) * d, y:.15, z:c.z + Math.sin(a) * d, vx:-Math.sin(a) * 2.2 - Math.cos(a) * 1.2, vy:rnd(1.6, 2.6) + u * 1.5, vz:Math.cos(a) * 2.2 - Math.sin(a) * 1.2,
          arr:1.2, vida:rnd(.5, .8), s0:rnd(.22, .32), s1:.04, forma:'streak', estica:6, orienta:true, pal:i ? 'maldicao' : 'necro', u0:.15, u1:.95, modo:'some', chao:false});
      }
    });
  }
  function fimRitual(p) {
    const c = new THREE.Vector3(p.x, 0, p.z);
    FX.coluna(c, .75, 4.6, 'maldicao', .7); FX.onda(c, 3.2, 'maldicao', .55, .25); FX.clarao(c.clone().setY(1.6), 2.4, 'maldicao', .22);
  }
  // onde cada esqueleto nasce: uma fenda verde corre do necromante até o lugar, e ali sobe a coluna de almas
  function surgir(p, de) {
    const dx = p.x - de.x, dz = p.z - de.z, dist = Math.hypot(dx, dz) || 1, n = Math.max(3, Math.round(dist / .32)), pos = [], idx = [];
    for (let k = 0; k <= n; k++) {
      const f = k / n, lado = k === 0 || k === n ? 0 : rnd(-.16, .16), larg = .05 + .05 * Math.sin(f * Math.PI);
      const x = de.x + dx * f - dz / dist * lado, z = de.z + dz * f + dx / dist * lado;
      pos.push(x - dz / dist * larg, .06, z + dx / dist * larg, x + dz / dist * larg, .06, z - dx / dist * larg);
      if (k < n) { const b = k * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
    const mat = new THREE.MeshBasicMaterial({color:new THREE.Color('#7dffcf').multiplyScalar(1.7), transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, toneMapped:false, side:THREE.DoubleSide});
    const fenda = proprio(new THREE.Mesh(geo, mat)); fenda.renderOrder = 4; fenda.frustumCulled = false; cena.add(fenda);
    let nasceu = false;
    efeito(.95, (u, dt, e) => {
      const corre = Math.min(1, e.t / .22); geo.setDrawRange(0, Math.ceil(n * corre) * 6); mat.opacity = e.t < .3 ? 1 : Math.max(0, 1 - (e.t - .3) / .65);
      if (!nasceu && corre >= 1) { nasceu = true;
        FX.coluna(p, .6, 3.8, 'necro', .85); FX.circulo(p, 1.05, 'maldicao', 1.1, 1.8, 1, 'profano'); FX.onda(p, 1.5, 'necro', .45, .3);
        FX.subir(p, 'necro', 10, .5, 'star', 2.1, .22); FX.detritos(p, 8, 'terra', .85); FX.clarao(new THREE.Vector3(p.x, .6, p.z), 1.6, 'necro', .2); }
    }, () => tirar(fenda));
  }
  // chama de alma nos pés do esqueleto invocado (chamar a cada quadro)
  function auraInvocado(p, dt) { if (Math.random() < dt * 7) FX.emitir('brilho', {x:p.x + rnd(-.22, .22), y:.08, z:p.z + rnd(-.22, .22), vy:rnd(.7, 1.3), vida:rnd(.45, .7), s0:rnd(.1, .16), s1:.02, forma:'dot', pal:'necro', u0:.2, u1:.9, a:.75, modo:'some'}); }
  // chamas de alma na borda do círculo: acendem uma a uma no aviso e ficam acesas enquanto a maldição dura
  function chamasBorda(p, raio, dur, acende) {
    const N = 8, fase = Math.random() * 6.283;
    return efeito(dur, (u, dt, e) => {
      const acesas = acende ? Math.ceil(N * Math.min(1, u * 1.15)) : N;
      for (let k = 0; k < acesas; k++) {
        if (Math.random() > dt * 14) continue;
        const a = fase + k / N * Math.PI * 2 + e.t * .25;
        FX.emitir('brilho', {x:p.x + Math.cos(a) * raio + rnd(-.05, .05), y:.1, z:p.z + Math.sin(a) * raio + rnd(-.05, .05), vy:rnd(1.1, 2), vida:rnd(.35, .6), s0:rnd(.2, .3), s1:.03,
          forma:Math.random() < .3 ? 'star' : 'puff', pal:'maldicao', u0:.1, u1:.95, a:.9, chao:false});
      }
    });
  }
  const maldicaoAviso = (p, raio, dur) => chamasBorda(p, raio, dur, true);
  function maldicaoAtiva(p, raio, dur) {
    FX.coluna(p, raio * .85, 4.2, 'maldicao', .6); FX.circulo(p, raio * .55, 'necro', dur, -.9, .7);
    return chamasBorda(p, raio, dur, false);
  }

  return {atualizar, limpar, cancelar, lanca, orbe, voo, disparo, estouro, sigilo, espinhos, ritual, fimRitual, surgir, auraInvocado, maldicaoAviso, maldicaoAtiva};
}
