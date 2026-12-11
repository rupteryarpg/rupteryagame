// Identidade visual do Rupterya: fontes do tema, o bestiário em forma de livro (com os chefes dos andares) e o selo do R
// como ícone da página. O tema em si fica em public/rupterya-tema.css (o build põe por último no index.html).
const fs = require('node:fs');
function arquivo(f, fn) {
  let s = fs.readFileSync(f, 'utf8');
  const troca = (a, b) => {
    const n = s.split(a).length - 1;
    if (n !== 1) throw Error(`Tema (${f}): âncora ${n === 0 ? 'ausente' : 'repetida'}: ` + a.slice(0, 90));
    s = s.replace(a, () => b);
  };
  fn(troca);
  fs.writeFileSync(f, s);
}
arquivo('src/main.js', troca => {
  troca("import { criarGuilda } from './guilda/guilda.js';", "import './ui/tema.js';\nimport { criarGuilda } from './guilda/guilda.js';");
  // o livro mostra também os chefes dos andares que o personagem já derrotou
  troca("bestiario:()=>renderBestiario(SAVE.stats.tipos,ic,afinidadesMonstro)",
    "bestiario:()=>renderBestiario(SAVE.stats.tipos,ic,afinidadesMonstro,{andares:rpAndaresLista,chefes:SAVE.andares?.chefes||{}})");
  troca("let rpAndares = null;", "let rpAndares = null;\nimport { ANDARES as rpAndaresLista } from './andares/regras.js';");
});
arquivo('index.html', troca => {
  troca('<link rel="icon" type="image/png" href="./favicon.png">', '<link rel="icon" type="image/svg+xml" href="./ui/selo-r.svg">');
  troca('</body>', '<link rel="stylesheet" href="./rupterya-tema.css"></body>');
});
console.log('Tema do Rupterya instalado');
