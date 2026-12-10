
import {reducaoArmadura} from './atributos.js';
import {afinidade,fatorDesafio} from './tipos-dano.js';
export const ARMAS=Object.freeze({
 cajado_brasa:['Magic','Fire'],cajado_fogo_verdadeiro:['Magic','Fire'],cajado_ossuario:['Magic','Necro'],cajado_eclipse:['Magic','Fire'],vigilia_arma:['Magic','Necro'],
 revolver:['Physical',null,.20],peacemaker:['Physical','Holy',.25],revolver_relampago:['Physical','Ice',.20],crepusculo_arma:['Physical','Necro',.30],
 faixas:['Physical',null],manoplas_jade:['Physical','Nature'],manoplas_trovao:['Physical','Impact'],lotus_arma:['Physical','Holy'],
 espada_longa:['Physical',null],lamina_juramento:['Physical','Holy'],montante_carrasco:['Physical','Slash'],bastiao_arma:['Physical','Ice'],
 arco_longo:['Physical',null,.25],arco_bosque:['Physical','Nature',.25],arco_gemeo:['Physical','Ice',.30],falcao_arma:['Physical','Pierce',.35],
 cajado_galho:['Magic','Nature'],cajado_cristal:['Magic','Nature'],cajado_inverno:['Magic','Ice'],bosque_arma:['Magic','Holy'],
 adagas_gemeas:['Physical',null],presas_vibora:['Physical','Poison'],adagas_lua_rubra:['Physical','Slash'],lua_arma:['Physical','Necro']
});
export const ACESSORIOS=Object.freeze({anel_rubi:['Fire',.15],colar_contas:['Holy',.10],olho_necromante:['Necro',.20],anel_espectral:['Necro',.10],anel_sangue_frio:['Ice',.15]});
const PROPORCAO=Object.freeze({Mago:.30,Druida:.35,Arqueira:.65,Cowboy:.65,Ninja:.70,Monge:.75,Guerreiro:.85});
const MONSTROS=Object.freeze({Esqueleto:['Physical',.75],Goblin:['Physical',.65],GoblinFacas:['Physical',.6],GoblinBruto:['Physical',.85],Zumbi:['Physical',.65],Carnical:['Physical',.65],Necromante:['Magic',.25]});
const dec=n=>Math.round(n*10)/10;
export function dividirDefesa(valor,classe){const total=Math.max(0,Number(valor)||0),fisica=dec(total*(PROPORCAO[classe]??.5));return {fisica,magica:dec(total-fisica)}}
export function canalMonstro(tipo){return MONSTROS[tipo]?.[0]||'Physical'}
export function defesaMonstro(tipo,armadura,canal){const f=MONSTROS[tipo]?.[1]??.5;return Math.max(0,armadura||0)*(canal==='Magic'?1-f:f)}
export function prepararItensCombate(itens){
 for(const [id,it] of Object.entries(itens)){
   const base=it.idBase||id.replace(/_nv\d+$/,'');
   if(it.tipo==='arma'){
     const regra=ARMAS[base]||[base==='inicial_Mago'||base==='inicial_Druida'?'Magic':'Physical',null,0];
     it.canal=regra[0];it.elemento=regra[1]||null;it.penetracao=regra[2]||0;
   }
   if(ACESSORIOS[base]){it.amplifica=ACESSORIOS[base][0];it.amplificacao=ACESSORIOS[base][1];}
   if(it.st?.defesa>0&&it.st.resMagica===undefined){
     const d=dividirDefesa(it.st.defesa,it.classe);it.st={...it.st,defesa:d.fisica,resMagica:d.magica};
   }
 }
 return itens;
}
export function buildEquipamento(itens,equip){
 const arma=itens[equip?.arma],elemento=arma?.elemento||null;
 const amplificacao=Math.min(.5,['anel1','anel2','colar'].reduce((a,k)=>{const it=itens[equip?.[k]];return a+(elemento&&it?.amplifica===elemento?it.amplificacao||0:0)},0));
 return {canal:arma?.canal||'Physical',elemento,penetracao:Math.min(.5,arma?.penetracao||0),amplificacao,passiva:arma?.passiva||null};
}
export function completarDefesa(stats,bonus,classe){
 const d=dividirDefesa(stats.armaduraBase,classe);
 const fisica=dec(d.fisica+(stats.armaduraEquip||0)),magica=dec(d.magica+(bonus.resMagica||0));
 return {...stats,armaduraBase:d.fisica,armadura:fisica,defesa:fisica,armaduraFisica:fisica,resistenciaMagica:magica,mitigacaoFisica:reducaoArmadura(fisica,stats.nivel)*100,mitigacaoMagica:reducaoArmadura(magica,stats.nivel)*100};
}
export function danoRecebido(n,stats,canal,nivelAtacante,semDefesa=false){
 const arm=semDefesa?0:canal==='Magic'?stats.resistenciaMagica:stats.armaduraFisica;
 return Math.max(1,Math.round(n*(1-reducaoArmadura(arm,nivelAtacante))));
}
export function danoEquipado(n,armadura,nivel,alvo,especie,build){
 const canal=build.canal==='Magic'?'Magic':'Physical',elemento=build.elemento||null;
 const arm=defesaMonstro(especie,armadura,canal)*(1-(canal==='Physical'?Math.max(0,Math.min(.5,build.penetracao||0)):0));
 const mitigacao=1-reducaoArmadura(arm,nivel),desafio=fatorDesafio(nivel,alvo);
 const raw=n*mitigacao*desafio,base=Math.max(1,Math.round(raw));
 const af=elemento?afinidade(elemento,especie):0;
 // Acessórios potencializam apenas bônus positivos; neutralidade e resistência continuam intactas.
 const fator=af>0?af*(1+Math.max(0,Math.min(.5,build.amplificacao||0))):af;
 const total=Math.max(1,Math.round(raw*(1+fator)));
 return {base,bonus:total-base,total,tipo:elemento||canal,canal};
}
