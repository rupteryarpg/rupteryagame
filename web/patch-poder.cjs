// Poder do personagem e propriedades de armadura (src/combate/poder.js e src/itens/forja.js): liga ao jogo.
//   - o ferreiro põe propriedades (Prata, Selo Rúnico, Anticorte, Anti-impacto, Antiperfuração, nível 1 a 3) em qualquer
//     peça de armadura vestida ou na mochila; ficam em SAVE.props, que o servidor também guarda e confere;
//   - ao apanhar de um monstro, as propriedades da armadura vestida (com durabilidade) tiram parte do dano do tipo de
//     ataque dele; as 4 peças com a mesma propriedade dão um bônus a mais (Prata: vampiro drena metade; Selo Rúnico:
//     círculo do necromante não tira a defesa; Antiperfuração: ferida dura metade);
//   - o perfil mostra o Poder (nível + equipamento) e o dano recebido por tipo de ataque; o detalhe do item mostra quanto
//     ele soma de poder e as propriedades; o painel do alvo mostra o tipo de ataque do monstro.
// Roda depois do patch-wasd. Os materiais da forja e os ícones SM_Mat_ (src/materiais.webp) vêm de src/itens/lucro.js.
const fs = require('node:fs');
let total = 0;
function trocar(s, a, b, rotulo) {
  if (s.split(a).length !== 2) throw Error('[poder] ' + rotulo + ': âncora não única (' + (s.split(a).length - 1) + '): ' + a.slice(0, 110));
  total++; return s.replace(a, () => b);
}
const depois = (s, a, b, r) => trocar(s, a, a + b, r);
const antes = (s, a, b, r) => trocar(s, a, b + a, r);
let s = fs.readFileSync('src/main.js', 'utf8');

// ------------------------------------------------------------------ ícones
s = depois(s, "import urlRetratos from './retratos.webp';", `
import * as rpPoder from './combate/poder.js';
import RP_MAT from './dados/materiais.json';
import urlMateriais from './materiais.webp';
import './combate/poder.css';`, 'imports');
s = trocar(s, 'RP_LUCRO.idx[nome] != null ? RP_LUCRO : ATLAS;', 'RP_LUCRO.idx[nome] != null ? RP_LUCRO : RP_MAT.idx[nome] != null ? RP_MAT : ATLAS;', 'ícone: posição');
s = trocar(s, "RP_LUCRO.idx[nome] != null ? 'ic-lucro ' : ''}", "RP_LUCRO.idx[nome] != null ? 'ic-lucro ' : RP_MAT.idx[nome] != null ? 'ic-mat ' : ''}", 'ícone: atlas');
s = antes(s, "  document.documentElement.style.setProperty('--lucro-tam'", "  document.documentElement.style.setProperty('--mat', `url(${urlMateriais})`);\n  document.documentElement.style.setProperty('--mat-tam', `${RP_MAT.cols * 100}% ${RP_MAT.rows * 100}%`);\n", 'ícone: folha');

