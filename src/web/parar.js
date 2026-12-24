// Parar para bater, última camada de skill() (a regra e o motivo estão em game.js). Habilidade pedida no meio de um passo espera ele acabar,
// e depois dela o herói fica no lugar enquanto a pose conta o golpe.
(()=>{
'use strict';
const lanca=skill;
const mana=k=>{const s=window.RPCombat?.book?.[p.id]?.[k];return s?window.custoMana?custoMana(k,s.cost):s.cost:0};
skill=function(k){
 // Sem mana, em recarga ou trancada: segue direto, para o jogo dizer o motivo sem mexer no passo.
 if(p&&!p.dead&&p.step&&!p.samDash&&worldTime>=(p.samLock||0)&&worldTime>=(p.cd?.[k]||0)&&!window.RPNivel?.trancada(k)&&p.mp>=mana(k)){
  if(!p.step.salto)pedeGolpe(k);
  return false
 }
 const antes=p?.cd?.[k],r=lanca.apply(this,arguments);
 if(p&&!p.dead&&p.cd?.[k]!==antes)firmaHabilidade(k);
 return r
}
})();
