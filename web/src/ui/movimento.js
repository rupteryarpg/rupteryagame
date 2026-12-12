// Escolha do modo de movimento (mouse ou W A S D) no painel Teclas, e a janela "Configurar teclas", onde o jogador troca a
// tecla de cada ação. Tudo fica guardado neste aparelho. As regras ficam em movimento-regras.js e teclas-regras.js.
import './movimento.css';
import { CHAVE_MOVIMENTO, MODOS, lerModo, lerTeclas, rotuloHab, direcaoTeclas, ehMovimento, ajudaControles, armazenamentoPadrao } from './movimento-regras.js';
import { CHAVE_TECLAS, ACOES, teclasDoModo, acoesDaTecla, definirTecla, restaurarModo, trocado, nomeTecla, RESERVADAS } from './teclas-regras.js';

export function criarMovimento({armazenamento = armazenamentoPadrao(), aoMudar = () => {}, nomesHab = () => null} = {}) {
  let modo = lerModo(armazenamento), custom = lerTeclas(armazenamento), mapa = teclasDoModo(modo, custom), layout = null;
  try { navigator.keyboard?.getLayoutMap?.().then(m => { layout = m; avisar('layout'); }).catch(() => {}); } catch { /* navegador sem o mapa do teclado */ }
  const guardar = (k, v) => { try { armazenamento?.setItem(k, v); } catch { /* sem armazenamento: vale só nesta aba */ } };
  const rot = i => rotuloHab(i, mapa, layout);
  const nome = c => nomeTecla(c, layout);
  function publicar() {
    try {
      window.rpTeclasHab = [0, 1, 2, 3].map(rot);
      window.rpTeclaAcao = (code, acao) => acoesDaTecla(mapa, code).includes(acao);   // para as partes do jogo fora do main.js
      window.rpTeclaDeMovimento = code => ehMovimento(mapa, code);
      window.rpTeclaNome = acao => { const t = mapa[acao] || []; return nome(t[0] || t[1] || ''); };   // rótulo da tecla de uma ação (botão Auto da barra)
      document.body?.setAttribute('data-movimento', modo);
    } catch { /* sem tela */ }
  }
  function avisar(motivo) { publicar(); marcar(); if (janela && !janela.hidden) desenharJanela(); aoMudar(modo, motivo); }
  function marcar() {
    for (const b of document.querySelectorAll('#rpMovimento [data-mov]')) {
      const on = b.dataset.mov === modo; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on));
    }
    const tag = document.getElementById('rpMovTag'); if (tag) tag.textContent = modo === 'wasd' ? 'WASD' : 'Mouse';
  }
  function definir(m) {
    if (!MODOS.includes(m) || m === modo) { marcar(); return; }
    modo = m; mapa = teclasDoModo(modo, custom); guardar(CHAVE_MOVIMENTO, modo); avisar('modo');
  }
  const devolverTeclado = () => document.getElementById('c')?.focus?.();   // senão o Espaço apertaria o botão

  // ---------------------------------------------------------------- janela "Configurar teclas"
  let janela = null, ouvindo = null, aviso = '';
  function abrirJanela() {
    if (!janela) {
      janela = document.createElement('div'); janela.id = 'rpTeclasCfg'; janela.hidden = true;
      janela.setAttribute('role', 'dialog'); janela.setAttribute('aria-modal', 'true'); janela.setAttribute('aria-labelledby', 'rpTeclasTitulo');
      janela.addEventListener('pointerdown', e => { if (e.target === janela) fecharJanela(); });
      janela.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.fechar !== undefined) fecharJanela();
        else if (b.dataset.restaurar !== undefined) { custom = restaurarModo(custom, modo); salvarTeclas(); aviso = 'Teclas de fábrica de volta.'; avisar('teclas'); }
        else if (b.dataset.cfgMov) definir(b.dataset.cfgMov);
        else if (b.dataset.acao) { ouvindo = {acao:b.dataset.acao, slot:+b.dataset.slot}; aviso = ''; desenharJanela(); }
      });
      document.body.append(janela);
    }
    ouvindo = null; aviso = ''; janela.hidden = false; desenharJanela();
    janela.querySelector('[data-fechar]')?.focus();
  }
  function fecharJanela() { if (!janela) return; janela.hidden = true; ouvindo = null; devolverTeclado(); }
  function salvarTeclas() { guardar(CHAVE_TECLAS, JSON.stringify(custom)); mapa = teclasDoModo(modo, custom); }
  function trocar(acao, slot, code) {
    const r = definirTecla(custom, modo, acao, slot, code);
    ouvindo = null;
    if (!r.ok) { aviso = 'Essa tecla não pode ser usada.'; desenharJanela(); return; }
    custom = r.custom; salvarTeclas();
    const nomeAcao = id => rotuloAcao(ACOES.find(a => a.id === id));
    aviso = code ? `${nome(code)} agora é ${nomeAcao(acao)}.` + (r.saiu.length ? ` Saiu de: ${r.saiu.map(nomeAcao).join(', ')}.` : '') : `${nomeAcao(acao)} ficou sem essa tecla.`;
    avisar('teclas');
  }
  function rotuloAcao(a) {
    const nomes = nomesHab(), i = a.id.startsWith('hab') ? +a.id.slice(3) - 1 : -1;
    return i >= 0 && nomes?.[i] ? `${a.nome} (${nomes[i]})` : a.nome;
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
  function desenharJanela() {
    if (!janela) return;
    let html = `<div class="rp-tc-caixa"><header><h2 id="rpTeclasTitulo">Configurar teclas</h2><button type="button" data-fechar aria-label="Fechar">✕</button></header>`
      + `<div class="rp-tc-modo" role="radiogroup" aria-label="Andar com"><span>Andar com</span>`
      + MODOS.map(m => `<button type="button" role="radio" data-cfg-mov="${m}" class="${m === modo ? 'on' : ''}" aria-checked="${m === modo}">${m === 'wasd' ? 'WASD' : 'Mouse'}</button>`).join('')
      + `<small>Cada modo guarda as suas teclas.</small></div>`
      + `<div class="rp-tc-lista"><div class="rp-tc-cab"><span>Ação</span><span>Principal</span><span>Alternativa</span></div>`;
    let grupo = '';
    for (const a of ACOES) {
      if (a.grupo !== grupo) { grupo = a.grupo; html += `<h3>${esc(grupo)}${grupo === 'Movimento' ? ' <small>(as setas sempre andam)</small>' : ''}</h3>`; }
      html += `<div class="rp-tc-linha"><span>${esc(rotuloAcao(a))}</span>` + [0, 1].map(slot => {
        const c = mapa[a.id][slot], esp = ouvindo && ouvindo.acao === a.id && ouvindo.slot === slot;
        return `<button type="button" class="rp-tc-tecla${esp ? ' ouvindo' : ''}${c ? '' : ' vazia'}" data-acao="${a.id}" data-slot="${slot}" aria-label="${esc(a.nome)}, tecla ${slot ? 'alternativa' : 'principal'}: ${esc(c ? nome(c) : 'nenhuma')}">${esp ? 'Aperte…' : esc(c ? nome(c) : '—')}</button>`;
      }).join('') + '</div>';
    }
    html += `</div><p class="rp-tc-ajuda" aria-live="polite">${esc(aviso || (ouvindo ? 'Aperte a tecla nova. Esc cancela; Backspace deixa sem tecla.' : 'Clique numa tecla para trocar.'))}</p>`
      + `<footer><button type="button" data-restaurar ${trocado(custom, modo) ? '' : 'disabled'}>Restaurar teclas de fábrica deste modo</button><button type="button" data-fechar class="prim">Pronto</button></footer></div>`;
    janela.innerHTML = html;
    if (ouvindo) janela.querySelector('.rp-tc-tecla.ouvindo')?.focus();
  }

  // com a janela aberta o jogo não recebe as teclas; esperando uma tecla, a próxima vai para a ação escolhida. Fica
  // registrado já ao criar (antes do Ajustar HUD e dos outros painéis), para a janela ouvir o teclado primeiro.
  addEventListener('keydown', e => {
    if (!janela || janela.hidden) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat) return;
    if (!ouvindo) { if (e.code === 'Escape') fecharJanela(); return; }
    const {acao, slot} = ouvindo;
    if (e.code === 'Escape') { ouvindo = null; aviso = ''; desenharJanela(); return; }
    if (e.code === 'Backspace' || e.code === 'Delete') { trocar(acao, slot, ''); return; }
    if (RESERVADAS.has(e.code)) { aviso = `${nome(e.code)} fica com o jogo (Esc, Tab, setas, Shift, F5, F7, F8, F9, F11 e F12).`; desenharJanela(); return; }
    trocar(acao, slot, e.code);
  }, true);

  // ---------------------------------------------------------------- painel Teclas (fora do #help, que é reescrito)
  function montarPainel() {
    const box = document.getElementById('teclas');
    if (!box || document.getElementById('rpMovimento')) return;
    const sum = box.querySelector('summary');
    if (sum && !document.getElementById('rpMovTag')) { const tag = document.createElement('small'); tag.id = 'rpMovTag'; sum.append(' ', tag); }
    const linha = document.createElement('div');
    linha.id = 'rpMovimento'; linha.setAttribute('role', 'radiogroup'); linha.setAttribute('aria-label', 'Andar com');
    linha.innerHTML = '<span>Andar com</span><button type="button" role="radio" data-mov="mouse" title="Clique direito anda e ataca">Mouse</button>'
      + '<button type="button" role="radio" data-mov="wasd" title="W A S D andam">WASD</button>'
      + '<button type="button" id="rpTeclasBtn" title="Trocar a tecla de cada ação">Configurar teclas</button>';
    linha.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      e.preventDefault(); b.blur();
      if (b.dataset.mov) { definir(b.dataset.mov); devolverTeclado(); } else if (b.id === 'rpTeclasBtn') abrirJanela();
    });
    (sum ? sum.after(linha) : box.prepend(linha));
    marcar();
  }
  publicar();
  return {
    modo:() => modo, wasd:() => modo === 'wasd', rotulo:rot, montarPainel, definir, abrirJanela, fecharJanela,
    janelaAberta:() => !!janela && !janela.hidden,
    acoes:code => acoesDaTecla(mapa, code), direcao:teclas => direcaoTeclas(teclas, mapa),
    ajuda:nomes => ajudaControles(modo, nomes, mapa, layout),
  };
}
