// Melhorias das habilidades: regras puras, usadas pelo jogo (src/main.js) e pelo servidor (servidor/motor.js).
// As quatro habilidades abrem cedo (níveis 2, 4, 7 e 10). Do nível 12 ao 45, a cada 3 níveis, o herói ganha um ponto
// (12 no total, o bastante para as 3 melhorias das 4 habilidades). As melhorias de cada habilidade são compradas em ordem.
export const NIVEL_HABILIDADE = Object.freeze([2, 4, 7, 10]);
export const PRIMEIRO_PONTO = 12, PASSO_PONTO = 3, ULTIMO_PONTO = 45, MAX_MELHORIA = 3, TOTAL_PONTOS = 12;
// redistribuir os pontos: a primeira vez de cada herói é de graça; depois custa ouro, cada vez mais (até o teto)
export const RESPEC = Object.freeze({base:500, passo:500, teto:5000});

export const pontosGanhos = lv => { const n = Math.floor(Number(lv) || 1); return n < PRIMEIRO_PONTO ? 0 : Math.floor((Math.min(n, ULTIMO_PONTO) - PRIMEIRO_PONTO) / PASSO_PONTO) + 1; };
export const proximoPonto = lv => { const n = Math.floor(Number(lv) || 1); if (n >= ULTIMO_PONTO) return null; return n < PRIMEIRO_PONTO ? PRIMEIRO_PONTO : PRIMEIRO_PONTO + (Math.floor((n - PRIMEIRO_PONTO) / PASSO_PONTO) + 1) * PASSO_PONTO; };
const lista = v => [0, 1, 2, 3].map(i => { const n = Math.floor(Number(Array.isArray(v) ? v[i] : 0) || 0); return Math.max(0, Math.min(MAX_MELHORIA, n)); });
// garante {Herói:[a,b,c,d]} com valores de 0 a 3; se um herói tiver mais pontos gastos do que o nível dá, zera esse herói
export function completarMelhorias(m, herois, niveis = null) {
  const out = {};
  for (const h of herois) {
    out[h] = lista(m?.[h]);
    if (niveis && gastos(out, h) > pontosGanhos(niveis[h]?.lv ?? niveis[h] ?? 1)) out[h] = [0, 0, 0, 0];
  }
  return out;
}
export const gastos = (m, h) => lista(m?.[h]).reduce((a, b) => a + b, 0);
export const livres = (m, h, lv) => Math.max(0, pontosGanhos(lv) - gastos(m, h));
export function motivoMelhorar(m, h, i, lv) {
  if (!Number.isInteger(i) || i < 0 || i > 3) return 'Habilidade inválida.';
  if ((Number(lv) || 1) < NIVEL_HABILIDADE[i]) return `Essa habilidade abre no nível ${NIVEL_HABILIDADE[i]}.`;
  if (lista(m?.[h])[i] >= MAX_MELHORIA) return 'Essa habilidade já está no máximo.';
  if (livres(m, h, lv) <= 0) { const p = proximoPonto(lv); return p ? `Sem pontos: o próximo vem no nível ${p}.` : 'Sem pontos para gastar.'; }
  return null;
}
export const podeMelhorar = (m, h, i, lv) => motivoMelhorar(m, h, i, lv) === null;
export const custoRespec = feitos => { const n = Math.max(0, Math.floor(Number(feitos) || 0)); return n === 0 ? 0 : Math.min(RESPEC.teto, RESPEC.base + RESPEC.passo * (n - 1)); };

