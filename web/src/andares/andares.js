// Andares do Cemitério no jogo: chefe de cada andar (surge quando o herói chega perto do covil), portão trancado até o
// chefe cair, barra de vida do chefe, Vampiro (rouba vida) e o bônus das armas de prata. As regras estão em regras.js.
import * as R from './regras.js';
import './andares.css';

export function criarAndares(api) {
  const $ = id => document.getElementById(id);
  const prog = () => { const s = api.save(); s.andares = R.completarAndares(s.andares); return s.andares; };
  const st = {mapa:null, chefe:null, volta:{}, avisoPrata:0, proxUi:0};
  const barra = document.createElement('div'); barra.id = 'rpChefe'; barra.hidden = true;
  barra.innerHTML = '<b id="rpChefeNome"></b><span id="rpChefeNivel"></span><i><u id="rpChefeVida"></u></i>';
  document.body.append(barra);

  // o andar do Cemitério ou a área da Floresta em que o herói está (os dois têm chefe e portão)
  const andarAtual = () => R.areaDoMapa(api.mapa());
  const parte = a => R.REGIOES[a?.regiao || 'cemiterio'];

  // ---- portões: trancado = redemoinho apagado e placa dizendo quem guarda
  function pintarPortoes() {
    const a = andarAtual();
    for (const p of api.portais()) {
      if (!p.chefe || !p.destino) continue;
      const aberto = R.portaoAberto(prog(), p.destino), prox = R.areaDoMapa(p.destino);
      if (!prox) continue;
      if (p.rpAberto === aberto) continue;
      p.rpAberto = aberto;
      if (p.disco) {
        p.disco.material.uniforms.cor.value.set(aberto ? api.mapas[p.destino].portal : '#3a2626');
        p.disco.material.opacity = aberto ? 1 : .6;
      }
      p.tag.classList.toggle('rp-trancado', !aberto);
      p.tag.innerHTML = aberto ? `<b>${parte(prox).parte} ${prox.n} · ${prox.nome}</b><small>${prox.regiao === 'floresta' ? 'Seguir' : 'Descer'}</small>`
        : `<b>Portão trancado</b><small>Derrote ${a ? a.chefe.nome : 'o chefe'} para abrir</small>`;
    }
  }

  // ---- chefe: um por andar, perto do covil; volta 90 s depois de cair
  function chefeVivo() { return st.chefe && !st.chefe.morto && api.inimigos().includes(st.chefe) ? st.chefe : null; }
  function talvezChefe() {
    const a = andarAtual(); if (!a || !api.vivo() || api.convidado() || api.viajando()) return;
    const def = api.dados()?.chefe || a.chefe; if (!Number.isFinite(def?.x)) return;
    if (chefeVivo() || api.T() < (st.volta[a.mapa] || 0)) return;
    const p = api.pos();
    if (Math.hypot(p.x - def.x, p.z - def.z) > 22) return;
    st.chefe = api.criarChefe({tipo:def.tipo, x:def.x, z:def.z, r:0, nivel:def.nivel});
    if (st.chefe) api.msg(`${a.chefe.nome} desperta!`, 2.6);
  }

  function uiChefe() {
    const c = chefeVivo(), p = api.pos();
    const perto = c && Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z) < 26;
    barra.hidden = !perto || !api.jogando();
    if (barra.hidden) return;
    $('rpChefeNome').textContent = c.chefe.nome; $('rpChefeNivel').textContent = 'Nível ' + c.nivel;
    $('rpChefeVida').style.width = Math.max(0, c.vida / c.max * 100) + '%';
  }

  function atualizar() {
    const mapa = api.mapa();
    if (mapa !== st.mapa && !api.viajando()) { st.mapa = mapa; st.chefe = null; for (const p of api.portais()) p.rpAberto = undefined; }
    if (!mapa || api.viajando()) { barra.hidden = true; return; }
    talvezChefe();
    if (performance.now() > st.proxUi) { st.proxUi = performance.now() + 120; pintarPortoes(); uiChefe(); }
  }

  return {
    atualizar,
    configurarMapas:R.configurarMapas,
    itensDePrata:R.itensDePrata,
    // o portão do chefe só deixa passar depois que o chefe do andar cai
    portaoAberto(p) { return !p.chefe || R.portaoAberto(prog(), p.destino); },
    avisoPortao() {
      const a = andarAtual();
      if (a?.regiao === 'floresta') return `A passagem está fechada: derrote ${a.chefe.nome} para seguir mais fundo na floresta.`;
      return `O portão está trancado: derrote ${a ? a.chefe.nome : 'o chefe do andar'} para descer.`;
    },
    // ganchos do inimigo
    aoCriar(e, saida, op) {
      if (!op?.chefe) return;
      const a = andarAtual(), def = a?.chefe || {nome:'Chefe'}, m = R.multChefe(def);
      e.chefe = def;
      e.T = {...e.T, nome:def.nome, bruto:true, visao:Math.max(e.T.visao || 12, 16)};
      e.vida = e.max = Math.round(e.max * m.vida); e.danoAtaque = Math.round(e.danoAtaque * m.dano);
      e.armadura = e.armadura * m.armadura; e.xp = Math.round(e.xp * m.xp);
      e.escala = m.escala * (e.T.tamanho || 1); e.g.scale.setScalar(e.escala);
      if (e.mat) e.mat.color.set(def.final ? '#c9b7ff' : '#ffe2a6');
    },
    aoMatar(e) {
      if (!e.chefe) return;
      const a = andarAtual(); if (!a) return;
      st.volta[a.mapa] = api.T() + 90;
      const r = R.chefeDerrotadoArea(prog(), a);
      api.ouro(Math.round(e.nivel * R.multChefe(a.chefe).ouro), e.g.position);
      // armas de prata: a partir do andar 3, a primeira vitória garante uma da sua classe; depois, 20%
      if (a.regiao === 'cemiterio' && a.n >= 3 && (r.primeira || Math.random() < .2)) {
        const id = api.idItemNivel(R.armaPrataDe(api.classe()), e.nivel);
        if (api.itens[id]) api.criarDrop(id, e.g.position);
      }
      if (r.abriu) api.msg(`${a.chefe.nome} caiu! O portão para ${a.regiao === 'floresta' ? 'a Área' : 'o Andar'} ${r.abriu.n} (${r.abriu.nome}) se abriu.`, 5);
      else if (a.chefe.final && r.primeira) api.msg(`${a.chefe.nome} caiu! Você venceu ${a.regiao === 'floresta' ? 'o coração da Floresta' : 'o último andar do Cemitério'}.`, 5);
      else api.msg(`${a.chefe.nome} caiu!`, 2.6);
      for (const p of api.portais()) p.rpAberto = undefined;
      api.persistir();
    },
    // o vampiro cura parte do dano que causa
    drenar(de, n) {
      if (!de || de.tipo !== 'Vampiro' || de.morto || !(n > 0)) return;
      const cura = Math.max(1, Math.round(n * .3)); de.vida = Math.min(de.max, de.vida + cura);
      api.popEm('+' + cura, de.g.position, '#ff6b6b');
    },
    // dano do herói contra o monstro, pelas propriedades das armas (prata contra vampiro)
    fatorItem(e) {
      const f = R.fatorPropriedades(api.propriedades(), e?.tipo);
      if (f > 1 && performance.now() > st.avisoPrata) { st.avisoPrata = performance.now() + 2500; api.popEm('prata!', e.g.position, '#e8f2ff'); }
      return f;
    },
  };
}
