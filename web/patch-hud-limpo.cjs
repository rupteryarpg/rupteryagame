// HUD limpa no computador: cada painel num lugar fixo, sem nada por cima de nada, e o Automático como botão de ligar e
// desligar na barra de habilidades. O visual fica em public/hud-limpo.css e a arrumação em public/hud-limpo.js; aqui só
// entram no index.html, depois do tema (para valer por cima dele).
const fs = require('node:fs');
let s = fs.readFileSync('index.html', 'utf8');
const tag = '<link rel="stylesheet" href="./hud-limpo.css"><script defer src="./hud-limpo.js"></script>';
if (!s.includes(tag)) {
  const ancora = '<link rel="stylesheet" href="./rupterya-tema.css">';
  if (s.split(ancora).length !== 2) throw Error('HUD limpa: âncora do tema ausente ou repetida no index.html');
  s = s.replace(ancora, () => ancora + tag);
  fs.writeFileSync('index.html', s);
}
console.log('[hud-limpo] HUD limpa instalada');
