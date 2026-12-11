/* PolyFX: efeitos das habilidades no estilo do POLYGON Particle FX da Synty.
   - Partículas com forma desenhada no shader (sem textura): bolinha (com sombra de desenho), hexágono, estrela de
     quatro pontas, faísca esticada na direção do movimento, anel, cruz, folha e ponto.
   - Dois sistemas de pontos, um draw call cada: ADD (brilho aditivo) e NORM (labaredas sólidas, fumaça, poeira, folhas).
   - Cada partícula anda com velocidade, gravidade e arrasto, cresce e encolhe (como as da Synty) e troca de cor por
     uma paleta em degradê (fogo: branco, amarelo, laranja, vermelho, escuro).
   - Malhas: anel de choque no chão, círculo mágico, coluna de luz, clarão e corte em meia-lua.
   Uso: const FX = criarPolyFX(THREE, cena, {ativo}); FX.update(dt) na simulação; FX.desenhar(camera, renderer) antes
   de renderizar; FX.luzes(fn) pede luzes (fn(p, intensidade, alcance)) para os clarões. */
function criarPolyFX(THREE, cena, op = {}) {
  const ativo = op.ativo || (() => true);
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------------------------------------------------------------- paletas (cor em sRGB, brilho > 1 acende o bloom)
  const PALETAS = {
    fogo: [['#ffffff', 2.4], ['#fff0a0', 2.1], ['#ffc23a', 1.8], ['#ff7a1a', 1.5], ['#d8341a', 1.05], ['#3a1410', .55]],
    brasa: [['#fff0a0', 2.2], ['#ff9a2a', 1.8], ['#ff4a1a', 1.4], ['#801a10', .9]],
    fumaca: [['#9c968f', 1], ['#6c6762', .9], ['#45413d', .85]],
    fumacaClara: [['#ece8df', 1.05], ['#c4beb3', 1], ['#9a958c', .95]],
    poeira: [['#d8c19a', 1.05], ['#b59b74', 1], ['#8a7454', .95]],
    terra: [['#8f6d4a', 1], ['#664c33', .95], ['#45331f', .9]],
    gelo: [['#ffffff', 2.4], ['#d6f6ff', 2.1], ['#8fd8ff', 1.8], ['#3a9ae8', 1.35], ['#1c4fa0', .95]],
    neve: [['#ffffff', 1.3], ['#e2f6ff', 1.15], ['#b8e2ff', 1.05]],
    arcano: [['#ffffff', 2.3], ['#f4c8ff', 2.1], ['#c27aff', 1.8], ['#7a3ad8', 1.35], ['#30146a', .85]],
    ouro: [['#ffffff', 2.4], ['#fff2b8', 2.2], ['#ffd24a', 1.95], ['#ff9d1a', 1.55], ['#a8560a', 1]],
    luz: [['#ffffff', 2.6], ['#fff6d6', 2.2], ['#ffe08a', 1.8]],
    natureza: [['#ffffff', 2.2], ['#e6ffd0', 2.05], ['#9dff6a', 1.85], ['#4fc46a', 1.35], ['#1f6a34', .9]],
    folha: [['#c4f27a', 1.05], ['#86c94f', 1], ['#5c9a36', .95], ['#3f6e26', .9]],
    cura: [['#ffffff', 2.3], ['#dcffe6', 2.15], ['#7dff9a', 1.95], ['#2fc46a', 1.45]],
    raiva: [['#ffffff', 2.3], ['#ffd2b8', 2.1], ['#ff6a3a', 1.8], ['#d8261a', 1.35], ['#5a0c08', .85]],
    aco: [['#ffffff', 2.5], ['#eef6ff', 2.25], ['#b8d4ff', 1.85], ['#6a8ad8', 1.25]],
    tiro: [['#ffffff', 2.6], ['#fff0b0', 2.3], ['#ffb84a', 1.9], ['#c85a1a', 1.25]],
    vento: [['#ffffff', 1.7], ['#e2f0ff', 1.4], ['#a8c8e8', 1.1]],
    madeira: [['#d8b98a', 1], ['#a8774a', .95], ['#6e4a2a', .9]],
    // ninja: veneno verde-limão (brilho e gotas sólidas) e fumaça de sombra roxa
    veneno: [['#ffffff', 2.2], ['#f0ffc4', 2.05], ['#bcff3c', 1.85], ['#66d82a', 1.4], ['#235a10', .9]],
    venenoSol: [['#d8ff7e', 1.05], ['#92d83c', 1], ['#4a8a1c', .95]],
    sombra: [['#5e5180', 1], ['#3a3054', .95], ['#1c1729', .9]],
    // catacumbas: raio do necromante (verde-menta) e o círculo profano (roxo)
    necro: [['#ffffff', 2.3], ['#dcfff2', 2.1], ['#7dffcf', 1.85], ['#2fc49a', 1.35], ['#0f5a48', .9]],
    maldicao: [['#ffffff', 2.2], ['#f2c8ff', 2.0], ['#c26aff', 1.75], ['#7a2ad8', 1.3], ['#2a0c52', .85]],
    // sangue: sem brilho nenhum (o vermelho escuro não acende o bloom)
    sangue: [['#b0141e', 1], ['#7a0a12', .95], ['#4a050a', .9], ['#2a0306', .85]],
    sangueNevoa: [['#6a0a10', .9], ['#4a0609', .85], ['#2a0306', .8]],
  };
  const NOMES = Object.keys(PALETAS), PAL_N = 8;
  const PAL = new Float32Array(NOMES.length * PAL_N * 3), PAL_K = new Uint8Array(NOMES.length), PAL_I = {};
  NOMES.forEach((nome, i) => {
    PAL_I[nome] = i; const l = PALETAS[nome]; PAL_K[i] = l.length;
    // op.glow < 1 suaviza o brilho de todas as paletas (só a parte acima de 1, que acende o bloom)
    l.forEach(([hex, k], j) => { const c = new THREE.Color(hex); k = k > 1 ? 1 + (k - 1) * (op.glow ?? 1) : k; PAL.set([c.r * k, c.g * k, c.b * k], (i * PAL_N + j) * 3); });
  });
  const C = [0, 0, 0];
  function amostra(pi, u, out) {
    const n = PAL_K[pi] - 1, x = Math.min(n, Math.max(0, u * n)), j = Math.min(n - 1, Math.floor(x)), f = x - j, b = (pi * PAL_N + j) * 3;
    out[0] = PAL[b] + (PAL[b + 3] - PAL[b]) * f; out[1] = PAL[b + 1] + (PAL[b + 4] - PAL[b + 1]) * f; out[2] = PAL[b + 2] + (PAL[b + 5] - PAL[b + 2]) * f;
    return out;
  }
  function cor3(nome, u) { amostra(PAL_I[nome] ?? 0, u, C); return new THREE.Vector3(C[0], C[1], C[2]); }

  // ---------------------------------------------------------------- partículas
  const FORMAS = {puff:0, hex:1, star:2, streak:3, ring:4, plus:5, leaf:6, dot:7};
  const VS = `attribute vec4 rgba; attribute float size; attribute vec4 forma; attribute vec3 vel;
    uniform float escala; uniform float aspecto;
    varying vec4 vC; varying float vF; varying float vR; varying float vE;
    void main(){
      vC = rgba; vF = forma.x; vR = forma.y; vE = forma.w;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vec4 c0 = projectionMatrix * mv;
      if (forma.z > .5) {
        vec4 c1 = projectionMatrix * (modelViewMatrix * vec4(position + vel * .04, 1.0));
        vec2 d = c1.xy / c1.w - c0.xy / c0.w; d.x *= aspecto;
        if (dot(d, d) > 1e-12) vR = atan(d.y, d.x);
      }
      gl_PointSize = min(size * escala / max(.1, -mv.z), 512.0);
      gl_Position = c0;
    }`;
  const FS = `uniform float toon;
    varying vec4 vC; varying float vF; varying float vR; varying float vE;
    float sdHex(vec2 p, float r){ p = abs(p); return max(p.x * .866025 + p.y * .5, p.y) - r; }
    float desce(float a, float b, float x){ return 1.0 - smoothstep(b, a, x); } // 1 até b, 0 a partir de a (a > b)
    void main(){
      vec2 p = gl_PointCoord * 2.0 - 1.0; p.y = -p.y;
      float c = cos(vR), s = sin(vR); p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y);
      float d = length(p), a = 0.0, luz = 1.0; int f = int(vF + .5);
      if (f == 0) {
        a = desce(1.0, .74, d);
        if (toon > .5) { vec3 n = vec3(p, sqrt(max(0.0, 1.0 - d * d))); luz = mix(.72, 1.08, step(.3, dot(n, normalize(vec3(-.45, .55, .72))))); }
        else a *= .5 + .5 * desce(.95, .0, d);
      } else if (f == 1) {
        float h = sdHex(p, .8); a = desce(.12, -.04, h);
        if (toon > .5) luz = mix(.76, 1.06, step(0.0, p.y - p.x * .4 + .12)); else a *= .55 + .45 * desce(.9, .0, d);
      } else if (f == 2) {
        vec2 q = abs(p); float k = max(desce(1.0, .15, q.x + q.y * 5.0), desce(1.0, .15, q.y + q.x * 5.0));
        a = max(k, desce(.42, .0, d));
      } else if (f == 3) {
        float e = length(vec2(p.x, p.y * vE)); a = desce(1.0, .3, e);
      } else if (f == 4) {
        a = desce(.22, .05, abs(d - .7));
      } else if (f == 5) {
        vec2 q = abs(p); float h = min(max(q.x - .25, q.y - .8), max(q.x - .8, q.y - .25)); a = desce(.12, -.04, h);
      } else if (f == 6) {
        float h = max(length(p - vec2(-.6, 0.0)), length(p - vec2(.6, 0.0))) - 1.0; a = desce(.06, -.06, h);
        if (toon > .5) luz = mix(.8, 1.06, step(0.0, p.x)) * (1.0 - .25 * desce(.05, .0, abs(p.x)));
      } else {
        a = desce(.62, .4, d);
      }
      if (a * vC.a < .01) discard;
      gl_FragColor = vec4(vC.rgb * luz, vC.a * a);
    }`;
  function sistema(max, aditivo) {
    const geo = new THREE.BufferGeometry();
    const at = (nome, k) => { const a = new THREE.BufferAttribute(new Float32Array(max * k), k); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(nome, a); return a.array; };
    const S = {max, n:0, geo, pos:at('position', 3), rgba:at('rgba', 4), size:at('size', 1), forma:at('forma', 4), vel:at('vel', 3),
      P:new Float32Array(max * 3), V:new Float32Array(max * 3), G:new Float32Array(max), D:new Float32Array(max), T:new Float32Array(max), L:new Float32Array(max),
      S0:new Float32Array(max), S1:new Float32Array(max), R:new Float32Array(max), W:new Float32Array(max), F:new Uint8Array(max), PA:new Uint8Array(max),
      U0:new Float32Array(max), U1:new Float32Array(max), A:new Float32Array(max), E:new Float32Array(max), O:new Uint8Array(max), M:new Uint8Array(max),
      FI:new Float32Array(max), CH:new Uint8Array(max), B:new Float32Array(max)};
    S.mat = new THREE.ShaderMaterial({uniforms:{escala:{value:600}, aspecto:{value:1}, toon:{value:aditivo ? 0 : 1}}, vertexShader:VS, fragmentShader:FS,
      transparent:true, depthWrite:false, blending:aditivo ? THREE.AdditiveBlending : THREE.NormalBlending});
    S.pts = new THREE.Points(geo, S.mat); S.pts.frustumCulled = false; S.pts.renderOrder = aditivo ? 9 : 8; cena.add(S.pts);
    return S;
  }
  const ADD = sistema(op.maxBrilho || 2800, true), NORM = sistema(op.maxSolido || 1800, false);
  const CAMPOS1 = ['G', 'D', 'T', 'L', 'S0', 'S1', 'R', 'W', 'F', 'PA', 'U0', 'U1', 'A', 'E', 'O', 'M', 'FI', 'CH', 'B'];
  function mover(S, de, para) {
    for (let k = 0; k < 3; k++) { S.P[para * 3 + k] = S.P[de * 3 + k]; S.V[para * 3 + k] = S.V[de * 3 + k]; }
    for (const c of CAMPOS1) S[c][para] = S[c][de];
  }
  // o = {x, y, z, vx, vy, vz, g (gravidade), arr (arrasto por s), vida, s0, s1, forma, pal, u0, u1, a, rot, giro, estica,
  //      orienta (faísca na direção do movimento), modo: 'encolhe' (padrão, como a Synty) ou 'some', entra (s), atraso (s), chao}
  function emitir(S, o) {
    if (S.n >= S.max || !ativo()) return;
    const i = S.n++;
    S.P[i * 3] = o.x; S.P[i * 3 + 1] = o.y; S.P[i * 3 + 2] = o.z;
    S.V[i * 3] = o.vx || 0; S.V[i * 3 + 1] = o.vy || 0; S.V[i * 3 + 2] = o.vz || 0;
    S.G[i] = o.g || 0; S.D[i] = o.arr || 0; S.T[i] = -(o.atraso || 0); S.L[i] = o.vida || 1;
    S.S0[i] = o.s0 ?? .2; S.S1[i] = o.s1 ?? S.S0[i]; S.R[i] = o.rot ?? Math.random() * 6.283; S.W[i] = o.giro || 0;
    S.F[i] = FORMAS[o.forma || 'puff']; S.PA[i] = PAL_I[o.pal || 'fogo'] ?? 0; S.U0[i] = o.u0 ?? 0; S.U1[i] = o.u1 ?? 1;
    S.A[i] = o.a ?? 1; S.E[i] = o.estica || 4; S.O[i] = o.orienta ? 1 : 0; S.M[i] = o.modo === 'some' ? 1 : 0; S.FI[i] = o.entra ?? .06;
    S.CH[i] = o.chao === false ? 0 : 1; S.B[i] = o.b ?? (S === ADD ? .72 : 1);
  }
  function simular(S, dt) {
    let i = 0;
    while (i < S.n) {
      S.T[i] += dt;
      if (S.T[i] >= S.L[i]) { S.n--; if (i < S.n) mover(S, S.n, i); continue; }
      if (S.T[i] >= 0) {
        const k = Math.exp(-S.D[i] * dt), j = i * 3;
        S.V[j] *= k; S.V[j + 1] = S.V[j + 1] * k - S.G[i] * dt; S.V[j + 2] *= k;
        S.P[j] += S.V[j] * dt; S.P[j + 1] += S.V[j + 1] * dt; S.P[j + 2] += S.V[j + 2] * dt;
        if (S.CH[i] && S.P[j + 1] < .03) { S.P[j + 1] = .03; if (S.V[j + 1] < 0) S.V[j + 1] *= -.25; S.V[j] *= .7; S.V[j + 2] *= .7; }
        S.R[i] += S.W[i] * dt;
      }
      i++;
    }
  }
  function encher(S) {
    let n = 0;
    for (let i = 0; i < S.n; i++) {
      if (S.T[i] < 0) continue;
      const u = S.T[i] / S.L[i];
      let s;
      if (S.M[i] === 0) { const k = 1 - (1 - Math.min(1, u * 2.4)) ** 2; s = S.S0[i] + (S.S1[i] - S.S0[i]) * k; if (u > .6) s *= 1 - (u - .6) / .4; }
      else s = S.S0[i] + (S.S1[i] - S.S0[i]) * u;
      amostra(S.PA[i], S.U0[i] + (S.U1[i] - S.U0[i]) * u, C);
      let a = S.A[i] * Math.min(1, S.T[i] / Math.max(.001, S.FI[i]));
      if (S.M[i] === 1) a *= 1 - u * u;
      const j = i * 3;
      S.pos[n * 3] = S.P[j]; S.pos[n * 3 + 1] = S.P[j + 1]; S.pos[n * 3 + 2] = S.P[j + 2];
      S.vel[n * 3] = S.V[j]; S.vel[n * 3 + 1] = S.V[j + 1]; S.vel[n * 3 + 2] = S.V[j + 2];
      const b = S.B[i]; S.rgba[n * 4] = C[0] * b; S.rgba[n * 4 + 1] = C[1] * b; S.rgba[n * 4 + 2] = C[2] * b; S.rgba[n * 4 + 3] = a;
      S.size[n] = Math.max(0, s);
      S.forma[n * 4] = S.F[i]; S.forma[n * 4 + 1] = S.R[i]; S.forma[n * 4 + 2] = S.O[i]; S.forma[n * 4 + 3] = S.E[i];
      n++;
    }
    S.geo.setDrawRange(0, n);
    for (const k of ['position', 'rgba', 'size', 'forma', 'vel']) { const at = S.geo.attributes[k]; at.needsUpdate = true; at.clearUpdateRanges?.(); at.addUpdateRange?.(0, n * at.itemSize); }
  }

  // ---------------------------------------------------------------- texturas feitas no canvas
  function canvas(t, desenha) { const c = document.createElement('canvas'); c.width = c.height = t; desenha(c.getContext('2d'), t); const tx = new THREE.CanvasTexture(c); return tx; }
  const texClarao = canvas(128, (g, t) => {
    const r = g.createRadialGradient(t / 2, t / 2, 0, t / 2, t / 2, t / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.18, 'rgba(255,255,255,.85)'); r.addColorStop(.45, 'rgba(255,255,255,.28)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, t, t);
    g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,255,255,.55)';
    for (const [w, h] of [[t, 5], [5, t]]) { const rr = g.createRadialGradient(t / 2, t / 2, 0, t / 2, t / 2, t / 2); rr.addColorStop(0, 'rgba(255,255,255,.8)'); rr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rr; g.fillRect((t - w) / 2, (t - h) / 2, w, h); }
  });
  function runa(g, k, s) {
    g.beginPath();
    switch (k % 8) {
      case 0: g.moveTo(-s, s); g.lineTo(0, -s); g.lineTo(s, s); g.moveTo(-s * .5, 0); g.lineTo(s * .5, 0); break;
      case 1: g.moveTo(0, -s); g.lineTo(0, s); g.moveTo(0, -s * .3); g.lineTo(s * .8, -s); g.moveTo(0, s * .2); g.lineTo(-s * .8, -s * .4); break;
      case 2: g.arc(0, 0, s * .7, 0, Math.PI * 2); g.moveTo(0, -s); g.lineTo(0, s); break;
      case 3: g.moveTo(-s, -s); g.lineTo(s, -s); g.lineTo(-s, s); g.lineTo(s, s); break;
      case 4: g.moveTo(-s, 0); g.lineTo(0, -s); g.lineTo(s, 0); g.lineTo(0, s); g.closePath(); break;
      case 5: g.moveTo(-s, -s); g.lineTo(-s, s); g.lineTo(s, s); g.moveTo(-s, 0); g.lineTo(s * .6, 0); break;
      case 6: g.moveTo(0, -s); g.lineTo(0, s); g.moveTo(-s, -s * .2); g.lineTo(s, -s * .2); g.moveTo(-s * .6, s * .6); g.lineTo(s * .6, s * .6); break;
      default: g.arc(0, -s * .3, s * .5, Math.PI, 0); g.moveTo(-s * .5, -s * .3); g.lineTo(-s * .5, s); g.moveTo(s * .5, -s * .3); g.lineTo(s * .5, s);
    }
    g.stroke();
  }
  const texCirculo = canvas(512, (g, t) => {
    g.translate(t / 2, t / 2); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
    g.shadowColor = 'rgba(255,255,255,.9)'; g.shadowBlur = 12;
    const arco = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); };
    arco(244, 10); arco(224, 4);
    for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2, longo = k % 4 === 0; g.lineWidth = longo ? 5 : 3;
      g.beginPath(); g.moveTo(Math.cos(a) * 224, Math.sin(a) * 224); g.lineTo(Math.cos(a) * (longo ? 242 : 234), Math.sin(a) * (longo ? 242 : 234)); g.stroke(); }
    g.lineWidth = 5;
    for (let k = 0; k < 12; k++) { g.save(); g.rotate(k / 12 * Math.PI * 2); g.translate(0, -190); runa(g, k, 13); g.restore(); }
    arco(160, 7); arco(146, 3);
    g.lineWidth = 5;
    for (const rot of [-Math.PI / 2, Math.PI / 2]) { g.beginPath(); for (let i = 0; i <= 3; i++) { const a = rot + i / 3 * Math.PI * 2, x = Math.cos(a) * 146, y = Math.sin(a) * 146; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
    arco(72, 5);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; g.beginPath(); g.arc(Math.cos(a) * 112, Math.sin(a) * 112, 9, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.arc(0, 0, 16, 0, Math.PI * 2); g.fill();
  });
  texCirculo.anisotropy = 4;
  // círculo profano (necromante): aros com espinhos, runas e sete garras girando para o centro; criado só quando aparece
  let texProfano = null;
  const profano = () => texProfano ||= (() => { const tx = canvas(512, (g, t) => {
    g.translate(t / 2, t / 2); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
    g.shadowColor = 'rgba(255,255,255,.9)'; g.shadowBlur = 12;
    const arco = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); }, P = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
    arco(244, 9); arco(226, 3);
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, [x0, y0] = P(226, a - .05), [x1, y1] = P(205, a), [x2, y2] = P(226, a + .05);
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x2, y2); g.fill(); }
    g.lineWidth = 5;
    for (let k = 0; k < 9; k++) { g.save(); g.rotate(k / 9 * Math.PI * 2); g.translate(0, -182); runa(g, k * 3 + 1, 13); g.restore(); }
    arco(152, 6); arco(140, 2.5);
    for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, [x0, y0] = P(140, a - .1), [x1, y1] = P(140, a + .1), [xt, yt] = P(62, a + .34), [c0x, c0y] = P(104, a + .02), [c1x, c1y] = P(110, a + .2);
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(c0x, c0y, xt, yt); g.quadraticCurveTo(c1x, c1y, x1, y1); g.closePath(); g.fill(); }
    arco(54, 4); arco(24, 4);
    g.beginPath(); g.arc(0, 0, 8, 0, Math.PI * 2); g.fill();
  }); tx.anisotropy = 4; return tx; })();

  // ---------------------------------------------------------------- malhas (anel, círculo, coluna, clarão, corte)
  const geoChao = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const geoColuna = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, .5, 0);
  const VS_UV = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const FS_ONDA = `uniform vec3 cor; uniform float alfa; uniform float esp; varying vec2 vUv;
    void main(){ float d = length(vUv * 2.0 - 1.0); if (d > 1.0) discard;
      float aro = 1.0 - smoothstep(.955, 1.0, d), dentro = pow(max(d, 1e-4), 4.0 / max(esp, .05));
      float a = aro * mix(dentro, 1.0, smoothstep(1.0 - esp * .35, 1.0, d));
      gl_FragColor = vec4(cor * (1.0 + .6 * smoothstep(.9, 1.0, d)), a * alfa); }`;
  const FS_TEX = `uniform sampler2D mapa; uniform vec3 cor; uniform float alfa; varying vec2 vUv;
    void main(){ vec4 t = texture2D(mapa, vUv); gl_FragColor = vec4(cor * t.rgb, t.a * alfa); }`;
  const FS_COLUNA = `uniform vec3 cor; uniform float alfa; uniform float tempo; varying vec2 vUv;
    void main(){ float raios = .55 + .45 * sin(vUv.x * 50.27 + vUv.y * 4.0 - tempo * 5.0);
      float a = pow(clamp(1.0 - vUv.y, 1e-4, 1.0), 1.7) * (.45 + .55 * raios) * smoothstep(0.0, .06, vUv.y);
      gl_FragColor = vec4(cor * (1.0 + .5 * (1.0 - vUv.y)), a * alfa); }`;
  const FS_CORTE = `uniform vec3 cor; uniform float alfa; uniform float prog; uniform float esp; varying vec2 vPol;
    void main(){ float t = vPol.x, r = vPol.y;
      if (t > prog) discard;
      float cauda = clamp((prog - t) / .8, 0.0, 1.0);
      float grossura = esp * (1.0 - cauda * .85) * smoothstep(0.0, .1, t);
      float dentro = 1.0 - grossura;
      float a = smoothstep(dentro - .03, dentro + .14, r) * (1.0 - smoothstep(.93, 1.0, r)) * (1.0 - cauda * .75);
      vec3 c = mix(cor, vec3(length(cor) * .75), smoothstep(.7, .98, r) * (1.0 - cauda));
      gl_FragColor = vec4(c, a * alfa); }`;
  const VS_CORTE = 'attribute vec2 polar; varying vec2 vPol; void main(){ vPol = polar; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const aditivo = (fs, extra = {}, vs = VS_UV) => new THREE.ShaderMaterial({uniforms:{cor:{value:new THREE.Vector3(1, 1, 1)}, alfa:{value:1}, ...extra},
    vertexShader:vs, fragmentShader:fs, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide});
  const pools = {}, efeitos = [];
  function pegar(tipo, criar) { const p = pools[tipo] ||= []; const o = p.pop() || criar(); o.userData.tipo = tipo; o.visible = true; return o; }
  function efeito(obj, dur, tick) { cena.add(obj); const e = {obj, t:0, dur, tick}; efeitos.push(e); tick(0, 0, e); return e; }
  function soltar(e) {
    cena.remove(e.obj); const t = e.obj.userData.tipo;
    if (t === 'corte') { e.obj.geometry.dispose(); e.obj.material.dispose(); return; }
    (pools[t] ||= []).push(e.obj);
  }
  const corDe = (pal, u, m, k = 1) => { amostra(PAL_I[pal] ?? 0, u, C); m.uniforms.cor.value.set(C[0] * k, C[1] * k, C[2] * k); };
  // luzes pedidas pelos clarões (o jogo as distribui entre as poucas luzes que tem)
  const pedidos = [];
  function luz(p, forca, alcance, dur) { if (ativo()) pedidos.push({p:new THREE.Vector3(p.x, p.y + .4, p.z), forca, alcance, t:0, dur}); }

  // ---------------------------------------------------------------- utilidades
  const V = new THREE.Vector3();
  function dirEsfera(cima = 0) { const z = rnd(-1, 1), a = rnd(0, 6.283), r = Math.sqrt(1 - z * z); V.set(r * Math.cos(a), z, r * Math.sin(a)); if (cima) { V.y = Math.abs(V.y) * cima + (1 - cima) * V.y; V.normalize(); } return V; }
  const pv = p => p.isVector3 ? p : new THREE.Vector3(p.x, p.y || 0, p.z);

  // ---------------------------------------------------------------- efeitos prontos
  const api = {
    PALETAS: NOMES, cor:cor3, emitir:(sist, o) => emitir(sist === 'solido' ? NORM : ADD, o),
    // clarão: brilho redondo virado para a câmera, cresce e apaga (tam em metros)
    clarao(p, tam = 1, pal = 'luz', dur = .18, forte = 1) {
      const s = pegar('clarao', () => new THREE.Sprite(new THREE.SpriteMaterial({map:texClarao, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, toneMapped:false})));
      s.position.copy(pv(p)); s.renderOrder = 10; amostra(PAL_I[pal] ?? 0, .2, C); const k = .4 * forte; s.material.color.setRGB(C[0] * k, C[1] * k, C[2] * k);
      efeito(s, dur, u => { s.scale.setScalar(tam * (.5 + .6 * (1 - (1 - u) ** 3))); s.material.opacity = (1 - u) ** 1.6; });
    },
    // anel de choque no chão: abre até 'raio' metros, borda clara e degradê para dentro
    onda(p, raio = 2, pal = 'fogo', dur = .45, esp = .35, y = .06) {
      const m = pegar('onda', () => new THREE.Mesh(geoChao, aditivo(FS_ONDA, {esp:{value:.35}})));
      m.position.set(p.x, y, p.z); m.renderOrder = 4; m.material.uniforms.esp.value = esp;
      efeito(m, dur, u => { const k = 1 - (1 - u) ** 3; m.scale.setScalar(.15 + raio * k); corDe(pal, .15 + u * .5, m.material, .4); m.material.uniforms.alfa.value = .85 * (1 - u) ** 1.3; });
    },
    // círculo mágico no chão: runas, gira devagar, acende e apaga ('profano' = o desenho do necromante)
    circulo(p, raio = 2, pal = 'arcano', dur = 1.2, gira = .6, forte = 1, desenho = null) {
      const m = desenho === 'profano' ? pegar('circuloProfano', () => new THREE.Mesh(geoChao, aditivo(FS_TEX, {mapa:{value:profano()}})))
        : pegar('circulo', () => new THREE.Mesh(geoChao, aditivo(FS_TEX, {mapa:{value:texCirculo}})));
      m.position.set(p.x, .055 + Math.random() * .01, p.z); m.renderOrder = 3; m.rotation.y = Math.random() * 6.28; const r0 = m.rotation.y;
      efeito(m, dur, (u, dt, e) => {
        const entra = Math.min(1, e.t / .18), sai = u > .7 ? (1 - u) / .3 : 1;
        m.scale.setScalar(raio * (.82 + .18 * (1 - (1 - entra) ** 3))); m.rotation.y = r0 + e.t * gira;
        corDe(pal, .3, m.material, .3); m.material.uniforms.alfa.value = entra * sai * forte * (.8 + .2 * Math.sin(e.t * 9));
      });
    },
    // coluna de luz que sobe do chão
    coluna(p, raio = .9, alt = 5, pal = 'ouro', dur = 1.1) {
      const m = pegar('coluna', () => new THREE.Mesh(geoColuna, aditivo(FS_COLUNA, {tempo:{value:0}})));
      m.position.set(p.x, .02, p.z); m.renderOrder = 6;
      efeito(m, dur, (u, dt, e) => { const k = Math.min(1, e.t / .15); m.scale.set(raio * (1 - .45 * u), alt * (.3 + .7 * k), raio * (1 - .45 * u));
        corDe(pal, .3, m.material, .26); m.material.uniforms.tempo.value = e.t; m.material.uniforms.alfa.value = (u < .12 ? u / .12 : 1 - (u - .12) / .88) * .7; });
    },
    // corte em meia-lua deitado na frente (rot = rumo do herói); a = metade da abertura; sentido 1 ou -1
    corte(p, rot, raio, a, pal = 'aco', y = 1, dur = .26, sentido = 1, dentro = .42, giro = 0, esp = .62) {
      const n = 26, pos = [], pol = [], idx = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, f = (sentido > 0 ? -a + 2 * a * t : a - 2 * a * t);
        for (const [rr, k] of [[raio * dentro, 0], [raio, 1]]) { pos.push(Math.sin(f) * rr, 0, Math.cos(f) * rr); pol.push(t, k); }
        if (i < n) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
      }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('polar', new THREE.Float32BufferAttribute(pol, 2)); geo.setIndex(idx);
      const mat = aditivo(FS_CORTE, {prog:{value:0}, esp:{value:esp}}, VS_CORTE);
      const m = new THREE.Mesh(geo, mat); m.userData.tipo = 'corte'; m.position.set(p.x, y, p.z); m.rotation.y = rot; m.renderOrder = 9;
      corDe(pal, .2, mat, .45);
      efeito(m, dur, (u, dt) => { mat.uniforms.prog.value = Math.min(1.8, u * 2.6); mat.uniforms.alfa.value = u < .55 ? 1 : (1 - u) / .45; m.scale.setScalar(1 + .12 * u); if (giro) m.rotation.y += giro * dt; });
    },
    // explosão no estilo Synty: clarão, bolas sólidas que viram de branco a vermelho, núcleo, fumaça, faíscas, estrelas, onda
    explosao(p, o = {}) {
      p = pv(p); const k = o.r || 1, pal = o.pal || 'fogo', solido = o.solido || pal;
      api.clarao(p.clone().setY(p.y + .3 * k), 1.7 * k, pal, .18); luz(p, 16 * k, 7 * k, .45);
      const n = o.n ?? Math.round(18 * k);
      for (let i = 0; i < n; i++) { const d = dirEsfera(.4), v = rnd(2.4, 4.6) * k;
        emitir(NORM, {x:p.x + d.x * .2, y:p.y + d.y * .2, z:p.z + d.z * .2, vx:d.x * v, vy:d.y * v * .8 + .8, vz:d.z * v, arr:5, g:-.8, vida:rnd(.45, .8),
          s0:rnd(.28, .45) * k, s1:rnd(.65, 1.05) * k, forma:Math.random() < .55 ? 'puff' : 'hex', pal:solido, u0:.08, u1:.95, b:o.bSolido ?? .62}); }
      for (let i = 0; i < 4; i++) { const d = dirEsfera(.3);
        emitir(ADD, {x:p.x + d.x * .3 * k, y:p.y + .25 + d.y * .2, z:p.z + d.z * .3 * k, vx:d.x, vy:d.y + .5, vz:d.z, arr:3, vida:.24, s0:.55 * k, s1:.9 * k, pal, u0:.1, u1:.4, a:.35, modo:'some'}); }
      if (o.fumaca !== false) for (let i = 0; i < Math.round(8 * k); i++) { const d = dirEsfera(.2);
        emitir(NORM, {x:p.x + d.x * .5 * k, y:p.y + .2, z:p.z + d.z * .5 * k, vx:d.x * 1.2, vy:rnd(.6, 1.5), vz:d.z * 1.2, arr:1.6, g:-.25, vida:rnd(1.1, 1.8),
          s0:.35 * k, s1:rnd(.9, 1.3) * k, pal:o.pal === 'gelo' ? 'neve' : 'fumaca', a:.9, entra:.2, atraso:rnd(.08, .22)}); }
      for (let i = 0; i < (o.faiscas ?? Math.round(22 * k)); i++) { const d = dirEsfera(.5), v = rnd(5, 10) * k;
        emitir(ADD, {x:p.x, y:p.y + .2, z:p.z, vx:d.x * v, vy:d.y * v * .8 + 1.5, vz:d.z * v, g:9, arr:1.2, vida:rnd(.35, .7), s0:.2 * k, s1:.06, forma:'streak', estica:5, orienta:true, pal, u0:.05, u1:.7, modo:'some'}); }
      for (let i = 0; i < (o.estrelas ?? 4); i++) { const d = dirEsfera(.6);
        emitir(ADD, {x:p.x + d.x * .7 * k, y:p.y + .4 + d.y * .5 * k, z:p.z + d.z * .7 * k, vy:.6, vida:rnd(.35, .55), s0:.55 * k, s1:.1, forma:'star', rot:0, giro:rnd(-2, 2), pal:'luz', atraso:rnd(0, .12)}); }
      for (let i = 0; i < Math.round(10 * k); i++) { const d = dirEsfera(.8);
        emitir(ADD, {x:p.x + d.x * .4, y:p.y + .3, z:p.z + d.z * .4, vx:d.x * 1.5, vy:rnd(1, 3), vz:d.z * 1.5, g:-.5, arr:1.5, vida:rnd(.8, 1.5), s0:.08, s1:.03, forma:'dot', pal:o.brasa || 'brasa', u0:0, u1:.9, modo:'some', atraso:rnd(.05, .3)}); }
      if (o.onda !== false) api.onda(p, 2.4 * k, pal, .45);
      if (o.terra) api.detritos(p, Math.round(8 * k), 'terra', k);
    },
    // impacto pequeno: clarão, faíscas e uma ou duas estrelinhas
    impacto(p, pal = 'luz', k = 1, dir = null) {
      p = pv(p); api.clarao(p, .8 * k, pal, .12);
      for (let i = 0; i < Math.round(9 * k); i++) { const d = dirEsfera(.3); let vx = d.x, vy = d.y, vz = d.z;
        if (dir) { vx = vx * .5 + dir.x; vy = vy * .5 + .3; vz = vz * .5 + dir.z; }
        const v = rnd(3, 6.5) * k; emitir(ADD, {x:p.x, y:p.y, z:p.z, vx:vx * v, vy:vy * v, vz:vz * v, g:7, arr:2, vida:rnd(.2, .4), s0:.16 * k, s1:.05, forma:'streak', estica:5, orienta:true, pal, u0:0, u1:.6, modo:'some'}); }
      for (let i = 0; i < (k > 1.2 ? 3 : 2); i++) emitir(ADD, {x:p.x + rnd(-.25, .25) * k, y:p.y + rnd(-.1, .3) * k, z:p.z + rnd(-.25, .25) * k, vida:rnd(.25, .38), s0:.45 * k, s1:.05, forma:'star', rot:rnd(-.3, .3), pal:'luz', atraso:i * .04});
      for (let i = 0; i < Math.round(3 * k); i++) { const d = dirEsfera(.5);
        emitir(ADD, {x:p.x, y:p.y, z:p.z, vx:d.x * 1.5, vy:d.y * 1.5, vz:d.z * 1.5, arr:4, vida:.22, s0:.3 * k, s1:.5 * k, forma:'hex', pal, u0:.1, u1:.5, a:.4, modo:'some'}); }
    },
    // faíscas que saem para cima/para os lados (ou num rumo)
    faiscas(p, pal = 'luz', n = 10, forca = 1, dir = null) {
      p = pv(p);
      for (let i = 0; i < n; i++) { const d = dirEsfera(.45); let vx = d.x, vy = d.y, vz = d.z; if (dir) { vx = vx * .45 + dir.x; vy = vy * .45 + (dir.y || 0) + .2; vz = vz * .45 + dir.z; }
        const v = rnd(2.5, 6) * forca; emitir(ADD, {x:p.x, y:p.y, z:p.z, vx:vx * v, vy:vy * v + 1, vz:vz * v, g:8, arr:1.5, vida:rnd(.25, .55), s0:.15, s1:.04, forma:'streak', estica:5, orienta:true, pal, u0:0, u1:.7, modo:'some'}); }
    },
    // estrelinhas que piscam em volta
    estrelas(p, pal = 'luz', n = 6, raio = .8, sobe = .6, tam = .4) {
      p = pv(p);
      for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), r = Math.sqrt(Math.random()) * raio;
        emitir(ADD, {x:p.x + Math.cos(a) * r, y:p.y + rnd(-.2, .6), z:p.z + Math.sin(a) * r, vy:sobe * rnd(.6, 1.4), arr:1, vida:rnd(.4, .8), s0:tam * rnd(.7, 1.2), s1:.05, forma:'star', rot:rnd(-.4, .4), giro:rnd(-1.5, 1.5), pal, u0:0, u1:.6, atraso:rnd(0, .25)}); }
    },
    // poeira de desenho no chão (bolinhas sólidas bege que se abrem e somem)
    poeira(p, n = 12, raio = .6, pal = 'poeira', forca = 1) {
      p = pv(p);
      for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), v = rnd(1.2, 3.2) * forca;
        emitir(NORM, {x:p.x + Math.cos(a) * raio * .4, y:rnd(.08, .25), z:p.z + Math.sin(a) * raio * .4, vx:Math.cos(a) * v, vy:rnd(.3, 1.2), vz:Math.sin(a) * v, arr:3.2, g:-.2,
          vida:rnd(.5, .95), s0:rnd(.18, .3), s1:rnd(.5, .8) * Math.max(.7, forca * .9), pal, a:.95, forma:Math.random() < .7 ? 'puff' : 'hex'}); }
    },
    // pedaços de terra ou gelo que voam e quicam
    detritos(p, n = 8, pal = 'terra', forca = 1) {
      p = pv(p);
      for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), v = rnd(1.5, 3.5) * forca;
        emitir(NORM, {x:p.x, y:p.y + .1, z:p.z, vx:Math.cos(a) * v, vy:rnd(3, 5.5) * forca, vz:Math.sin(a) * v, g:12, arr:.5, vida:rnd(.7, 1.1), s0:rnd(.1, .18), s1:rnd(.1, .18), forma:'hex', pal, giro:rnd(-8, 8), u0:0, u1:.9}); }
    },
    // partículas que sobem (cura com cruzes, ouro com estrelas, brasas)
    subir(p, pal = 'cura', n = 14, raio = .7, forma = 'plus', alt = 1.6, tam = .26) {
      p = pv(p);
      for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), r = Math.sqrt(Math.random()) * raio;
        emitir(ADD, {x:p.x + Math.cos(a) * r, y:rnd(.1, .6), z:p.z + Math.sin(a) * r, vy:rnd(.7, 1.3) * alt, arr:.8, vida:rnd(.7, 1.2), s0:tam * rnd(.7, 1.2), s1:tam * .3, forma, rot:forma === 'plus' ? 0 : undefined,
          pal, u0:0, u1:.7, atraso:rnd(0, .35), modo:'some'}); }
    },
    // folhas que voam girando e caem devagar
    folhas(p, n = 10, raio = .5, forca = 1, pal = 'folha') {
      p = pv(p);
      for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), v = rnd(1, 3) * forca;
        emitir(NORM, {x:p.x + Math.cos(a) * raio * .5, y:p.y + rnd(.2, .8), z:p.z + Math.sin(a) * raio * .5, vx:Math.cos(a) * v, vy:rnd(1.5, 3.2) * forca, vz:Math.sin(a) * v, g:2.2, arr:2.4,
          vida:rnd(.9, 1.5), s0:rnd(.16, .24), s1:rnd(.16, .24), forma:'leaf', giro:rnd(-6, 6), pal, u0:rnd(0, .4), u1:1, atraso:rnd(0, .1)}); }
    },
    // rastro de projétil (chamar a cada quadro na posição atual)
    rastro(p, pal = 'luz', forma = 'puff', tam = .2, n = 1, sol = false) {
      p = pv(p);
      for (let i = 0; i < n; i++) emitir(sol ? NORM : ADD, {x:p.x + rnd(-.04, .04), y:p.y + rnd(-.04, .04), z:p.z + rnd(-.04, .04), vx:rnd(-.25, .25), vy:rnd(0, .4), vz:rnd(-.25, .25), arr:2,
        vida:rnd(.22, .4), s0:tam, s1:tam * .2, forma, pal, u0:.05, u1:.8, modo:sol ? 'encolhe' : 'some', chao:false, b:sol ? .65 : .8});
    },
    // aura em volta do herói (chamar a cada quadro com dt): partículas sobem ou giram
    aura(p, dt, pal = 'ouro', taxa = 20, raio = .55, forma = 'star', tam = .14, sobe = 1.2) {
      p = pv(p); let n = taxa * dt; while (n > 0) { if (n < 1 && Math.random() > n) break; n--;
        const a = rnd(0, 6.283), r = raio * rnd(.6, 1);
        emitir(ADD, {x:p.x + Math.cos(a) * r, y:rnd(.1, 1.3), z:p.z + Math.sin(a) * r, vx:-Math.sin(a) * .6, vy:sobe * rnd(.6, 1.3), vz:Math.cos(a) * .6, arr:1, vida:rnd(.5, .9), s0:tam, s1:tam * .2,
          forma, rot:forma === 'star' ? rnd(-.4, .4) : undefined, pal, u0:0, u1:.7, modo:'some'}); }
    },
    // rajada de vento de um soco: riscos brancos rápidos num cone para a frente, um anel de ar que abre em volta do
    // punho e sopros claros que seguem o golpe (dir: vetor unitário; k: força)
    rajada(p, dir, k = 1) {
      p = pv(p); const dx = dir.x, dy = dir.y || 0, dz = dir.z, lx = -dz, lz = dx;   // l: lado (perpendicular no chão)
      for (let i = 0; i < Math.round(24 * k); i++) { const a = rnd(0, 6.283), r = rnd(0, .4) * k, cx = Math.cos(a) * r, cy = Math.sin(a) * r, v = rnd(11, 19) * (.8 + .2 * k);
        emitir(ADD, {x:p.x + lx * cx + dx * rnd(-.1, .2), y:p.y + cy, z:p.z + lz * cx + dz * rnd(-.1, .2), vx:(dx + lx * cx * .5) * v, vy:(dy + cy * .5) * v, vz:(dz + lz * cx * .5) * v, arr:4.5,
          vida:rnd(.14, .28), s0:rnd(.5, .8) * k, s1:.14, forma:'streak', estica:9, orienta:true, pal:'vento', u0:0, u1:.7, a:.85, modo:'some', chao:false}); }
      const n = Math.round(14 + 6 * k);
      for (let i = 0; i < n; i++) { const a = i / n * 6.283, cx = Math.cos(a), cy = Math.sin(a), v = rnd(4.5, 6) * k;
        emitir(ADD, {x:p.x + dx * .25 + lx * cx * .12, y:p.y + cy * .12, z:p.z + dz * .25 + lz * cx * .12, vx:lx * cx * v + dx * 3.5, vy:cy * v, vz:lz * cx * v + dz * 3.5, arr:5,
          vida:.24, s0:.5 * k, s1:.1, forma:'streak', estica:5, orienta:true, pal:'vento', u0:0, u1:.6, a:.8, modo:'some', chao:false}); }
      for (let i = 0; i < Math.round(10 * k); i++) { const v = rnd(5, 11);
        emitir(NORM, {x:p.x + dx * rnd(.1, .5), y:p.y + rnd(-.15, .15), z:p.z + dz * rnd(.1, .5), vx:dx * v + rnd(-.6, .6), vy:rnd(-.2, .6), vz:dz * v + rnd(-.6, .6), arr:4,
          vida:rnd(.32, .55), s0:.2 * k, s1:rnd(.6, .95) * k, pal:'fumacaClara', a:.6, forma:'puff', chao:false}); }
    },
    // onda de poeira rente ao chão (chute, pisão): um anel de nuvens que abre até 'raio' metros; com dir, só um leque
    // para a frente (abre: metade do ângulo, em radianos)
    ondaPoeira(p, raio = 2.5, k = 1, dir = null, abre = 1.9) {
      p = pv(p); const base = dir ? Math.atan2(dir.z, dir.x) : 0, n = Math.round((dir ? 16 : 26) * k);
      for (let i = 0; i < n; i++) { const a = dir ? base + (i / (n - 1) - .5) * 2 * abre : i / n * 6.283 + rnd(-.08, .08), v = raio * rnd(2.6, 3.3);
        for (let j = 0; j < 2; j++) emitir(NORM, {x:p.x + Math.cos(a) * .3, y:rnd(.08, .22) + j * .16, z:p.z + Math.sin(a) * .3, vx:Math.cos(a) * v * (1 - j * .25), vy:rnd(.4, 1.3) + j * .6,
          vz:Math.sin(a) * v * (1 - j * .25), arr:3.4, g:-.3, vida:rnd(.55, .9), s0:rnd(.22, .34), s1:rnd(.7, 1.05) * Math.max(.8, k), pal:'poeira', a:.95, forma:Math.random() < .75 ? 'puff' : 'hex', atraso:j * .03}); }
      for (let i = 0; i < Math.round(7 * k); i++) { const a = dir ? base + rnd(-abre, abre) : rnd(0, 6.283), v = rnd(2, 4.5);
        emitir(NORM, {x:p.x, y:.12, z:p.z, vx:Math.cos(a) * v, vy:rnd(2.5, 4.5), vz:Math.sin(a) * v, g:12, arr:.5, vida:rnd(.6, .9), s0:rnd(.08, .14), s1:rnd(.08, .14), forma:'hex', pal:'terra', giro:rnd(-8, 8), u0:0, u1:.9}); }
    },
    // vento que gira em volta (redemoinho)
    vento(p, dt, raio = 1.6, taxa = 40, pal = 'vento', sentido = 1) {
      p = pv(p); let n = taxa * dt; while (n > 0) { if (n < 1 && Math.random() > n) break; n--;
        const a = rnd(0, 6.283), r = raio * rnd(.7, 1.1), v = rnd(5, 8) * sentido;
        emitir(ADD, {x:p.x + Math.cos(a) * r, y:rnd(.3, 1.5), z:p.z + Math.sin(a) * r, vx:-Math.sin(a) * v, vy:rnd(0, .5), vz:Math.cos(a) * v, arr:2.5, vida:rnd(.16, .3), s0:.34, s1:.12,
          forma:'streak', estica:7, orienta:true, pal, u0:0, u1:.6, a:.7, modo:'some'}); }
    },
    // ---- quadro a quadro
    update(dt) {
      if (dt <= 0) return;
      simular(ADD, dt); simular(NORM, dt);
      for (let i = efeitos.length - 1; i >= 0; i--) { const e = efeitos[i]; e.t += dt; const u = e.t / e.dur;
        if (u >= 1) { soltar(e); efeitos.splice(i, 1); } else e.tick(u, dt, e); }
      for (let i = pedidos.length - 1; i >= 0; i--) { const l = pedidos[i]; l.t += dt; if (l.t >= l.dur) pedidos.splice(i, 1); }
    },
    desenhar(camera, renderer) {
      encher(ADD); encher(NORM);
      const esc = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)), asp = renderer.domElement.width / Math.max(1, renderer.domElement.height);
      for (const S of [ADD, NORM]) { S.mat.uniforms.escala.value = esc; S.mat.uniforms.aspecto.value = asp; }
    },
    // as luzes mais fortes do momento (o jogo tem poucas para dividir)
    luzes(fn, max = 3) {
      const l = pedidos.map(q => ({q, f:q.forca * (1 - q.t / q.dur) ** 2})).sort((a, b) => b.f - a.f).slice(0, max);
      for (const {q, f} of l) fn(q.p, f, q.alcance);
    },
    luz, contagem:() => ({brilho:ADD.n, solido:NORM.n, malhas:efeitos.length}),
    limpar() { ADD.n = 0; NORM.n = 0; for (const e of efeitos) soltar(e); efeitos.length = 0; pedidos.length = 0; },
  };
  return api;
}

export { criarPolyFX };
