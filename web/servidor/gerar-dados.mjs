// Gera servidor/dados.gerados.js a partir do jogo JÁ montado pelos patches (rode depois do patch-pvp, na cópia do build).
// O servidor precisa do catálogo de itens (tipo, raridade, nível, classe, pilha) e das caçadas do diário para validar
// e sortear; o resto (preços, tabelas de saque, limites) fica escrito no próprio servidor/motor.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { prepararEquipamentos } from '../src/combate/equipamentos.js';
import { prepararItensCombate } from '../src/combate/equipamento-combate.js';
import { prepararArmasElementais } from '../src/combate/elementos-arma.js';
import { itensDePrata } from '../src/andares/regras.js';
import { ANEL_BENCAO } from '../src/bestiario.js';
import { itensDeLucro, PRECO_LUCRO } from '../src/itens/lucro.js';
import { itensDeAlquimia, PRECO_ALQUIMIA } from '../src/itens/alquimia.js';
import { itensDeMaterial } from '../src/combate/poder.js';

const raiz = new URL('..', import.meta.url);
const main = readFileSync(new URL('src/main.js', raiz), 'utf8');
const pers = readFileSync(new URL('src/lobby/personagens.js', raiz), 'utf8');

function bloco(inicio, fim = '\n};') {
  const a = main.indexOf(inicio); if (a < 0) throw Error('dados do servidor: trecho ausente ' + inicio);
  const b = main.indexOf(fim, a); if (b < 0) throw Error('dados do servidor: fim ausente ' + inicio);
  return main.slice(a + inicio.length - 1, b + fim.length - 1);
}
const avaliar = t => new Function('return (' + t + ')')();

const ITENS = avaliar(bloco('const ITENS = {'));
itensDePrata(ITENS);
itensDeLucro(ITENS);   // saque para vender (dente de vampiro, troféus dos chefes...) e a barra de prata do ferreiro
itensDeAlquimia(ITENS);   // elixires do alquimista (resistência mágica, pele de osso...)
itensDeMaterial(ITENS);   // peças de Prata Lunar, Aço Temperado e Rúnico (resistência por tipo de ataque dos monstros)
prepararEquipamentos(ITENS);
const EQUIPAVEIS = Object.keys(ITENS).filter(k => ITENS[k].idBase === k);
const ARMAS_INICIAIS = avaliar(pers.slice(pers.indexOf('export const ARMAS_INICIAIS = {') + 'export const ARMAS_INICIAIS = '.length, pers.indexOf('};', pers.indexOf('export const ARMAS_INICIAIS')) + 1));
for (const [classe, id] of Object.entries(ARMAS_INICIAIS)) ITENS['inicial_' + classe] = {...ITENS[id], nome:'Arma comum · ' + classe, rar:'comum', st:{}};
prepararItensCombate(ITENS);
EQUIPAVEIS.push(...prepararArmasElementais(ITENS));
ITENS.anel_bencao = {...ANEL_BENCAO, st:{...ANEL_BENCAO.st}};

const CAMPOS = ['nome', 'tipo', 'classe', 'rar', 'nivelItem', 'nivelMin', 'pilha', 'idBase', 'conj', 'bestiario'];
const ATAQUE = ['dano', 'danoBase', 'velAtq', 'critico', 'danoCritico'];
const catalogo = {};
for (const [id, it] of Object.entries(ITENS)) {
  const c = {};
  for (const k of CAMPOS) if (it[k] !== undefined && it[k] !== null) c[k] = it[k];
  if (it.usar) c.usar = {...it.usar};
  if ((it.st?.defesa || 0) > 0) c.def = 1;          // mão secundária com armadura gasta durabilidade
  // números de ataque (o servidor confere se o herói teria dano para matar o que diz que matou)
  const at = {}; for (const k of ATAQUE) if (Number.isFinite(it.st?.[k]) && it.st[k]) at[k] = it.st[k];
  if (Object.keys(at).length) c.at = at;
  catalogo[id] = c;
}

