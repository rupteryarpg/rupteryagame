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
s = "import { criarGrade } from './vfx/grade.js';\nimport { criarSangue } from './vfx/sangue.js';\n" + s;
troca("renderer.setPixelRatio(Math.min(devicePixelRatio, TOQUE ? 1.5 : 1.75));",
  "renderer.setPixelRatio(Math.min(devicePixelRatio, 2));\nrenderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.3;");
troca("const composer = new EffectComposer(renderer);",
  "const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio(), {type:THREE.HalfFloatType, samples:TOQUE ? 2 : 4}));");
troca("const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .85, .55, .78);\ncomposer.addPass(bloom); composer.addPass(new OutputPass());\nbloom.enabled = !TOQUE;",
  "const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .38, .4, 1.0);\nconst rpGrade = criarGrade(THREE);\ncomposer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(rpGrade.pass);\nbloom.enabled = true;");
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
// materiais que brilham (lanternas, fogo, olhos, runas, o raio do necromante): bem menos forte
troca("const brilho = (cor, k) => new THREE.MeshBasicMaterial({color:new THREE.Color(cor).multiplyScalar(k), toneMapped:false});",
  "const brilho = (cor, k) => new THREE.MeshBasicMaterial({color:new THREE.Color(cor).multiplyScalar(k > 1 ? 1 + (k - 1) * .5 : k), toneMapped:false});");
// efeitos das habilidades e dos monstros: o brilho acima de 1 cai pela metade; meteoros do mago também
troca("const FX = criarPolyFX(THREE, scene, {ativo:() => !semTela && !document.hidden});",
  "const FX = criarPolyFX(THREE, scene, {ativo:() => !semTela && !document.hidden, glow:.5});\nconst rpSangue = criarSangue(THREE, scene, FX);");
troca("const vfx = criarVFX(THREE, scene, {linear:true, brilho:1.15, luzForca:.9, anel:.5, luzes:4});",
  "const vfx = criarVFX(THREE, scene, {linear:true, brilho:.8, luzForca:.75, anel:.5, luzes:4});");
troca("  ALMAS.update(dt); POEIRA.update(dt); FX.update(dt * lento);", "  ALMAS.update(dt); POEIRA.update(dt); FX.update(dt * lento); rpSangue.atualizar(dt);");
// as runas dos ninhos do necromante (e o cristal do cajado dele) viram sangue seco, sem brilho
troca("M_Necro: brilho('#7dffcf', 2.2),", "M_Necro: new THREE.MeshBasicMaterial({color:'#5a0810'}),");
// e a luz verde-água que saía das runas some junto
troca("  for (const L of kit[nome]?.info.lights || []) {", "  for (const L of kit[nome]?.info.lights || []) {\n    if (L.color === '#7dffcf') continue;");
// o Necromante e o Vampiro surgem numa poça de sangue (sem círculo nem coluna de luz)
troca("  if (e.tipo === 'Necromante') { FX.coluna(p, .9, 3.2, 'necro', 1.1); FX.circulo(p, 1.3, 'necro', 1.4, 1.2, 1, 'profano'); FX.subir(p, 'necro', 10, .9, 'ring', 1.6, .25); }",
  "  if (e.tipo === 'Necromante' || e.tipo === 'Vampiro') rpSangue.jorrar(p, e.tipo === 'Necromante' ? 1.2 : 1);");
fs.writeFileSync(f, s);
console.log('Visual do RPG sombrio instalado');
