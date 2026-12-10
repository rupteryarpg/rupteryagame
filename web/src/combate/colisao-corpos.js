// A caminhada nao desloca NPCs: o primeiro corpo vivo interceptado pela trajetoria bloqueia a passagem.
// A verificacao usa o segmento (nao so o destino), impedindo atravessar monstros em quadros lentos.
export function bloquearPassagemPorCorpos(origem, destino, entidades, raioHeroi = .38, margem = .025) {
  const vx = destino.x - origem.x, vz = destino.z - origem.z, a = vx * vx + vz * vz;
  if (a < 1e-10) return false;
  let primeiro = 1;
  for (const e of entidades) {
    if (!e || e.morto || e.sumir || e.estado === 'subindo') continue;
    const pos = e.g?.position ?? e.pos;
    if (!pos) continue;
    const raio = raioHeroi + (e.T?.raio ?? e.raio ?? .4) + margem;
    const x = origem.x - pos.x, z = origem.z - pos.z, b = x * vx + z * vz;
    const c = x * x + z * z - raio * raio;
    let t;
    if (c <= 0) {
      // Um NPC pode se aproximar do heroi parado: sempre permitimos recuar para sair do contato.
      if (b >= 0) continue;
      t = 0;
    } else {
      if (b >= 0) continue;
      const disc = b * b - a * c;
      if (disc < 0) continue;
      t = (-b - Math.sqrt(disc)) / a;
      if (t < 0 || t > primeiro) continue;
    }
    if (t < primeiro) primeiro = t;
  }
  if (primeiro >= 1) return false;
  // Pequena folga evita empurrar o monstro pelo resolvedor de separacao.
  const t = Math.max(0, primeiro - .003 / Math.sqrt(a));
  destino.x = origem.x + vx * t;
  destino.z = origem.z + vz * t;
  return true;
}
