// Pedidos ao servidor do jogo (Edge Function rp-jogo). O jogo não muda mais sozinho o que tem valor: manda a ação para
// cá, a ação vai num lote para o servidor, e o estado que volta (ouro, itens, nível, guilda, PvP) substitui o do aparelho.
// Algumas ações são "otimistas" (a tela muda na hora e o servidor confirma); enquanto alguma delas espera resposta, o
// estado do servidor não é aplicado, para a tela não piscar. Se o servidor recusar, o próximo estado desfaz a mudança.
// Sem DOM: os testes do node usam um invocar falso.
export function criarCliente({invocar, slot, amb = 'principal', aoEstado = () => {}, aoEvento = () => {}, aoErro = () => {},
  janela = 150, maxLote = 50, tentativas = 5, esperar = ms => new Promise(ok => setTimeout(ok, ms)), agora = () => Date.now()} = {}) {
  const fila = [];
  let emVoo = null, timer = null, seq = 0, parado = false, ultimo = null, ultimoEnvio = 0, otimistasEmVoo = 0;
  const prefixo = Math.random().toString(36).slice(2, 8) + agora().toString(36).slice(-4);

  // chave: ações com a mesma chave ainda na fila viram uma só (a última vence, as promessas antigas recebem a resposta dela)
  function pedir(acao, {otimista = false, chave = null, urgente = false} = {}) {
    if (parado) return Promise.resolve({ok:false, msg:'Servidor desligado.'});
    return new Promise(ok => {
      const velha = chave ? fila.find(x => x.chave === chave) : null;
      if (velha) { velha.a = acao; velha.esperando.push(ok); velha.otimista ||= otimista; }
      else fila.push({a:acao, esperando:[ok], otimista, chave});
      agendar(urgente ? 0 : janela);
    });
  }
  function agendar(ms) {
    if (timer || emVoo || parado || !fila.length) return;
    timer = setTimeout(() => { timer = null; void enviar(); }, ms);
  }
  const otimistasNaFila = () => fila.some(x => x.otimista);
  async function enviar() {
    if (emVoo || parado || !fila.length) return;
    const lote = fila.splice(0, maxLote), id = prefixo + '-' + (++seq);
    const nOtim = lote.filter(x => x.otimista).length; otimistasEmVoo += nOtim;
    emVoo = (async () => {
      for (let t = 0; ; t++) {
        try {
          ultimoEnvio = agora();
          const res = await invocar({op:'acoes', slot, amb, acoes:lote.map(x => x.a), lote:id});
          if (!res?.ok) throw Object.assign(new Error(res?.erro || 'Resposta inválida do servidor.'), {status:res?.status || 500});
          otimistasEmVoo -= nOtim;
          ultimo = res.estado;
          lote.forEach((x, i) => { const r = res.r?.[i] || {ok:false, msg:'Sem resposta.'}; for (const f of x.esperando) f(r); });
          for (const e of res.ev || []) { try { aoEvento(e); } catch (err) { /* a tela não derruba o cliente */ } }
          if (Array.isArray(res.bolsas)) { try { aoEvento({t:'pvp_bolsas', bolsas:res.bolsas}); } catch (err) { /* idem */ } }
          if (!otimistasEmVoo && !otimistasNaFila()) aoEstado(res.estado, res);
          return;
        } catch (e) {
          const fatal = e?.status === 401 || e?.status === 400 || e?.status === 413 || (e?.status === 409 && e?.det?.recarregar);
          aoErro(e, fatal);
          if (fatal || t >= tentativas) {
            otimistasEmVoo -= nOtim;
            lote.forEach(x => { for (const f of x.esperando) f({ok:false, msg:'Sem conexão com o servidor do jogo.', rede:true}); });
            if (fatal) parado = true;
            return;
          }
          await esperar(Math.min(8000, 400 * 2 ** t));   // o mesmo lote de novo: o servidor reconhece e não aplica duas vezes
        }
      }
    })();
    try { await emVoo; } finally { emVoo = null; }
    if (fila.length) agendar(0);
  }
  async function esvaziar() {
    for (let i = 0; i < 40 && (fila.length || emVoo); i++) {
      if (timer) { clearTimeout(timer); timer = null; }
      if (emVoo) await emVoo; else await enviar();
    }
  }
  async function carregar({novo = false, heroi, nome} = {}) {
    await esvaziar();
    const res = await invocar({op:'carregar', slot, amb, novo, heroi, nome});
    if (!res?.ok) throw Object.assign(new Error(res?.erro || 'O servidor do jogo não respondeu.'), {status:res?.status});
    ultimo = res.estado;
    for (const e of res.ev || []) { try { aoEvento(e); } catch (err) { /* nada */ } }
    return res;
  }
  // pergunta só de leitura (não passa pela fila nem muda o estado): as bolsas de PvP da caçada
  async function consultar(op) {
    if (parado) return null;
    try { const res = await invocar({op, slot, amb}); return res?.ok ? res : null; } catch (e) { return null; }
  }
  return {
    pedir, carregar, esvaziar, consultar,
    // sem nada para mandar há um tempo: pergunta o estado (créditos de PvP e outro aparelho chegam assim)
    ociosoPing(ms = 25000) { if (!parado && !fila.length && !emVoo && agora() - ultimoEnvio > ms) void pedir({t:'ping'}); },
    estado: () => ultimo,
    pendentes: () => fila.length + (emVoo ? 1 : 0),
    parar() { parado = true; if (timer) { clearTimeout(timer); timer = null; } },
    get parado() { return parado; },
  };
}
