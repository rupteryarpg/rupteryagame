// Janela do Ranking (Poder e Nível, Geral ou por classe) e o botão na coluna da direita do HUD.
// Os números vêm do servidor (Edge Function rp-ranking); sem servidor, mostra só o personagem deste aparelho.
// criarRanking({buscar, local, personagens, funcoes, parar, foco, ativo})
//   buscar(pedido) -> Promise<{lista, eu, total}> | null   (null: sem servidor)
//   local() -> {nome, linhas} do personagem aberto (mesma conta do servidor, feita no navegador)
import { TIPOS, categorias, ordenar, numero, medalha } from './regras.js';
import './ranking.css';

const DURA_CACHE = 20_000;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const hora = t => new Date(t).toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'});

export function criarRanking({buscar, local = () => null, personagens = [], funcoes = [], parar = () => {}, foco = () => {}, ativo = () => true}) {
  const CATS = categorias(personagens, funcoes);
  const COR = Object.fromEntries(personagens.map(p => [p.nome, p.cor || '#e9d5a2']));
  const ICONE = Object.fromEntries(personagens.map(p => [p.nome, p.icone || '•']));
  const st = {tipo:'poder', cat:'Geral', aberto:false, pedido:0, cache:new Map()};

  const botao = document.createElement('button');
  botao.type = 'button'; botao.id = 'rpRankBtn'; botao.textContent = 'Ranking';
  botao.title = 'Ranking de Poder e de Nível, geral ou por classe';
  botao.addEventListener('click', () => (st.aberto ? fechar() : abrir()));

  const modal = document.createElement('div');
  modal.id = 'rpRanking'; modal.hidden = true;
  modal.innerHTML = `<section class="rp-rk-janela" role="dialog" aria-modal="true" aria-labelledby="rpRkTitulo">
    <header><div><small>GUILDA DOS AVENTUREIROS</small><h2 id="rpRkTitulo">Ranking</h2></div>
      <button type="button" class="rp-rk-fechar" aria-label="Fechar">×</button></header>
    <nav class="rp-rk-tipos" role="tablist" aria-label="Ranking">${Object.entries(TIPOS).map(([k, t]) =>
      `<button type="button" role="tab" data-tipo="${k}">${t.nome}</button>`).join('')}</nav>
    <div class="rp-rk-classes" role="group" aria-label="Classe">${CATS.map(c =>
      `<button type="button" data-cat="${esc(c.nome)}" title="${esc(c.herois ? c.herois.join(', ') : 'Todos os heróis')}">${esc(c.nome)}</button>`).join('')}</div>
    <p class="rp-rk-desc"></p>
    <div class="rp-rk-tabela">
      <div class="rp-rk-cab" aria-hidden="true"><span>#</span><span>Personagem</span><span>Herói</span><span data-col="nivel">Nível</span><span data-col="poder">Poder</span></div>
      <ol class="rp-rk-lista" aria-live="polite"></ol>
    </div>
    <footer class="rp-rk-rodape"><div class="rp-rk-eu"></div><small class="rp-rk-hora"></small></footer>
  </section>`;
  const $ = s => modal.querySelector(s);
  const lista = $('.rp-rk-lista');

  modal.addEventListener('click', e => {
    if (e.target === modal || e.target.closest('.rp-rk-fechar')) return fechar();
    const t = e.target.closest('.rp-rk-tipos [data-tipo]'); if (t) { st.tipo = t.dataset.tipo; return carregar(); }
    const c = e.target.closest('.rp-rk-classes [data-cat]'); if (c) { st.cat = c.dataset.cat; return carregar(); }
  });
  // com a janela aberta, as teclas não vão para o jogo (Esc fecha)
  window.addEventListener('keydown', e => {
    if (!st.aberto) return;
    if (e.key === 'Escape') { e.preventDefault(); fechar(); }
    if (!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) e.stopImmediatePropagation();
  }, true);

  function linha(l, eu) {
    const md = medalha(l.pos), cor = COR[l.heroi] || '#e9d5a2';
    return `<li class="${md}${eu ? ' eu' : ''}" style="--cor:${cor}"><span class="rp-rk-pos">${l.pos}</span>
      <span class="rp-rk-nome">${esc(l.nome)}${eu ? ' <em>(você)</em>' : ''}</span>
      <span class="rp-rk-heroi"><i aria-hidden="true">${esc(ICONE[l.heroi] || '•')}</i>${esc(l.heroi)}</span>
      <span class="rp-rk-num" data-col="nivel">${numero(l.nivel)}</span><span class="rp-rk-num" data-col="poder">${numero(l.poder)}</span></li>`;
  }
  function desenhar(r, aviso = '') {
    const ehEu = l => r.eu && l.pos === r.eu.pos;
    lista.innerHTML = r.lista.length ? r.lista.map(l => linha(l, ehEu(l))).join('')
      : `<li class="rp-rk-vazio">${st.cat === 'Geral' ? 'Ninguém no ranking ainda.' : `Nenhum ${esc(st.cat.toLowerCase())} no ranking ainda.`}</li>`;
    $('.rp-rk-eu').innerHTML = aviso ? `<span class="rp-rk-aviso">${esc(aviso)}</span>`
      : r.eu ? `Sua posição: <b>#${r.eu.pos}</b>${r.total ? ` de ${numero(r.total)}` : ''} · ${esc(r.eu.heroi)} · nível ${numero(r.eu.nivel)} · poder ${numero(r.eu.poder)}`
      : (st.cat === 'Geral' ? 'Seu personagem ainda não aparece no ranking.' : `Você não tem herói ${esc(st.cat)} no ranking.`);
    $('.rp-rk-hora').textContent = r.quando ? 'Atualizado às ' + hora(r.quando) : '';
  }
  function marcar() {
    for (const b of modal.querySelectorAll('[data-tipo]')) { const on = b.dataset.tipo === st.tipo; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }
    for (const b of modal.querySelectorAll('[data-cat]')) { const on = b.dataset.cat === st.cat; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
    modal.dataset.tipo = st.tipo;
    const cat = CATS.find(c => c.nome === st.cat);
    $('.rp-rk-desc').textContent = TIPOS[st.tipo].desc + (cat?.herois ? ` Só ${cat.herois.join(' e ')}.` : '');
  }
  async function carregar() {
    marcar();
    const cat = CATS.find(c => c.nome === st.cat) || CATS[0], chave = st.tipo + '|' + cat.nome, n = ++st.pedido;
    const guardado = st.cache.get(chave);
    if (guardado && Date.now() - guardado.quando < DURA_CACHE) return desenhar(guardado);
    lista.innerHTML = '<li class="rp-rk-vazio">Carregando…</li>';
    let r = null, aviso = '';
    try {
      const res = await buscar({tipo:st.tipo, herois:cat.herois});
      if (res) r = {lista:res.lista || [], eu:res.eu || null, total:res.total || 0, quando:Date.now()};
    } catch (e) { aviso = e?.message || 'Ranking indisponível agora.'; }
    if (n !== st.pedido || !st.aberto) return;
    if (r) { st.cache.set(chave, r); return desenhar(r); }
    // sem servidor (ou ele falhou): só o personagem deste aparelho, com a mesma conta
    const eu = local();
    const l = eu ? ordenar([{id:'eu', nome:eu.nome, linhas:eu.linhas}], st.tipo, cat.herois) : [];
    desenhar({lista:l, eu:l[0] || null, total:l.length, quando:Date.now()},
      aviso || 'Sem conexão com o servidor do ranking: mostrando só o seu personagem.');
  }
  function abrir(tipo, cat) {
    if (!ativo()) return;
    if (tipo && TIPOS[tipo]) st.tipo = tipo;
    if (cat && CATS.some(c => c.nome === cat)) st.cat = cat;
    parar(); st.aberto = true; modal.hidden = false; botao.classList.add('on');
    carregar();
    modal.querySelector('.rp-rk-tipos .on, .rp-rk-tipos button')?.focus({preventScroll:true});
  }
  function fechar() {
    if (!st.aberto) return;
    st.aberto = false; modal.hidden = true; botao.classList.remove('on'); foco();
  }
  function montar() { if (!botao.isConnected) document.body.append(botao); if (!modal.isConnected) document.body.append(modal); }
  return {montar, abrir, fechar, aberto:() => st.aberto, botao, limparCache:() => st.cache.clear(), categorias:CATS};
}
