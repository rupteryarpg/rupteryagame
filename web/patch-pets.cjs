// Pets novos (Meshy) e pets visíveis para os outros jogadores.
//   - corvo, fantasminha e caveira em chamas vêm de src/modelos/pet_*.glb (55 a 90 KB cada); até carregar, fica o
//     pet antigo do kit;
//   - o pet vai junto no estado de rede do herói (campo "pt"): quem está na mesma caçada ou no Salão da Guilda vê o
//     seu pet seguindo você, do mesmo jeito que você vê o seu.
// Roda depois do patch-servidor e do patch-salao (o estado de rede é o mesmo nos dois).
const fs = require('node:fs');
let total = 0;
function trocar(s, a, b, rotulo) {
  if (s.split(a).length !== 2) throw Error('[pets] ' + rotulo + ': âncora não única (' + (s.split(a).length - 1) + '): ' + a.slice(0, 110));
  total++; return s.replace(a, () => b);
}
const depois = (s, a, b, r) => trocar(s, a, a + b, r);
let s = fs.readFileSync('src/main.js', 'utf8');

// ---- modelos do Meshy: carregam uma vez; ITKIT.Pet_<id> (como os itens do kit)
s = depois(s, 'const KIT_LIDO = new Set(), MAT_KIT = new Set();\n', `// pets do Meshy (src/modelos/pet_*.glb): tamanho de cada um no jogo (a maior medida)
const RP_PETS_MESHY = {corvo_vigia:['pet_corvo', .95], fantasminha:['pet_fantasma', .78], caveira_flamejante:['pet_caveira', .72]};
const rpPetMeshy = id => !!ITKIT['Pet_' + id];
function rpMalhaPet(id) {
  if (rpPetMeshy(id)) return malhaItem('Pet_' + id, RP_PETS_MESHY[id][1]);
  return malhaItem(ITENS[id].ic, {corvo_vigia:.85, caveira_flamejante:.55, fantasminha:.6}[id]);
}
for (const [id, [arq]] of Object.entries(RP_PETS_MESHY)) (async () => {
  try {
    const url = URL_MODELO[arq]; if (!url) return;
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
    const raiz = gltf.scene, partes = []; raiz.updateMatrixWorld(true);
    raiz.traverse(o => { if (!o.isMesh) return;
      const mat = new THREE.MeshLambertMaterial({map:o.material.map || null}); mat.color.setScalar(1.25); MAT_KIT.add(mat);
      partes.push({geo:o.geometry.clone().applyMatrix4(o.matrixWorld), mat}); });
    const box = new THREE.Box3(); for (const p of partes) { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox); }
    if (partes.length) ITKIT['Pet_' + id] = {partes, box};
  } catch (e) { console.warn('[pets] modelo novo indisponível, fica o do kit:', id, e); }
})();
`, 'carregar os pets do Meshy');

// ---- o seu pet: usa o modelo novo assim que ele chega
s = trocar(s, '  if ((petAtual?.id || null) !== id) {\n', '  if ((petAtual?.id || null) !== id || (petAtual && petAtual.meshy !== rpPetMeshy(id))) {\n', 'trocar quando o modelo chega');
s = trocar(s, "    if (id) { const g = malhaItem(ITENS[id].ic, {corvo_vigia:.85, caveira_flamejante:.55, fantasminha:.6}[id]); scene.add(g);\n      petAtual = {id, g, pos:H.pos.clone().add(new THREE.Vector3(.8, 1.4, .6)), dir:0}; }",
  "    if (id) { const g = rpMalhaPet(id); scene.add(g);\n      petAtual = {id, g, pos:H.pos.clone().add(new THREE.Vector3(.8, 1.4, .6)), dir:0, meshy:rpPetMeshy(id)}; }", 'malha do seu pet');

// ---- pet dos outros jogadores
s = trocar(s, 'vm:H.vidaMax, d:H.vivo ? 0 : 1,', 'vm:H.vidaMax, ...(SAVE.pet ? {pt:SAVE.pet} : {}), d:H.vivo ? 0 : 1,', 'pet no estado de rede');
s = trocar(s, '  if (r.nome !== m.nm) { r.nome = m.nm; renderGrupo(); }\n', '  r.petId = typeof m.pt === \'string\' && ITENS[m.pt]?.tipo === \'pet\' ? m.pt : null;   // o pet de quem está aqui\n  if (r.nome !== m.nm) { r.nome = m.nm; renderGrupo(); }\n', 'pet recebido');
s = trocar(s, 'if (r.obj.g.visible !== ver) r.obj.g.visible = ver;', 'if (r.obj.g.visible !== ver) r.obj.g.visible = ver; rpPetRemoto(r, dt, ver);', 'pet remoto segue o dono');
s = trocar(s, 'r.tag.remove();REMOTOS.delete(id);', 'if(r.petG)scene.remove(r.petG.g);r.tag.remove();REMOTOS.delete(id);', 'pet some com o dono');
s = trocar(s, '// ---- montaria: o herói vai em pé sobre ela (surfando), mais rápido; usar uma habilidade desmonta\n', `// pet de outro jogador: o mesmo voo do seu, atrás do herói dele (só o visual; o bônus é de quem tem o pet)
function rpPetRemoto(r, dt, ver) {
  const quer = r.petId || null;
  if ((r.petG?.id || null) !== quer || (r.petG && r.petG.meshy !== rpPetMeshy(r.petG.id))) {
    if (r.petG) scene.remove(r.petG.g);
    r.petG = quer ? {id:quer, g:rpMalhaPet(quer), pos:r.pos.clone().add(new THREE.Vector3(.8, 1.4, .6)), dir:0, meshy:rpPetMeshy(quer)} : null;
    if (r.petG) scene.add(r.petG.g);
  }
  const p = r.petG; if (!p) return;
  p.g.visible = !!ver && (r.vivo || p.id === 'fantasminha');
  if (!p.g.visible) { p.pos.copy(r.pos).setY(1.4); return; }
  const lado = new THREE.Vector3(Math.cos(T * .7 + 1) * .7, 0, Math.sin(T * .7 + 1) * .5);
  const alvo = r.pos.clone().addScaledVector(frente(r.rot), -.6).add(lado); alvo.y = (p.id === 'corvo_vigia' ? 1.75 : 1.45) + .12 * Math.sin(T * 2.4);
  const v = alvo.clone().sub(p.pos); p.pos.lerp(alvo, 1 - Math.exp(-dt * 3.2));
  if (Math.hypot(v.x, v.z) > .05) p.dir += difAng(Math.atan2(v.x, v.z), p.dir) * Math.min(1, dt * 5);
  p.g.position.copy(p.pos); p.g.rotation.set(p.id === 'corvo_vigia' ? Math.sin(T * 14) * .12 : 0, p.dir, p.id === 'fantasminha' ? Math.sin(T * 2) * .15 : 0);
  if (!semTela && p.id === 'caveira_flamejante' && Math.random() < .35) ALMAS.emitir({x:p.pos.x + rr(-.08, .08), y:p.pos.y + .18, z:p.pos.z + rr(-.08, .08), vx:0, vy:rr(.6, 1.2), vz:0,
    vida:rr(.25, .45), s0:rr(.08, .14), s1:.01, c:[2.2, 1.3, .35], a:1});
}
// ---- montaria: o herói vai em pé sobre ela (surfando), mais rápido; usar uma habilidade desmonta
`, 'pet remoto');
fs.writeFileSync('src/main.js', s);
console.log(`[pets] ${total} trechos`);
