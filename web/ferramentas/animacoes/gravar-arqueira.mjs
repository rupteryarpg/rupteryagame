// Troca clipes de animação dentro de um GLB (comprimido com meshopt) pelos que vêm num JSON gerado no navegador
// (ferramentas/animacoes/arqueira-arco.mjs). O resto do modelo (malha, textura, ossos, outros clipes) fica igual.
//
// Uso (com @gltf-transform/core, @gltf-transform/extensions e meshoptimizer instalados):
//   node ferramentas/animacoes/gravar-arqueira.mjs src/modelos/Arqueira.glb clipes.json src/modelos/Arqueira.glb
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const [entrada, json, saida] = process.argv.slice(2);
if (!entrada || !json || !saida) { console.error('uso: node gravar-arqueira.mjs entrada.glb clipes.json saida.glb'); process.exit(1); }
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder, 'meshopt.encoder':MeshoptEncoder});
const doc = await io.read(entrada), raiz = doc.getRoot(), buffer = raiz.listBuffers()[0];
const clipes = JSON.parse(readFileSync(json, 'utf8'));
const nos = Object.fromEntries(raiz.listNodes().map(n => [n.getName(), n]));
const CAMINHO = {quaternion:'rotation', position:'translation', scale:'scale'}, TIPO = {rotation:'VEC4', translation:'VEC3', scale:'VEC3'};
for (const [nome, clipe] of Object.entries(clipes)) {
  for (const a of raiz.listAnimations().filter(a => a.getName() === nome)) {   // tira o antigo (e os dados que só ele usava)
    for (const s of a.listSamplers()) { const i = s.getInput(), o = s.getOutput(); s.dispose(); for (const x of [i, o]) if (x && !x.listParents().some(p => p !== raiz)) x.dispose(); }
    for (const c of a.listChannels()) c.dispose();
    a.dispose();
  }
  const anim = doc.createAnimation(nome);
  for (const t of clipe.tracks) {
    const no = nos[t.no], caminho = CAMINHO[t.prop];
    if (!no || !caminho) { console.warn('pulei', t.no, t.prop); continue; }
    const ent = doc.createAccessor().setType('SCALAR').setArray(new Float32Array(t.times)).setBuffer(buffer);
    const sai = doc.createAccessor().setType(TIPO[caminho]).setArray(new Float32Array(t.values)).setBuffer(buffer);
    const s = doc.createAnimationSampler().setInput(ent).setOutput(sai).setInterpolation('LINEAR');
    anim.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(no).setTargetPath(caminho).setSampler(s));
  }
  console.log(`${nome}: ${clipe.tracks.length} trilhas, ${clipe.dur}s`);
}
await io.write(saida, doc);
console.log('gravado', saida, raiz.listAnimations().map(a => a.getName()).join(', '));
