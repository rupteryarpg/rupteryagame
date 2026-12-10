const herois = document.querySelector('#herois');
if (herois) {
  const vocacoes = document.createElement('details');
  vocacoes.className = 'rpg-vocacoes';
  const titulo = document.createElement('summary');
  titulo.textContent = 'Vocações';
  herois.before(vocacoes);
  vocacoes.append(titulo, herois);
}
