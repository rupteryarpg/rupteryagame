// Bolsas de saque do PvP no jogo: a bolsa no chão onde o jogador caiu, o aviso para revistar e a janela de saque no
// estilo do Tarkov (grade de casas; os itens começam escondidos e são revistados um a um; depois de revelado, cada
// item é pego com um toque, ou todos com "Pegar tudo"). As regras estão em bolsa-regras.js.
// Com conta, o conteúdo é do servidor (lista, pega e recebe pela caixa); sem conta (rede de teste entre abas), a
// bolsa vive nas mensagens da sala.
import * as THREE from 'three';
import * as R from './bolsa-regras.js';
import './bolsas.css';

export function criarBolsas(api) {
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const bolsas = new Map();     // chave -> bolsa
  let aberta = null, ativo = false, listando = false, proxLista = 0, listasMarcadas = [], seq = 0, chegouAgora = 0, tAntes = 0;
  const T = () => performance.now() / 1000;   // relógio de verdade: a revista e o tempo da bolsa não dependem dos quadros do jogo
  const tmp = new THREE.Vector3();

  // ---------------------------------------------------------------- telas
  const tags = document.createElement('div'); tags.id = 'rpBolsaTags';
  const aviso = document.createElement('button'); aviso.id = 'rpBolsaAbrir'; aviso.type = 'button'; aviso.hidden = true;
  const jan = document.createElement('section'); jan.id = 'rpBolsa'; jan.hidden = true; jan.setAttribute('role', 'dialog'); jan.setAttribute('aria-label', 'Bolsa de saque');
  jan.innerHTML = `<header><b>Bolsa de <span id="rpBolsaNome"></span></b><span id="rpBolsaTempo" title="Tempo até a bolsa sumir"></span><button type="button" id="rpBolsaX" aria-label="Fechar">×</button></header>
    <div class="rp-bolsa-estado"><span id="rpBolsaTxt"></span><i><b id="rpBolsaBarra"></b></i></div>
    <div id="rpBolsaGrade" class="rp-bolsa-grade"></div>
    <footer><span id="rpBolsaVagas"></span><button type="button" id="rpBolsaTudo">Pegar tudo</button></footer>`;
  document.body.append(tags, aviso, jan);
  const $ = id => document.getElementById(id);
  aviso.addEventListener('click', () => { const b = maisPerto(); if (b) abrir(b); });
  $('rpBolsaX').addEventListener('click', () => fechar());
  $('rpBolsaTudo').addEventListener('click', () => { if (aberta) pegar(aberta, prontos(aberta).map(x => x.id)); });
  $('rpBolsaGrade').addEventListener('click', e => {
    const c = e.target.closest('.rp-bolsa-casa'); if (!c || !aberta) return;
    const x = aberta.grade.itens.find(i => String(i.casa) === c.dataset.k); if (x && estadoItem(aberta, x) === 2) pegar(aberta, [x.id]);
  });
  window.addEventListener('keydown', e => {
    if (e.target.closest?.('input, textarea') || e.repeat) return;
    if (e.code === 'Escape' && aberta) { e.preventDefault(); e.stopPropagation(); fechar(); }
    else if (e.code === 'KeyF' && ativo) { if (aberta) fechar(); else { const b = maisPerto(); if (b) abrir(b); } }
  }, true);

  // ---------------------------------------------------------------- bolsa no chão
  const geoAnel = new THREE.RingGeometry(.62, .74, 36).rotateX(-Math.PI / 2);
  function montar(b) {
    const g = new THREE.Group(); g.position.set(b.x, 0, b.z);
    const m = api.malha(false); m.scale.multiplyScalar(1.45); m.position.y *= 1.45; m.rotation.y = (b.x * 7.3 + b.z * 3.1) % 6.28; g.add(m);
    const anel = new THREE.Mesh(geoAnel, new THREE.MeshBasicMaterial({color:'#d8202a', transparent:true, opacity:.7, depthWrite:false}));
    anel.position.y = .05; anel.renderOrder = 4; g.add(anel);
    api.scene.add(g); b.g = g; b.m = m; b.anel = anel;
    const t = document.createElement('button'); t.type = 'button'; t.className = 'rp-bolsa-tag'; t.innerHTML = `<b>☠ Bolsa de ${esc(b.nome)}</b><small></small>`;
    t.addEventListener('click', () => { if (perto(b)) abrir(b); else api.msg('Chegue mais perto da bolsa para revistar', 1.6); });
    tags.appendChild(t); b.tag = t;
  }
  function desmontar(b) {
    if (b.g) { api.scene.remove(b.g); b.anel.material.dispose(); b.g = null; }
    b.tag?.remove(); b.tag = null;
  }
  function por(dados) {   // {chave, sid, nome, x, z, mapa, itens, resta}
    let b = bolsas.get(dados.chave);
    if (!b) {
      b = {chave:dados.chave, sid:dados.sid ?? null, nome:String(dados.nome || 'um caçador').slice(0, 16), x:+dados.x || 0, z:+dados.z || 0, mapa:dados.mapa,
        itens:{}, fim:0, revista:0, grade:null, pegando:new Set(), some:0, semente:dados.sid ?? [...String(dados.chave)].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7)};
      bolsas.set(b.chave, b);
      if (b.mapa === api.mapa()) montar(b);
    }
    b.itens = R.limparItens(dados.itens, id => !!api.item(id)); b.fim = T() + Math.max(0, +dados.resta || 0);
    if (R.vazia(b.itens) && !b.some) b.some = T() + (aberta === b ? 1.6 : .6);
    if (aberta === b) pintar(true);
    return b;
  }
  function tirarBolsa(b) { if (aberta === b) fechar(); desmontar(b); bolsas.delete(b.chave); }
  function limpar() { for (const b of [...bolsas.values()]) tirarBolsa(b); listasMarcadas.length = 0; }
  const perto = (b, raio = R.BOLSA.raio) => b.mapa === api.mapa() && R.perto(api.pos(), b, raio);
  function maisPerto() {
    let melhor = null, d = Infinity;
    for (const b of bolsas.values()) { if (b.some || !perto(b)) continue; const q = Math.hypot(api.pos().x - b.x, api.pos().z - b.z); if (q < d) { d = q; melhor = b; } }
    return melhor;
  }

  // ---------------------------------------------------------------- servidor
  async function listar() {
    if (listando || !ativo || !api.servidor()) return;
    listando = true;
    try {
      const l = await api.listar();
      if (l && ativo) doServidor(l);
    } finally { listando = false; proxLista = performance.now() + 25000; }   // de tempos em tempos, para quem chegou depois ou perdeu o aviso da sala
  }
  // a lista do servidor é a verdade: atualiza o que há, cria o que falta e tira o que sumiu (vazia ou vencida)
  function doServidor(lista) {
    const vistas = new Set();
    for (const x of Array.isArray(lista) ? lista : []) {
      if (!(x?.id > 0)) continue;
      const chave = 's' + x.id; vistas.add(chave);
      por({chave, sid:Number(x.id), nome:x.nome, x:x.x, z:x.z, mapa:x.mapa, itens:x.itens, resta:x.resta});
    }
    for (const b of bolsas.values()) if (b.sid != null && !vistas.has(b.chave) && !b.some) { b.itens = {}; b.some = T() + (aberta === b ? 1.6 : .6); if (aberta === b) pintar(true); }
  }
  const marcarLista = (...seg) => { for (const s of seg) listasMarcadas.push(performance.now() + s * 1000); };
  // itens que chegaram do servidor (recado 'pvp_saque')
  function chegou(e) {
    chegouAgora += e.itens || 0;
    const nomes = (e.lista || []).map(([id, n]) => (n > 1 ? n + '× ' : '') + (api.item(id)?.nome || id));
    if (nomes.length) api.msg('Você pegou ' + nomes.join(', ') + (e.perdidos ? ' (parte não coube na mochila)' : ''), 2.2);
  }

  // ---------------------------------------------------------------- sem servidor: a bolsa vive nas mensagens da sala
  function criarLocal({itens, x, z, nome}) {
    const it = R.limparItens(itens, id => !!api.item(id)); if (R.vazia(it)) return null;
    const chave = 'p' + api.EU.id + ':' + (++seq) + ':' + Date.now().toString(36);
    const b = por({chave, nome, x, z, mapa:api.mapa(), itens:it, resta:R.BOLSA.dura});
    api.avisar({t:'pb', k:chave, x:Math.round(x * 100), z:Math.round(z * 100), nm:nome, it:Object.entries(it), mp:api.mapa()});
    return b;
  }
  function receber(m) {
    if (m.t === 'pb') {
      if (m.s) { marcarLista(.4, 2.5); return true; }                 // com servidor: só o aviso para buscar a lista
      if (!ativo || api.servidor() || !m.k || bolsas.has(m.k)) return true;
      por({chave:String(m.k), nome:m.nm, x:(+m.x || 0) / 100, z:(+m.z || 0) / 100, mapa:m.mp, itens:m.it, resta:R.BOLSA.dura});
      return true;
    }
    if (m.t === 'pt') {
      const b = bolsas.get(m.k); if (!b || api.servidor()) return true;
      R.tirar(b.itens, String(m.id), m.n); if (R.vazia(b.itens) && !b.some) b.some = T() + (aberta === b ? 1.6 : .6);
      if (aberta === b) pintar(true);
      return true;
    }
    return false;
  }

  // ---------------------------------------------------------------- janela de saque
  // estado de um item da grade: 0 escondido, 1 sendo revistado, 2 revelado, 3 sendo pego, 4 já levaram
  function estadoItem(b, x) {
    if (x.pronto > b.revista + 1e-6) return b.grade.itens.find(i => i.pronto > b.revista + 1e-6) === x ? 1 : 0;
    if (!(b.itens[x.id] > 0)) return 4;
    return b.pegando.has(x.id) ? 3 : 2;
  }
  const prontos = b => b.grade ? b.grade.itens.filter(x => estadoItem(b, x) === 2) : [];
  function abrir(b) {
    if (!api.vivo() || b.some || !perto(b)) return;
    if (aberta && aberta !== b) fechar();
    b.grade ||= R.casas(b.itens, id => api.item(id)?.rar || 'comum', b.semente);
    aberta = b; jan.hidden = false; aviso.hidden = true; document.body.classList.add('rp-bolsa-aberta');
    $('rpBolsaNome').textContent = b.nome;
    $('rpBolsaGrade').style.setProperty('--col', R.BOLSA.colunas);
    $('rpBolsaGrade').innerHTML = Array.from({length:b.grade.total}, (_, k) => `<button type="button" class="rp-bolsa-casa" data-k="${k}" disabled></button>`).join('');
    b.pintado = {}; pintar(true);
    if (api.servidor()) listar();
  }
  function fechar() {
    if (!aberta) return;
    aberta = null; jan.hidden = true; document.body.classList.remove('rp-bolsa-aberta');
  }
  function pintar(forcar = false) {
    const b = aberta; if (!b) return;
    const casas = $('rpBolsaGrade').children;
    for (const x of b.grade.itens) {
      const e = estadoItem(b, x), n = b.itens[x.id] || 0, sinal = e + ':' + n;
      if (!forcar && b.pintado[x.casa] === sinal) continue;
      b.pintado[x.casa] = sinal;
      const c = casas[x.casa]; if (!c) continue;
      const it = api.item(x.id);
      c.className = 'rp-bolsa-casa ' + ['oculto', 'revistando', 'item', 'item pegando', 'levado'][e];
      c.disabled = e !== 2; c.style.setProperty('--rc', e >= 2 && e <= 3 ? api.cor(it?.rar) : 'transparent');
      if (e === 0) { c.innerHTML = '<i>?</i>'; c.title = 'Ainda não revistado'; }
      else if (e === 1) { c.innerHTML = '<i class="rp-bolsa-gira"></i>'; c.title = 'Revistando…'; }
      else if (e === 4) { c.innerHTML = ''; c.title = 'Já levaram'; }
      else { c.innerHTML = `${api.ic(it.ic)}<small>${esc(it.nome)}</small>${n > 1 ? `<em>${n}</em>` : ''}`; c.title = `${it.nome} · ${api.nomeRar(it.rar)}${n > 1 ? ' · ' + n : ''} (toque para pegar)`;
        if (b.pintado['n' + x.casa] !== 1) { b.pintado['n' + x.casa] = 1; c.classList.add('novo'); } }
    }
    const total = b.grade.itens.length, vistos = R.revelados(b.grade, b.revista), resta = R.totalItens(b.itens);
    $('rpBolsaTxt').textContent = !resta ? 'Bolsa vazia' : vistos < total ? `Revistando… ${vistos} de ${total}` : 'Revista completa';
    $('rpBolsaBarra').style.width = (b.grade.tempo ? Math.min(1, b.revista / b.grade.tempo) * 100 : 100) + '%';
    jan.classList.toggle('pronta', vistos >= total);
    $('rpBolsaTudo').disabled = !prontos(b).length;
    const v = api.vagas(); $('rpBolsaVagas').textContent = v > 0 ? `Mochila: ${v} ${v === 1 ? 'vaga' : 'vagas'}` : 'Mochila cheia';
    $('rpBolsaVagas').classList.toggle('cheia', v <= 0);
  }
  async function pegar(b, ids) {
    const lista = ids.filter(id => b.itens[id] > 0 && !b.pegando.has(id)); if (!lista.length || !api.vivo()) return;
    if (!api.servidor()) {
      let n = 0;
      for (const id of lista) {
        const q = b.itens[id];
        if (!api.cabe(id, q)) { api.msg('Mochila cheia', 1.6); break; }
        if (!api.pegarLocal(id, q)) break;
        R.tirar(b.itens, id, q); api.avisar({t:'pt', k:b.chave, id, n:q}); n += q;
      }
      if (n) api.msg(lista.length === 1 && n ? `Você pegou ${n > 1 ? n + '× ' : ''}${api.item(lista[0])?.nome || 'o item'}` : `Você pegou ${n} item(ns) da bolsa de ${b.nome}`, 2);
      if (R.vazia(b.itens) && !b.some) b.some = T() + 1.6;
      pintar(true); return;
    }
    for (const id of lista) b.pegando.add(id);
    pintar(); chegouAgora = 0;
    let res = [];
    try { res = await api.pedir(lista.map(id => ({b:b.sid, id, n:b.itens[id]}))); } catch (e) { res = []; }
    for (const id of lista) b.pegando.delete(id);
    const falha = res.find(r => r && !r.ok);
    if (falha) api.msg(falha.rede ? 'Sem conexão com o servidor: tente de novo' : falha.msg || 'Não deu para pegar', 2);
    else if (!res.length) api.msg('Sem resposta do servidor: tente de novo', 2);
    else if (!chegouAgora) api.msg('Outro caçador pegou antes', 1.8);
    if (aberta === b) pintar(true);
    marcarLista(.05);
  }

  // ---------------------------------------------------------------- laço
  function atualizar({ligado}) {
    const dt = Math.min(.5, Math.max(0, T() - tAntes)); tAntes = T();   // segundos desde a última chamada
    if (ligado !== ativo) { ativo = ligado; if (!ativo) limpar(); else { proxLista = 0; } }
    if (!ativo) { if (!aviso.hidden) aviso.hidden = true; return; }
    const t = T(), agoraMs = performance.now();
    if (api.servidor()) {
      if (agoraMs > proxLista) listar();
      else if (listasMarcadas.length && agoraMs > listasMarcadas[0]) { listasMarcadas.shift(); listar(); }
    }
    const cam = api.camera, w = innerWidth, h = innerHeight;
    for (const b of [...bolsas.values()]) {
      if ((b.some && t > b.some) || (!b.some && t > b.fim)) { tirarBolsa(b); continue; }
      if (b.mapa !== api.mapa()) { if (b.g) desmontar(b); continue; }
      if (!b.g) montar(b);
      const resta = Math.max(0, b.fim - t);
      b.anel.material.opacity = b.some ? Math.max(0, (b.some - t) / .6) * .6 : .45 + .25 * Math.sin(t * 4);
      b.anel.scale.setScalar(1 + .06 * Math.sin(t * 4));
      if (b.some) b.g.position.y = -Math.max(0, 1 - (b.some - t) / .6) * .5;
      tmp.set(b.x, 1.25, b.z).project(cam);
      const fora = tmp.z > 1 || Math.abs(tmp.x) > 1.1 || Math.abs(tmp.y) > 1.1 || !!b.some || !api.jogando();
      b.tag.hidden = fora;
      if (!fora) { b.tag.style.left = (tmp.x + 1) / 2 * w + 'px'; b.tag.style.top = (1 - tmp.y) / 2 * h + 'px';
        const txt = Math.floor(resta / 60) + ':' + String(Math.floor(resta % 60)).padStart(2, '0'); if (b.tag.lastChild.textContent !== txt) b.tag.lastChild.textContent = txt;
        b.tag.classList.toggle('perto', perto(b)); }
    }
    if (aberta) {
      const b = aberta;
      if (!api.vivo() || !bolsas.has(b.chave) || !perto(b, R.BOLSA.sair) || !api.jogando()) { fechar(); }
      else {
        if (b.revista < b.grade.tempo) b.revista = Math.min(b.grade.tempo, b.revista + dt);
        const resta = Math.max(0, b.fim - t); $('rpBolsaTempo').textContent = Math.floor(resta / 60) + ':' + String(Math.floor(resta % 60)).padStart(2, '0');
        pintar();
      }
    }
    const alvo = !aberta && api.vivo() && api.jogando() ? maisPerto() : null;
    aviso.hidden = !alvo;
    if (alvo && aviso.dataset.k !== alvo.chave) { aviso.dataset.k = alvo.chave; aviso.innerHTML = `<kbd>F</kbd> Revistar a bolsa de ${esc(alvo.nome)}`; }
  }

  return {
    atualizar, receber, criarLocal, doServidor, chegou, marcarLista, limpar, abrir, fechar,
    aberta: () => !!aberta,
    // para os testes
    _bolsas: bolsas, _estado: () => aberta ? {chave:aberta.chave, revista:aberta.revista, tempo:aberta.grade.tempo, itens:aberta.grade.itens.map(x => ({id:x.id, casa:x.casa, e:estadoItem(aberta, x), n:aberta.itens[x.id] || 0}))} : null,
  };
}
