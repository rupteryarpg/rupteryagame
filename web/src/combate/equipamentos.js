import {BASE_HEROI} from './atributos.js';

export const NIVEIS_EQUIPAMENTO = Object.freeze([1, 5, 15, 25, 35, 50]);
const EQUIPAVEIS = new Set(['arma', 'cabeca', 'peito', 'pernas', 'pes', 'secundaria', 'colar', 'capa', 'anel']);
const PESO_ROUPA = {cabeca:.18, peito:.40, pernas:.27, pes:.15};
const MATERIAL = {Mago:.65, Druida:.85, Arqueira:.90, Ninja:1, Cowboy:1.05, Monge:1.15, Guerreiro:1.50};
const QUALIDADE = {comum:.90, incomum:1, raro:1.08, epico:1.16, lendario:1.25, conjunto:1.18};
const decimal = valor => Math.round(valor * 10) / 10;
const limitarNivel = valor => {
  const numero = Number(valor);
  return Number.isFinite(numero) ? Math.max(1, Math.min(50, Math.floor(numero))) : 1;
};

/** O tier depende do nível da criatura que deixou o item, nunca do nível atual do herói. */
export function nivelItemParaMonstro(nivel) {
  const limite = limitarNivel(nivel);
  return NIVEIS_EQUIPAMENTO.findLast(tier => tier <= limite);
}

/** Os IDs antigos continuam sendo a versão de nível 1. */
export function idItemNivel(idBase, nivel) {
  const base = idBase.replace(/_nv(?:5|15|25|35|50)$/, '');
  const tier = nivelItemParaMonstro(nivel);
  return tier === 1 ? base : `${base}_nv${tier}`;
}

function atributosItem(item, nivel) {
  const st = {...item.st};
  const qualidade = QUALIDADE[item.rar] || 1;
  const material = MATERIAL[item.classe] || 1;
  const orcamentoArmadura = (8 + 2.5 * nivel) * material * qualidade;
  const peso = PESO_ROUPA[item.tipo];

  if (peso) {
    const classe = BASE_HEROI[item.classe];
    const vidaNatural = classe ? classe.vida + (nivel - 1) * classe.vidaPorNivel : 100 + (nivel - 1) * 10;
    st.vida = Math.round(vidaNatural * .35 * peso * qualidade);
    st.defesa = decimal(orcamentoArmadura * peso);
  } else {
    // Vida fora da roupa progride devagar; percentuais, mana, regeneração e utilidades não escalam pelo tier.
    if (st.vida) st.vida = Math.round(st.vida * (1 + .025 * (nivel - 1)));
    if (item.tipo === 'secundaria' && item.classe === 'Guerreiro' && st.defesa > 0) {
      st.defesa = decimal(orcamentoArmadura * .35);
    } else if (st.defesa > 0) {
      // Converte o afixo antigo em uma parte pequena do orçamento, sem dar armadura a todo acessório.
      st.defesa = decimal(orcamentoArmadura * Math.min(.20, st.defesa * .025));
    }
  }
  if (item.tipo === 'arma') st.danoBase = decimal((4 + 1.4 * (nivel - 1)) * qualidade);
  return st;
}

/**
 * Acrescenta os tiers ao catálogo mantendo IDs, ícones, classes e conjuntos antigos.
 * As entradas já preparadas têm idBase; uma segunda chamada não multiplica seus valores.
 * Consumíveis, materiais, pets e montarias permanecem intactos.
 */
export function prepararEquipamentos(itens) {
  const originais = Object.entries(itens).filter(([, item]) => EQUIPAVEIS.has(item.tipo) && !item.idBase);
  for (const [id, original] of originais) {
    const modelo = {...original, st:{...original.st}};
    for (const nivel of NIVEIS_EQUIPAMENTO) {
      const dados = {...modelo, idBase:id, nivelItem:nivel, nivelMin:nivel, st:atributosItem(modelo, nivel)};
      const chave = idItemNivel(id, nivel);
      if (nivel === 1) Object.assign(original, dados);
      else itens[chave] = dados;
    }
  }
  return itens;
}

/**
 * Passe os q maiores níveis das peças para um bônus que exige q peças.
 * A menor delas limita o bônus: uma peça de nível 50 não promove as demais.
 */
export function bonusConjuntoNivel(bonus, nivelPecas) {
  const niveis = Array.isArray(nivelPecas) ? nivelPecas : [nivelPecas];
  const nivel = niveis.length ? Math.min(...niveis.map(limitarNivel)) : 1;
  const fator = 1 + .025 * (nivel - 1);
  const resultado = {...bonus};
  for (const chave of ['vida', 'mana', 'defesa', 'armadura']) {
    if (typeof resultado[chave] !== 'number') continue;
    resultado[chave] = ['defesa', 'armadura'].includes(chave)
      ? decimal(resultado[chave] * fator) : Math.round(resultado[chave] * fator);
  }
  return resultado;
}
