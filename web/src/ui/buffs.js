// Sinais de efeito: a fileira de quadradinhos em cima da barra de habilidades (no toque, em cima dos botões). Cada
// efeito ativo do herói vira um sinal só com o ícone: borda dourada = bom, vermelha = ruim, a sombra que gira e o
// número pequeno mostram o tempo que falta. Passar o mouse (ou tocar) mostra o nome e o que o efeito faz.
// sinais() é a regra (o que está ativo e o que dizer); criarFileira() desenha. Usado pelo patch-bordas.cjs.
const ORDEM_HEROIS = ['Mago', 'Cowboy', 'Monge', 'Guerreiro', 'Arqueira', 'Druida', 'Ninja'];
// o efeito de habilidade de cada herói (a classe que o jogo já usava na barrinha antiga) -> de quem é e qual habilidade
const HAB_DO_EFEITO = {ouro:['Monge', 3], '':['Mago', 2], provoca:['Guerreiro', 1], cura:['Druida', 2], veneno:['Ninja', 2]};
const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export const tempoCurto = s => { s = Math.max(0, Math.ceil(s)); return s >= 60 ? Math.floor(s / 60) + 'm' : String(s); };
export const tempoLongo = s => s >= 60 ? mmss(s) + ' min' : Math.max(0, Math.ceil(s)) + ' s';

// e = {T (relógio do jogo, s), agora (ms), vivo, buffHeroi:{fim, dur, txt, cls}|null, semResist, atordoadoAte, feridas,
//      protegidoAte, efeitos:{id: fim em ms}, itens, fmtSt(k, v), nomeHab(heroi, i)}
export function sinais(e) {
  const out = [], T = e.T || 0;
  if (!e.vivo) return out;
  const b = e.buffHeroi;
  if (b && b.fim > T) {
    const [h, i] = HAB_DO_EFEITO[b.cls || ''] || HAB_DO_EFEITO[''];
    out.push({id:'hab', tipo:'bom', icone:{k:'hab', h, i}, nome:e.nomeHab?.(h, i) || b.txt, linhas:[b.txt], resta:b.fim - T, dur:b.dur || b.fim - T});
  }
  if (e.protegidoAte > T) out.push({id:'protecao', tipo:'bom', icone:{k:'svg', n:'protecao'}, nome:'Proteção de chegada', linhas:['Outros caçadores ainda não podem ferir você.', 'Acaba se você atacar alguém.'], resta:e.protegidoAte - T, dur:e.protegidoDur || e.protegidoAte - T});
  for (const [id, fim] of Object.entries(e.efeitos || {})) {
    const it = e.itens?.[id], u = it?.usar; if (!u?.efeito || !(fim > e.agora)) continue;
    out.push({id:'el_' + id, tipo:'bom', icone:{k:'item', ic:it.ic}, nome:it.nome, linhas:Object.entries(u.efeito).map(([k, v]) => e.fmtSt ? e.fmtSt(k, v) : k + ' ' + v), resta:(fim - e.agora) / 1000, dur:u.dura});
  }
  if (e.semResist > T) out.push({id:'maldicao', tipo:'ruim', icone:{k:'svg', n:'maldicao'}, nome:'Sem resistência', linhas:['Círculo profano do necromante.', 'Armadura e resistência mágica zeradas.', 'Saia de cima do círculo.'], resta:e.semResist - T, dur:0});
  if (e.atordoadoAte > T) out.push({id:'atordoado', tipo:'ruim', icone:{k:'svg', n:'atordoado'}, nome:'Atordoado', linhas:['Sem atacar nem usar habilidades.'], resta:e.atordoadoAte - T, dur:0});
  for (const [k, f] of Object.entries(e.feridas || {})) {
    if (!f || !(f.restam > 0)) continue;
    const sangra = k === 'bleed';
    out.push({id:'ferida_' + k, tipo:'ruim', icone:{k:'svg', n:sangra ? 'sangramento' : 'infeccao'}, nome:sangra ? 'Sangramento' : 'Infecção',
      linhas:[`${f.dano} de dano por segundo.`], resta:Math.max(0, (f.prox || T) - T) + (f.restam - 1), dur:0});
  }
  return out;
}

