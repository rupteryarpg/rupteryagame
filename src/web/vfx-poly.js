/* Rupterya · efeitos das habilidades com cara de VFX 3D (como o PolyFX do Rupterya low poly)
 * Arquivo próprio, carregado depois do jogo. Só desenha: dano, custo, recarga e alcance seguem iguais.
 * - Partículas com brilho aditivo (bolinha, hexágono, estrela de 4 pontas, faísca esticada, anel, cruz, folha,
 *   ponto) e sólidas com sombra de desenho (labaredas, fumaça, poeira, pedras), cor em degradê ao longo da vida.
 * - Malhas 2D: clarão, onda de choque no chão, círculo mágico girando, coluna de luz, corte em meia-lua, feixe,
 *   domo de escudo, rachaduras em brasa e espinhos de pedra.
 * - Alguns pixels quadrados de apoio (faíscas e brasas nítidas) para casar com o pixel art do jogo.
 * O Samurai mantém os cortes próprios dele; os efeitos daqui somam a eles.
 * v3 (poly-3): as outras classes ficaram mais limpas e medievais (escudo de brasão, runas simples, aço, fogo,
 *   luz e pedra; sem hexágonos nem domo). O Samurai ficou exatamente como estava.
 */
(function () {
  "use strict";
  if (typeof skill !== "function" || typeof samAirFX !== "function") return;

  const M = 24; // pixels por metro (os números das receitas são em metros, como no jogo 3D)
  const SQ = 0.5; // achatamento do chão
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (k) => 1 - Math.pow(1 - k, 3);
  const now = () => worldTime;

  // ---------------------------------------------------------------- paletas (cor, brilho; brilho > 1 acende o halo)
  const PALETAS = {
    fogo: [["#ffffff", 2.4], ["#fff0a0", 2.1], ["#ffc23a", 1.8], ["#ff7a1a", 1.5], ["#d8341a", 1.05], ["#3a1410", 0.55]],
    brasa: [["#fff0a0", 2.2], ["#ff9a2a", 1.8], ["#ff4a1a", 1.4], ["#801a10", 0.9]],
    bronze: [["#ffffff", 2.3], ["#ffe6b0", 2.1], ["#ffb85a", 1.8], ["#d8782a", 1.35], ["#6e3416", 0.9]],
    fumaca: [["#9c968f", 1], ["#6c6762", 0.9], ["#45413d", 0.85]],
    fumacaClara: [["#ece8df", 1.05], ["#c4beb3", 1], ["#9a958c", 0.95]],
    poeira: [["#d8c19a", 1.05], ["#b59b74", 1], ["#8a7454", 0.95]],
    terra: [["#8f6d4a", 1], ["#664c33", 0.95], ["#45331f", 0.9]],
    pedra: [["#a7a2a0", 1], ["#7d7876", 0.95], ["#4e4a49", 0.9]],
    aco: [["#ffffff", 2.5], ["#eef6ff", 2.25], ["#b8d4ff", 1.85], ["#6a8ad8", 1.25], ["#2a3a78", 0.85]],
    escudo: [["#ffffff", 2.3], ["#d6ecff", 2.1], ["#7fb4ff", 1.8], ["#3a6ad8", 1.35], ["#1a2e70", 0.9]],
    natureza: [["#ffffff", 2.2], ["#e6ffd0", 2.05], ["#9dff6a", 1.85], ["#4fc46a", 1.35], ["#1f6a34", 0.9]],
    folha: [["#c4f27a", 1.05], ["#86c94f", 1], ["#5c9a36", 0.95], ["#3f6e26", 0.9]],
    vento: [["#ffffff", 1.7], ["#e2f0ff", 1.4], ["#a8c8e8", 1.1]],
    raiva: [["#ffffff", 2.3], ["#ffd2b8", 2.1], ["#ff6a3a", 1.8], ["#d8261a", 1.35], ["#5a0c08", 0.85]],
    ciano: [["#ffffff", 2.4], ["#dcfffb", 2.2], ["#7af2ea", 1.9], ["#2ab8c8", 1.4], ["#0e4a66", 0.9]],
    ouro: [["#ffffff", 2.4], ["#fff2b8", 2.2], ["#ffd24a", 1.95], ["#ff9d1a", 1.55], ["#a8560a", 1]],
    luz: [["#ffffff", 2.6], ["#fff6d6", 2.2], ["#ffe08a", 1.8]],
    cura: [["#ffffff", 2.3], ["#dcffe6", 2.15], ["#7dff9a", 1.95], ["#2fc46a", 1.45]],
    sangue: [["#ffffff", 2.3], ["#ffd0d6", 2.1], ["#ff4a6a", 1.85], ["#c2163a", 1.35], ["#4a0614", 0.85]],
    sakura: [["#ffe6ee", 1.05], ["#ffb8cc", 1], ["#f07aa0", 0.95]],
  };
  const hexRGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const PAL = {};
  for (const k in PALETAS) PAL[k] = PALETAS[k].map(([h, b]) => [hexRGB(h), b]);
  // cor da paleta em u (0..1), quantizada em 12 degraus para reaproveitar os desenhos
  function amostra(nome, u) {
    const p = PAL[nome] || PAL.luz;
    u = clamp(u, 0, 1);
    const q = Math.round(u * 11) / 11,
      f = q * (p.length - 1),
      i = Math.min(p.length - 2, Math.floor(f)),
      t = f - i,
      a = p[i],
      b = p[i + 1] || a;
    const r = Math.round(lerp(a[0][0], b[0][0], t)),
      g = Math.round(lerp(a[0][1], b[0][1], t)),
      bl = Math.round(lerp(a[0][2], b[0][2], t));
    return { key: nome + q, rgb: [r, g, bl], css: `rgb(${r},${g},${bl})`, b: lerp(a[1], b[1], t) };
  }
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const claro = (c, k) => c.map((v) => Math.round(v + (255 - v) * k));
  const escuro = (c, k) => c.map((v) => Math.round(v * (1 - k)));

  // ---------------------------------------------------------------- desenhos guardados (uma vez por forma e cor)
  const cache = new Map();
  function tela(t, fn) {
    const c = document.createElement("canvas");
    c.width = c.height = t;
    fn(c.getContext("2d"), t);
    return c;
  }
  function spr(forma, cor, solido) {
    const key = forma + "|" + cor.key + "|" + (solido ? 1 : 0);
    let s = cache.get(key);
    if (s) return s;
    const rgb = cor.rgb;
    s = tela(64, (g, t) => {
      const h = t / 2;
      g.translate(h, h);
      if (forma === "puff" && !solido) {
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, h);
        gr.addColorStop(0, rgba(claro(rgb, 0.55), 1));
        gr.addColorStop(0.25, rgba(rgb, 0.85));
        gr.addColorStop(0.6, rgba(rgb, 0.3));
        gr.addColorStop(1, rgba(rgb, 0));
        g.fillStyle = gr;
        g.fillRect(-h, -h, t, t);
      } else if (forma === "puff") {
        // bolinha sólida com sombra de desenho (luz em cima à esquerda, borda escura)
        g.fillStyle = rgba(escuro(rgb, 0.28), 1);
        g.beginPath();
        g.arc(0, 0, h * 0.94, 0, TAU);
        g.fill();
        g.fillStyle = rgba(rgb, 1);
        g.beginPath();
        g.arc(-h * 0.05, -h * 0.07, h * 0.82, 0, TAU);
        g.fill();
        g.fillStyle = rgba(claro(rgb, 0.3), 1);
        g.beginPath();
        g.arc(-h * 0.25, -h * 0.28, h * 0.42, 0, TAU);
        g.fill();
      } else if (forma === "hex") {
        g.beginPath();
        for (let i = 0; i < 6; i++) g.lineTo(Math.cos((i / 6) * TAU + 0.52) * h * 0.86, Math.sin((i / 6) * TAU + 0.52) * h * 0.86);
        g.closePath();
        if (solido) {
          g.fillStyle = rgba(escuro(rgb, 0.22), 1);
          g.fill();
          g.save();
          g.clip();
          g.fillStyle = rgba(claro(rgb, 0.22), 1);
          g.fillRect(-h, -h, t, h * 0.9);
          g.restore();
        } else {
          const gr = g.createRadialGradient(0, 0, 0, 0, 0, h);
          gr.addColorStop(0, rgba(claro(rgb, 0.5), 1));
          gr.addColorStop(0.7, rgba(rgb, 0.8));
          gr.addColorStop(1, rgba(rgb, 0.2));
          g.fillStyle = gr;
          g.fill();
        }
      } else if (forma === "star") {
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, h * 0.45);
        gr.addColorStop(0, rgba([255, 255, 255], 1));
        gr.addColorStop(1, rgba(rgb, 0));
        g.fillStyle = rgba(rgb, 1);
        g.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU - Math.PI / 2,
            r = i % 2 ? h * 0.16 : h;
          g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        g.closePath();
        g.fill();
        g.fillStyle = gr;
        g.fillRect(-h, -h, t, t);
      } else if (forma === "ring") {
        g.strokeStyle = rgba(rgb, 1);
        g.lineWidth = t * 0.09;
        g.beginPath();
        g.arc(0, 0, h * 0.72, 0, TAU);
        g.stroke();
        g.strokeStyle = rgba(claro(rgb, 0.6), 1);
        g.lineWidth = t * 0.03;
        g.stroke();
      } else if (forma === "plus") {
        g.fillStyle = rgba(rgb, 1);
        g.fillRect(-h * 0.24, -h * 0.82, h * 0.48, h * 1.64);
        g.fillRect(-h * 0.82, -h * 0.24, h * 1.64, h * 0.48);
        g.fillStyle = rgba(claro(rgb, 0.6), 1);
        g.fillRect(-h * 0.1, -h * 0.6, h * 0.2, h * 1.2);
        g.fillRect(-h * 0.6, -h * 0.1, h * 1.2, h * 0.2);
      } else if (forma === "leaf") {
        g.fillStyle = rgba(rgb, 1);
        g.beginPath();
        g.ellipse(0, 0, h * 0.9, h * 0.42, 0, 0, TAU);
        g.fill();
        g.fillStyle = rgba(claro(rgb, 0.25), 1);
        g.beginPath();
        g.ellipse(0, -h * 0.12, h * 0.7, h * 0.2, 0, 0, TAU);
        g.fill();
        g.strokeStyle = rgba(escuro(rgb, 0.35), 1);
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(-h * 0.85, 0);
        g.lineTo(h * 0.85, 0);
        g.stroke();
      } else {
        // ponto
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, h);
        gr.addColorStop(0, rgba(claro(rgb, 0.7), 1));
        gr.addColorStop(0.45, rgba(rgb, 1));
        gr.addColorStop(1, rgba(rgb, 0));
        g.fillStyle = gr;
        g.fillRect(-h, -h, t, t);
      }
    });
    cache.set(key, s);
    return s;
  }
  // onda (anel no chão com borda clara), círculo de runas, coluna de luz, domo
  function sprOnda(cor) {
    const key = "onda|" + cor.key;
    if (cache.has(key)) return cache.get(key);
    const rgb = cor.rgb;
    const s = tela(256, (g, t) => {
      const h = t / 2,
        gr = g.createRadialGradient(h, h, 0, h, h, h);
      gr.addColorStop(0, rgba(rgb, 0));
      gr.addColorStop(0.5, rgba(rgb, 0.04));
      gr.addColorStop(0.8, rgba(rgb, 0.35));
      gr.addColorStop(0.92, rgba(rgb, 0.9));
      gr.addColorStop(0.955, rgba(claro(rgb, 0.7), 1));
      gr.addColorStop(1, rgba(rgb, 0));
      g.fillStyle = gr;
      g.fillRect(0, 0, t, t);
    });
    cache.set(key, s);
    return s;
  }
  function sprCirculo(cor) {
    const key = "circ|" + cor.key;
    if (cache.has(key)) return cache.get(key);
    const rgb = cor.rgb,
      cl = rgba(claro(rgb, 0.5), 1),
      cc = rgba(rgb, 1);
    const s = tela(256, (g, t) => {
      const h = t / 2;
      g.translate(h, h);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, h);
      gr.addColorStop(0, rgba(rgb, 0.22));
      gr.addColorStop(0.85, rgba(rgb, 0.12));
      gr.addColorStop(1, rgba(rgb, 0));
      g.fillStyle = gr;
      g.fillRect(-h, -h, t, t);
      g.shadowColor = cc;
      g.shadowBlur = 8;
      g.strokeStyle = cl;
      for (const [r, w] of [[0.96, 4], [0.86, 2], [0.56, 3], [0.48, 1.5]]) {
        g.lineWidth = w;
        g.beginPath();
        g.arc(0, 0, h * r, 0, TAU);
        g.stroke();
      }
      // runas entre os dois anéis de fora
      g.lineWidth = 2.2;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU;
        g.save();
        g.rotate(a);
        g.translate(0, -h * 0.91);
        g.beginPath();
        const k = i % 4;
        if (k === 0) { g.moveTo(-4, -3); g.lineTo(0, 3); g.lineTo(4, -3); }
        else if (k === 1) { g.moveTo(0, -4); g.lineTo(0, 4); g.moveTo(-3, 0); g.lineTo(3, 0); }
        else if (k === 2) { g.arc(0, 0, 3, 0, TAU); }
        else { g.moveTo(-4, 3); g.lineTo(0, -3); g.lineTo(4, 3); }
        g.stroke();
        g.restore();
      }
      // estrela de seis pontas
      g.lineWidth = 2.5;
      for (const off of [0, Math.PI / 3]) {
        g.beginPath();
        for (let i = 0; i <= 3; i++) {
          const a = off + (i / 3) * TAU - Math.PI / 2;
          g.lineTo(Math.cos(a) * h * 0.86, Math.sin(a) * h * 0.86);
        }
        g.stroke();
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU - Math.PI / 2;
        g.beginPath();
        g.arc(Math.cos(a) * h * 0.86, Math.sin(a) * h * 0.86, 6, 0, TAU);
        g.stroke();
      }
    });
    cache.set(key, s);
    return s;
  }
  function sprColuna(cor) {
    const key = "col|" + cor.key;
    if (cache.has(key)) return cache.get(key);
    const rgb = cor.rgb;
    const s = document.createElement("canvas");
    s.width = 64;
    s.height = 256;
    const g = s.getContext("2d");
    const gx = g.createLinearGradient(0, 0, 64, 0);
    gx.addColorStop(0, rgba(rgb, 0));
    gx.addColorStop(0.25, rgba(rgb, 0.55));
    gx.addColorStop(0.45, rgba(claro(rgb, 0.75), 1));
    gx.addColorStop(0.55, rgba(claro(rgb, 0.75), 1));
    gx.addColorStop(0.75, rgba(rgb, 0.55));
    gx.addColorStop(1, rgba(rgb, 0));
    g.fillStyle = gx;
    g.fillRect(0, 0, 64, 256);
    g.globalCompositeOperation = "destination-in";
    const gy = g.createLinearGradient(0, 0, 0, 256);
    gy.addColorStop(0, "rgba(0,0,0,0)");
    gy.addColorStop(0.55, "rgba(0,0,0,0.55)");
    gy.addColorStop(0.95, "rgba(0,0,0,1)");
    gy.addColorStop(1, "rgba(0,0,0,0.6)");
    g.fillStyle = gy;
    g.fillRect(0, 0, 64, 256);
    cache.set(key, s);
    return s;
  }
  function sprDomo(cor) {
    const key = "domo|" + cor.key;
    if (cache.has(key)) return cache.get(key);
    const rgb = cor.rgb;
    const s = tela(128, (g, t) => {
      const h = t / 2;
      g.translate(h, h);
      const gr = g.createRadialGradient(0, 0, h * 0.2, 0, 0, h);
      gr.addColorStop(0, rgba(rgb, 0.05));
      gr.addColorStop(0.75, rgba(rgb, 0.22));
      gr.addColorStop(0.94, rgba(claro(rgb, 0.5), 0.85));
      gr.addColorStop(1, rgba(rgb, 0));
      g.fillStyle = gr;
      g.beginPath();
      g.arc(0, 0, h, 0, TAU);
      g.fill();
      // grade de hexágonos
      g.save();
      g.beginPath();
      g.arc(0, 0, h * 0.95, 0, TAU);
      g.clip();
      g.strokeStyle = rgba(claro(rgb, 0.4), 0.45);
      g.lineWidth = 1.2;
      const r = 9;
      for (let y = -h; y < h + r; y += r * 1.5)
        for (let x = -h; x < h + r; x += r * 1.732) {
          const ox = x + ((Math.round((y + h) / (r * 1.5)) % 2) * r * 0.866);
          g.beginPath();
          for (let i = 0; i < 6; i++) g.lineTo(ox + Math.cos((i / 6) * TAU + 0.52) * r, y + Math.sin((i / 6) * TAU + 0.52) * r);
          g.closePath();
          g.stroke();
        }
      g.restore();
      // reflexo
      g.fillStyle = "rgba(255,255,255,0.25)";
      g.beginPath();
      g.ellipse(-h * 0.35, -h * 0.45, h * 0.28, h * 0.12, -0.6, 0, TAU);
      g.fill();
    });
    cache.set(key, s);
    return s;
  }

  // ---------------------------------------------------------------- partículas
  let parts = [];
  // o: x, y (chão, px) z (altura, m) vx vy vz (m/s) g arr vida s0 s1 (m) forma pal u0 u1 a solido estica orienta rot giro atraso modo
  function emitir(o) {
    const q = Object.assign(
      { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, arr: 0, vida: 0.5, s0: 0.2, s1: 0.05, forma: "puff", pal: "luz", u0: 0, u1: 0.8, a: 1, solido: false, estica: 1, orienta: false, rot: 0, giro: 0, atraso: 0, modo: "some", chao: true, t: 0 },
      o,
    );
    if (o.rot == null) q.rot = rnd(0, TAU);
    if (parts.length < 1400) parts.push(q);
  }
  function simular(dt) {
    for (const q of parts) {
      if (q.atraso > 0) {
        q.atraso -= dt;
        continue;
      }
      q.t += dt;
      if (q.arr) {
        const f = Math.exp(-q.arr * dt);
        q.vx *= f;
        q.vy *= f;
        q.vz *= f;
      }
      q.vz -= q.g * dt;
      q.x += q.vx * M * dt;
      q.y += q.vy * M * dt;
      q.z += q.vz * dt;
      if (q.chao && q.z < 0) {
        q.z = 0;
        q.vz = -q.vz * 0.3;
        q.vx *= 0.6;
        q.vy *= 0.6;
      }
      q.rot += q.giro * dt;
    }
    parts = parts.filter((q) => q.t < q.vida);
  }
  function desenharParts(c, solidos) {
    for (const q of parts) {
      if (q.atraso > 0 || q.solido !== solidos) continue;
      const u = q.t / q.vida,
        cor = amostra(q.pal, lerp(q.u0, q.u1, u)),
        s = lerp(q.s0, q.s1, q.modo === "encolhe" ? u * u : u) * M,
        x = q.x,
        y = q.y - q.z * M;
      let a = q.a;
      if (q.modo === "some") a *= u < 0.15 ? u / 0.15 + 0.3 : 1 - Math.pow((u - 0.15) / 0.85, 1.4);
      else if (u > 0.75) a *= (1 - u) / 0.25;
      a = clamp(a, 0, 1);
      if (a <= 0.01 || s < 0.4) continue;
      c.globalAlpha = a;
      if (q.forma === "pix") {
        // pixel quadrado nítido de apoio
        const k = Math.max(2, Math.round(s));
        c.fillStyle = cor.css;
        c.fillRect(Math.round(x - k / 2), Math.round(y - k / 2), k, k);
        if (cor.b > 1.6 && !solidos) {
          c.fillStyle = "rgba(255,255,255,0.85)";
          c.fillRect(Math.round(x - k / 2), Math.round(y - k / 2), Math.max(1, k - 1), Math.max(1, k - 1));
        }
        continue;
      }
      if (q.forma === "streak") {
        const vx = q.vx * M,
          vy = q.vy * M - q.vz * M,
          v = Math.hypot(vx, vy) || 1,
          L = Math.max(s * 1.2, Math.min(s * q.estica * 1.6, v * 0.05 * q.estica)),
          ux = vx / v,
          uy = vy / v;
        c.lineCap = "round";
        c.strokeStyle = cor.css;
        c.lineWidth = Math.max(1, s * 0.5);
        c.beginPath();
        c.moveTo(x - ux * L, y - uy * L);
        c.lineTo(x, y);
        c.stroke();
        if (cor.b > 1.5) {
          c.strokeStyle = "rgba(255,255,255,0.9)";
          c.lineWidth = Math.max(0.8, s * 0.2);
          c.beginPath();
          c.moveTo(x - ux * L * 0.6, y - uy * L * 0.6);
          c.lineTo(x, y);
          c.stroke();
        }
        continue;
      }
      const im = spr(q.forma, cor, solidos);
      if (!solidos && cor.b > 1.6 && q.forma !== "dot") {
        // halo (o "bloom" do jogo 3D)
        c.globalAlpha = a * 0.22 * (cor.b - 1.2);
        const h = spr("puff", cor, false),
          hs = s * 2.6;
        c.drawImage(h, x - hs, y - hs, hs * 2, hs * 2);
        c.globalAlpha = a;
      }
      if (q.forma === "puff" || q.forma === "dot" || q.forma === "ring") c.drawImage(im, x - s, y - s, s * 2, s * 2);
      else {
        c.save();
        c.translate(x, y);
        c.rotate(q.rot);
        c.drawImage(im, -s, -s, s * 2, s * 2);
        c.restore();
      }
    }
    c.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- malhas (efeitos com tempo e desenho próprios)
  let efeitos = [];
  // camada: "chao" (debaixo dos bonecos) ou "ar"; draw(c, u, t, e); tick(dt, u, e)
  function efeito(camada, dur, draw, extra) {
    const e = Object.assign({ camada, dur, draw, t: 0, nasce: 0 }, extra || {});
    efeitos.push(e);
    return e;
  }
  function depois(seg, fn) {
    efeito("nenhuma", seg, null, { fim: fn });
  }
  function aditivo(c, fn) {
    c.save();
    c.globalCompositeOperation = "lighter";
    fn();
    c.restore();
  }
  const FX = {
    clarao(x, y, z, tam, pal = "luz", dur = 0.18, forte = 1) {
      const cor = amostra(pal, 0.2);
      efeito("ar", dur, (c, u) =>
        aditivo(c, () => {
          const r = tam * M * (0.5 + 0.6 * ease(u));
          c.globalAlpha = Math.pow(1 - u, 1.6) * 0.62 * clamp(forte, 0, 1);
          c.drawImage(spr("puff", cor, false), x - r, y - z * M - r, r * 2, r * 2);
          c.globalAlpha = Math.pow(1 - u, 2) * 0.55;
          const r2 = r * 0.35;
          c.drawImage(spr("dot", amostra("luz", 0), false), x - r2, y - z * M - r2, r2 * 2, r2 * 2);
        }),
      );
    },
    onda(x, y, raio = 2, pal = "fogo", dur = 0.45, atraso = 0) {
      const go = () =>
        efeito("chao", dur, (c, u) =>
          aditivo(c, () => {
            const k = 1 - Math.pow(1 - u, 3),
              r = (0.15 + raio * k) * M;
            c.globalAlpha = 0.95 * Math.pow(1 - u, 1.3);
            c.drawImage(sprOnda(amostra(pal, 0.15 + u * 0.5)), x - r, y - r * SQ, r * 2, r * 2 * SQ);
          }),
        );
      atraso ? depois(atraso, go) : go();
    },
    circulo(x, y, raio = 2, pal = "aco", dur = 1.2, gira = 0.6, forte = 1) {
      const r0 = rnd(0, TAU);
      efeito("chao", dur, (c, u, t) =>
        aditivo(c, () => {
          const entra = Math.min(1, t / 0.18),
            sai = u > 0.7 ? (1 - u) / 0.3 : 1,
            r = raio * M * (0.82 + 0.18 * ease(entra));
          c.globalAlpha = entra * sai * forte * (0.8 + 0.2 * Math.sin(t * 9));
          c.translate(x, y);
          c.scale(1, SQ);
          c.rotate(r0 + t * gira);
          c.drawImage(sprCirculo(amostra(pal, 0.3)), -r, -r, r * 2, r * 2);
        }),
      );
    },
    coluna(x, y, raio = 0.9, alt = 5, pal = "ouro", dur = 1.1) {
      const cor = amostra(pal, 0.3);
      efeito("ar", dur, (c, u, t) =>
        aditivo(c, () => {
          const k = Math.min(1, t / 0.15),
            w = raio * M * (1 - 0.45 * u),
            h = alt * M * (0.3 + 0.7 * k);
          c.globalAlpha = (u < 0.12 ? u / 0.12 : 1 - (u - 0.12) / 0.88) * 0.9;
          c.drawImage(sprColuna(cor), x - w, y - h, w * 2, h);
          c.globalAlpha *= 0.8;
          const g = spr("puff", cor, false);
          c.drawImage(g, x - w * 1.8, y - w * 0.8, w * 3.6, w * 1.6);
        }),
      );
    },
    // corte em meia-lua deitado no chão, de frente para 'rot' (radianos na tela); abre ±arco; sentido 1 ou -1
    corte(x, y, z, rot, raio, arco, pal = "aco", dur = 0.26, sentido = 1, dentro = 0.42, giro = 0, inclina = SQ) {
      const cor = amostra(pal, 0.2),
        borda = amostra(pal, 0.05),
        fundo = amostra(pal, 0.55);
      let ang = rot;
      efeito(
        "ar",
        dur,
        (c, u) =>
          aditivo(c, () => {
            const prog = Math.min(1.8, u * 2.6),
              cab = Math.min(1, prog),
              cau = Math.max(0, prog - 0.8),
              alfa = u < 0.55 ? 1 : (1 - u) / 0.45,
              R = raio * M * (1 + 0.12 * u),
              n = 28,
              ext = [],
              inn = [];
            if (cab - cau <= 0.02) return;
            for (let i = 0; i <= n; i++) {
              const s = cau + ((cab - cau) * i) / n,
                f = sentido > 0 ? -arco + 2 * arco * s : arco - 2 * arco * s,
                pos = (s - cau) / Math.max(0.001, cab - cau),
                grossura = (1 - dentro) * Math.pow(Math.sin(Math.PI * Math.min(1, pos * 0.9 + 0.05)), 0.7) * (0.35 + 0.65 * pos),
                ri = 1 - grossura;
              ext.push([Math.cos(f), Math.sin(f)]);
              inn.push([Math.cos(f) * ri, Math.sin(f) * ri]);
            }
            c.translate(x, y - z * M);
            c.scale(1, inclina);
            c.rotate(ang);
            c.scale(R, R);
            c.beginPath();
            c.moveTo(ext[0][0], ext[0][1]);
            for (const q of ext) c.lineTo(q[0], q[1]);
            for (let i = inn.length - 1; i >= 0; i--) c.lineTo(inn[i][0], inn[i][1]);
            c.closePath();
            const gr = c.createRadialGradient(0, 0, dentro * 0.9, 0, 0, 1);
            gr.addColorStop(0, rgba(fundo.rgb, 0));
            gr.addColorStop(0.55, rgba(fundo.rgb, 0.35));
            gr.addColorStop(0.85, rgba(cor.rgb, 0.9));
            gr.addColorStop(0.96, rgba(claro(borda.rgb, 0.8), 1));
            gr.addColorStop(1, rgba(borda.rgb, 0.6));
            c.globalAlpha = alfa;
            c.fillStyle = gr;
            c.fill();
          }),
        {
          tick(dt, u) {
            ang += giro * dt;
            if (u < 0.5 && Math.random() < 0.7) {
              const s = Math.min(1, u * 2.6),
                f = ang + (sentido > 0 ? -arco + 2 * arco * s : arco - 2 * arco * s),
                R = raio * M;
              emitir({ x: x + Math.cos(f) * R, y: y + Math.sin(f) * R * inclina, z, vx: rnd(-1, 1), vy: rnd(-1, 1), vz: rnd(0.5, 2), g: 6, vida: rnd(0.2, 0.4), s0: 0.12, s1: 0.06, forma: "pix", pal, u0: 0, u1: 0.6 });
            }
          },
        },
      );
    },
    // feixe de luz de a até b (px), afina e some
    feixe(x0, y0, x1, y1, pal = "ciano", dur = 0.22, larg = 0.5) {
      const cor = amostra(pal, 0.25),
        fun = amostra(pal, 0.6);
      efeito("ar", dur, (c, u) =>
        aditivo(c, () => {
          const k = 1 - u,
            w = larg * M * (0.4 + 0.6 * k);
          c.lineCap = "round";
          for (const [ww, a, cc] of [[w * 2.6, 0.18, fun.css], [w * 1.5, 0.4, cor.css], [w * 0.7, 0.85, cor.css], [w * 0.3, 1, "#ffffff"]]) {
            c.globalAlpha = a * k;
            c.strokeStyle = cc;
            c.lineWidth = Math.max(1, ww);
            c.beginPath();
            c.moveTo(x0, y0);
            c.lineTo(x1, y1);
            c.stroke();
          }
        }),
      );
    },
    domo(dono, dur, pal = "escudo", rx = 1.25, ry = 1.45) {
      const cor = amostra(pal, 0.3);
      return efeito(
        "ar",
        dur,
        (c, u, t) =>
          aditivo(c, () => {
            const entra = Math.min(1, t / 0.2),
              sai = u > 0.85 ? (1 - u) / 0.15 : 1,
              pisca = dono.piscou && now() - dono.piscou < 0.2 ? 1 + (0.2 - (now() - dono.piscou)) * 5 : 1;
            c.globalAlpha = clamp(entra * sai * (0.55 + 0.1 * Math.sin(t * 6)) * pisca, 0, 1);
            const w = rx * M * (0.7 + 0.3 * ease(entra)),
              h = ry * M * (0.7 + 0.3 * ease(entra));
            c.translate(p.x, p.y - h * 0.62);
            c.rotate(Math.sin(t * 0.8) * 0.15);
            c.drawImage(sprDomo(cor), -w, -h, w * 2, h * 2);
          }),
        { dono },
      );
    },
    // rachaduras em brasa que correm pelo chão
    rachaduras(x, y, raio, n, pal = "fogo", dur = 1.6) {
      const linhas = [];
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * TAU + rnd(-0.25, 0.25),
          pts = [[0, 0]];
        let a = a0,
          r = 0;
        const R = raio * rnd(0.6, 1);
        while (r < R) {
          r += rnd(0.25, 0.45);
          a += rnd(-0.35, 0.35);
          pts.push([Math.cos(a) * r, Math.sin(a) * r]);
          if (Math.random() < 0.15 && r < R * 0.7) {
            const b = a + rnd(0.6, 1) * (Math.random() < 0.5 ? -1 : 1);
            linhas.push([[Math.cos(a) * r, Math.sin(a) * r], [Math.cos(b) * (r + 0.5), Math.sin(b) * (r + 0.5)]]);
          }
        }
        linhas.push(pts);
      }
      const cor = amostra(pal, 0.25),
        fun = amostra(pal, 0.6);
      efeito("chao", dur, (c, u, t) => {
        const cresce = Math.min(1, t / 0.18),
          alfa = u < 0.5 ? 1 : 1 - (u - 0.5) / 0.5;
        c.lineCap = "round";
        c.lineJoin = "round";
        const desenha = (w, cc, a) => {
          c.strokeStyle = cc;
          c.lineWidth = w;
          c.globalAlpha = a * alfa;
          for (const L of linhas) {
            c.beginPath();
            const m = Math.max(2, Math.ceil(L.length * cresce));
            for (let i = 0; i < m; i++) c.lineTo(x + L[i][0] * M, y + L[i][1] * M * SQ);
            c.stroke();
          }
        };
        desenha(3, "rgba(30,18,12,0.85)", 1);
        aditivo(c, () => {
          desenha(6, fun.css, 0.35);
          desenha(2.5, cor.css, 0.9);
          desenha(1, "#ffffff", 0.7 * (1 - u));
        });
      });
    },
    // espinho de pedra que brota do chão (sólido, duas faces) e volta
    espinho(x, y, alt = 1.2, larg = 0.35, dur = 0.9, pal = "pedra", atraso = 0) {
      const go = () => {
        const inc = rnd(-0.25, 0.25),
          luz = amostra(pal, 0),
          meio = amostra(pal, 0.5),
          esc = amostra(pal, 1);
        FX.poeira(x, y, 3, 0.2, "poeira", 0.6);
        efeito("ar", dur, (c, u, t) => {
          const sobe = ease(Math.min(1, t / 0.1)),
            desce = u > 0.75 ? (1 - u) / 0.25 : 1,
            h = alt * M * sobe * desce,
            w = larg * M;
          c.translate(x, y);
          const tx = Math.sin(inc) * h;
          c.fillStyle = esc.css;
          c.beginPath();
          c.ellipse(0, 0, w * 1.1, w * 0.45, 0, 0, TAU);
          c.fill();
          c.fillStyle = meio.css;
          c.beginPath();
          c.moveTo(-w, 0);
          c.lineTo(tx, -h);
          c.lineTo(w * 0.15, w * 0.2);
          c.closePath();
          c.fill();
          c.fillStyle = luz.css;
          c.beginPath();
          c.moveTo(w * 0.15, w * 0.2);
          c.lineTo(tx, -h);
          c.lineTo(w, 0);
          c.closePath();
          c.fill();
        });
      };
      atraso ? depois(atraso, go) : go();
    },
    fantasma(x, y, dur, pal) {
      const snap = Object.assign({}, p, { x, y }),
        cor = amostra(pal, 0.35);
      efeito("chao", dur, (c, u) => {
        c.globalAlpha = 0.45 * (1 - u);
        try {
          sprite(c, snap, worldTime);
        } catch (e) {}
        aditivo(c, () => {
          c.globalAlpha = 0.5 * (1 - u);
          const r = 0.9 * M;
          c.drawImage(spr("puff", cor, false), x - r, y - 22 - r * 1.2, r * 2, r * 2.4);
        });
      });
    },
    estrelasGirando(m, dur, pal = "luz") {
      efeito("ar", dur, (c, u, t) => {
        if (m.dead) return;
        aditivo(c, () => {
          for (let i = 0; i < 3; i++) {
            const a = t * 5 + (i / 3) * TAU,
              s = 0.22 * M,
              x = m.x + Math.cos(a) * 12,
              y = m.y - 50 + Math.sin(a) * 4;
            c.globalAlpha = u > 0.85 ? (1 - u) / 0.15 : 1;
            c.save();
            c.translate(x, y);
            c.rotate(t * 3);
            c.drawImage(spr("star", amostra(pal, i * 0.3), false), -s, -s, s * 2, s * 2);
            c.restore();
          }
        });
      });
    },

    // ---------------------------------------------------------------- receitas (como no PolyFX)
    explosao(x, y, o = {}) {
      const k = o.r || 1,
        pal = o.pal || "fogo",
        solido = o.solido || pal,
        z = o.z ?? 0.4;
      FX.clarao(x, y, z + 0.3 * k, 1.7 * k, pal, 0.2);
      const n = o.n ?? Math.round(18 * k);
      for (let i = 0; i < n; i++) {
        const a = rnd(0, TAU),
          v = rnd(2.4, 4.6) * k;
        emitir({ x: x + Math.cos(a) * 4, y: y + Math.sin(a) * 2, z: z + rnd(0, 0.2), vx: Math.cos(a) * v, vy: Math.sin(a) * v * SQ, vz: rnd(0.4, 2.2), arr: 5, g: -0.8, vida: rnd(0.45, 0.8), s0: rnd(0.24, 0.38) * k, s1: rnd(0.5, 0.82) * k, forma: Math.random() < 0.55 ? "puff" : "hex", pal: solido, u0: 0.12, u1: 0.95, solido: true, modo: "encolhe" });
      }
      for (let i = 0; i < 4; i++) emitir({ x: x + rnd(-6, 6) * k, y: y + rnd(-3, 3) * k, z: z + 0.25, vz: 0.5, arr: 3, vida: 0.24, s0: 0.55 * k, s1: 0.9 * k, pal, u0: 0.1, u1: 0.4, a: 0.45 });
      if (o.fumaca !== false)
        for (let i = 0; i < Math.round(8 * k); i++) {
          const a = rnd(0, TAU);
          emitir({ x: x + Math.cos(a) * 12 * k, y: y + Math.sin(a) * 6 * k, z: 0.2, vx: Math.cos(a) * 1.2, vy: Math.sin(a) * 0.6, vz: rnd(0.6, 1.5), arr: 1.6, g: -0.25, vida: rnd(1.1, 1.8), s0: 0.3 * k, s1: rnd(0.6, 0.9) * k, pal: o.fumacaPal || "fumaca", a: 0.55, solido: true, atraso: rnd(0.08, 0.22), modo: "fade" });
        }
      FX.faiscas(x, y, z + 0.2, pal, o.faiscas ?? Math.round(22 * k), 1.6 * k);
      FX.estrelas(x, y, z + 0.4, "luz", o.estrelas ?? 4, 0.7 * k, 0.6, 0.55 * k);
      for (let i = 0; i < Math.round(10 * k); i++) {
        const a = rnd(0, TAU);
        emitir({ x, y, z: z + 0.3, vx: Math.cos(a) * 1.5, vy: Math.sin(a) * 0.75, vz: rnd(1, 3), g: -0.5, arr: 1.5, vida: rnd(0.8, 1.5), s0: 0.12, s1: 0.06, forma: Math.random() < 0.5 ? "pix" : "dot", pal: o.brasa || "brasa", u0: 0, u1: 0.9, atraso: rnd(0.05, 0.3) });
      }
      if (o.onda !== false) FX.onda(x, y, 2.4 * k, pal, 0.45);
      if (o.terra) FX.detritos(x, y, Math.round(8 * k), "terra", k);
    },
    impacto(x, y, z = 0.9, pal = "luz", k = 1, dir = null) {
      FX.clarao(x, y, z, 0.8 * k, pal, 0.12);
      for (let i = 0; i < Math.round(9 * k); i++) {
        let a = rnd(0, TAU),
          vx = Math.cos(a),
          vy = Math.sin(a),
          vz = rnd(-0.3, 1);
        if (dir) {
          vx = vx * 0.5 + dir.x;
          vy = vy * 0.5 + dir.y;
          vz = vz * 0.5 + 0.3;
        }
        const v = rnd(3, 6.5) * k;
        emitir({ x, y, z, vx: vx * v, vy: vy * v * 0.7, vz: vz * v, g: 7, arr: 2, vida: rnd(0.2, 0.4), s0: 0.16 * k, s1: 0.05, forma: "streak", estica: 5, pal, u0: 0, u1: 0.6 });
      }
      for (let i = 0; i < (k > 1.2 ? 3 : 2); i++) emitir({ x: x + rnd(-6, 6) * k, y: y + rnd(-3, 3) * k, z: z + rnd(-0.1, 0.3) * k, vida: rnd(0.25, 0.38), s0: 0.45 * k, s1: 0.05, forma: "star", rot: rnd(-0.3, 0.3), pal: "luz", atraso: i * 0.04, modo: "fade" });
      for (let i = 0; i < Math.round(3 * k); i++) {
        const a = rnd(0, TAU);
        emitir({ x, y, z, vx: Math.cos(a) * 1.5, vy: Math.sin(a), vz: rnd(-1, 1.5), arr: 4, vida: 0.22, s0: 0.3 * k, s1: 0.5 * k, forma: "hex", pal, u0: 0.1, u1: 0.5, a: 0.5 });
      }
      for (let i = 0; i < Math.round(5 * k); i++) {
        const a = rnd(0, TAU),
          v = rnd(2, 4);
        emitir({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: rnd(1, 3), g: 9, vida: rnd(0.3, 0.55), s0: 0.1, s1: 0.08, forma: "pix", pal, u0: 0, u1: 0.7 });
      }
    },
    faiscas(x, y, z, pal = "luz", n = 10, forca = 1, dir = null) {
      for (let i = 0; i < n; i++) {
        let a = rnd(0, TAU),
          vx = Math.cos(a),
          vy = Math.sin(a) * 0.6,
          vz = rnd(0, 1);
        if (dir) {
          vx = vx * 0.45 + dir.x;
          vy = vy * 0.45 + dir.y;
          vz = vz * 0.45 + 0.3;
        }
        const v = rnd(2.5, 6) * forca;
        emitir({ x, y, z, vx: vx * v, vy: vy * v, vz: vz * v + 1, g: 8, arr: 1.5, vida: rnd(0.25, 0.55), s0: 0.15, s1: 0.04, forma: i % 3 === 0 ? "pix" : "streak", estica: 5, pal, u0: 0, u1: 0.7 });
      }
    },
    estrelas(x, y, z, pal = "luz", n = 6, raio = 0.8, sobe = 0.6, tam = 0.4) {
      for (let i = 0; i < n; i++) {
        const a = rnd(0, TAU),
          r = Math.sqrt(Math.random()) * raio * M;
        emitir({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * SQ, z: z + rnd(-0.2, 0.6), vz: sobe * rnd(0.6, 1.4), arr: 1, vida: rnd(0.4, 0.8), s0: tam * rnd(0.7, 1.2), s1: 0.05, forma: "star", rot: rnd(-0.4, 0.4), giro: rnd(-1.5, 1.5), pal, u0: 0, u1: 0.6, atraso: rnd(0, 0.2), chao: false });
      }
    },
    poeira(x, y, n = 12, raio = 0.6, pal = "poeira", forca = 1) {
      for (let i = 0; i < n; i++) {
        const a = rnd(0, TAU),
          v = rnd(1.2, 3.2) * forca;
        emitir({ x: x + Math.cos(a) * raio * 0.4 * M, y: y + Math.sin(a) * raio * 0.2 * M, z: rnd(0.08, 0.25), vx: Math.cos(a) * v, vy: Math.sin(a) * v * SQ, vz: rnd(0.3, 1.2), arr: 3.2, g: -0.2, vida: rnd(0.45, 0.8), s0: rnd(0.14, 0.22), s1: rnd(0.3, 0.48) * Math.max(0.7, Math.min(1.2, forca)), pal, a: 0.75, forma: Math.random() < 0.7 ? "puff" : "hex", solido: true, modo: "some" });
      }
    },
    detritos(x, y, n = 8, pal = "terra", forca = 1) {
      for (let i = 0; i < n; i++) {
        const a = rnd(0, TAU),
          v = rnd(1.5, 3.5) * forca;
        emitir({ x, y, z: 0.1, vx: Math.cos(a) * v, vy: Math.sin(a) * v * SQ, vz: rnd(3, 5.5) * forca, g: 12, arr: 0.5, vida: rnd(0.7, 1.1), s0: rnd(0.1, 0.18), s1: rnd(0.1, 0.18), forma: "hex", pal, giro: rnd(-8, 8), u0: 0, u1: 0.9, solido: true, modo: "fade" });
      }
    },
    subir(x, y, pal = "cura", n = 14, raio = 0.7, forma = "plus", alt = 1.6, tam = 0.26) {
      for (let i = 0; i < n; i++) {
        const a = rnd(0, TAU),
          r = Math.sqrt(Math.random()) * raio * M;
        emitir({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * SQ, z: rnd(0.1, 0.6), vz: rnd(0.7, 1.3) * alt, arr: 0.8, vida: rnd(0.7, 1.2), s0: tam * rnd(0.7, 1.2), s1: tam * 0.3, forma, rot: forma === "plus" ? 0 : rnd(0, TAU), pal, u0: 0, u1: 0.7, atraso: rnd(0, 0.35) });
      }
    },
    folhas(x, y, z = 0.5, n = 10, raio = 0.5, forca = 1, pal = "folha") {
      for (let i = 0; i < n; i++) {
        const a = rnd(0, TAU),
          v = rnd(1, 3) * forca;
        emitir({ x: x + Math.cos(a) * raio * 0.5 * M, y: y + Math.sin(a) * raio * 0.25 * M, z: z + rnd(0, 0.4), vx: Math.cos(a) * v, vy: Math.sin(a) * v * SQ, vz: rnd(1.5, 3.2) * forca, g: 2.2, arr: 2.4, vida: rnd(0.9, 1.5), s0: rnd(0.16, 0.24), s1: rnd(0.16, 0.24), forma: "leaf", giro: rnd(-6, 6), pal, u0: rnd(0, 0.4), u1: 1, atraso: rnd(0, 0.1), solido: true, modo: "fade" });
      }
    },
    rastro(x, y, z, pal = "luz", forma = "puff", tam = 0.2, n = 1) {
      for (let i = 0; i < n; i++) emitir({ x: x + rnd(-1, 1), y: y + rnd(-1, 1), z: z + rnd(-0.04, 0.04), vx: rnd(-0.25, 0.25), vy: rnd(-0.2, 0.2), vz: rnd(0, 0.4), arr: 2, vida: rnd(0.22, 0.4), s0: tam, s1: tam * 0.2, forma, pal, u0: 0.05, u1: 0.8, chao: false });
    },
    aura(x, y, dt, pal = "ouro", taxa = 20, raio = 0.55, forma = "star", tam = 0.14, sobe = 1.2) {
      let n = taxa * dt;
      while (n > 0) {
        if (n < 1 && Math.random() > n) break;
        n--;
        const a = rnd(0, TAU),
          r = raio * rnd(0.6, 1) * M;
        emitir({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * SQ, z: rnd(0.1, 1.3), vx: -Math.sin(a) * 0.6, vy: Math.cos(a) * 0.3, vz: sobe * rnd(0.6, 1.3), arr: 1, vida: rnd(0.5, 0.9), s0: tam, s1: tam * 0.2, forma, rot: rnd(-0.4, 0.4), pal, u0: 0, u1: 0.7, chao: false });
      }
    },
    // rajada de vento num rumo (dir: vetor unitário na tela)
    rajada(x, y, z, dir, k = 1) {
      const lx = -dir.y,
        ly = dir.x;
      for (let i = 0; i < Math.round(20 * k); i++) {
        const a = rnd(0, TAU),
          r = rnd(0, 0.4) * k,
          cx = Math.cos(a) * r,
          cy = Math.sin(a) * r,
          v = rnd(11, 19) * (0.8 + 0.2 * k);
        emitir({ x: x + lx * cx * M, y: y + ly * cx * M * SQ, z: z + cy, vx: (dir.x + lx * cx * 0.5) * v, vy: (dir.y + ly * cx * 0.5) * v * 0.7, vz: cy * v * 0.5, arr: 4.5, vida: rnd(0.14, 0.28), s0: rnd(0.5, 0.8) * k, s1: 0.14, forma: "streak", estica: 9, pal: "vento", u0: 0, u1: 0.7, a: 0.85, chao: false });
      }
      for (let i = 0; i < Math.round(8 * k); i++) {
        const v = rnd(5, 11);
        emitir({ x: x + dir.x * rnd(2, 10), y: y + dir.y * rnd(2, 10), z: z + rnd(-0.15, 0.15), vx: dir.x * v + rnd(-0.6, 0.6), vy: dir.y * v * 0.7 + rnd(-0.3, 0.3), vz: rnd(-0.2, 0.6), arr: 4, vida: rnd(0.32, 0.55), s0: 0.2 * k, s1: rnd(0.6, 0.95) * k, pal: "fumacaClara", a: 0.55, forma: "puff", solido: true, chao: false, modo: "fade" });
      }
    },
    ondaPoeira(x, y, raio = 2.5, k = 1) {
      const n = Math.round(16 * k);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + rnd(-0.08, 0.08),
          v = raio * rnd(2.6, 3.3);
        for (let j = 0; j < 2; j++) emitir({ x: x + Math.cos(a) * 7, y: y + Math.sin(a) * 3.5, z: rnd(0.08, 0.22) + j * 0.16, vx: Math.cos(a) * v * (1 - j * 0.25), vy: Math.sin(a) * v * (1 - j * 0.25) * SQ, vz: rnd(0.4, 1.3) + j * 0.6, arr: 3.4, g: -0.3, vida: rnd(0.45, 0.75), s0: rnd(0.16, 0.24), s1: rnd(0.38, 0.58) * Math.min(1.2, Math.max(0.8, k)) * (1 - j * 0.3), pal: "poeira", a: 0.72, forma: Math.random() < 0.75 ? "puff" : "hex", atraso: j * 0.03, solido: true, modo: "some" });
      }
      FX.detritos(x, y, Math.round(7 * k), "terra", 1);
    },
    vento(x, y, dt, raio = 1.6, taxa = 40, pal = "vento", sentido = 1) {
      let n = taxa * dt;
      while (n > 0) {
        if (n < 1 && Math.random() > n) break;
        n--;
        const a = rnd(0, TAU),
          r = raio * rnd(0.7, 1.1),
          v = rnd(5, 8) * sentido;
        emitir({ x: x + Math.cos(a) * r * M, y: y + Math.sin(a) * r * M * SQ, z: rnd(0.3, 1.5), vx: -Math.sin(a) * v, vy: Math.cos(a) * v * SQ, vz: rnd(0, 0.5), arr: 2.5, vida: rnd(0.16, 0.3), s0: 0.34, s1: 0.12, forma: "streak", estica: 7, pal, u0: 0, u1: 0.6, a: 0.75, chao: false });
      }
    },
    // chamas que sobem (labareda sólida + brilho)
    chamas(x, y, dt, taxa = 30, raio = 0.45, pal = "fogo") {
      let n = taxa * dt;
      while (n > 0) {
        if (n < 1 && Math.random() > n) break;
        n--;
        const a = rnd(0, TAU),
          r = raio * rnd(0.3, 1) * M;
        emitir({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * SQ, z: 0.05, vx: rnd(-0.2, 0.2), vz: rnd(1.4, 2.4), arr: 1, vida: rnd(0.35, 0.6), s0: rnd(0.2, 0.3), s1: 0.04, forma: "puff", pal, u0: 0.15, u1: 0.95, solido: Math.random() < 0.5, modo: "encolhe", chao: false });
      }
    },
  };

  // ---------------------------------------------------------------- efeitos que acompanham o herói por alguns segundos
  let buffs = [];
  function buff(nome, dur, tick, extra) {
    buffs = buffs.filter((b) => b.nome !== nome);
    const b = Object.assign({ nome, dur, tick, t: 0, dono: p }, extra || {});
    buffs.push(b);
    return b;
  }
  function tremor(amp, life) {
    try {
      if (!samShake || samShake.amp <= amp) samShake = { born: worldTime, life, amp };
    } catch (e) {}
  }
  const corpo = (o) => ({ x: o.x, y: o.y });
  function rumo(x0, y0, x1, y1) {
    const dx = x1 - x0,
      dy = y1 - y0,
      d = Math.hypot(dx, dy) || 1;
    return { x: dx / d, y: dy / d };
  }
  function seguirTiro(s, pal, cada, fim) {
    let ult = { x: s.x, y: s.y };
    efeito("nenhuma", 3, null, {
      tick(dt, u, e) {
        const voando = !s.done && (s.fake || (typeof shots !== "undefined" && shots.includes(s)));
        if (voando) {
          ult = { x: s.x, y: s.y };
          cada(s.x, s.y, dt);
        } else if (!e.feito) {
          e.feito = true;
          e.t = e.dur;
          fim(ult.x, ult.y);
        }
      },
    });
  }

  // ---------------------------------------------------------------- habilidades
  const CAST = {};
  const alvoXY = (ctx) => (ctx.m ? { x: ctx.m.x, y: ctx.m.y } : { x: ctx.x0 + 40, y: ctx.y0 });

  // ---------------------------------------------------------------- estilo medieval e limpo (todas as classes menos o Samurai)
  // Menos camadas ao mesmo tempo: um elemento principal por golpe (corte, escudo, coluna de luz, onda, pedras)
  // e poucas faíscas. Sem hexágonos, grades ou domos.
  function sprEscudo(cor) {
    const key = "escudoMed|" + cor.key;
    if (cache.has(key)) return cache.get(key);
    const rgb = cor.rgb;
    const s = tela(128, (g, t) => {
      const h = t / 2;
      g.translate(h, h);
      const forma = (k) => {
        const w = h * 0.7 * k,
          a = h * 0.86 * k;
        g.beginPath();
        g.moveTo(-w, -a * 0.82);
        g.quadraticCurveTo(0, -a * 1.02, w, -a * 0.82);
        g.lineTo(w, -a * 0.05);
        g.quadraticCurveTo(w * 0.92, a * 0.62, 0, a);
        g.quadraticCurveTo(-w * 0.92, a * 0.62, -w, -a * 0.05);
        g.closePath();
      };
      forma(1);
      const gr = g.createLinearGradient(0, -h, 0, h);
      gr.addColorStop(0, rgba(claro(rgb, 0.35), 0.38));
      gr.addColorStop(1, rgba(rgb, 0.12));
      g.fillStyle = gr;
      g.fill();
      g.shadowColor = rgba(rgb, 1);
      g.shadowBlur = 8;
      g.strokeStyle = rgba(claro(rgb, 0.55), 1);
      g.lineWidth = 4.5;
      g.stroke();
      g.shadowBlur = 0;
      forma(0.8);
      g.strokeStyle = rgba(rgb, 0.7);
      g.lineWidth = 1.6;
      g.stroke();
      // cruz de brasão
      g.strokeStyle = rgba(claro(rgb, 0.6), 0.75);
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(0, -h * 0.58);
      g.lineTo(0, h * 0.62);
      g.moveTo(-h * 0.42, -h * 0.18);
      g.lineTo(h * 0.42, -h * 0.18);
      g.stroke();
    });
    cache.set(key, s);
    return s;
  }
  // círculo de runas simples: dois anéis e runas de traço reto, sem estrela nem grade
  function sprRunas(cor, cruz) {
    const key = "runasMed|" + cor.key + (cruz ? "|c" : "");
    if (cache.has(key)) return cache.get(key);
    const rgb = cor.rgb;
    const s = tela(256, (g, t) => {
      const h = t / 2;
      g.translate(h, h);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, h);
      gr.addColorStop(0, rgba(rgb, 0.1));
      gr.addColorStop(0.8, rgba(rgb, 0.06));
      gr.addColorStop(1, rgba(rgb, 0));
      g.fillStyle = gr;
      g.fillRect(-h, -h, t, t);
      g.shadowColor = rgba(rgb, 1);
      g.shadowBlur = 6;
      g.strokeStyle = rgba(claro(rgb, 0.45), 1);
      g.lineCap = "round";
      for (const [r, w] of [[0.95, 3.5], [0.78, 1.6]]) {
        g.lineWidth = w;
        g.beginPath();
        g.arc(0, 0, h * r, 0, TAU);
        g.stroke();
      }
      g.lineWidth = 2.4;
      for (let i = 0; i < 12; i++) {
        g.save();
        g.rotate((i / 12) * TAU);
        g.translate(0, -h * 0.865);
        g.beginPath();
        const k = i % 4;
        g.moveTo(0, -6);
        g.lineTo(0, 6);
        if (k === 0) { g.moveTo(0, -6); g.lineTo(5, -1); }
        else if (k === 1) { g.moveTo(0, -1); g.lineTo(5, -6); g.moveTo(0, -1); g.lineTo(-5, -6); }
        else if (k === 2) { g.moveTo(0, -6); g.lineTo(5, -2); g.lineTo(0, 2); }
        else { g.moveTo(-5, -4); g.lineTo(5, 4); }
        g.stroke();
        g.restore();
      }
      if (cruz) {
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(0, -h * 0.55);
        g.lineTo(0, h * 0.55);
        g.moveTo(-h * 0.55, 0);
        g.lineTo(h * 0.55, 0);
        g.stroke();
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(0, 0, h * 0.22, 0, TAU);
        g.stroke();
      }
    });
    cache.set(key, s);
    return s;
  }
  const MED = {
    // escudo de cavaleiro brilhando; seguir: acompanha o herói, à frente dele
    escudo(o) {
      const cor = amostra(o.pal, 0.25);
      return efeito("ar", o.dur, (c, u, t) =>
        aditivo(c, () => {
          let x = o.x,
            y = o.y;
          if (o.seguir) {
            x = p.x + (p.flip ? -1 : 1) * (o.lado ?? 14);
            y = p.y + 2;
          }
          const entra = Math.min(1, t / 0.12),
            sai = u > 0.8 ? (1 - u) / 0.2 : 1,
            s = o.tam * M * (0.75 + 0.25 * ease(entra)),
            pulso = o.pulso ? 0.85 + 0.15 * Math.sin(t * 5) : 1;
          c.globalAlpha = clamp(entra * sai * (o.a ?? 0.85) * pulso, 0, 1);
          c.drawImage(sprEscudo(cor), x - s, y - (o.z ?? 1) * M - s, s * 2, s * 2);
        }),
      );
    },
    runas(x, y, raio, pal, dur = 1.4, gira = 0.5, cruz = false) {
      const r0 = rnd(0, TAU),
        cor = amostra(pal, 0.3);
      efeito("chao", dur, (c, u, t) =>
        aditivo(c, () => {
          const entra = Math.min(1, t / 0.2),
            sai = u > 0.7 ? (1 - u) / 0.3 : 1,
            r = raio * M * (0.85 + 0.15 * ease(entra));
          c.globalAlpha = entra * sai * 0.85;
          c.translate(x, y);
          c.scale(1, SQ);
          c.rotate(r0 + t * gira);
          c.drawImage(sprRunas(cor, cruz), -r, -r, r * 2, r * 2);
        }),
      );
    },
    // anel fino no chão, debaixo do herói, enquanto o efeito dura
    anelPe(pal, dur, raio = 1) {
      const cor = amostra(pal, 0.35);
      efeito("chao", dur, (c, u, t) =>
        aditivo(c, () => {
          const r = (raio + 0.05 * Math.sin(t * 4)) * M;
          c.globalAlpha = (u > 0.85 ? (1 - u) / 0.15 : Math.min(1, t / 0.2)) * 0.5;
          c.drawImage(sprOnda(cor), p.x - r, p.y - r * SQ, r * 2, r * 2 * SQ);
        }),
      );
    },
    impacto(x, y, z, pal, k = 1, dir = null) {
      FX.clarao(x, y, z, 0.6 * k, pal, 0.12, 0.8);
      for (let i = 0; i < Math.round(6 * k); i++) {
        let a = rnd(0, TAU),
          vx = Math.cos(a),
          vy = Math.sin(a),
          vz = rnd(-0.2, 1);
        if (dir) {
          vx = vx * 0.5 + dir.x;
          vy = vy * 0.5 + dir.y;
          vz = vz * 0.5 + 0.3;
        }
        const v = rnd(3, 6) * k;
        emitir({ x, y, z, vx: vx * v, vy: vy * v * 0.7, vz: vz * v, g: 7, arr: 2, vida: rnd(0.18, 0.32), s0: 0.14 * k, s1: 0.04, forma: "streak", estica: 4, pal, u0: 0, u1: 0.6 });
      }
      for (let i = 0; i < Math.round(3 * k); i++) {
        const a = rnd(0, TAU),
          v = rnd(1.5, 3);
        emitir({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: rnd(1, 2.5), g: 9, vida: rnd(0.3, 0.5), s0: 0.1, s1: 0.08, forma: "pix", pal, u0: 0, u1: 0.7 });
      }
    },
    // poucas fagulhas subindo em volta do herói (para efeitos que duram)
    brilho(dt, pal, taxa = 4, forma = "pix", tam = 0.1) {
      let n = taxa * dt;
      if (Math.random() > n) return;
      const a = rnd(0, TAU),
        r = rnd(0.3, 0.6) * M;
      emitir({ x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r * SQ, z: rnd(0.2, 1.2), vz: rnd(0.6, 1.2), arr: 1, vida: rnd(0.5, 0.8), s0: tam, s1: tam * 0.3, forma, rot: 0, pal, u0: 0, u1: 0.7, chao: false });
    },
  };
  const brasasAnel = (x, y, n, pal, raio = 1) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rnd(-0.2, 0.2);
      emitir({ x: x + Math.cos(a) * raio * M * 0.6, y: y + Math.sin(a) * raio * M * 0.3, z: 0.3, vx: Math.cos(a) * 2, vy: Math.sin(a), vz: rnd(1, 2.2), g: 3, arr: 1.5, vida: rnd(0.5, 0.8), s0: 0.11, s1: 0.06, forma: "pix", pal, u0: 0, u1: 0.8 });
    }
  };

  // ===== Gladiador · bronze e fogo
  CAST.glad = {
    q(ctx) {
      const a = alvoXY(ctx),
        d = rumo(ctx.x0, ctx.y0, a.x, a.y),
        rot = Math.atan2(d.y, d.x);
      FX.corte(a.x - d.x * 18, a.y - d.y * 9, 0.9, rot, 1.4, 1.15, "bronze", 0.26, 1, 0.42);
      depois(0.11, () => {
        FX.corte(a.x - d.x * 16, a.y - d.y * 8, 1.05, rot + 0.45, 1.4, 1.1, "fogo", 0.26, -1, 0.45);
        MED.impacto(a.x, a.y, 0.9, "fogo", 1, d);
        tremor(2, 0.12);
      });
    },
    e() {
      MED.escudo({ seguir: true, tam: 0.8, pal: "bronze", dur: 0.7, a: 0.9 });
      FX.onda(p.x, p.y, 1.4, "bronze", 0.35);
      MED.anelPe("bronze", 4, 0.95);
      buff("glad-guarda", 4, (dt) => MED.brilho(dt, "brasa", 4));
    },
    r() {
      const x = p.x,
        y = p.y;
      FX.clarao(x, y, 0.8, 1.4, "fogo", 0.18, 0.7);
      FX.corte(x, y, 0.6, 0, 2.2, 1.3, "fogo", 0.5, 1, 0.58, 9);
      FX.corte(x, y, 0.85, Math.PI, 2.2, 1.3, "bronze", 0.5, 1, 0.62, 9);
      FX.onda(x, y, 3, "fogo", 0.5);
      brasasAnel(x, y, 10, "brasa", 1.6);
      tremor(4, 0.3);
    },
  };

  // ===== Centurião · aço azul e pedra
  CAST.cent = {
    q(ctx) {
      const a = alvoXY(ctx),
        d = rumo(ctx.x0, ctx.y0, a.x, a.y);
      MED.escudo({ x: a.x - d.x * 14, y: a.y - d.y * 7, z: 0.9, tam: 0.7, pal: "escudo", dur: 0.32, a: 0.9 });
      depois(0.05, () => {
        MED.impacto(a.x, a.y, 0.9, "aco", 1.1, d);
        FX.onda(a.x, a.y, 1, "escudo", 0.3);
        tremor(2.5, 0.15);
      });
      if (ctx.m) FX.estrelasGirando(ctx.m, 1.3, "luz");
    },
    e() {
      const x = p.x,
        y = p.y,
        lado = p.flip ? -1 : 1;
      MED.escudo({ seguir: true, tam: 0.95, pal: "escudo", dur: 4, a: 0.7, pulso: true, lado: 16 });
      FX.onda(x, y, 1.6, "escudo", 0.4);
      MED.anelPe("escudo", 4, 1);
      for (let i = 0; i < 3; i++) FX.espinho(x + lado * 30, y - 10 + i * 10, 0.75, 0.28, 1.1, "pedra", i * 0.05);
      FX.poeira(x + lado * 30, y, 4, 0.3, "poeira", 0.7);
    },
    r() {
      const x = p.x,
        y = p.y;
      MED.runas(x, y, 3, "escudo", 1.5, 0.5);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU,
          sx = x + Math.cos(a) * 2.4 * M,
          sy = y + Math.sin(a) * 2.4 * M * SQ;
        depois(0.2 + i * 0.03, () => {
          FX.coluna(sx, sy, 0.3, 3, "escudo", 0.45);
          FX.poeira(sx, sy, 3, 0.2, "poeira", 0.6);
        });
      }
      depois(0.5, () => {
        FX.onda(x, y, 3.2, "escudo", 0.5);
        MED.escudo({ seguir: true, tam: 1, pal: "escudo", dur: 0.6, a: 0.9 });
        tremor(4, 0.3);
        MED.anelPe("escudo", 3, 1);
      });
    },
  };

  // ===== Arqueiro · verde e vento
  CAST.arch = {
    q(ctx) {
      FX.clarao(ctx.x0, ctx.y0, 0.9, 0.7, "natureza", 0.12, 0.7);
      if (!ctx.shot) return;
      seguirTiro(
        ctx.shot,
        "natureza",
        (x, y) => {
          FX.rastro(x, y + 21, 0.9, "natureza", "puff", 0.2, 1);
          if (Math.random() < 0.08) FX.folhas(x, y + 21, 0.9, 1, 0.1, 0.4);
        },
        (x, y) => {
          MED.impacto(x, y + 21, 0.9, "natureza", 1);
          FX.folhas(x, y + 21, 0.9, 5, 0.3, 0.9);
          FX.onda(x, y + 22, 1.1, "natureza", 0.3);
        },
      );
    },
    e(ctx) {
      const x0 = ctx.x0,
        y0 = ctx.y0;
      for (let i = 0; i < 2; i++) FX.fantasma(lerp(x0, p.x, i / 2), lerp(y0, p.y, i / 2), 0.35 + i * 0.06, "natureza");
      FX.poeira(x0, y0, 5, 0.4, "poeira", 0.9);
      FX.folhas(x0, y0, 0.4, 4, 0.4, 1);
    },
    r(ctx) {
      const a = alvoXY(ctx);
      MED.runas(a.x, a.y, 2.6, "natureza", 1.4, 0.6);
      for (let i = 0; i < 14; i++) {
        const ang = rnd(0, TAU),
          r = Math.sqrt(Math.random()) * 2.3 * M,
          x = a.x + Math.cos(ang) * r,
          y = a.y + Math.sin(ang) * r * SQ,
          t0 = 0.1 + (i / 14) * 0.8;
        depois(t0, () => {
          efeito("ar", 0.16, (c, u) =>
            aditivo(c, () => {
              const z = (1 - u) * 6 * M;
              c.lineCap = "round";
              c.globalAlpha = 0.4;
              c.strokeStyle = amostra("natureza", 0.6).css;
              c.lineWidth = 6;
              c.beginPath();
              c.moveTo(x - 4, y - z - 22);
              c.lineTo(x, y - z);
              c.stroke();
              c.globalAlpha = 0.95;
              c.strokeStyle = amostra("natureza", 0.4).css;
              c.lineWidth = 2.5;
              c.stroke();
              c.strokeStyle = "#ffffff";
              c.lineWidth = 1;
              c.stroke();
            }),
          );
          depois(0.16, () => {
            MED.impacto(x, y, 0.1, "natureza", 0.5);
            FX.poeira(x, y, 2, 0.2, "poeira", 0.5);
            efeito("ar", 0.5, (c, u) => {
              c.globalAlpha = 1 - u;
              c.strokeStyle = "#6e4a2a";
              c.lineWidth = 2;
              c.beginPath();
              c.moveTo(x - 3, y - 10);
              c.lineTo(x, y);
              c.stroke();
              c.fillStyle = amostra("natureza", 0.4).css;
              c.fillRect(Math.round(x - 5), Math.round(y - 12), 3, 3);
            });
          });
        });
      }
      depois(1, () => {
        FX.onda(a.x, a.y, 2.8, "natureza", 0.45);
        FX.folhas(a.x, a.y, 0.3, 6, 1, 1);
      });
    },
  };

  // ===== Berserker · fúria e terra
  CAST.hammer = {
    q() {
      const x = p.x + (p.flip ? -16 : 16),
        y = p.y + 2;
      depois(0.1, () => {
        FX.clarao(x, y, 0.3, 1, "fogo", 0.14, 0.7);
        FX.onda(x, y, 2, "raiva", 0.4);
        FX.rachaduras(x, y, 1.6, 5, "fogo", 1);
        FX.poeira(x, y, 8, 0.5, "poeira", 1);
        FX.detritos(x, y, 5, "terra", 0.9);
        tremor(4, 0.25);
      });
    },
    e() {
      FX.clarao(p.x, p.y, 1, 1.2, "raiva", 0.2, 0.7);
      FX.onda(p.x, p.y, 2, "raiva", 0.45);
      tremor(2, 0.2);
      MED.anelPe("raiva", 5, 1);
      buff("hammer-impeto", 5, (dt) => FX.chamas(p.x, p.y, dt, 12, 0.4, "fogo"));
    },
    r() {
      const x = p.x,
        y = p.y;
      FX.clarao(x, y, 0.4, 1.8, "fogo", 0.2, 0.7);
      FX.onda(x, y, 3.4, "raiva", 0.5);
      FX.onda(x, y, 2.6, "fogo", 0.45, 0.12);
      FX.rachaduras(x, y, 3, 8, "fogo", 1.6);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.2,
          r = 1.6 * M;
        FX.espinho(x + Math.cos(a) * r, y + Math.sin(a) * r * SQ, rnd(0.9, 1.3), rnd(0.28, 0.36), 1, "pedra", 0.05 + i * 0.02);
      }
      FX.poeira(x, y, 12, 1, "poeira", 1.3);
      FX.detritos(x, y, 6, "terra", 1);
      tremor(6, 0.45);
    },
  };

  // ===== Lanceiro · aço ciano
  CAST.lance = {
    q(ctx) {
      const a = alvoXY(ctx),
        d = rumo(ctx.x0, ctx.y0, a.x, a.y),
        x0 = ctx.x0 + d.x * 8,
        y0 = ctx.y0 - 20 + d.y * 4;
      FX.feixe(x0, y0, a.x, a.y - 22, "ciano", 0.22, 0.35);
      depois(0.05, () => {
        MED.impacto(a.x, a.y, 0.9, "ciano", 1.1, d);
        tremor(1.2, 0.1);
      });
    },
    e(ctx) {
      const x0 = ctx.x0,
        y0 = ctx.y0,
        d = rumo(x0, y0, p.x, p.y);
      for (let i = 0; i < 3; i++) FX.fantasma(lerp(x0, p.x, i / 3), lerp(y0, p.y, i / 3), 0.3 + i * 0.05, "ciano");
      FX.poeira(x0, y0, 5, 0.4, "poeira", 0.9);
      FX.corte(p.x + d.x * 14, p.y + d.y * 7, 0.8, Math.atan2(d.y, d.x), 1, 0.9, "ciano", 0.24, 1, 0.58);
    },
    r() {
      const x = p.x,
        y = p.y;
      MED.runas(x, y, 2.9, "ciano", 1.5, -0.6);
      const anel = (n, raio, t0) =>
        depois(t0, () => {
          for (let i = 0; i < n; i++) {
            const a = (i / n) * TAU,
              sx = x + Math.cos(a) * raio * M,
              sy = y + Math.sin(a) * raio * M * SQ;
            FX.coluna(sx, sy, 0.14, 2.2, "ciano", 0.45);
          }
          FX.onda(x, y, raio + 0.5, "ciano", 0.4);
          tremor(2.5, 0.18);
        });
      anel(6, 1.4, 0.2);
      anel(10, 2.5, 0.42);
    },
  };

  // ===== Paladino · luz dourada
  CAST.pal = {
    q(ctx) {
      const a = alvoXY(ctx);
      FX.coluna(a.x, a.y, 0.4, 4.5, "luz", 0.4);
      depois(0.08, () => {
        FX.clarao(a.x, a.y, 1, 1.1, "ouro", 0.18, 0.8);
        emitir({ x: a.x, y: a.y, z: 1.1, vida: 0.45, s0: 0.7, s1: 0.5, forma: "plus", rot: 0, pal: "ouro", u0: 0, u1: 0.5, chao: false, modo: "fade" });
        MED.impacto(a.x, a.y, 1, "ouro", 0.8);
      });
      if (ctx.m) FX.estrelasGirando(ctx.m, 1.3, "ouro");
    },
    e() {
      const x = p.x,
        y = p.y;
      FX.coluna(x, y, 0.8, 4, "ouro", 1);
      FX.subir(x, y, "cura", 8, 0.6, "plus", 1.4, 0.22);
      FX.onda(x, y, 1.8, "ouro", 0.45);
      MED.anelPe("ouro", 4, 0.95);
      buff("pal-bencao", 4, (dt) => MED.brilho(dt, "ouro", 3, "star", 0.12));
      aureola(4);
    },
    r() {
      const x = p.x,
        y = p.y;
      MED.runas(x, y, 3, "ouro", 1.7, 0.5, true);
      depois(0.25, () => {
        FX.coluna(x, y, 1.1, 6.5, "luz", 1);
        FX.clarao(x, y, 1.2, 2, "ouro", 0.25, 0.7);
        FX.onda(x, y, 3.2, "ouro", 0.5);
        FX.estrelas(x, y, 1.5, "ouro", 6, 2.2, -0.5, 0.3);
        tremor(4, 0.3);
        MED.anelPe("ouro", 3, 0.95);
        aureola(3);
      });
    },
  };
  function aureola(dur) {
    efeito("ar", dur, (c, u, t) =>
      aditivo(c, () => {
        const r = 0.5 * M;
        c.globalAlpha = (u > 0.85 ? (1 - u) / 0.15 : Math.min(1, t / 0.2)) * (0.85 + 0.15 * Math.sin(t * 6));
        c.drawImage(sprOnda(amostra("ouro", 0.2)), p.x - r, p.y - 50 - r * 0.35, r * 2, r * 0.7);
      }),
    );
  }

  // ===== Samurai · aço e carmim (soma aos efeitos dele)
  function samCelulas(ctx, n) {
    const out = [],
      d = ctx.d;
    if (!d || ctx.gx == null) return out;
    for (let i = 1; i <= n; i++) {
      const gx = ctx.gx + d.dx * i,
        gy = ctx.gy + d.dy * i;
      try {
        if (!walkable(gx, gy)) break;
      } catch (e) {
        break;
      }
      out.push(center(gx, gy));
    }
    return out;
  }
  function petalas(x, y, z, n) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, TAU),
        v = rnd(0.8, 2);
      emitir({ x, y, z: z + rnd(0, 0.5), vx: Math.cos(a) * v, vy: Math.sin(a) * v * SQ, vz: rnd(0.5, 1.8), g: 1.2, arr: 2, vida: rnd(0.9, 1.4), s0: 0.13, s1: 0.11, forma: "leaf", giro: rnd(-6, 6), pal: "sakura", u0: 0, u1: 1, solido: true, modo: "fade" });
    }
  }
  CAST.sam = {
    q(ctx) {
      const d = ctx.d || { dx: 1, dy: 0 },
        n = Math.hypot(d.dx, d.dy) || 1,
        u = { x: d.dx / n, y: d.dy / n },
        rot = Math.atan2(u.y, u.x),
        cx = ctx.o.x + u.x * 40,
        cy = ctx.o.y + u.y * 24;
      FX.corte(cx, cy, 0.9, rot - 0.3, 1.6, 1.25, "aco", 0.28, 1, 0.4);
      depois(0.12, () => FX.corte(cx, cy, 1, rot + 0.3, 1.6, 1.25, "sangue", 0.3, -1, 0.45));
      for (const c of samCelulas(ctx, 2)) depois(0.08, () => FX.impacto(c.x, c.y, 0.9, "sangue", 1.1, u));
      petalas(cx, cy, 0.8, 8);
    },
    e(ctx) {
      const o = ctx.o,
        d = ctx.d || { dx: 1, dy: 0 },
        n = Math.hypot(d.dx, d.dy) || 1,
        u = { x: d.dx / n, y: d.dy / n };
      FX.poeira(o.x, o.y, 8, 0.4, "poeira", 1);
      FX.clarao(o.x, o.y, 0.8, 1.3, "sangue", 0.2);
      petalas(o.x, o.y, 0.5, 6);
      let ultimo = 0,
        chegou = false;
      const fake = ctx.demo ? samCelulas(ctx, 3) : null;
      efeito("nenhuma", 0.9, null, {
        tick(dt, k, e) {
          const t = e.t;
          let x = p.x,
            y = p.y,
            andando = !!p.samDash;
          if (fake && fake.length) {
            const s = Math.min(1, t / 0.36) * fake.length,
              i = Math.floor(s),
              f = s - i,
              a0 = i === 0 ? o : fake[i - 1],
              a1 = fake[Math.min(i, fake.length - 1)];
            x = lerp(a0.x, a1.x, f);
            y = lerp(a0.y, a1.y, f);
            andando = s < fake.length;
          }
          if (andando && !chegou) {
            if (t - ultimo > 0.05) {
              ultimo = t;
              FX.fantasma(x, y, 0.3, "sangue");
            }
            FX.rastro(x, y, 0.9, "sangue", "puff", 0.25, 1);
            emitir({ x: x + rnd(-6, 6), y: y + rnd(-3, 3), z: rnd(0.3, 1.4), vx: -u.x * 14, vy: -u.y * 10, arr: 3, vida: 0.2, s0: 0.5, s1: 0.1, forma: "streak", estica: 8, pal: "vento", a: 0.8, chao: false });
          } else if (t > 0.05 && !chegou) {
            chegou = true;
            FX.corte(x + u.x * 10, y + u.y * 6, 0.8, Math.atan2(u.y, u.x), 1.1, 1.1, "sangue", 0.28, 1, 0.5);
            FX.poeira(x, y, 8, 0.4, "poeira", 0.9);
            petalas(x, y, 0.6, 6);
          }
        },
      });
    },
    r(ctx) {
      const o = ctx.o,
        cel = samCelulas(ctx, 5);
      FX.clarao(o.x, o.y, 1, 1.8, "sangue", 0.3);
      buff("sam-carga", 0.26, (dt) => FX.aura(p.x, p.y, dt, "sangue", 60, 0.6, "streak", 0.2, -1.5));
      cel.forEach((c, i) =>
        depois(0.24 + i * 0.065, () => {
          FX.explosao(c.x, c.y, { pal: "sangue", solido: "pedra", r: 0.6, fumaca: false, z: 0.1, estrelas: 1, onda: false, brasa: "sangue" });
          FX.espinho(c.x + rnd(-6, 6), c.y + rnd(-2, 2), rnd(1, 1.4), 0.32, 0.9, "pedra");
          FX.coluna(c.x, c.y, 0.3, 2.6, "sangue", 0.35);
          FX.rachaduras(c.x, c.y, 0.9, 3, "sangue", 1.6);
          tremor(3 + i * 0.6, 0.2);
        }),
      );
      const ult = cel[cel.length - 1];
      if (ult)
        depois(0.24 + cel.length * 0.065, () => {
          FX.onda(ult.x, ult.y, 2.2, "sangue", 0.45);
          petalas(ult.x, ult.y, 0.8, 12);
        });
    },
  };

  // ---------------------------------------------------------------- ciclo
  function tick(dt) {
    simular(dt);
    for (const e of efeitos) {
      e.t += dt;
      const u = Math.min(1, e.t / e.dur);
      if (e.tick)
        try {
          e.tick(dt, u, e);
        } catch (err) {
          e.t = e.dur;
        }
      if (e.dono && (e.dono.dono !== p || p.dead || e.dono.morto)) e.t = e.dur;
    }
    const acabou = efeitos.filter((e) => e.t >= e.dur);
    efeitos = efeitos.filter((e) => e.t < e.dur);
    for (const e of acabou)
      if (e.fim)
        try {
          e.fim();
        } catch (err) {}
    for (const b of buffs) {
      b.t += dt;
      if (b.dono !== p || p.dead) b.morto = true;
      else
        try {
          b.tick(dt, b.t);
        } catch (err) {
          b.morto = true;
        }
      if (b.t >= b.dur) b.morto = true;
    }
    buffs = buffs.filter((b) => !b.morto);
  }
  function desenhar(c, camada) {
    if (!efeitos.length && !parts.length) return;
    for (const e of efeitos) {
      if (e.camada !== camada || !e.draw) continue;
      c.save();
      try {
        e.draw(c, Math.min(1, e.t / e.dur), e.t, e);
      } catch (err) {
        e.t = e.dur;
      }
      c.restore();
    }
    if (camada === "ar") {
      c.save();
      desenharParts(c, true);
      c.globalCompositeOperation = "lighter";
      desenharParts(c, false);
      c.restore();
    }
  }

  // ---------------------------------------------------------------- ganchos no jogo
  let engolir = false;
  const _ringFX = ringFX;
  ringFX = function (x, y, r, color) {
    if (engolir) return;
    return _ringFX(x, y, r, color);
  };
  const _skill = skill;
  skill = function (key) {
    if (p && p.id === "sam" && p.cd) {
      const antes = p.cd[key],
        g0 = { gx: p.gx, gy: p.gy },
        o0 = center(p.gx, p.gy);
      _skill(key);
      if (p.cd[key] === antes) return;
      try {
        CAST.sam[key]({ o: o0, gx: g0.gx, gy: g0.gy, d: p.facing || { dx: 1, dy: 0 } });
      } catch (err) {
        console.warn("VFX sam", key, err);
      }
      return;
    }
    if (!p || !CAST[p.id] || !p.cd) return _skill(key);
    const antes = p.cd[key],
      cl = p.c,
      m0 = target && !target.dead ? target : nearest(cl.range + 24),
      n0 = shots.length,
      x0 = p.x,
      y0 = p.y;
    engolir = true;
    try {
      _skill(key);
    } finally {
      engolir = false;
    }
    if (p.cd[key] === antes) return; // não saiu (sem mana, sem alvo, recarga)
    const ctx = { m: m0, x0, y0, shot: shots.length > n0 ? shots[shots.length - 1] : null };
    try {
      CAST[p.id][key](ctx);
    } catch (err) {
      console.warn("VFX", p.id, key, err);
    }
  };
  const _update = update;
  update = function (dt) {
    _update(dt);
    try {
      tick(dt);
    } catch (err) {}
  };
  const _chao = samGroundFX;
  samGroundFX = function (c) {
    _chao(c);
    try {
      desenhar(c, "chao");
    } catch (err) {}
  };
  const _ar = samAirFX;
  samAirFX = function (c) {
    _ar(c);
    try {
      desenhar(c, "ar");
    } catch (err) {}
  };
  const _sel = selectClass;
  selectClass = function (i, a) {
    efeitos = [];
    parts = [];
    buffs = [];
    return _sel(i, a);
  };
  // o escudo brilha quando segura um golpe
  const _hurt = damagePlayer;
  damagePlayer = function (n, m) {
    const guardado = p && !p.dead && p.guard > worldTime && p.id !== "sam";
    _hurt(n, m);
    if (guardado) {
      const pal = { glad: "bronze", cent: "escudo", pal: "ouro", arch: "natureza", lance: "ciano", hammer: "raiva" }[p.id] || "escudo";
      // escudo de brasão pisca na frente do herói quando a guarda segura o golpe
      MED.escudo({ seguir: true, tam: 0.75, pal, dur: 0.3, a: 0.9 });
      MED.impacto(p.x + (p.flip ? -14 : 14), p.y, 1, pal, 0.6);
    }
  };

  // ---------------------------------------------------------------- vitrine (?vfx=demo): todas as habilidades em sequência
  window.RVFX = { CAST, FX, PAL: PALETAS, count: () => parts.length + efeitos.length, versao: "poly-3" };
  if (/[?&]vfx=demo\b/.test(location.search)) {
    const ordem = ["glad", "cent", "arch", "hammer", "lance", "pal", "sam"];
    let i = 0;
    const proxima = () => {
      if (typeof p === "undefined" || !p || (typeof ready !== "undefined" && !ready)) return setTimeout(proxima, 500);
      const id = ordem[Math.floor(i / 3) % ordem.length],
        key = ["q", "e", "r"][i % 3],
        ci = classes.findIndex((c) => c.id === id);
      if (i % 3 === 0 && p.id !== id) selectClass(ci, false);
      const alvo = { x: p.x + 70, y: p.y + 6, dead: false };
      const x0 = p.x,
        y0 = p.y;
      let fake = null;
      if (key === "q" && id === "arch") {
        fake = { x: p.x, y: p.y - 21, done: false, fake: true };
        const t0 = worldTime;
        const mv = setInterval(() => {
          const k = (worldTime - t0) / 0.25;
          if (k >= 1) {
            fake.done = true;
            clearInterval(mv);
          }
          fake.x = lerp(x0, alvo.x, Math.min(1, k));
          fake.y = lerp(y0 - 21, alvo.y - 22, Math.min(1, k));
        }, 16);
      }
      try {
        notify(p.c.name + " · " + p.c[key]);
      } catch (err) {}
      if (id === "sam") CAST.sam[key]({ o: center(p.gx, p.gy), gx: p.gx, gy: p.gy, d: p.facing || { dx: 1, dy: 0 }, demo: true });
      else CAST[id][key]({ m: alvo, x0: x0 - (key === "e" ? 48 : 0), y0, shot: fake });
      i++;
      setTimeout(proxima, key === "r" ? 2400 : 1700);
    };
    setTimeout(proxima, 1500);
  }
})();
