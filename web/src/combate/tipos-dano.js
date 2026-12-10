
export const TIPO_PRINCIPAL=Object.freeze({Mago:'Fire',Cowboy:'Pierce',Monge:'Holy',Guerreiro:'Slash',Arqueira:'Pierce',Druida:'Nature',Ninja:'Slash'});
export const FAMILIA=Object.freeze({Esqueleto:'Undead',Zumbi:'Undead',Carnical:'Undead',Necromante:'Undead',Goblin:'Humanoid',GoblinFacas:'Humanoid',GoblinBruto:'Armored'});
export const AFINIDADE=Object.freeze({Fire:{Undead:.1,Nature:.35},Ice:{Nature:.1,Humanoid:.1},Holy:{Undead:.4},Slash:{Undead:-.1,Humanoid:.15,Armored:-.2},Poison:{Undead:-.7,Nature:-.2,Humanoid:.3},Pierce:{Armored:.15},Impact:{Undead:.15,Armored:.1},Nature:{Undead:-.2,Nature:-.15}});
export const COR_DANO=Object.freeze({Fire:'#ff9651',Ice:'#84d9ff',Holy:'#ffe4a0',Slash:'#e1e9f6',Poison:'#9de34c',Pierce:'#f1d6a3',Impact:'#d4bfa7',Nature:'#8adf8a'});
export const TIPOS_HABILIDADES=Object.freeze({Mago:['Fire','Ice',null,'Fire'],Cowboy:['Pierce',null,'Fire','Pierce'],Monge:['Holy','Holy','Holy','Holy'],Guerreiro:['Slash',null,'Impact','Slash'],Arqueira:['Pierce','Pierce','Pierce','Pierce'],Druida:['Nature','Nature',null,'Nature'],Ninja:['Slash','Slash',null,'Slash']});
export function afinidade(tipo,especie){return AFINIDADE[tipo]?.[FAMILIA[especie]||especie]||0}
export function penetracao(tipo,classe){return tipo==='Pierce'?(classe==='Arqueira'?.35:classe==='Cowboy'?.30:0):0}
export function fatorDesafio(atacante,alvo){const gap=Math.max(0,alvo-atacante-5);return Math.max(.12,1/(1+.09*gap))}
export function recompensaAcima(inimigo,heroi){return Math.max(.10,1-.04*Math.max(0,inimigo-heroi-10))}
export function danoTipado(dano,armadura,atacante,alvo,classe,tipo,especie){
 const arm=Math.max(0,armadura||0)*(1-penetracao(tipo,classe));
 const red=Math.min(.65,arm/(arm+30+6*Math.max(1,atacante)));
 return Math.max(1,Math.round(dano*(1+afinidade(tipo,especie))*(1-red)*fatorDesafio(atacante,alvo)));
}
export function atualizarQueima(anterior,dano,agora){
 const tick=Math.max(1,Math.round(dano*.10));
 if(anterior&&anterior.ate>=agora)return {tick:Math.max(anterior.tick,tick),ate:agora+6,prox:anterior.prox};
 return {tick,ate:agora+6,prox:agora+1};
}
export function extrairTicks(queima,agora){
 if(!queima)return {ticks:[],resto:null};
 const q={...queima},ticks=[];
 while(q.prox<=agora+1e-7&&q.prox<=q.ate+1e-7){ticks.push(q.tick);q.prox+=1;}
 return {ticks,resto:q.prox<=q.ate+1e-7?q:null};
}