// ------------------------------------------------------------------ desenho
const S = (cor, d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d.replaceAll('$', cor)}</svg>`;
const GLIFOS = {
  // escudo rachado
  maldicao:S('#d9a6ff', '<path d="M12 2.2L20 5v6.2c0 5-3.4 8.6-8 10.6C7.4 19.8 4 16.2 4 11.2V5z" fill="#3a1466" stroke="$" stroke-width="1.6" stroke-linejoin="round"/><path d="M13.6 3.6L10.4 9.4l3.4 2.4-3 4.2 1.6 4.4" fill="none" stroke="$" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>'),
  // estrelas girando
  atordoado:S('#ffd86a', '<path d="M3.5 14.5a8.5 4.2 0 1 0 17 0" fill="none" stroke="$" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="2.2 2.6"/><path d="M12 2.8l1.5 3.2 3.5.4-2.6 2.4.7 3.4L12 10.5l-3.1 1.7.7-3.4L7 6.4l3.5-.4z" fill="$" stroke="#5a3a00" stroke-width=".8" stroke-linejoin="round"/><path d="M5 15.5l.8 1.7 1.9.2-1.4 1.3.4 1.8L5 19.6l-1.7.9.4-1.8-1.4-1.3 1.9-.2zM19 15.5l.8 1.7 1.9.2-1.4 1.3.4 1.8-1.7-.9-1.7.9.4-1.8-1.4-1.3 1.9-.2z" fill="$" stroke="#5a3a00" stroke-width=".6" stroke-linejoin="round"/>'),
  // gota de sangue
  sangramento:S('#ff5a5a', '<path d="M12 2.5C8.5 8 5.5 11.3 5.5 15a6.5 6.5 0 0 0 13 0c0-3.7-3-7-6.5-12.5z" fill="#c8102e" stroke="$" stroke-width="1.5" stroke-linejoin="round"/><path d="M9 15.5a3.2 3.2 0 0 0 2.6 3" fill="none" stroke="#ffc0c0" stroke-width="1.4" stroke-linecap="round"/>'),
  // gota verde com bolhas
  infeccao:S('#c8ff6a', '<path d="M12 2.5C8.5 8 5.5 11.3 5.5 15a6.5 6.5 0 0 0 13 0c0-3.7-3-7-6.5-12.5z" fill="#4f7a14" stroke="$" stroke-width="1.5" stroke-linejoin="round"/><circle cx="10" cy="15.5" r="1.7" fill="$"/><circle cx="14.2" cy="13" r="1.1" fill="$"/><circle cx="13.6" cy="17.6" r=".9" fill="$"/>'),
  // escudo inteiro
  protecao:S('#9fd8ff', '<path d="M12 2.2L20 5v6.2c0 5-3.4 8.6-8 10.6C7.4 19.8 4 16.2 4 11.2V5z" fill="#1d4a7a" stroke="$" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 5.5v13.2M7 9.5h10" fill="none" stroke="$" stroke-width="1.5" stroke-linecap="round" opacity=".85"/>'),
};
export function htmlIcone(ic, icItem) {
  if (ic.k === 'hab') return `<span class="rp-buff-ic hab" style="background-position:${(ic.i / 3 * 100).toFixed(4)}% ${(Math.max(0, ORDEM_HEROIS.indexOf(ic.h)) / 6 * 100).toFixed(4)}%"></span>`;
  if (ic.k === 'item') return `<span class="rp-buff-ic item">${icItem ? icItem(ic.ic) : ''}</span>`;
  return `<span class="rp-buff-ic glifo">${GLIFOS[ic.n] || ''}</span>`;
}
const esc = t => String(t).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'})[c]);

export function criarFileira({icItem, doc = document} = {}) {
  const el = doc.createElement('div'); el.id = 'rpBuffs'; el.hidden = true; el.setAttribute('role', 'list'); el.setAttribute('aria-label', 'Efeitos ativos');
  const dica = doc.createElement('div'); dica.id = 'rpBuffDica'; dica.hidden = true; dica.setAttribute('role', 'tooltip');
  doc.body.append(el, dica);
  const pecas = new Map(); let lista = [], aberta = null, abriuEm = 0, toque = false;
  function mostrarDica(id) {
    const s = lista.find(x => x.id === id), p = pecas.get(id);
    if (!s || !p) { aberta = null; dica.hidden = true; return; }
    if (aberta !== id) abriuEm = performance.now();
    aberta = id;
    dica.className = s.tipo;
    dica.innerHTML = `<b>${esc(s.nome)}</b>${s.linhas.map(l => `<span>${esc(l)}</span>`).join('')}<i>Resta ${esc(tempoLongo(s.resta))}</i>`;
    dica.hidden = false;
    const r = p.getBoundingClientRect(), w = dica.offsetWidth, vw = doc.documentElement.clientWidth;
    dica.style.left = Math.max(6, Math.min(vw - w - 6, r.left + r.width / 2 - w / 2)) + 'px';
    dica.style.top = Math.max(6, r.top - dica.offsetHeight - 8) + 'px';
  }
  const esconder = () => { aberta = null; dica.hidden = true; };
  el.addEventListener('pointerover', e => { const p = e.target.closest('.rp-buff'); if (p && e.pointerType !== 'touch') mostrarDica(p.dataset.id); });
  el.addEventListener('pointerout', e => { if (e.pointerType !== 'touch' && !e.relatedTarget?.closest?.('.rp-buff')) esconder(); });
  el.addEventListener('focusin', e => { const p = e.target.closest('.rp-buff'); if (p) mostrarDica(p.dataset.id); });
  el.addEventListener('pointerdown', e => { toque = e.pointerType === 'touch'; });
  el.addEventListener('focusout', () => { if (!toque) esconder(); });   // no toque o jogo devolve o foco ao mapa logo depois: a dica fica até tocar fora
  // toque: abre a dica; outro toque no mesmo sinal fecha (o foco do próprio toque já abriu, então espera um instante)
  el.addEventListener('click', e => { const p = e.target.closest('.rp-buff'); if (!p) return; if (aberta === p.dataset.id && performance.now() - abriuEm > 350) esconder(); else mostrarDica(p.dataset.id); });
  doc.addEventListener('pointerdown', e => { if (aberta && !e.target.closest?.('#rpBuffs')) esconder(); }, true);

  function desenhar(nova) {
    lista = nova;
    const vivos = new Set(nova.map(s => s.id));
    for (const [id, p] of pecas) if (!vivos.has(id)) { p.remove(); pecas.delete(id); }
    for (const s of nova) {
      let p = pecas.get(s.id);
      if (!p) {
        p = doc.createElement('button'); p.type = 'button'; p.className = 'rp-buff ' + s.tipo; p.dataset.id = s.id; p.setAttribute('role', 'listitem');
        p.innerHTML = htmlIcone(s.icone, icItem) + '<i class="rp-buff-cd"></i><b class="rp-buff-t"></b>';
        pecas.set(s.id, p);
      }
      if (p.dataset.ic !== JSON.stringify(s.icone)) { p.dataset.ic = JSON.stringify(s.icone); p.firstChild.outerHTML = htmlIcone(s.icone, icItem); }
      el.append(p);   // mantém a ordem da lista
      const gasto = s.dur > 0 ? Math.max(0, Math.min(1, 1 - s.resta / s.dur)) : 0;
      p.style.setProperty('--gasto', gasto.toFixed(3));
      const t = tempoCurto(s.resta); if (p.lastChild.textContent !== t) p.lastChild.textContent = t;
      p.classList.toggle('acabando', s.resta <= 5);
      p.setAttribute('aria-label', `${s.nome}: ${s.linhas.join(' ')} Resta ${tempoLongo(s.resta)}.`);
    }
    if (aberta) { if (vivos.has(aberta)) mostrarDica(aberta); else esconder(); }
  }
  return {el, dica, desenhar, esconder};
}