// ------------------------------------------------------------------ save e servidor
s = trocar(s, "'pvp', 'prata', 'efeitos',", "'pvp', 'prata', 'props', 'efeitos',", 'campo do servidor');
s = trocar(s, "rpSrvForja = false,", "rpSrvForja = false, rpSrvProps = false,", 'servidor com propriedades: variável');
s = trocar(s, "rpSrvForja = !!e.recursos?.forja;", "rpSrvForja = !!e.recursos?.forja; rpSrvProps = !!e.recursos?.propriedades;", 'servidor com propriedades: leitura');
{ const a = 'melGuardar(); SAVE.prata = rpForja.prataValida(SAVE, ITENS);', n = s.split(a).length - 1; if (n < 1) throw Error('[poder] save: ponto de carga não achado'); s = s.split(a).join(a + ' SAVE.props = rpForja.propsValidas(SAVE, ITENS);'); total++; }
s = depois(s, "  if (SAVE.prata?.length) SAVE.prata = rpForja.prataValida(SAVE, ITENS);", "\n  if (SAVE.props && Object.keys(SAVE.props).length) SAVE.props = rpForja.propsValidas(SAVE, ITENS);", 'limpeza das propriedades');
s = antes(s, "// alquimista: material de monstro + taxa = elixir", `// ferreiro: sobe um nível de propriedade numa peça de armadura. Com conta, o servidor confere e desconta de novo.
function rpForjaProp(id, t) {
  if (MAPA_ID !== 'cidade') return {ok:false, msg:'O ferreiro fica no Salão da Guilda.'};
  if (SRV && !rpSrvProps) return {ok:false, msg:'As propriedades abrem quando o servidor do jogo for atualizado.'};
  SAVE.props = rpForja.propsValidas(SAVE, ITENS);
  const r = rpForja.subirProp(ITENS, SAVE, id, t); if (!r.ok) return r;
  if (SRV) rpOtim({t:'forja_prop', id, p:t});
  $('#ouroN').textContent = rpGoldInfinito ? '∞' : SAVE.ouro; recalcular(); salvar(true); marcarInv();
  if (!semTela) { faiscasOuro(H.pos, 26, .8); FX.estrelas(H.pos.clone().setY(1.4), 'luz', 6, .6, .6, .4); }
  return r;
}
`, 'forja: propriedade');
s = trocar(s, "texto:rpForja.TEXTO_PRATA, armaEquipada:", "texto:rpForja.TEXTO_PRATA, props:()=>SAVE.props||{}, subirProp:rpForjaProp, custoProp:(id,t)=>rpForja.custoProp(ITENS, SAVE.props, id, t), motivoProp:(id,t)=>rpForja.motivoProp(ITENS, SAVE, id, t), qtd:id=>contar(id), vestidas:()=>heroi?Object.values(SAVE.equip[heroi.nome]||{}).filter(Boolean):[], armaEquipada:", 'forja: api');

// ------------------------------------------------------------------ dano recebido
s = antes(s, 'function gastarDurabilidadeArmadura(dano) {', `// peças de armadura vestidas que ainda protegem (durabilidade acima de 0), por id
function rpPecasVestidas(n = heroi?.nome) {
  const eq = (n && SAVE.equip?.[n]) || {};
  return Object.entries(eq).filter(([slot, id]) => id && ITENS[id] && ehArmadura(slot, id) && durabilidadeItem(id) > 0).map(([, id]) => id);
}
const rpQuatro = (pecas, t) => rpPoder.temQuatro(pecas, SAVE.props, ITENS, t);
`, 'peças vestidas');
s = trocar(s, 'n = danoRecebido(n,EST,canal,nivelAtacante,H.semResist>T); // o círculo do necromante anula a armadura',
  `const rpPecas = rpPecasVestidas();
  n = danoRecebido(n,EST,canal,nivelAtacante,H.semResist>T && !rpQuatro(rpPecas,'Necro')); // o círculo do necromante anula a armadura (menos com Selo Rúnico nas 4 peças)
  n = rpPoder.danoComMaterial(n, rpPoder.resistencias(rpPecas, SAVE.props, ITENS), de?.tipo); // propriedades da armadura contra o tipo de ataque do monstro`, 'ferir: propriedades');
s = trocar(s, 'rpAndares?.drenar(de, n);', "rpAndares?.drenar(de, rpQuatro(rpPecas,'Blood') ? Math.round(n / 2) : n);", 'ferir: dreno do vampiro');
s = trocar(s, 'iniciarFerida(H.rpFeridas[a.tipo],a.tipo,T,e.danoAtaque*a.dot,a.ticks)', "iniciarFerida(H.rpFeridas[a.tipo],a.tipo,T,e.danoAtaque*a.dot,rpQuatro(rpPecasVestidas(),'Pierce')?Math.ceil(a.ticks/2):a.ticks)", 'ferida: antiperfuração');

