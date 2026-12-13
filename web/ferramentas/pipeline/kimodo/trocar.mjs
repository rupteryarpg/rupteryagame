// Troca animações de um GLB de herói pelas de outro GLB (mesmos nomes de nós), sem mexer na malha.
// node trocar.mjs heroi.glb anims.glb saida.glb   (as animações "X_kimodo" substituem "X")
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const [, , heroiP, animP, saidaP] = process.argv;
const doc = await io.read(heroiP), src = await io.read(animP);
const root = doc.getRoot(), buf = root.listBuffers()[0];
const nos = new Map(root.listNodes().map(n => [n.getName(), n]));
for (const a of src.getRoot().listAnimations()) {
  const nome = a.getName().replace(/_kimodo$/, '');
  const velho = root.listAnimations().find(x => x.getName() === nome);
  const nova = doc.createAnimation(nome);
  let n = 0;
  for (const ch of a.listChannels()) {
    const alvo = nos.get(ch.getTargetNode()?.getName());
    if (!alvo) continue;
    const s = ch.getSampler();
    const ent = doc.createAccessor().setType('SCALAR').setArray(s.getInput().getArray().slice()).setBuffer(buf);
    const sai = doc.createAccessor().setType(s.getOutput().getType()).setArray(s.getOutput().getArray().slice()).setBuffer(buf);
    const ns = doc.createAnimationSampler().setInput(ent).setOutput(sai).setInterpolation(s.getInterpolation());
    nova.addSampler(ns).addChannel(doc.createAnimationChannel().setTargetNode(alvo).setTargetPath(ch.getTargetPath()).setSampler(ns));
    n++;
  }
  if (velho) velho.dispose();
  console.log('troca', nome, n, 'canais');
}
await io.write(saidaP, doc);
