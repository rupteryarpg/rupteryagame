// Fundição do ferreiro (aba da Loja de Equipamentos, src/lojas.js): bancada com um slot para a peça e um para o material,
// e as receitas em cima. Peça + material = resultado. Só monta a tela: as regras e os custos continuam em src/itens/forja.js
// (as mesmas que o servidor confere em forja_prop e forja_prata). Nada aqui muda o save.
import { PROPRIEDADES_FORJA, PESO_PECA, RES_POR_NIVEL, NIVEL_MAX_PROP, TIPOS_ATAQUE, COR_ATAQUE, pecaComProp } from '../combate/poder.js';
import * as F from './forja.js';

const NOMES_PECA = Object.freeze({cabeca:'Cabeça', peito:'Peito', pernas:'Pernas', pes:'Pés', arma:'Arma'});
// quem ataca com cada tipo (para a receita dizer contra quem protege)
const QUEM = Object.freeze({Blood:'vampiros', Necro:'necromantes', Slash:'carniçais, goblins, orcs e felinos', Impact:'esqueletos, goblins brutos, trolls e gorilas', Pierce:'zumbis e arqueiros'});

// as receitas: material → o que faz. Uma por propriedade (peças de armadura) e o banho de prata (armas).
export const RECEITAS = Object.freeze([
  {id:'banho', mat:F.BARRA, alvo:'arma', nome:'Banho de prata', curto:'+20% contra vampiros'},
  ...Object.entries(PROPRIEDADES_FORJA).map(([t, d]) => ({id:t, mat:d.mat, alvo:'armadura', prop:t, nome:d.nome, cor:d.cor, marca:COR_ATAQUE[t],
    curto:`−dano de ${TIPOS_ATAQUE[t] === 'Necro' ? 'Trevas' : TIPOS_ATAQUE[t]}`, quem:QUEM[t]})),
]);
export const MATERIAIS = Object.freeze([...new Set(RECEITAS.map(r => r.mat))]);

export const tipoPeca = it => it?.tipo === 'arma' ? 'arma' : pecaComProp(it) ? 'armadura' : null;
export const nomePeca = it => NOMES_PECA[it?.tipo] || '';
export const serveNaBancada = it => !!tipoPeca(it);
export const ehMaterial = id => MATERIAIS.includes(id);

// receitas que valem para a peça (sem peça: todas). Com material, só a que usa ele.
export function receitasDe(ITENS, itemId, matId = null) {
  const alvo = itemId ? tipoPeca(ITENS[itemId]) : null;
  return RECEITAS.filter(r => (!itemId || r.alvo === alvo) && (!matId || r.mat === matId));
}
export const receitaPara = (ITENS, itemId, matId) => (itemId && matId ? receitasDe(ITENS, itemId, matId)[0] : null) || null;

// quanto a peça protege com a propriedade no nível n (10% por nível, pesado pela peça)
export const protecao = (it, n) => Math.round((PESO_PECA[it?.tipo] || 0) * RES_POR_NIVEL * n * 1000) / 10;

// o que a bancada mostra para peça + material. estado = {mochila, ouro, equip, guilda, prata, props}
// Devolve {vazio} ou {receita, ok, motivo, antes, depois, custo:{mat, qtd, tem, ouro}, acao:{t:'prop', p}|{t:'prata'}}
export function previa(ITENS, estado, itemId, matId) {
  const it = itemId ? ITENS[itemId] : null;
  if (!it && !matId) return {vazio:'Coloque uma peça e um material.'};
  if (!it) return {vazio:'Agora coloque a peça que vai receber o material.'};
  if (!serveNaBancada(it)) return {vazio:'Só armas e peças de cabeça, peito, pernas ou pés vão para a bancada.'};
  if (!matId) return {vazio:'Agora coloque o material. As receitas acima mostram o que cada um faz nesta peça.'};
  const r = receitaPara(ITENS, itemId, matId), mat = ITENS[matId]?.nome || matId;
  if (!r) {
    const certo = receitasDe(ITENS, itemId).map(x => ITENS[x.mat]?.nome || x.mat);
    return {vazio:`${mat} não serve ${tipoPeca(it) === 'arma' ? 'na arma' : 'nesta peça'}. Use ${certo.join(', ')}.`, erro:true};
  }
  const tem = contar(estado?.mochila, r.mat);
  if (r.alvo === 'arma') {
    const ja = F.ehDePrata(ITENS, estado?.prata, itemId), ouro = F.custoPrata(it);
    return {receita:r, ok:!F.motivoPrata(ITENS, estado, itemId), motivo:F.motivoPrata(ITENS, estado, itemId),
      antes:ja ? 'Prata' : 'Sem prata', depois:ja ? 'Já é de prata' : 'Prata: +20% de dano contra vampiros', fim:ja,
      custo:ja ? null : {mat:r.mat, qtd:1, tem, ouro}, acao:{t:'prata'}};
  }
  const n = F.nivelProp(estado?.props, itemId, r.prop), c = F.custoProp(ITENS, estado?.props, itemId, r.prop);
  const tipo = TIPOS_ATAQUE[r.prop] === 'Necro' ? 'Trevas' : TIPOS_ATAQUE[r.prop];
  const motivo = F.motivoProp(ITENS, estado, itemId, r.prop);
  return {receita:r, ok:!motivo, motivo,
    antes:n ? `${r.nome} ${n} · −${protecao(it, n)}% ${tipo}` : `Sem ${r.nome}`,
    depois:c ? `${r.nome} ${c.nivel} · −${protecao(it, c.nivel)}% ${tipo}` : `${r.nome} ${NIVEL_MAX_PROP} (máximo)`, fim:!c,
    nivel:n, proximo:c?.nivel || null,
    custo:c ? {mat:r.mat, qtd:c.qtd, tem, ouro:c.ouro} : null, acao:{t:'prop', p:r.prop}};
}

// a receita dá para fazer agora? Sem peça na bancada: basta ter o material.
export function podeFazer(ITENS, estado, itemId, r) {
  if (!itemId) return contar(estado?.mochila, r.mat) > 0;
  if (r.alvo !== tipoPeca(ITENS[itemId])) return false;
  return r.alvo === 'arma' ? !F.motivoPrata(ITENS, estado, itemId) : !F.motivoProp(ITENS, estado, itemId, r.prop);
}

// peças que vão para a bancada: as vestidas pelo herói primeiro, depois as da mochila (sem repetir)
export function pecasDaBancada(ITENS, estado, vestidas = []) {
  const v = (vestidas || []).filter(id => serveNaBancada(ITENS[id]));
  const m = (Array.isArray(estado?.mochila) ? estado.mochila : []).filter(Boolean).map(s => s.id).filter(id => serveNaBancada(ITENS[id]));
  return [...new Set([...v, ...m])].map(id => ({id, vestida:v.includes(id)}));
}

function contar(mochila, id) { return (Array.isArray(mochila) ? mochila : []).reduce((a, s) => a + (s && s.id === id ? s.n : 0), 0); }
