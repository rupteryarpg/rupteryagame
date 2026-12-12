// Regras puras do HUD ajustável (sem tela): quais painéis mexem, limites de escala e de posição, leitura do que foi guardado.
export const PAINEIS_HUD = Object.freeze([
  {id:'rpCombatHud', nome:'Barra de habilidades'},
  {id:'card', nome:'Controles'},
  {id:'alvoBox', nome:'Alvo'},
  {id:'rpGAnalisador', nome:'Analisador'},
  {id:'rpGBarra', nome:'Barra da guilda'},
  {id:'rpChefe', nome:'Vida do chefe'},
  {id:'campo', nome:'Mapa'},
  {id:'bolsaBtn', nome:'Mochila'},
  {id:'montarBtn', nome:'Montaria'},
  {id:'rpBestQuick', nome:'Bestiário'},
  {id:'teclas', nome:'Teclas'},
  {id:'painel', nome:'Testes'},
  {id:'rpAccountBadge', nome:'Salvamento'},
  {id:'rpGearQuick', nome:'Dev menu'},
]);
export const ESCALA_HUD = Object.freeze({min:.5, max:1.6});
export const CHAVE_HUD = 'rupterya-hud-v2';   // v2: a HUD foi reorganizada (hud-limpo); o lugar guardado antes não serve mais
const VISIVEL_MIN = 48; // pixels do painel que sempre ficam dentro da tela

const num = (v, d = 0) => Number.isFinite(Number(v)) ? Number(v) : d;
const limitar = (v, a, b) => Math.max(a, Math.min(b, v));

/** Lê o que veio do armazenamento, descartando o que não for de um painel conhecido. */
export function normalizarHud(dados) {
  const ids = new Set(PAINEIS_HUD.map(p => p.id)), out = {paineis:{}};
  const fonte = dados && typeof dados === 'object' && dados.paineis && typeof dados.paineis === 'object' ? dados.paineis : {};
  for (const [id, p] of Object.entries(fonte)) {
    if (!ids.has(id) || !p || typeof p !== 'object') continue;
    out.paineis[id] = {x:Math.round(num(p.x)), y:Math.round(num(p.y)), s:limitar(num(p.s, 1), ESCALA_HUD.min, ESCALA_HUD.max), lock:!!p.lock};
  }
  return out;
}

/** Deslocamento que mantém pelo menos um pedaço do painel dentro da tela. ret: retângulo SEM o deslocamento atual. */
export function limitarDeslocamento(ret, x, y, largura, altura, minimo = VISIVEL_MIN) {
  const m = Math.min(minimo, ret.width, ret.height);
  return {
    x:Math.round(limitar(x, m - ret.right, largura - m - ret.left)),
    y:Math.round(limitar(y, m - ret.bottom, altura - m - ret.top)),
  };
}
