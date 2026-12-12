// Guilda dos Aventureiros: o salão é o lugar central do jogo. O balcão de missões leva às caçadas, guarda os contratos
// e vende o pergaminho de retorno; nas caçadas ficam a área segura da porta de chegada, o contador "sem combate", o
// analisador de caçada e a bag save. As regras puras estão em regras.js.
import * as THREE from 'three';
import * as R from './regras.js';
import * as rpPoder from '../combate/poder.js';
import './guilda.css';

const GUILDA = 'cidade'; // o id do mapa central continua 'cidade' (saves e salas antigas apontam para ele)

export function criarGuilda(api) {
  const $ = id => document.getElementById(id);
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const g = () => { const s = api.save(); s.guilda = R.completarGuilda(s.guilda); return s.guilda; };
  // com conta, o servidor decide (api.srv manda a ação; o estado que volta substitui o local). Sem conta: só local.
  const srv = a => api.srv?.(a), srvAtivo = () => !!api.srvAtivo?.();
  const ofertas = (gg, o) => { if (!srvAtivo()) R.gerarOfertas(gg, o); };
  const naGuilda = () => api.mapa() === GUILDA;
  const naCacada = () => !!api.mapa() && !naGuilda() && (api.mapas[api.mapa()]?.inimigos?.length || 0) > 0;
  const convidado = () => api.online().papel === 'convidado';

  // armadura vestida contra os ataques do andar (src/combate/poder.js): + protege, − apanha mais
  function linhaMaterial(monstros) {
    const pecas = (api.armaduras?.() || []).filter(id => (api.durabilidade?.(id) ?? 100) > 0 && api.itens?.[id]);
    const tipos = [...new Set((monstros || []).map(rpPoder.ataqueDe).filter(Boolean))].map(t => rpPoder.TIPOS_ATAQUE[t]);
    if (!tipos.length) return '';
    const v = rpPoder.combinacaoAndar(rpPoder.resistencias(pecas, api.save()?.props, api.itens), monstros);
    const txt = v > 0 ? `sua armadura protege ${v}%` : 'sua armadura ainda não tem propriedade contra eles';
    return `<small class="rp-g-obs rp-mat-andar ${v > 0 ? 'bom' : v < 0 ? 'ruim' : ''}">Ataques: ${esc(tipos.join(', '))} · ${txt}</small>`;
  }

  // ---------------------------------------------------------------- telas
  const camada = document.createElement('div'); camada.id = 'rpGuildaMundo'; camada.hidden = true;
  camada.innerHTML = '<button type="button" class="rp-g-balcao"><span class="rp-g-selo">✦</span><span><b>Balcão de Missões</b><small>Caçadas e contratos</small></span></button>';
  const modal = document.createElement('div'); modal.id = 'rpGuilda'; modal.hidden = true;
  modal.innerHTML = `<section class="rp-g-janela" role="dialog" aria-modal="true" aria-labelledby="rpGTitulo">
    <header><div><small>GUILDA DOS AVENTUREIROS</small><h2 id="rpGTitulo">Balcão de Missões</h2><p id="rpGRank"></p></div>
      <button type="button" class="rp-g-fechar" id="rpGFechar" aria-label="Fechar">×</button></header>
    <nav class="rp-g-abas" role="tablist"><button type="button" data-aba="cacadas">Caçadas</button><button type="button" data-aba="contratos">Contratos</button><button type="button" data-aba="guilda">Guilda</button><button type="button" data-aba="pvp">PvP</button></nav>
    <div class="rp-g-corpo" id="rpGCorpo"></div><p class="rp-g-msg" id="rpGMsg" aria-live="polite"></p></section>`;
  const barra = document.createElement('div'); barra.id = 'rpGBarra'; barra.hidden = true;
  barra.innerHTML = `<span id="rpGInfo"></span><button type="button" id="rpGRetorno"></button><button type="button" id="rpGAnalisadorBtn">Analisador</button><button type="button" id="rpGBagBtn">Bag save</button>`;
  const analisador = document.createElement('div'); analisador.id = 'rpGAnalisador'; analisador.hidden = true;
  const bag = document.createElement('div'); bag.id = 'rpGBag'; bag.hidden = true;
  bag.innerHTML = `<section class="rp-g-janela rp-g-bagjanela" role="dialog" aria-modal="true" aria-labelledby="rpGBagT">
    <header><div><small>PROTEÇÃO DE SAQUE</small><h2 id="rpGBagT">Bag save</h2><p>O que está aqui não se perde se você morrer na caçada. O resto do saque pego na caçada fica para trás.</p></div>
      <button type="button" class="rp-g-fechar" id="rpGBagFechar" aria-label="Fechar">×</button></header>
    <h3>Bag save</h3><div class="rp-g-slots" id="rpGBagSlots"></div><h3>Mochila <small>(toque num item para guardar)</small></h3><div class="rp-g-slots rp-g-mochila" id="rpGBagMochila"></div>
    <p class="rp-g-msg" id="rpGBagMsg" aria-live="polite"></p></section>`;
  document.body.append(camada, modal, barra, analisador, bag);
  const botaoBalcao = camada.querySelector('.rp-g-balcao');

  // anel verde no chão: a área segura da porta de chegada
  const anel = new THREE.Mesh(new THREE.RingGeometry(R.RAIO_SEGURO - .12, R.RAIO_SEGURO, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({color:'#8dffb0', transparent:true, opacity:.35, depthWrite:false}));
  anel.position.y = .04; anel.visible = false; anel.renderOrder = 3; api.scene.add(anel);

  // ---------------------------------------------------------------- estado da sessão (não vai para o save)
  const st = {aba:'cacadas', aberto:false, pendente:null, prazo:0, atacadoEm:-999, canal:null, morte:null, mapaAntes:null,
    sessao:null, proxBarra:0, avisoSeguro:0, seguro:null};
  const agora = () => api.T();

  function msg(el, t, erro = false) { const m = $(el); m.textContent = t || ''; m.classList.toggle('erro', !!erro); }
  function nomeMapa(id) { return api.mapas[id]?.nome || id; }
  function liberado() { return Math.max(1, Number(api.save().andares?.liberado) || 1); }
  function liberadoFloresta() { return Math.max(1, Number(api.save().andares?.floresta?.liberado) || 1); }
  const libs = () => ({liberado:liberado(), liberadoFloresta:liberadoFloresta()});
  const cacadaAberta = c => !!c && R.cacadaLiberada(c, liberado(), liberadoFloresta());
  function abates() { const s = api.save(); s.stats ||= {}; s.stats.tipos ||= {}; return s.stats.tipos; }

  // ---------------------------------------------------------------- balcão: andar até ele e abrir
  const vec = new THREE.Vector3(), alvo = new THREE.Vector3();
  function balcao() { return api.dados()?.balcao || null; }
  function distBalcao() { const b = balcao(); if (!b) return 99; const p = api.pos(); return Math.hypot(p.x - b.x, p.z - b.z); }
  function podeUsarBalcao() { return naGuilda() && api.vivo() && !api.viajando() && !api.bloqueado() && !!balcao(); }
  function visitar() {
    if (!podeUsarBalcao()) return;
    if (api.autoOn()) api.autoOff();
    if (distBalcao() <= 2.1) { abrir(); return; }
    const b = balcao(); alvo.set(b.x, 0, b.z); api.mover(alvo); st.pendente = true; st.prazo = performance.now() + 15000;
    api.msg('Indo até o balcão de missões…', 1.8);
  }
  botaoBalcao.addEventListener('click', visitar);
  api.canvas.addEventListener('pointerdown', () => { st.pendente = null; }, true);

  function abrir(aba) {
    if (!podeUsarBalcao() || distBalcao() > 2.1) return;
    st.pendente = null; api.parar(); st.aberto = true; modal.hidden = false; if (aba) st.aba = aba;
    if (!g().ofertas.length) ofertas(g(), {nivel:api.nivel(), mapas:api.mapas, ...libs()});
    msg('rpGMsg', ''); render(); $('rpGFechar').focus();
  }
  function fechar() { if (!st.aberto) return; st.aberto = false; modal.hidden = true; api.foco(); }
  $('rpGFechar').addEventListener('click', fechar);
  modal.addEventListener('pointerdown', e => { if (e.target === modal) fechar(); });
  modal.querySelector('.rp-g-abas').addEventListener('click', e => { const b = e.target.closest('[data-aba]'); if (b) { st.aba = b.dataset.aba; msg('rpGMsg', ''); render(); } });

  function cabecalho() {
    const gg = g(), r = R.rankDe(gg.pontos), prox = R.proximoRank(gg.pontos);
    $('rpGRank').innerHTML = `<span class="rp-g-rank" style="--cor:${r.cor}">Rank ${r.nome}</span> · ${gg.pontos} pontos de guilda`
      + (prox ? ` · faltam ${prox.pontos - gg.pontos} para ${prox.nome}` : ' · rank máximo') + ` · <b class="rp-g-ouro">${api.save().ouro} ouro</b>`;
    for (const b of modal.querySelectorAll('[data-aba]')) b.classList.toggle('on', b.dataset.aba === st.aba);
  }

  function render() {
    if (!st.aberto) return;
    cabecalho();
    const corpo = $('rpGCorpo');
    corpo.innerHTML = st.aba === 'cacadas' ? htmlCacadas() : st.aba === 'contratos' ? htmlContratos() : st.aba === 'pvp' ? (api.pvp?.()?.htmlAba() || '') : htmlGuilda();
  }

  function htmlCacadas() {
    const nv = api.nivel(), so = convidado();
    const nAndares = R.CACADAS.filter(c => c.regiao !== 'floresta').length, nAreas = R.CACADAS.filter(c => c.regiao === 'floresta').length;
    const item = c => {
      const m = api.mapas[c.mapa]; if (!m) return '';
      const flor = c.regiao === 'floresta', n = R.parteDaCacada(c);
      const aberto = cacadaAberta(c), baixo = nv < (m.nivel || 1), chefe = flor ? api.chefeDaArea?.(c.mapa) : api.chefeDoAndar(c.andar);
      const faixa = m.nivelMax ? `Nível ${m.nivel} a ${m.nivelMax}` : `Nível ${m.nivel}+`;
      const bichos = c.monstros.map(t => R.NOME_MONSTRO[t] || t).join(', ');
      const titulo = flor ? `Área ${n}` : `Andar ${n}`;
      const trava = flor ? `Trancada: derrote o chefe da área ${n - 1}.` : `Trancado: derrote o chefe do andar ${n - 1}.`;
      return `<article class="rp-g-item ${aberto ? '' : 'trancado'}"><div><b>${titulo} · ${esc(m.nome)}</b><small>${faixa} · ${esc(bichos)}</small>
          <small class="rp-g-obs">Chefe: ${esc(chefe?.nome || '?')}</small>
          ${linhaMaterial(c.monstros)}
          ${aberto && baixo ? `<small class="rp-g-alerta">Seu nível é ${nv}: perigoso.</small>` : ''}
          ${aberto ? '' : `<small class="rp-g-alerta">${trava}</small>`}</div>
          ${aberto ? `<div class="rp-g-botoes rp-pvp-duas"><button type="button" data-ir="${c.mapa}" ${so ? 'disabled title="Na dupla, quem criou a sala escolhe o mapa"' : ''} title="Só monstros. O automático funciona.">Segura</button>
            <button type="button" class="rp-pvp-btn" data-perigosa="${c.mapa}" ${so ? 'disabled title="Na dupla, quem criou a sala escolhe o mapa"' : ''} title="PvP liberado, sem automático, +30% de XP e saque.">⚔ Perigosa</button></div>` : '<span class="rp-g-cadeado" aria-label="Trancado">🔒</span>'}</article>`;
    };
    return `<p class="rp-g-dica">Duas regiões de caça. O <b>Cemitério</b> desce em ${nAndares} andares; a <b>Floresta</b> se abre em ${nAreas} áreas, da estepe dos goblins até o coração da mata, saindo pelas laterais de uma área para a outra. Cada andar ou área tem um chefe: derrote o chefe para abrir o caminho do próximo, e o balcão passa a te levar direto até lá. Cada um tem duas versões: <b>Segura</b> (só monstros, automático liberado) e <b>Perigosa</b> (PvP com outros caçadores de nível e poder parecidos, sem automático, +30% de XP e saque; o equipamento fica travado até sair). Para voltar, use a porta de chegada (área segura) ou um pergaminho de retorno. Morrer na caçada faz perder o saque da mochila, menos o que estiver na bag save.</p>`
      + '<h4 class="rp-g-regiao">Cemitério</h4>' + R.CACADAS.filter(c => c.regiao !== 'floresta').map(item).join('')
      + '<h4 class="rp-g-regiao">Floresta</h4>' + R.CACADAS.filter(c => c.regiao === 'floresta').map(item).join('')
      + (so ? '<p class="rp-g-dica">Na dupla, quem criou a sala escolhe a caçada.</p>' : '');
  }

  function htmlContratos() {
    const gg = g(), t = abates();
    const ativos = gg.contratos.map(c => {
      const p = R.progresso(c, t), ok = p >= c.meta;
      return `<article class="rp-g-item ${ok ? 'pronto' : ''}"><div><b>Cace ${c.meta} ${esc(R.NOME_MONSTRO[c.tipo] || c.tipo)}</b>
        <small>${esc(nomeMapa(c.mapa))} · ${c.ouro} ouro · ${c.pontos} pontos</small>
        <span class="rp-g-barra"><i style="width:${p / c.meta * 100}%"></i><em>${p} / ${c.meta}</em></span></div>
        <div class="rp-g-botoes">${ok ? `<button type="button" class="prim" data-entregar="${c.id}">Entregar</button>` : ''}<button type="button" data-desistir="${c.id}">Desistir</button></div></article>`;
    }).join('') || '<p class="rp-g-dica">Nenhum contrato aceito. Contratos são opcionais: dão ouro e pontos de guilda, e os pontos sobem o rank.</p>';
    const ofertas = gg.ofertas.map(c => `<article class="rp-g-item"><div><b>Cace ${c.meta} ${esc(R.NOME_MONSTRO[c.tipo] || c.tipo)}</b>
        <small>${esc(nomeMapa(c.mapa))} · ${c.ouro} ouro · ${c.pontos} pontos</small></div>
        <button type="button" data-aceitar="${c.id}" ${gg.contratos.length >= R.MAX_CONTRATOS ? 'disabled' : ''}>Aceitar</button></article>`).join('')
      || '<p class="rp-g-dica">O mural está vazio para o seu rank e nível.</p>';
    return `<h3>Seus contratos <small>(${gg.contratos.length} de ${R.MAX_CONTRATOS})</small></h3>${ativos}
      <h3>No mural <button type="button" class="rp-g-mini" data-novas="1">Trocar ofertas</button></h3>${ofertas}`;
  }

  function htmlGuilda() {
    const gg = g(), r = R.rankDe(gg.pontos), prox = R.proximoRank(gg.pontos), save = api.save();
    const ant = r.pontos, fim = prox ? prox.pontos : r.pontos, pct = prox ? (gg.pontos - ant) / (fim - ant) * 100 : 100;
    const reparo = custoConserto(), u = gg.ultima;
    const ranks = R.RANKS.map(k => `<li class="${k.id === r.id ? 'on' : ''}"><b style="color:${k.cor}">${k.nome}</b><small>${k.pontos} pontos · bag save com ${k.bagSave} espaços</small></li>`).join('');
    return `<article class="rp-g-item"><div><b>Rank ${r.nome}</b><small>${gg.pontos} pontos · ${gg.entregues || 0} contratos entregues</small>
        <span class="rp-g-barra"><i style="width:${pct}%"></i><em>${prox ? `${gg.pontos} / ${prox.pontos} para ${prox.nome}` : 'Rank máximo'}</em></span></div></article>
      <ul class="rp-g-ranks">${ranks}</ul>
      <article class="rp-g-item"><div><b>Pergaminho de retorno</b><small>Volta da caçada para o salão. Só funciona depois de ${R.SEM_COMBATE_TELEPORTE} s sem ser atacado. Você tem ${gg.pergaminhos} de ${R.MAX_PERGAMINHOS}.</small></div>
        <button type="button" data-comprar="1" ${gg.pergaminhos >= R.MAX_PERGAMINHOS || save.ouro < R.PRECO_PERGAMINHO ? 'disabled' : ''}>Comprar · ${R.PRECO_PERGAMINHO} ouro</button></article>
      <article class="rp-g-item"><div><b>Consertar equipamento</b><small>${reparo.itens ? `${reparo.itens} peça(s) gastas. O conserto só é feito aqui na guilda.` : 'Todo o equipamento está inteiro.'}</small></div>
        <button type="button" data-consertar="1" ${!reparo.itens || save.ouro < reparo.custo ? 'disabled' : ''}>Consertar · ${reparo.custo} ouro</button></article>
      <article class="rp-g-item"><div><b>Bag save</b><small>${r.bagSave} espaços no rank ${r.nome}. Guarde ali o que não pode perder.</small></div><button type="button" data-bag="1">Abrir</button></article>
      ${u ? `<h3>Última caçada · ${esc(nomeMapa(u.mapa))}</h3>${htmlResumo(u)}` : ''}`;
  }

  function htmlResumo(r) {
    const n = v => v == null ? '—' : Math.round(v).toLocaleString('pt-BR');
    return `<dl class="rp-g-resumo"><dt>Tempo</dt><dd>${R.fmtTempo(r.tempo)}</dd><dt>XP</dt><dd>${n(r.xp)}</dd><dt>XP/h</dt><dd>${n(r.xpHora)}</dd>
      <dt>Ouro</dt><dd>${n(r.ouro)}</dd><dt>Lucro</dt><dd>${n(r.lucro)}</dd><dt>Lucro/h</dt><dd>${n(r.lucroHora)}</dd>
      <dt>Abates</dt><dd>${n(r.abates)}</dd><dt>Poções</dt><dd>${r.poVida} vida · ${r.poMana} mana</dd><dt>Mortes</dt><dd>${r.mortes}</dd></dl>`;
  }

  function custoConserto() {
    let custo = 0, itens = 0;
    for (const id of api.armaduras()) { const d = api.durabilidade(id); if (d < 100) { itens++; custo += api.custoReparo(id, 100 - d); } }
    return {custo, itens};
  }

  modal.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    const gg = g(), save = api.save();
    if (b.dataset.perigosa) { if (convidado()) return; const d = b.dataset.perigosa; if (!cacadaAberta(R.CACADAS.find(c => c.mapa === d))) return; fechar(); api.pvp?.()?.entrarPerigosa(d); return; }
    if (b.dataset.ir) { if (convidado()) return; const d = b.dataset.ir, c = R.CACADAS.find(k => k.mapa === d); if (!cacadaAberta(c)) return; fechar(); api.viajar(d, c.regiao === 'floresta' ? `Indo para a área ${c.area} da Floresta…` : `Descendo para o andar ${c.andar}…`); return; }
    if (b.dataset.aceitar) { const r = R.aceitar(gg, b.dataset.aceitar, abates()); msg('rpGMsg', r.msg, !r.ok); if (r.ok) srv({t:'contrato_aceitar', id:b.dataset.aceitar}); if (r.ok && !gg.ofertas.length) ofertas(gg, {nivel:api.nivel(), mapas:api.mapas, ...libs()}); api.persistir(); }
    else if (b.dataset.desistir) { R.desistir(gg, b.dataset.desistir); srv({t:'contrato_desistir', id:b.dataset.desistir}); msg('rpGMsg', 'Contrato devolvido ao mural.'); api.persistir(); }
    else if (b.dataset.entregar) {
      const r = R.entregar(gg, b.dataset.entregar, abates());
      if (r.ok) { srv({t:'contrato_entregar', id:b.dataset.entregar}); save.ouro += r.ouro; api.efeitoOuro(); if (r.subiu) api.msg(`Rank ${r.subiu.nome}! A bag save agora tem ${r.subiu.bagSave} espaços.`, 3.5); ofertas(gg, {nivel:api.nivel(), mapas:api.mapas, ...libs()}); }
      msg('rpGMsg', r.msg, !r.ok); api.persistir();
    } else if (b.dataset.novas) { srv({t:'contrato_renovar'}); ofertas(gg, {nivel:api.nivel(), mapas:api.mapas, ...libs()}); msg('rpGMsg', 'O mural foi renovado.'); api.persistir(); }
    else if (b.dataset.comprar) {
      if (gg.pergaminhos >= R.MAX_PERGAMINHOS) msg('rpGMsg', 'Você já carrega o máximo de pergaminhos.', true);
      else if (save.ouro < R.PRECO_PERGAMINHO) msg('rpGMsg', 'Ouro insuficiente.', true);
      else { srv({t:'pergaminho_comprar'}); save.ouro -= R.PRECO_PERGAMINHO; gg.pergaminhos++; msg('rpGMsg', 'Pergaminho de retorno comprado.'); api.persistir(); }
    } else if (b.dataset.consertar) {
      const r = custoConserto();
      if (save.ouro < r.custo) msg('rpGMsg', 'Ouro insuficiente para o conserto.', true);
      else { srv({t:'reparar', ids:api.armaduras()}); save.ouro -= r.custo; for (const id of api.armaduras()) save.durabilidade[id] = 100; api.recalcular(); msg('rpGMsg', `Equipamento consertado por ${r.custo} ouro.`); api.persistir(); }
    } else if (b.dataset.bag) { fechar(); abrirBag(); return; }
    render();
  });

  // ---------------------------------------------------------------- bag save
  function abrirBag() { if (!api.vivo() || api.viajando()) return; bag.hidden = false; msg('rpGBagMsg', ''); renderBag(); $('rpGBagFechar').focus(); }
  function fecharBag() { if (bag.hidden) return; bag.hidden = true; api.foco(); }
  function slot(s, attr, i) {
    if (!s) return `<button type="button" class="rp-g-slot vazio" ${attr}="${i}" aria-label="Espaço vazio"></button>`;
    const it = api.itens[s.id] || {nome:s.id};
    return `<button type="button" class="rp-g-slot ${it.rar || ''}" ${attr}="${i}" title="${esc(it.nome)}">${it.ic ? api.ic(it.ic) : ''}${s.n > 1 ? `<em>${s.n}</em>` : ''}${g().saque[s.id] && attr === 'data-mo' ? '<i class="risco" title="Saque desta caçada">!</i>' : ''}</button>`;
  }
  function renderBag() {
    if (bag.hidden) return;
    const gg = g(), vagas = R.rankDe(gg.pontos).bagSave, mo = api.save().mochila;
    $('rpGBagSlots').innerHTML = gg.bagSave.slice(0, Math.max(vagas, gg.bagSave.length)).map((s, i) => i < vagas ? slot(s, 'data-bs', i) : (s ? slot(s, 'data-bs', i) : '')).join('');
    $('rpGBagMochila').innerHTML = mo.map((s, i) => slot(s, 'data-mo', i)).join('');
  }
  $('rpGBagFechar').addEventListener('click', fecharBag);
  bag.addEventListener('pointerdown', e => { if (e.target === bag) fecharBag(); });
  bag.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const gg = g(), mo = api.save().mochila;
    let r = null;
    if (b.dataset.mo != null && mo[+b.dataset.mo]) { r = R.guardarNaBagSave(gg, mo, +b.dataset.mo); if (r.ok) srv({t:'bag_guardar', i:+b.dataset.mo}); }
    else if (b.dataset.bs != null && gg.bagSave[+b.dataset.bs]) { r = R.tirarDaBagSave(gg, mo, +b.dataset.bs); if (r.ok) srv({t:'bag_tirar', j:+b.dataset.bs}); }
    if (r) { msg('rpGBagMsg', r.msg, !r.ok); if (r.ok) api.persistir(); renderBag(); }
  });
  $('rpGBagBtn').addEventListener('click', () => bag.hidden ? abrirBag() : fecharBag());

  // ---------------------------------------------------------------- pergaminho de retorno e área segura
  const semCombate = () => Math.max(0, agora() - st.atacadoEm);
  function retorno() {
    if (!naCacada() || st.canal || api.viajando() || !api.vivo()) return;
    const gg = g();
    if ((convidado() || api.online().sala) && !api.online().inst) { api.msg('Na dupla, saiam juntos pela porta de chegada.', 2.4); return; }
    if (!gg.pergaminhos) { api.msg('Sem pergaminho de retorno: compre no balcão da Guilda, ou saia pela porta de chegada.', 3); return; }
    const falta = R.SEM_COMBATE_TELEPORTE - semCombate();
    if (falta > 0) { api.msg(`Em combate: o pergaminho só funciona depois de ${R.SEM_COMBATE_TELEPORTE} s sem ser atacado (faltam ${Math.ceil(falta)} s).`, 2.6); return; }
    st.canal = {fim:agora() + R.CANAL_TELEPORTE}; api.msg('Lendo o pergaminho de retorno…', R.CANAL_TELEPORTE);
  }
  $('rpGRetorno').addEventListener('click', retorno);
  function portaChegada() {
    const ps = api.dados()?.portais || [];
    return ps.find(p => p.destino === GUILDA) || ps[0] || null;
  }
  function protegido() {
    if (!naCacada() || !st.seguro) return false;
    const p = api.pos(); return Math.hypot(p.x - st.seguro.x, p.z - st.seguro.z) < R.RAIO_SEGURO;
  }

  // ---------------------------------------------------------------- analisador
  $('rpGAnalisadorBtn').addEventListener('click', () => { analisador.hidden = !analisador.hidden; renderAnalisador(); });
  function renderAnalisador() {
    if (analisador.hidden) return;
    const s = st.sessao;
    analisador.innerHTML = `<header><b>Analisador de caçada</b><button type="button" id="rpGAnZerar">Zerar</button></header>`
      + (s ? htmlResumo(R.resumoSessao(s)) : '<p>Entre numa caçada para medir.</p>');
    $('rpGAnZerar')?.addEventListener('click', () => { if (st.sessao) st.sessao = R.novaSessao(st.sessao.mapa, agora()); renderAnalisador(); });
  }

  // ---------------------------------------------------------------- troca de mapa: sessão, saque em risco, área segura
  function mudouMapa(de, para) {
    const gg = g();
    st.canal = null; fechar(); fecharBag();
    if (para === GUILDA) {
      if (st.sessao) { gg.ultima = {...R.resumoSessao(st.sessao), mapa:st.sessao.mapa}; st.sessao = null; }
      gg.saque = {}; // o saque chegou na guilda: não corre mais risco
      if (api.autoOn()) api.autoOff();
      api.persistir();
    } else if (naCacada() && (!st.sessao || de === GUILDA || de == null)) st.sessao = R.novaSessao(para, agora());
    if (st.sessao) st.sessao.mapa = para;
    const p = naCacada() ? portaChegada() : null;
    st.seguro = p ? {x:p.x + 1.6 * Math.sin(p.r), z:p.z + 1.6 * Math.cos(p.r)} : null;
    anel.visible = !!st.seguro; if (st.seguro) anel.position.set(st.seguro.x, .04, st.seguro.z);
    st.atacadoEm = -999;
  }

  // ---------------------------------------------------------------- laço (chamado todo quadro pelo jogo)
  function atualizar() {
    const mapa = api.mapa();
    if (mapa !== st.mapaAntes && !api.viajando()) { const de = st.mapaAntes; st.mapaAntes = mapa; if (mapa) mudouMapa(de, mapa); }
    // balcão no mundo
    const vis = podeUsarBalcao() && !st.aberto;
    camada.hidden = !vis;
    if (vis) {
      const item = api.dados().itens.find(v => v.p === 'SM_Guild_Counter_01');
      if (item) {
        // em cima do balcão; fora da tela, fica preso na borda (o balcão é o caminho para as caçadas)
        vec.set(item.x, 1.6, item.z).project(api.camera);
        const r = api.canvas.getBoundingClientRect(), atras = vec.z > 1;
        const x = Math.max(-.8, Math.min(.8, atras ? -vec.x : vec.x)), y = Math.max(-.55, Math.min(.72, atras ? .72 : vec.y));
        botaoBalcao.hidden = false; botaoBalcao.classList.toggle('borda', x !== vec.x || y !== vec.y);
        botaoBalcao.style.left = (r.left + (x + 1) * .5 * r.width) + 'px'; botaoBalcao.style.top = (r.top + (1 - y) * .5 * r.height) + 'px';
        botaoBalcao.querySelector('small').textContent = distBalcao() <= 2.1 ? 'Abrir o balcão' : 'Caçadas e contratos';
      }
    }
    if (st.pendente) { if (performance.now() > st.prazo || !podeUsarBalcao()) st.pendente = null; else if (distBalcao() <= 2.1) abrir(); }
    if (st.aberto && (!podeUsarBalcao() || distBalcao() > 2.6)) fechar();
    // pergaminho sendo lido
    if (st.canal && agora() >= st.canal.fim) {
      st.canal = null; const gg = g();
      if (naCacada() && api.vivo() && gg.pergaminhos > 0) { srv({t:'pergaminho_usar'}); gg.pergaminhos--; api.persistir(); api.viajar(GUILDA, 'O pergaminho te leva de volta ao salão…'); }
    }
    // barra de cima
    if (performance.now() > st.proxBarra) { st.proxBarra = performance.now() + 250; barraTopo(); renderAnalisador(); }
  }

  function barraTopo() {
    const mostra = (naCacada() || naGuilda()) && !!api.mapa() && !api.viajando() && api.jogando() && !api.bloqueado();
    barra.hidden = !mostra; if (!mostra) { analisador.hidden = true; return; }
    const gg = g(), r = R.rankDe(gg.pontos);
    barra.classList.toggle('cacada', naCacada());
    $('rpGRetorno').hidden = !naCacada(); $('rpGAnalisadorBtn').hidden = !naCacada();
    if (naGuilda()) { $('rpGInfo').innerHTML = `<b style="color:${r.cor}">Rank ${r.nome}</b> · ${gg.pontos} pts · ${gg.contratos.length} contrato(s)`; analisador.hidden = true; return; }
    const sc = semCombate(), falta = Math.max(0, R.SEM_COMBATE_TELEPORTE - sc), seguro = protegido();
    $('rpGInfo').innerHTML = seguro ? '<b class="rp-g-seguro">Área segura</b>' : falta > 0 ? `Em combate · <b>${R.fmtTempo(falta)}</b>` : '<b class="rp-g-livre">Sem combate</b>';
    const b = $('rpGRetorno');
    b.textContent = st.canal ? `Lendo… ${Math.max(0, st.canal.fim - agora()).toFixed(1)} s` : `Retorno (${gg.pergaminhos})`;
    b.disabled = !gg.pergaminhos || falta > 0 || !!st.canal;
  }

  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (st.aberto) { e.preventDefault(); fechar(); } else if (!bag.hidden) { e.preventDefault(); fecharBag(); } }
    if (st.pendente && ['Escape', 'KeyS', 'KeyA', 'KeyT', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) st.pendente = null;
  }, true);

  // a morte na caçada: perde o saque fora da bag save e gasta durabilidade. Na Perigosa o saque vira uma bolsa no chão.
  function perder() {
    const pos = api.pos().clone?.() || {...api.pos()}, bolsa = !!api.pvp?.()?.perigosa?.() && api.pvp().temBolsa?.() !== false;
    api.srvMorte?.(); // com conta, a perda do saque e da durabilidade é decidida no servidor
    const gg = g(), save = api.save();
    const perdido = R.perderSaque(save.mochila, gg.saque); gg.saque = {};
    const caveira = !!api.pvp?.()?.caveira();
    if (caveira) { for (const s of gg.bagSave) if (s) perdido[s.id] = (perdido[s.id] || 0) + s.n; gg.bagSave = gg.bagSave.map(() => null); }
    api.pvp?.()?.perdeu(perdido, pos);
    R.perderDurabilidade(save.durabilidade ||= {}, api.armaduras());
    api.recalcular();
    api.persistir();
    return {n:Object.values(perdido).reduce((a, b) => a + b, 0), caveira, bolsa};
  }

  // ---------------------------------------------------------------- ganchos do jogo
  return {
    atualizar,
    aberto: () => st.aberto || !bag.hidden,
    // sem aviso: para o PvP saber se o herói está na área segura da porta
    naAreaSegura: () => protegido(),
    // o herói foi atacado (golpe de monstro): zera o contador sem combate e interrompe o pergaminho
    atacado() { st.atacadoEm = agora(); if (st.canal) { st.canal = null; api.msg('Você foi atacado: o pergaminho foi interrompido.', 2); } },
    // dentro da área segura da porta de chegada os monstros não machucam
    protegido() {
      const p = protegido();
      if (p && performance.now() > st.avisoSeguro) { st.avisoSeguro = performance.now() + 2500; api.pop('área segura'); }
      return p;
    },
    // medições do jogo (xp, ouro, abates, poções...) para o analisador
    med(campo, valor) { if (st.sessao && naCacada()) R.somarSessao(st.sessao, campo, valor); },
    // item que entrou na mochila durante a caçada: é saque em risco até chegar na guilda
    pegou(id, n) { if (!naCacada()) return; const gg = g(); gg.saque[id] = (gg.saque[id] || 0) + n; },
    morreu() { st.canal = null; if (naCacada()) st.morte = {mapa:api.mapa()}; },
    // morreu numa caçada Perigosa: o saque cai na hora (vira a bolsa no chão), sem esperar o jogador clicar em reviver
    caiu() { if (st.morte && !st.morte.perda && api.pvp?.()?.perigosa?.()) st.morte.perda = perder(); },
    // depois de reviver: perde o saque fora da bag save, gasta durabilidade e acorda no salão
    aposReviver() {
      if (!st.morte) return;
      const {n, caveira, bolsa} = st.morte.perda || perder();
      st.morte = null;
      api.msg(n ? `Você perdeu ${n} item(ns) do saque${bolsa ? ' (ficaram numa bolsa onde você caiu)' : ''}. ${caveira ? 'Com a caveira, nem a bag save protegeu' : 'A bag save foi protegida'} e o equipamento perdeu durabilidade.` : 'O equipamento perdeu durabilidade. Conserte na Guilda.', 4);
      if (!api.online().sala || api.online().inst) { if (api.autoOn()) api.autoOff(); api.viajar(GUILDA, 'Você acorda no Salão da Guilda…'); }
    },
  };
}
