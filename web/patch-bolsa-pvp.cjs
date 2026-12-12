// Bolsa de saque do PvP (src/pvp/bolsas.js): liga o módulo ao jogo. Quem morre numa caçada Perigosa deixa o saque numa
// bolsa no chão; qualquer caçador da caçada revista (itens revelados um a um, como no Tarkov) e pega o que quiser.
// As regras, o servidor e a janela são arquivos próprios (src/pvp/bolsa-regras.js, src/pvp/bolsas.js,
// servidor/motor.js, supabase/migrations/005_bolsas_pvp.sql); aqui ficam só os ganchos em src/main.js.
const fs = require('node:fs');
let total = 0;
function trocar(s, a, b, rotulo) {
  if (s.split(a).length !== 2) throw Error('[bolsa-pvp] ' + rotulo + ': âncora não única (' + (s.split(a).length - 1) + '): ' + a.slice(0, 110));
  total++; return s.replace(a, () => b);
}
let s = fs.readFileSync('src/main.js', 'utf8');
// o que o módulo de PvP precisa do jogo para desenhar a bolsa e a janela
s = trocar(s, "rpPvP = criarPvP({...rpApiServidor(),", "rpPvP = criarPvP({...rpApiServidor(),\n camera, itens:ITENS, ic, corRaridade:r=>RAR[r]?.cor||'#b9b3a5', nomeRaridade:r=>RAR[r]?.nome||'Comum', malhaBolsa,\n vagasMochila:()=>SAVE.mochila.filter(x=>!x).length, cabeNaMochila:rpCabeNaMochila, telaAberta:()=>invAberto()||grupoAberto(), srvBolsas:()=>rpSrvBolsas,", 'api do PvP');
s = trocar(s, "function pegar(id, n = 1) {", `// cabe na mochila? (mesma conta do pegar, sem mexer em nada)
function rpCabeNaMochila(id, n = 1) {
  const it = ITENS[id]; if (!it) return false; if (it.tipo === 'pet' || it.tipo === 'montaria') return true;
  const pilha = it.pilha || 1; let livre = 0;
  for (const x of SAVE.mochila) livre += !x ? pilha : x.id === id ? Math.max(0, pilha - x.n) : 0;
  return livre >= n;
}
function pegar(id, n = 1) {`, 'cabe na mochila');
// servidor: pedido que espera a resposta (pegar da bolsa), consulta de leitura (listar as bolsas) e a morte com o lugar
s = trocar(s, "srv:a => rpOtim(a), srvAtivo:() => !!SRV,", "srv:a => rpOtim(a), srvAtivo:() => !!SRV,\n    srvPedir:a => SRV ? SRV.pedir({h:heroi?.nome, ...a}, {urgente:true}) : Promise.resolve({ok:false, msg:'Sem servidor.'}),\n    srvConsultar:op => SRV ? SRV.consultar(op) : Promise.resolve(null),", 'pedidos ao servidor');
s = trocar(s, "SRV.pedir({t:'morte', h:heroi.nome, pvp:k?.k ? k : null},", "SRV.pedir({t:'morte', h:heroi.nome, pvp:k?.k ? k : null, x:Math.round(H.pos.x * 100) / 100, z:Math.round(H.pos.z * 100) / 100},", 'lugar da morte');
// o servidor publicado já tem as bolsas? (uma Edge Function antiga não manda 'recursos': aí o saque segue indo para quem matou)
s = trocar(s, "let rpSrvMel = false;", "let rpSrvMel = false, rpSrvBolsas = false;", 'servidor com bolsas: variável');
s = trocar(s, "rpSrvMel = e.melhorias !== undefined; melGuardar();", "rpSrvMel = e.melhorias !== undefined; melGuardar(); rpSrvBolsas = !!e.recursos?.bolsas;", 'servidor com bolsas: leitura');
s = trocar(s, "function rpEventoServidor(e) {\n", "function rpEventoServidor(e) {\n  if (rpPvP?.eventoServidor?.(e)) return;   // bolsas de PvP: criada, lista nova, item que chegou\n", 'recados do servidor');
// na Perigosa o saque cai na hora da morte (antes, só quando o jogador clicava em reviver)
s = trocar(s, "rpGuilda?.morreu();rpPvP?.morreu();", "rpGuilda?.morreu();rpPvP?.morreu();rpGuilda?.caiu?.();", 'saque cai na morte');
fs.writeFileSync('src/main.js', s);
console.log('[bolsa-pvp] ' + total + ' trocas em src/main.js OK');
