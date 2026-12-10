
export const ATRASO_REGEN_MANA = 3;
export function custoMana(custos,classe,i){
 const v=custos[classe]?.[i];
 return Number.isFinite(v)&&v>0?v:Infinity;
}
export function podeGastarMana(h,custo){return Number.isFinite(custo)&&custo>0&&Number.isFinite(h.mana)&&h.mana>=custo;}
export function gastarMana(h,custo,agora){
 if(!podeGastarMana(h,custo))return false;
 h.mana=Math.max(0,h.mana-custo);h.regenManaApos=agora+ATRASO_REGEN_MANA;return true;
}
export function regenerarMana(h,agora,dt,regen,cidade){
 if(!h.vivo||agora<(h.regenManaApos||0))return;
 const taxa=Math.max(0,regen)+(cidade?h.manaMax*.12:0);
 h.mana=Math.min(h.manaMax,Math.max(0,h.mana)+taxa*dt);
}
