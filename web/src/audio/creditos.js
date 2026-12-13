// Créditos do jogo: quem gravou os sons das habilidades (src/audio/sons/efeitos.mp3) e com qual licença.
// CC0 = domínio público (crédito opcional, mas merecido). CC BY 4.0 = o crédito é obrigatório, do jeito que está abaixo.
// Aparece no botão "Créditos" do painel de som (Controles).

export const CREDITOS_SONS = Object.freeze([
  {obra:'Oculus Audio Pack 01', autor:'Oculus VR, LLC', licenca:'CC BY 4.0', licencaUrl:'https://creativecommons.org/licenses/by/4.0/',
    url:'https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/',
    uso:'Socos, chutes, espadas, sopros, magia, vidro, madeira, roupa, passos, gritos de esforço; nos monstros, garras, sangue, gemidos, rosnados e sussurros.',
    nota:'"Oculus Audio Pack 01" by Oculus VR, LLC (https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/), licensed under CC BY 4.0. Cortado, mixado e ajustado para o jogo.'},
  {obra:'The Free Firearm Sound Library', autor:'Ben Jaszczak e equipe (Kickstarter, 2014)', licenca:'CC0', licencaUrl:'https://creativecommons.org/publicdomain/zero/1.0/',
    url:'https://github.com/buddingmonkey/FreeFirearmsSFXLibrary', uso:'Tiros do revólver .38 (Smith & Wesson 642) e o cão do revólver (Ruger Single Six).'},
  {obra:'80 CC0 RPG SFX, 100 CC0 SFX, 100 CC0 metal and wood SFX, 75 CC0 breaking/falling/hit SFX, 40 CC0 water/splash/slime SFX e 80 CC0 creature SFX (1 e 2)', autor:'rubberduck (OpenGameArt)', licenca:'CC0',
    licencaUrl:'https://creativecommons.org/publicdomain/zero/1.0/', url:'https://opengameart.org/content/cc0-audio-uploader-rubberduck',
    uso:'Fogo, explosão pequena, vidro e gelo, galhos quebrando, pedras, gosma do veneno, gongo, sinos e grunhidos de goblins, trolls e feras.'},
  {obra:'Micro Pack: Organic Wooshes', autor:'Ben Burnes', licenca:'CC0', licencaUrl:'https://creativecommons.org/publicdomain/zero/1.0/',
    url:'https://gumroad.com/ben_burnes', uso:'Assobio e baque das flechas, sopros e giros.'},
  {obra:'Micro Pack: CaptSubtle Melon', autor:'Ben Burnes', licenca:'CC0', licencaUrl:'https://creativecommons.org/publicdomain/zero/1.0/',
    url:'https://gumroad.com/ben_burnes', uso:'O rasgo das garras dos zumbis, carniçais e feras.'},
  {obra:'Warfork', autor:'Team Forbidden', licenca:'CC0', licencaUrl:'https://creativecommons.org/publicdomain/zero/1.0/',
    url:'https://github.com/Robj1925/free-sfx-library', uso:'Explosões da dinamite e dos meteoros (via coleção free-sfx-library).'},
  {obra:'RPG Audio', autor:'Kenney (kenney.nl)', licenca:'CC0', licencaUrl:'https://creativecommons.org/publicdomain/zero/1.0/',
    url:'https://kenney.nl/assets/rpg-audio', uso:'Facas do Ninja.'},
  {obra:'Found sounds (Stargate Sample Pack)', autor:'Fugue State Audio', licenca:'CC0', licencaUrl:'https://creativecommons.org/publicdomain/zero/1.0/',
    url:'https://github.com/stargatedaw/stargate-sample-pack', uso:'Trovão do Passo relâmpago e o ronco da Chuva de meteoros.'},
  {obra:'VCSO 2 Community Edition', autor:'Sam Gossner (Versilian Studios)', licenca:'CC0', licencaUrl:'https://creativecommons.org/publicdomain/zero/1.0/',
    url:'https://github.com/stargatedaw/stargate-sample-pack', uso:'Gongo grande do Corpo dourado e a árvore de sinos da cura.'},
  {obra:'Meta Open Sound (violão de aço)', autor:'Meta', licenca:'CC0', licencaUrl:'https://creativecommons.org/publicdomain/zero/1.0/',
    url:'https://github.com/facebookincubator/Meta-open-sound', uso:'A corda do arco da Arqueira.'},
]);

const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
export function htmlCreditos() {
  const itens = CREDITOS_SONS.map(c => `<li><b>${esc(c.obra)}</b>, de ${esc(c.autor)} · <a href="${esc(c.licencaUrl)}" target="_blank" rel="noopener noreferrer">${esc(c.licenca)}</a>
      <span>${esc(c.uso)}</span>${c.nota ? `<small>${esc(c.nota)}</small>` : ''}<a class="rp-cred-link" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${esc(c.url.replace(/^https?:\/\//, ''))}</a></li>`).join('');
  return `<div class="rp-cred-caixa" role="dialog" aria-modal="true" aria-labelledby="rpCredTitulo">
    <button type="button" class="rp-cred-fechar" aria-label="Fechar">×</button>
    <h2 id="rpCredTitulo">Créditos</h2>
    <h3>Música</h3><p>Trilhas orquestrais compostas para o Rupterya, tocadas pelo próprio jogo.</p>
    <h3>Efeitos sonoros</h3>
    <p>Os sons das habilidades usam gravações reais destes autores, cortadas e mixadas para o jogo. Obrigado!</p>
    <ul>${itens}</ul></div>`;
}
let janela = null;
/** Abre (ou fecha) a janela de créditos. */
export function abrirCreditos() {
  if (janela) { fecharCreditos(); return; }
  janela = document.createElement('div');
  janela.id = 'rpCreditos'; janela.className = 'rp-cred';
  janela.innerHTML = htmlCreditos();
  janela.addEventListener('pointerdown', e => { if (e.target === janela) fecharCreditos(); });
  janela.querySelector('.rp-cred-fechar').addEventListener('click', fecharCreditos);
  janela.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') fecharCreditos(); });   // as teclas não mexem o herói
  document.body.append(janela);
  janela.querySelector('.rp-cred-fechar').focus();
}
export function fecharCreditos() { janela?.remove(); janela = null; }
