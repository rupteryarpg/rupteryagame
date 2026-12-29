// Poção de vida que cura aos poucos (pedido do dono, 27/12/2026: "poção de cura deve curar por tempo nao imediatamente mais por tempo por 15 segundos todas,
// deve aumentar um pouco a cura da poções para equilibrar isso"). Os números vêm do servidor junto com os da hunt: cat_config 'calibragem', parte `pocao`
// (calibragem.json explica). Sem eles, a poção cura na hora, como antes. A de mana não muda.
//  Uma cura por vez, nunca somadas: a poção que cura mais por segundo entra no lugar da outra; a igual só nos últimos segundos; a mais fraca espera acabar.
//  Assim nenhuma dose se perde e uma pequena não estica a força de uma grande. A cura continua se o herói apanha e para se ele cai.
// Usam: game.js (pequena, contador `pots`), rpg-system.js (as da mochila), hunt.js (quando o auto farm bebe), males.js (o ícone) e os textos de loja, mochila e wiki.
const RPPocao=window.RPPocao=(()=>{
 const PEQUENA=65,FIM=3,conf=()=>{const c=RPCalibragem.config()?.pocao;return c?.ligado&&c.segundos>0?c:null};
 // id: 'pocoes' (a pequena do contador, também a 'pocao-de-vida' antiga da mochila), 'pocao-de-vida-media' ou 'pocao-de-vida-grande'.
 const tam=id=>Math.max(0,POCOES.vida.indexOf(id)),base=id=>tam(id)?Armory.book.get(id).values.heal:PEQUENA;
 const seg=c=>Math.max(1,Math.round(c.segundos)),total=(id,mais=0)=>{const c=conf();return Math.round((base(id)+mais)*(c?c.ganho[tam(id)]??100:100)/100*(window.RPPets?.pocao()??1))};
 const ativa=()=>p?.curaAos||null,resta=()=>ativa()?Math.max(0,p.curaAos.ate-worldTime):0,cura=()=>p.rpg?.cura||0;
 // Por que esta poção não entra agora ('' = entra).
 function espera(id){const a=ativa(),c=conf();return a&&c&&resta()>FIM&&total(id,cura())/seg(c)<=a.seg+1e-9?'A poção ainda está curando.':''}
 // Bebe. Devolve o que curou na hora: tudo sem a regra, nada com ela.
 function bebe(id){
  const c=conf(),t=total(id,cura());if(!c)return ganha(p,'hp',t);
  const n=seg(c);p.curaAos={total:t,n,k:0,deu:0,seg:t/n,prox:worldTime+1,ate:worldTime+n};return 0
 }
 function tick(){
  const a=p?.curaAos;if(!a)return;if(p.dead){p.curaAos=null;return}
  while(p.curaAos===a&&worldTime>=a.prox){
   a.prox+=1;a.k++;const ate=Math.round(a.total*a.k/a.n),n=ganha(p,'hp',ate-a.deu);a.deu=ate;if(n>0)float(p.x+(a.k%2?-9:9),p.y-42,'+'+n,'#a5e29a');
   if(a.k>=a.n)p.curaAos=null
  }
 }
 const texto=id=>{const c=conf();return c?'Recupera '+total(id)+' de vida em '+seg(c)+' s':tam(id)?'Recupera '+base(id)+' de vida':'Recupera até '+PEQUENA+' de vida'};
 return {config:conf,total,ativa,resta,espera,bebe,tick,texto}
})();