// ------------------------------------------------------------------ telas
s = antes(s, 'function renderPerfil() {', `function rpPerfilPoder() {
  const d = rpPoder.poderDetalhe(EST, heroi.nome), pecas = rpPecasVestidas(), res = rpPoder.textoResistencias(rpPoder.resistencias(pecas, SAVE.props, ITENS));
  const quatro = Object.entries(rpPoder.PROPRIEDADES_FORJA).filter(([t, p]) => p.quatro && rpQuatro(pecas, t)).map(([, p]) => \`\${p.nome} nas 4 peças: \${p.quatro}\`);
  return \`<div class="rp-poder-perfil"><div class="rp-poder-total">Poder<b>\${fmtNumero(d.total)}</b><small>\${fmtNumero(d.nivel)} do nível + \${fmtNumero(d.equipamento)} do equipamento</small></div>
    <div class="rp-poder-res">Dano recebido por tipo de ataque: <b>\${res || 'normal em todos'}</b><small>\${quatro.length ? quatro.join(' · ') : 'O ferreiro do Salão da Guilda põe propriedades nas peças de armadura. O poder conta itens, conjuntos, pet e elixires.'}</small></div></div>\`;
}
function rpLinhaPoder(it, atual) {
  if (!SLOT_TIPO[it.tipo === 'anel' ? 'anel1' : it.tipo]) return '';
  const p = rpPoder.poderItem(it), a = atual && ITENS[atual] ? rpPoder.poderItem(ITENS[atual]) : null;
  return \`<div class="tipo rp-poder-item">+\${p} de poder\${a != null ? \` · \${p - a >= 0 ? '+' : ''}\${p - a} contra o equipado\` : ''}</div>\`;
}
function rpHtmlProps(id) {
  const it = ITENS[id], peso = rpPoder.PESO_PECA[it?.tipo]; if (!peso) return '';
  const p = SAVE.props?.[id], txt = rpPoder.textoProps(p);
  if (!txt) return \`<div class="conj rp-mat"><b>Sem propriedades</b><div>O ferreiro do Salão da Guilda põe Prata, Selo Rúnico, Anticorte, Anti-impacto ou Antiperfuração nesta peça.</div></div>\`;
  const daPeca = rpPoder.resistencias([id], SAVE.props, ITENS), pecas = rpPecasVestidas();
  const bonus = Object.keys(p).map(t => [t, rpPoder.PROPRIEDADES_FORJA[t]]).filter(([, d]) => d?.quatro)
    .map(([t, d]) => \`<div class="\${rpQuatro(pecas, t) ? 'on' : ''}">\${d.nome} nas 4 peças (\${rpPoder.pecasComProp(pecas, SAVE.props, ITENS, t)}/4): \${d.quatro}</div>\`).join('');
  return \`<div class="conj rp-mat" style="--mc:\${rpPoder.PROPRIEDADES_FORJA[Object.keys(p)[0]]?.cor || '#dfe9ff'}"><b>\${txt}</b><div>Esta peça, dano recebido: \${rpPoder.textoResistencias(daPeca)}</div>\${bonus}</div>\`;
}
`, 'perfil e item');
s = trocar(s, '${rpBordasPerfil()}${rpTitulosPerfil()}<div class="stats">', '${rpBordasPerfil()}${rpTitulosPerfil()}${rpPerfilPoder()}<div class="stats">', 'perfil: poder');
s = trocar(s, 'vale ${preco(id)} ouro</div>${nivel}', 'vale ${preco(id)} ouro</div>${nivel}${rpLinhaPoder(it, atual)}', 'item: poder');
s = trocar(s, '${htmlConjunto(it.conj)}<p>${it.txt}</p>', '${htmlConjunto(it.conj)}${rpHtmlProps(id)}<p>${it.txt}</p>', 'item: propriedades');
s = depois(s, 'rpAfinidades.appendChild(familia);', "{const rpT=rpPoder.ataqueDe(tipoAtual);if(rpT){const at=document.createElement('div');at.className='rp-ataque-tipo';at.style.color=rpPoder.COR_ATAQUE[rpT];at.textContent='Ataque: '+rpPoder.TIPOS_ATAQUE[rpT];rpAfinidades.appendChild(at);}}", 'alvo: tipo de ataque');

fs.writeFileSync('src/main.js', s);
console.log('[poder] ' + total + ' trocas');
