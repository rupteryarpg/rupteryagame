// Saque dos monstros: uma bolsa por monstro (src/itens/bolsa-saque.js). Antes, cada item que caía virava uma bolsa no
// chão; agora o que cai junto vai na mesma bolsa e o herói pega tudo dela, um item depois do outro. Com o servidor,
// cada item continua sendo um saque separado (o servidor confere e entrega cada um); só o chão mudou.
// Pó de ouro sobe da bolsa enquanto ela tem item; esvaziou, ele apaga.
// Roda depois do patch-servidor (criarDrop com o saque do servidor) e do patch-ranking.
const fs = require('node:fs');
let total = 0;
function trocar(s, a, b, rotulo) {
  if (s.split(a).length !== 2) throw Error('[bolsa-saque] ' + rotulo + ': âncora não única (' + (s.split(a).length - 1) + '): ' + a.slice(0, 110));
  total++; return s.replace(a, () => b);
}
let s = fs.readFileSync('src/main.js', 'utf8');
s = "import * as rpBolsaSaque from './itens/bolsa-saque.js';\n" + s;
s = trocar(s, 'function criarDrop(id, p, srv = null) {\n', `function criarDrop(id, p, srv = null) {
  { const junto = rpBolsaSaque.bolsaJunto(drops, p, T); if (junto) { rpBolsaSaque.guardar(junto, id, srv); return; } }   // um monstro, uma bolsa
`, 'bolsa do mesmo monstro');
s = trocar(s, 'drops.push({id, g, m, t0:T, aberta:0, srv});', 'const po = rpCriarPo(); g.add(po);   // pó de ouro saindo da bolsa\n  drops.push({id, g, m, t0:T, aberta:0, srv, origem:{x:p.x, z:p.z}, resto:[], po});', 'bolsa nova');
s = trocar(s, 'function abrirBolsa(d) {\n  d.aberta = T;', `function abrirBolsa(d) {
  if (rpBolsaSaque.proximo(d, T)) { if (!semTela) faiscasOuro(d.g.position.clone().setY(.45), 4, .3); return; }   // ainda tem item: continua fechada
  d.aberta = T;`, 'pegar o próximo item');
s = trocar(s, '    const d = drops[i], u = T - d.t0;\n', `    const d = drops[i], u = T - d.t0;
    if (d.po) {   // pó de ouro: sobe da bolsa fechada; esvaziou, apaga em meio segundo
      const some = d.aberta ? 1 - (T - d.aberta) / .5 : 1;
      if (some <= 0) { d.g.remove(d.po); d.po.geometry.dispose(); d.po.userData.brilho?.material.dispose(); d.po = null; } else rpAtualizarPo(d.po, T + i * 1.7, some);
    }
`, 'animar o pó de ouro');
s = trocar(s, 'function tirarDrop(i) { const d = drops[i];', 'function tirarDrop(i) { const d = drops[i]; if (d.po) { d.g.remove(d.po); d.po.geometry.dispose(); d.po.userData.brilho?.material.dispose(); d.po = null; }', 'pó some com a bolsa');
s = trocar(s, '      if (SRV) { rpPegarServidor(d); continue; }', '      if (T < (d.esperaAte || 0)) continue;\n      if (SRV) { rpPegarServidor(d); continue; }', 'pausa entre itens');

