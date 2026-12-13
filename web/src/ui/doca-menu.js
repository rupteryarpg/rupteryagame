// Botão "Menu" na coluna da direita do HUD: recolhe e abre os botões (Mochila, Bestiário, Ranking, Dev menu),
// para a tela ficar limpa durante a caçada. A escolha fica guardada neste aparelho. As teclas (I, M...) continuam
// funcionando com o menu recolhido.
import './doca-menu.css';
export const CHAVE_DOCA = 'rupterya-doca-recolhida';

export function criarMenuDoca({armazenamento = globalThis.localStorage} = {}) {
  let recolhida = false;
  try { recolhida = armazenamento?.getItem(CHAVE_DOCA) === '1'; } catch { /* sem armazenamento */ }
  const b = document.createElement('button');
  b.type = 'button'; b.id = 'rpDockMenu';
  b.innerHTML = '<span class="rp-dm-ic" aria-hidden="true"><i></i><i></i><i></i></span><span class="rp-dm-txt">Menu</span><span class="rp-dm-seta" aria-hidden="true"></span>';
  function aplicar() {
    document.body.classList.toggle('rp-doca-recolhida', recolhida);
    b.setAttribute('aria-expanded', String(!recolhida));
    b.title = recolhida ? 'Mostrar os botões (Mochila, Bestiário, Ranking...)' : 'Recolher os botões';
  }
  b.addEventListener('click', () => {
    recolhida = !recolhida; aplicar();
    try { armazenamento?.setItem(CHAVE_DOCA, recolhida ? '1' : '0'); } catch { /* sem armazenamento */ }
    document.getElementById('c')?.focus?.();
  });
  aplicar();
  return {botao:b, montar() { if (!b.isConnected) document.body.append(b); }, recolhida:() => recolhida, alternar:() => b.click()};
}
