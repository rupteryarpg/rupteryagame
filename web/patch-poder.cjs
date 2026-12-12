// Poder do personagem e materiais de armadura (src/combate/poder.js): liga ao jogo.
//   - o catálogo ganha as 12 peças de material (Prata Lunar, Aço Temperado e Rúnico), com ícones da folha src/materiais.webp;
//   - ao apanhar de um monstro, o material da armadura vestida (com durabilidade) muda o dano pelo tipo de ataque dele;
//     as 4 peças do mesmo material dão o bônus do conjunto (vampiro drena metade, ferida dura metade, círculo do
//     necromante não tira a defesa);
//   - o perfil mostra o Poder (nível + equipamento) e o dano recebido por tipo de ataque; o detalhe do item mostra quanto
//     ele soma de poder e o material; o painel do alvo mostra o tipo de ataque do monstro.
// Roda depois do patch-wasd. O servidor conhece as peças por servidor/gerar-dados.mjs (vale quando ele for republicado).
const fs = require('node:fs');
let total = 0;
function trocar(s, a, b, rotulo) {
  if (s.split(a).length !== 2) throw Error('[poder] ' + rotulo + ': âncora não única (' + (s.split(a).length - 1) + '): ' + a.slice(0, 110));
  total++; return s.replace(a, () => b);
}
const depois = (s, a, b, r) => trocar(s, a, a + b, r);
const antes = (s, a, b, r) => trocar(s, a, b + a, r);
let s = fs.readFileSync('src/main.js', 'utf8');

// ------------------------------------------------------------------ catálogo e ícones
s = depois(s, "import urlRetratos from './retratos.webp';", `
import * as rpPoder from './combate/poder.js';
import RP_MAT from './dados/materiais.json';
import urlMateriais from './materiais.webp';
import './combate/poder.css';`, 'imports');
s = depois(s, 'rpAlquimia.itensDeAlquimia(ITENS);', '\nrpPoder.itensDeMaterial(ITENS);   // peças de Prata Lunar, Aço Temperado e Rúnico', 'catálogo');
s = trocar(s, 'RP_LUCRO.idx[nome] != null ? RP_LUCRO : ATLAS;', 'RP_LUCRO.idx[nome] != null ? RP_LUCRO : RP_MAT.idx[nome] != null ? RP_MAT : ATLAS;', 'ícone: posição');
s = trocar(s, "RP_LUCRO.idx[nome] != null ? 'ic-lucro ' : ''}", "RP_LUCRO.idx[nome] != null ? 'ic-lucro ' : RP_MAT.idx[nome] != null ? 'ic-mat ' : ''}", 'ícone: atlas');
s = antes(s, "  document.documentElement.style.setProperty('--lucro-tam'", "  document.documentElement.style.setProperty('--mat', `url(${urlMateriais})`);\n  document.documentElement.style.setProperty('--mat-tam', `${RP_MAT.cols * 100}% ${RP_MAT.rows * 100}%`);\n", 'ícone: folha');

// ------------------------------------------------------------------ dano recebido
s = antes(s, 'function gastarDurabilidadeArmadura(dano) {', `// peças de armadura vestidas que ainda protegem (durabilidade acima de 0)
function rpPecasVestidas(n = heroi?.nome) {
  const eq = (n && SAVE.equip?.[n]) || {};
  return Object.entries(eq).filter(([slot, id]) => id && ITENS[id] && ehArmadura(slot, id) && durabilidadeItem(id) > 0).map(([, id]) => ITENS[id]);
}
`, 'peças vestidas');
s = trocar(s, 'n = danoRecebido(n,EST,canal,nivelAtacante,H.semResist>T); // o círculo do necromante anula a armadura',
  `const rpPecas = rpPecasVestidas();
  n = danoRecebido(n,EST,canal,nivelAtacante,H.semResist>T && !rpPoder.temQuatro(rpPecas,'runico')); // o círculo do necromante anula a armadura (menos com as 4 peças Rúnicas)
  n = rpPoder.danoComMaterial(n, rpPoder.resistencias(rpPecas), de?.tipo); // material da armadura contra o tipo de ataque do monstro`, 'ferir: material');
