// Salão da Guilda compartilhado: quem está no salão vê os outros jogadores que estão nele (src/salao/). O jogo enche
// um salão até o total e só então abre o seguinte. Roda por último, depois do patch-monstros.
// O salão é um canal de rede à parte da sala do grupo: só presença e posição dos heróis. A sala do grupo (party,
// convites, caçada em dupla, caçada Perigosa) continua como era e pode estar aberta ao mesmo tempo.
const fs = require('node:fs');
function arquivo(f, fn) {
  let s = fs.readFileSync(f, 'utf8');
  const troca = (a, b) => {
    const n = s.split(a).length - 1;
    if (n !== 1) throw Error(`Salão (${f}): âncora ${n === 0 ? 'ausente' : 'repetida'}: ` + a.slice(0, 90));
    s = s.replace(a, () => b);
  };
  fn(troca, () => s);
  fs.writeFileSync(f, s);
}

arquivo('src/main.js', (troca, ler) => {
  if (ler().includes("from './salao/salao.js'")) throw Error('Salão já instalado');
  troca("import { criarPvP } from './pvp/pvp.js';\nlet rpPvP = null;\n",
    "import { criarPvP } from './pvp/pvp.js';\nlet rpPvP = null;\nimport { criarSalao } from './salao/salao.js';\nlet rpSalao = null;\n");

  // ---- presença: cada um anuncia no lobby o salão em que está (é por aí que quem chega conta as vagas)
  troca("sala:ONLINE.codigo, ...(rpPvP?.metaLobby() || {})});", "sala:ONLINE.codigo, sl:rpSalao?.numero() || undefined, ...(rpPvP?.metaLobby() || {})});");
  troca("  else if (tipo === 'conexao') estadoRede(d === 'ok' ? 'ok' : 'erro');\n",
    "  else if (tipo === 'conexao') estadoRede(d === 'ok' ? 'ok' : 'erro');\n"
    + "  else if (tipo === 'salao:membros' || tipo === 'salao:msg') rpSalao?.evento(tipo.slice(6), d);\n");

  // ---- a posição do herói é a mesma mensagem na sala do grupo e no salão
  troca("    enviarSala({t:'h',...rpMovLocal(),...(rpPvP?.estadoRede() || {}),i:EU.id, nm:EU.nome, n:heroi.nome, mp:MAPA_ID, x:Math.round(H.pos.x * 100), z:Math.round(H.pos.z * 100), r:Math.round(H.rot * 100), vi:Math.ceil(H.vida), vm:H.vidaMax, d:H.vivo ? 0 : 1, o:ouroAtivo() ? 1 : 0, v:envenenado() ? 1 : 0});\n",
    "    enviarSala(rpPoseH());\n");
  troca("// manda o próprio herói, a foto dos mortos (anfitrião) e o dano juntado (quem entrou)\nfunction tickRede() {\n",
    "function rpPoseH() { return {t:'h',...rpMovLocal(),...(rpPvP?.estadoRede() || {}),i:EU.id, nm:EU.nome, n:heroi.nome, mp:MAPA_ID, x:Math.round(H.pos.x * 100), z:Math.round(H.pos.z * 100), r:Math.round(H.rot * 100), vi:Math.ceil(H.vida), vm:H.vidaMax, d:H.vivo ? 0 : 1, o:ouroAtivo() ? 1 : 0, v:envenenado() ? 1 : 0}; }\n"
    + "// manda o próprio herói, a foto dos mortos (anfitrião) e o dano juntado (quem entrou)\nfunction tickRede() {\n");
  troca("  if (ONLINE.convite && T > ONLINE.conviteAte) fecharConvite();\n  if (!ONLINE.sala) return;\n",
    "  if (ONLINE.convite && T > ONLINE.conviteAte) fecharConvite();\n  rpSalao?.tick();\n  if (!ONLINE.sala) return;\n");

  // ---- quem está na tela: os da sala do grupo e os do salão
  troca("  const ids = new Set(ONLINE.membros.map(m => m.id));\n", "  const ids = new Set([...ONLINE.membros, ...(rpSalao?.membros() || [])].map(m => m.id));\n");
  troca("  for (const id of [...REMOTOS.keys()]) removerRemoto(id, false);\n  if (convidado) limparEsqueletos();",
    "  for (const id of [...REMOTOS.keys()]) { if (rpSalao?.tem(id)) REMOTOS.get(id).salao = true; else removerRemoto(id, false); } // quem está no salão continua na tela\n  if (convidado) limparEsqueletos();");
  troca("    else removerRemoto(m.i, true);\n  }\n}\n// ---- sala\n",
    "    else if (rpSalao?.tem(m.i)) { const r = REMOTOS.get(m.i); if (r) r.salao = true; mensagem(`${r?.nome || 'Alguém'} saiu do grupo`, 2); }\n    else removerRemoto(m.i, true);\n  }\n}\n// ---- sala\n");
  // os do salão entram e saem sem aviso (os avisos são para o grupo)
  troca("REMOTOS.set(m.i, r); mensagem(`${m.nm} entrou na caçada`, 2);", "REMOTOS.set(m.i, r); if (!m.sl) mensagem(`${m.nm} entrou na caçada`, 2);");
  troca("r.visto = T; r.fora = 0; r.pv = m.pv || null; rpPvP?.tagRemoto(r);", "r.visto = T; r.fora = 0; r.pv = m.pv || null; r.salao = !ONLINE.membros.some(k => k.id === m.i); rpPvP?.tagRemoto(r);");
  troca("if (T - r.visto > 8 || (r.fora && T - r.fora > 6)) { removerRemoto(id, true); continue; }", "if (T - r.visto > 8 || (r.fora && T - r.fora > 6)) { removerRemoto(id, !r.salao); continue; }");

  // ---- entra no salão ao chegar na guilda e sai ao viajar ou voltar para a escolha de personagem
  troca("  VIAGEM.ativa = true; rpPvP?.vaiViajar(destino);", "  VIAGEM.ativa = true; rpPvP?.vaiViajar(destino); rpSalao?.vaiViajar(destino);");
  troca("function abrirLobbyDePersonagens() {\n", "function abrirLobbyDePersonagens() {\n  rpSalao?.sair();\n");
  troca("// ações do jogador fora do quadro do jogo (teclas, toques e cliques) também enxergam os jogadores acertáveis\n",
    "rpSalao = criarSalao({EU, salaoMapa:'cidade', mapa:()=>MAPA_ID,\n"
    + " quer:()=>{const l=document.getElementById('rpLobby');return !!heroi&&MAPA_ID==='cidade'&&!VIAGEM.ativa&&!(l&&!l.hidden&&getComputedStyle(l).display!=='none');},\n"
    + " ligarRede, rede:()=>ONLINE.rede, lobby:()=>ONLINE.lobby, membrosSala:()=>ONLINE.membros, heroi:()=>heroi.nome,\n"
    + " pose:rpPoseH, marca:()=>[heroi.nome,Math.round(H.pos.x*100),Math.round(H.pos.z*100),Math.round(H.rot*100),heroi.anim.loco,H.vivo?0:1].join('|'),\n"
    + " heroiRemoto, remotos:()=>REMOTOS, removerRemoto, presentes:()=>atualizarMembros(ONLINE.membros), avisarLobby, msg:mensagem,\n"
    + "});\n"
    + "// ações do jogador fora do quadro do jogo (teclas, toques e cliques) também enxergam os jogadores acertáveis\n");
  troca("const rpJogo = {pvp:() => rpPvP, ", "const rpJogo = {pvp:() => rpPvP, salao:() => rpSalao, ");

  // ---- janela do grupo: quem da lista está no mesmo salão
  troca("${p.sala ? ' · numa sala' : ''}</small>", "${p.sala ? ' · numa sala' : ''}${p.sl ? (p.sl === rpSalao?.numero() ? ' · no seu salão' : ' · salão ' + p.sl) : ''}</small>");
});
