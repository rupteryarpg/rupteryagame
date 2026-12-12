// Ícones dos elementos e tipos de dano (luz, trevas, fogo, corte...). Um conjunto só para a ficha do monstro,
// o bestiário e, depois, as armaduras e os tipos de ataque dos monstros. SVG em linha, na cor do texto (currentColor).
const S = (corpo, extra = '') => `<svg class="rp-ico-tipo" viewBox="0 0 24 24" aria-hidden="true" focusable="false"${extra}>${corpo}</svg>`;
const L = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';

export const NOMES_TIPOS = Object.freeze({
  Holy: 'Luz sagrada', Fire: 'Fogo', Ice: 'Gelo', Poison: 'Veneno', Nature: 'Natureza', Necro: 'Trevas',
  Slash: 'Corte', Pierce: 'Perfuração', Impact: 'Impacto', Sangue: 'Sangue', Blood: 'Sangue',
  Physical: 'Físico', Magic: 'Mágico',
});

export const CORES_TIPOS = Object.freeze({
  Holy: '#ffe37a', Fire: '#ff7a45', Ice: '#7fd8ff', Poison: '#c07bff', Nature: '#62d98f', Necro: '#a98bd6',
  Slash: '#d6e2f5', Pierce: '#f3c27a', Impact: '#d9ad82', Sangue: '#ff5a5a', Blood: '#ff5a5a',
  Physical: '#e8d6b0', Magic: '#9fb7ff',
});

const DESENHOS = {
  // luz: sol com raios
  Holy: `<g ${L}><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></g>`,
  // fogo: chama
  Fire: `<path fill="currentColor" d="M12 2c.6 3.4-1.6 5-3 6.8C7.6 10.6 7 12.2 7 14a5 5 0 0 0 10 0c0-2.2-1.1-3.6-2-4.6.1 1.6-.5 2.8-1.6 3.3.4-2.9-.4-6.5-1.4-10.7zM12 21a2.6 2.6 0 0 1-2.6-2.6c0-1.6 1.4-2.4 2.1-3.7.9 1 3.1 2 3.1 3.7A2.6 2.6 0 0 1 12 21z"/>`,
  // gelo: floco
  Ice: `<g ${L}><path d="M12 2v20M3.3 7l17.4 10M3.3 17l17.4-10M9.5 3.8L12 6l2.5-2.2M9.5 20.2L12 18l2.5 2.2"/></g>`,
  // veneno: frasco com bolhas
  Poison: `<g ${L}><path d="M9 3h6M10 3v5.5L5.5 17A3 3 0 0 0 8.2 21h7.6a3 3 0 0 0 2.7-4L14 8.5V3"/><circle cx="10.5" cy="15.5" r=".9" fill="currentColor"/><circle cx="13.8" cy="17.6" r=".9" fill="currentColor"/></g>`,
  // natureza: folha
  Nature: `<g ${L}><path d="M5 19C5 10 10 5 20 4c0 9-5 15-13 15z"/><path d="M5 19l8-8"/></g>`,
  // trevas: lua crescente
  Necro: `<path fill="currentColor" d="M15.5 3.2A9 9 0 1 0 20.8 15 7.2 7.2 0 0 1 15.5 3.2z"/>`,
  // corte: três riscos de garra
  Slash: `<g ${L} stroke-width="2.3"><path d="M6 20L15 4M10.5 21L19 6.5M4 15.5L10 5"/></g>`,
  // perfuração: flecha
  Pierce: `<g ${L}><path d="M4 20L18 6M13 5h6v6M4 15.5V20h4.5"/></g>`,
  // impacto: estrela de golpe
  Impact: `<path fill="currentColor" d="M12 1.8l2 6.1 5.6-3.3-2.7 5.9 6.3 1.5-6.3 1.6 2.7 5.8-5.6-3.2-2 6-2-6-5.6 3.2 2.7-5.8L.8 12l6.3-1.5-2.7-5.9 5.6 3.3z"/>`,
  // sangue: gota
  Sangue: `<path fill="currentColor" d="M12 2.5S5.5 10 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5z"/>`,
  // físico: espada
  Physical: `<g ${L}><path d="M14.5 3.5H20.5V9.5L9 21 3 15z"/><path d="M5.5 12.5l6 6M3 21l2.5-2.5"/></g>`,
  // mágico: brilho de quatro pontas
  Magic: `<path fill="currentColor" d="M12 2c.8 5 2 6.2 7 7-5 .8-6.2 2-7 7-.8-5-2-6.2-7-7 5-.8 6.2-2 7-7zM19 15c.4 2.4 1 3 3 3.3-2 .4-2.6 1-3 3.2-.4-2.2-1-2.8-3-3.2 2-.3 2.6-.9 3-3.3z"/>`,
  // armadura: escudo
  Armadura: `<g ${L}><path d="M12 2.5l8 3v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6z"/></g>`,
  // resistência mágica: escudo com brilho
  ResMagica: `<g ${L}><path d="M12 2.5l8 3v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6z"/></g><path fill="currentColor" d="M12 7.5c.4 2.6 1 3.2 3.4 3.6-2.4.4-3 1-3.4 3.6-.4-2.6-1-3.2-3.4-3.6 2.4-.4 3-1 3.4-3.6z"/>`,
};
DESENHOS.Blood = DESENHOS.Sangue;

export const nomeTipo = t => NOMES_TIPOS[t] || t;
export const corTipo = t => CORES_TIPOS[t] || '#e8d6b0';
export const iconeTipo = t => S(DESENHOS[t] || `<circle cx="12" cy="12" r="5" fill="currentColor"/>`);

// para os scripts de public/ e os outros módulos que não importam este arquivo
if (typeof window !== 'undefined') window.rpIconesTipos = Object.freeze({ iconeTipo, nomeTipo, corTipo, NOMES_TIPOS, CORES_TIPOS });
