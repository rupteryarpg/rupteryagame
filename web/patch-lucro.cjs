// Itens de lucro e o banho de prata do ferreiro (src/itens/lucro.js e src/itens/forja.js): liga ao jogo.
//   - os 19 itens novos (saque de cada monstro para vender, troféu de cada chefe e a Barra de Prata dos vampiros)
//     entram no catálogo, nos preços e no saque sem conta; os ícones vêm do atlas próprio src/lucro.webp;
//   - o banho de prata: lista `prata` no save (e no servidor), propriedade Prata na arma banhada, marca na mochila;
//   - a aba Forja da Loja de Equipamentos (src/lojas.js) recebe o que precisa do jogo;
//   - alquimia (src/itens/alquimia.js): elixires no catálogo, efeito por alguns minutos ao beber (lista `efeitos` no save
//     e no servidor), os efeitos no painel do herói e a aba Alquimia da Loja de Poções.
// Roda depois do patch-bolsa-pvp. O servidor (servidor/motor.js e gerar-dados.mjs) já conhece os itens e a forja.
const fs = require('node:fs');
let total = 0;
function trocar(s, a, b, rotulo) {
  if (s.split(a).length !== 2) throw Error('[lucro] ' + rotulo + ': âncora não única (' + (s.split(a).length - 1) + '): ' + a.slice(0, 110));
  total++; return s.replace(a, () => b);
}
const depois = (s, a, b, r) => trocar(s, a, a + b, r);
let s = fs.readFileSync('src/main.js', 'utf8');

// ------------------------------------------------------------------ catálogo, preço e ícones
s = depois(s, "import urlRetratos from './retratos.webp';", `
import { itensDeLucro as rpItensDeLucro, PRECO_LUCRO as rpPRECO_LUCRO, saqueDeLucro as rpSaqueDeLucro } from './itens/lucro.js';
import * as rpForja from './itens/forja.js';
import * as rpAlquimia from './itens/alquimia.js';
import { andarDoMapa as rpAndarDoMapa } from './andares/regras.js';
import RP_LUCRO from './dados/lucro.json';
import urlLucro from './lucro.webp';
import './itens/lucro.css';`, 'imports');
s = depois(s, 'rpItensDePrata(ITENS);', '\nrpItensDeLucro(ITENS);   // saque para vender (dente de vampiro, troféus dos chefes...) e a barra de prata do ferreiro\nrpAlquimia.itensDeAlquimia(ITENS);   // elixires do alquimista', 'catálogo');
s = trocar(s, "const PRECO_ITEM = {pocao_vida:6, pocao_mana:6, elixir_dourado:90, osso:3, vela:4, ectoplasma:30};", "const PRECO_ITEM = {pocao_vida:6, pocao_mana:6, elixir_dourado:90, osso:3, vela:4, ectoplasma:30};\nObject.assign(PRECO_ITEM, rpPRECO_LUCRO, rpAlquimia.PRECO_ALQUIMIA);", 'preços');
s = trocar(s, "function icPos(nome) { const atlas = RETRATOS.idx[nome] != null ? RETRATOS : ATLAS;", "function icPos(nome) { const atlas = RETRATOS.idx[nome] != null ? RETRATOS : RP_LUCRO.idx[nome] != null ? RP_LUCRO : ATLAS;", 'ícone: posição');
s = trocar(s, "function ic(nome, cls = '') { return `<span class=\"ic ${RETRATOS.idx[nome] != null ? 'ic-heroi ' : ''}${cls}\"", "function ic(nome, cls = '') { return `<span class=\"ic ${RETRATOS.idx[nome] != null ? 'ic-heroi ' : RP_LUCRO.idx[nome] != null ? 'ic-lucro ' : ''}${cls}\"", 'ícone: atlas');
s = trocar(s, "  document.documentElement.style.setProperty('--retratos-tam'", "  document.documentElement.style.setProperty('--lucro', `url(${urlLucro})`);\n  document.documentElement.style.setProperty('--lucro-tam', `${RP_LUCRO.cols * 100}% ${RP_LUCRO.rows * 100}%`);\n  document.documentElement.style.setProperty('--retratos-tam'", 'ícone: folha');
s = trocar(s, "k === 'material' ? 'osso 3 · vela 4 · ectoplasma 30 ouro'", "k === 'material' ? 'saque de monstro 3 a 70 · troféus de chefe 120 a 650 ouro'", 'valor dos materiais');

// ------------------------------------------------------------------ saque sem conta (com conta quem sorteia é o servidor)
s = depois(s, "soltarLoot(this.g.position, (rpPvP ? rpPvP.vezes : v => v)(this.T.bruto ? 3 : (this.T.distancia && !this.T.sangue) ? 2 : 1), this.nivel, recompensa);",
  `
    for (const id of rpSaqueDeLucro(this.tipo, {chefe:!!this.chefe, andar:rpAndarDoMapa(MAPA_ID)?.n || 0, chance:recompensa * (rpPvP?.bonus() || 1)})) if (ITENS[id] && lootPermitido(id)) criarDrop(id, this.g.position);`, 'saque sem conta');