// textos: [sem melhoria, melhoria 1, melhoria 2, melhoria 3] de cada habilidade (Q, W, E, R)
export const MELHORIAS = Object.freeze({
  Mago: [
    ['Bola de fogo que acerta um alvo só.', '+25% de dano.', 'Explode em área (2,2 m).', 'O chão queima por 3 s onde ela explode.'],
    ['Anel de gelo de 3 m em volta: só dano.', 'Deixa os monstros lentos por 2,5 s.', 'Raio de 3 para 4 m e +20% de dano.', 'Congela por 1,2 s (chefes só ficam lentos).'],
    ['Três orbes giram por 30 s: +50% de dano de fogo.', 'Duram 60 s.', 'Dobram o dano de fogo.', 'Os orbes queimam quem chega a 1,6 m.'],
    ['12 meteoros caem na área marcada.', '18 meteoros.', 'Área 30% maior e o chão queima por 3 s.', 'Meteoro gigante no fim: dano triplo no centro e 1 s de atordoamento.'],
  ],
  Cowboy: [
    ['Seis balas, sem tiro na cabeça.', 'A sexta bala é na cabeça.', 'A bala atravessa o primeiro alvo: 50% no de trás.', 'Tiro na cabeça a cada 3 balas.'],
    ['Salto mortal de até 4,3 m, sem levar dano no ar.', 'Salta até 5,5 m.', 'Ao pousar, atira em até 2 monstros a 4 m.', 'Recarrega no ar e o próximo tiro é na cabeça.'],
    ['Dinamite: só dano na explosão.', '+25% de dano.', 'Empurra e atordoa por 1 s.', 'Solta três dinamites pequenas em volta, 40% cada.'],
    ['Até 4 alvos levam um tiro na cabeça.', 'Até 6 alvos.', 'Cada abate devolve 3 s de recarga.', 'Até 8 alvos; quem sobrevive leva 25% mais dano por 5 s.'],
  ],
  Monge: [
    ['Combo de três golpes, sem empurrão.', 'A palma dupla empurra.', 'O terceiro golpe solta uma onda de até 4 m (50% do dano).', 'Cada golpe que acerta cura 2% da vida.'],
    ['Rajada de 10 palmas num cone à frente.', '15 palmas.', 'Cone mais largo e alcance de 2,2 para 3,2 m.', 'A última palma atordoa por 1 s.'],
    ['Salta até 6,5 m e bate a palma no chão: dano em área.', '+25% de dano e área maior.', 'Deixa lento por 2 s.', 'Cratera: 1 s de atordoamento no centro e escudo de 15% da vida por 3 s.'],
    ['8 s dourado: +60% de dano, mais rápido e metade do dano recebido.', 'Dura 12 s.', 'Dano em dobro, mais rápido ainda e só 30% do dano recebido.', 'A onda dourada atordoa por 1 s; cada abate dá +1 s (até +5 s).'],
  ],
  Guerreiro: [
    ['Combo de três golpes, sem empurrão.', 'O golpe de cima bate mais forte e empurra.', 'Golpe de cima +25% e deixa lento por 2 s.', 'O golpe de cima racha o chão: onda em linha de 4 m.'],
    ['Provoca a até 6 m por 4 s; leva 25% menos dano.', 'Até 9 m, por 6 s.', 'Leva 40% menos dano.', 'Reflete 20% do dano recebido e cura 2% por monstro provocado.'],
    ['Investida de 6 m: 35 de dano e empurrão, sem atordoar.', 'Atordoa quem estiver no caminho.', 'Corre até 8 m e +25% de dano.', 'Pancada de escudo no fim: dano em área de 2,5 m.'],
    ['Duas voltas: 4 golpes de 30 em volta.', 'Três voltas: 6 golpes.', 'Puxa os monstros a 4,5 m e anda na velocidade normal girando.', 'Cada golpe cura 1,5%; o último arremessa e atordoa por 1 s.'],
  ],
  Arqueira: [
    ['Flecha de potência 38 até 6,5 m.', '+25% de dano.', 'Atravessa até 3 em linha (o 2º e o 3º levam 60%).', 'A cada terceira flecha, uma carregada: dano em dobro e 9 m.'],
    ['Flecha forte (55) e salto de 4,5 m para trás.', 'A flecha empurra e deixa lento.', 'Deixa uma armadilha que prende o primeiro monstro por 1,5 s.', 'A próxima Flecha em 3 s sai na hora e é crítica.'],
    ['Leque de 3 flechas.', '5 flechas em 50 graus.', '7 flechas em 70 graus.', 'As flechas atravessam e fazem sangrar por 4 s.'],
    ['24 flechas caem num círculo de 4,5 m.', '36 flechas e quem fica embaixo anda devagar.', 'Círculo de 4,5 para 6 m.', 'Segunda onda 1,5 s depois: metade do dano e prende por 1 s.'],
  ],
  Druida: [
    ['Espinho que acerta o primeiro monstro: 34.', '+25% de dano.', 'Envenena por 4 s.', 'Estilhaça em 3 espinhos nos monstros perto (50% cada).'],
    ['Raízes: 20 de dano e prendem por 1,5 s quem está a 2 m.', 'Área de 2 para 3 m.', 'Prendem por 3 s.', 'As raízes drenam: dano por segundo e 1% de cura por monstro preso.'],
    ['Cura 20% da vida na hora (e a dupla a 10 m).', 'Cura 35%.', 'Mais 3% por segundo por 5 s.', 'Limpa sangramento, infecção e veneno e dá escudo de 10% por 5 s.'],
    ['Dois anéis de espinhos até 4 m: 70 de dano e prendem por 1,5 s.', 'Três anéis até 5,5 m.', 'Prendem por 2,5 s e curam 25%.', 'Os espinhos ficam 4 s: dano e lentidão.'],
  ],
  Ninja: [
    ['Três golpes de adaga: 20, 20 e 34.', '+25% de dano.', 'O corte em X faz sangrar por 4 s.', 'O terceiro golpe surge atrás do alvo e é crítico.'],
    ['Corre até 7 m: 45 em quem estiver no caminho.', 'Corte em X no fim da corrida.', 'Se a corrida mata, a recarga volta inteira.', 'Duas sombras repetem a corrida, 40% cada.'],
    ['Encanta as lâminas por 10 s: +15% de dano.', '+25% de dano.', 'Sempre envenena por 5 s.', '+20% de velocidade de ataque e de movimento enquanto dura.'],
    ['Marca até 3 monstros: uma sombra crava 150 em cada.', 'Até 6 monstros.', 'Quem sobrevive fica atordoado por 1,5 s.', 'Cada marcado que morre devolve 3 s de recarga; os monstros perdem o ninja de vista por 2 s.'],
  ],
});
// descrição da habilidade no nível atual: o texto base e as melhorias já compradas
export function descricao(h, i, nivel = 0) {
  const t = MELHORIAS[h]?.[i]; if (!t) return '';
  return [t[0], ...t.slice(1, 1 + Math.max(0, Math.min(MAX_MELHORIA, nivel)))].join(' ');
}
