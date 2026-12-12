// Quanto cada personagem e cada herói foi usado, para a seleção mostrar primeiro os mais jogados.
// Fica no mesmo armazenamento dos personagens (o da conta, ou o do navegador sem conta).
export const CHAVE_USO = 'rupterya-uso-personagens-v1';

const vazio = () => ({slots:{}, herois:{}});
const inteiro = v => Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0;

export function lerUso(armazenamento) {
  try {
    const d = JSON.parse(armazenamento?.getItem(CHAVE_USO) || 'null');
    if (!d || typeof d !== 'object') return vazio();
    const out = vazio();
    for (const [k, v] of Object.entries(d.slots || {})) if (/^\d+$/.test(k) && v && typeof v === 'object')
      out.slots[k] = {n:inteiro(v.n), ult:inteiro(v.ult), heroi:typeof v.heroi === 'string' ? v.heroi : ''};
    for (const [k, v] of Object.entries(d.herois || {})) out.herois[k] = inteiro(v);
    return out;
  } catch { return vazio(); }
}

/** Conta uma entrada no mundo com o personagem do espaço `slot`. Devolve o uso atualizado. */
export function registrarUso(armazenamento, slot, heroi, agora = Date.now()) {
  const uso = lerUso(armazenamento), k = String(slot), antes = uso.slots[k];
  // espaço reaproveitado por outro personagem (outro herói): começa a contar do zero
  const mesmo = antes && (!antes.heroi || antes.heroi === heroi);
  uso.slots[k] = {n:(mesmo ? antes.n : 0) + 1, ult:agora, heroi};
  uso.herois[heroi] = (uso.herois[heroi] || 0) + 1;
  try { armazenamento?.setItem(CHAVE_USO, JSON.stringify(uso)); } catch { /* sem armazenamento: só não ordena */ }
  return uso;
}

/** Índices dos espaços ocupados, do mais jogado para o menos (empate: o jogado por último, depois o mais antigo criado). */
export function ordenarPersonagens(perfis, uso) {
  const u = i => uso?.slots?.[String(i)];
  const valido = i => { const s = u(i); return s && (!s.heroi || s.heroi === perfis[i]?.heroi) ? s : null; };
  return perfis.map((p, i) => p ? i : -1).filter(i => i >= 0).sort((a, b) =>
    (valido(b)?.n || 0) - (valido(a)?.n || 0) || (valido(b)?.ult || 0) - (valido(a)?.ult || 0)
    || (perfis[a].criadoEm || 0) - (perfis[b].criadoEm || 0) || a - b);
}

/** Heróis do mais usado para o menos; quem nunca foi usado fica na ordem original da lista. */
export function ordenarHerois(herois, uso, perfis = []) {
  const ordem = new Map(herois.map((h, i) => [h.nome, i]));
  const tem = nome => perfis.some(p => p?.heroi === nome) ? 1 : 0;
  return [...herois].sort((a, b) => (uso?.herois?.[b.nome] || 0) - (uso?.herois?.[a.nome] || 0)
    || tem(b.nome) - tem(a.nome) || ordem.get(a.nome) - ordem.get(b.nome));
}
