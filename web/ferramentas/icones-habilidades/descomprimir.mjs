// Tira a compressão meshopt dos GLB dos heróis (o importador do Blender via pip não lê meshopt) e grava em ./glb
// Uso: npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer && node descomprimir.mjs Mago Cowboy Monge Guerreiro Arqueira Druida Ninja
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dequantize } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import fs from 'node:fs';
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder});
const M = new URL('../../src/modelos/', import.meta.url).pathname;
fs.mkdirSync('glb', {recursive:true});
for (const n of process.argv.slice(2)) {
  const doc = await io.read(M + n + '.glb');
  for (const e of doc.getRoot().listExtensionsUsed()) if (e instanceof EXTMeshoptCompression || e instanceof KHRMeshQuantization) e.dispose();
  await doc.transform(dequantize());
  await io.write('glb/' + n + '.glb', doc);
  console.log(n, 'ok', doc.getRoot().listExtensionsUsed().map(e => e.extensionName).join(','));
}
