// PvP das caçadas (fase 2): regras puras, sem DOM nem three.js, para os testes do node.
// Segura: só PvE, automático liberado. Perigosa: PvPvE, sem automático, +30% de XP e saque.
import { reducaoArmadura, calcularAtributos, BASE_HEROI } from '../combate/atributos.js';

export const HUNTS = {
  segura:{id:'segura', nome:'Segura', pvp:false, auto:true, bonus:1},
  perigosa:{id:'perigosa', nome:'Perigosa', pvp:true, auto:false, bonus:1.3},
};
export const PROTECAO_ENTRADA = 10;      // s de proteção ao chegar na Perigosa (acaba se o jogador atacar)
export const ARMAR_AGRESSIVO = 5;        // s para o modo agressivo valer (com a aura visível)
export const SEM_PVP_PACIFICO = 60;      // s sem PvP para poder voltar ao pacífico
export const HOSTIL_DURA = 60;           // s: a hostilidade entre dois grupos acaba 1 min depois do último golpe
export const DANO_PVP = .5;              // fração do dano das habilidades quando o alvo é um jogador
export const ATORDOA_PVP = 1.2;          // s: atordoamento máximo num jogador
export const LEGITIMA_DEFESA = 30;       // s: quem deu dano na vítima nesse tempo divide o abate
export const ABATES_CAVEIRA = 3;         // abates injustos numa caçada dão a caveira
export const CAVEIRA_HORAS = 3;          // a caveira some depois de 3 h sem abate injusto
export const DIF_NIVEL = 5;              // faixa de nível preferida ao escolher a caçada
export const FAIXA_PODER = .2;           // faixa de poder preferida (±20%) ao escolher a caçada
export const FILAS = {
  solo:{id:'solo', nome:'Solo', membros:1, grupos:9},
  dupla:{id:'dupla', nome:'Dupla', membros:2, grupos:4},
  trio:{id:'trio', nome:'Trio', membros:3, grupos:3},
};
export const filaDoTamanho = n => n >= 3 ? FILAS.trio : n === 2 ? FILAS.dupla : FILAS.solo;

// ---- poder: o número que decide quem cai com quem
// Num duelo, A vence B quando a vida de A dura mais contra o dano de B do que a de B contra o dano de A:
// vidaA / danoB > vidaB / danoA, ou seja, vidaA × danoA > vidaB × danoB. O poder é a raiz desse produto, medido em relação
// à própria classe no nível 1 sem equipamento (= 100): as classes já são equilibradas entre si pelo desenho do jogo, e o
// número mostra o que o nível e o equipamento somam. Vida efetiva = vida / (1 − redução da armadura); dano = multiplicador
// de dano (nível e itens) × crítico × velocidade de ataque (meio peso: só o básico) × recarga das habilidades.
// Como o equipamento fica travado na caçada, o poder da entrada vale até a saída.
const vidaEfetiva = st => Math.max(1, Number(st.vidaMax) || 1) / (1 - reducaoArmadura(st.armadura || 0, st.nivel || 1));
const ofensa = st => Math.max(.01, Number(st.danoMult) || 1) * (1 + Math.min(75, st.critico || 0) / 100 * Math.max(0, (st.danoCritico || 150) / 100 - 1))
  * (1 + Math.max(0, st.velAtq || 0) / 200) * (1 + Math.max(0, st.recarga || 0) / 100);
export function poder(st, classe) {
  if (!st) return 0;
  const ref = calcularAtributos(BASE_HEROI[classe] ? classe : 'Guerreiro', 1);
  return Math.max(1, Math.round(100 * Math.sqrt(vidaEfetiva(st) / vidaEfetiva(ref) * ofensa(st) / ofensa(ref))));
}

