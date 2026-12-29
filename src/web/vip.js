// VIP da conta na tela (pedido do dono, 29/12/2026). Quem decide é o servidor (servidor/vip.sql); aqui só se mostra. Incluído em world-online.js.
//  RPVip.ativo() → é VIP agora? · RPVip.ate() → até quando (ms do servidor), ou 0 · RPVip.muda(f) → chama f a cada mudança e devolve como parar.
// A data chega ao entrar no jogo (`vip` na resposta do primeiro sync). Quem der ou tirar VIP com o jogo aberto passa a resposta por RPVip.receber.
const RPVip=window.RPVip=(()=>{
 let ate=0,visto=false;const quem=new Set(),agora=()=>window.RPWorld?.relogio?.()??Date.now(),ativo=()=>ate>agora();
 function confere(){const v=ativo();if(v===visto)return;visto=v;for(const f of quem)f(v)}
 function receber(v){ate=Number(v)||0;visto=!ativo();confere()}
 setInterval(confere,5000); // o VIP que acaba com o jogo aberto
 return {ativo,ate:()=>ativo()?ate:0,receber,muda:f=>{quem.add(f);return ()=>quem.delete(f)}}
})();