const PRECO_RAR = avaliar(bloco('const PRECO_RAR = {', '};'));
// bônus de conjunto (só a parte de ataque entra na conta do servidor)
const CONJUNTOS = Object.fromEntries(Object.entries(avaliar(bloco('const CONJUNTOS = {'))).map(([k, c]) => [k, {bonus:c.bonus}]));
const PRECO_ITEM = {...avaliar(bloco('const PRECO_ITEM = {', '};')), ...PRECO_LUCRO, ...PRECO_ALQUIMIA};
// caçadas do diário: o texto vira uma função que recebe o save do servidor (as funções prog leem SAVE e contar)
const cacadas = bloco('const CACADAS = [', '\n];');
const removidas = ['goblins', 'bruto', 'fogueira'];   // a Floresta saiu do jogo (patch-andares)
const precisa = main.match(/const precisa = (lv => [^;]+);/)?.[1];
if (!precisa) throw Error('dados do servidor: curva de XP ausente');
const HEROIS = main.match(/const HEROIS = (\[[^\]]+\])/)?.[1];
if (!HEROIS) throw Error('dados do servidor: lista de heróis ausente');

// variações de nível (_nv5 ... _nv50) são a peça base com nivelItem = nivelMin = faixa: só as bases vão no arquivo
const bases = {}, faixas = {};
for (const [id, c] of Object.entries(catalogo)) {
  const m = id.match(/^(.+)_nv(\d+)$/);
  if (m && c.idBase === m[1] && catalogo[m[1]] && c.nivelItem === +m[2] && c.nivelMin === +m[2]) {
    const {nivelItem, nivelMin, ...resto} = c, {nivelItem:a, nivelMin:b, ...base} = catalogo[m[1]];
    if (JSON.stringify(resto) === JSON.stringify(base)) { (faixas[m[1]] ||= []).push(+m[2]); continue; }
  }
  bases[id] = c;
}
// mais enxuto: idBase igual ao próprio id e a faixa padrão de níveis viram listas
const PADRAO = '5,15,25,35,50', proprios = [], padrao = [];
for (const [id, c] of Object.entries(bases)) if (c.idBase === id) { delete c.idBase; proprios.push(id); }
for (const [b, l] of Object.entries(faixas)) if (l.join() === PADRAO) { padrao.push(b); delete faixas[b]; }
const saida = `// GERADO por servidor/gerar-dados.mjs a partir do jogo montado: não edite à mão.
export const ITENS = ${JSON.stringify(bases)};
for (const id of ${JSON.stringify(proprios)}) ITENS[id].idBase = id;
const FAIXAS = ${JSON.stringify(faixas)};
for (const b of ${JSON.stringify(padrao)}) FAIXAS[b] = [${PADRAO}];
for (const [b, l] of Object.entries(FAIXAS)) for (const n of l) ITENS[b + '_nv' + n] = {...ITENS[b], nivelItem:n, nivelMin:n};
export const EQUIPAVEIS = ${JSON.stringify([...new Set(EQUIPAVEIS)])};
export const PRECO_RAR = ${JSON.stringify(PRECO_RAR)};
export const CONJUNTOS = ${JSON.stringify(CONJUNTOS)};
export const PRECO_ITEM = ${JSON.stringify(PRECO_ITEM)};
export const HEROIS = ${HEROIS};
export const precisa = ${precisa};
export function caçadasDo(SAVE) {
  const contar = id => SAVE.mochila.reduce((a, s) => a + (s && s.id === id ? s.n : 0), 0);
  return ${cacadas}.filter(c => !${JSON.stringify(removidas)}.includes(c.id));
}
`;
writeFileSync(fileURLToPath(new URL('servidor/dados.gerados.js', raiz)), saida);
console.log(`Dados do servidor: ${Object.keys(catalogo).length} itens, ${EQUIPAVEIS.length} equipáveis`);