// ---- formação das caçadas
// entrada: {fila, mapa, nivelMin, nivelMax, poder (soma do grupo)}
// caçada (anunciada por quem comanda os monstros): {c, mapa, fila, grupos, nv:[min, max], pd:[soma de cada grupo...]}
// a caçada é do mesmo andar e da mesma fila e ainda tem vaga
export function temVaga(cacada, entrada) {
  if (!cacada || !entrada || cacada.mapa !== entrada.mapa || cacada.fila !== entrada.fila) return false;
  const fila = FILAS[cacada.fila];
  return !!fila && (cacada.grupos || 0) < fila.grupos;
}
// tem vaga e está na faixa de nível e de poder de quem chega
export function cabe(cacada, entrada) {
  if (!temVaga(cacada, entrada)) return false;
  const [a, b] = cacada.nv || [entrada.nivelMin, entrada.nivelMax];
  if (Math.max(b, entrada.nivelMax) - Math.min(a, entrada.nivelMin) > DIF_NIVEL) return false;
  const media = mediaPoder(cacada);
  return Math.abs(entrada.poder - media) <= FAIXA_PODER * Math.max(entrada.poder, media);
}
export function mediaPoder(c) { const l = (c.pd || []).filter(v => v > 0); return l.length ? l.reduce((x, y) => x + y, 0) / l.length : 0; }
// O jogo enche uma caçada antes de abrir outra. Entre as que têm vaga, primeiro as que estão na faixa de nível e de
// poder de quem chega (a de poder mais parecido; no empate, a mais cheia); se nenhuma está na faixa, a mais cheia com
// vaga. null só quando nenhuma tem vaga: aí quem chega abre uma nova.
export function escolherCacada(lista, entrada) {
  let melhor = null, nota = Infinity;
  for (const c of lista || []) {
    if (!temVaga(c, entrada)) continue;
    const n = cabe(c, entrada) ? Math.abs(entrada.poder - mediaPoder(c)) / Math.max(1, entrada.poder) - (c.grupos || 0) * .001
      : 1000 - (c.grupos || 0);
    if (n < nota) { nota = n; melhor = c; }
  }
  return melhor;
}

// ---- quem pode acertar quem
// jogador: {id, grupo, agressivo (já armado), seguro (na área da porta), protegido (proteção da entrada), vivo}
export const chaveHostil = (a, b) => a < b ? a + '|' + b : b + '|' + a;
export function hostis(mapa, ga, gb, agora) { const h = mapa?.get(chaveHostil(ga, gb)); return !!h && h.ate > agora; }
export function registrarGolpe(mapa, gaAtacante, gbAlvo, agora) {
  const k = chaveHostil(gaAtacante, gbAlvo), h = mapa.get(k);
  if (h && h.ate > agora) { h.ate = agora + HOSTIL_DURA; return h; }
  const novo = {ate:agora + HOSTIL_DURA, iniciou:gaAtacante};
  mapa.set(k, novo); return novo;
}
export function quemIniciou(mapa, ga, gb, agora) { const h = mapa?.get(chaveHostil(ga, gb)); return h && h.ate > agora ? h.iniciou : null; }
export function podeAcertar(a, b, mapa, agora) {
  if (!a || !b || !a.vivo || !b.vivo || a.id === b.id) return false;
  if (a.grupo && a.grupo === b.grupo) return false;          // ninguém acerta o próprio grupo
  if (a.seguro || b.seguro) return false;                    // área segura da porta de chegada
  if (b.protegido) return false;                             // acabou de chegar
  if (a.agressivo) return true;
  return hostis(mapa, a.grupo, b.grupo, agora);              // pacífico: só revida quem brigou com o grupo dele
}

