
export const ELEMENTOS=Object.freeze(['Holy','Fire','Ice','Poison','Nature','Necro','Slash','Pierce','Impact']);
export const POTENCIA_PADRAO=.10;
const FONTES=Object.freeze({
 Mago:['cajado_ossuario','Cajado Arcano','mago'],
 Cowboy:['revolver_relampago','Revólver','cowboy'],
 Monge:['manoplas_jade','Manoplas','monge'],
 Guerreiro:['lamina_juramento','Espada','guerreiro'],
 Arqueira:['arco_bosque','Arco','arqueira'],
 Druida:['cajado_cristal','Cajado Druídico','druida'],
 Ninja:['presas_vibora','Adagas','ninja']
});
export const SUFIXO=Object.freeze({Holy:'da Luz Sagrada',Fire:'da Chama',Ice:'do Gelo',Poison:'do Veneno',Nature:'da Natureza',Necro:'das Sombras',Slash:'do Corte',Pierce:'da Perfuração',Impact:'do Impacto'});
export function potenciaArma(arma){if(!ELEMENTOS.includes(arma?.elemento))return 0;const p=arma.potenciaElemental??POTENCIA_PADRAO;return Number.isFinite(p)?Math.max(0,Math.min(.5,p)):0}
export function aplicarAfinidade(base,afinidade,potencia,amplificacao=0){
 const dano=Math.max(1,Math.round(base));
 const sinal=Math.sign(afinidade||0),p=Math.max(0,Math.min(.5,Number(potencia)||0));
 const amp=sinal>0?Math.max(0,Math.min(.5,Number(amplificacao)||0)):0;
 const delta=Math.round(dano*p*(1+amp))*sinal;
 const total=Math.max(1,dano+delta);
 return {base:dano,bonus:total-dano,total};
}
export function prepararArmasElementais(itens){
 const bases=[];
 for(const [classe,[idFonte,nome,key]] of Object.entries(FONTES)){
   for(const elemento of ELEMENTOS){
     const idBase='arma_elemental_'+key+'_'+elemento.toLowerCase();
     bases.push(idBase);
     for(const nivel of [1,5,15,25,35,50]){
       const sufixo=nivel===1?'':'_nv'+nivel;
       const fonte=itens[idFonte+sufixo];
       if(!fonte||fonte.classe!==classe||fonte.tipo!=='arma')throw Error('Modelo de arma ausente: '+idFonte+sufixo);
       const id=idBase+sufixo;
       itens[id]={...fonte,idBase,classe,nome:nome+' '+SUFIXO[elemento],nivelItem:nivel,nivelMin:nivel,elemento,potenciaElemental:POTENCIA_PADRAO,
         st:{...fonte.st},txt:'Afinidade '+elemento+' 10%: aumenta o dano contra alvos fracos, não altera neutros e reduz contra resistentes.',passiva:null};
       delete itens[id].conj;
     }
   }
 }
 return bases;
}
