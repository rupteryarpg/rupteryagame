/* Meteoros de fogo: VFX do buff do Mago (three.js r128 até r169).
   Modo imediato: a cada quadro chame vfx.inicio(), depois cada efeito ativo com o tempo atual (em segundos),
   e por fim vfx.fim(camera, renderer). Tudo é calculado a partir do tempo, então pausar, voltar ou acelerar
   funciona sem guardar estado.
     vfx.meteoros(t, centro, t0, orbe, tFim, aviso)  3 meteoros orbitando 'centro'. Nascem do 'orbe' em t0, piscam
                                                     nos últimos 'aviso' segundos e se afastam em tFim.
     vfx.ignicao(t, centro, orbe, t0)          anel de fogo no chão e faíscas no orbe quando o buff acende
     vfx.projetil(t, a, b, t0, t1, rocha)      bola de fogo de a (em t0) até b (em t1); rocha=true vira meteoro
     vfx.explosao(t, p, t0, forte)             impacto: clarão, fogo, faíscas, fumaça, estilhaços, onda e marca
   op.linear = true quando a cena passa por um EffectComposer com OutputPass (cores em espaço linear).
   op.escala: tamanho do mundo do seu jogo em relação a metros (personagem com escala 3 → escala: 3).
   op.brilho, op.anel, op.luzForca: força das partículas, dos anéis de choque e das luzes (1 = padrão). */
