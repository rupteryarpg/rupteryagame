// Música 8 bits por ambiente (src/audio/): liga ao jogo.
//   - Salão da Guilda (e menu), Cemitério, Floresta e Catacumbas têm cada um a sua trilha; perto de um chefe vivo
//     entra a do chefe; morto, a música abaixa;
//   - controle de volume (♪, barra e "mudo") no painel Controles, guardado neste aparelho.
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
fs.writeFileSync('src/main.js', s);
console.log(`[musica] ${total} trechos`);
