// Morte do herói: quanto tempo ele fica caído antes de poder reviver.
// Para mudar a espera (por exemplo para 30 ou 40 segundos), troque só o número abaixo.
export const ESPERA_REVIVER = 5;   // segundos

// Quanto falta para poder reviver, em segundos (0 = já pode). morreuEm e agora no mesmo relógio, em segundos.
export function faltaReviver(morreuEm, agora, espera = ESPERA_REVIVER) {
  if (!Number.isFinite(morreuEm) || !Number.isFinite(agora)) return 0;
  return Math.max(0, morreuEm + Math.max(0, +espera || 0) - agora);
}
// Texto do botão enquanto espera: "Reviver em 4" (arredonda para cima, nunca mostra 0)
export const textoBotao = falta => falta > 0 ? `Reviver em ${Math.ceil(falta - 1e-6)}` : 'Reviver';
// Contador da tela de morte: "Volta em 4 s"
export const textoTempo = falta => `Volta em ${Math.max(1, Math.ceil(falta - 1e-6))} s`;
