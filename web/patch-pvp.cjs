// PvP das caçadas Perigosas (fase 2). Roda depois do patch-visual. O módulo fica em src/pvp/.
// Liga: caçada Perigosa (sala online por caçada, troca de comando dos monstros), jogadores como alvos das habilidades
// enquanto o herói local age, golpes e mortes entre jogadores, equipamento travado fora do salão, automático desligado
// e +30% de XP e saque na Perigosa.
const fs = require('node:fs');
function arquivo(f, fn) {
  let s = fs.readFileSync(f, 'utf8');
  const troca = (a, b) => {
    const n = s.split(a).length - 1;
    if (n !== 1) throw Error(`PvP (${f}): âncora ${n === 0 ? 'ausente' : 'repetida'}: ` + a.slice(0, 90));
    s = s.replace(a, () => b);
  };
  fn(troca, () => s);
  fs.writeFileSync(f, s);
}

arquivo('src/main.js', (troca, ler) => {
  if (ler().includes("from './pvp/pvp.js'")) throw Error('PvP já instalado');
  troca("let rpGuilda = null;\n", "let rpGuilda = null;\nimport { criarPvP } from './pvp/pvp.js';\nlet rpPvP = null;\n");

  // ---- rede: estado PvP no herói, mensagens, presença
  troca("const metaLobby = () => ({id:EU.id, nome:EU.nome, heroi:heroi?.nome || 'Mago', nivel:heroi ? SAVE.nivel[heroi.nome].lv : 1, sala:ONLINE.codigo});",
    "const metaLobby = () => ({id:EU.id, nome:EU.nome, heroi:heroi?.nome || 'Mago', nivel:heroi ? SAVE.nivel[heroi.nome].lv : 1, sala:ONLINE.codigo, ...(rpPvP?.metaLobby() || {})});");
  troca("  if (!m || !ONLINE.sala) return;\n  if(m.t==='diagPing'", "  if (!m || !ONLINE.sala) return;\n  if (rpPvP?.receber(m)) return;\n  if(m.t==='diagPing'");
  troca("{id:EU.id, nome:EU.nome, heroi:heroi.nome, mapa:MAPA_ID, anfitriao:papel === 'anfitriao'}",
    "{id:EU.id, nome:EU.nome, heroi:heroi.nome, mapa:MAPA_ID, anfitriao:papel === 'anfitriao', ...(rpPvP?.metaSala() || {})}");
  troca("if (papel === 'convidado') { limparEsqueletos(); ONLINE.esperaAnfitriao = T + 10;", "if (papel === 'convidado') { limparEsqueletos(); ONLINE.esperaAnfitriao = T + (rpPvP?.emInstancia() ? 25 : 10);");
  troca("function mostrarConvite(d) {\n", "function mostrarConvite(d) {\n  if (d?.pvp) { rpPvP?.direto(d); return; } // recado da party da caçada Perigosa\n");
  troca("r.alvoPos.set(m.x / 100, 0, m.z / 100); r.alvoRot = m.r / 100; r.vida = m.vi; r.vidaMax = m.vm; r.visto = T; r.fora = 0;",
    "r.alvoPos.set(m.x / 100, 0, m.z / 100); r.alvoRot = m.r / 100; r.vida = m.vi; r.vidaMax = m.vm; r.visto = T; r.fora = 0; r.pv = m.pv || null; rpPvP?.tagRemoto(r);");
  troca("enviarSala({t:'h',...rpMovLocal(),", "enviarSala({t:'h',...rpMovLocal(),...(rpPvP?.estadoRede() || {}),");
  troca("    if (!ONLINE.viuAnfitriao && T > ONLINE.esperaAnfitriao) { sairDaSala(false); mensagem('Ninguém nessa sala: peça um convite novo', 2.6); }\n    else if (ONLINE.semAnfitriao && T - ONLINE.semAnfitriao > 8) { sairDaSala(false); mensagem('Quem criou a sala saiu: de volta à caçada sozinho', 2.6); }",
    "    if (!ONLINE.viuAnfitriao && T > ONLINE.esperaAnfitriao) { if (rpPvP?.semAnfitriao()) ONLINE.esperaAnfitriao = T + 3; else { sairDaSala(false); mensagem('Ninguém nessa sala: peça um convite novo', 2.6); } }\n"
    + "    else if (ONLINE.semAnfitriao && T - ONLINE.semAnfitriao > (rpPvP?.emInstancia() ? 2.5 : 8)) { if (rpPvP?.semAnfitriao()) ONLINE.semAnfitriao = T; else { sairDaSala(false); mensagem('Quem criou a sala saiu: de volta à caçada sozinho', 2.6); } }");
  troca("if (m.mp && m.mp !== MAPA_ID) { viajar(m.mp, true); return; }", "if (m.mp && m.mp !== MAPA_ID) { if (rpPvP?.seguirAnfitriao(m.mp) ?? true) viajar(m.mp, true); return; }");
  troca("if (ONLINE.papel === 'convidado') { if (T > avisoPortal) { mensagem('Na dupla, quem criou a sala escolhe o mapa', 2.2);",
    "if (ONLINE.papel === 'convidado' && !rpPvP?.emInstancia()) { if (T > avisoPortal) { mensagem('Na dupla, quem criou a sala escolhe o mapa', 2.2);");
  troca("  VIAGEM.ativa = true;\n  const origem = MAPA_ID, tela = $('#viagem');", "  VIAGEM.ativa = true; rpPvP?.vaiViajar(destino);\n  const origem = MAPA_ID, tela = $('#viagem');");
  troca("  chegar(origem);\n  SAVE.mapa = destino; salvar(true);", "  chegar(origem); rpPvP?.chegouMapa(destino);\n  SAVE.mapa = destino; salvar(true);");

  // ---- morte, automático, XP e saque
  troca("if (H.vida <= 0) { rpGuilda?.morreu();", "if (H.vida <= 0) { rpGuilda?.morreu();rpPvP?.morreu();");
  troca("function alternarAuto(on = !AUTO.on) {\n", "function alternarAuto(on = !AUTO.on) {\n  if (on && rpPvP?.autoProibido()) { mensagem('Na caçada Perigosa o automático fica desligado', 2.2); return; }\n");
  troca("ganharXP(Math.max(1, Math.round((this.xp ?? this.T.xp) * recompensa)), this.g.position);\n    soltarLoot(this.g.position, this.T.bruto ? 3 : this.T.distancia ? 2 : 1, this.nivel, recompensa);",
    "ganharXP(Math.max(1, Math.round((this.xp ?? this.T.xp) * recompensa * (rpPvP?.bonus() || 1))), this.g.position);\n    soltarLoot(this.g.position, (rpPvP ? rpPvP.vezes : v => v)(this.T.bruto ? 3 : this.T.distancia ? 2 : 1), this.nivel, recompensa);");

  // ---- equipamento e herói só se trocam no salão
  troca("  if (it.tipo === 'consumivel') return usarDe(i);\n", "  if (it.tipo === 'consumivel') return usarDe(i);\n  if (rpPvP?.equipTravado()) { rpPvP.avisoEquip(); return false; }\n");
  troca("function desequipar(slot, para = -1) {\n  const eq = SAVE.equip[heroi.nome], id = eq[slot]; if (!id) return false;",
    "function desequipar(slot, para = -1) {\n  const eq = SAVE.equip[heroi.nome], id = eq[slot]; if (!id) return false;\n  if (rpPvP?.equipTravado()) { rpPvP.avisoEquip(); return false; }");
  troca("const eq = SAVE.equip[heroi.nome]; if (SLOT_TIPO[de.k] === SLOT_TIPO[para.k]) {",
    "const eq = SAVE.equip[heroi.nome]; if (rpPvP?.equipTravado()) { rpPvP.avisoEquip(); ok = false; } else if (SLOT_TIPO[de.k] === SLOT_TIPO[para.k]) {");
  troca("async function trocar(n) {\n", "async function trocar(n) {\n  if (heroi && heroi.nome !== n && rpPvP?.perigosa()) { mensagem('Na caçada Perigosa o herói só se troca no Salão da Guilda', 2.4); return; }\n");

  // ---- jogadores como alvos: entram na lista dos monstros enquanto o herói local age
  troca("const podeAtacar = e => !!e && !e.morto && !e.sumir && !e.retornando && e.estado !== 'subindo' && !e.quase && esqs.includes(e);",
    "const podeAtacar = e => !!e && !e.morto && !e.sumir && !e.retornando && e.estado !== 'subindo' && !e.quase && (e.rpJogador || esqs.includes(e));");
  troca("const alvoVivo = e => e && !e.morto && !e.sumir && esqs.includes(e);", "const alvoVivo = e => e && !e.morto && !e.sumir && (e.rpJogador || esqs.includes(e));");
  troca("  T += dt;\n  rpAtualizarFeridas();", "  T += dt; rpPvP?.por(esqs);\n  rpAtualizarFeridas();");
  troca("  if (CFG.inimigos.length && ONLINE.papel !== 'convidado' && T >= proxSpawn", "  rpPvP?.tirar(esqs); // os monstros não enxergam os alvos de jogador\n  if (CFG.inimigos.length && ONLINE.papel !== 'convidado' && T >= proxSpawn");
  troca("  separar(); atualizarRaios(dt);", "  separar(); rpPvP?.por(esqs); atualizarRaios(dt);");
  troca("  hudHabs(); hudAlvo(); redesenharInv();", "  hudHabs(); hudAlvo(); redesenharInv(); rpPvP?.tirar(esqs); rpPvP?.atualizar(); // também roda em segundo plano");

  // na caçada Perigosa a party se forma no salão (convite e código levariam alguém para dentro sem passar pelo poder)
  const avisoParty = "if (rpPvP?.emInstancia()) { mensagem('Na caçada Perigosa a party se forma no salão, antes de entrar', 2.6); return false; }";
  troca("async function criarSala(copiar = true) {\n", "async function criarSala(copiar = true) {\n  " + avisoParty + "\n");
  troca("async function convidar(id) {\n", "async function convidar(id) {\n  " + avisoParty + "\n");
  troca("$('#entrarCodigo').addEventListener('click', () => entrarNaSala(", "$('#entrarCodigo').addEventListener('click', () => rpPvP?.emInstancia() ? mensagem('Na caçada Perigosa a party se forma no salão, antes de entrar', 2.6) : entrarNaSala(");
  // quadro do alvo: jogador em vez de criatura, sem a linha de armadura de monstro
  troca("[FAMILIA[tipoAtual]]||'Criatura';", "[FAMILIA[tipoAtual]]||(tipoAtual==='Jogador'?'Jogador · '+(e.r?.heroi||''):'Criatura');");
  troca("const c=document.createElement('div');c.className='rp-aff-label';c.textContent='Ataque '", "if(tipoAtual!=='Jogador'){const c=document.createElement('div');c.className='rp-aff-label';c.textContent='Ataque '");
  troca("rpAfinidades.appendChild(c);", "rpAfinidades.appendChild(c);}");
  troca("if(!lista.length){const n=document.createElement('span');n.className='rp-aff-label';n.textContent='Neutro a todos os tipos'", "if(!lista.length&&tipoAtual!=='Jogador'){const n=document.createElement('span');n.className='rp-aff-label';n.textContent='Neutro a todos os tipos'");
  troca("  window.__jogo = {H, C,", "  window.__jogo = {pvp:() => rpPvP, REMOTOS, ONLINE, H, C,");
  troca(" online:()=>({sala:!!ONLINE.sala,papel:ONLINE.papel}),", " online:()=>({sala:!!ONLINE.sala,papel:ONLINE.papel,inst:!!rpPvP?.emInstancia()}), pvp:()=>rpPvP,");
  troca("function laco() {", `// quem entrou vira quem comanda os monstros (a caçada Perigosa continua quando quem abriu sai)
function rpVirarAnfitriao() {
  if (ONLINE.papel === 'anfitriao') return;
  ONLINE.papel = 'anfitriao'; ONLINE.semAnfitriao = 0; ONLINE.viuAnfitriao = true;
  let mx = 0;
  for (const e of esqs) { if (e.boneco) { e.boneco = false; e.patrulhaCentro?.copy(e.g.position); e.quase = false; } mx = Math.max(mx, +e.id || 0); }
  proxIdEsq = Math.max(proxIdEsq, mx + 1); proxSpawn = T + .5; ONLINE.proxE = 0;
  ONLINE.sala?.atualizar({anfitriao:true}); avisarLobby(); renderGrupo();
}
rpPvP = criarPvP({
 scene, save:()=>SAVE, T:()=>T, mapa:()=>MAPA_ID, mapas:MAPAS, vivo:()=>!!heroi&&H.vivo, viajando:()=>VIAGEM.ativa,
 jogando:()=>{const l=document.getElementById('rpLobby');return !!heroi&&!(l&&!l.hidden&&getComputedStyle(l).display!=='none');},
 nivel:()=>heroi?SAVE.nivel[heroi.nome].lv:1, stats:()=>EST, heroi:()=>heroi?.nome, pos:()=>H.pos, esqs:()=>esqs, remotos:()=>REMOTOS, EU,
 online:()=>({sala:ONLINE.sala, codigo:ONLINE.codigo, papel:ONLINE.papel, membros:ONLINE.membros, lobby:ONLINE.lobby}),
 ligarRede, entrarNaSala, sairDaSala, enviar:m=>enviarSala(m), direto:(id,d)=>ONLINE.rede?.convidar(id,{...d,de:EU.id}), perguntar:d=>ONLINE.rede?.perguntar?.({...d,de:EU.id}),
 atualizarSala:d=>ONLINE.sala?.atualizar(d), avisarLobby, novoCodigo:gerarCodigo, virarAnfitriao:rpVirarAnfitriao,
 viajar:(d,txt)=>{VIAGEM.txt=txt;return Promise.resolve(viajar(d)).finally(()=>{VIAGEM.txt=null;});},
 naAreaSegura:()=>!!rpGuilda?.naAreaSegura(), autoOn:()=>AUTO.on, autoOff:()=>alternarAuto(false),
 ferir:(n,nv)=>ferir(n,null,nv), atordoar:s=>{H.rpAtordoadoAte=Math.max(H.rpAtordoadoAte||0,T+s);},
 marcarAlvo:a=>{ALVO.ultimo=a;ALVO.ultimoT=T;registrarCombate();}, popNum:(n,p,crit)=>rpPopDano(n,p,crit,false,'#ff9a7a',null),
 pegarItem:(id,n)=>pegar(id,n), itemExiste:id=>!!ITENS[id], avisoInv:t=>avisoInv(t), persistir:()=>salvar(true), msg:mensagem,
});
// ações do jogador fora do quadro do jogo (teclas, toques e cliques) também enxergam os jogadores acertáveis
usar = rpPvP.envolver(usar); inimigoSob = rpPvP.envolver(inimigoSob); fixarAlvo = rpPvP.envolver(fixarAlvo);
ordemAtacarMover = rpPvP.envolver(ordemAtacarMover); botaoAtaque = rpPvP.envolver(botaoAtaque);
function laco() {`);
});
