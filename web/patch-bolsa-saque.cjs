// Saque dos monstros: uma bolsa por monstro (src/itens/bolsa-saque.js). Antes, cada item que caía virava uma bolsa no
// chão; agora o que cai junto vai na mesma bolsa e o herói pega tudo dela, um item depois do outro. Com o servidor,
// cada item continua sendo um saque separado (o servidor confere e entrega cada um); só o chão mudou.
// Roda depois do patch-servidor (criarDrop com o saque do servidor) e do patch-ranking.
const fs = require('node:fs');
let total = 0;
function trocar(s, a, b, rotulo) {
  if (s.split(a).length !== 2) throw Error('[bolsa-saque] ' + rotulo + ': âncora não única (' + (s.split(a).length - 1) + '): ' + a.slice(0, 110));
  total++; return s.replace(a, () => b);
}
let s = fs.readFileSync('src/main.js', 'utf8');
s = "import * as rpBolsaSaque from './itens/bolsa-saque.js';\n" + s;
s = trocar(s, 'function criarDrop(id, p, srv = null) {\n', `function criarDrop(id, p, srv = null) {
  { const junto = rpBolsaSaque.bolsaJunto(drops, p, T); if (junto) { rpBolsaSaque.guardar(junto, id, srv); return; } }   // um monstro, uma bolsa
`, 'bolsa do mesmo monstro');
s = trocar(s, 'drops.push({id, g, m, t0:T, aberta:0, srv});', 'drops.push({id, g, m, t0:T, aberta:0, srv, origem:{x:p.x, z:p.z}, resto:[]});', 'bolsa nova');
s = trocar(s, 'function abrirBolsa(d) {\n  d.aberta = T;', `function abrirBolsa(d) {
  if (rpBolsaSaque.proximo(d, T)) { if (!semTela) faiscasOuro(d.g.position.clone().setY(.45), 4, .3); return; }   // ainda tem item: continua fechada
  d.aberta = T;`, 'pegar o próximo item');
s = trocar(s, '      if (SRV) { rpPegarServidor(d); continue; }', '      if (T < (d.esperaAte || 0)) continue;\n      if (SRV) { rpPegarServidor(d); continue; }', 'pausa entre itens');
fs.writeFileSync('src/main.js', s);
console.log(`[bolsa-saque] ${total} trechos`);
