// ───────────── Golpes dos chefes ─────────────
// Cada chefe tem os seus, cada um com uma forma e um jeito de escapar: sair da frente, chegar perto, trocar de linha, voltar para dentro
// (pedido do dono, 24/12/2026: "ta tudo a msm coisa"). Os Ecos usam os mesmos golpes. A mecânica de grupo fica em chefes-mecanicas.js.
// Quem move o chefe escolhe a mira. A área sai igual em todas as telas: só depende da casa de origem, da casa mirada, dos outros alvos e da vez.
//  fases(g)  lista de {t: segundos até bater, casas, fator: parte do dano do chefe}, mais:
//    de       quando o aviso dessa parte acende (sem ele, logo no começo) · mudo: sem aviso próprio (veja avisos)
//    empurra  tantas casas para longe do centro · puxa: até ficar a tantas casas dele · arrasta: tantas casas na direção dele · centro: sem ele, o chefe
//    fica     {seg, fator, lento}: o chão continua ferindo · onda: pega cada herói uma vez só por onda
//  avisos(g) áreas acesas no chão além das de cada fase · viaja(g) {t, dur, ate}: o chefe vai junto · costas: vira de costas para bater · furia: só abaixo de metade da vida
// O total de cada golpe fica em até 4 s (limite de luta-junta.js).
const linha=(gx,gy)=>walkable(gx,gy);
// A linha ao lado, para golpe que volta por outro caminho.
const vizinha=g=>linha(g.at.gx,g.at.gy+(g.par?1:-1))?g.at.gy+(g.par?1:-1):linha(g.at.gx,g.at.gy+(g.par?-1:1))?g.at.gy+(g.par?-1:1):g.at.gy;
// Até onde dá para ir nessa linha, de `de` casas até `n` casas do chefe.
const ponta=(g,s,n,gy)=>{let gx=g.o.gx;if(!linha(gx,gy))gy=g.o.gy;for(let i=0;i<n&&linha(gx+s,gy)&&zones[gy]?.[gx+s]===g.m.cfg.zone;i++)gx+=s;return center(gx,gy)};
const longe=(x,y)=>Math.hypot(x,y);
const bola=(g,q,r)=>g.casas(Math.ceil(r),Math.ceil(r),(x,y)=>longe(x,y)<=r,q);
const soma=(q,x,y)=>center(q.gx+x,q.gy+y);
const unicas=l=>{const v=new Set();return l.filter(c=>{const k=c.gx+','+c.gy;return !v.has(k)&&v.add(k)})};
const GOLPES={
 // ── Grifo Real: vento e penas. Ora manda ficar perto, ora manda correr.
 rasante:{dica:'Saia da faixa!',pose:'attack2',fases:g=>[{t:1.25,fator:1.35,casas:g.casas(13,7,(x,y)=>x*g.s>=0&&Math.abs(y+g.o.gy-g.at.gy)<=1)}],
  viaja:g=>({t:1.13,dur:.36,ate:ponta(g,g.s,11,g.at.gy)})},
 vendaval:{dica:'Fique perto dele!',pose:'attack',fases:g=>[{t:1.15,fator:.35,empurra:5,mudo:true,casas:g.casas(9,6,(x,y)=>longe(x,y)>2.3)},{t:2.15,fator:1.3,casas:g.casas(11,6,x=>Math.abs(x)>=8)}],
  avisos:g=>[{t:1.15,tom:'leaf',casas:g.casas(2,2,(x,y)=>longe(x,y)<=2.3)}],setas:g=>({t:1.15,para:1,raio:9})},
 penas:{dica:'Não pare de andar!',pose:'attack',fases:g=>[[1.05,0,0],[1.7,2*g.s,1],[2.35,-g.s,-1]].map(([t,x,y],i)=>({t,de:i?t-1:0,fator:.8,casas:unicas(g.alvos.flatMap(q=>bola(g,soma(q,x,linha(q.gx+x,q.gy+y)?y:-y),1.45))),alvos:g.alvos.map(q=>soma(q,x,linha(q.gx+x,q.gy+y)?y:-y))}))},
 // ── Cavaleiro sem Cabeça: gira a foice, atravessa a sala e joga a cabeça.
 ceifa:{dica:'Primeiro as costas dele, depois a frente!',pose:'attack',fases:g=>[1,-1].map((k,i)=>({t:i?1.7:.95,de:i?.75:0,fator:1.15,lado:k*g.s,casas:g.casas(4,4,(x,y)=>longe(x,y)<=3.5&&x*k*g.s>=(i?.1:-.1))}))},
 cavalgada:{dica:'Troque de linha!',pose:'attack2',fases:g=>{const r2=vizinha(g);return [{t:1.2,fator:1.35,fica:{seg:2.4,fator:.3},casas:g.casas(13,7,(x,y)=>x*g.s>=-1&&y+g.o.gy===g.at.gy)},{t:2.3,de:1.15,fator:1.35,fica:{seg:2.4,fator:.3},volta:true,casas:g.casas(13,7,(x,y)=>x*g.s>=-1&&y+g.o.gy===r2)}]},
  viaja:g=>[{t:1.06,dur:.42,ate:ponta(g,g.s,12,g.at.gy)},{t:2.16,dur:.42,ate:ponta(g,0,0,vizinha(g))}]},
 cabeca:{dica:'Ela vai por uma linha e volta pela outra!',pose:'attack',fases:g=>{const r2=vizinha(g),f=[];for(let i=0;i<4;i++){const trecho=r=>g.casas(12,7,(x,y)=>x*g.s>=i*3+(i?1:0)&&x*g.s<=i*3+3&&y+g.o.gy===r);f.push({t:.95+i*.13,mudo:true,onda:'ida',fator:1.1,casas:trecho(g.at.gy)},{t:2.3-i*.13,mudo:true,onda:'volta',fator:1.1,casas:trecho(r2)})}return f.sort((a,b)=>a.t-b.t)},
  avisos:g=>{const r2=vizinha(g),F=r=>g.casas(12,7,(x,y)=>x*g.s>=0&&x*g.s<=12&&y+g.o.gy===r);return [{t:1.34,casas:F(g.at.gy)},{t:2.3,de:1,casas:F(r2),fonte:soma(g.o,12*g.s,0)}]}},
 // ── Minotauro: puxa pela corrente, parte o chão e varre com o machado.
 corrente:{dica:'Vai puxar! Corra para longe!',pose:'attack2',fases:g=>[{t:1.1,fator:.25,puxa:1,mudo:true,casas:g.casas(8,6,(x,y)=>longe(x,y)<=8.2)},{t:2.15,de:.9,fator:1.7,casas:g.casas(3,3,(x,y)=>longe(x,y)<=2.7)}],setas:()=>({t:1.1,para:-1,raio:8})},
 terra:{dica:'Entre onde o chão já partiu!',pose:'attack',fases:g=>[[1.05,0,1.6],[1.6,1.6,3.3],[2.15,3.3,5.2]].map(([t,a,b])=>({t,fator:1.15,raio:b,casas:g.casas(6,6,(x,y)=>(a?longe(x,y)>a:true)&&longe(x,y)<=b)}))},
 machado:{dica:'Saia da frente dele!',pose:'attack',fases:g=>[{t:.95,fator:1.5,empurra:2,casas:g.casas(4,4,(x,y)=>longe(x,y)<=3.8&&x*g.s>=-.1)}]},
 // ── Medusa: a cauda puxa, as poças ficam, os raios deixam brechas.
 chicote:{dica:'Saia da linha! A cauda puxa!',pose:'attack2',fases:g=>[{t:.9,fator:.9,puxa:1,casas:g.casas(8,7,(x,y)=>x*g.s>=1&&y+g.o.gy===g.at.gy)},{t:1.75,de:.8,fator:1.25,casas:g.casas(2,2,(x,y)=>longe(x,y)<=2.1&&x*g.s>=0)}]},
 viboras:{dica:'Saia das poças!',pose:'attack2',fases:g=>[{t:1.15,fator:.8,fica:{seg:5,fator:.36,lento:true},alvos:g.alvos,casas:unicas(g.alvos.flatMap(q=>bola(g,q,1.5)))}]},
 olhar:{dica:'Fique entre os raios!',pose:'attack',fases:g=>[0,1].map(i=>({t:i?1.95:1.1,de:i?.95:0,fator:1.25,linhas:i,casas:g.casas(10,6,(x,y)=>x*g.s>=1&&(Math.abs(y)%2)===i)}))},
 // ── Dragão Ancião: sopra, bate com a cauda e queima o chão. Ferido, varre a sala com fogo.
 sopro:{dica:'Saia da frente do sopro!',pose:'attack2',fases:g=>[1.1,1.5,1.9].map((t,i)=>({t,mudo:i>0,fator:.6,...(i===2?{fica:{seg:2.4,fator:.32}}:{}),casas:g.casas(8,5,(x,y)=>x*g.s>=1&&longe(x,y)<=7.6&&Math.abs(y)<=x*g.s*.5+.6)}))},
 cauda:{dica:'Longe da cauda!',pose:'attack',costas:true,fases:g=>[{t:.95,fator:1.25,empurra:4,casas:g.casas(4,4,(x,y)=>longe(x,y)<=3.9&&x*g.s>=0)}]},
 brasas:{dica:'Fuja das marcas!',pose:'attack2',fases:g=>{const n=k=>((g.at.gx*7+g.at.gy*13+(g.par?5:0)+k*11)%7)-3,L=[g.alvos,g.alvos.concat(g.alvos[0])];return [1.25,2.05].map((t,i)=>{const q=[...L[i].map((a,j)=>i?soma(a,n(j)||2,0):a),soma(g.at,n(3+i)+(i?5:-5),n(5)%2),soma(g.at,n(6+i)+(i?-6:6),-n(5)%2)].filter(c=>linha(c.gx,c.gy));return {t,de:i?1:0,fator:.95,fica:{seg:2,fator:.3},alvos:q,casas:unicas(q.flatMap(c=>bola(g,c,1.1)))}})}},
 voo:{furia:true,dica:'Ache a linha sem fogo!',pose:'attack2',fases:g=>{const [a,b]=brechas(g),f=[];for(let i=0;i<14;i++)for(const [k,r,t] of [[1,a,1.35+i*.08],[-1,b,2.75+i*.08]])f.push({t,mudo:true,onda:k,fator:1.35,coluna:true,casas:g.casas(14,7,(x,y)=>Math.floor((x*k*g.s+14)/2)===i&&y+g.o.gy!==r)});return f.filter(q=>q.casas.length).sort((x,y)=>x.t-y.t)},
  avisos:g=>{const [a,b]=brechas(g),F=(r,k)=>({casas:g.casas(14,7,(x,y)=>y+g.o.gy!==r),fonte:soma(g.o,-14*k*g.s,0)}),S=r=>({tom:'leaf',casas:g.casas(14,7,(x,y)=>y+g.o.gy===r)});return [{t:2.4,...F(a,1)},{t:1.9,...S(a)},{t:3.8,de:2.2,...F(b,-1)},{t:3.4,de:2.2,...S(b)}]}},
 // ── Senhor do Abismo: abre fendas, suga para o buraco e fecha a coroa. Ferido, racha a sala em faixas.
 fenda:{dica:'Fora da cruz, depois dentro dela!',pose:'attack',fases:g=>{const cruz=(x,y)=>y===0||Math.abs(x)<=1;return [{t:1.1,fator:1.25,casas:g.casas(9,6,cruz)},{t:1.95,de:.95,fator:1.25,dentro:true,casas:g.casas(6,6,(x,y)=>!cruz(x,y)&&longe(x,y)<=5.6)}]}},
 buraco:{dica:'Está puxando! Corra para longe!',pose:'attack2',fases:g=>[...[.5,.95,1.4,1.85].map(t=>({t,mudo:true,fator:0,arrasta:1,centro:g.at,casas:g.casas(8,6,(x,y)=>longe(x,y)<=8.3&&(x||y),g.at)})),{t:2.35,fator:1.65,centro:g.at,casas:bola(g,g.at,2.8)}],setas:g=>({t:1.95,para:-1,raio:8,centro:g.at})},
 coroa:{dica:'Encoste nele, depois saia!',pose:'attack',fases:g=>[{t:1.15,fator:1.3,casas:g.casas(6,6,(x,y)=>longe(x,y)>2.3&&longe(x,y)<=5.4)},{t:2,de:1,fator:1.3,dentro:true,casas:g.casas(3,3,(x,y)=>longe(x,y)<=2.3)}]},
 apocalipse:{furia:true,dica:'Vá para a faixa apagada!',pose:'attack2',fases:g=>[0,1].map(i=>({t:i?2.5:1.5,de:i?1.35:0,fator:1.45,faixa:i,casas:g.casas(15,7,x=>(Math.floor((x+g.o.gx+99)/3)+(g.par?1:0))%2===i)}))},
 // ── Rainha de Vorgath: o crânio sopra e o fogo corre pelos dois lados, o manto queima em volta, crânios cruzam a sala. Ferida, ela se coroa.
 labareda:{dica:'Cada lado tem uma linha sem fogo!',pose:'attack',fases:g=>{const [a,b]=brechas(g),f=[];for(let i=0;i<7;i++)f.push({t:1.35+i*.13,mudo:true,onda:'maré',fator:1.35,trecho:i,...(i>4?{}:{fica:{seg:1.5,fator:.26}}),casas:g.casas(14,7,(x,y)=>Math.abs(x)>=i*2&&Math.abs(x)<i*2+2&&y+g.o.gy!==(x>=0?a:b))});return f.filter(q=>q.casas.length)},
  avisos:g=>{const [a,b]=brechas(g);return [{t:2.1,casas:g.casas(14,7,(x,y)=>y+g.o.gy!==(x>=0?a:b))},{t:2.1,tom:'leaf',casas:g.casas(14,7,(x,y)=>y+g.o.gy===(x>=0?a:b)&&Math.abs(x)>1)}]}},
 manto:{dica:'Saia de perto, depois volte!',pose:'attack',fases:g=>[{t:1.1,fator:1.45,empurra:1,casas:g.casas(3,3,(x,y)=>longe(x,y)<=2.6)},{t:2.05,de:1,fator:1.35,dentro:true,fica:{seg:1.8,fator:.28},casas:g.casas(7,6,(x,y)=>longe(x,y)>2.6&&longe(x,y)<=6.2)}]},
 cortejo:{dica:'Troque de linha: os crânios voltam pela outra!',pose:'attack2',fases:g=>{const f=[],par=y=>((y+g.o.gy+(g.par?1:0))%2+2)%2;for(let k=0;k<2;k++)for(let i=0;i<7;i++)f.push({t:(k?2.35:1.2)+i*.11,mudo:true,onda:k,fator:1.2,vez:k,casas:g.casas(14,7,(x,y)=>par(y)===k&&Math.floor(((k?-x:x)*g.s+14)/4)===i)});return f.filter(q=>q.casas.length).sort((a,b)=>a.t-b.t)},
  avisos:g=>{const par=y=>((y+g.o.gy+(g.par?1:0))%2+2)%2,F=k=>({casas:g.casas(14,7,(x,y)=>par(y)===k),fonte:soma(g.o,(k?14:-14)*g.s,0)});return [{t:1.86,...F(0)},{t:3.01,de:1.9,...F(1)}]}},
 coroacao:{furia:true,dica:'Três vezes! Corra para o quadro apagado!',pose:'attack2',fases:g=>[0,1,2].map(i=>({t:1.45+i*1.05,de:i?.35+i*1.05:0,fator:1.3,quadro:i,casas:g.casas(14,7,(x,y)=>((Math.floor((x+g.o.gx+99)/3)+Math.floor((y+g.o.gy+98)/2)+i+(g.par?1:0))%2)===0)}))},
 // [selo chefe-olho]
 // ── Olho da Ruptura (quest do nível 5): encara, gira os pedaços de mundo em volta dele e quebra o chão em placas.
 encarar:{dica:'Passe para trás dele!',pose:'attack',fases:g=>[{t:1.75,fator:1.3,casas:g.casas(9,6,(x,y)=>x*g.s>=0&&longe(x,y)<=8.6)}],avisos:g=>[{t:1.75,tom:'leaf',casas:g.casas(4,4,(x,y)=>x*g.s<=-1&&longe(x,y)<=4.2)}]},
 // Um ponteiro de oito casas de relógio. Quem ficou para trás dele está a salvo: cada herói só é pego uma vez por volta.
 // Cada casa acende 0,95 s antes de ferir: três ficam acesas na frente do ponteiro e mostram para que lado ele gira.
 ponteiro:{dica:'Entre onde o ponteiro já passou!',pose:'attack2',fases:g=>{const k=g.par?1:-1,ini=g.s>0?0:4;return Array.from({length:8},(_,i)=>({t:1.2+i*.34,de:i?.25+i*.34:0,onda:'volta',fator:1.15,setor:(ini+i*k+16)%8,casas:g.casas(5,5,(x,y)=>(x||y)&&longe(x,y)<=5.3&&(Math.round(Math.atan2(y,x)/(Math.PI/4))+8)%8===(ini+i*k+16)%8)}))}},
 placas:{dica:'Vá para a placa que já quebrou!',pose:'attack2',fases:g=>[0,1].map(i=>({t:i?2.45:1.35,de:i?1.3:0,fator:1.15,casas:g.casas(7,6,(x,y)=>longe(x,y)<=6.6&&(Math.floor((x+g.o.gx+98)/2)+Math.floor((y+g.o.gy+98)/2)+(g.par?1:0))%2===i)}))}
 // [/selo chefe-olho]
 ,// ── T-Rex Rubro (Ruptura Ativa): morde de perto, pula em cima, ruge pedras e atravessa a caldeira correndo. No fim da investida ele
 // fica tonto: é a hora de bater. Ferido, investe três vezes seguidas, cada vez por uma linha.
 bote:{dica:'Saia da frente da boca!',pose:'attack',fases:g=>[{t:1.05,fator:1.5,casas:g.casas(5,4,(x,y)=>x*g.s>=0&&longe(x,y)<=5&&Math.abs(y)<=x*g.s*.55+1)}],viaja:g=>({t:.8,dur:.2,ate:ponta(g,g.s,Math.min(2,Math.max(0,Math.abs(g.at.gx-g.o.gx)-1)),g.o.gy)})},
 pisao:{dica:'Saia da marca, e longe da onda!',pose:'attack2',fases:g=>[{t:1.3,fator:1.45,centro:g.at,casas:bola(g,g.at,1.9)},{t:1.95,de:1.05,fator:.95,empurra:3,centro:g.at,dentro:true,casas:g.casas(5,5,(x,y)=>longe(x,y)>1.9&&longe(x,y)<=4.6,g.at)}],viaja:g=>({t:.9,dur:.36,ate:g.at})},
 rugido:{dica:'Chove fogo! Fuja das marcas!',pose:'rugido',fases:g=>{const n=k=>((g.at.gx*5+g.at.gy*11+(g.par?3:0)+k*13)%9)-4,L=[g.alvos,g.alvos];return [{t:.95,fator:0,empurra:2,mudo:true,casas:g.casas(4,4,(x,y)=>longe(x,y)<=3.6)},...[1.5,2.3].map((t,i)=>{const q=[...L[i].map((a,j)=>i?soma(a,n(j)||3,0):a),...[0,1,2].map(j=>soma(g.at,n(3+i*3+j)+(j-1)*5,n(7+i+j)%3))].filter(c=>linha(c.gx,c.gy));return {t,de:i?1.25:.35,fator:1,alvos:q,casas:unicas(q.flatMap(c=>bola(g,c,1.2)))}})]},setas:()=>({t:.95,para:1,raio:4})},
 investida:{tonto:2.6,dica:'Troque de linha! Ele fica tonto no fim!',pose:'investida',fases:g=>[{t:1.35,fator:1.7,empurra:2,casas:g.casas(26,7,(x,y)=>x*g.s>=0&&x*g.s<=corrida(g)+2&&Math.abs(y+g.o.gy-g.at.gy)<=1)}],viaja:g=>({t:1.2,dur:.45,ate:ponta(g,g.s,corrida(g),g.at.gy)})},
 estouro:{furia:true,tonto:2.6,dica:'São três! Troque de linha a cada uma!',pose:'investida',fases:g=>rumos(g).map((q,i)=>({t:1.25+i*1.15,de:i?.2+i*1.15:0,fator:1.35,empurra:1,volta:i>0,rumo:q,casas:g.casas(26,7,(x,y)=>x*g.s>=0&&x*g.s<=corrida(g)+2&&Math.abs(y+g.o.gy-q.gy)<=(i===1?0:1))})),viaja:g=>rumos(g).map((q,i)=>({t:1.1+i*1.15,dur:.45,ate:ponta(g,g.s,i===1?0:corrida(g),q.gy)}))}
};
// A investida passa do alvo e para seis casas depois: quem desviou alcança o T-Rex ainda tonto.
const corrida=g=>Math.min(22,Math.abs(g.at.gx-g.o.gx)+6);
// As três linhas da Fúria do Rubro: a do alvo, a de cima ou de baixo dele, e a do alvo de novo, indo e voltando.
const rumos=g=>{const l=[];for(let y=-7;y<=7;y++)if(linha(g.o.gx,g.o.gy+y)&&zones[g.o.gy+y]?.[g.o.gx]===g.m.cfg.zone&&sight(g.o,center(g.o.gx,g.o.gy+y)))l.push(g.o.gy+y);const a=l.includes(g.at.gy)?g.at.gy:g.o.gy,i=l.indexOf(a),b=l[i>1?i-2:Math.min(l.length-1,i+2)];return [{gy:a,s:g.s},{gy:b,s:-g.s},{gy:a,s:g.s}]};
// As duas linhas sem fogo do Voo de fogo: nunca a do chefe duas vezes seguidas, sempre perto da primeira.
function brechas(g){
 const l=[];for(let y=-7;y<=7;y++)if(linha(g.o.gx,g.o.gy+y)&&zones[g.o.gy+y]?.[g.o.gx]===g.m.cfg.zone&&sight(g.o,center(g.o.gx,g.o.gy+y)))l.push(g.o.gy+y);
 const i=(g.at.gx+g.at.gy*3+(g.par?1:0))%l.length,j=i+(g.par?2:-2);return [l[i],l[j]??l[i+(g.par?-2:2)]??l[(i+1)%l.length]]
}
let hazards=[];
const clearEvents=()=>{hazards=[];for(const m of monsters)if(m.cfg.front){m.wind=null;m.aggro=false;m.returning=false;m.nextSkill=0}};
function sight(a,b){
 const dx=b.gx-a.gx,dy=b.gy-a.gy,n=Math.max(Math.abs(dx),Math.abs(dy));
 for(let step=1;step<=n;step++)if(!walkable(a.gx+Math.round(dx*step/n),a.gy+Math.round(dy*step/n)))return false;
 return true
}
function castAt(m,t,skill){
 const o=center(m.gx,m.gy),at=center(t.gx,t.gy),outros=m.cfg.echo?[]:RPLuta.alvos(m).filter(q=>q!==t&&tileDistance(m,q)<=14).slice(0,4).map(q=>center(q.gx,q.gy)),par=(m.seq||0)%2;
 if(!prepara(m,skill,o,at,0,0,outros))return false;
 m.wind.dito=true;RPLuta.anuncia(m,1,m.cfg.skills.indexOf(skill),o,at,m.wind.dur,0,par,t,outros);return true
}
// O mesmo golpe, avisado pela tela que controla o chefe: a área, a pose e os efeitos são os mesmos, e ele acaba junto.
function repeteMagia(m,i,o,at,dur,corta,par,outros){
 const skill=m.cfg.skills?.[i];m.seq=par;if(!GOLPES[skill?.type]||!prepara(m,skill,o,at,dur,corta,outros))return false;
 m.wind.copia=true;m.rotation=(i+1)%m.cfg.skills.length;return true
}
// Tudo o que o golpe vai fazer. par: a vez (0 ou 1), que troca o lado e a brecha.
function monta(m,skill,o,t,outros=[]){
 const G=GOLPES[skill.type],g={m,o:center(o.gx,o.gy),at:center(t.gx,t.gy),s:Math.sign(t.gx-o.gx)||((m.seq||0)%2?1:-1),par:(m.seq||0)%2, // alvo na mesma coluna: o lado sai da vez, igual em todas as telas
 alvos:[t,...outros].map(q=>center(q.gx,q.gy)),
  casas(rx,ry,teste,c=g.o){const l=[];for(let y=-ry;y<=ry;y++)for(let x=-rx;x<=rx;x++){const gx=c.gx+x,gy=c.gy+y;if(walkable(gx,gy)&&zones[gy]?.[gx]===m.cfg.zone&&teste(x,y)){const q=center(gx,gy);if(sight(c,q))l.push(q)}}return l}};
 const fases=G.fases(g);return {G,g,fases,dur:Math.max(...fases.map(f=>f.t)),avisos:G.avisos?.(g)||[],viaja:[].concat(G.viaja?.(g)||[]),setas:G.setas?.(g)}
}
// total e corta: quando o aviso chega de outra tela, quanto dura o golpe lá e quantos segundos já tinham passado.
function prepara(m,skill,o,t,total,corta,outros){
 const h=monta(m,skill,o,t,outros),cells=unicas(h.fases.flatMap(f=>f.casas));if(!cells.length)return false;
 const s=h.G.costas?-1:1;face(m,(t.x-o.x)*s,(t.y-o.y)*s);if(h.G.costas||t.x===o.x)m.flip=h.g.s*s<0;
 const from=worldTime-corta,end=from+h.dur;
 m.wind={skill,...h,cells,from,end,at:h.g.at,o:h.g.o,s:h.g.s,dica:h.G.dica};
 posa(m,h.G.pose,h.fases[0].t+.38);m.actionStart-=corta;m.actionEnd-=corta;
 if(h.viaja.length)m.viajaAte=end+.6;
 RPArte.mob.aviso(m,m.wind);window.RPSom?.combat?.golpeChefe?.(m,m.wind);
 m.nextAtk=end+(m.cfg.boss?.91:1.22);
 // O próximo vem depois de um tempo, menor quando a vida cai da metade (FURIA, em efeitos-feras.js, acende o corpo dele). Na sala o tempo e a
 // força (magiaX) vêm de salas.json → forca; os do Eco, na caçada, de salas.json → eco.
 const furia=+(m.hp<m.maxhp*.5);m.nextSkill=end+(m.cfg.espera?m.cfg.espera[furia]:furia?1.25:1.9);
 m.seq=(m.seq||0)+1;return true
}
const posa=(m,pose,dur)=>action(m,RAW[m.id].anims[pose]||window.RP_POSES?.[m.id]?.includes(pose)?pose:'attack',dur);
// Um passo do golpe em curso, aqui e na cópia de outra tela.
function anda(m){
 const h=m.wind;if(!h?.fases)return;const t=worldTime-h.from;
 for(const v of h.viaja)if(!v.foi&&t>=v.t){v.foi=true;vai(m,v.ate,v.dur)}
 h.fases.forEach((f,i)=>{
  // A pose recomeça para bater junto com cada parte que vem bem depois da anterior.
  if(i&&!f.posou&&t>=f.t-.4){f.posou=true;if(f.t-h.fases[i-1].t>=.5&&f.fator){if(f.volta)m.flip=!m.flip;else if(f.lado)m.flip=f.lado<0;posa(m,h.G.pose,.75)}}
  if(!f.foi&&t>=f.t){f.foi=true;bate(m,h,f,i)}
 })
}
// O chefe corre até uma casa, sem parar em quem estiver no caminho.
function vai(m,q,dur){m.route=[];m.fila=[];m.step={fx:m.x,fy:m.y,fgx:m.gx,fgy:m.gy,tx:q.x,ty:q.y,elapsed:0,duration:dur};if(Math.abs(q.x-m.x)>4)m.flip=q.x<m.x;m.gx=q.gx;m.gy=q.gy;m.moving=true}
const pega=(m,casas)=>!p.dead&&!m.dead&&locate(p)?.id===m.cfg.zone&&casas.some(c=>same(c,p));
function bate(m,h,f,i){
 RPArte.mob.estoura(m,h,f,i);
 if(f.fica)hazards.push({m,casas:f.casas,fator:f.fica.fator,lento:f.fica.lento,next:worldTime+.72,until:worldTime+f.fica.seg});
 if(!pega(m,f.casas)||f.onda&&h.levou?.has(f.onda))return;
 if(f.onda)(h.levou||=new Set).add(f.onda);
 RPLuta.fere(h,()=>{
  if(f.fator)damagePlayer(m.cfg.dmg*f.fator*(m.cfg.magiaX||1),m);
  const c=f.centro||h.o,longe=m.cfg.echo?3:12;
  if(f.empurra)leva(p.gx+(Math.sign(p.gx-c.gx)||h.s)*Math.min(f.empurra,longe),p.gy,.09*Math.min(f.empurra,longe));
  else if(f.puxa!=null)leva(m.gx+(Math.sign(p.gx-m.gx)||h.s)*f.puxa,m.gy+clamp(p.gy-m.gy,-1,1),.3,longe);
  else if(f.arrasta)leva(p.gx+clamp(c.gx-p.gx,-f.arrasta,f.arrasta),p.gy+(p.gx===c.gx?clamp(c.gy-p.gy,-1,1):0),.17)
 })
}
// Empurrão ou puxão: o herói desliza até a casa pedida, ou até a última livre no caminho. Só mexe no herói desta tela.
function leva(gx,gy,dur,max=12){
 if(p.dead||p.samDash||worldTime<(p.immune||0))return false;
 const n=Math.max(Math.abs(gx-p.gx),Math.abs(gy-p.gy));if(!n)return false;let fim=null;
 for(let k=1;k<=Math.min(n,max);k++){const q=center(p.gx+Math.round((gx-p.gx)*k/n),p.gy+Math.round((gy-p.gy)*k/n));if(!walkable(q.gx,q.gy)||gate(q.gx,q.gy))break;if(!occupied(q.gx,q.gy,p))fim=q}
 if(!fim)return false;
 p.step={fx:p.x,fy:p.y,fgx:p.gx,fgy:p.gy,tx:fim.x,ty:fim.y,elapsed:0,duration:dur};p.gx=fim.gx;p.gy=fim.gy;p.moving=true;path=[];pendingDir=null;walkGoal=null;clickMark=null;
 p.samLock=Math.max(p.samLock||0,worldTime+dur+.04);return true
}
function resolve(m){anda(m);const h=m.wind;m.wind=null;if(h?.G?.tonto&&!m.dead){m.stun=worldTime+h.G.tonto;m.actionEnd=worldTime;window.RPSom?.combat?.cena?.(m,'tonto')}}
// Golpe da vez. O de fúria só entra abaixo de metade da vida.
function daVez(m){
 const l=m.cfg.skills;let k=m.rotation||0;
 for(let i=0;i<l.length;i++,k++){const s=l[k%l.length];if(GOLPES[s.type]?.furia&&m.hp>=m.maxhp*.5)continue;m.rotation=(k+1)%l.length;return s}
}
