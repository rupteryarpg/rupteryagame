// Coluna da direita com botão "Menu" que recolhe e abre os botões (src/ui/doca-menu.js), e as montarias fora do jogo
// (ficam só os pets): sem botão Montar, sem montar pela tecla, a aba "Montaria e Pet" vira "Pets" e a montaria não
// soma mais no poder (a ficha e o ranking contam itens, conjuntos e pet).
// Roda depois do patch-ranking (a coluna da direita já tem o Ranking).
const fs = require('node:fs');
let total = 0;
function trocar(s, a, b, rotulo) {
  if (s.split(a).length !== 2) throw Error('[doca] ' + rotulo + ': âncora não única (' + (s.split(a).length - 1) + '): ' + a.slice(0, 110));
  total++; return s.replace(a, () => b);
}
function arquivo(caminho, fn) { fs.writeFileSync(caminho, fn(fs.readFileSync(caminho, 'utf8'))); }

arquivo('src/main.js', s => {
  s = "import { criarMenuDoca as rpCriarMenuDoca } from './ui/doca-menu.js';\n" + s;
  s = trocar(s, "$('#load').style.display = 'none';", "$('#load').style.display = 'none';\n  rpCriarMenuDoca().montar();", 'botão Menu');
  // montarias fora do jogo
  s = trocar(s, 'function montar(on = !montado) {\n', 'function montar(on = !montado) {\n  if (on) return false;   // as montarias saíram do jogo (ficam só os pets)\n', 'não monta');
  s = trocar(s, "$('#montarBtn').hidden = !SAVE.montaria;", "$('#montarBtn').hidden = true;", 'sem botão Montar');
  s = trocar(s, "    <h2 style=\"margin-top:18px\">Montaria ${SAVE.montaria ? `<button data-acao=\"montar\" class=\"${montado ? 'on' : ''}\">${montado ? 'Desmontar' : 'Montar'} (M)</button>` : ''}</h2>\n    <div class=\"cartoes\">${MONTARIAS.map(id => cartaoColecao(id, SAVE.montarias.includes(id), SAVE.montaria === id, `caçada “${fonte(id)}”`)).join('')}</div>\n", '', 'aba sem montarias');
  s = trocar(s, '<div class="dica">O pet segue você e dá o bônus o tempo todo. A montaria acelera a viagem fora de combate. Atacar ou ser perseguido desmonta; é preciso ficar ${MOVIMENTO.combateSegundos} s sem lutar e escapar da perseguição para montar de novo.</div>',
    '<div class="dica">O pet segue você e dá o bônus o tempo todo. Quem está com você na caçada ou no Salão da Guilda também vê o seu pet.</div>', 'dica dos pets');
  return s;
});
arquivo('index.html', s => trocar(s, '<button role="tab" data-aba="montaria"><span class="ic" data-ic="SM_Icon_Horseshoe_01"></span><span>Montaria e Pet</span></button>',
  '<button role="tab" data-aba="montaria"><span class="ic" data-ic="SM_Pet_Crow_01"></span><span>Pets</span></button>', 'aba Pets'));
arquivo('public/hud-limpo.js', s => trocar(s, "'campo','bolsaBtn'", "'campo','rpDockMenu','bolsaBtn'", 'botão Menu na coluna'));
console.log(`[doca] ${total} trechos`);