// ------------------------------------------------------------------ banho de prata
s = trocar(s, "return [eq.arma,eq.secundaria].flatMap(id=>ITENS[id]?.prop||[]);", "return [eq.arma,eq.secundaria].flatMap(id=>[...(ITENS[id]?.prop||[]),...(id&&!ITENS[id]?.prop?.includes('prata')&&SAVE.prata?.includes(id)?['prata']:[])]);", 'propriedade da arma banhada');
s = trocar(s, "'pvp', 'melhorias', 'respecs'];", "'pvp', 'prata', 'efeitos', 'melhorias', 'respecs'];", 'campo do servidor');
s = trocar(s, "let rpSrvMel = false, rpSrvBolsas = false;", "let rpSrvMel = false, rpSrvBolsas = false, rpSrvForja = false, rpSrvAlquimia = false;", 'servidor com forja: variável');
s = trocar(s, "rpSrvBolsas = !!e.recursos?.bolsas;", "rpSrvBolsas = !!e.recursos?.bolsas; rpSrvForja = !!e.recursos?.forja; rpSrvAlquimia = !!e.recursos?.alquimia;", 'servidor com forja: leitura');
{ const a = 'SAVE.durabilidade ||= {}; melGuardar();'; if (s.split(a).length !== 3) throw Error('[lucro] save: esperava 2 pontos de carga'); s = s.split(a).join(a + ' SAVE.prata = rpForja.prataValida(SAVE, ITENS);'); total++; }
// vendeu, excluiu ou perdeu a arma: sai da lista (o servidor faz o mesmo)
s = depois(s, "function recalcular() {", "\n  if (SAVE.prata?.length) SAVE.prata = rpForja.prataValida(SAVE, ITENS);", 'limpeza da lista');
s = trocar(s, "function pegar(id, n = 1) {", `// ferreiro: banha a arma em prata (uma Barra de Prata e ouro). Com conta, o servidor confere e desconta de novo.
function rpForjaPrata(id) {
  if (MAPA_ID !== 'cidade') return {ok:false, msg:'O ferreiro fica no Salão da Guilda.'};
  if (SRV && !rpSrvForja) return {ok:false, msg:'O ferreiro abre quando o servidor do jogo for atualizado.'};
  SAVE.prata = rpForja.prataValida(SAVE, ITENS);
  const erro = rpForja.motivoPrata(ITENS, SAVE, id); if (erro) return {ok:false, msg:erro};
  const custo = rpForja.custoPrata(ITENS[id]);
  gastar(rpForja.BARRA, 1); SAVE.ouro -= custo; SAVE.prata.push(id);
  if (SRV) rpOtim({t:'forja_prata', id});
  $('#ouroN').textContent = rpGoldInfinito ? '∞' : SAVE.ouro; recalcular(); salvar(true); marcarInv();
  if (!semTela) { faiscasOuro(H.pos, 26, .8); FX.estrelas(H.pos.clone().setY(1.4), 'luz', 6, .6, .6, .4); }
  return {ok:true, msg:ITENS[id].nome + ' banhada em prata por ' + custo + ' ouro. ' + rpForja.TEXTO_PRATA};
}
// alquimista: material de monstro + taxa = elixir (regras em src/itens/alquimia.js; com conta o servidor confere)
function rpAlquimiaFazer(id, n = 1) {
  if (MAPA_ID !== 'cidade') return {ok:false, msg:'O alquimista fica no Salão da Guilda.'};
  if (SRV && !rpSrvAlquimia) return {ok:false, msg:'O alquimista abre quando o servidor do jogo for atualizado.'};
  const r = rpAlquimia.fazerReceita(SAVE, ITENS, id, n); if (!r.ok) return r;
  if (SRV) rpOtim({t:'alquimia', id, n});
  $('#ouroN').textContent = rpGoldInfinito ? '∞' : SAVE.ouro; salvar(true); marcarInv();
  if (!semTela) FX.subir(H.pos.clone().setY(.2), 'alma', 10, .5, 'ring', 1, .25);
  return r;
}
// efeitos dos elixires no painel do herói; quando um acaba, os atributos voltam
let rpEfeitosN = -1;
function rpEfeitosHud() {
  if (!heroi) return;
  let el = document.getElementById('rpEfeitos');
  if (!el) { el = document.createElement('div'); el.id = 'rpEfeitos'; el.hidden = true; }
  const casa = document.getElementById('rpCombatHud') || document.getElementById('card');   // em cima da barra de vida
  if (casa && el.parentElement !== casa) casa.append(el);
  const agora = Date.now(), ef = rpAlquimia.limparEfeitos(SAVE.efeitos, ITENS, agora), ids = Object.keys(ef);
  if (ids.length !== rpEfeitosN) { if (rpEfeitosN >= 0) { SAVE.efeitos = ef; recalcular(); } rpEfeitosN = ids.length; }
  el.hidden = !ids.length;
  el.innerHTML = ids.map(id => \`<span title="\${ITENS[id].nome}: \${Object.entries(ITENS[id].usar.efeito).map(([k, v]) => fmtSt(k, v)).join(' · ')}">\${ic(ITENS[id].ic)}<b>\${rpAlquimia.restante(ef[id], agora)}</b></span>\`).join('');
}
setInterval(rpEfeitosHud, 1000);
function pegar(id, n = 1) {`, 'forja: ação');
// elixires: somam aos atributos do herói em jogo enquanto durarem
s = depois(s, "  if (SAVE.pet) somar(ITENS[SAVE.pet].st, t);", "\n  if (n === heroi?.nome) for (const st of rpAlquimia.efeitosAtivos(SAVE.efeitos, ITENS, Date.now())) somar(st, t);", 'alquimia: atributos');
s = trocar(s, "  if (u.vida) { H.vida = Math.min(H.vidaMax, H.vida + u.vida);", `  if (u.efeito) { SAVE.efeitos = rpAlquimia.beber(SAVE.efeitos, ITENS, s.id, Date.now()); recalcular(); rpEfeitosN = -1; rpEfeitosHud();
    pop(Object.entries(u.efeito).map(([k, v]) => fmtSt(k, v)).join(' · '), H.pos, '#c9a6ff'); mensagem(it.nome + ': ' + Math.round(u.dura / 60) + ' min.', 1.6); }
  if (u.vida) { H.vida = Math.min(H.vidaMax, H.vida + u.vida);`, 'alquimia: beber');
