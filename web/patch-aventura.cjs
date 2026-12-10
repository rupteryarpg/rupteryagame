const fs = require('node:fs');
const path = 'src/lobby/lobby.js';
let source = fs.readFileSync(path, 'utf8');
const call = /await\s+entrar\(\s*(\w+)\s*,\s*(\w+)\s*,\s*(\w+)\s*\)/g;
const matches = [...source.matchAll(call)];
const roster = source.match(/gravarPerfis\(\s*(\w+)\s*\)/)?.[1];
if (matches.length !== 1 || !roster) throw Error('Fluxo do lobby incompatível');
source = source.replace(call, (_, slot, profile, fresh) => `
  if (${fresh}) {
    const atualizados = ${roster}.slice();
    atualizados[${slot}] = ${profile};
    localStorage.removeItem("rupterya-personagem-save-" + (${slot} + 1));
    gravarPerfis(atualizados);
    ${roster}[${slot}] = ${profile};
    queueMicrotask(() => {
      document.getElementById('rpLobby').querySelector('[data-altar="' + ${slot} + '"]').click();
      document.getElementById('rpLobby').querySelector('#rpTitulo').textContent = 'Personagem criado';
      document.getElementById('rpLobby').querySelector('#rpEntrar').focus({preventScroll:true});
    });
    return;
  }
  await entrar(${slot}, ${profile}, false)`);
source = source.replaceAll('ENTRAR NO MUNDO', 'Ir para Aventura');
if (!source.includes('Ir para Aventura')) throw Error('Ação de aventura ausente');
fs.writeFileSync(path, source);
