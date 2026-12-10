
import {danoTipado,COR_DANO} from './tipos-dano.js';
export const CORES_BONUS=Object.freeze({...COR_DANO,Fire:'#ff342c',Holy:'#fff13e',Ice:'#55cfff',Poison:'#87f63e',Nature:'#38dd8b',Pierce:'#ffb65c',Slash:'#c4d8fa',Impact:'#dcaf82'});
export const NOMES_TIPO=Object.freeze({Fire:'Fogo',Ice:'Gelo',Holy:'Sagrado',Poison:'Veneno',Nature:'Natureza',Pierce:'Perfuração',Slash:'Corte',Impact:'Impacto'});
export function separarDano(dano,armadura,atacante,alvo,classe,tipo,especie){
 const base=danoTipado(dano,armadura,atacante,alvo,classe,tipo,'');
 const total=danoTipado(dano,armadura,atacante,alvo,classe,tipo,especie);
 return {base,bonus:total-base,total,tipo};
}
export function lerDanoVisual(raw,total){
 if(!Array.isArray(raw)||raw.length!==3||!Object.hasOwn(CORES_BONUS,raw[2]))return null;
 const [base,bonus,tipo]=raw;
 if(!Number.isSafeInteger(base)||base<1||!Number.isSafeInteger(bonus)||base+bonus!==total||total<1)return null;
 return {base,bonus,total,tipo};
}
export function segundos(n){return new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(Math.max(0,n||0))+' s';}
export function dadosTooltip({nome,tecla,descricao,tipo,custo,recarga,alcance,nivel,liberada,restante}){
 return {nome,tecla,descricao,tipo,cor:CORES_BONUS[tipo]||'#dfcfab',nomeTipo:NOMES_TIPO[tipo]||'Suporte',custo:custo+' MP',recarga:segundos(recarga),alcance:alcance>0?new Intl.NumberFormat('pt-BR',{maximumFractionDigits:1}).format(alcance)+' m':'Pessoal / aura',nivel:liberada?'Disponível':'Desbloqueia no nível '+nivel,restante:restante>0?'Recarga restante: '+segundos(restante):''};
}