s = trocar(s, "  const usar = it.usar ? `", "  const usar = it.usar?.efeito ? `<li class=\"mais\">${Object.entries(it.usar.efeito).map(([k, v]) => fmtSt(k, v)).join(' · ')} por ${Math.round(it.usar.dura / 60)} min</li>` : it.usar ? `", 'alquimia: detalhe');
s = trocar(s, "const lojasCidade = criarLojas({...rpApiServidor(),\n canvas, camera, itens:ITENS, ic, preco,", "const lojasCidade = criarLojas({...rpApiServidor(),\n canvas, camera, itens:ITENS, ic, preco,\n alquimia:{receitas:rpAlquimia.RECEITAS, fazer:rpAlquimiaFazer, quantos:id=>rpAlquimia.quantosDa(SAVE, id), tem:id=>rpAlquimia.naMochila(SAVE, id), efeito:id=>Object.entries(ITENS[id].usar.efeito).map(([k, v]) => fmtSt(k, v)).join(' · ') + ' por ' + Math.round(ITENS[id].usar.dura / 60) + ' min'},\n forja:{prata:()=>SAVE.prata||[], banhar:rpForjaPrata, custo:id=>rpForja.custoPrata(ITENS[id]), deprata:id=>rpForja.ehDePrata(ITENS, SAVE.prata, id), barras:()=>contar(rpForja.BARRA), texto:rpForja.TEXTO_PRATA, armaEquipada:()=>heroi?SAVE.equip[heroi.nome]?.arma:null},", 'api da loja');
// mochila: marca de prata no espaço e linha no detalhe; de onde cai o saque
s = trocar(s, "return `<button class=\"slot${it ? ' cheio' : ''}${sel}${bloq}\"", "return `<button class=\"slot${it ? ' cheio' : ''}${sel}${bloq}${it?.tipo === 'arma' && rpForja.ehDePrata(ITENS, SAVE.prata, id) ? ' prata' : ''}\"", 'marca na mochila');
s = trocar(s, "${nivel}${rpItemCombate(it)}", "${nivel}${it.tipo === 'arma' && rpForja.ehDePrata(ITENS, SAVE.prata, id) ? `<div class=\"tipo rp-item-prata\">✦ ${it.prop?.includes('prata') ? 'Arma de prata' : 'Banhada em prata pelo ferreiro'}: +20% de dano contra vampiros</div>` : ''}${it.de ? `<div class=\"tipo\">Cai de: ${it.de}</div>` : ''}${rpAlquimia.RECEITAS.some(r => r.de[id]) ? `<div class=\"tipo\">Alquimia: ${rpAlquimia.RECEITAS.filter(r => r.de[id]).map(r => ITENS[r.id].nome).join(', ')}</div>` : ''}${rpItemCombate(it)}", 'detalhe do item');

fs.writeFileSync('src/main.js', s);
console.log('[lucro] ' + total + ' trocas em src/main.js OK');
