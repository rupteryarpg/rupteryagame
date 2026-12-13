// Motor do ranking (Edge Function rp-ranking): lê o estado de um personagem do banco e devolve o nome e uma linha por
// herói (nível, xp, poder), com a mesma soma da ficha do jogo. Empacotado por servidor/empacotar-ranking.mjs.
import { linhasDoEstado as linhas } from '../src/ranking/poder-estado.js';
import { pedidoRanking } from '../src/ranking/regras.js';
import { BASE_HEROI } from '../src/combate/atributos.js';
import * as D from './dados-ranking.gerados.js';

export const HEROIS = Object.keys(BASE_HEROI);
export const linhasDoEstado = E => linhas(E, D.ITENS, D.CONJUNTOS);
export const pedido = b => pedidoRanking(b, HEROIS);
