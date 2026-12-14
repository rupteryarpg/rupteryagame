// Samurai: acrescenta ao servidor/dados.gerados.js (gerado antes, no meio da cadeia) os itens do Samurai e o herói na lista.
// Não roda o gerar-dados de novo: os patches do fim da cadeia mudam atributos de outros itens e o catálogo do servidor
// tem de continuar igual ao que já foi gerado. Monta o catálogo do mesmo jeito e só copia as peças do Samurai.
// Rode depois do patch-samurai.cjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { prepararEquipamentos } from '../src/combate/equipamentos.js';
import { prepararItensCombate } from '../src/combate/equipamento-combate.js';
import { prepararArmasElementais } from '../src/combate/elementos-arma.js';
import { itensDePrata } from '../src/andares/regras.js';
import { ANEL_BENCAO } from '../src/bestiario.js';
import { itensDeLucro } from '../src/itens/lucro.js';
import { itensDeAlquimia } from '../src/itens/alquimia.js';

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

const arq = fileURLToPath(new URL('servidor/dados.gerados.js', raiz));
let dados = readFileSync(arq, 'utf8');
if (dados.includes("'Samurai'")) { console.log('[samurai] dados do servidor já têm o Samurai'); process.exit(0); }
const doSamurai = id => catalogo[id].classe === 'Samurai';
const ids = Object.keys(catalogo).filter(doSamurai);
if (!ids.includes('inicial_Samurai') || !ids.includes('katana_ronin') || !ids.some(id => id.startsWith('arma_elemental_samurai_')) || !ids.includes('arma_prata_samurai'))
  throw Error('[samurai] catálogo incompleto: ' + ids.length + ' itens');
const novos = Object.fromEntries(ids.map(id => [id, catalogo[id]]));
const equip = [...new Set(EQUIPAVEIS)].filter(id => catalogo[id] && doSamurai(id));
const antes = "export const HEROIS = ['Mago', 'Cowboy', 'Monge', 'Guerreiro', 'Arqueira', 'Druida', 'Ninja'];";
if (dados.split(antes).length !== 2) throw Error('[samurai] lista de heróis do servidor mudou');
dados = dados.replace(antes, () => "export const HEROIS = ['Mago', 'Cowboy', 'Monge', 'Guerreiro', 'Arqueira', 'Druida', 'Ninja', 'Samurai'];");
dados += `// ---- Samurai (servidor/samurai-dados.mjs)\nObject.assign(ITENS, ${JSON.stringify(novos)});\nEQUIPAVEIS.push(...${JSON.stringify(equip)});\n`;
writeFileSync(arq, dados);
console.log(`[samurai] dados do servidor: +${ids.length} itens, +${equip.length} equipáveis`);
