function montarSalao(lobby) {
  const altares = [...lobby.querySelectorAll('[data-altar]')];
  if (altares.length !== 3 || lobby.querySelector('.salao-topo')) return;
  const topo = document.createElement('header');
  topo.className = 'salao-topo';
  topo.innerHTML = '<div class="salao-marca"><i aria-hidden="true">✧</i> RUPTERYA</div><button type="button" class="salao-guia">Guia do viajante <span aria-hidden="true">✧</span></button>';
  const rodape = document.createElement('section');
  rodape.className = 'salao-elenco';
  rodape.innerHTML = '<div class="salao-titulo"><div><small>SANTUÁRIO DOS ALTARES</small><h1>Escolha seu personagem</h1></div><span class="salao-contagem"></span></div><nav aria-label="Personagens do santuário"></nav>';
  const guia = document.createElement('dialog');
  guia.className = 'salao-livro';
  guia.innerHTML = '<form method="dialog"><button aria-label="Fechar guia">×</button></form><small>RUPTERYA</small><h2>Guia do viajante</h2><dl><dt>Os três altares</dt><dd>Cada altar guarda um personagem. Escolha um espaço livre para começar ou um nome para retomar sua jornada.</dd><dt>Sua vocação</dt><dd>Na criação, filtre as vocações por função e consulte as quatro habilidades antes de escolher o nome.</dd><dt>Além da cidade</dt><dd>Os portais da cidade levam às caçadas. Abra Grupo para convidar outro viajante e explorar em dupla.</dd></dl>';
  lobby.append(topo, rodape, guia);
  topo.querySelector('button').onclick = () => guia.showModal();
  guia.addEventListener('keydown', e => e.stopPropagation());
  const nomes = ['I', 'II', 'III'];
  const botoes = altares.map((altar, i) => {
    const botao = document.createElement('button');
    botao.innerHTML = '<i aria-hidden="true"></i><span><small></small><strong></strong></span><b aria-hidden="true">›</b>';
    botao.querySelector('i').textContent = nomes[i];
    botao.onclick = () => altar.click();
    rodape.querySelector('nav').append(botao);
    return botao;
  });
  const palco = lobby.querySelector('#rpPalcoModelo');
  const arte = lobby.querySelector('#rpArte');
  const residentes = [29.8, 50.1, 70.4].map(x => {
    const figura = document.createElement('img');
    figura.className = 'salao-residente';
    figura.hidden = true;
    figura.alt = '';
    figura.style.left = x + '%';
    const placa = document.createElement('div');
    placa.className = 'rp-placa-morador';
    placa.hidden = true;
    placa.style.left = x + '%';
    placa.innerHTML = '<strong></strong><small></small>';
    arte.append(figura, placa);
    return {figura, placa};
  });
  const excluir = document.createElement('button');
  excluir.type = 'button';
  excluir.className = 'salao-excluir';
  excluir.textContent = 'Excluir personagem';
  lobby.querySelector('.rp-form').append(excluir);
  function slotSelecionado() {
    return altares.findIndex(el => el.getAttribute('aria-pressed') === 'true');
  }
  excluir.onclick = async () => {
    const slot = slotSelecionado();
    if (slot < 0 || excluir.disabled) return;
    const chave = 'rupterya-personagens-v1';
    // os personagens ficam no armazenamento da conta (window.rpLerDado); sem conta, no localStorage
    const ler = k => window.rpLerDado ? window.rpLerDado(k) : localStorage.getItem(k);
    let perfis; try { perfis = JSON.parse(ler(chave) || '[]'); } catch { perfis = []; }
    const perfil = Array.isArray(perfis) ? perfis[slot] : null;
    if (!perfil || !window.confirm('Excluir ' + perfil.nome + ' e todo o progresso deste personagem?')) return;
    excluir.disabled = true; excluir.textContent = 'Excluindo…';
    try {
      if (window.rpExcluirPersonagem) await window.rpExcluirPersonagem(slot);
      else {
        perfis[slot] = null;
        localStorage.setItem(chave, JSON.stringify(perfis));
        localStorage.removeItem('rupterya-personagem-save-' + (slot + 1));
      }
      location.reload();
    } catch (e) {
      console.error('Excluir personagem:', e);
      excluir.disabled = false; excluir.textContent = 'Excluir personagem';
      window.alert('Não foi possível excluir agora. Tente novamente.');
    }
  };
  function atualizar() {
    let ocupados = 0;
    altares.forEach((altar, i) => {
      const rotulo = altar.getAttribute('aria-label') || '';
      const perfil = rotulo.replace(/^Altar [1-3]: /, '');
      const existe = rotulo.includes(': ') && !perfil.startsWith('Disponível');
      const botao = botoes[i];
      botao.querySelector('small').textContent = existe ? perfil.split(', ').pop() : 'ALTAR LIVRE';
      botao.querySelector('strong').textContent = existe ? perfil.split(', ')[0] : 'Criar personagem';
      botao.setAttribute('aria-label', rotulo);
      botao.classList.toggle('ocupado', existe);
      const {figura, placa} = residentes[i];
      placa.hidden = !existe;
      figura.hidden = !existe || (!palco.hidden && palco.dataset.altar === String(i));
      if (existe) {
        ocupados++;
        const classe = perfil.split(', ').pop();
        if (figura.dataset.classe !== classe) {
          figura.dataset.classe = classe;
          figura.src = './altares/' + encodeURIComponent(classe) + '.webp';
        }
        let progresso;
        try { progresso = JSON.parse((window.rpLerDado ? window.rpLerDado('rupterya-personagem-save-' + (i+1)) : localStorage.getItem('rupterya-personagem-save-' + (i+1)))); } catch {}
        placa.firstElementChild.textContent = botao.querySelector('strong').textContent;
        placa.lastElementChild.textContent = 'Nível ' + (progresso?.nivel?.[classe]?.lv || 1);
      }
    });
    excluir.hidden = !botoes[slotSelecionado()]?.classList.contains('ocupado');
    rodape.querySelector('.salao-contagem').textContent = ocupados + ' / 3 personagens';
  }
  new MutationObserver(atualizar).observe(lobby.querySelector('#rpAltares'), {subtree:true, attributes:true, attributeFilter:['aria-label','aria-pressed']});
  new MutationObserver(atualizar).observe(palco, {attributes:true,attributeFilter:['hidden','data-altar']});
  const menu = document.getElementById('abrirLobbyBtn');
  if (menu) { menu.textContent = 'Voltar ao menu principal'; menu.title = 'Voltar à seleção de personagens'; }
  atualizar();
}
const observar = new MutationObserver(() => {
  const lobby = document.getElementById('rpLobby');
  if (lobby) montarSalao(lobby);
});
observar.observe(document.body, {childList:true});
if (document.getElementById('rpLobby')) montarSalao(document.getElementById('rpLobby'));