function criarVFX(THREE, cena, op) {
  op = op || {};
  const LIN = !!op.linear, HDR = op.hdr || 1, A = op.brilho || 1, AN = op.anel || 1, E = op.escala || 1;
  const raiz = new THREE.Group(); raiz.scale.setScalar(E); cena.add(raiz);      // efeitos pensados em metros
  const I = [0, 1, 2, 3, 4].map(() => new THREE.Vector3()), loc = (v, i) => I[i].copy(v).multiplyScalar(1 / E);
  const L = v => LIN ? Math.pow(v, 2.2) : v;
  const hash = (a, b) => { const x = Math.sin(a * 127.1 + (b || 0) * 311.7 + 0.5) * 43758.5453; return x - Math.floor(x); };
  const GRAD = [[0, 1, .96, .78], [.22, 1, .74, .28], [.5, 1, .44, .09], [.78, .86, .2, .04], [1, .55, .1, .03]];
  function grad(u, out) {
    u = Math.min(1, Math.max(0, u));
    for (let i = 1; i < GRAD.length; i++) if (u <= GRAD[i][0]) {
      const a = GRAD[i - 1], b = GRAD[i], f = (u - a[0]) / (b[0] - a[0]);
      out[0] = L(a[1] + (b[1] - a[1]) * f); out[1] = L(a[2] + (b[2] - a[2]) * f); out[2] = L(a[3] + (b[3] - a[3]) * f); return out;
    }
    return out;
  }
  const tex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.22, 'rgba(255,255,255,.9)');
    gr.addColorStop(.55, 'rgba(255,255,255,.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  })();
  // ---------------------------------------------------------------- partículas (um draw call por sistema)
  function sistema(max, aditivo) {
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(max * 3), cor = new Float32Array(max * 4), tam = new Float32Array(max);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('rgba', new THREE.BufferAttribute(cor, 4));
    geo.setAttribute('size', new THREE.BufferAttribute(tam, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: {map: {value: tex}, escala: {value: 600}},
      vertexShader: 'attribute float size; attribute vec4 rgba; varying vec4 vC; uniform float escala;\n' +
        'void main(){ vC = rgba; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * escala / max(0.1, -mv.z); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D map; varying vec4 vC;\nvoid main(){ vec4 t = texture2D(map, gl_PointCoord); gl_FragColor = vec4(vC.rgb, vC.a * t.a); }',
      transparent: true, depthWrite: false, blending: aditivo ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = aditivo ? 4 : 3; raiz.add(pts);
    return {pts, geo, mat, pos, cor, tam, n:0, max};
  }
  const F = sistema(op.maxFogo || 3200, true), S = sistema(op.maxFumaca || 700, false);
  function ponto(s, x, y, z, tam, r, g, b, a) {
    if (s.n >= s.max || a <= .004 || tam <= 0) return;
    const i = s.n++;
    s.pos[i * 3] = x; s.pos[i * 3 + 1] = y; s.pos[i * 3 + 2] = z;
    s.cor[i * 4] = r * HDR; s.cor[i * 4 + 1] = g * HDR; s.cor[i * 4 + 2] = b * HDR; s.cor[i * 4 + 3] = a; s.tam[i] = tam;
  }
  const C = [0, 0, 0];
  function fogo(x, y, z, tam, u, a) { grad(u, C); ponto(F, x, y, z, tam, C[0], C[1], C[2], a); }
  const FUMACA = [L(.16), L(.12), L(.1)];
  function fumaca(x, y, z, tam, a) { ponto(S, x, y, z, tam, FUMACA[0], FUMACA[1], FUMACA[2], a); }
  // ---------------------------------------------------------------- malhas reaproveitadas
  function rochaGeo(r, seed) {
    const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .76 + .44 * hash(Math.round(x * 997) + Math.round(y * 991) * 7 + Math.round(z * 983) * 13, seed);
      p.setXYZ(i, x * k, y * k * .88, z * k);
    }
    g.computeVertexNormals(); return g;
  }
  function lavaGeo(geo, seed) {
    const p = geo.attributes.position, out = [];
    for (let f = 0; f < p.count / 3; f++) {
      if (hash(f, seed + 3) > .26) continue;
      for (let v = 0; v < 3; v++) { const i = f * 3 + v; out.push(p.getX(i) * 1.025, p.getY(i) * 1.025, p.getZ(i) * 1.025); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3)); return g;
  }
  const matRocha = new THREE.MeshStandardMaterial({color:0x2c1b16, roughness:.95, metalness:0, flatShading:true});
  const matLava = new THREE.MeshBasicMaterial({color:0xff6a1a});
  if (LIN) matLava.color.setRGB(2.1, .42, .04);
  const matCasca = new THREE.MeshBasicMaterial({color:0xff6a10, transparent:true, opacity:.13, blending:THREE.AdditiveBlending, depthWrite:false});
  const matMiolo = new THREE.MeshBasicMaterial({color:0xffc46a, transparent:true, opacity:.1, blending:THREE.AdditiveBlending, depthWrite:false});
  const geoCasca = new THREE.IcosahedronGeometry(.2, 0), geoMiolo = new THREE.IcosahedronGeometry(.165, 0);
  function pool(criar) { const itens = []; return {itens, usados:0, pegar() { if (this.usados >= itens.length) itens.push(criar(itens.length)); const it = itens[this.usados++]; it.g.visible = true; return it; }}; }
  const meteoros = pool(i => {
    const g = new THREE.Group(), geo = rochaGeo(.17, i * 17 + 3);
    const r = new THREE.Mesh(geo, matRocha); r.castShadow = true;
    const l = new THREE.Mesh(lavaGeo(geo, i * 17 + 3), matLava);
    const c1 = new THREE.Mesh(geoCasca, matCasca), c2 = new THREE.Mesh(geoMiolo, matMiolo);
    g.add(r, l, c1, c2); g.visible = false; raiz.add(g); return {g, c1, c2};
  });
  const geosDetrito = [0, 1, 2, 3].map(i => rochaGeo(.07, 40 + i));
  const detritos = pool(i => {
    const g = new THREE.Group(), geo = geosDetrito[i % 4];
    const r = new THREE.Mesh(geo, matRocha); r.castShadow = true; g.add(r, new THREE.Mesh(lavaGeo(geo, 40 + i % 4), matLava));
    g.visible = false; raiz.add(g); return {g};
  });
  const geoAnel = new THREE.RingGeometry(.86, 1, 48); geoAnel.rotateX(-Math.PI / 2);
  const aneis = pool(() => {
    const m = new THREE.Mesh(geoAnel, new THREE.MeshBasicMaterial({color:0xff9a3a, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false}));
    m.renderOrder = 2; m.visible = false; raiz.add(m); return {g:m};
  });
  const geoDisco = new THREE.CircleGeometry(1, 28); geoDisco.rotateX(-Math.PI / 2);
  const marcas = pool(() => {
    const m = new THREE.Mesh(geoDisco, new THREE.MeshBasicMaterial({color:0x140c08, map:tex, transparent:true, depthWrite:false}));
    m.renderOrder = 1; m.visible = false; raiz.add(m); return {g:m};
  });
  const brilhos = pool(() => {
    const m = new THREE.Mesh(geoDisco, new THREE.MeshBasicMaterial({color:0xff7a1a, map:tex, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false}));
    m.renderOrder = 2; m.visible = false; raiz.add(m); return {g:m};
  });
  const luzes = [];
  for (let i = 0; i < (op.luzes || 5); i++) { const l = new THREE.PointLight(0xff7a1a, 0, 4.5 * E, 2); raiz.add(l); luzes.push(l); }
  let luzesUsadas = 0;
  function luz(p, intensidade, alcance) {
    if (luzesUsadas >= luzes.length) return;
    const l = luzes[luzesUsadas++]; l.position.copy(p); l.intensity = intensidade * (op.luzForca || 1); l.distance = (alcance || 4.5) * E;
  }
  // ---------------------------------------------------------------- trajetórias
  const V = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const NOS = [0, 2.094, 4.189], INC = .42, RAIO = op.raio || 1, ALT = op.altura || 1.15, W = op.giro || 2.6;
  function orbita(k, t, out) {
    const a = t * W + k * 2.0944, x = Math.cos(a) * RAIO, z = Math.sin(a) * RAIO;
    const y1 = -z * Math.sin(INC), z1 = z * Math.cos(INC), cn = Math.cos(NOS[k]), sn = Math.sin(NOS[k]);
    return out.set(x * cn + z1 * sn, ALT + y1, -x * sn + z1 * cn);
  }
  function posMeteoro(k, t, c, t0, orbe, tFim, out) {
    orbita(k, t, out);
    const u = Math.min(1, Math.max(0, (t - t0) / .7));
    if (u < 1) {
      const e = 1 - Math.pow(1 - u, 3), ox = orbe.x - c.x, oy = orbe.y - c.y, oz = orbe.z - c.z, sw = Math.sin(Math.PI * u) * .45;
      out.set(ox + (out.x - ox) * e + out.z * sw * .4, oy + (out.y - oy) * e + sw * .3, oz + (out.z - oz) * e - out.x * sw * .4);
    }
    if (tFim != null && t > tFim) { const v = Math.min(1, (t - tFim) / .45); out.x *= 1 + v * .9; out.z *= 1 + v * .9; out.y += v * .5; }
    return out.add(c);
  }
  function dirAleatoria(i, sal, out, cima) {
    const z = 2 * hash(i, sal) - 1, a = 6.2832 * hash(i, sal + 1), r = Math.sqrt(1 - z * z);
    out.set(r * Math.cos(a), z, r * Math.sin(a));
    if (cima) { out.y = Math.abs(out.y) * cima + (1 - cima) * out.y; out.normalize(); }
    return out;
  }
  function faiscas(t, emissor, taxa, vida, sal, tMin, tamanho) {
    const m0 = Math.ceil((t - vida) * taxa), m1 = Math.floor(t * taxa);
    for (let m = m0; m <= m1; m++) {
      const te = m / taxa; if (te < tMin) continue;
      const idade = t - te; if (idade < 0 || idade > vida) continue;
      emissor(te, V[3]);
      const r1 = hash(m, sal), r2 = hash(m, sal + 7), r3 = hash(m, sal + 13);
      const vx = (r1 - .5) * 1.6, vy = .4 + r2 * 1.2, vz = (r3 - .5) * 1.6;
      const u = idade / vida;
      fogo(V[3].x + vx * idade, V[3].y + vy * idade - 2.4 * idade * idade, V[3].z + vz * idade, (tamanho || .065) * (1 - u * .6), .12 + u * .55, (1 - u) * .95);
    }
  }
  // ---------------------------------------------------------------- API
  const api = {
    // luz pedida por outros efeitos (vale até o fim do quadro)
    luz(p, intensidade, alcance) { luz(loc(p, 4), intensidade, alcance); },
    inicio() {
      F.n = 0; S.n = 0; luzesUsadas = 0;
      for (const p of [meteoros, detritos, aneis, marcas, brilhos]) p.usados = 0;
    },
    meteoros(t, c, t0, orbe, tFim, aviso) {
      if (t < t0 || (tFim != null && tFim <= t0)) return;
      c = loc(c, 0); orbe = loc(orbe, 1);
      const sai = tFim != null && t > tFim ? Math.min(1, (t - tFim) / .45) : 0;
      if (sai >= 1) return;
      const pisca = aviso && tFim != null && tFim - t < aviso && tFim > t && Math.sin(t * 24) < -.25 ? .45 : 1;
      const nasce = Math.min(1, (t - t0) / .5) * pisca;
      const b = brilhos.pegar(); b.g.position.set(c.x, .03, c.z); b.g.scale.setScalar(1.55 + .08 * Math.sin(t * 5));
      b.g.material.opacity = (.28 + .06 * Math.sin(t * 9)) * nasce * (1 - sai);
      for (let k = 0; k < 3; k++) {
        const P = (tt, out) => posMeteoro(k, tt, c, t0, orbe, tFim, out);
        const p = P(t, V[0]), esc = (.35 + .65 * nasce) * (1 - sai);
        const m = meteoros.pegar();
        m.g.position.copy(p); m.g.rotation.set(t * 2.1 + k, t * 1.7 + k * 2, t * .9); m.g.scale.setScalar(esc);
        m.c1.scale.setScalar(1 + .14 * Math.sin(t * 23 + k * 3) + .07 * Math.sin(t * 37 + k)); m.c1.rotation.set(t * 5, t * 3, 0);
        m.c2.scale.setScalar(1 + .1 * Math.sin(t * 29 + k * 5)); m.c2.rotation.set(0, t * 6, t * 4);
        luz(p, 3.2 * esc, 4);
        fogo(p.x, p.y, p.z, .55 * esc, .38, .26 * A);
        fogo(p.x, p.y, p.z, .22 * esc, 0, .7 * A);
        for (let j = 1; j <= 36; j++) {
          const tj = t - j * .017; if (tj < t0) break;
          const q = P(tj, V[1]), u = j / 36, jt = (hash(j + k * 50, Math.floor(t * 60)) - .5) * .04;
          fogo(q.x + jt, q.y + jt, q.z - jt, (.27 * Math.pow(1 - u, .7) + .03) * esc, .06 + u * .9, .4 * A * Math.pow(1 - u, 1.15) * (1 - sai));
          if (j % 3 === 0) fogo(q.x, q.y, q.z, (.62 * Math.pow(1 - u, .8) + .06) * esc, .3 + u * .7, .07 * A * (1 - u) * (1 - sai));
        }
        for (let j = 8; j < 46; j += 4) {
          const tj = t - j * .017; if (tj < t0) break;
          const q = P(tj, V[1]), idade = t - tj;
          fumaca(q.x, q.y + idade * .35, q.z, .14 + idade * .6, .16 * (1 - j / 46) * (1 - sai));
        }
        faiscas(t, (te, out) => P(te, out), 28, .55, 11 + k * 31, t0, .065);
      }
    },
    ignicao(t, c, orbe, t0) {
      const age = t - t0; if (age < 0 || age > 1.3) return;
      c = loc(c, 0); orbe = loc(orbe, 1);
      if (age < .65) {
        const a = aneis.pegar(), u = age / .65; a.g.position.set(c.x, .05, c.z); a.g.scale.setScalar(.4 + 2.4 * (1 - Math.pow(1 - u, 3)));
        a.g.material.opacity = .9 * AN * (1 - u);
      }
      if (age < .35) { fogo(orbe.x, orbe.y, orbe.z, .9 * (1 - age / .35) + .25, .05, .6 * A); luz(orbe, 7 * (1 - age / .35), 6); }
      for (let i = 0; i < 40; i++) {
        const vida = .7 + .4 * hash(i, 91); if (age > vida) continue;
        dirAleatoria(i, 92, V[2], .6); const sp = 2.2 + 2.6 * hash(i, 93), u = age / vida;
        fogo(orbe.x + V[2].x * sp * age, orbe.y + V[2].y * sp * age - 4.9 * age * age, orbe.z + V[2].z * sp * age, .08 * (1 - u * .5), .1 + u * .6, 1 - u);
      }
    },
    projetil(t, a, b, t0, t1, rocha) {
      if (t < t0 || t > t1) return;
      a = loc(a, 2); b = loc(b, 3);
      const d = a.distanceTo(b), esc = rocha ? 1.35 : .8;
      const P = (tt, out) => { const u = (tt - t0) / (t1 - t0); out.lerpVectors(a, b, u); out.y += Math.sin(Math.PI * u) * .22 * d / 6; return out; };
      const p = P(t, V[0]);
      if (rocha) { const m = meteoros.pegar(); m.g.position.copy(p); m.g.rotation.set(t * 9, t * 7, 0); m.g.scale.setScalar(esc); m.c1.scale.setScalar(1.1 + .15 * Math.sin(t * 31)); }
      luz(p, rocha ? 4 : 3, 5);
      fogo(p.x, p.y, p.z, (rocha ? .62 : .5), .32, .3 * A);
      fogo(p.x, p.y, p.z, (rocha ? .27 : .24), 0, .8 * A);
      const n = rocha ? 42 : 30;
      for (let j = 1; j <= n; j++) {
        const tj = t - j * .012; if (tj < t0) break;
        const q = P(tj, V[1]), u = j / n, jt = (hash(j, Math.floor(t * 60)) - .5) * .05;
        fogo(q.x + jt, q.y - jt, q.z + jt, (.31 * Math.pow(1 - u, .65) + .04) * esc, .05 + u * .92, .4 * A * Math.pow(1 - u, 1.1));
      }
      if (rocha) for (let j = 6; j < 60; j += 5) {
        const tj = t - j * .012; if (tj < t0) break;
        const q = P(tj, V[1]), idade = t - tj; fumaca(q.x, q.y + idade * .4, q.z, .2 + idade * .8, .22 * (1 - j / 60));
      }
      faiscas(t, (te, out) => P(te, out), rocha ? 70 : 40, .4, 501 + Math.floor(t0 * 100), t0, .07);
    },
    explosao(t, p, t0, forte) {
      const age = t - t0; if (age < 0 || age > 3.4) return;
      p = loc(p, 4);
      const k = forte ? 1.25 : .9, sal = Math.floor(t0 * 100) % 997;
      if (age < .55) { V[4].set(p.x, p.y + .6, p.z); luz(V[4], 16 * k * Math.pow(1 - age / .55, 2), 7); }
      if (age < .16) fogo(p.x, p.y + .25, p.z, 1.7 * k * (1 - age / .16) + .4, 0, .7 * A);
      for (let i = 0; i < 20; i++) {
        const vida = .7 + .3 * hash(i, sal + 1); if (age > vida) continue;
        dirAleatoria(i, sal + 2, V[2], .45); const dist = (1.3 + 1.1 * hash(i, sal + 3)) * k * (1 - Math.exp(-age * 5)), u = age / vida;
        fogo(p.x + V[2].x * dist, p.y + V[2].y * dist * .7 + age * .6, p.z + V[2].z * dist, (.32 + .3 * hash(i, sal + 4)) * k * (.6 + u * .9), .12 + u * .82, .5 * A * Math.pow(1 - u, 1.4));
      }
      for (let i = 0; i < 48; i++) {
        const vida = .6 + .5 * hash(i, sal + 5); if (age > vida) continue;
        dirAleatoria(i, sal + 6, V[2], .7); const sp = (3 + 4.5 * hash(i, sal + 7)) * k, u = age / vida;
        const y = p.y + V[2].y * sp * age - 4.9 * age * age; if (y < .02) continue;
        fogo(p.x + V[2].x * sp * age, y, p.z + V[2].z * sp * age, .075, .08 + u * .5, 1 - u);
      }
      for (let i = 0; i < 12; i++) {
        const a0 = .12 + .2 * hash(i, sal + 8); if (age < a0 || age > 3) continue;
        const a2 = age - a0; dirAleatoria(i, sal + 9, V[2], .3);
        fumaca(p.x + V[2].x * .7 * (1 - Math.exp(-a2 * 2)), p.y + .2 + a2 * .75, p.z + V[2].z * .7 * (1 - Math.exp(-a2 * 2)), (.55 + a2 * .8) * k, .34 * (1 - a2 / 2.9));
      }
      if (age < .5) { const r = aneis.pegar(), u = age / .5; r.g.position.set(p.x, .05, p.z); r.g.scale.setScalar(.3 + 2.6 * k * (1 - Math.pow(1 - u, 3))); r.g.material.opacity = .85 * AN * (1 - u); }
      const mc = marcas.pegar(); mc.g.position.set(p.x, .018, p.z); mc.g.scale.setScalar(1.05 * k);
      mc.g.material.opacity = .62 * Math.min(1, age * 6) * (age > 2.6 ? Math.max(0, 1 - (age - 2.6) / .8) : 1);
      for (let i = 0; i < 7; i++) {
        const dd = detritos.pegar(); dirAleatoria(i, sal + 10, V[2], 0); V[2].y = 0; V[2].normalize();
        const vh = (1.6 + 2.2 * hash(i, sal + 11)) * k, vy = 2.4 + 2.2 * hash(i, sal + 12), tq = (vy + Math.sqrt(vy * vy + 2 * 9.8 * Math.max(0, p.y - .06))) / 9.8;
        const ta = Math.min(age, tq), rola = Math.max(0, age - tq);
        const x = p.x + V[2].x * (vh * ta + .5 * (1 - Math.exp(-rola * 3))), z = p.z + V[2].z * (vh * ta + .5 * (1 - Math.exp(-rola * 3)));
        const y = age < tq ? p.y + vy * age - 4.9 * age * age : .06;
        dd.g.position.set(x, Math.max(.06, y), z); dd.g.rotation.set(ta * 9 + i, ta * 7, rola * 2);
        dd.g.scale.setScalar((.8 + .5 * hash(i, sal + 13)) * (age > 2.6 ? Math.max(.01, 1 - (age - 2.6) / .8) : 1));
        if (age < tq) fogo(x, y, z, .16, .25 + age, .4 * A * (1 - age / tq));
      }
    },
    fim(camera, renderer) {
      for (const s of [F, S]) {
        s.geo.setDrawRange(0, s.n);
        for (const nome of ['position', 'rgba', 'size']) s.geo.attributes[nome].needsUpdate = true;
        s.mat.uniforms.escala.value = E * renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
      }
      for (const p of [meteoros, detritos, aneis, marcas, brilhos]) for (let i = p.usados; i < p.itens.length; i++) p.itens[i].g.visible = false;
      for (let i = luzesUsadas; i < luzes.length; i++) luzes[i].intensity = 0;
    },
  };
  return api;
}

export { criarVFX };