s = trocar(s, 'rpAndares?.drenar(de, n);', "rpAndares?.drenar(de, rpPoder.temQuatro(rpPecas,'prata') ? Math.round(n / 2) : n);", 'ferir: dreno do vampiro');
s = trocar(s, 'iniciarFerida(H.rpFeridas[a.tipo],a.tipo,T,e.danoAtaque*a.dot,a.ticks)', "iniciarFerida(H.rpFeridas[a.tipo],a.tipo,T,e.danoAtaque*a.dot,rpPoder.temQuatro(rpPecasVestidas(),'aco')?Math.ceil(a.ticks/2):a.ticks)", 'ferida: aço');

// ------------------------------------------------------------------ telas
s = antes(s, 'function renderPerfil() {', `function rpPerfilPoder() {
  const d = rpPoder.poderDetalhe(EST, heroi.nome), pecas = rpPecasVestidas(), res = rpPoder.textoResistencias(rpPoder.resistencias(pecas));
  const mats = Object.entries(rpPoder.MATERIAIS).map(([k, m]) => [m, rpPoder.pecasDoMaterial(pecas, k)]).filter(([, q]) => q)
    .map(([m, q]) => \`\${m.nome} \${q}/4\${q >= 4 ? ' · ' + m.quatro : ''}\`);
  return \`<div class="rp-poder-perfil"><div class="rp-poder-total">Poder<b>\${fmtNumero(d.total)}</b><small>\${fmtNumero(d.nivel)} do nível + \${fmtNumero(d.equipamento)} do equipamento</small></div>
    <div class="rp-poder-res">Dano recebido por tipo de ataque: <b>\${res || 'normal em todos'}</b><small>\${mats.length ? mats.join(' · ') : 'Peças de Prata Lunar, Aço Temperado e Rúnico mudam isso. O poder conta itens, conjuntos, pet e elixires.'}</small></div></div>\`;
}
function rpLinhaPoder(it, atual) {
  if (!SLOT_TIPO[it.tipo === 'anel' ? 'anel1' : it.tipo]) return '';
  const p = rpPoder.poderItem(it), a = atual && ITENS[atual] ? rpPoder.poderItem(ITENS[atual]) : null;
  return \`<div class="tipo rp-poder-item">+\${p} de poder\${a != null ? \` · \${p - a >= 0 ? '+' : ''}\${p - a} contra o equipado\` : ''}</div>\`;
}
function rpHtmlMaterial(it) {
  const m = rpPoder.MATERIAIS[it.material], peso = rpPoder.PESO_PECA[it.tipo]; if (!m || !peso) return '';
  const q = rpPoder.pecasDoMaterial(rpPecasVestidas(), it.material);
  const daPeca = Object.fromEntries(Object.entries(m.res).map(([t, v]) => [t, Math.round(v * peso * 1000) / 1000]));
  return \`<div class="conj rp-mat" style="--mc:\${m.cor}"><b>\${m.nome}</b> <span>(\${q}/4 vestidas)</span><div>Esta peça, dano recebido: \${rpPoder.textoResistencias(daPeca)}</div>
    <div>As 4 peças: \${rpPoder.textoResistencias(m.res)}</div><div class="\${q >= 4 ? 'on' : ''}">4 peças: \${m.quatro}</div></div>\`;
}
`, 'perfil e item');
s = trocar(s, '${rpBordasPerfil()}${rpTitulosPerfil()}<div class="stats">', '${rpBordasPerfil()}${rpTitulosPerfil()}${rpPerfilPoder()}<div class="stats">', 'perfil: poder');
s = trocar(s, 'vale ${preco(id)} ouro</div>${nivel}', 'vale ${preco(id)} ouro</div>${nivel}${rpLinhaPoder(it, atual)}', 'item: poder');
s = trocar(s, '${htmlConjunto(it.conj)}<p>${it.txt}</p>', '${htmlConjunto(it.conj)}${rpHtmlMaterial(it)}<p>${it.txt}</p>', 'item: material');
s = depois(s, 'rpAfinidades.appendChild(familia);', "{const rpT=rpPoder.ataqueDe(tipoAtual);if(rpT){const at=document.createElement('div');at.className='rp-ataque-tipo';at.style.color=rpPoder.COR_ATAQUE[rpT];at.textContent='Ataque: '+rpPoder.TIPOS_ATAQUE[rpT];rpAfinidades.appendChild(at);}}", 'alvo: tipo de ataque');

fs.writeFileSync('src/main.js', s);
console.log('[poder] ' + total + ' trocas');
