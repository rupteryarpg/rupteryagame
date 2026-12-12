// Seleção de personagem no estilo do LoL: retratos numa coluna com rolagem do lado esquerdo, o escolhido aparece
// no pódio da praça (3D) e o painel da direita mostra as habilidades e o botão de entrar ou criar.
// Em cima ficam os seus personagens, do mais jogado para o menos; embaixo, todos os heróis, separados por classe,
// também com os que você mais usa primeiro. Os personagens continuam em 3 espaços (o servidor guarda 3 por conta).
import { PERSONAGENS, FUNCOES, lerPerfis, gravarPerfis, validarNick, nomeRepetido, chaveSave } from './personagens.js';
import { gameStorage } from '../online/account.js';
import { lerUso, registrarUso, ordenarPersonagens, ordenarHerois } from './uso.js';
import { criarPalcoPraca } from './lobby-praca.js';
import RETRATOS from '../dados/retratos.json';
import urlRetratos from '../retratos.webp';
import './lobby.css';
import './lobby-selecao.css';

const ESPACOS = 3;
// linhas do atlas de ícones das magias (public/magias-polygon.webp): uma por herói, uma coluna por habilidade
const ORDEM_MAGIAS = ['Mago', 'Cowboy', 'Monge', 'Guerreiro', 'Arqueira', 'Druida', 'Ninja'];
const safe = v => String(v ?? '').replace(/[&<>"']/g, s => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[s]));
const classe = nome => PERSONAGENS.find(c => c.nome === nome) || PERSONAGENS[0];
const retrato = nome => {
  const i = RETRATOS.idx['Retrato_' + nome];
  return i == null ? '' : `background-image:url(${urlRetratos});background-size:${RETRATOS.cols * 100}% 100%;background-position:${i / (RETRATOS.cols - 1) * 100}% 0`;
};
function nivelDe(slot, heroi) {
  try { const s = JSON.parse(gameStorage.getItem(chaveSave(slot)) || 'null'); return Number(s?.nivel?.[heroi]?.lv) || 1; } catch { return 1; }
}

export function criarLobby({getModelo, habilidades, descricoes, entrar, onFechar}) {
  const root = document.createElement('section');
  root.id = 'rpLobby'; root.className = 'rs';
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Rupterya: escolha de personagem');
  root.innerHTML = `
    <canvas class="rs-palco" id="rsPalco" aria-label="Praça de Rupterya com o personagem escolhido no pódio"></canvas>
    <div class="rs-veu" aria-hidden="true"></div>
    <header class="rs-topo"><div class="rs-marca"><i aria-hidden="true">R</i> RUPTERYA</div></header>
    <aside class="rs-lista" aria-label="Personagens e heróis">
      <div class="rs-secao"><h2>Seus personagens</h2><span id="rsContagem"></span></div>
      <div class="rs-meus" id="rsMeus" role="listbox" aria-label="Seus personagens"></div>
      <div class="rs-secao"><h2>Heróis</h2><span id="rsHeroisN"></span></div>
      <nav class="rs-filtros" id="rpFiltros" aria-label="Separar por classe"></nav>
      <div class="rs-herois" id="rpClasses" role="listbox" aria-label="Heróis"></div>
    </aside>
    <div class="rs-placa" id="rsPlaca" aria-live="polite"><strong></strong><small></small></div>
    <aside class="rs-painel" id="rsPainel" aria-label="Personagem escolhido">
      <div class="rs-kicker" id="rpEtapa"></div>
      <h1 id="rpHeroiNome"></h1>
      <div class="rs-funcao" id="rpFuncao"></div>
      <p class="rs-desc" id="rpDescricao"></p>
      <div class="rs-titulo-habs">Habilidades <span>Q · W · E · R</span></div>
      <div class="rs-habs" id="rsHabs"></div>
      <div class="rs-form" id="rsForm">
        <div id="rsNovo"><label for="rpNick">Nome do personagem <span>2 a 16 caracteres</span></label>
          <input id="rpNick" type="text" maxlength="16" spellcheck="false" autocomplete="off" placeholder="Como será conhecido?"></div>
        <p class="rs-erro" id="rpErro" role="status"></p>
        <button type="button" id="rpEntrar" class="rs-prim"></button>
        <p class="rs-nota" id="rsNota"></p>
        <button type="button" class="rs-excluir" id="rsExcluir" hidden>Excluir personagem</button>
      </div>
    </aside>`;
  document.body.appendChild(root);
  const $ = s => root.querySelector(s);

  let perfis = lerPerfis(), uso = lerUso(gameStorage), filtro = 'Todas', aberto = false, esperando = false;
  // escolha: {tipo:'meu', slot} ou {tipo:'novo', heroi}
  let escolha = null, quadroId = 0, ultimo = 0;
  const palco = criarPalcoPraca($('#rsPalco'), {getModelo});
  if (!palco) root.classList.add('rs-sem-3d');

  const livres = () => perfis.map((p, i) => p ? -1 : i).filter(i => i >= 0);
  const heroiEscolhido = () => escolha?.tipo === 'meu' ? perfis[escolha.slot]?.heroi : escolha?.heroi;

  function listaMeus() {
    const ordem = ordenarPersonagens(perfis, uso), maisJogado = ordem.length && (uso.slots[ordem[0]]?.n || 0) > 0 ? ordem[0] : -1;
    const cartas = ordem.map(i => {
      const p = perfis[i], c = classe(p.heroi), on = escolha?.tipo === 'meu' && escolha.slot === i;
      return `<button type="button" role="option" aria-selected="${on}" class="rs-meu${on ? ' on' : ''}" data-slot="${i}" style="--cor:${c.cor}">
        <span class="rs-ret" style="${retrato(p.heroi)}"></span><span class="rs-txt"><strong>${safe(p.nome)}</strong><small>${safe(p.heroi)} · Nível ${nivelDe(i, p.heroi)}</small></span>
        ${i === maisJogado ? '<em class="rs-tag">Mais jogado</em>' : ''}</button>`;
    });
    const vagas = livres().length;
    if (vagas) cartas.push(`<button type="button" class="rs-meu rs-vaga${escolha?.tipo === 'novo' ? ' on' : ''}" data-criar="1"><span class="rs-ret rs-mais" aria-hidden="true">+</span>
      <span class="rs-txt"><strong>Criar personagem</strong><small>${vagas} ${vagas > 1 ? 'espaços livres' : 'espaço livre'}</small></span></button>`);
    $('#rsMeus').innerHTML = cartas.join('');
    $('#rsContagem').textContent = `${ESPACOS - vagas} / ${ESPACOS}`;
    $('#rsMeus').querySelectorAll('[data-slot]').forEach(b => b.addEventListener('click', () => escolher({tipo:'meu', slot:Number(b.dataset.slot)})));
    $('#rsMeus').querySelector('[data-criar]')?.addEventListener('click', () => escolher({tipo:'novo', heroi:escolha?.tipo === 'novo' ? escolha.heroi : ordenarHerois(PERSONAGENS, uso, perfis)[0].nome}));
  }
  function listaHerois() {
    $('#rpFiltros').innerHTML = FUNCOES.map(f => `<button type="button" class="${f.nome === filtro ? 'on' : ''}" data-filtro="${safe(f.nome)}" title="${safe(f.desc)}">${safe(f.nome)}</button>`).join('');
    $('#rpFiltros').querySelectorAll('[data-filtro]').forEach(b => b.addEventListener('click', () => { filtro = b.dataset.filtro; listaHerois(); }));
    const herois = ordenarHerois(PERSONAGENS, uso, perfis).filter(c => filtro === 'Todas' || c.funcao === filtro);
    $('#rpClasses').innerHTML = herois.map(c => {
      const on = heroiEscolhido() === c.nome && escolha?.tipo === 'novo', meus = perfis.filter(p => p?.heroi === c.nome).length;
      return `<button type="button" role="option" aria-selected="${on}" data-heroi="${safe(c.nome)}" class="rs-heroi${on ? ' on' : ''}" style="--cor:${c.cor}" title="${safe(c.titulo)}">
        <span class="rs-ret" style="${retrato(c.nome)}"></span><strong>${safe(c.nome)}</strong><small>${safe(c.funcao)}</small>${meus ? `<em class="rs-tem" title="Você tem ${meus}">${meus}</em>` : ''}</button>`;
    }).join('') || '<p class="rs-vazio">Nenhum herói nesta classe.</p>';
    $('#rsHeroisN').textContent = `${PERSONAGENS.length} heróis`;
    $('#rpClasses').querySelectorAll('[data-heroi]').forEach(b => b.addEventListener('click', () => escolher({tipo:'novo', heroi:b.dataset.heroi})));
  }
  function painel() {
    const nome = heroiEscolhido(); if (!nome) return;
    const c = classe(nome), meu = escolha.tipo === 'meu', p = meu ? perfis[escolha.slot] : null, vagas = livres().length;
    $('#rpEtapa').textContent = meu ? 'Seu personagem' : 'Novo personagem';
    $('#rpHeroiNome').textContent = meu ? p.nome : nome; $('#rpHeroiNome').style.color = c.cor;
    $('#rpFuncao').textContent = meu ? `${nome} · ${c.funcao} · Nível ${nivelDe(escolha.slot, nome)}` : `${c.titulo} · ${c.funcao}`;
    $('#rpDescricao').textContent = c.descricao;
    const linha = ORDEM_MAGIAS.indexOf(nome);
    $('#rsHabs').innerHTML = (habilidades[nome] || []).map((h, i) => `<article class="rs-hab"><span class="rs-ico" style="${linha < 0 ? '' : `background-position:${i / 3 * 100}% ${linha / 6 * 100}%`}"><b>${'QWER'[i]}</b></span><div><b>${safe(h.nome)}</b><p>${safe(descricoes[nome]?.[i] || '')}</p></div><small>${h.cd || 0}s</small></article>`).join('');
    $('#rsNovo').hidden = meu; $('#rsExcluir').hidden = !meu; $('#rpErro').textContent = '';
    const bt = $('#rpEntrar');
    if (meu) { bt.innerHTML = 'Entrar no mundo <span aria-hidden="true">→</span>'; bt.disabled = false; $('#rsNota').textContent = ''; }
    else {
      bt.innerHTML = 'Criar personagem <span aria-hidden="true">→</span>'; bt.disabled = !vagas;
      $('#rsNota').textContent = vagas ? 'Começa no nível 1, apenas com a arma comum.' : `Seus ${ESPACOS} espaços estão ocupados. Exclua um personagem para criar outro.`;
      $('#rpNick').disabled = !vagas;
    }
    const placa = $('#rsPlaca');
    placa.querySelector('strong').textContent = meu ? p.nome : nome;
    placa.querySelector('small').textContent = meu ? `${nome} · Nível ${nivelDe(escolha.slot, nome)}` : c.funcao;
    placa.style.setProperty('--cor', c.cor);
  }
  function escolher(e) {
    if (esperando) return;
    if (e.tipo === 'meu' && !perfis[e.slot]) return;
    const trocouTipo = escolha?.tipo !== e.tipo;
    escolha = e; listaMeus(); listaHerois(); painel();
    palco?.mostrar(heroiEscolhido());
    if (e.tipo === 'novo' && trocouTipo && matchMedia('(pointer:fine)').matches && livres().length) $('#rpNick').focus({preventScroll:true});
  }
  function inicial() {
    const ordem = ordenarPersonagens(perfis, uso);
    escolher(ordem.length ? {tipo:'meu', slot:ordem[0]} : {tipo:'novo', heroi:ordenarHerois(PERSONAGENS, uso, perfis)[0].nome});
  }

  $('#rpEntrar').addEventListener('click', async () => {
    if (esperando || !escolha) return;
    let slot, p, novo = escolha.tipo === 'novo';
    if (novo) {
      const vagas = livres(); if (!vagas.length) return;
      const ok = validarNick($('#rpNick').value);
      if (!ok.ok) { $('#rpErro').textContent = ok.erro; $('#rpNick').focus(); return; }
      if (nomeRepetido(perfis, ok.nome)) { $('#rpErro').textContent = 'Você já tem um personagem com esse nome.'; return; }
      slot = vagas[0]; p = {nome:ok.nome, heroi:escolha.heroi, funcao:classe(escolha.heroi).funcao, criadoEm:Date.now()};
    } else { slot = escolha.slot; p = perfis[slot]; }
    esperando = true; const bt = $('#rpEntrar'); bt.disabled = true; bt.textContent = 'Abrindo os portais...';
    try {
      await entrar(slot, p, novo);
      if (novo) { perfis[slot] = p; gravarPerfis(perfis); }
      uso = registrarUso(gameStorage, slot, p.heroi);
      fechar();
    } catch (erro) {
      console.error('Falha ao entrar com o personagem', erro);
      $('#rpErro').textContent = 'Não foi possível abrir o personagem. Tente novamente.';
      bt.disabled = false; bt.innerHTML = (novo ? 'Criar personagem' : 'Entrar no mundo') + ' <span aria-hidden="true">→</span>';
    } finally { esperando = false; }
  });
  $('#rsExcluir').addEventListener('click', async () => {
    if (esperando || escolha?.tipo !== 'meu') return;
    const slot = escolha.slot, p = perfis[slot]; if (!p) return;
    if (!window.confirm(`Excluir ${p.nome} e todo o progresso deste personagem?`)) return;
    const bt = $('#rsExcluir'); bt.disabled = true; bt.textContent = 'Excluindo…';
    try {
      if (window.rpExcluirPersonagem) await window.rpExcluirPersonagem(slot);
      else { perfis[slot] = null; gravarPerfis(perfis); gameStorage.removeItem(chaveSave(slot)); }
      location.reload();
    } catch (erro) {
      console.error('Excluir personagem:', erro); bt.disabled = false; bt.textContent = 'Excluir personagem';
      window.alert('Não foi possível excluir agora. Tente novamente.');
    }
  });

  // girar o herói arrastando no palco
  let arrasto = null;
  $('#rsPalco').addEventListener('pointerdown', e => { arrasto = {x:e.clientX, t:performance.now(), v:0}; $('#rsPalco').setPointerCapture(e.pointerId); });
  $('#rsPalco').addEventListener('pointermove', e => {
    if (!arrasto) return; const dx = e.clientX - arrasto.x, agora = performance.now();
    arrasto.v = dx / Math.max(1, agora - arrasto.t) * 1000; arrasto.x = e.clientX; arrasto.t = agora; palco?.girar(dx);
  });
  const soltar = () => { if (arrasto) palco?.soltar(arrasto.v); arrasto = null; };
  $('#rsPalco').addEventListener('pointerup', soltar); $('#rsPalco').addEventListener('pointercancel', soltar);

  function quadro(t) {
    if (!aberto) return;
    quadroId = requestAnimationFrame(quadro);
    const dt = Math.min(.05, Math.max(0, (t - ultimo) / 1000 || 0)); ultimo = t;
    palco?.quadro(dt);
  }
  function abrir() {
    if (aberto) return;
    perfis = lerPerfis(); uso = lerUso(gameStorage); aberto = true; root.hidden = false; filtro = 'Todas';
    inicial();
    ultimo = performance.now(); cancelAnimationFrame(quadroId); quadroId = requestAnimationFrame(quadro);
  }
  function fechar() { aberto = false; root.hidden = true; cancelAnimationFrame(quadroId); onFechar?.(); }
  document.addEventListener('keydown', e => {
    if (!aberto) return;
    if (e.key === 'Enter' && e.target.id === 'rpNick') { e.preventDefault(); e.stopImmediatePropagation(); $('#rpEntrar').click(); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (!['Tab', 'Shift'].includes(e.key)) e.stopImmediatePropagation(); // o jogo atrás não recebe as teclas
  }, true);
  root.hidden = true;
  // o mesmo jeito de escolher do lobby antigo, para quem chama de fora (testes e atalhos)
  const selecionar = slot => { if (perfis[slot]) escolher({tipo:'meu', slot}); else escolher({tipo:'novo', heroi:heroiEscolhido() || 'Mago'}); };
  return {abrir, fechar, visivel:() => aberto, perfis:() => perfis, selecionar};
}
