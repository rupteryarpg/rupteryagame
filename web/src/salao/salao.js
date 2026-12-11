// Salão da Guilda compartilhado (ver regras.js). Enquanto o herói está no salão o jogo fica num canal à parte da sala
// do grupo: por ele só passam a presença e a posição dos heróis (sem combate, sem monstros, sem ninguém no comando).
// A sala do grupo continua existindo ao mesmo tempo, para a party e os convites.
import * as R from './regras.js';

export function criarSalao(api) {
  const st = {n:0, sala:null, membros:[], entrando:false, proxTenta:0, proxEnvio:0, ultimo:'', max:R.SALAO_MAX, avisou:0};
  const outros = () => st.membros.filter(m => m && m.id !== api.EU.id);
  const tem = id => !!st.sala && st.membros.some(m => m && m.id === id);
  const espera = ms => new Promise(ok => setTimeout(ok, ms));

  async function entrar() {
    if (st.sala || st.entrando) return;
    st.entrando = true;
    try {
      const ligou = !api.rede();
      if (!await api.ligarRede()) { st.proxTenta = performance.now() + 8000; return; }
      if (ligou) await espera(450);                       // a lista do lobby chega logo depois de ligar
      if (!api.quer()) return;
      // quem está num grupo vai para o salão do grupo, se couber
      const grupo = api.membrosSala().map(m => api.lobby().find(p => p.id === m.id)?.sl).find(n => Number.isInteger(n) && n > 0) || 0;
      // tenta o salão que a presença do lobby indica e confere a lotação lá dentro: cheio, tenta o seguinte
      const cheios = new Set();
      let n = 0, sala = null;
      for (let vez = 0; vez < 8; vez++) {
        n = R.escolherSalao(api.lobby(), st.max, grupo, cheios);
        sala = await api.rede().entrarSala(R.canalSalao(n), {id:api.EU.id, nome:api.EU.nome, heroi:api.heroi()}, 'salao:');
        await espera(500);                                // a presença do canal chega logo depois de entrar
        if (!api.quer()) { try { await sala.sair(); } catch (e) { /* nada */ } return; }
        if (sala.membros().filter(m => m && m.id !== api.EU.id).length < st.max || vez === 7) break;
        cheios.add(n);
        try { await sala.sair(); } catch (e) { /* nada */ }
      }
      st.n = n; st.sala = sala; st.membros = sala.membros(); st.proxEnvio = 0; st.ultimo = ''; st.avisou = 0;
      api.avisarLobby(); api.presentes();
    } catch (e) { console.warn('salão:', e); st.proxTenta = performance.now() + 8000; }
    finally { st.entrando = false; }
  }
  function sair() {
    const s = st.sala; if (!s) return;
    const daSala = new Set(api.membrosSala().map(m => m.id));
    st.sala = null; st.n = 0; st.membros = [];
    for (const [id, r] of [...api.remotos()]) if (r.salao && !daSala.has(id)) api.removerRemoto(id, false);
    s.enviar({t:'x', i:api.EU.id});                       // some da tela dos outros na hora, sem esperar a presença
    Promise.resolve(s.sair()).catch(() => {});
    api.avisarLobby(); api.presentes();
  }
  // chamado a cada passo da rede: entra e sai conforme o herói está ou não no salão, e manda a posição
  function tick() {
    const agora = performance.now();
    if (!api.quer()) { if (st.sala) sair(); return; }
    if (!st.sala) { if (!st.entrando && agora >= st.proxTenta) { st.proxTenta = agora + 3000; entrar(); } return; }
    if (agora < st.proxEnvio) return;
    const marca = api.marca(), parado = marca === st.ultimo;
    if (parado && agora < st.proxEnvio + R.ENVIO_PARADO_MS - R.ENVIO_ANDANDO_MS) return;
    st.ultimo = marca; st.proxEnvio = agora + R.ENVIO_ANDANDO_MS;
    st.sala.enviar({...api.pose(), sl:st.n});
    if (!st.avisou && agora > 1500) { st.avisou = 1; const q = outros().length; api.msg(q ? `Salão da Guilda ${st.n}: ${q + 1} jogadores aqui` : `Salão da Guilda ${st.n}: você é o primeiro a chegar`, 2.6); }
  }
  function evento(tipo, d) {
    if (!st.sala) return;
    if (tipo === 'membros') { st.membros = (d || []).filter(Boolean); api.presentes(); }
    else if (tipo !== 'msg' || !d || d.i === api.EU.id) return;
    else if (d.t === 'h') { if (d.mp === api.mapa() && api.quer()) api.heroiRemoto(d); }
    else if (d.t === 'x') { if (api.remotos().get(d.i)?.salao) api.removerRemoto(d.i, false); }
  }
  return {
    tick, evento, tem, sair,
    vaiViajar: destino => { if (destino !== api.salaoMapa) sair(); },
    numero: () => st.sala ? st.n : 0, membros: () => st.sala ? st.membros : [],
    estado: () => ({n:st.sala ? st.n : 0, jogadores:st.sala ? st.membros.length : 0, max:st.max}),
    definirMax: n => { st.max = Math.max(1, n | 0); },
  };
}