// ---- modo de ataque
export function novoModo() { return {agressivo:false, armandoAte:0, ultimoPvP:-1e9}; }
export function pedirAgressivo(m, agora) { if (m.agressivo || m.armandoAte > agora) return {ok:false}; m.armandoAte = agora + ARMAR_AGRESSIVO; return {ok:true}; }
export function pedirPacifico(m, agora) {
  if (m.armandoAte > agora) { m.armandoAte = 0; return {ok:true}; }
  if (!m.agressivo) return {ok:false};
  const falta = SEM_PVP_PACIFICO - (agora - m.ultimoPvP);
  if (falta > 0) return {ok:false, falta};
  m.agressivo = false; return {ok:true};
}
export function passoModo(m, agora) { if (m.armandoAte && agora >= m.armandoAte) { m.agressivo = true; m.armandoAte = 0; return true; } return false; }

// ---- pontos e caveira
// Quem matou ganha PK quando o grupo dele começou a briga com uma vítima pacífica e sem caveira; nos outros casos
// (a vítima começou, estava no agressivo ou tinha caveira) o ponto é de Hero.
export function tipoAbate({grupoMatou, iniciou, vitimaAgressiva, vitimaCaveira}) {
  if (vitimaCaveira || vitimaAgressiva) return 'hero';
  if (iniciou && iniciou !== grupoMatou) return 'hero';
  return 'pk';
}
export const hoje = (ms = Date.now()) => new Date(ms).toISOString().slice(0, 10);
export const temporada = (ms = Date.now()) => new Date(ms).toISOString().slice(0, 7);
export function novoPvP() { return {v:1, pk:0, hero:0, mortes:0, temp:temporada(), pkTemp:0, heroTemp:0, vitimas:{}, caveiraAte:0}; }
// o dia e a temporada saem do mesmo relógio do abate (ms), para o teste com data fixa valer em qualquer dia real
export function completarPvP(p, ms = Date.now()) {
  const base = novoPvP();
  if (!p || typeof p !== 'object' || p.v !== 1) p = base;
  for (const [k, v] of Object.entries(base)) if (p[k] === undefined) p[k] = v;
  if (!p.vitimas || typeof p.vitimas !== 'object') p.vitimas = {};
  if (p.temp !== temporada(ms)) { p.temp = temporada(ms); p.pkTemp = 0; p.heroTemp = 0; }
  const dia = hoje(ms); for (const [k, d] of Object.entries(p.vitimas)) if (d !== dia) delete p.vitimas[k];
  return p;
}
export const temCaveira = (p, ms = Date.now()) => !!p && p.caveiraAte > ms;
// registra o abate em quem matou. Cada vítima conta uma vez por dia; contas do mesmo aparelho não contam.
// cacada: {abatesInjustos} da caçada atual (zera ao sair)
export function contarAbate(p, cacada, {vitima, tipo, mesmoAparelho}, ms = Date.now()) {
  completarPvP(p, ms);
  if (!vitima || mesmoAparelho) return {contou:false, motivo:'aparelho'};
  const chave = tipo + ':' + vitima;
  if (p.vitimas[chave] === hoje(ms)) return {contou:false, motivo:'repetida'};
  p.vitimas[chave] = hoje(ms);
  if (tipo === 'pk') {
    p.pk++; p.pkTemp++;
    cacada.abatesInjustos = (cacada.abatesInjustos || 0) + 1;
    const antes = temCaveira(p, ms);
    if (antes || cacada.abatesInjustos >= ABATES_CAVEIRA) p.caveiraAte = ms + CAVEIRA_HORAS * 3600e3;
    return {contou:true, caveira:!antes && temCaveira(p, ms)};
  }
  p.hero++; p.heroTemp++;
  return {contou:true};
}

// ---- ranking (lista de {id, nome, pk, hero, ...} de quem está online e do próprio jogador)
export function ranking(lista, campo, n = 10) {
  const vistos = new Map();
  for (const j of lista || []) if (j && j.id && !vistos.has(j.id)) vistos.set(j.id, j);
  return [...vistos.values()].filter(j => (j[campo] || 0) > 0).sort((a, b) => (b[campo] || 0) - (a[campo] || 0) || String(a.nome).localeCompare(String(b.nome))).slice(0, n);
}
