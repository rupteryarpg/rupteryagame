// PvP das caçadas Perigosas (fase 2). O balcão oferece cada andar em duas versões: Segura (só PvE, automático liberado)
// e Perigosa (PvPvE, sem automático, +30% de XP e saque). Na Perigosa o jogo enche uma caçada antes de abrir outra (até
// 9 sozinhos, 4 duplas ou 3 trios) e, havendo mais de uma com vaga, prefere a de nível e poder parecidos. Usa a sala
// online que já existe: quem abriu a caçada comanda os monstros e, quando sai, passa o comando para outro jogador. Cada
// jogador decide os acertos dele em outros jogadores (o golpe vai direto para a vítima), e a vítima aplica a própria
// armadura.
// Para as habilidades acertarem jogadores sem mexer em cada uma, os jogadores que podem ser acertados entram na lista
// dos monstros (esqs) só enquanto o herói local age (rpPvP.por / rpPvP.tirar), como "alvos" com a mesma interface.
import * as THREE from 'three';
import * as R from './regras.js';
import { calcularDano } from '../combate/atributos.js';
import { criarBolsas } from './bolsas.js';
import { BOLSA } from './bolsa-regras.js';
import './pvp.css';

const GUILDA = 'cidade';

export function criarPvP(api) {
  const $ = id => document.getElementById(id);
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const pv = () => { const s = api.save(); s.pvp = R.completarPvP(s.pvp); return s.pvp; };
  const st = {
    hunt:null,          // {tipo:'perigosa', mapa}
    inst:null,          // {c, mapa, fila, grupo, lider}
    party:null,         // {g, lider, membros:[ids]} da party que entrou junta
    modo:R.novoModo(), hostil:new Map(), protegidoAte:0, chegou:null,
    dano:new Map(),     // quem me acertou: id -> {g, t}
    morte:null, cacada:{abatesInjustos:0}, venenos:[],
    alvos:new Map(), dentro:false, proxSala:0, salaAntes:'', aneis:new Map(), proxBarra:0, proxRank:0,
  };
  const agora = () => api.T();
  const perigosa = () => !!st.hunt && st.hunt.mapa === api.mapa();
  const emInstancia = () => !!st.inst && !!api.online().sala && api.online().codigo === st.inst.c;
  const meuGrupo = () => st.inst?.grupo || api.EU.id;
  const souLider = () => !st.inst || !st.inst.lider || st.inst.lider === api.EU.id;
  const dispositivo = (() => { let d = null; try { d = localStorage.getItem('rupterya-aparelho'); if (!d) { d = Math.random().toString(36).slice(2, 12); localStorage.setItem('rupterya-aparelho', d); } } catch (e) { d = 'x'; } return d; })();

  // ---------------------------------------------------------------- telas
  const barra = document.createElement('div'); barra.id = 'rpPvP'; barra.hidden = true;
  barra.innerHTML = '<button type="button" id="rpPvPModo"></button><span id="rpPvPInfo"></span>';
  document.body.append(barra);
  $('rpPvPModo').addEventListener('click', () => alternarModo());

  // aura no chão: vermelha no agressivo, piscando enquanto arma
  const geoAura = new THREE.RingGeometry(.62, .78, 40).rotateX(-Math.PI / 2);
  function novaAura() {
    const m = new THREE.Mesh(geoAura, new THREE.MeshBasicMaterial({color:'#d8202a', transparent:true, opacity:.8, depthWrite:false}));
    m.position.y = .05; m.renderOrder = 4; m.visible = false; api.scene.add(m); return m;
  }
  const auraLocal = novaAura();

  // ---------------------------------------------------------------- bolsas de saque (quem morre deixa o saque no chão)
  const bolsas = criarBolsas({
    scene:api.scene, camera:api.camera, T:api.T, pos:api.pos, mapa:api.mapa, vivo:api.vivo, jogando:() => api.jogando() && !api.viajando() && !api.telaAberta?.(), msg:api.msg, EU:api.EU,
    item:id => api.itens?.[id] || null, ic:n => api.ic(n), cor:r => api.corRaridade(r), nomeRar:r => api.nomeRaridade(r), malha:a => api.malhaBolsa(a),
    vagas:() => api.vagasMochila(), cabe:(id, n) => api.cabeNaMochila(id, n), pegarLocal:(id, n) => api.pegarItem(id, n),
    servidor:() => !!api.srvAtivo?.(), listar:async () => (await api.srvConsultar?.('bolsas'))?.bolsas || null,
    pedir:lista => Promise.all(lista.map(x => api.srvPedir({t:'bolsa_pegar', ...x}))),
    avisar:m => api.enviar({...m, mp:m.mp || api.mapa()}),
  });
  // há bolsa nesta partida? Sem conta, sempre (vive na sala); com conta, só se o servidor publicado já tem as bolsas
  const temBolsa = () => !api.srvAtivo?.() || !!api.srvBolsas?.();
  // recados do servidor sobre as bolsas: criada (avisa a sala), lista nova, itens que chegaram na mochila
  function eventoServidor(e) {
    if (e?.t === 'pvp_bolsa') { if (emInstancia()) api.enviar({t:'pb', s:1, mp:e.mapa || api.mapa()}); return true; }
    if (e?.t === 'pvp_bolsas') { bolsas.doServidor(e.bolsas); return true; }
    if (e?.t === 'pvp_saque') { bolsas.chegou(e); return true; }
    return false;
  }

  // ---------------------------------------------------------------- estado de cada jogador
  const eu = () => ({id:api.EU.id, grupo:meuGrupo(), agressivo:st.modo.agressivo, seguro:api.naAreaSegura(), protegido:st.protegidoAte > agora(), vivo:api.vivo()});
  const flagsRemoto = r => r.pv?.f || 0;
  const ele = r => ({id:r.id, grupo:r.pv?.g || r.id, agressivo:!!(flagsRemoto(r) & 1), seguro:!!(flagsRemoto(r) & 16), protegido:!!(flagsRemoto(r) & 8), vivo:r.vivo});
  function flags() {
    return (st.modo.agressivo ? 1 : 0) | (st.modo.armandoAte > agora() ? 2 : 0) | (R.temCaveira(pv()) ? 4 : 0) | (st.protegidoAte > agora() ? 8 : 0)
      | (api.naAreaSegura() ? 16 : 0) | (perigosa() ? 32 : 0);
  }
  const acertavel = r => perigosa() && emInstancia() && !!r.obj && r.mapa === api.mapa() && !!r.pv && (flagsRemoto(r) & 32) && R.podeAcertar(eu(), ele(r), st.hostil, agora());

  // ---------------------------------------------------------------- jogadores como alvos das habilidades
  class Alvo {
    constructor(r) {
      this.r = r; this.id = 'pvp:' + r.id; this.rpJogador = true; this.g = new THREE.Object3D(); this.tipo = 'Jogador'; this.escala = 1;
      this.T = {raio:.42, nome:r.nome, ret:'Retrato_' + (r.heroi || 'Mago'), dano:0, golpes:[1], xp:0, distancia:false, bruto:false};
      this.danoAtaque = 'PvP'; this.armadura = 0; this.boneco = false; this.estado = 'ativo'; this.quase = false; this.sumir = false; this.retornando = false;
      this.at = null; this.conj = null; this.lentoAte = 0; this.atordoadoAte = 0; this.provocadoAte = 0; this.venenoVer = 0; this.ultDano = -9;
      this.mat = {dispose() {}}; this.barra = {remove() {}, style:{}, firstChild:{style:{}}}; this.anim = {tocar() {}, a:{}, dur:{}};
    }
    get morto() { return !acertavel(this.r); }
    get vida() { return this.r.vida; } get max() { return this.r.vidaMax; }
    get nivel() { return this.r.pv?.nv || 1; } get rot() { return this.r.rot; } get pos() { return this.g.position; }
    dano(n, cabeca, fogo2, cor, mudo, bruto, semTranco, ataque) { golpear(this, n, ataque); }
    atordoar(s) { efeito(this, {at:Math.min(R.ATORDOA_PVP, s)}); }
    envenenar(dps, seg) { efeito(this, {vd:Math.max(1, Math.round(dps * R.DANO_PVP)), vs:Math.min(6, seg)}); }
    empurrar() {} lentificar() {} provocar() {} marcas() {} morrer() {} atacar() {} conjurar() {} terminarSubida() {}
    update() { return false; }
  }
  function alvoDe(r) { let a = st.alvos.get(r.id); if (!a || a.r !== r) { a = new Alvo(r); st.alvos.set(r.id, a); } a.T.nome = r.nome; a.g.position.copy(r.pos); return a; }
  // põe os jogadores acertáveis na lista dos monstros; devolve true se pôs agora (quem pôs tira)
  function por(lista) {
    if (st.dentro) return false;
    st.dentro = true;
    if (perigosa() && emInstancia()) for (const r of api.remotos().values()) if (acertavel(r)) lista.push(alvoDe(r));
    return true;
  }
  function tirar(lista) {
    for (let i = lista.length - 1; i >= 0; i--) if (lista[i]?.rpJogador) lista.splice(i, 1);
    st.dentro = false;
  }
  const envolver = f => function (...a) { const pus = por(api.esqs()); try { return f.apply(this, a); } finally { if (pus) tirar(api.esqs()); } };

  function golpear(alvo, n, ataque) {
    const r = alvo.r; if (!acertavel(r)) return;
    const atr = ataque?.atributos || api.stats(), origem = ataque?.origem || 'habilidade';
    n = calcularDano(n, atr, origem);
    let crit = false;
    if (atr.critico > 0 && Math.random() * 100 < atr.critico) { n = Math.round(n * atr.danoCritico / 100); crit = true; }
    n = Math.max(1, Math.round(n * R.DANO_PVP));
    st.protegidoAte = 0; st.modo.ultimoPvP = agora(); alvo.ultDano = agora();
    R.registrarGolpe(st.hostil, meuGrupo(), r.pv?.g || r.id, agora());
    api.marcarAlvo(alvo);
    api.popNum(n, r.pos, crit);
    api.enviar({t:'pv', de:api.EU.id, dg:meuGrupo(), para:r.id, pg:r.pv?.g || r.id, n, nv:api.nivel(), ag:st.modo.agressivo ? 1 : 0, mp:api.mapa()});
  }
  function efeito(alvo, e) {
    const r = alvo.r; if (!acertavel(r)) return;
    api.enviar({t:'pe', de:api.EU.id, dg:meuGrupo(), para:r.id, pg:r.pv?.g || r.id, nv:api.nivel(), mp:api.mapa(), ...e});
  }

  // ---------------------------------------------------------------- mensagens da sala
  function receber(m) {
    if (!m || m.mp && m.mp !== api.mapa()) return false;
    if (m.t === 'pv' || m.t === 'pe') {
      R.registrarGolpe(st.hostil, m.dg, m.pg, agora());
      if (m.dg === meuGrupo() || m.pg === meuGrupo()) st.modo.ultimoPvP = agora();
      if (m.para === api.EU.id) levar(m);
      return true;
    }
    if (m.t === 'pm') { abateRecebido(m); bolsas.marcarLista(1.2, 3.5); return true; }
    if (m.t === 'pb' || m.t === 'pt') return bolsas.receber(m);
    if (m.t === 'pi') { if (m.para === api.EU.id) saqueRecebido(m); return true; }
    if (m.t === 'host') { if (m.novo === api.EU.id && emInstancia() && api.online().papel !== 'anfitriao') assumirComando('O comando dos monstros passou para você'); return true; }
    return false;
  }
  function levar(m) {
    if (!api.vivo() || !perigosa()) return;
    if (st.protegidoAte > agora()) return;                 // chegou agora: a proteção segura o golpe
    if (m.dg === meuGrupo()) return;
    st.dano.set(m.de, {g:m.dg, t:agora()});
    if (m.t === 'pe') {
      if (m.at) api.atordoar(m.at);
      if (m.vd) st.venenos.push({de:m.de, g:m.dg, nv:m.nv, dps:m.vd, ate:agora() + m.vs, prox:agora() + 1});
      return;
    }
    api.ferir(m.n, m.nv);
  }
  // chamado pelo jogo quando o herói morre (antes do reviver)
  function morreu() {
    st.srvKiller = null;
    if (!perigosa()) { st.morte = null; return; }
    st.saiuMorto = true;
    const t = agora(), recentes = [...st.dano.entries()].filter(([, d]) => t - d.t <= R.LEGITIMA_DEFESA).sort((a, b) => b[1].t - a[1].t);
    const p = pv(); p.mortes++;
    if (!recentes.length) { st.morte = null; api.persistir(); return; }
    const [killer, d] = recentes[0];
    const tipo = R.tipoAbate({grupoMatou:d.g, iniciou:R.quemIniciou(st.hostil, d.g, meuGrupo(), t), vitimaAgressiva:st.modo.agressivo, vitimaCaveira:R.temCaveira(p)});
    const quem = recentes.filter(([, x]) => x.g === d.g).map(([id]) => id);
    st.morte = {killer, tipo, caveira:R.temCaveira(p)};
    st.srvKiller = {k:api.online().membros.find(m => m && m.id === killer)?.u || null, tipo};
    api.enviar({t:'pm', de:api.EU.id, nm:api.EU.nome, killer, kg:d.g, tipo, quem, dev:dispositivo, mp:api.mapa(), u:api.uid?.() || undefined});
    const nomeK = api.remotos().get(killer)?.nome || 'outro caçador';
    api.msg(temBolsa() ? `${nomeK} te matou. O saque da caçada ficou numa bolsa no chão${st.morte.caveira ? ', e com a caveira a bag save caiu junto' : ''}.`
      : `${nomeK} te matou. O saque da caçada vai para ele${st.morte.caveira ? ', e com a caveira a bag save não protege nada' : ''}.`, 4);
    st.dano.clear(); api.persistir();
  }
  // a guilda calcula o que foi perdido na hora da morte: fica numa bolsa no chão, onde o jogador caiu, para quem
  // revistar (matou um jogador ou um monstro, tanto faz). Com conta, quem cria a bolsa é o servidor.
  function perdeu(perdido, pos) {
    st.morte = null;
    if (!perigosa() || !emInstancia() || api.srvAtivo?.()) return;
    const p = pos || api.pos();
    bolsas.criarLocal({itens:perdido, x:p.x, z:p.z, nome:api.EU.nome});
  }
  function abateRecebido(m) {
    const r = api.remotos().get(m.de), killer = m.killer === api.EU.id ? api.EU.nome : api.remotos().get(m.killer)?.nome || 'alguém';
    if (!(m.quem || []).includes(api.EU.id)) { if (perigosa()) api.msg(`${killer} matou ${m.nm || r?.nome || 'um caçador'}`, 2.4); return; }
    if (m.killer === api.EU.id && m.u) api.srv?.({t:'pvp_abate', v:m.u, tipo:m.tipo}); // o servidor só conta quando a vítima confirma
    const p = pv(), res = R.contarAbate(p, st.cacada, {vitima:m.de, tipo:m.tipo, mesmoAparelho:m.dev === dispositivo});
    const nome = m.nm || r?.nome || 'um caçador';
    if (!res.contou) api.msg(`Você derrotou ${nome}${res.motivo === 'repetida' ? ' (já contou hoje para o ranking)' : ' (mesmo aparelho: não conta)'}`, 3);
    else if (m.tipo === 'pk') api.msg(res.caveira ? `Você matou ${nome}: +1 PK. Três abates injustos: você ganhou a caveira!` : `Você matou ${nome}: +1 PK`, 3.2);
    else api.msg(`Você derrotou ${nome}: +1 Hero`, 3);
    api.persistir(); api.avisarLobby();
  }
  function saqueRecebido(m) {
    if (api.srvAtivo?.()) return;
    let n = 0, cheio = false;
    for (const [id, q] of m.itens || []) { if (!api.itemExiste(id)) continue; if (api.pegarItem(id, q)) n += q; else cheio = true; }
    if (n) api.msg(`Você pegou o saque de ${m.nm || 'quem caiu'}: ${n} item(ns)${cheio ? ' (a mochila encheu)' : ''}`, 3);
  }

  // ---------------------------------------------------------------- modo de ataque
  function alternarModo() {
    if (!perigosa()) return;
    if (!souLider()) { api.msg('Na party, quem escolhe o modo de ataque é o líder', 2.2); return; }
    const t = agora();
    if (st.modo.agressivo || st.modo.armandoAte > t) {
      const r = R.pedirPacifico(st.modo, t);
      if (r.ok) api.msg('Pacífico: suas habilidades só acertam monstros', 2);
      else api.msg(`Você esteve em PvP há pouco: o pacífico volta em ${Math.ceil(r.falta)} s`, 2.4);
    } else if (R.pedirAgressivo(st.modo, t).ok) api.msg(`Agressivo em ${R.ARMAR_AGRESSIVO} s: depois disso suas habilidades acertam todo mundo`, 2.6);
    barraPvP(true);
  }
  function seguirLider() {
    // na party o modo é do líder (vem no estado dele)
    if (!st.inst || souLider()) return;
    const l = api.remotos().get(st.inst.lider); if (!l?.pv || l.mapa !== api.mapa()) return;
    const f = flagsRemoto(l); st.modo.agressivo = !!(f & 1); st.modo.armandoAte = f & 2 ? Math.max(st.modo.armandoAte, agora() + .5) : 0;
  }

  // ---------------------------------------------------------------- formar a caçada Perigosa
  const espera = ms => new Promise(ok => setTimeout(ok, ms));
  function minhaEntrada() { return {id:api.EU.id, nv:api.nivel(), pd:R.poder(api.stats(), api.heroi())}; }
  function metaSala() {
    const e = minhaEntrada();
    return {nv:e.nv, pd:e.pd, g:st.inst ? meuGrupo() : undefined, l:st.inst?.lider, pf:st.inst ? 1 : 0, u:api.uid?.() || undefined};
  }
  // a caçada que eu comando, do jeito que aparece para quem procura (presença do lobby)
  function minhaCacada() {
    if (!emInstancia() || api.online().papel !== 'anfitriao' || api.mapa() !== st.inst.mapa) return null;
    const membros = api.online().membros.filter(m => m && m.pf);
    const por = new Map();
    for (const m of membros) { const g = m.g || m.id, x = por.get(g) || {pd:0}; x.pd += m.pd || 0; por.set(g, x); }
    const nvs = membros.map(m => m.nv || 1); if (!nvs.length) nvs.push(api.nivel());
    return {c:st.inst.c, mapa:st.inst.mapa, fila:st.inst.fila, grupos:Math.max(1, por.size), nv:[Math.min(...nvs), Math.max(...nvs)], pd:[...por.values()].map(x => x.pd)};
  }
  function metaLobby() {
    const p = pv();
    return {ci:minhaCacada() || undefined, rk:[p.pk, p.hero, p.pkTemp, p.heroTemp, R.temCaveira(p) ? 1 : 0]};
  }
  let entrando = false;
  async function entrarPerigosa(mapa, deParty = null) {
    if (entrando || !api.vivo()) return false;
    const on = api.online();
    if (!deParty && on.papel === 'convidado' && !emInstancia()) { api.msg('Na party, o líder escolhe a caçada', 2.2); return false; }
    let party = [];
    if (!deParty && on.sala && !emInstancia() && on.membros.filter(Boolean).length > 1) party = on.membros.filter(Boolean).map(m => m.id === api.EU.id ? {...m, ...minhaEntrada()} : m);
    else if (!deParty && st.party && st.party.lider === api.EU.id && st.party.membros.length > 1)
      party = st.party.membros.map(id => id === api.EU.id ? minhaEntrada() : {id, ...(st.party.info?.[id] || minhaEntrada())});
    if (party.length > 3) { api.msg('A caçada Perigosa aceita party de até 3', 2.4); return false; }
    entrando = true;
    try {
      if (!await api.ligarRede()) { api.msg('A caçada Perigosa precisa estar online: sem conexão com o servidor', 3); return false; }
      if (api.autoOn()) api.autoOff();
      let c, papel, fila, grupo, lider;
      if (deParty) { ({c, fila, grupo, lider} = deParty); papel = 'convidado'; }
      else {
        const membros = party.length ? party : [minhaEntrada()];
        const eu0 = minhaEntrada();
        const nvs = membros.map(m => m.id === api.EU.id ? eu0.nv : m.nv || eu0.nv), pds = membros.map(m => m.id === api.EU.id ? eu0.pd : m.pd || eu0.pd);
        fila = R.filaDoTamanho(membros.length).id;
        const entrada = {fila, mapa, nivelMin:Math.min(...nvs), nivelMax:Math.max(...nvs), poder:pds.reduce((a, b) => a + b, 0)};
        const achou = R.escolherCacada(await procurarCacadas(mapa, fila), entrada);
        c = achou ? achou.c : api.novoCodigo(); papel = achou ? 'convidado' : 'anfitriao';
        grupo = party.length > 1 ? (st.party?.lider === api.EU.id ? st.party.g : 'g' + on.codigo) : api.EU.id; lider = api.EU.id;
        if (party.length > 1) {
          st.party = {g:grupo, lider, membros:party.map(m => m.id), sala:st.party?.lider === api.EU.id && st.party.sala ? st.party.sala : on.codigo,
            info:Object.fromEntries(party.map(m => [m.id, {nv:m.nv, pd:m.pd}]))};
          for (const m of party) if (m.id !== api.EU.id) api.direto(m.id, {pvp:'grp', c, mp:mapa, g:grupo, lider, f:fila});
        } else st.party = null;
      }
      st.inst = {c, mapa, fila, grupo, lider}; st.hunt = {tipo:'perigosa', mapa};
      if (api.online().sala) await api.sairDaSala(false);
      const ok = await api.entrarNaSala(c, papel);
      if (!ok) { st.inst = null; st.hunt = null; return false; }
      if (api.mapa() !== mapa) await api.viajar(mapa, papel === 'anfitriao' ? 'Abrindo uma caçada Perigosa…' : 'Entrando numa caçada Perigosa…');
      else chegou();
      return true;
    } finally { entrando = false; }
  }
  // As caçadas Perigosas abertas neste andar e nesta fila. Quem comanda uma caçada anuncia na presença do lobby, mas a
  // presença pode levar vários segundos para atualizar: por isso quem chega também pergunta, e quem comanda responde
  // na hora com a lotação do momento (a resposta vale mais que a presença).
  async function procurarCacadas(mapa, fila) {
    st.procura = {mapa, fila, ofertas:new Map()};
    const p = st.procura;
    api.perguntar?.({pvp:'q', mp:mapa, f:fila});
    await espera(700);
    if (st.procura === p) st.procura = null;
    for (const j of api.online().lobby) if (j.ci && !p.ofertas.has(j.ci.c)) p.ofertas.set(j.ci.c, j.ci);
    return [...p.ofertas.values()];
  }
  // chegou no mapa da caçada Perigosa
  function chegou() {
    st.chegou = api.mapa(); st.protegidoAte = agora() + R.PROTECAO_ENTRADA; st.modo = R.novoModo(); st.hostil.clear(); st.dano.clear(); st.venenos.length = 0;
    st.cacada = {abatesInjustos:0}; st.saiuMorto = false;
    api.aoChegarPerigosa?.(st.inst?.c || null);
    api.msg(`Caçada Perigosa: PvP liberado, +30% de XP e saque. ${R.PROTECAO_ENTRADA} s de proteção. Você está no modo pacífico.`, 4.5);
    api.avisarLobby();
  }
  // saindo do mapa da caçada (porta, pergaminho, morte, portão do próximo andar)
  async function sairInstancia(destino, seguindo = false) {
    if (!st.inst) return;
    const inst = st.inst, era = emInstancia(), comandava = era && api.online().papel === 'anfitriao';
    if (comandava) {
      const outros = api.online().membros.filter(m => m && m.id !== api.EU.id && m.pf).map(m => m.id).sort();
      if (outros.length) api.enviar({t:'host', novo:outros[0]});
    }
    // o líder da party leva os outros junto (não quando morre: aí a party fica)
    const lider = st.party && st.party.lider === api.EU.id && !st.saiuMorto;
    if (lider) for (const id of st.party.membros) if (id !== api.EU.id) api.direto(id, {pvp:'sai', g:st.party.g, destino, lider:api.EU.id});
    if (!lider && !seguindo && st.party && st.party.lider !== api.EU.id) st.party = null; // saiu sozinho: deixa a party
    st.inst = null;
    if (destino === GUILDA || !destino) st.hunt = null;
    if (era) await api.sairDaSala(false);
    if (destino && destino !== GUILDA && st.hunt) st.hunt = {tipo:'perigosa', mapa:destino, trocaAndar:true, de:inst};
  }
  // o jogo avisa antes de trocar de mapa
  function vaiViajar(destino) {
    if (st.inst && destino !== st.inst.mapa) sairInstancia(destino);
  }
  function chegouMapa(mapa) {
    if (st.hunt?.trocaAndar && st.hunt.mapa === mapa) {
      // passou pelo portão: procura (ou abre) a caçada Perigosa deste andar
      st.hunt = null;
      if (!st.party || st.party.lider === api.EU.id) entrarPerigosa(mapa).then(ok => { if (!ok) api.msg('Não deu para entrar na Perigosa deste andar: você está na Segura', 3); });
      return;
    }
    if (st.hunt && st.hunt.mapa === mapa && st.chegou !== mapa) chegou();
    if (mapa === GUILDA) {
      st.hunt = null; st.chegou = null;
      if (st.party && api.online().sala == null) voltarParty();
    }
  }
  async function voltarParty() {
    const p = st.party; if (!p) return;
    await espera(p.lider === api.EU.id ? 300 : 1800);
    if (api.mapa() !== GUILDA || api.online().sala) return;
    const ok = await api.entrarNaSala(p.sala, p.lider === api.EU.id ? 'anfitriao' : 'convidado');
    if (ok) api.msg('A party voltou para o salão', 2);
    if (p.lider !== api.EU.id || !ok) st.party = null; else st.party = {...p};
  }
  // mensagens diretas da party (pelo lobby)
  function direto(d) {
    if (d.pvp === 'q') {            // alguém procura caçada: se eu comando uma desse andar e dessa fila, respondo
      const ci = minhaCacada();
      if (ci && d.de && d.de !== api.EU.id && ci.mapa === d.mp && ci.fila === d.f) api.direto(d.de, {pvp:'ci', ci});
    } else if (d.pvp === 'ci') {
      if (st.procura && d.ci?.c && d.ci.mapa === st.procura.mapa && d.ci.fila === st.procura.fila) st.procura.ofertas.set(d.ci.c, d.ci);
    } else if (d.pvp === 'grp') {
      if (st.inst || api.online().codigo === d.c) return;
      st.party = {g:d.g, lider:d.lider, membros:[], sala:st.party?.sala || api.online().codigo};
      if (api.online().papel === 'convidado' || api.mapa() === d.mp || api.mapa() === GUILDA || st.hunt?.mapa === d.mp)
        entrarPerigosa(d.mp, {c:d.c, fila:d.f, grupo:d.g, lider:d.lider});
    } else if (d.pvp === 'sai') {
      if (!st.inst || st.inst.grupo !== d.g) return;
      api.msg(d.destino === GUILDA ? 'O líder voltou para o salão: a party vai junto' : 'O líder passou pelo portão: a party vai junto', 2.6);
      sairInstancia(d.destino, true).then(() => api.viajar(d.destino, 'Indo junto com a party…'));
    }
  }
  // quem comandava os monstros sumiu: o de menor id assume
  function semAnfitriao() {
    if (!emInstancia()) return false;
    const ids = api.online().membros.filter(m => m && m.pf && m.mapa === st.inst.mapa).map(m => m.id);
    if (!ids.includes(api.EU.id)) ids.push(api.EU.id);
    ids.sort();
    if (ids[0] === api.EU.id) assumirComando('Quem comandava os monstros saiu: agora é você');
    return true;
  }
  function assumirComando(txt) { api.virarAnfitriao(); api.avisarLobby(); if (txt) api.msg(txt, 2.4); }
  // na caçada Perigosa quem entrou não segue o anfitrião para fora do mapa
  function seguirAnfitriao(mapa) { return !emInstancia() || mapa === st.inst.mapa && api.mapa() !== mapa; }

  // ---------------------------------------------------------------- equipamento travado fora do salão
  const equipTravado = () => !!api.mapa() && api.mapa() !== GUILDA && (api.mapas[api.mapa()]?.inimigos?.length || 0) > 0;
  function avisoEquip() { api.avisoInv('O equipamento só pode ser trocado no Salão da Guilda: saia da caçada para trocar.'); }

  // ---------------------------------------------------------------- laço
  function atualizar(dt) {
    const t = agora();
    if (st.hunt && api.mapa() === st.hunt.mapa && st.chegou !== api.mapa() && !api.viajando() && !st.hunt.trocaAndar) chegou();
    if (R.passoModo(st.modo, t)) api.msg('Modo agressivo: suas habilidades acertam qualquer jogador', 2.4);
    seguirLider();
    // veneno de jogador
    for (let i = st.venenos.length - 1; i >= 0; i--) {
      const v = st.venenos[i];
      if (!api.vivo() || t > v.ate) { st.venenos.splice(i, 1); continue; }
      if (t >= v.prox) { v.prox = t + 1; st.dano.set(v.de, {g:v.g, t}); api.ferir(v.dps, v.nv); }
    }
    // auras
    const fl = perigosa() ? flags() : 0;
    auraLocal.visible = !!(fl & 3) && api.vivo();
    if (auraLocal.visible) { const p = api.pos(); auraLocal.position.set(p.x, .05, p.z); auraLocal.material.opacity = fl & 1 ? .75 : .35 + .35 * Math.sin(t * 12); }
    for (const [id, m] of st.aneis) if (!api.remotos().has(id)) { api.scene.remove(m); m.material.dispose(); st.aneis.delete(id); }
    for (const r of api.remotos().values()) {
      const f = flagsRemoto(r), on = perigosa() && r.mapa === api.mapa() && r.vivo && !!(f & 3) && !!r.obj?.g.visible;
      let m = st.aneis.get(r.id); if (!m && on) { m = novaAura(); st.aneis.set(r.id, m); }
      if (m) { m.visible = on; if (on) { m.position.set(r.pos.x, .05, r.pos.z); m.material.opacity = f & 1 ? .75 : .35 + .35 * Math.sin(t * 12); } }
    }
    // presença da sala: nível, poder e grupo
    if (api.online().sala && performance.now() > st.proxSala) {
      st.proxSala = performance.now() + 1500;
      const ms = metaSala(), k = JSON.stringify(ms);
      if (k !== st.salaAntes) { st.salaAntes = k; api.atualizarSala(ms); }
      if (minhaCacada()) api.avisarLobby();
    }
    if (performance.now() > st.proxBarra) { st.proxBarra = performance.now() + 200; barraPvP(); }
    bolsas.atualizar({ligado:perigosa() && emInstancia() && temBolsa()});
  }
  function barraPvP() {
    const mostra = perigosa() && api.jogando() && !api.viajando();
    document.body.classList.toggle('rp-pvp-on', mostra);
    barra.hidden = !mostra; if (!mostra) return;
    const t = agora(), p = pv(), b = $('rpPvPModo');
    const armando = st.modo.armandoAte > t, prot = st.protegidoAte - t;
    b.className = st.modo.agressivo ? 'ag' : armando ? 'arm' : 'paz';
    b.textContent = st.modo.agressivo ? '⚔ Agressivo' : armando ? `⚔ Armando ${Math.ceil(st.modo.armandoAte - t)} s` : '☮ Pacífico';
    b.disabled = !souLider();
    b.title = souLider() ? 'Pacífico: suas habilidades só acertam monstros. Agressivo: acertam qualquer jogador.' : 'Na party, o líder escolhe o modo';
    const partes = ['<b class="rp-pvp-perigo">Perigosa +30%</b>'];
    if (prot > 0) partes.push(`🛡 ${Math.ceil(prot)} s`);
    if (R.temCaveira(p)) partes.push('<b class="rp-pvp-cav">☠ Caveira</b>');
    const outros = [...api.remotos().values()].filter(r => r.mapa === api.mapa() && r.pv && (flagsRemoto(r) & 32)).length;
    partes.push(`${outros} caçador${outros === 1 ? '' : 'es'} aqui`);
    const html = partes.join(' · '); if ($('rpPvPInfo').innerHTML !== html) $('rpPvPInfo').innerHTML = html;
  }
  // marca do nome dos outros: espada (agressivo), caveira, escudo (proteção), mesmo grupo
  function tagRemoto(r) {
    const f = flagsRemoto(r), tg = r.tag; if (!tg) return;
    const meu = st.inst && r.pv?.g === meuGrupo() && r.id !== api.EU.id;
    tg.classList.toggle('pvp-ag', !!(f & 1)); tg.classList.toggle('pvp-arm', !(f & 1) && !!(f & 2)); tg.classList.toggle('pvp-pk', !!(f & 4));
    tg.classList.toggle('pvp-prot', !!(f & 8)); tg.classList.toggle('pvp-meu', !!meu);
    tg.classList.toggle('inimigo', !!st.inst && !!r.pv && !meu && !r.salao);   // barra vermelha (a tag é desenhada no main.js, patch-interface)
  }
  function estadoRede() { return st.inst || perigosa() ? {pv:{g:meuGrupo(), f:flags(), nv:api.nivel()}} : {}; }

  // ---------------------------------------------------------------- balcão: aba PvP
  function htmlAba() {
    const p = pv(), me = {id:api.EU.id, nome:api.EU.nome + ' (você)', pk:p.pkTemp, hero:p.heroTemp, cav:R.temCaveira(p)};
    const online = api.online().lobby.filter(j => j && Array.isArray(j.rk)).map(j => ({id:j.id, nome:j.nome, heroi:j.heroi, pk:j.rk[2] || 0, hero:j.rk[3] || 0, cav:!!j.rk[4]}));
    const doServidor = api.rankingServidor?.();
    const lista = doServidor ? doServidor.map((j, i) => ({...j, id:'s' + i})) : [me, ...online];
    const tabela = (campo, titulo) => {
      const l = R.ranking(lista, campo);
      return `<div class="rp-pvp-rank"><h4>${titulo}</h4>${l.length ? `<ol>${l.map(j => `<li class="${j.id === api.EU.id ? 'eu' : ''}"><span>${j.cav ? '☠ ' : ''}${esc(j.nome)}</span><b>${j[campo]}</b></li>`).join('')}</ol>` : '<p>Ninguém pontuou ainda.</p>'}</div>`;
    };
    const poderAgora = R.poder(api.stats(), api.heroi());
    return `<article class="rp-g-item"><div><b>Seu PvP</b><small>Temporada ${p.temp}: ${p.pkTemp} PK · ${p.heroTemp} Hero · Geral: ${p.pk} PK · ${p.hero} Hero · ${p.mortes} morte(s)</small>
        <small>Poder agora: <b>${poderAgora}</b> (nível e equipamento). ${R.temCaveira(p) ? `<b class="rp-g-alerta">☠ Caveira até ${new Date(p.caveiraAte).toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'})}</b>` : 'Sem caveira.'}</small></div></article>
      <div class="rp-pvp-ranks">${tabela('pk', 'Ranking PK')}${tabela('hero', 'Ranking Hero')}</div>
      <p class="rp-g-dica">${doServidor ? 'Ranking da temporada (o mês), contado pelo servidor do jogo.' : 'O ranking mostra a temporada (o mês) de quem está online agora.'}</p>
      <details class="rp-pvp-regras"><summary>Regras da caçada Perigosa</summary><ul>
        <li>O jogo enche uma caçada antes de abrir outra. Havendo mais de uma com vaga, você entra na de nível e poder mais parecidos com os seus (até ${R.DIF_NIVEL} níveis). Só entra quem tiver até ${R.limitePoder(poderAgora)} de poder de diferença da média da caçada (250 + 8% da média, por pessoa do grupo); fora disso o jogo abre uma caçada nova. O poder junta nível (30 por nível) e equipamento; dentro da caçada o equipamento fica travado.</li>
        <li>Filas separadas: até 9 sozinhos, 4 duplas ou 3 trios. A party entra junta e o líder escolhe o modo.</li>
        <li>Pacífico (padrão): suas habilidades só acertam monstros. Agressivo: leva ${R.ARMAR_AGRESSIVO} s para armar e acerta qualquer jogador. Voltar ao pacífico só depois de ${R.SEM_PVP_PACIFICO} s sem PvP.</li>
        <li>Quem é atacado revida mesmo no pacífico, e a briga vale entre os grupos inteiros por ${R.HOSTIL_DURA} s.</li>
        <li>${R.PROTECAO_ENTRADA} s de proteção ao chegar; a porta de chegada é área segura. Dano entre jogadores: ${Math.round(R.DANO_PVP * 100)}%.</li>
        <li>Quem morre deixa o saque da caçada numa bolsa no chão por ${Math.round(BOLSA.dura / 60)} min. Qualquer caçador pode revistar (os itens aparecem um a um) e pegar o que quiser. Equipamento nunca cai.</li>
        <li>Matar um pacífico que você atacou primeiro dá PK; ${R.ABATES_CAVEIRA} abates assim numa caçada dão a caveira (${R.CAVEIRA_HORAS} h). Quem morre com caveira perde também a bag save. Matar quem atacou, um agressivo ou um caveira dá Hero.</li>
        <li>Cada vítima conta uma vez por dia; abates entre contas do mesmo aparelho não contam.</li></ul></details>`;
  }

  return {
    atualizar, receber, direto, morreu, perdeu, por, tirar, envolver, estadoRede, tagRemoto, metaSala, metaLobby, htmlAba, eventoServidor, bolsas, temBolsa,
    entrarPerigosa, vaiViajar, chegouMapa, semAnfitriao, seguirAnfitriao, equipTravado, avisoEquip,
    emInstancia, perigosa, caveira:() => R.temCaveira(pv()),
    // para o servidor: quem matou (conta) e a caçada Perigosa de um destino
    killerServidor:() => { const k = st.srvKiller; st.srvKiller = null; return k; },
    perigosaPara:d => st.hunt && st.hunt.mapa === d ? {inst:st.inst?.c || null} : null,
    autoProibido:() => perigosa(), bonus:() => perigosa() ? R.HUNTS.perigosa.bonus : 1,
    vezes:v => { if (!perigosa()) return v; const x = v * R.HUNTS.perigosa.bonus; return Math.floor(x) + (Math.random() < x % 1 ? 1 : 0); },
    estado:() => ({hunt:st.hunt, inst:st.inst, party:st.party, modo:{...st.modo}, protegidoAte:st.protegidoAte, pvp:{...pv()}}),
    _st:st,
  };
}
