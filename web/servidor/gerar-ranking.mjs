// Gera servidor/dados-ranking.gerados.js: os atributos de cada item e os bônus de conjunto, do jogo JÁ montado por
// todos os patches (rode por último, na cópia do build, depois do patch-ranking). É o que a Edge Function rp-ranking
// precisa para somar o poder igual à ficha do jogo. Monta os itens do mesmo jeito de servidor/gerar-dados.mjs; o teste
// headless (lobby_mago/ranking.py) confere item por item contra os do jogo rodando.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { prepararEquipamentos } from '../src/combate/equipamentos.js';
import { prepararItensCombate } from '../src/combate/equipamento-combate.js';
import { prepararArmasElementais } from '../src/combate/elementos-arma.js';
import { itensDePrata } from '../src/andares/regras.js';
import { ANEL_BENCAO } from '../src/bestiario.js';
import { itensDeLucro } from '../src/itens/lucro.js';
import { itensDeAlquimia } from '../src/itens/alquimia.js';
import { escreverCatalogo, lerCatalogo } from '../src/ranking/catalogo.js';
import { deepStrictEqual } from 'node:assert';

const raiz = new URL('..', import.meta.url);
const main = readFileSync(new URL('src/main.js', raiz), 'utf8');
const pers = readFileSync(new URL('src/lobby/personagens.js', raiz), 'utf8');
function bloco(inicio, fim = '\n};') {
  const a = main.indexOf(inicio); if (a < 0) throw Error('dados do ranking: trecho ausente ' + inicio);
  const b = main.indexOf(fim, a); if (b < 0) throw Error('dados do ranking: fim ausente ' + inicio);
  return main.slice(a + inicio.length - 1, b + fim.length - 1);
}
const avaliar = t => new Function('return (' + t + ')')();

const ITENS = avaliar(bloco('const ITENS = {'));
itensDePrata(ITENS);
itensDeLucro(ITENS);
itensDeAlquimia(ITENS);
prepararEquipamentos(ITENS);
const ARMAS_INICIAIS = avaliar(pers.slice(pers.indexOf('export const ARMAS_INICIAIS = {') + 'export const ARMAS_INICIAIS = '.length, pers.indexOf('};', pers.indexOf('export const ARMAS_INICIAIS')) + 1));
for (const [classe, id] of Object.entries(ARMAS_INICIAIS)) ITENS['inicial_' + classe] = {...ITENS[id], nome:'Arma comum · ' + classe, rar:'comum', st:{}};
prepararItensCombate(ITENS);
prepararArmasElementais(ITENS);
ITENS.anel_bencao = {...ANEL_BENCAO, st:{...ANEL_BENCAO.st}};

// só o que entra na soma do poder: os atributos que a ficha soma (statsDe) e o que os conjuntos precisam
export const CHAVES_PODER = ['vida', 'mana', 'dano', 'danoBase', 'defesa', 'resMagica', 'vel', 'regen', 'velAtq', 'recarga', 'critico', 'danoCritico'];
const itens = {};
for (const [id, it] of Object.entries(ITENS)) {
  const st = {};
  for (const k of CHAVES_PODER) if (Number.isFinite(it.st?.[k]) && it.st[k]) st[k] = it.st[k];
  if (!Object.keys(st).length && !it.conj) continue;
  const c = {st};
  if (it.conj) c.conj = it.conj;
  if (it.nivelItem && it.nivelItem !== 1) c.nivelItem = it.nivelItem;
  itens[id] = c;
}
const CONJUNTOS = Object.fromEntries(Object.entries(avaliar(bloco('const CONJUNTOS = {'))).map(([k, c]) => [k, {bonus:c.bonus}]));
// catálogo em texto curto (src/ranking/catalogo.js): o motor da Edge Function vai inteiro na publicação
const texto = escreverCatalogo(itens);
deepStrictEqual(lerCatalogo(texto), itens, 'o catálogo curto tem que voltar igual');
const saida = `// GERADO por servidor/gerar-ranking.mjs a partir do jogo montado: não edite à mão.
import { lerCatalogo } from '../src/ranking/catalogo.js';
export const ITENS = lerCatalogo(${JSON.stringify(texto)});
export const CONJUNTOS = ${JSON.stringify(CONJUNTOS)};
`;
writeFileSync(fileURLToPath(new URL('servidor/dados-ranking.gerados.js', raiz)), saida);
console.log(`Dados do ranking: ${Object.keys(itens).length} itens com atributos, ${Object.keys(CONJUNTOS).length} conjuntos · ${Math.round(saida.length / 1024)} KB`);
