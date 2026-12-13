// Saque dos monstros: uma bolsa por monstro (src/itens/bolsa-saque.js). Antes, cada item que caía virava uma bolsa no
// chão; agora o que cai junto vai na mesma bolsa e o herói pega tudo dela, um item depois do outro. Com o servidor,
// cada item continua sendo um saque separado (o servidor confere e entrega cada um); só o chão mudou.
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
s = trocar(s, 'drops.push({id, g, m, t0:T, aberta:0, srv});', 'drops.push({id, g, m, t0:T, aberta:0, srv, origem:{x:p.x, z:p.z}, resto:[]});', 'bolsa nova');
s = trocar(s, 'function abrirBolsa(d) {\n  d.aberta = T;', `function abrirBolsa(d) {
  if (rpBolsaSaque.proximo(d, T)) { if (!semTela) faiscasOuro(d.g.position.clone().setY(.45), 4, .3); return; }   // ainda tem item: continua fechada
  d.aberta = T;`, 'pegar o próximo item');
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
