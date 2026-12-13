// Música 8 bits por ambiente (src/audio/): liga ao jogo.
//   - Salão da Guilda (e menu), Cemitério, Floresta e Catacumbas têm cada um a sua trilha; perto de um chefe vivo
//     entra a do chefe; morto, a música abaixa;
//   - controle de volume (♪, barra e "mudo") no painel Controles, guardado neste aparelho.
//   - sons das habilidades e do ataque básico (src/audio/efeitos.js), com volume próprio (Efeitos) no mesmo painel;
//     os dos outros jogadores tocam mais baixo conforme a distância.
// Roda depois do patch-ranking (usa o gancho de testes dele).
const fs = require('node:fs');
let total = 0;
function trocar(s, a, b, rotulo) {
  if (s.split(a).length !== 2) throw Error('[musica] ' + rotulo + ': âncora não única (' + (s.split(a).length - 1) + '): ' + a.slice(0, 110));
  total++; return s.replace(a, () => b);
}
const depois = (s, a, b, r) => trocar(s, a, a + b, r);
let s = fs.readFileSync('src/main.js', 'utf8');
s = "import { criarMusica as rpCriarMusica } from './audio/musica.js';\nlet rpMusica = null;\n" + s;
s = depois(s, "$('#load').style.display = 'none';", `
  rpMusica = rpCriarMusica({estado:() => ({
    mapa:lobbyPersonagens?.visivel() ? 'menu' : MAPA_ID,
    chefe:!!MAPA_ID && esqs.some(e => e.chefe && !e.morto && Math.hypot(e.g.position.x - H.pos.x, e.g.position.z - H.pos.z) < 16),
    morto:!H.vivo,
  })});
  rpMusica.montarControle(document.getElementById('modos'));`, 'música e controle de volume');
s = trocar(s, 'ranking:() => rpRank,', 'ranking:() => rpRank, musica:() => rpMusica,', 'testes');
// ---- sons das habilidades (src/audio/efeitos.js): o seu herói e, mais baixo conforme a distância, os outros jogadores
s = trocar(s, '  if (h.f()) {\n    registrarCombate();\n', '  if (h.f()) {\n    registrarCombate();\n    rpMusica?.efeito(n, i);\n', 'som da habilidade');
s = trocar(s, '  if (!podeAtacar(AA.alvo) || !dentroDoBasico(AA.alvo)) return;\n  const n = heroi.nome, b = BASICO[n]', "  if (!podeAtacar(AA.alvo) || !dentroDoBasico(AA.alvo)) return;\n  rpMusica?.efeito(heroi.nome, 'b');   // o golpe saiu\n  const n = heroi.nome, b = BASICO[n]", 'som do ataque básico');
s = trocar(s, 'const r = REMOTOS.get(m.i); if (!r?.obj || !r.vivo || r.mapa !== MAPA_ID) return;\n  const o = r.obj, n = r.heroi, b = BASICO[n]',
  "const r = REMOTOS.get(m.i); if (!r?.obj || !r.vivo || r.mapa !== MAPA_ID) return;\n  rpSomRemoto(r, 'b');\n  const o = r.obj, n = r.heroi, b = BASICO[n]", 'som do básico dos outros');
s = trocar(s, 'const r = REMOTOS.get(m.i); if (!r?.obj || !r.vivo || r.mapa !== MAPA_ID) return;\n  const o = r.obj, ck = META[r.heroi].clips',
  'const r = REMOTOS.get(m.i); if (!r?.obj || !r.vivo || r.mapa !== MAPA_ID) return;\n  rpSomRemoto(r, m.k);\n  const o = r.obj, ck = META[r.heroi].clips', 'som da habilidade dos outros');
s = trocar(s, 'function basicoRemoto(m) {\n', `// som de outro jogador: mais baixo quanto mais longe (some a uns 18 m)
function rpSomRemoto(r, qual) {
  const d = Math.hypot(r.pos.x - H.pos.x, r.pos.z - H.pos.z), v = Math.max(0, 1 - d / 18) * .55;
  if (v > .02) rpMusica?.efeito(r.heroi, qual, v);
}
function basicoRemoto(m) {
`, 'volume pela distância');
fs.writeFileSync('src/main.js', s);
console.log(`[musica] ${total} trechos`);
