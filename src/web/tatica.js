// Movimento de caça no estilo Tibia: kite, box e um por vez.
// Só decide para onde andar. Não desenha, não lê a tela e não altera o jogo, para rodar igual num servidor.
const Tatica=(()=>{
 const DIRS=[[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]],DIAGONAL=1.5;
 const VISAO=7,VISAO_INICIAL=5;// a que distância a criatura percebe o jogador
 const CASA=Infinity;// Sem coleira: a criatura persegue até onde o jogador for (só larga se ele sair da área ou ficar a mais de 10 SQMs; veja think em game.js)
 const dist=(a,b)=>Math.max(Math.abs(a.gx-b.gx),Math.abs(a.gy-b.gy));
 // Casas alcançáveis a partir do jogador, com o custo em passos retos. `passo` diz se dá para sair de uma casa numa direção.
 function alcancar(p,passo,limite){
  const inicio={gx:p.gx,gy:p.gy,custo:0,primeiro:null,de:null},vistos=new Map([[p.gx+','+p.gy,inicio]]),fila=[inicio],prontas=[];
  while(fila.length){
   let k=0;for(let i=1;i<fila.length;i++)if(fila[i].custo<fila[k].custo)k=i;
   const a=fila.splice(k,1)[0];if(a.fechada)continue;a.fechada=true;prontas.push(a);
   for(const d of DIRS){
    const custo=a.custo+(d[0]&&d[1]?DIAGONAL:1);if(custo>limite||!passo(a.gx,a.gy,d[0],d[1]))continue;
    const chave=(a.gx+d[0])+','+(a.gy+d[1]),b=vistos.get(chave);
    if(b&&b.custo<=custo)continue;
    const novo={gx:a.gx+d[0],gy:a.gy+d[1],custo,primeiro:a.primeiro||d,de:a};
    if(b)b.fechada=true;vistos.set(chave,novo);fila.push(novo)
   }
  }
  return prontas
 }
 const abertura=(a,passo)=>DIRS.reduce((n,d)=>n+(passo(a.gx,a.gy,d[0],d[1])?1:0),0);
 // Kite: a casa que mantém distância de quem persegue, sem beco, sem acordar outros grupos e sem tirar ninguém da área dele.
 // atras: [{gx,gy,casa,vel}] com vel relativa à do jogador. dormindo: [{gx,gy}]. ultimo: direção do passo anterior.
 function fugir({p,passo,atras,dormindo=[],ultimo=null}){
  const folga=a=>atras.reduce((m,h)=>Math.min(m,dist(h,a)-a.custo*h.vel),9);
  let melhor=null,nota=-Infinity;
  for(const a of alcancar(p,passo,7)){
   a.folga=a.de?Math.min(a.de.folga,folga(a)):9;
   if(!a.primeiro)continue;
   let v=2.2*Math.min(folga(a),4)+1.4*Math.min(a.folga,2)+.35*abertura(a,passo)-.12*a.custo;
   for(const h of atras)v-=1.6*Math.max(0,dist(a,h.casa)-CASA+1);
   for(const m of dormindo)if(dist(a,m)<=VISAO)v-=1.1;
   if(ultimo){const c=ultimo[0]*a.primeiro[0]+ultimo[1]*a.primeiro[1];v+=c>0?.5:c<0?-.7:0}
   if(v>nota){nota=v;melhor=a}
  }
  return melhor&&{dir:melhor.primeiro,folga:melhor.folga}
 }
 // Um por vez: a casa mais perto longe da vista de quem ainda dorme, para brigar só com quem veio.
 function afastar({p,passo,dormindo,raio=VISAO}){
  const vendo=a=>dormindo.reduce((n,m)=>n+(dist(a,m)<=raio?1:0),0),aqui=vendo(p);if(!aqui)return null;
  let melhor=null,nota=aqui*4;
  for(const a of alcancar(p,passo,6)){if(!a.primeiro)continue;const v=vendo(a)*4+a.custo*.6;if(v<nota){nota=v;melhor=a}}
  return melhor&&{dir:melhor.primeiro}
 }
 // Box: casa aberta por perto, onde cabem mais monstros em volta.
 function abrir({p,passo,livres=6}){
  if(abertura(p,passo)>=livres)return null;
  let melhor=null,nota=abertura(p,passo);
  for(const a of alcancar(p,passo,3)){if(!a.primeiro)continue;const v=abertura(a,passo)-a.custo*.8;if(v>nota){nota=v;melhor=a}}
  return melhor&&{dir:melhor.primeiro}
 }
 // ───────────── Monstros ─────────────
 // Até que distância cada atirador chega. Quem não está aqui vem para cima, mesmo atirando. Atirador não dá kite (pedido do dono,
 // 23/12/2026): entra no alcance, fecha a box e bate; quando o herói encosta, fica.
 const MANTEM={w_witch:4,w_eye:4,w_watcher:4,w_satyr:4,w_satyr1:4,w_satyr2:4,w_satyr3:4};
 // Fração de vida em que a criatura foge. Só corpo a corpo: atirador fugindo não dava para alcançar.
 const FOGE={w_goblin:.18,w_orc:.12,kob:.12};
 const visao=c=>Math.max(c.level>=8?VISAO:VISAO_INICIAL,c.range||1);
 // Passo para longe do alvo, sem sair da área da criatura. Só para quem foge com pouca vida.
 function recuar({m,alvo,passo,casa}){
  const d=dist(m,alvo);let melhor=null,nota=0;
  for(const [dx,dy] of DIRS){
   if(!passo(m.gx,m.gy,dx,dy))continue;
   const a={gx:m.gx+dx,gy:m.gy+dy},ganho=dist(a,alvo)-d;if(ganho<0||dist(a,casa)>CASA)continue;
   const v=ganho*2+(Math.abs(a.gx-alvo.gx)+Math.abs(a.gy-alvo.gy))*.1-(dx&&dy?.6:0);
   if(ganho>0&&v>nota){nota=v;melhor=[dx,dy]}
  }
  return melhor
 }
 // Atirador no alcance: passo para o lado do alvo onde há menos gente, até a turma cercar o herói (a box fica a 2 casas dele).
 // Nunca aumenta a distância, e com o herói encostado não sai do lugar. `ve` confirma que ele ainda enxerga o alvo.
 function fechar({m,alvo,passo,outros=[],ve=null}){
  const d=dist(m,alvo);if(d<2)return null;
  const lado=a=>Math.atan2(a.gy-alvo.gy,a.gx-alvo.gx),folga=a=>outros.reduce((v,o)=>{const g=Math.abs(lado(a)-lado(o));return Math.min(v,g,Math.PI*2-g)},Math.PI);
  let melhor=null,nota=folga(m)+.12;
  for(const [dx,dy] of DIRS){
   if(!passo(m.gx,m.gy,dx,dy))continue;
   const a={gx:m.gx+dx,gy:m.gy+dy},da=dist(a,alvo);if(da<2||da>d||ve&&!ve(a))continue;
   const v=folga(a);if(v>nota){nota=v;melhor=[dx,dy]}
  }
  return melhor
 }
 // Troca de lugar em volta do alvo. Abre espaço para os outros e fecha o box.
 function rodear({m,alvo,passo,casa,sorte}){
  const d=dist(m,alvo),op=DIRS.slice(0,4).filter(([dx,dy])=>{const a={gx:m.gx+dx,gy:m.gy+dy};return passo(m.gx,m.gy,dx,dy)&&dist(a,alvo)===d&&dist(a,casa)<=CASA});
  return op.length?op[Math.min(op.length-1,Math.floor(sorte*op.length))]:null
 }
 return {CASA,MANTEM,FOGE,dist,alcancar,fugir,afastar,abrir,visao,recuar,fechar,rodear}
})();
