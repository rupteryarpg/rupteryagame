
export const NIVEL_MAX_TESTE=100;
export function xpParaNivel(atual,xp,alvo,precisa){
 if(!Number.isSafeInteger(atual)||atual<1||!Number.isSafeInteger(alvo)||alvo<=atual||alvo>NIVEL_MAX_TESTE||!Number.isFinite(xp)||xp<0)return null;
 let total=-xp;
 for(let k=atual;k<alvo;k++){const custo=precisa(k);if(!Number.isSafeInteger(custo)||custo<=0)return null;total+=custo;}
 return Number.isSafeInteger(total)&&total>0?total:null;
}
