
export const FAMILIAS=Object.freeze({
 mortos_vivos:Object.freeze({nome:'Mortos-vivos',item:'anel_bencao',chance:.002,especies:Object.freeze([
  Object.freeze({tipo:'Esqueleto',nome:'Esqueleto',meta:100,local:'Cemitério',desc:'Ossos animados por uma força profana.'}),
  Object.freeze({tipo:'Zumbi',nome:'Zumbi',meta:200,local:'Catacumbas',desc:'Cadáver reanimado, lento e persistente.'}),
  Object.freeze({tipo:'Carnical',nome:'Carniçal',meta:250,local:'Catacumbas',desc:'Predador das criptas, veloz e faminto.'})
 ])})
});
export const ANEL_BENCAO=Object.freeze({nome:'Anel da Bênção',tipo:'anel',rar:'mitico',ic:'SM_Item_Ring_Ruby_01',nivelItem:25,nivelMin:25,bestiario:'mortos_vivos',amplifica:'Holy',amplificacao:.15,st:Object.freeze({defesa:20,resMagica:20,vida:100,regen:2}),txt:'Relíquia sagrada dos Mortos-vivos. Amplifica em 15% o bônus positivo de Holy da arma equipada. Exclusivo do bestiário; não atribui elemento à arma.'});
function numero(v){return Number.isSafeInteger(v)&&v>=0?v:0}
export function progressoFamilia(contagens,familia='mortos_vivos'){
 const f=FAMILIAS[familia];if(!f)return null;
 const especies=f.especies.map(e=>{const abatidos=numero(contagens?.[e.tipo]);return {...e,abatidos,completa:abatidos>=e.meta,progresso:Math.min(1,abatidos/e.meta)}});
 const completas=especies.filter(e=>e.completa).length;
 return {familia,especies,completas,total:especies.length,liberado:completas===especies.length};
}
export function registrarAbate(contagens,tipo,rng=Math.random){
 // Use the existing per-character kill counters, including kills before this update.
 const antes=progressoFamilia(contagens),anterior=numero(contagens[tipo]);
 if(!Object.hasOwn(contagens,tipo)&&!['Esqueleto','Goblin','GoblinFacas','GoblinBruto','Zumbi','Carnical','Necromante','Vampiro'].includes(tipo))return {figurinha:false,liberou:false,drop:null};
 contagens[tipo]=Math.min(Number.MAX_SAFE_INTEGER,anterior+1);
 const depois=progressoFamilia(contagens),especie=depois.especies.find(e=>e.tipo===tipo);
 if(!especie)return {figurinha:false,liberou:false,drop:null};
 const figurinha=anterior<especie.meta&&especie.completa;
 const liberou=!antes.liberado&&depois.liberado;
 // Completion unlocks the pool, never awards an item, even with a guaranteed RNG.
 const drop=antes.liberado&&rng()<FAMILIAS.mortos_vivos.chance?FAMILIAS.mortos_vivos.item:null;
 return {figurinha,liberou,drop,nome:especie.nome};
}
export function itemExclusivo(item){return !!item?.bestiario}
