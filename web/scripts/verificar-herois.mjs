// Carrega os GLBs finais pelo mesmo GLTFLoader + MeshoptDecoder do jogo.
// Verifica pesos, sockets, clipes e poses calculadas, sem precisar de uma GPU.
// node scripts/verificar-herois.mjs [caminho/para/baseline.json]
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const meta = JSON.parse(readFileSync(join(root, 'src/dados/meta.json')));
const sizes = JSON.parse(readFileSync(join(root, 'src/dados/tamanhos.json')));
const baseline = process.argv[2] ? JSON.parse(readFileSync(process.argv[2])) : null;
const sockets = {Mago:['OrbSocket'], Cowboy:['MuzzleSocket'], Monge:['PalmL','PalmR'],
  Guerreiro:['SwordTip','ShieldFace'], Arqueira:['Nock','ArrowRest'], Druida:['GemSocket'], Ninja:['PontaR','PontaL']};
// Monge e Arqueira (feitos no Meshy) trazem a textura dentro do GLB; no Node não há como decodificar a imagem,
// então ela vira uma textura vazia (a verificação é de malha, pesos, sockets e animações).
const semImagem = () => ({name: 'verificar_sem_imagem', loadTexture: () => Promise.resolve(new THREE.Texture())});
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).register(semImagem);
const rows = [];
for (const name of Object.keys(sockets)) {
  const path = join(root, 'src/modelos', name + '.glb');
  const raw = readFileSync(path);
  assert.equal(sizes[name], statSync(path).size, name + ': tamanho de download desatualizado');
  const buffer = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  const gltf = await new Promise((resolve, reject) => loader.parse(buffer, '', resolve, reject));
  const meshes = [], names = new Set();
  let triangles = 0, vertices = 0;
  gltf.scene.traverse(node => {
    names.add(node.name);
    if (!node.isMesh) return;
    meshes.push(node);
    const geo = node.geometry, pos = geo.getAttribute('position');
    vertices += pos.count;
    triangles += (geo.index?.count ?? pos.count) / 3;
    for (const value of pos.array) assert(Number.isFinite(value), name + ': vértice inválido');
    if (node.isSkinnedMesh) {
      const indices = geo.getAttribute('skinIndex'), weights = geo.getAttribute('skinWeight');
      assert(indices && weights && node.skeleton.bones.length, name + ': rig incompleto');
      for (let i = 0; i < weights.count; i++) {
        const w = [weights.getX(i), weights.getY(i), weights.getZ(i), weights.getW(i)];
        const j = [indices.getX(i), indices.getY(i), indices.getZ(i), indices.getW(i)];
        assert(w.every(x => Number.isFinite(x) && x >= 0 && x <= 1.001), name + ': peso inválido');
        assert(Math.abs(w.reduce((a,b) => a+b, 0) - 1) < .015, name + ': pesos não normalizados');
        assert(j.every(x => x >= 0 && x < node.skeleton.bones.length), name + ': referência de osso inválida');
      }
    }
  });
  for (const socket of sockets[name]) assert(names.has(socket), name + ': socket ausente ' + socket);
  if (baseline) {
    for (const node of baseline[name].nodes) assert(names.has(node), name + ': nó removido ' + node);
    assert.deepEqual(Object.keys(meta[name].clips).sort(), Object.keys(baseline[name].clips).sort(), name + ': lista de clipes alterada');
    for (const [clip, old] of Object.entries(baseline[name].clips)) {
      for (const [field, value] of Object.entries(old)) {
        if (field === 'speed_mps') continue; // derivado da trajetória dos pés ao exportar
        assert.deepEqual(meta[name].clips[clip][field], value, name + ': evento de combate alterado ' + clip + '.' + field);
      }
    }
  }
  const clips = new Map(gltf.animations.map(c => [c.name, c]));
  let loopDrift = 0;
  for (const [key, definition] of Object.entries(meta[name].clips)) {
    assert(clips.has(key), name + ': clipe não exportado ' + key);
    assert(Math.abs(clips.get(key).duration - definition.seconds) < .09, name + ': duração divergente ' + key);
  }
  // corrida e caminhada tocam em roda com o herói andando pelo jogo: o quadril tem de ficar no lugar e o último quadro
  // tem de emendar no primeiro (um clipe que ainda anda para a frente faz o herói escorregar e voltar a cada ciclo)
  for (const key of ['Run', 'Walk']) {
    const track = clips.get(key)?.tracks.find(t => t.name === 'Hips.position');
    if (!track) continue;
    const v = track.values, n = v.length / 3;
    let drift = 0;
    for (let i = 0; i < n; i++) drift = Math.max(drift, Math.hypot(v[i * 3] - v[0], v[i * 3 + 2] - v[2]));
    const gap = Math.hypot(v[(n - 1) * 3] - v[0], v[(n - 1) * 3 + 1] - v[1], v[(n - 1) * 3 + 2] - v[2]);
    assert(drift < .12, `${name}: o quadril sai ${(drift * 100).toFixed(0)} cm do lugar em ${key}`);
    assert(gap < .02, `${name}: o ciclo de ${key} não fecha (${(gap * 100).toFixed(1)} cm)`);
    loopDrift = Math.max(loopDrift, drift);
  }
  const mixer = new THREE.AnimationMixer(gltf.scene);
  let sampledPoses = 0;
  for (const clip of gltf.animations) {
    const action = mixer.clipAction(clip).setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    for (const fraction of [0, .33, .66, .98]) {
      action.reset().play();
      mixer.setTime(clip.duration * fraction);
      gltf.scene.updateMatrixWorld(true);
      const total = new THREE.Box3();
      for (const mesh of meshes) {
        if (mesh.isSkinnedMesh) mesh.skeleton.update();
        mesh.computeBoundingBox?.();
        const box = mesh.boundingBox ?? mesh.geometry.boundingBox;
        if (box) total.union(box.clone().applyMatrix4(mesh.matrixWorld));
      }
      assert(!total.isEmpty(), name + ': pose vazia ' + clip.name);
      assert([...total.min.toArray(), ...total.max.toArray()].every(Number.isFinite), name + ': pose inválida ' + clip.name);
      const span = total.getSize(new THREE.Vector3());
      assert(Math.max(span.x, span.y, span.z) < 8, name + ': deformação extrema ' + clip.name);
      sampledPoses++;
    }
    action.stop();
  }
  rows.push({name, triangles, vertices, clips: clips.size, sampledPoses, bytes: raw.length, runDriftCm: Math.round(loopDrift * 1000) / 10});
}
console.table(rows);
console.log('OK: sete heróis carregados, pesos e sockets válidos, animações e poses verificadas.');
