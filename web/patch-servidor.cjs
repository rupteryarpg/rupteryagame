// Servidor autoritativo. Roda por último no build (depois do patch-pvp). Com conta logada, tudo que tem valor passa
// pelo servidor do jogo (Edge Function rp-jogo, regras em servidor/motor.js): abates viram pedidos e o servidor sorteia
// XP, ouro e saque; pegar, vender, comprar, equipar, consertar, guilda, andares e PvP são conferidos lá, e o estado que
// volta substitui o do aparelho. O save no navegador vira só cópia. Sem conta (testes headless, ?rede=local de
// convidado) o jogo continua local, como antes. window.__jogo só existe sem conta ou para conta de desenvolvedor.
const fs = require('node:fs');
function arquivo(f, fn) {
  let s = fs.readFileSync(f, 'utf8');
  const troca = (a, b) => {
    const n = s.split(a).length - 1;
    if (n !== 1) throw Error(`Servidor (${f}): âncora ${n === 0 ? 'ausente' : 'repetida'}: ` + a.slice(0, 90));
    s = s.replace(a, () => b);
  };
  const talvez = (a, b) => { if (s.split(a).length - 1 === 1) { s = s.replace(a, () => b); return true; } return false; };
  fn(troca, talvez, () => s, v => { s = v; });
  fs.writeFileSync(f, s);
}

