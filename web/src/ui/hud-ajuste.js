// HUD ajustável: o jogador arrasta cada painel para onde quiser, muda o tamanho puxando o canto e trava com o cadeado.
// Abre pelo botão "Ajustar HUD" (embaixo, ao lado de Teclas) ou pela tecla F7. Fica guardado neste aparelho, porque cada tela
// tem um tamanho. Painel travado não mexe nem no modo de ajuste; "Travar tudo" trava todos de uma vez.
import './hud-ajuste.css';

import { PAINEIS_HUD, ESCALA_HUD, CHAVE_HUD, normalizarHud, limitarDeslocamento } from './hud-layout.js';
export { PAINEIS_HUD, ESCALA_HUD, CHAVE_HUD, normalizarHud, limitarDeslocamento };
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

export function criarHudAjuste({armazenamento = (() => { try { return window.localStorage; } catch { return null; } })()} = {}) {
  let estado = {paineis:{}};
  try { estado = normalizarHud(JSON.parse(armazenamento?.getItem(CHAVE_HUD) || 'null')); } catch { estado = {paineis:{}}; }
  const salvar = () => { try { armazenamento?.setItem(CHAVE_HUD, JSON.stringify(estado)); } catch { /* sem armazenamento: vale só nesta aba */ } };
  const de = id => (estado.paineis[id] ||= {x:0, y:0, s:1, lock:false});
  let editando = false, veu = null, barra = null, molduras = new Map(), quadro = 0;

  // retângulo do painel sem o deslocamento e sem a escala do jogador (o "lugar de fábrica")
  function retBase(el, p) {
    const r = el.getBoundingClientRect(), s = p.s || 1;
    const cx = r.left + r.width / 2 - p.x, cy = r.top + r.height / 2 - p.y, w = r.width / s, h = r.height / s;
    return {left:cx - w / 2, right:cx + w / 2, top:cy - h / 2, bottom:cy + h / 2, width:w, height:h};
  }
  function aplicar(el, p) {
    const t = p.x || p.y ? `${p.x}px ${p.y}px` : '', s = p.s && p.s !== 1 ? String(Math.round(p.s * 100) / 100) : '';
    if (el.style.translate !== t) el.style.translate = t;
    if (el.style.scale !== s) el.style.scale = s;
  }
  function aplicarTodos() {
    for (const {id} of PAINEIS_HUD) {
      const el = document.getElementById(id), p = estado.paineis[id];
      if (el && p) aplicar(el, p); else if (el && (el.style.translate || el.style.scale)) { el.style.translate = ''; el.style.scale = ''; }
    }
  }
  // depois de mudar o tamanho da janela, nenhum painel fica perdido fora da tela
  function reenquadrar() {
    let mudou = false;
    for (const {id} of PAINEIS_HUD) {
      const el = document.getElementById(id), p = estado.paineis[id];
      if (!el || !p || el.offsetParent === null && getComputedStyle(el).position !== 'fixed') continue;
      const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
      const q = limitarDeslocamento(retBase(el, p), p.x, p.y, innerWidth, innerHeight);
      if (q.x !== p.x || q.y !== p.y) { p.x = q.x; p.y = q.y; aplicar(el, p); mudou = true; }
    }
    if (mudou) salvar();
  }

  // ------------------------------------------------------------ modo de ajuste
  const visivel = el => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4; };
  function montarBarra() {
    barra = document.createElement('div'); barra.id = 'rpHudBarra'; barra.setAttribute('role', 'toolbar'); barra.setAttribute('aria-label', 'Ajustar HUD');
    barra.innerHTML = '<b>Ajustar HUD</b><span>Arraste para mover · puxe o canto ◢ para mudar o tamanho · 🔒 trava</span>'
      + '<button type="button" data-acao="travar"></button><button type="button" data-acao="padrao">Restaurar padrão</button>'
      + '<button type="button" data-acao="pronto" class="prim">Pronto</button>';
    barra.addEventListener('click', e => {
      const a = e.target.closest('button')?.dataset.acao; if (!a) return;
      if (a === 'pronto') fechar();
      else if (a === 'padrao') { estado = {paineis:{}}; salvar(); aplicarTodos(); }
      else if (a === 'travar') { const todos = !tudoTravado(); for (const {id} of PAINEIS_HUD) if (document.getElementById(id)) de(id).lock = todos; salvar(); }
      atualizarBarra();
    });
    document.body.appendChild(barra); atualizarBarra();
  }
  const tudoTravado = () => PAINEIS_HUD.every(({id}) => !document.getElementById(id) || estado.paineis[id]?.lock);
  function atualizarBarra() { if (barra) barra.querySelector('[data-acao="travar"]').textContent = tudoTravado() ? '🔓 Destravar tudo' : '🔒 Travar tudo'; }

  function moldura(id, nome) {
    const m = document.createElement('div'); m.className = 'rp-hud-moldura'; m.dataset.id = id;
    m.innerHTML = `<span class="rp-hud-nome">${nome} <small></small></span><button type="button" class="rp-hud-cadeado" aria-label="Travar ${nome}"></button><i class="rp-hud-canto" aria-hidden="true"></i>`;
    m.querySelector('.rp-hud-cadeado').addEventListener('click', e => { e.stopPropagation(); const p = de(id); p.lock = !p.lock; salvar(); atualizarBarra(); });
    m.addEventListener('pointerdown', e => arrastar(e, id, m, e.target.classList.contains('rp-hud-canto')));
    segurar(m); document.body.appendChild(m); return m;
  }
  function arrastar(e, id, m, redimensionar) {
    if (e.button !== 0 || e.target.closest('.rp-hud-cadeado')) return;
    const el = document.getElementById(id), p = de(id); if (!el || p.lock) return;
    e.preventDefault(); m.setPointerCapture(e.pointerId); m.classList.add('ativa');
    const x0 = e.clientX, y0 = e.clientY, px = p.x, py = p.y, s0 = p.s || 1, base = retBase(el, p);
    const mover = ev => {
      if (redimensionar) {
        const largura = base.width * s0 + (ev.clientX - x0) + (ev.clientY - y0) * base.width / Math.max(1, base.height);
        p.s = Math.round(limitar(largura / base.width, ESCALA_HUD.min, ESCALA_HUD.max) * 100) / 100;
      } else Object.assign(p, limitarDeslocamento(base, px + ev.clientX - x0, py + ev.clientY - y0, innerWidth, innerHeight));
      aplicar(el, p);
    };
    const soltar = () => { m.removeEventListener('pointermove', mover); m.removeEventListener('pointerup', soltar); m.removeEventListener('pointercancel', soltar); m.classList.remove('ativa'); reenquadrar(); salvar(); };
    m.addEventListener('pointermove', mover); m.addEventListener('pointerup', soltar); m.addEventListener('pointercancel', soltar);
  }
  function desenhar() {
    if (!editando) return;
    for (const {id, nome} of PAINEIS_HUD) {
      const el = document.getElementById(id); let m = molduras.get(id);
      if (!el || !visivel(el)) { if (m) m.hidden = true; continue; }
      if (!m) { m = moldura(id, nome); molduras.set(id, m); }
      const r = el.getBoundingClientRect(), p = de(id);
      m.hidden = false; m.style.left = r.left + 'px'; m.style.top = r.top + 'px'; m.style.width = r.width + 'px'; m.style.height = r.height + 'px';
      m.classList.toggle('travada', !!p.lock);
      m.querySelector('.rp-hud-cadeado').textContent = p.lock ? '🔒' : '🔓';
      m.querySelector('small').textContent = Math.round((p.s || 1) * 100) + '%';
    }
    quadro = requestAnimationFrame(desenhar);
  }
  // F7 abre e fecha; enquanto o HUD está sendo ajustado as teclas do jogo ficam paradas (Esc fecha)
  function teclas(e) {
    if (editando) {
      if (e.code === 'Escape' || (e.code === 'F7' && !e.repeat)) { e.preventDefault(); fechar(); }
      e.stopImmediatePropagation(); return;
    }
    if (e.code === 'F7' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); abrir(); }
  }
  // o clique no véu e nas molduras não chega ao mapa (não anda, não ataca)
  const segurar = alvo => { for (const t of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'contextmenu', 'wheel', 'dblclick'])
    alvo.addEventListener(t, e => { e.stopPropagation(); if (t === 'contextmenu') e.preventDefault(); }); };
  function abrir() {
    if (editando) return;
    editando = true; document.body.classList.add('rp-hud-editando');
    veu = document.createElement('div'); veu.id = 'rpHudVeu'; segurar(veu);
    document.body.appendChild(veu); montarBarra(); segurar(barra); desenhar();
  }
  function fechar() {
    if (!editando) return;
    editando = false; cancelAnimationFrame(quadro); document.body.classList.remove('rp-hud-editando');
    veu?.remove(); barra?.remove(); veu = barra = null;
    for (const m of molduras.values()) m.remove(); molduras = new Map();
    salvar(); document.getElementById('c')?.focus?.();
  }

  // ------------------------------------------------------------ ligação com a página
  function iniciar() {
    addEventListener('keydown', teclas, true);
    addEventListener('resize', () => { aplicarTodos(); reenquadrar(); });
    // painéis que aparecem depois (analisador, vida do chefe, selo do salvamento) recebem o lugar guardado
    setInterval(aplicarTodos, 700);
    aplicarTodos();
    // botão pequeno no canto de baixo, ao lado de Teclas (não aumenta o quadro de Controles)
    const b = document.createElement('button'); b.type = 'button'; b.id = 'rpHudBtn'; b.innerHTML = 'Ajustar HUD <kbd>F7</kbd>';
    b.title = 'Mover, mudar o tamanho e travar os painéis da tela'; b.addEventListener('click', abrir);
    document.body.appendChild(b);
  }
  return {iniciar, abrir, fechar, editando:() => editando, estado:() => estado, aplicarTodos};
}
