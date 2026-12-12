// Chão de textura fina: o capim e a terra batida dos kits (materiais M_Grama e M_Terra das peças) passam a ser
// desenhados por src/cenario/chao.js, com o grão pela posição no mundo. O gramado fica contínuo, sem os quadrados e
// triângulos de cor de cada tile. Roda depois do patch-interface.
const fs = require('node:fs');
let total = 0;
function trocar(s, a, b, rotulo) {
  if (s.split(a).length !== 2) throw Error('[chao] ' + rotulo + ': âncora não única (' + (s.split(a).length - 1) + '): ' + a.slice(0, 110));
  total++; return s.replace(a, () => b);
}
const depois = (s, a, b, r) => trocar(s, a, a + b, r);
let s = fs.readFileSync('src/main.js', 'utf8');

s = depois(s, "import * as rpBordas from './ui/bordas.js';", "\nimport { materiaisDoChao as rpMateriaisDoChao } from './cenario/chao.js';", 'import');
s = depois(s, "  M_LaminaNinja: new THREE.MeshStandardMaterial({color:'#e6ebf1', roughness:.32, metalness:.2, emissive:'#262b33'}),\n};",
  "\n// capim e terra batida dos kits: textura fina contínua (src/cenario/chao.js)\nObject.assign(MATS, rpMateriaisDoChao(THREE, renderer.capabilities.getMaxAnisotropy()));", 'materiais do chão');

fs.writeFileSync('src/main.js', s);
console.log('[chao] ' + total + ' trocas');
