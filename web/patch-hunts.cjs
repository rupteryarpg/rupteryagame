// Hunts cheias e corridas, na pegada do Tibia (números em src/combate/ritmo-hunt.js):
// - os pontos de monstro a até 16 m de alguém já soltam os bichos (antes só a 5 m e com visão livre: o mapa parecia vazio
//   até a gente encostar em cada tenda);
// - o bando volta inteiro (antes, depois do primeiro bando, o ponto passava a soltar um monstro só);
// - o renascer vem 14 s depois que o último do bando cai, longe de quem caça (7 m ou mais, como o bloqueio de spawn do
//   Tibia) e com alguém por perto (até 30 m); antes eram 20 s e só com o herói a 5 m do ponto;
// - bandos da Floresta com um monstro a mais, tocas dos andares soltando dois, e mais monstros vivos por mapa;
// - vida, dano e XP de cada monstro mais baixos (progressao.js) para o ganho por hora não explodir.
// Rode depois de todos os outros patches do main.js.
const fs = require('fs');
let s = fs.readFileSync('src/main.js', 'utf8');
function trocar(a, b, nome) {
  const n = s.split(a).length - 1;
  if (n !== 1) throw new Error(`[hunts] ${nome}: ${n} ocorrências`);
  s = s.replace(a, () => b);
}

trocar("import { areaDoMapa as rpAreaDoMapa } from './andares/regras.js';",
  "import { areaDoMapa as rpAreaDoMapa } from './andares/regras.js';\n"
  + "import { RITMO_HUNT as rpRITMO, maxVivosHunt as rpMaxVivosHunt, extrasDoPonto as rpExtrasDoPonto, podeRenascer as rpPodeRenascer } from './combate/ritmo-hunt.js';",
  'import do ritmo');

// os pontos enchem tudo o que está perto de quem caça
trocar("function origemPercebe(origem) {\n  if (VIAGEM.ativa) return null;\n",
  "function origemPercebe(origem) {\n  if (VIAGEM.ativa) return null;\n"
  + "  if (rpAreaDoMapa(MAPA_ID)) return encontrarAtivador(origem, H, REMOTOS.values(), MAPA_ID, () => true, rpRITMO.raioSurgir);\n",
  'raio de surgir');

// mais monstros vivos por mapa
trocar("return Math.max(0, (CFG.maxVivos || 12) - esqs.filter(e => !e.morto && !e.sumir).length);",
  "return Math.max(0, rpMaxVivosHunt(MAPA_ID, CFG.maxVivos || 12) - esqs.filter(e => !e.morto && !e.sumir).length);",
  'máximo de vivos');

// o bando volta inteiro: cada morte do ponto entra na mesma volta
trocar("if (!this.boneco && !renascimentos.some(r => r.origem === origem)) renascimentos.push({origem, tipo:this.tipo, patrulha:this.patrulha, em:T + 20});",
  "if (!this.boneco && !this.chefe && !this.rpInvocador) rpGuardarRenascer(origem, this);",
  'renascer do bando');

// pontos com bando maior e tocas soltando dois
trocar("  if (tocas.length) { const t = escolherToca(tipo); if (!t) return false; esqs.push(new Esq(t, {tipo:t.tipo, patrulha:true})); return true; }",
  "  if (tocas.length) { const t = escolherToca(tipo); if (!t) return false; esqs.push(new Esq(t, {tipo:t.tipo, patrulha:true}));\n"
  + "    if (!tipo) for (const b of rpExtrasDoPonto(t, MAPA_ID)) { if (!podeCriarInimigo()) break; esqs.push(new Esq(t, {tipo:b, patrulha:true})); }\n"
  + "    return true; }",
  'toca em dupla');
trocar("  if (!tipo) for (const b of t.bando || []) { if (!podeCriarInimigo()) break; esqs.push(new Esq(t, {tipo:b, patrulha:true})); }\n",
  "  if (!tipo) for (const b of t.bando || []) { if (!podeCriarInimigo()) break; esqs.push(new Esq(t, {tipo:b, patrulha:true})); }\n"
  + "  if (!tipo) for (const b of rpExtrasDoPonto(t, MAPA_ID)) { if (!podeCriarInimigo()) break; esqs.push(new Esq(t, {tipo:b, patrulha:true})); }\n",
  'bando maior');

// renascer nos mapas de caça: o bando inteiro, longe de quem caça
trocar("function processarRenascimentos() {\n  if (!podeCriarInimigo()) return;\n  let vagas = vagasInimigos();\n  for (let i = renascimentos.length - 1; i >= 0; i--) {\n    if (vagas <= 0) break;\n    const r = renascimentos[i]; if (T < r.em) continue;\n    const {origem} = r;\n",
  "function rpGuardarRenascer(origem, e) {\n"
  + "  let r = renascimentos.find(q => q.origem === origem);\n"
  + "  if (!r) renascimentos.push(r = {origem, tipo:e.tipo, tipos:[], patrulha:e.patrulha, em:0});\n"
  + "  (r.tipos ||= []).push(e.tipo);\n"
  + "  r.em = T + (rpAreaDoMapa(MAPA_ID) ? rpRITMO.renascer : 20); // conta do último do bando que caiu\n"
  + "}\n"
  + "const rpDaOrigem = (e, origem) => e.cova === origem || e.tenda === origem || e.toca === origem;\n"
  + "function processarRenascimentos() {\n  if (!podeCriarInimigo()) return;\n  let vagas = vagasInimigos();\n  const hunt = !!rpAreaDoMapa(MAPA_ID);\n"
  + "  for (let i = renascimentos.length - 1; i >= 0; i--) {\n    if (vagas <= 0) break;\n    const r = renascimentos[i]; if (T < r.em) continue;\n    const {origem} = r;\n"
  + "    if (hunt) {\n"
  + "      if (T < (origem.livre || 0) || esqs.some(e => !e.morto && !e.sumir && rpDaOrigem(e, origem))) continue; // o bando ainda está de pé\n"
  + "      const perto = encontrarAtivador(origem, H, REMOTOS.values(), MAPA_ID, () => true, rpRITMO.raioRenascer);\n"
  + "      if (!rpPodeRenascer(perto?.distancia)) continue;\n"
  + "      origem.ocupante = null;\n"
  + "      if (origem.ac && origem.estado !== 'fechada') fecharCova(origem);\n"
  + "      for (const tipo of (r.tipos?.length ? r.tipos : [r.tipo])) { if (vagas <= 0) break; esqs.push(new Esq(origem, {tipo, patrulha:r.patrulha})); vagas--; }\n"
  + "      renascimentos.splice(i, 1); continue;\n"
  + "    }\n",
  'renascer longe de quem caça');

fs.writeFileSync('src/main.js', s);
console.log('Hunts cheias instaladas: pontos acordam a 16 m, bando volta inteiro e renasce longe de quem caça.');