// ---- a bolsa nova (Meshy, src/modelos/bolsa_saque.glb, 43 KB): carrega uma vez no começo; até chegar, fica a do kit.
// Aberta (vazia), ela murcha e afunda no chão.
s = trocar(s, 'function malhaBolsa(aberta) {\n', `function malhaBolsa(aberta) {
  if (ITKIT.BolsaSaqueMeshy) {
    const m = malhaItem('BolsaSaqueMeshy', BOLSA.tam * 1.25); if (aberta) m.scale.set(1.14, .5, 1.14);
    const alt = ITKIT.BolsaSaqueMeshy.box.getSize(P3).y * m.children[0].scale.y * m.scale.y; m.userData.alt = alt / 2; m.position.y = alt / 2; return m;
  }
`, 'bolsa do Meshy');
s = trocar(s, 'const KIT_LIDO = new Set(), MAT_KIT = new Set();\n', `const KIT_LIDO = new Set(), MAT_KIT = new Set();
// pó de ouro: uns pontos dourados que sobem girando da bolsa, nascem, brilham e somem (para a bolsa aparecer de longe)
const PO = {n:28, alt:1.8, vel:.5};
let rpPoMat = null;
function rpPoMaterial() {
  if (rpPoMat) return rpPoMat;
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,228,140,.85)'); gr.addColorStop(1, 'rgba(255,196,60,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  rpPoMat = new THREE.PointsMaterial({size:.26, map:new THREE.CanvasTexture(c), vertexColors:true, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending});
  MAT_KIT.add(rpPoMat);   // um só para todas as bolsas: não é descartado quando uma some
  return rpPoMat;
}
function rpCriarPo() {
  const geo = new THREE.BufferGeometry(), n = PO.n;
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const pts = new THREE.Points(geo, rpPoMaterial()); pts.frustumCulled = false; pts.renderOrder = 3;
  pts.userData.fase = Array.from({length:n}, () => [Math.random(), Math.random() * Math.PI * 2, .1 + Math.random() * .28]);
  // brilho dourado no pé da bolsa (pulsa); material próprio, para apagar só o desta bolsa
  const brilho = new THREE.Sprite(new THREE.SpriteMaterial({map:rpPoMaterial().map, color:0xffc65a, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, opacity:.5}));
  brilho.scale.set(1.1, 1.1, 1); brilho.position.y = .28; pts.add(brilho); pts.userData.brilho = brilho;
  rpAtualizarPo(pts, 0, 1);
  return pts;
}
function rpAtualizarPo(pts, t, some = 1) {
  const pos = pts.geometry.attributes.position, cor = pts.geometry.attributes.color, p = pos.array, c = cor.array;
  pts.userData.fase.forEach(([f, a, r], i) => {
    const k = (t * PO.vel / PO.alt + f) % 1, ang = a + t * 1.5 + k * 3, rr = r * (1 - k * .45);
    p[i * 3] = Math.cos(ang) * rr; p[i * 3 + 1] = .12 + k * PO.alt; p[i * 3 + 2] = Math.sin(ang) * rr;
    const b = Math.sin(k * Math.PI) * Math.max(0, some) * 1.5;
    c[i * 3] = b; c[i * 3 + 1] = b * .82; c[i * 3 + 2] = b * .36;
  });
  pos.needsUpdate = true; cor.needsUpdate = true;
  const br = pts.userData.brilho; if (br) { br.material.opacity = (.42 + .18 * Math.sin(t * 3.1)) * Math.max(0, some); const e = 1.05 + .12 * Math.sin(t * 2.3); br.scale.set(e, e, 1); }
}
(async () => {
  try {
    const url = URL_MODELO.bolsa_saque; if (!url) return;
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
    const raiz = gltf.scene, partes = []; raiz.updateMatrixWorld(true);
    raiz.traverse(o => { if (!o.isMesh) return;
      const mat = new THREE.MeshLambertMaterial({map:o.material.map || null}); mat.color.setScalar(1.45); MAT_KIT.add(mat);   // um pouco mais clara: no chão escuro ela sumia   // material do kit: não é descartado com a bolsa
      partes.push({geo:o.geometry.clone().applyMatrix4(o.matrixWorld), mat}); });
    const box = new THREE.Box3(); for (const p of partes) { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox); }
    if (partes.length) ITKIT.BolsaSaqueMeshy = {partes, box};
  } catch (e) { console.warn('[bolsa] modelo novo indisponível, fica a bolsa do kit', e); }
})();
`, 'carregar a bolsa do Meshy');
fs.writeFileSync('src/main.js', s);
console.log(`[bolsa-saque] ${total} trechos`);
