// Música 8 bits por ambiente (src/audio/): liga ao jogo.
//   - Salão da Guilda (e menu), Cemitério, Floresta e Catacumbas têm cada um a sua trilha; perto de um chefe vivo
//     entra a do chefe; morto, a música abaixa;
//   - controle de volume (♪, barra e "mudo") no painel Controles, guardado neste aparelho.
//   - sons das habilidades e do ataque básico (src/audio/efeitos.js), com volume próprio (Efeitos) no mesmo painel;
//     os dos outros jogadores tocam mais baixo conforme a distância; monstros têm golpe, grito, maldição e especiais.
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
  if (v > .02) rpMusica?.efeito(r.heroi, qual, v, true);
}
// explosão no lugar onde caiu (bola de fogo, meteoro, dinamite: minhas ou de outro jogador), mais baixa quanto mais longe
function rpSomEm(p, tipo) {
  const d = Math.hypot(p.x - H.pos.x, p.z - H.pos.z), v = Math.pow(Math.max(0, 1 - d / 26), 1.2);
  if (v > .03) rpMusica?.impacto(tipo, v);
}
// som dos monstros (golpe, grito, maldição, especial), mais baixo que os do herói e sumindo a uns 20 m; chefe mais forte
function rpSomNpc(e, acao) {
  const p = e?.g?.position; if (!p || !rpMusica) return;
  const d = Math.hypot(p.x - H.pos.x, p.z - H.pos.z), v = Math.pow(Math.max(0, 1 - d / 20), 1.3) * .7;
  if (v > .03) rpMusica.npc(e.tipo, acao, v, !!e.chefe);
}
function basicoRemoto(m) {
`, 'volume pela distância');
s = trocar(s, 'function explodir(p, forte, meteoro, soVisual = false) {\n', "function explodir(p, forte, meteoro, soVisual = false) {\n  rpSomEm(p, meteoro ? 'meteoro' : 'bolaFogo');   // a bola de fogo / o meteoro caiu\n", 'som da bola de fogo e do meteoro caindo');
s = trocar(s, '      const p = new THREE.Vector3(d.p1.x, .4, d.p1.z);\n      FX.explosao(p, {r:1.1, terra:true,',
  "      const p = new THREE.Vector3(d.p1.x, .4, d.p1.z);\n      rpSomEm(p, 'dinamite');\n      FX.explosao(p, {r:1.1, terra:true,", 'som da dinamite estourando');
// cada tiro do Olho morto (com ou sem as melhorias, que mudam a linha) e os tiros do pouso do Mortal (melhoria 2)
const olho = s.match(/(\n {4})(tracer\(o, fim\); flash\(o\);(?:rpTiroVisual\(o,fim,true\);)? ?alvo\.dano\(160, true\);)/);
if (!olho) throw Error('[musica] cada tiro do Olho morto: linha não encontrada');
s = trocar(s, olho[1] + olho[2], olho[1] + "rpMusica?.efeito('Cowboy', 'olho'); " + olho[2], 'cada tiro do Olho morto');
const pouso = "const o = muzzle(), fim = e.g.position.clone().setY(1.2); tracer(o, fim); flash(o);";
if (s.split(pouso).length === 2) s = trocar(s, pouso, pouso + " rpMusica?.efeito('Cowboy', 'olho', .8);", 'tiros do pouso do Mortal');
// monstros: grito ao começar o ataque (às vezes), golpe no instante do acerto (ou do feitiço), maldição e especiais
s = depois(s, "this.at = {t:0, dur:this.anim.tocar('Attack', .08), golpes:I.golpes, i:0, feito:false};", " rpSomNpc(this, 'grito');", 'grito do monstro');
s = depois(s, 'a.i++; if (a.i === a.golpes.length) a.feito = true;', " rpSomNpc(this, 'golpe');", 'golpe do monstro');
s = depois(s, 'if (!c.feito && c.t >= c.em) { c.feito = true;', " rpSomNpc(this, 'maldicao');", 'maldição do necromante');
s = depois(s, ' if(u<1)return true;', "\n rpSomNpc(e,'esp_'+a.tipo);", 'ataque especial do monstro');
fs.writeFileSync('src/main.js', s);
console.log(`[musica] ${total} trechos`);