arquivo('src/main.js', (troca, talvez, ler, por) => {
  if (ler().includes("from './servidor/cliente.js'")) throw Error('Servidor já instalado');
  por("import { rpServidor } from './online/account.js';\nimport { criarCliente as rpCriarCliente } from './servidor/cliente.js';\n" + ler());

  // ---- estado do servidor: o que volta substitui o save local
  troca("function gravar() { sujo = false; try { gameStorage.setItem(SAVE_K, JSON.stringify(SAVE)); } catch (e) {} }", `function gravar() { sujo = false; try { gameStorage.setItem(SAVE_K, JSON.stringify(SAVE)); } catch (e) {} }
// ---- servidor do jogo (com conta). SRV é o cliente do personagem aberto; sem conta fica null e o jogo é só local.
let SRV = null, rpSrvAviso = 0, rpAvisoLimite = 0, rpDesgaste = {}, rpDesgasteT = null, rpRanking = null, rpRankingT = 0;
const RP_CAMPOS = ['ouro', 'mochila', 'equip', 'nivel', 'durabilidade', 'pets', 'montarias', 'pet', 'montaria', 'cacadas', 'guilda', 'andares', 'pvp'];
function rpCamposServidor(e) {
  for (const k of RP_CAMPOS) if (e[k] !== undefined) SAVE[k] = structuredClone(e[k]);
  SAVE.stats ||= {};
  for (const k of ['abatidos', 'tipos', 'vendas']) if (e.stats?.[k]) SAVE.stats[k] = {...e.stats[k]};
  if (Number.isFinite(e.stats?.supremas)) SAVE.stats.supremas = e.stats.supremas;
  for (const [id, v] of Object.entries(rpDesgaste)) if (v < (SAVE.durabilidade[id] ?? 100)) SAVE.durabilidade[id] = v; // desgaste ainda não enviado
}
function rpAplicarServidor(e) {
  if (!e || !SRV || PERFIL_ATUAL === null || !heroi) return;
  const n = heroi.nome, antes = SAVE.nivel[n]?.lv || 1;
  rpCamposServidor(e); recalcular(); marcarInv(); gravar();
  $('#ouroN').textContent = rpGoldInfinito ? '∞' : SAVE.ouro;
  const depois = SAVE.nivel[n]?.lv || 1;
  if (depois > antes) subiuNivel(n, antes, depois);
}
function rpEventoServidor(e) {
  if (e?.t !== 'pvp_credito') return;
  const txt = !e.contou ? \`Abate de \${e.vitima} confirmado pelo servidor (não conta para o ranking hoje)\`
    : e.tipo === 'pk' ? \`Abate de \${e.vitima} confirmado: +1 PK\${e.caveira ? '. Você ganhou a caveira!' : ''}\` : \`Abate de \${e.vitima} confirmado: +1 Hero\`;
  mensagem(txt + (e.itens ? \` · +\${e.itens} item(ns) do saque\` : '') + (e.perdidos ? \` (\${e.perdidos} não couberam)\` : ''), 3.4);
}
function rpErroServidor(e, fatal) {
  if (performance.now() < rpSrvAviso) return; rpSrvAviso = performance.now() + 8000;
  mensagem(fatal ? (e?.status === 401 ? 'Sua sessão acabou: entre de novo para o progresso valer' : (e?.message || 'O servidor do jogo recusou o pedido'))
    : 'Sem conexão com o servidor do jogo: o progresso só conta quando a conexão voltar', 3);
}
// ação que a tela já mostrou (otimista): o servidor confirma ou o próximo estado desfaz
function rpOtim(a, chave = null) {
  if (!SRV) return;
  if (a.t === 'reparar') for (const id of a.ids || []) delete rpDesgaste[id];
  const cli = SRV;
  cli.pedir({h:heroi?.nome, ...a}, {otimista:true, chave}).then(r => { if (cli === SRV && r && !r.ok && r.msg && !r.rede) mensagem(r.msg, 2.2); });
}
function rpOrganizar() {
  if (!SRV || !heroi) return;
  rpOtim({t:'organizar', mochila:SAVE.mochila.map(s => s ? {id:s.id, n:s.n} : null), equip:{...SAVE.equip[heroi.nome]}}, 'organizar');
}
function rpGastou(id, v) {
  rpDesgaste[id] = v; if (rpDesgasteT) return;
  rpDesgasteT = setTimeout(() => { rpDesgasteT = null; const dur = rpDesgaste; rpDesgaste = {}; if (SRV && Object.keys(dur).length) SRV.pedir({t:'desgaste', dur}); }, 3000);
}
// abate: o servidor confere mapa, nível e ritmo, e sorteia XP, ouro e saque
function rpAbateServidor(e) {
  const p = e.g.position.clone(), mapa = MAPA_ID, cli = SRV;
  cli.pedir({t:'abate', h:heroi.nome, tipo:e.tipo, nv:e.nivel, chefe:e.chefe ? 1 : 0}).then(r => {
    if (cli !== SRV) return;
    if (!r?.ok) { if (r?.msg === 'limite' && T > rpAvisoLimite) { rpAvisoLimite = T + 30; mensagem('Abates rápidos demais: o servidor segurou a recompensa', 2.4); } return; }
    rpMed('xp', r.xp); rpMed('ouro', r.ouro);
    if (MAPA_ID !== mapa) return;
    if (r.xp > 0) popXP(r.xp, p);
    for (const [d, id] of r.drops || []) if (ITENS[id] && (itemExclusivo(ITENS[id]) || lootPermitido(id))) criarDrop(id, p, d);
    if (r.bp?.mitico) mensagem('Mítico encontrado: Anel da Bênção!', 3);
    else if (r.bp?.liberou) mensagem('Bestiário completo! Drop do Anel da Bênção liberado.', 4);
    else if (r.bp?.figurinha) mensagem('Figurinha completa: ' + r.bp.nome, 2.5);
  });
}
// bolsa no chão: só vira item quando o servidor entrega
function rpPegarServidor(d) {
  if (d.pedindo || T < (d.esperaAte || 0)) return;
  if (!d.srv) { abrirBolsa(d); return; }
  d.pedindo = true; const cli = SRV;
  cli.pedir({t:'pegar', d:d.srv, vender:destinoSaque(d.id) === 'vender'}, {urgente:true}).then(r => {
    d.pedindo = false; if (cli !== SRV || !drops.includes(d)) return;
    const it = ITENS[d.id];
    if (r.ok) { if (r.vendido) pop(\`\${it.nome} +\${r.vendido} ouro\`, d.g.position, '#ffd36a', it.rar !== 'comum'); else pop('+ ' + it.nome, d.g.position, RAR[it.rar].cor, it.rar !== 'comum'); if (!d.aberta) abrirBolsa(d); }
    else if (r.msg === 'cheia') { d.esperaAte = T + 3; if (T > avisoCheia) { mensagem('Mochila cheia', 1.2); avisoCheia = T + 4; } }
    else if (r.rede) d.esperaAte = T + 5;
    else if (!d.aberta) abrirBolsa(d); // a bolsa não existe mais no servidor
  });
}
function rpViajarServidor(destino) {
  if (!SRV) return;
  const pg = rpPvP?.perigosaPara?.(destino);
  SRV.pedir({t:'viajar', mapa:destino, perigosa:!!pg, inst:pg?.inst || null}, {urgente:true}).then(r => { if (!r.ok && !r.rede) mensagem(r.msg || 'O servidor recusou a viagem', 2.6); });
}
function rpBuscarRanking() {
  if (performance.now() < rpRankingT) return; rpRankingT = performance.now() + 60000;
  rpServidor()?.ranking().then(l => { rpRanking = l; }).catch(() => { rpRankingT = 0; });
}
// ganchos que os módulos (guilda, PvP, lojas) usam; sem conta todos viram nada
function rpApiServidor() {
  return {
    srv:a => rpOtim(a), srvAtivo:() => !!SRV, uid:() => (SRV && rpServidor()?.uid) || null,
    srvMorte:() => { if (!SRV || !heroi) return; const k = rpPvP?.killerServidor?.(); SRV.pedir({t:'morte', h:heroi.nome, pvp:k?.k ? k : null}, {otimista:true, urgente:true}); },
    aoChegarPerigosa:c => { if (SRV) SRV.pedir({t:'viajar', mapa:MAPA_ID, perigosa:true, inst:c}, {urgente:true}); },
    rankingServidor:() => { if (!SRV) return null; rpBuscarRanking(); return rpRanking; },
  };
}
setInterval(() => SRV?.ociosoPing(), 10000);`);
  troca("window.rpFlushGame = () => gravar();", "window.rpFlushGame = () => { gravar(); return SRV?.esvaziar(); };");

  // ---- abate
  troca("    ganharXP(Math.max(1, Math.round((this.xp ?? this.T.xp) * recompensa * (rpPvP?.bonus() || 1))), this.g.position);",
    "    if (SRV) rpAbateServidor(this); else {\n    ganharXP(Math.max(1, Math.round((this.xp ?? this.T.xp) * recompensa * (rpPvP?.bonus() || 1))), this.g.position);");
  troca("    else if(bp.figurinha)mensagem('Figurinha completa: '+bp.nome,2.5);\n    marcarInv();salvar(); rpAndares?.aoMatar(this);",
    "    else if(bp.figurinha)mensagem('Figurinha completa: '+bp.nome,2.5);\n    }\n    marcarInv();salvar(); rpAndares?.aoMatar(this);");
  troca(" criarDrop:(id,p)=>criarDrop(id,p), ouro:(v,p)=>{SAVE.ouro+=v;", " criarDrop:(id,p)=>SRV?null:criarDrop(id,p), ouro:(v,p)=>{if(SRV){faiscasOuro(p,40,1);return;}SAVE.ouro+=v;");
  troca("SAVE.stats.supremas++;", "SAVE.stats.supremas++;if(SRV)SRV.pedir({t:'suprema'});");

  // ---- saque no chão
  troca("function criarDrop(id, p) {", "function criarDrop(id, p, srv = null) {");
  troca("scene.add(g); drops.push({id, g, m, t0:T, aberta:0});", "scene.add(g); drops.push({id, g, m, t0:T, aberta:0, srv});");
  troca("    if (H.vivo && dist < raio && u > .5) {\n", "    if (H.vivo && dist < raio && u > .5) {\n      if (SRV) { rpPegarServidor(d); continue; }\n");
  troca("function recolherSaque() {\n", "function recolherSaque() {\n  if (SRV) { for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; if (!d.aberta && d.srv && !d.pedindo) SRV.pedir({t:'pegar', d:d.srv, vender:destinoSaque(d.id) === 'vender'}); tirarDrop(i); } return; }\n");

  // ---- mochila, equipamento, venda, poção, conserto, diário, pets
  troca("function vender(id, n = 1, onde) {\n", "function vender(id, n = 1, onde, rpI = -1) {\n  if (SRV) rpOtim({t:'vender', id, n, i:rpI});\n");
  troca("const v = vender(sl.id, sl.n || 1);", "const v = vender(sl.id, sl.n || 1, undefined, selInv.k);");
  troca("SAVE.mochila = SAVE.mochila.map(x => { if (x && destinoSaque(x.id) === 'vender') { n += x.n || 1; v += vender(x.id, x.n || 1); return null; } return x; });",
    "SAVE.mochila = SAVE.mochila.map((x, rpI) => { if (x && destinoSaque(x.id) === 'vender') { n += x.n || 1; v += vender(x.id, x.n || 1, undefined, rpI); return null; } return x; });");
  troca("if (s) { mensagem(`Excluído: ${ITENS[s.id].nome}`, 1.4);", "if (s) { rpOtim({t:'excluir', id:s.id, n:s.n, i:selInv.k}); mensagem(`Excluído: ${ITENS[s.id].nome}`, 1.4);");
  troca("SAVE.mochila = SAVE.mochila.map(x => x && !lootPermitido(x.id) ? null : x);",
    "SAVE.mochila = SAVE.mochila.map((x, rpI) => { if (x && !lootPermitido(x.id)) { rpOtim({t:'excluir', id:x.id, n:x.n, i:rpI}); return null; } return x; });");
  troca("  const antigo = eq[slot]; eq[slot] = s.id; SAVE.mochila[i] = antigo ? {id:antigo, n:1} : null;\n  recalcular(); salvar(); return true;",
    "  const antigo = eq[slot]; eq[slot] = s.id; SAVE.mochila[i] = antigo ? {id:antigo, n:1} : null;\n  recalcular(); salvar(); rpOrganizar(); return true;");
  troca("SAVE.mochila[i] = {id, n:1}; eq[slot] = null; recalcular(); salvar(); return true;", "SAVE.mochila[i] = {id, n:1}; eq[slot] = null; recalcular(); salvar(); rpOrganizar(); return true;");
  troca("    else { SAVE.mochila[de.k] = b; SAVE.mochila[para.k] = a; }\n    salvar();", "    else { SAVE.mochila[de.k] = b; SAVE.mochila[para.k] = a; }\n    salvar(); rpOrganizar();");
  troca("[eq[de.k], eq[para.k]] = [eq[para.k], eq[de.k]]; salvar();", "[eq[de.k], eq[para.k]] = [eq[para.k], eq[de.k]]; salvar(); rpOrganizar();");
  troca("  if (--s.n <= 0) SAVE.mochila[i] = null;\n", "  rpOtim({t:'usar', id:s.id, i});\n  if (--s.n <= 0) SAVE.mochila[i] = null;\n");
  troca("  recalcular(); salvar(); marcarInv(); mensagem(`${ITENS[id].nome} reparado por ${custo} ouro.`, 1.8); return true;",
    "  rpOtim({t:'reparar', ids:[id]}); recalcular(); salvar(); marcarInv(); mensagem(`${ITENS[id].nome} reparado por ${custo} ouro.`, 1.8); return true;");
  troca("    if (depois !== antes) SAVE.durabilidade[id] = depois;", "    if (depois !== antes) { SAVE.durabilidade[id] = depois; if (SRV) rpGastou(id, depois); }");
  troca("SAVE.ouro += c.ouro; SAVE.cacadas[c.id] = 1; salvar(true);", "rpOtim({t:'cacada', id:c.id}); SAVE.ouro += c.ouro; SAVE.cacadas[c.id] = 1; salvar(true);");
  troca("if (t === 'pet') SAVE.pet = on ? id : null; else { if (montado) montar(false); SAVE.montaria = on ? id : null; }",
    "if (t === 'pet') SAVE.pet = on ? id : null; else { if (montado) montar(false); SAVE.montaria = on ? id : null; } rpOtim({t:'pet', tipo:t, id:on ? id : null});");
  troca("if (a.dataset.certeza) { SAVE = saveNovo();", "if (a.dataset.certeza) { rpOtim({t:'reiniciar'}); SAVE = saveNovo();");

  // ---- viagem: o servidor sabe em que mapa o herói está (e se é Perigosa)
  troca("  VIAGEM.ativa = true; rpPvP?.vaiViajar(destino);", "  VIAGEM.ativa = true; rpPvP?.vaiViajar(destino); rpViajarServidor(destino);");

  // ---- módulos recebem os ganchos do servidor
  troca("rpGuilda = criarGuilda({\n", "rpGuilda = criarGuilda({...rpApiServidor(),\n");
  troca("rpPvP = criarPvP({\n", "rpPvP = criarPvP({...rpApiServidor(),\n");
  troca("const lojasCidade = criarLojas({\n", "const lojasCidade = criarLojas({...rpApiServidor(),\n");

  // ---- personagem do altar: o estado vem do servidor antes de entrar (sem servidor, não entra)
  troca("  const chave = chaveSave(slot);\n", `  const chave = chaveSave(slot);
  const rpConta = rpServidor();
  let rpCli = null, rpEstado = null;
  if (rpConta) {
    if (SRV) await SRV.esvaziar();
    rpCli = rpCriarCliente({invocar:rpConta.invocar, slot, amb:rpConta.amb,
      aoEstado:e => { if (rpCli === SRV) rpAplicarServidor(e); }, aoEvento:e => { if (rpCli === SRV) rpEventoServidor(e); }, aoErro:(e, f) => { if (rpCli === SRV) rpErroServidor(e, f); }});
    rpEstado = (await rpCli.carregar({novo:!!novo, heroi:perfil.heroi, nome:perfil.nome})).estado;
  }
`);
  troca("  SAVE.durabilidade ||= {};\n  SAVE_K = chave;\n", `  SAVE.durabilidade ||= {};
  if (rpCli) { SRV?.parar(); SRV = rpCli; rpDesgaste = {}; rpCamposServidor(rpEstado); SAVE.mapa = MAPAS[rpEstado.mapaServidor] ? rpEstado.mapaServidor : 'cidade'; }
  else if (SRV) { SRV.parar(); SRV = null; }
  SAVE_K = chave;
`);

  // ---- menu da equipe: com conta, o servidor confere (app_metadata) e aplica
  talvez("pegar:async id=>{if(!await rpPermitirDev())return false;const ok=pegar(id,1);", "pegar:async id=>{if(!await rpPermitirDev())return false;if(SRV)SRV.pedir({t:'dev_item',id,n:1});const ok=pegar(id,1);");
  talvez("rpGoldInfinito=!rpGoldInfinito;if(rpGoldInfinito)SAVE.ouro=Math.max(1000000000,SAVE.ouro);", "rpGoldInfinito=!rpGoldInfinito;if(rpGoldInfinito)SAVE.ouro=Math.max(1000000000,SAVE.ouro);if(rpGoldInfinito&&SRV)SRV.pedir({t:'dev_ouro'});");
  talvez("ganharXP(xp);salvar(true);return {ok:true,msg:personagem.nome+' agora", "ganharXP(xp);if(SRV)SRV.pedir({t:'dev_nivel',h:personagem.nome,lv:n});salvar(true);return {ok:true,msg:personagem.nome+' agora");

  // ---- window.__jogo: só sem conta (testes) ou para conta de desenvolvedor
  troca("  window.__jogo = {pvp:() => rpPvP,", "  const rpJogo = {pvp:() => rpPvP,");
  troca("online:{ONLINE, REMOTOS, EU, ligarRede, criarSala, entrarNaSala, sairDaSala, convidar, abrirGrupo}};",
    "online:{ONLINE, REMOTOS, EU, ligarRede, criarSala, entrarNaSala, sairDaSala, convidar, abrirGrupo}};\n"
    + "  window.rpJogoPronto = true; window.rpCongelar = v => { congelado = v; };\n"
    + "  { const c = rpServidor(); if (!c || c.teste) window.__jogo = rpJogo; else rpVerificarDev().then(ok => { if (ok) window.__jogo = rpJogo; }).catch(() => {}); }");
  troca("lobby:()=>lobbyPersonagens, abrirLobby:abrirLobbyDePersonagens,", "lobby:()=>lobbyPersonagens, entrarAltar:iniciarPersonagemDoAltar, abrirLobby:abrirLobbyDePersonagens,");
});

