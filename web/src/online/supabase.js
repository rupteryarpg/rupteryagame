// Rede pela Supabase Realtime: um canal "lobby" (quem está online e os convites), um canal por sala e, no Salão da
// Guilda, um canal do salão compartilhado.
// Só usa broadcast e presence; nada passa pelo banco de dados.
import { RealtimeClient } from '@supabase/realtime-js';

const LOBBY = 'rupterya:lobby';
const lista = canal => Object.values(canal.presenceState()).map(v => v[v.length - 1]).filter(Boolean);

// entra no canal; resolve no primeiro SUBSCRIBED e depois avisa quedas e voltas pelo aoEstado
function inscrever(canal, aoEstado, ms = 10000) {
  return new Promise((ok, erro) => {
    let primeiro = true;
    canal.subscribe((st, err) => {
      if (st === 'SUBSCRIBED') { if (primeiro) { primeiro = false; ok(canal); } else aoEstado?.('volta'); }
      else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') { if (primeiro) { primeiro = false; erro(err || new Error(st)); } else aoEstado?.('caiu'); }
    }, ms);
  });
}

export async function conectar(cfg, eu, ev) {
  const endpoint = cfg.url.replace(/^http/, 'ws') + '/realtime/v1';
  let cliente = null, lobby = null, ultimoErro = null;
  let meuLobby = {...eu};
  for (const chave of [cfg.chave, cfg.anon].filter(Boolean)) {
    const c = new RealtimeClient(endpoint, {params:{apikey:chave}, heartbeatIntervalMs:20000, logLevel:'error'});
    if (chave.startsWith('eyJ')) await c.setAuth(chave);
    const canal = c.channel(LOBBY, {config:{presence:{key:eu.id, enabled:true}, broadcast:{self:false}}});
    canal.on('presence', {event:'sync'}, () => ev('lobby', lista(canal)));
    canal.on('broadcast', {event:'convite'}, ({payload}) => { if (payload?.para === eu.id) ev('convite', payload); });
    canal.on('broadcast', {event:'resposta'}, ({payload}) => { if (payload?.para === eu.id) ev('resposta', payload); });
    canal.on('broadcast', {event:'pergunta'}, ({payload}) => ev('pergunta', payload));
    try {
      await inscrever(canal, st => { ev('conexao', st === 'volta' ? 'ok' : 'caiu'); if (st === 'volta') canal.track(meuLobby).catch(() => {}); });
      cliente = c; lobby = canal; break;
    } catch (e) {
      ultimoErro = e;
      try { await c.removeAllChannels(); c.disconnect(); } catch (e2) { /* nada */ }
    }
  }
  if (!cliente) throw ultimoErro || new Error('sem conexão com a Supabase');
  await lobby.track(meuLobby);

  return {
    atualizarEu(dados) { meuLobby = {...meuLobby, ...dados}; lobby.track(meuLobby).catch(() => {}); },
    convidar(para, dados) { lobby.send({type:'broadcast', event:'convite', payload:{...dados, para}}).catch(() => {}); },
    responder(para, dados) { lobby.send({type:'broadcast', event:'resposta', payload:{...dados, para}}).catch(() => {}); },
    // para todo mundo online (a presença demora a atualizar; a pergunta chega na hora)
    perguntar(dados) { lobby.send({type:'broadcast', event:'pergunta', payload:{...dados}}).catch(() => {}); },
    // marca: prefixo dos eventos deste canal (o salão compartilhado usa 'salao:' e fica aberto junto com a sala do grupo)
    async entrarSala(codigo, meta, marca = '') {
      const canal = cliente.channel('rupterya:sala:' + codigo, {config:{presence:{key:eu.id, enabled:true}, broadcast:{self:false}}});
      let minha = {...meta};
      canal.on('presence', {event:'sync'}, () => ev(marca + 'membros', lista(canal)));
      canal.on('broadcast', {event:'m'}, ({payload}) => ev(marca + 'msg', payload));
      try { await inscrever(canal, st => { if (st === 'volta') canal.track(minha).catch(() => {}); }); }
      catch (e) { cliente.removeChannel(canal).catch(() => {}); throw e; }
      await canal.track(minha);
      return {
        enviar(msg) { canal.send({type:'broadcast', event:'m', payload:msg}).catch(() => {}); },
        atualizar(dados) { minha = {...minha, ...dados}; canal.track(minha).catch(() => {}); },
        membros: () => lista(canal),
        async sair() { try { await canal.untrack(); } catch (e) { /* nada */ } await cliente.removeChannel(canal); },
      };
    },
    async sair() { await cliente.removeAllChannels(); cliente.disconnect(); },
  };
}
