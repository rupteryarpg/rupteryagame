// Comprime os modelos de modelos_fonte/ (GLB exportados do Blender) para src/modelos/ com meshopt.
// Uso: npm run modelos
// Mantém nomes de nós e materiais (o jogo procura peças e materiais de brilho pelo nome)
// e não quantiza posições nem UVs (o jogo troca os materiais e usa a geometria direto).
// -kv mantém as UVs: os GLB vêm sem textura (a paleta é aplicada no jogo), e sem -kv o gltfpack as descarta.
import { execFileSync } from 'node:child_process';
import { readdirSync, statSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const fonte = join(raiz, 'modelos_fonte'), destino = join(raiz, 'src', 'modelos');
if (!existsSync(fonte)) { console.error('Coloque os GLB exportados em web/modelos_fonte/'); process.exit(1); }
mkdirSync(destino, { recursive: true });
const gltfpack = join(raiz, 'node_modules', '.bin', 'gltfpack');
for (const f of readdirSync(fonte).filter(f => f.endsWith('.glb')).sort()) {
  const saida = join(destino, f);
  execFileSync(gltfpack, ['-i', join(fonte, f), '-o', saida, '-cc', '-kn', '-km', '-ke', '-kv', '-vpf', '-vtf', '-ar', '16', '-af', '0'], { stdio: 'inherit' });
  const nome = f.replace(/\.glb$/, '');
  console.log(`${nome}: ${Math.round(statSync(join(fonte, f)).size / 1024)} KB -> ${Math.round(statSync(saida).size / 1024)} KB`);
}
// Uma exportação parcial de personagens não pode apagar os tamanhos dos mapas e inimigos.
const tamanhos = Object.fromEntries(readdirSync(destino).filter(f => f.endsWith('.glb')).sort()
  .map(f => [f.replace(/\.glb$/, ''), statSync(join(destino, f)).size]));
writeFileSync(join(raiz, 'src', 'dados', 'tamanhos.json'), JSON.stringify(tamanhos) + '\n');
