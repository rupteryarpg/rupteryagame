// Visual "RPG sombrio": serrilhado resolvido (o EffectComposer desenhava sem antialiasing; agora usa MSAA), resolução
// mais alta no celular, brilho (bloom) também no celular, mapeamento de tons filmico e a correção de cor (src/vfx/grade.js).
const fs = require('node:fs');
const f = 'src/main.js';
let s = fs.readFileSync(f, 'utf8');
if (s.includes("from './vfx/grade.js'")) throw Error('Visual já instalado');
function troca(a, b) {
  const n = s.split(a).length - 1;
  if (n !== 1) throw Error(`Visual: âncora ${n === 0 ? 'ausente' : 'repetida'}: ` + a.slice(0, 90));
  s = s.replace(a, () => b);
}
s = "import { criarGrade } from './vfx/grade.js';\n" + s;
troca("renderer.setPixelRatio(Math.min(devicePixelRatio, TOQUE ? 1.5 : 1.75));",
  "renderer.setPixelRatio(Math.min(devicePixelRatio, 2));\nrenderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.3;");
troca("const composer = new EffectComposer(renderer);",
  "const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio(), {type:THREE.HalfFloatType, samples:TOQUE ? 2 : 4}));");
troca("const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .85, .55, .78);\ncomposer.addPass(bloom); composer.addPass(new OutputPass());\nbloom.enabled = !TOQUE;",
  "const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .72, .62, .82);\nconst rpGrade = criarGrade(THREE);\ncomposer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(rpGrade.pass);\nbloom.enabled = true;");
troca("bloom.resolution.set(w / 2, h / 2);", "bloom.resolution.set(w / (TOQUE ? 3 : 2), h / (TOQUE ? 3 : 2)); rpGrade.tamanho(w, h, renderer.getPixelRatio());");
troca("  composer.render(dt);", "  rpGrade.quadro(T); composer.render(dt);");
troca("  $('#campoTitulo').textContent = CFG.titulo;\n}", "  $('#campoTitulo').textContent = CFG.titulo;\n  rpGrade.mapa(CFG.grade); renderer.toneMappingExposure = CFG.grade?.exposicao ?? 1.3;\n}");
// ajuste por mapa: o salão é quente e aconchegante, o cemitério é frio, os andares de baixo mais escuros e fechados
troca("rpConfigurarMapas(MAPAS);", [
  "rpConfigurarMapas(MAPAS);",
  "MAPAS.cidade.grade = {split:.07, vinheta:.36, saturacao:.96, sombra:[.22, .18, .2]};",
  "MAPAS.cemiterio.grade = {exposicao:1.75, saturacao:.88, split:.13, vinheta:.4, pretos:.02, sombra:[.12, .2, .38]};",
  "for (const [id, m] of Object.entries(MAPAS)) if (id === 'catacumba' || /^andar\\d+$/.test(id)) m.grade = {exposicao:1.5, saturacao:.92, vinheta:.44, split:.12, contraste:1.16, pretos:.025};",
].join('\n'));
fs.writeFileSync(f, s);
console.log('Visual do RPG sombrio instalado');
