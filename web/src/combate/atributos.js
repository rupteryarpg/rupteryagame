// Dano base 30 é a referência das potências das habilidades.
// A cadência e o coeficiente do básico pertencem à classe; só itens dão velocidade de ataque.
export const BASE_HEROI = {
  Mago: {
    vida:92, mana:130, danoBase:29, defesa:2,
    vidaPorNivel:8, manaPorNivel:10, danoPorNivel:.8, defesaPorNivel:.35,
    ataquesBase:.35, coefBasico:.75, alcanceBasico:5.5
  },
  Cowboy: {
    vida:108, mana:100, danoBase:32, defesa:5,
    vidaPorNivel:10, manaPorNivel:10, danoPorNivel:.9, defesaPorNivel:.45,
    ataquesBase:.40, coefBasico:.75, alcanceBasico:6
  },
  Monge: {
    vida:128, mana:100, danoBase:30, defesa:10,
    vidaPorNivel:13, manaPorNivel:10, danoPorNivel:.8, defesaPorNivel:.65,
    ataquesBase:.50, coefBasico:.80, alcanceBasico:2.3
  },
  Guerreiro: {
    vida:145, mana:90, danoBase:31, defesa:14,
    vidaPorNivel:16, manaPorNivel:10, danoPorNivel:.8, defesaPorNivel:.8,
    ataquesBase:.40, coefBasico:.85, alcanceBasico:2.6
  },
  Arqueira: {
    vida:98, mana:100, danoBase:31, defesa:3, vel:6,
    vidaPorNivel:9, manaPorNivel:10, danoPorNivel:.9, defesaPorNivel:.35,
    ataquesBase:.40, coefBasico:.75, alcanceBasico:6.5
  },
  Druida: {
    vida:108, mana:120, danoBase:28, defesa:7, regen:1,
    vidaPorNivel:10, manaPorNivel:10, danoPorNivel:.75, defesaPorNivel:.5,
    ataquesBase:.35, coefBasico:.70, alcanceBasico:5
  },
  Ninja: {
    vida:102, mana:100, danoBase:33, defesa:5, vel:8,
    vidaPorNivel:9, manaPorNivel:10, danoPorNivel:1, defesaPorNivel:.4,
    ataquesBase:.55, coefBasico:.65, alcanceBasico:2.3
  }
};

export const NIVEL_MESTRIA_MAGIAS = 50;

/** Fração de dano evitada: o mesmo equipamento protege menos contra um atacante mais forte. */
export function reducaoArmadura(armadura, nivelAtacante) {
  const pontos = Number.isFinite(armadura) ? Math.max(0, armadura) : 0;
  const nivel = Number.isFinite(nivelAtacante) ? Math.max(1, nivelAtacante) : 1;
  return Math.min(.65, pontos / (pontos + 30 + 6 * nivel));
}

export function danoAposArmadura(dano, armadura, nivelAtacante) {
  return Math.max(1, Math.round(dano * (1 - reducaoArmadura(armadura, nivelAtacante))));
}

/** Potência antes dos atributos; o resultado não é o dano efetivo exibido na interface. */
export function danoBaseAtaque(nome) {
  return 30 * BASE_HEROI[nome].coefBasico;
}

/** Dano normal inteiro. O crítico é aplicado depois, sobre este mesmo valor arredondado. */
export function calcularDano(base, stats, origem = 'habilidade') {
  const mestria = origem === 'habilidade' && stats.nivel >= NIVEL_MESTRIA_MAGIAS ? 1.1 : 1;
  return Math.max(1, Math.round(base * stats.danoMult * mestria));
}

/**
 * Recebe a soma dos bônus já elegíveis (equipamento, conjuntos, pet e montaria).
 * Não consulta estado global e não altera os bônus recebidos. Níveis acima de 50 continuam crescendo.
 */
export function calcularAtributos(nome, nivel, bonus = {}) {
  const base = BASE_HEROI[nome];
  const t = {vida:0, mana:0, dano:0, danoBase:0, defesa:0, vel:0, velMontaria:0, regen:0,
    velAtq:0, recarga:0, critico:0, danoCritico:0, ...bonus};
  const danoBase = base.danoBase + (nivel - 1) * base.danoPorNivel + t.danoBase;
  const danoMult = Math.max(0, danoBase / 30) * (1 + t.dano / 100);
  const defesaBase = base.defesa + (nivel - 1) * base.defesaPorNivel;
  const armadura = Math.max(0, defesaBase + t.defesa);
  const velBruta = (base.vel || 0) + t.vel;
  const velLimitada = Math.min(15, velBruta);
  const velAtq = Math.min(100, t.velAtq);
  const ataquesPorSegundo = base.ataquesBase * (1 + velAtq / 100);
  const stats = {
    nivel,
    vidaMax:base.vida + (nivel - 1) * base.vidaPorNivel + t.vida,
    manaMax:base.mana + (nivel - 1) * base.manaPorNivel + t.mana,
    danoBase, danoPorNivel:base.danoPorNivel, danoEquipBase:t.danoBase,
    danoBonus:t.dano, danoMult, dano:(danoMult - 1) * 100,
    defesaBase, defesaPorNivel:base.defesaPorNivel, defesaEquip:t.defesa,
    armaduraBase:defesaBase, armaduraEquip:t.defesa, armadura,
    // O percentual exibido usa um atacante do mesmo nível; o impacto usa o nível real dele.
    defesa:reducaoArmadura(armadura, nivel) * 100,
    velBruta, velLimitada, vel:velLimitada, velMontaria:t.velMontaria,
    regen:5 + (base.regen || 0) + t.regen,
    velAtq, recarga:Math.min(40, t.recarga), critico:Math.min(75, t.critico),
    danoCritico:150 + t.danoCritico,
    ataquesBase:base.ataquesBase, ataquesPorSegundo,
    intervaloBasico:1 / ataquesPorSegundo,
    alcanceBasico:base.alcanceBasico
  };
  stats.danoBasico = calcularDano(danoBaseAtaque(nome), stats, 'basico');
  stats.danoBasicoCritico = Math.round(stats.danoBasico * stats.danoCritico / 100);
  const chance = stats.critico / 100;
  stats.dpsBasico = (stats.danoBasico * (1 - chance) + stats.danoBasicoCritico * chance) * ataquesPorSegundo;
  return stats;
}
