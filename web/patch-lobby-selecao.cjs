// Seleção de personagem nova (src/lobby/lobby-selecao.js): retratos com rolagem à esquerda, praça 3D com um pódio
// no meio e painel à direita. Troca o lobby dos três altares pintados por ela.
const fs = require('node:fs');
function trocar(s, a, b, rotulo) {
  if (s.split(a).length !== 2) throw Error(rotulo + ': âncora não única: ' + a.slice(0, 120));
  console.log('[seleção] ' + rotulo + ' OK'); return s.replace(a, () => b);
}
let s = fs.readFileSync('src/main.js', 'utf8');
s = trocar(s, "import {criarLobby} from './lobby/lobby-brisa.js';", "import {criarLobby} from './lobby/lobby-selecao.js';", 'lobby novo');
s = trocar(s, "btLobby.id='abrirLobbyBtn';btLobby.textContent='Personagens';btLobby.title='Voltar ao lobby dos 3 altares';",
  "btLobby.id='abrirLobbyBtn';btLobby.textContent='Voltar ao menu principal';btLobby.title='Voltar à escolha de personagem';", 'botão do menu');
fs.writeFileSync('src/main.js', s);
console.log('SELEÇÃO: retratos com rolagem, mais jogados primeiro, classes, praça 3D com pódio.');
