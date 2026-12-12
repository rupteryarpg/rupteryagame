// Escolha do modo de movimento (mouse ou W A S D) no painel Teclas. Fica guardada neste aparelho.
// As regras (teclas, rótulos, direção e ajuda) ficam em movimento-regras.js.
import './movimento.css';
import { CHAVE_MOVIMENTO, MODOS, ROTULOS, TECLAS_HAB, lerModo, direcaoTeclas, ajudaControles, armazenamentoPadrao } from './movimento-regras.js';
export { direcaoTeclas };

export function criarMovimento({armazenamento = armazenamentoPadrao(), aoMudar = () => {}} = {}) {
  let modo = lerModo(armazenamento);
  const publicar = () => { try { window.rpTeclasHab = ROTULOS[modo].join(''); document.body?.setAttribute('data-movimento', modo); } catch { /* sem tela */ } };
  function marcar() {
    for (const b of document.querySelectorAll('#rpMovimento [data-mov]')) {
      const on = b.dataset.mov === modo; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on));
    }
    const tag = document.getElementById('rpMovTag'); if (tag) tag.textContent = modo === 'wasd' ? 'WASD' : 'Mouse';
  }
  function definir(m, {salvar = true} = {}) {
    if (!MODOS.includes(m) || m === modo) { marcar(); return; }
    modo = m;
    if (salvar) { try { armazenamento?.setItem(CHAVE_MOVIMENTO, modo); } catch { /* sem armazenamento: vale só nesta aba */ } }
    publicar(); marcar(); aoMudar(modo);
  }
  // a escolha fica no alto do painel Teclas (fora do #help, que é reescrito a cada troca de herói)
  function montarPainel() {
    const box = document.getElementById('teclas');
    if (!box || document.getElementById('rpMovimento')) return;
    const sum = box.querySelector('summary');
    if (sum && !document.getElementById('rpMovTag')) { const tag = document.createElement('small'); tag.id = 'rpMovTag'; sum.append(' ', tag); }
    const linha = document.createElement('div');
    linha.id = 'rpMovimento'; linha.setAttribute('role', 'radiogroup'); linha.setAttribute('aria-label', 'Andar com');
    linha.innerHTML = '<span>Andar com</span><button type="button" role="radio" data-mov="mouse" title="Clique direito anda e ataca; habilidades em Q W E R">Mouse</button>'
      + '<button type="button" role="radio" data-mov="wasd" title="W A S D andam; Espaço ataca; habilidades em 1 2 3 4">WASD</button>';
    linha.addEventListener('click', e => {
      const b = e.target.closest('[data-mov]'); if (!b) return;
      e.preventDefault(); definir(b.dataset.mov);
      b.blur(); document.getElementById('c')?.focus?.(); // devolve o teclado ao jogo (senão o Espaço apertaria o botão)
    });
    (sum ? sum.after(linha) : box.prepend(linha));
    marcar();
  }
  publicar();
  return {
    modo:() => modo, wasd:() => modo === 'wasd', mapa:() => TECLAS_HAB[modo], rotulo:i => ROTULOS[modo][i],
    definir, montarPainel, ajuda:nomes => ajudaControles(modo, nomes),
  };
}