arquivo('src/online/account.js', (troca, talvez, ler, por) => {
  por(ler().replaceAll('window.__jogo?.congelar?.(', 'window.rpCongelar?.('));
  if (ler().includes('__jogo')) throw Error('Servidor: account.js ainda usa window.__jogo');
  por(ler() + `
// ---- servidor do jogo (Edge Function rp-jogo): só com a conta aberta. O jogo manda as ações por aqui.
export function rpServidor(){
 if(!started||!uid)return window.rpServidorTeste||null; // sem conta: só o servidor falso dos testes headless
 return {uid,amb:TABLE==='rupterya_test_account_saves'?'teste':'principal',
  async invocar(body){
   const {data,error}=await client.functions.invoke('rp-jogo',{body});
   if(error){let det=null;try{det=await error.context?.json?.();}catch{}const e=new Error(det?.erro||'Servidor do jogo indisponível.');e.status=error.context?.status||0;e.det=det;throw e;}
   return data;
  },
  async ranking(){
   const temp=new Date().toISOString().slice(0,7),q=c=>client.from('rp_pvp_ranking').select('nome,pk,hero').eq('temporada',temp).gt(c,0).order(c,{ascending:false}).limit(10);
   const [a,b]=await Promise.all([q('pk'),q('hero')]);if(a.error||b.error)throw a.error||b.error;
   const m=new Map();for(const r of [...a.data,...b.data])m.set(r.nome+'|'+r.pk+'|'+r.hero,r);return [...m.values()];
  }};
}
const rpExcluirLocal=window.rpExcluirPersonagem;
window.rpExcluirPersonagem=async slot=>{const ok=await rpExcluirLocal(slot);const s=rpServidor();if(ok&&s){try{await s.invocar({op:'apagar',slot,amb:s.amb});}catch{}}return ok;};
`);
});

arquivo('index.html', troca => troca('if(!window.__jogo&&!document.getElementById("rpAccountGate")){', 'if(!window.rpJogoPronto&&!document.getElementById("rpAccountGate")){'));
console.log('Servidor autoritativo ligado: abates, saque, loja, mochila, guilda, andares e PvP passam pelo rp-jogo com conta.');
