// Espera para reviver: quem cai fica caído ESPERA_REVIVER segundos (src/combate/morte.js) antes de poder levantar.
// Enquanto espera, a câmera continua no corpo: dá para ver o mapa e quem chega para revistar a bolsa.
// O botão Reviver, a tecla e o modo automático só funcionam quando o tempo acaba. O botão mostra "Reviver em N".
// Para a tela de morte: #mortoTempo (criado antes do #bReviver) mostra "Volta em N s"; window.rpMorte.falta() diz quanto
// falta (s) e #morto ganha data-falta e a classe "espera".
// Roda por último (depois do patch-wasd).
const fs = require('node:fs');
let s = fs.readFileSync('src/main.js', 'utf8'), total = 0;
function troca(a, b, rotulo) {
  const n = s.split(a).length - 1;
  if (n !== 1) throw Error(`[morte] ${rotulo}: âncora ${n === 0 ? 'ausente' : 'repetida'}: ` + a.slice(0, 90));
  s = s.replace(a, () => b); total++;
}
if (s.includes("from './combate/morte.js'")) throw Error('[morte] já instalado');
s = "import { ESPERA_REVIVER as rpESPERA_REVIVER, faltaReviver as rpFaltaReviver, textoBotao as rpTextoReviver, textoTempo as rpTextoTempo } from './combate/morte.js';\n" + s;
// a hora da morte, no relógio de verdade (não para com a câmera lenta nem com o jogo pausado no fundo)
troca("perderXPNaMorte(); H.vivo = false;", "perderXPNaMorte(); H.vivo = false; H.rpMorreuEm = performance.now() / 1000; rpMorteTela();", 'hora da morte');
// reviver (botão, tecla, automático) só depois da espera
troca("function reviverNoLugar() {\n", "function reviverNoLugar() {\n  if (!H.vivo && rpMorteFalta() > 0) return;\n", 'espera no reviver');
troca("function reviver() {", `function rpMorteFalta() { return H.vivo ? 0 : rpFaltaReviver(H.rpMorreuEm, performance.now() / 1000, rpESPERA_REVIVER); }
// contagem na tela de morte: botão travado com "Reviver em N" até poder levantar
function rpMorteTela() {
  const el = $('#morto'), b = $('#bReviver'); if (!el) return;
  const falta = rpMorteFalta(), espera = !H.vivo && falta > 0;
  el.dataset.falta = String(Math.ceil(falta - 1e-6)); el.classList.toggle('espera', espera);
  if (b) { b.disabled = espera; b.textContent = rpTextoReviver(H.vivo ? 0 : falta); }
  // contador "Volta em N s" entre o texto e o botão (o visual é do hud-limpo.css)
  let t = $('#mortoTempo'); if (!t) { t = document.createElement('span'); t.id = 'mortoTempo'; if (b) el.insertBefore(t, b); else el.append(t); }
  t.hidden = !espera; t.textContent = espera ? rpTextoTempo(falta) : '';
}
setInterval(() => { if (!H.vivo || $('#morto')?.classList.contains('espera')) rpMorteTela(); }, 200);
window.rpMorte = {espera:rpESPERA_REVIVER, falta:() => rpMorteFalta()};
function reviver() {`, 'contagem');
fs.writeFileSync('src/main.js', s);
console.log('[morte] ' + total + ' trocas em src/main.js OK');
