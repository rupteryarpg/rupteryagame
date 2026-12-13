// Ranking de Poder e de Nível, Geral ou por classe (src/ranking/): liga ao jogo.
//   - botão "Ranking" na coluna da direita do HUD (embaixo do Bestiário; no toque, solto embaixo dele);
//   - a janela pede a lista ao servidor (Edge Function rp-ranking, pela conta: src/online/account.js), que lê os
//     personagens do banco e calcula o poder com a mesma soma da ficha (src/ranking/poder-estado.js);
//   - sem servidor (modo local), mostra só o personagem aberto, com a mesma conta.
// Roda por último (depois do patch-hud-limpo). O motor do ranking do servidor sai de servidor/gerar-ranking.mjs e
// servidor/empacotar-ranking.mjs, que rodam logo depois deste patch.
const fs = require('node:fs');
let total = 0;
function trocar(s, a, b, rotulo) {
  if (s.split(a).length !== 2) throw Error('[ranking] ' + rotulo + ': âncora não única (' + (s.split(a).length - 1) + '): ' + a.slice(0, 110));
  total++; return s.replace(a, () => b);
}
const depois = (s, a, b, r) => trocar(s, a, a + b, r);
function arquivo(caminho, fn) { fs.writeFileSync(caminho, fn(fs.readFileSync(caminho, 'utf8'))); }

// ------------------------------------------------------------------ jogo
arquivo('src/main.js', s => {
  s = `import { criarRanking as rpCriarRanking } from './ranking/ranking.js';
import { linhasDoEstado as rpRankLinhas, poderDoEstado as rpRankPoder } from './ranking/poder-estado.js';
import { PERSONAGENS as rpRkPersonagens, FUNCOES as rpRkFuncoes } from './lobby/personagens.js';
let rpRank = null;
` + s;
  s = depois(s, "$('#load').style.display = 'none';", `
  rpRank = rpCriarRanking({
    personagens:rpRkPersonagens, funcoes:rpRkFuncoes,
    ativo:() => !lobbyPersonagens?.visivel(),
    parar:() => { pararTudo(); fecharMira(); teclas.clear(); },
    foco:() => canvas.focus(),
    // o personagem aberto, com a mesma conta do servidor (para o modo sem servidor)
    local:() => !heroi ? null : rpRankLinhas({...SAVE, heroi:heroi.nome, _s:{nome:EU.nome || heroi.nome}}, ITENS, CONJUNTOS),
    buscar:pedido => {
      const s = rpServidor();
      if (s?.rankingHerois) return s.rankingHerois({...pedido, slot:PERFIL_ATUAL, amb:s.amb});
      return typeof window.rpRankingTeste === 'function' ? window.rpRankingTeste({...pedido, slot:PERFIL_ATUAL}) : null;   // testes headless
    },
  });
  rpRank.montar();`, 'botão e janela do ranking');
  // para os testes: a janela, a conta do ranking e a da ficha lado a lado
  s = trocar(s, 'inv:{save:() => SAVE,', 'ranking:() => rpRank, rankPoder:(n, o) => rpRankPoder(SAVE, n, ITENS, CONJUNTOS, o), fichaPoder:(n, m) => rpPoder.poderDetalhe(statsDe(n, m), n).total, CONJUNTOS, inv:{save:() => SAVE,', 'testes');
  return s;
});

// ------------------------------------------------------------------ conta: o pedido vai para a Edge Function rp-ranking
arquivo('src/online/account.js', s => trocar(s, '  async ranking(){', `  async rankingHerois(body){
   const {data,error}=await client.functions.invoke('rp-ranking',{body});
   if(error){let det=null;try{det=await error.context?.json?.();}catch{}throw new Error(det?.erro||'Ranking indisponível agora.');}
   return data?.ok?data:null;
  },
  async ranking(){`, 'conta: ranking de heróis'));

// ------------------------------------------------------------------ HUD limpa: o botão entra na coluna da direita
arquivo('public/hud-limpo.js', s => trocar(s, "'rpBestQuick','rpGearQuick'", "'rpBestQuick','rpRankBtn','rpGearQuick'", 'coluna da direita'));

console.log(`[ranking] ${total} trechos`);
