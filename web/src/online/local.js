// Rede de teste sem servidor: abas do mesmo navegador conversam por BroadcastChannel.
// Abra o jogo com ?rede=local em duas abas para testar o convite e a caçada em dupla.
// Imita a parte da Supabase Realtime que o jogo usa: presença (quem está no canal) e broadcast.
// Como na rede de verdade, dá para estar em mais de um canal de sala ao mesmo tempo, um por "marca" (o prefixo dos
// eventos): a sala do grupo (sem marca) e o salão compartilhado ('salao:').
export async function conectar(cfg, eu, ev) {
  const bc = new BroadcastChannel('rupterya-teste');
  const lobby = new Map();                        // id -> {meta, t} de quem está online
  const salas = new Map();                        // canal -> {meta, pres:Map(id -> {meta, t}), marca}
  let meuLobby = {...eu};
  const agora = () => performance.now();
  const postar = m => bc.postMessage({...m, de:eu.id});
  const listarLobby = () => [meuLobby, ...[...lobby.values()].map(p => p.meta)].filter(Boolean);
  const listarSala = s => [s.meta, ...[...s.pres.values()].map(p => p.meta)].filter(Boolean);
  const avisarLobby = () => ev('lobby', listarLobby());
  const avisarSala = s => ev(s.marca + 'membros', listarSala(s));
  bc.onmessage = ({data:m}) => {
    if (!m || m.de === eu.id) return;
    if (m.c === 'lobby') {
      if (m.k === 'pres') { const novo = !lobby.has(m.de); lobby.set(m.de, {meta:m.meta, t:agora()}); if (novo || m.mudou) avisarLobby(); }
      else if (m.k === 'sai') { if (lobby.delete(m.de)) avisarLobby(); }
      else if (m.k === 'b') { if (m.p?.para === eu.id) ev(m.ev, m.p); }
      else if (m.k === 't') ev('pergunta', m.p);
      return;
    }
    const s = salas.get(m.c); if (!s) return;
    if (m.k === 'pres') { const novo = !s.pres.has(m.de); s.pres.set(m.de, {meta:m.meta, t:agora()}); if (novo || m.mudou) avisarSala(s); }
    else if (m.k === 'sai') { if (s.pres.delete(m.de)) avisarSala(s); }
    else if (m.k === 'b') ev(s.marca + 'msg', m.p);
  };
  const batida = mudou => {
    postar({c:'lobby', k:'pres', meta:meuLobby, mudou});
    for (const [c, s] of salas) postar({c, k:'pres', meta:s.meta, mudou});
  };
  const relogio = setInterval(() => {
    batida(false);
    let saiu = false;
    for (const [id, p] of lobby) if (agora() - p.t > 6000) { lobby.delete(id); saiu = true; }
    if (saiu) avisarLobby();
    for (const s of salas.values()) {
      saiu = false;
      for (const [id, p] of s.pres) if (agora() - p.t > 6000) { s.pres.delete(id); saiu = true; }
      if (saiu) avisarSala(s);
    }
  }, 500);
  addEventListener('pagehide', () => { postar({c:'lobby', k:'sai'}); for (const c of salas.keys()) postar({c, k:'sai'}); });
  batida(true); avisarLobby();
  return {
    atualizarEu(dados) { meuLobby = {...meuLobby, ...dados}; batida(true); avisarLobby(); },
    convidar(para, dados) { postar({c:'lobby', k:'b', ev:'convite', p:{...dados, para}}); },
    responder(para, dados) { postar({c:'lobby', k:'b', ev:'resposta', p:{...dados, para}}); },
    perguntar(dados) { postar({c:'lobby', k:'t', p:{...dados}}); },
    async entrarSala(codigo, meta, marca = '') {
      const canal = 'sala:' + codigo;
      // uma sala por marca: entrar em outra sai da anterior
      for (const [c, s] of salas) if (s.marca === marca && c !== canal) { postar({c, k:'sai'}); salas.delete(c); }
      const s = {meta:{...meta}, pres:new Map(), marca};
      salas.set(canal, s); batida(true); avisarSala(s);
      return {
        enviar(msg) { if (salas.get(canal) === s) postar({c:canal, k:'b', p:msg}); },
        atualizar(dados) { s.meta = {...s.meta, ...dados}; batida(true); avisarSala(s); },
        membros: () => listarSala(s),
        async sair() { if (salas.get(canal) === s) { postar({c:canal, k:'sai'}); salas.delete(canal); } },
      };
    },
    async sair() { clearInterval(relogio); postar({c:'lobby', k:'sai'}); for (const c of salas.keys()) postar({c, k:'sai'}); bc.close(); },
  };
}
