// Rede de teste sem servidor: abas do mesmo navegador conversam por BroadcastChannel.
// Abra o jogo com ?rede=local em duas abas para testar o convite e a caçada em dupla.
// Imita a parte da Supabase Realtime que o jogo usa: presença (quem está no canal) e broadcast.
export async function conectar(cfg, eu, ev) {
  const bc = new BroadcastChannel('rupterya-teste');
  const presencas = {lobby:new Map(), sala:new Map()};
  let meuLobby = {...eu}, sala = null, minhaSala = null;
  const agora = () => performance.now();
  const postar = m => bc.postMessage({...m, de:eu.id});
  const listar = qual => [qual === 'lobby' ? meuLobby : minhaSala, ...[...presencas[qual].values()].map(p => p.meta)].filter(Boolean);
  const avisar = qual => { if (qual === 'lobby') ev('lobby', listar('lobby')); else if (sala) ev('membros', listar('sala')); };
  bc.onmessage = ({data:m}) => {
    if (!m || m.de === eu.id) return;
    const qual = m.c === 'lobby' ? 'lobby' : sala && m.c === sala ? 'sala' : null;
    if (!qual) return;
    if (m.k === 'pres') { const novo = !presencas[qual].has(m.de); presencas[qual].set(m.de, {meta:m.meta, t:agora()}); if (novo || m.mudou) avisar(qual); }
    else if (m.k === 'sai') { if (presencas[qual].delete(m.de)) avisar(qual); }
    else if (m.k === 'b') {
      if (qual === 'lobby') { if (m.p?.para === eu.id) ev(m.ev, m.p); }
      else ev('msg', m.p);
    }
  };
  const batida = mudou => {
    postar({c:'lobby', k:'pres', meta:meuLobby, mudou});
    if (sala) postar({c:sala, k:'pres', meta:minhaSala, mudou});
  };
  const relogio = setInterval(() => {
    batida(false);
    for (const qual of ['lobby', 'sala']) {
      let saiu = false;
      for (const [id, p] of presencas[qual]) if (agora() - p.t > 6000) { presencas[qual].delete(id); saiu = true; }
      if (saiu) avisar(qual);
    }
  }, 500);
  addEventListener('pagehide', () => { postar({c:'lobby', k:'sai'}); if (sala) postar({c:sala, k:'sai'}); });
  batida(true); avisar('lobby');
  return {
    atualizarEu(dados) { meuLobby = {...meuLobby, ...dados}; batida(true); avisar('lobby'); },
    convidar(para, dados) { postar({c:'lobby', k:'b', ev:'convite', p:{...dados, para}}); },
    responder(para, dados) { postar({c:'lobby', k:'b', ev:'resposta', p:{...dados, para}}); },
    async entrarSala(codigo, meta) {
      const canal = 'sala:' + codigo;
      sala = canal; minhaSala = {...meta}; presencas.sala.clear(); batida(true); avisar('sala');
      return {
        enviar(msg) { if (sala === canal) postar({c:canal, k:'b', p:msg}); },
        atualizar(dados) { minhaSala = {...minhaSala, ...dados}; batida(true); avisar('sala'); },
        membros: () => listar('sala'),
        async sair() { if (sala === canal) { postar({c:canal, k:'sai'}); sala = null; minhaSala = null; presencas.sala.clear(); } },
      };
    },
    async sair() { clearInterval(relogio); postar({c:'lobby', k:'sai'}); bc.close(); },
  };
}
