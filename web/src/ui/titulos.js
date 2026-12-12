// Títulos: um nome de enfeite que aparece em cima do nome do herói (para você e para os outros jogadores). Não muda
// atributo nenhum. Cada um abre com um feito; a escolha fica no save (SAVE.titulo) e viaja na rede só como o id.
const T = (id, nome, req, ok) => Object.freeze({id, nome, req, ok});
export const TITULOS = Object.freeze([
  T('aventureiro', 'Aventureiro', 'Nível 10', c => c.nivel >= 10),
  T('veterano', 'Veterano', 'Nível 30', c => c.nivel >= 30),
  T('lenda', 'Lenda de Rupterya', 'Nível 50', c => c.nivel >= 50),
  T('quebra_ossos', 'Quebra-Ossos', 'Abata 200 esqueletos', c => (c.tipos.Esqueleto || 0) >= 200),
  T('coveiro', 'Coveiro', 'Abata 200 zumbis', c => (c.tipos.Zumbi || 0) >= 200),
  T('exorcista', 'Exorcista', 'Abata 100 necromantes', c => (c.tipos.Necromante || 0) >= 100),
  T('caca_vampiros', 'Caça-Vampiros', 'Abata 100 vampiros', c => (c.tipos.Vampiro || 0) >= 100),
  T('exterminador', 'Exterminador', 'Abata 2.000 monstros', c => c.abatidos >= 2000),
  T('regicida', 'Regicida', 'Derrote o Rei Esqueleto (1º andar)', c => (c.chefes[1] || 0) > 0),
  T('algoz_conde', 'Algoz do Conde', 'Derrote o Conde Vampiro (4º andar)', c => (c.chefes[4] || 0) > 0),
  T('mata_lich', 'Mata-Lich', 'Derrote o Lich (8º andar)', c => (c.chefes[8] || 0) > 0),
  T('conquistador', 'Conquistador da Torre', 'Derrote os chefes dos 8 andares', c => [1, 2, 3, 4, 5, 6, 7, 8].every(n => (c.chefes[n] || 0) > 0)),
  T('sanguinario', 'Sanguinário', 'Derrote 10 caçadores na caçada Perigosa', c => c.pk >= 10),
  T('magnata', 'Magnata', 'Junte 10.000 de ouro', c => c.ouro >= 10000),
]);
const POR_ID = Object.fromEntries(TITULOS.map(t => [t.id, t]));
// ctx do save: nível do herói em jogo, abates por tipo e no total, chefes derrotados, vitórias no PvP e ouro
export function contexto(save, heroi) {
  const s = save || {}, ab = s.stats?.abatidos || {};
  return {nivel:s.nivel?.[heroi]?.lv || 1, tipos:s.stats?.tipos || {}, abatidos:Object.values(ab).reduce((a, b) => a + (Number(b) || 0), 0),
    chefes:s.andares?.chefes || {}, pk:Number(s.pvp?.pk) || 0, ouro:Number(s.ouro) || 0};
}
export const titulo = id => (typeof id === 'string' && Object.hasOwn(POR_ID, id) ? POR_ID[id] : null);
export const nomeTitulo = id => titulo(id)?.nome || '';
export function liberado(id, ctx) { const t = titulo(id); return !!t && !!t.ok(ctx); }
// o título em uso: o escolhido, se continua liberado; senão nenhum
export function tituloAtivo(escolha, ctx) { return liberado(escolha, ctx) ? escolha : ''; }
