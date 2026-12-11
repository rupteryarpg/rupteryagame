// O ambiente de testes (esta versão do lobby) usava a rede de laboratório: só abas do mesmo navegador se enxergavam,
// então dois jogadores em computadores diferentes nunca se encontravam. Agora ele usa a rede de verdade (Supabase
// Realtime), mas em canais próprios ("rupterya-teste"), separados dos canais do site principal ("rupterya"): quem
// testa só encontra quem também está no ambiente de testes. ?rede=local continua valendo para os testes entre abas.
// Roda depois do patch-monstros e antes do patch-salao.
const fs = require('node:fs');
function arquivo(f, fn) {
  let s = fs.readFileSync(f, 'utf8');
  const troca = (a, b) => {
    const n = s.split(a).length - 1;
    if (n !== 1) throw Error(`Rede de teste (${f}): âncora ${n === 0 ? 'ausente' : 'repetida'}: ` + a.slice(0, 90));
    s = s.replace(a, () => b);
  };
  fn(troca, () => s);
  fs.writeFileSync(f, s);
}
arquivo('src/main.js', troca => {
  troca("const REDE_LOCAL = true;", "const REDE_LOCAL = new URLSearchParams(location.search).get('rede') === 'local';");
  // quem procura caçada pergunta para todos no lobby; a resposta volta como recado direto
  troca("  else if (tipo === 'convite') mostrarConvite(d);\n", "  else if (tipo === 'convite') mostrarConvite(d);\n  else if (tipo === 'pergunta') { if (d?.pvp) rpPvP?.direto(d); }\n");
});
arquivo('src/online/supabase.js', troca => {
  troca("const LOBBY = 'rupterya:lobby';", "const ESPACO = 'rupterya-teste', LOBBY = ESPACO + ':lobby';");
  troca("cliente.channel('rupterya:sala:' + codigo,", "cliente.channel(ESPACO + ':sala:' + codigo,");
});
