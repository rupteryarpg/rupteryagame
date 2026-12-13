// Sprite do item no saque: a bolsa de cada monstro (patch-bolsa-saque) continua, e o item da vez aparece flutuando
// sobre ela (espada, elmo, poção, peça de conjunto, material), para o jogador ver o que caiu antes de pegar.
//   - os sprites vêm de uma folha só, src/drops.webp + src/dados/drops.json, montada por
//     ferramentas/drops/gerar_folha_drops.py a partir das mesmas artes low poly dos ícones do jogo;
//   - o sprite fica virado para a câmera e balança de leve; nasce junto com a queda da bolsa; sem cor de raridade
//     (ela aparece no aviso ao pegar e na mochila);
//   - pegou um item e a bolsa tem mais: o sprite troca para o próximo; esvaziou: sobe, encolhe e some;
//   - item sem sprite na folha: só a bolsa, como antes. A bolsa do PvP não muda.
// Roda no fim da cadeia (depois do patch-bolsa-saque e do patch-hunts), sobre o main.js já montado.
const fs = require('node:fs');
let total = 0;
function trocar(s, a, b, rotulo) {
  if (s.split(a).length !== 2) throw Error('[drops] ' + rotulo + ': âncora não única (' + (s.split(a).length - 1) + '): ' + a.slice(0, 110));
  total++; return s.replace(a, () => b);
}
const depois = (s, a, b, r) => trocar(s, a, a + b, r);
let s = fs.readFileSync('src/main.js', 'utf8');
if (s.includes('function malhaDrop(')) { console.log('[drops] já aplicado'); process.exit(0); }

s = depois(s, "import urlIcones from './icones.webp';\n",
  "import rpUrlDrops from './drops.webp';\nimport RP_DROPS from './dados/drops.json';\n", 'imports');

s = trocar(s, 'function criarDrop(id, p, srv = null) {\n',
`// ---- o item da vez aparece sobre a bolsa (sprite da folha src/drops.webp, feita por ferramentas/drops/gerar_folha_drops.py)
const RP_DROP = {tam:.62, acima:.28, pega:.35};
let rpDropMat = null;
const rpDropGeo = new Map();
function rpMatDrop() {
  if (rpDropMat) return rpDropMat;
  const t = new THREE.TextureLoader().load(rpUrlDrops); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  rpDropMat = new THREE.MeshBasicMaterial({map:t, transparent:true, alphaTest:.35, side:THREE.DoubleSide});
  MAT_KIT.add(rpDropMat);   // compartilhado: tirarDrop não descarta
  return rpDropMat;
}
// um retângulo de pé (base na origem) com o UV da célula do item na folha
function rpGeoDrop(i) {
  let g = rpDropGeo.get(i); if (g) return g;
  const {cols, rows} = RP_DROPS, c = i % cols, r = Math.floor(i / cols);
  g = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0);
  const uv = g.attributes.uv;
  for (let k = 0; k < uv.count; k++) uv.setXY(k, (c + uv.getX(k)) / cols, 1 - (r + 1 - uv.getY(k)) / rows);
  rpDropGeo.set(i, g); return g;
}
const rpCelDrop = id => RP_DROPS.idx[ITENS[id]?.ic];
function rpIconeDrop(id) {
  const i = rpCelDrop(id); if (i == null) return null;
  const pl = new THREE.Mesh(rpGeoDrop(i), rpMatDrop()); pl.scale.setScalar(.001); pl.renderOrder = 2; pl.userData.id = id; return pl;
}
// flutua sobre a bolsa virado para a câmera; pegou um item, aparece o próximo; esvaziou, sobe, encolhe e some
function rpPassoIconeDrop(d, u) {
  const pl = d.ic;
  if (!d.aberta && pl.userData.id !== d.id) {
    const i = rpCelDrop(d.id); pl.visible = i != null; if (i != null) pl.geometry = rpGeoDrop(i);
    pl.userData.id = d.id; pl.userData.troca = T;
  }
  let esc = u < .45 ? u / .45 : 1, y = .05 + Math.sin(T * 2.2 + d.t0 * 3) * .05;
  if (pl.userData.troca) esc = Math.min(esc, .35 + Math.min(1, (T - pl.userData.troca) / .2) * .65);
  if (d.aberta) {
    const k = Math.min(1, (T - d.aberta) / RP_DROP.pega); y += k * .45; esc = 1 - k * k;
    if (k >= 1) { d.g.remove(pl); d.ic = null; return; }
  }
  pl.position.y = d.m.position.y + d.m.userData.alt + RP_DROP.acima + y;
  pl.scale.setScalar(RP_DROP.tam * Math.max(.001, esc)); pl.quaternion.copy(camera.quaternion);
}
function criarDrop(id, p, srv = null) {
`, 'sprite antes do criarDrop');

s = trocar(s, 'drops.push({id, g, m, t0:T, aberta:0, srv, origem:{x:p.x, z:p.z}, resto:[], po});',
  'const ic = rpIconeDrop(id); if (ic) g.add(ic);   // o item da vez, sobre a bolsa\n  drops.push({id, g, m, t0:T, aberta:0, srv, origem:{x:p.x, z:p.z}, resto:[], po, ic});', 'bolsa com o item');

s = trocar(s, '    if (d.aberta) { // aberta e vazia: espera e afunda\n',
  '    if (d.ic) rpPassoIconeDrop(d, u);\n    if (d.aberta) { // aberta e vazia: espera e afunda\n', 'animar o item');

fs.writeFileSync('src/main.js', s);
console.log(`Item sobre a bolsa de saque: ${Object.keys(require('./src/dados/drops.json').idx).length} sprites na folha (${total} trocas)`);
