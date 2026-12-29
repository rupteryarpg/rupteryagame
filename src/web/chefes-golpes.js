// ───────────── Golpes dos chefes ─────────────
// Cada chefe tem os seus, cada um com uma forma e um jeito de escapar: sair da frente, chegar perto, trocar de linha, voltar para dentro
// (pedido do dono, 24/12/2026: "ta tudo a msm coisa"). Os Ecos usam os mesmos golpes. A mecânica de grupo fica em chefes-mecanicas.js.
// Quem move o chefe escolhe a mira. A área sai igual em todas as telas: só depende da casa de origem, da casa mirada, dos outros alvos e da vez.
//  fases(g)  lista de {t: segundos até bater, casas, fator: parte do dano do chefe}, mais:
//    de       quando o aviso dessa parte acende (sem ele, logo no começo) · mudo: sem aviso próprio (veja avisos)
//    empurra  tantas casas para longe do centro · puxa: até ficar a tantas casas dele · arrasta: tantas casas na direção dele · centro: sem ele, o chefe
//    fica     {seg, fator, lento}: o chão continua ferindo · onda: pega cada herói uma vez só por onda
//  gesto     em que quadro o corpo está em cada instante, para o soco cair junto com o dano: {bate: quadro do contato de cada parte, arma: quantos
//            quadros antes ele começa a descer, quando(g,fases): os segundos (sem ele, os das fases)} ou uma função que dá a lista pronta [segundo, quadro, animação]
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
 labareda:{dica:'Cada lado tem uma linha sem fogo!',pose:'attack',fases:g=>{const [a,b]=brechas(g),f=[];for(let i=0;i<7;i++)f.push({t:1.35+i*.13,mudo:true,onda:'m',fator:1.35,trecho:i,...(i>4?{}:{fica:{seg:1.5,fator:.26}}),casas:g.casas(14,7,(x,y)=>Math.abs(x)>=i*2&&Math.abs(x)<i*2+2&&y+g.o.gy!==(x>=0?a:b))});return f.filter(q=>q.casas.length)},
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
 placas:{dica:'Vá para a placa que já quebrou!',pose:'attack2',fases:g=>[0,1].map(i=>({t:i?2.45:1.35,de:i?1.3:0,fator:1.15,casas:g.casas(7,6,(x,y)=>longe(x,y)<=6.6&&(Math.floor((x+g.o.gx+98)/2)+Math.floor((y+g.o.gy+98)/2)+(g.par?1:0))%2===i)}))},
 // [/selo chefe-olho]
 // [selo golpes-10-ao-50]
 // Os sete chefes das quests do 10 ao 45 são do dono (arte/chefes-do-dono.py): attack2 é o ataque e attack3 o especial do pacote dele, e cada golpe bate no quadro
 // de contato que ele marcou. O terceiro golpe de cada um usa um desses dois gestos com uma área própria.
 // ── Rei Gosma (nível 10): cospe globos que viram poça, salta e espalha a onda, e chama a gosma dos lados.
 cuspe:{dica:'Saia da poça, mas não para o lado!',pose:'attack2',gesto:{bate:[10],quando:(g,f)=>f.map(q=>q.t-.45)},fases:g=>{const l=[soma(g.at,-3,0),soma(g.at,3,0)].filter(q=>dentro(g,q.gx,q.gy));return [{t:1.3,fator:1.1,fica:{seg:3.4,fator:.28,lento:true},globos:g.alvos,casas:unicas(g.alvos.flatMap(q=>bola(g,q,1.6)))},{t:2.25,de:1,fator:1.1,fica:{seg:2.6,fator:.28,lento:true},globos:l,casas:unicas(l.flatMap(q=>bola(g,q,1.45)))}].filter(f=>f.casas.length)}},
 salto:{dica:'Saia de baixo dele, para cima ou para baixo!',pose:'attack3',gesto:{bate:[24],arma:14,quando:()=>[1.4]},fases:g=>[{t:1.4,fator:1.35,empurra:2,centro:g.at,fica:{seg:2.2,fator:.28,lento:true},casas:bola(g,g.at,2.3)},
   ...[0,1,2].map(i=>({t:1.62+i*.17,mudo:true,onda:'lodo',fator:1,onde:i,centro:g.at,casas:g.casas(9,1,x=>Math.abs(x)>2*i+2&&Math.abs(x)<=2*i+4,g.at)}))].filter(f=>f.casas.length),
  avisos:g=>[{t:1.9,casas:g.casas(9,1,x=>Math.abs(x)>2&&Math.abs(x)<=8,g.at),fonte:g.at}],viaja:g=>({t:.72,dur:.66,ate:perto(g,g.at)})},
 enchente:{dica:'A gosma vem dos lados! Corra para perto dele!',pose:'attack3',gesto:{bate:[24],arma:14,quando:()=>[.95]},fases:g=>[[1.15,7,11],[1.8,4.6,7],[2.45,2.6,4.6]].map(([t,a,b],i)=>({t,de:i*.6,fator:1.05,onda:'cheia',fica:{seg:2.8-i*.6,fator:.26},casas:g.casas(11,6,x=>Math.abs(x)>a&&Math.abs(x)<=b)})),
  avisos:g=>[{t:2.45,tom:'leaf',casas:g.casas(2,6,()=>true)}]},
 // ── Colosso Partido (20): o punho raspa o chão e solta brasa, o núcleo do peito varre a sala e o pisão faz tudo tremer, menos um canto.
 martelo:{dica:'A brasa fica no chão! Fuja para o outro lado!',pose:'attack2',gesto:{bate:[14],quando:()=>[1.14,2.19]},fases:g=>[0,1].map(i=>{const y0=g.at.gy+(i?3*rumoY(g,3):0);return [0,1,2].map(j=>({t:(i?2.35:1.3)+j*.11,mudo:true,onda:'brasa'+i,fator:1.25,fica:{seg:i?1.8:2.8,fator:.3},faixa:y0,trecho:j,casas:g.casas(12,7,(x,y)=>x*g.s>=j*4+(j?1:0)&&x*g.s<=j*4+4&&Math.abs(y+g.o.gy-y0)<=1)}))}).flat().filter(f=>f.casas.length),
  avisos:g=>[0,1].map(i=>{const y0=g.at.gy+(i?3*rumoY(g,3):0);return {t:i?2.35:1.3,de:i?1.05:0,casas:g.casas(12,7,(x,y)=>x*g.s>=0&&Math.abs(y+g.o.gy-y0)<=1)}}).filter(a=>a.casas.length)},
 nucleo:{dica:'O raio varre a sala! Passe para onde ele já bateu!',pose:'attack3',gesto:{bate:[20,25,30],arma:6,segue:true},fases:g=>{const k=rumoY(g,5);return [0,1,2].map(i=>({t:1.45+i*.75,de:i*.6,fator:1.05,pulso:i,linha:g.at.gy+k*(i*3-1),casas:g.casas(12,7,(x,y)=>x*g.s>=1&&Math.abs(y+g.o.gy-g.at.gy-k*(i*3-1))<=1)})).filter(f=>f.casas.length)}},
 tremor:{dica:'Corra para o canto livre!',pose:'attack2',gesto:{bate:[14],arma:7},fases:g=>{const l=canto(g);return [{t:1.95,fator:1.5,casas:g.casas(10,6,(x,y)=>!l(x,y))}]},avisos:g=>[{t:1.95,tom:'leaf',casas:g.casas(10,6,canto(g))}]},
 // ── Maestro sem Rosto (25): três notas em três tempos, a corrente que prende antes das estacas e a luz do palco, que é a única saída.
 pauta:{dica:'A linha livre muda a cada nota: vá com ela!',pose:'attack2',gesto:{bate:[14,19,24],arma:7},fases:g=>[0,1,2].map(i=>({t:1.2+i*.95,de:i*.95+(i?.2:0),fator:.95,batida:i,casas:g.casas(10,6,(x,y)=>!naPauta(g,y,i))})),
  avisos:g=>[0,1,2].map(i=>({t:1.2+i*.95,de:i*.95+(i?.2:0),tom:'leaf',casas:g.casas(10,6,(x,y)=>naPauta(g,y,i))}))},
 compasso:{dica:'Corra para longe! Depois das correntes vêm as estacas!',pose:'attack3',gesto:{bate:[18,31],arma:6},fases:g=>[{t:1.2,fator:.6,fica:{seg:.9,fator:.1,lento:true},alvos:g.alvos,casas:unicas(g.alvos.flatMap(q=>bola(g,q,1.5)))},{t:2.5,de:.9,fator:1.45,alvos:g.alvos,casas:unicas(g.alvos.flatMap(q=>bola(g,q,3.1)))}]},
 holofote:{dica:'Entre na luz e siga com ela!',pose:'attack3',gesto:{bate:[18,31],arma:7},fases:g=>luzes(g).map((q,i)=>({t:i?3.1:1.7,de:i?1.75:0,fator:1.25,luz:q,casas:g.casas(12,6,(x,y)=>longe(x+g.o.gx-q.gx,y+g.o.gy-q.gy)>1.6)})),
  avisos:g=>luzes(g).map((q,i)=>({t:i?3.1:1.7,de:i?1.75:0,tom:'leaf',casas:bola(g,q,1.6),fonte:q}))},
 // ── Campeão Esquecido (35): avança em três talhos, fecha o círculo do duelo e chama as espadas do sol na ordem em que o chão acendeu.
 trinca:{dica:'Desvie de um lado, do outro, e saia da frente!',pose:'attack2',gesto:{bate:[14],arma:6},fases:g=>{const k=g.par?1:-1,l=avanco(g),F=(x,y,r)=>x*g.s>=-.1&&longe(x,y)<=r;return [{t:1.05,fator:1.05,corte:k,centro:l[0],casas:g.casas(5,5,(x,y)=>F(x,y,4.8)&&y*k>=0,l[0])},{t:2,de:1,fator:1.05,corte:-k,centro:l[1],casas:g.casas(5,5,(x,y)=>F(x,y,4.8)&&y*k<=0,l[1])},{t:2.95,de:1.95,fator:1.35,corte:0,empurra:2,centro:l[2],casas:g.casas(5,5,(x,y)=>F(x,y,4),l[2])}]},
  viaja:g=>avanco(g).map((q,i)=>({t:.8+i*.95,dur:.24,ate:q}))},
 duelo:{dica:'Entre no círculo e saia do meio!',pose:'attack3',gesto:()=>[[0,0],[.8,12],[1.4,23],[1.6,35],[1.98,53],[1.98,0,'attack2'],[2.26,9],[2.5,14],[3.2,33]],fases:g=>[{t:1.4,fator:1.15,centro:g.at,casas:g.casas(9,6,(x,y)=>longe(x,y)>3.4&&longe(x,y)<=8.6,g.at)},{t:2.5,de:1.35,fator:1.5,centro:g.at,casas:bola(g,g.at,1.6)}],viaja:g=>({t:2.2,dur:.28,ate:perto(g,g.at)}),
  avisos:g=>[{t:1.4,tom:'leaf',casas:g.casas(4,4,(x,y)=>longe(x,y)>1.6&&longe(x,y)<=3.4,g.at),fonte:g.at}]},
 juizo:{dica:'As espadas caem na ordem em que o chão acende!',pose:'attack3',gesto:{bate:[23,29,35],arma:9,segue:true},fases:g=>espadas(g).map((x0,i)=>({t:1.75+i*.68,de:i*.38,fator:1.3,espada:i,faixa:x0,casas:g.casas(16,7,x=>Math.abs(x+g.o.gx-x0)<=2)})).filter(f=>f.casas.length)},
 // ── Leviatã Pálido (40): cobre metade da sala com a maré, solta um redemoinho que anda e levanta anéis de água.
 mare:{dica:'A maré cobre uma metade por vez!',pose:'attack2',gesto:{bate:[15],arma:7},fases:g=>{const [a,b]=metades(g);return [a,b,a].map((r,i)=>({t:1.3+i*1.05,de:i?.25+i*1.05:0,fator:1.1,metade:i%2,casas:g.casas(12,6,(x,y)=>r.includes(y+g.o.gy))}))}},
 abismo:{dica:'O redemoinho anda! Passe por trás dele!',pose:'attack3',gesto:{bate:[24],arma:9,quando:(g,f)=>[f.find(q=>q.jato!==undefined).t]},fases:g=>funil(g).flatMap((q,i)=>[{t:1+i*.7,mudo:true,fator:0,arrasta:1,centro:q,casas:g.casas(4,4,(x,y)=>(x||y)&&longe(x,y)<=4.3,q)},{t:1.45+i*.7,de:i*.7,fator:1.2,jato:i,centro:q,casas:bola(g,q,2)}]).sort((a,b)=>a.t-b.t),setas:g=>({t:1.4,para:-1,raio:5,centro:funil(g)[0]})},
 aneis:{dica:'Pule de anel em anel!',pose:'attack3',gesto:{bate:[24],arma:8},fases:g=>[0,1,2].map(i=>({t:1.25+i*.95,de:i?.25+i*.95:0,fator:1,anel:i,casas:g.casas(8,6,(x,y)=>(x||y)&&longe(x,y)<=7.5&&Math.floor(longe(x,y)/1.5)%2===i%2)}))},
 // ── Fera das Duas Luas (45): caça em três saltos, chama as feras de ouro e de prata e rasga o chão em X.
 cacada:{dica:'Três saltos! Não pare onde ela vai cair!',pose:'attack2',gesto:{bate:[14],arma:7},fases:g=>saltos(g).map((q,i)=>({t:1.15+i*.92,de:i*.92,fator:1.15,centro:q,alvos:[q],casas:bola(g,q,1.95)})),viaja:g=>saltos(g).map((q,i)=>({t:.82+i*.92,dur:.32,ate:q}))},
 eclipse:{dica:'Corra para onde as duas luas se cruzam!',pose:'attack3',gesto:{bate:[24,30],arma:8,segue:true},fases:g=>{const [a,b,m]=luas(g);return [0,1].map(i=>({t:i?2.6:2,fator:1.4,onda:'luas',lua:i,luas:[a,b],meio:m,casas:g.casas(12,6,(x,y)=>(i?x+g.o.gx>m.gx:x+g.o.gx<=m.gx)&&!cruzam(g,x+g.o.gx,y+g.o.gy))}))},avisos:g=>[{t:2.6,tom:'leaf',casas:g.casas(12,6,(x,y)=>cruzam(g,x+g.o.gx,y+g.o.gy)),fonte:luas(g)[2]}]},
 rasgo:{dica:'Fora do X, depois fora da cruz!',pose:'attack2',gesto:{bate:[14],arma:7},fases:g=>[{t:1.15,fator:1.15,centro:g.at,forma:'x',casas:g.casas(5,5,(x,y)=>Math.abs(Math.abs(x)-Math.abs(y))<.6,g.at)},{t:2.15,de:1.1,fator:1.15,centro:g.at,forma:'cruz',casas:g.casas(7,5,(x,y)=>!x||!y,g.at)}],viaja:g=>({t:.82,dur:.32,ate:perto(g,g.at)})}
 // [/selo golpes-10-ao-50]
 // [selo golpes-15]
 ,// ── Tirano do Vale (15): avança num soco que abre lá na frente, racha o chão com os dois punhos e chama o bando batendo no peito da terra.
 direto:{dica:'Fique ao lado dele! O soco abre lá na frente!',pose:'attack2',gesto:{bate:[14],arma:6},fases:g=>[{t:1.25,fator:1.4,empurra:4,casas:g.casas(10,5,(x,y)=>{const d=Math.abs(y+g.o.gy-g.at.gy),k=x*g.s;return k>=0&&k<=10&&d<=(k<5?1:k<7?2:3)})}],viaja:g=>({t:.96,dur:.3,ate:ponta(g,g.s,Math.max(1,Math.min(4,Math.abs(g.at.gx-g.o.gx)-1)),g.at.gy)})},
 fratura:{dica:'Fora da fenda, depois volte para ela!',pose:'attack3',gesto:{bate:[19],arma:8,quando:()=>[1.15,2.7]},fases:g=>{const d=y=>Math.abs(y+g.o.gy-g.at.gy);return [...[0,1,2,3].map(i=>({t:1.25+i*.16,mudo:true,onda:'fenda',fator:1.3,trecho:i,casas:g.casas(12,6,(x,y)=>x*g.s>=i*3&&x*g.s<i*3+3&&d(y)<=1)})),{t:2.8,de:1.7,fator:1.15,dentro:true,casas:g.casas(9,6,(x,y)=>x*g.s>=-1&&d(y)>1&&d(y)<=4)}].filter(f=>f.casas.length)},
  avisos:g=>[{t:1.6,casas:g.casas(12,6,(x,y)=>x*g.s>=0&&x*g.s<12&&Math.abs(y+g.o.gy-g.at.gy)<=1)}]},
 debandada:{dica:'O bando corre em filas! Fique no vão, depois troque!',pose:'attack3',gesto:{bate:[19],arma:8,quando:()=>[.8,2.05]},fases:g=>bandos(g).flatMap(({r,s},k)=>{const l=colunas(g,r,s);return Array.from({length:Math.ceil(l.length/3)},(_,i)=>({t:1.3+k*1.25+i*.085,mudo:true,onda:'bando'+k,fator:1.15,bando:i?null:{linhas:r,s,de:l[0],ate:l[l.length-1],n:l.length},casas:g.casas(24,7,(x,y)=>r.includes(y+g.o.gy)&&l.slice(i*3,i*3+3).includes(x+g.o.gx))}))}).filter(f=>f.casas.length).sort((a,b)=>a.t-b.t),
  avisos:g=>bandos(g).map(({r,s},k)=>({t:k?3.9:2.2,de:k?2.2:0,casas:g.casas(24,7,(x,y)=>r.includes(y+g.o.gy))}))}
 // [/selo golpes-15]
 ,// [selo golpes-dungeons]
 // Os chefes das três dungeons (dungeon.json), desenhados pelo dono. O ataque deles tem um gesto só, com seis quadros (o de Baltor, nove): cada golpe usa
 // esse gesto no tempo dele. Dobre, Dilúvio e Vômito são os especiais que vieram no pacote; os outros dois de cada um têm forma e saída próprias.
 // ── O Último Sineiro (Campanário Partido): o som abre em leque, sinos caem do alto e depois batem, e um pêndulo varre a nave.
 dobre:{dica:'O som abre na frente dele! Passe para trás!',pose:'attack',gesto:()=>[[0,0],[.5,1],[1.36,1],[1.5,3],[1.98,3],[2.3,5]],fases:g=>[0,1,2].map(i=>({t:1.5+i*.16,mudo:true,onda:'dobre',fator:1.3,eco:i,casas:g.casas(9,6,(x,y)=>{const d=longe(x,y);return leque(g,x,y)&&(i?d>i*3+.25:true)&&d<=i*3+3.25})})).filter(f=>f.casas.length),
  avisos:g=>[{t:1.82,casas:g.casas(9,6,(x,y)=>leque(g,x,y)&&longe(x,y)<=9.25)},{t:1.5,tom:'leaf',casas:g.casas(4,4,(x,y)=>x*g.s<=-1&&longe(x,y)<=4.2)}]},
 sinos:{dica:'Fuja do sino que cai, depois encoste nele!',pose:'attack',gesto:()=>[[0,0],[.4,1],[1.1,1],[1.25,3],[1.7,1],[2.4,1],[2.55,3],[3.1,5]],fases:g=>{const l=sinosDe(g);return [{t:1.25,fator:1.15,sinos:l,casas:unicas(l.flatMap(q=>bola(g,q,1.3)))},{t:2.6,de:1.35,fator:1.25,dentro:true,sinos:l,casas:g.casas(12,6,(x,y)=>l.every(q=>longe(x+g.o.gx-q.gx,y+g.o.gy-q.gy)>1.95))}]},
  avisos:g=>[{t:2.6,de:1.35,tom:'leaf',casas:unicas(sinosDe(g).flatMap(q=>bola(g,q,1.95)))}]},
 pendulo:{dica:'O sino vai por uma metade e volta pela outra!',pose:'attack',gesto:()=>[[0,0],[.45,1],[1.1,1],[1.25,3],[1.8,1],[2.35,1],[2.5,3],[3.2,5]],fases:g=>{const M=metades(g);return [0,1].flatMap(k=>Array.from({length:7},(_,i)=>({t:(k?2.5:1.25)+i*.1,mudo:true,onda:'pendulo'+k,fator:1.25,metade:k,linhas:M[k],trecho:i,rumo:k?-g.s:g.s,casas:g.casas(14,7,(x,y)=>M[k].includes(y+g.o.gy)&&Math.floor(((k?-x:x)*g.s+14)/4)===i)}))).filter(f=>f.casas.length)},
  avisos:g=>metades(g).map((r,k)=>({t:k?3.1:1.85,de:k?1.85:0,casas:g.casas(14,7,(x,y)=>r.includes(y+g.o.gy)),fonte:soma(g.o,(k?14:-14)*g.s,0)}))},
 // ── Mordran, Rei da Maré (Enseada dos Afogados): três ondas que crescem, a âncora que vai e volta arrastando e a ressaca na diagonal.
 diluvio:{dica:'Três ondas, cada uma maior! Não pare de andar!',pose:'attack',gesto:()=>[[0,0],[.5,1],[.96,1],[1.1,3],[1.5,1],[1.82,1],[1.95,3],[2.3,1],[2.66,1],[2.8,3],[3.3,5]],fases:g=>[1.4,1.9,2.4].map((r,i)=>{const l=g.alvos.map((q,j)=>cabe(g,[soma(q,[0,2,-2][i]*(j%2?-1:1)*(g.par?1:-1),i?(j+i)%3-1:0),q]));return {t:1.1+i*.85,de:i?.25+i*.85:0,fator:1.05,onde:i,raio:r,alvos:l,fica:{seg:2.2,fator:.26,lento:true},casas:unicas(l.flatMap(q=>bola(g,q,r)))}})},
 arrasto:{dica:'Saia da linha da âncora! Ela volta arrastando!',pose:'attack',gesto:()=>[[0,0],[.5,1],[.9,1],[.96,0,'lanca'],[1.75,0,'lanca'],[1.95,1,'lanca'],[2.58,4,'attack'],[3,5,'attack']],fases:g=>[{t:1.2,fator:1.15,vai:true,ponta:ponta(g,g.s,11,g.at.gy),casas:g.casas(12,7,(x,y)=>x*g.s>=0&&x*g.s<=11&&y+g.o.gy===g.at.gy)},{t:2.4,de:1.25,fator:1.35,puxa:1,ponta:ponta(g,g.s,11,g.at.gy),casas:g.casas(12,7,(x,y)=>x*g.s>=0&&x*g.s<=11&&Math.abs(y+g.o.gy-g.at.gy)<=1)}]},
 ressaca:{dica:'As ondas vêm na diagonal! Passe para a faixa seca!',pose:'attack',gesto:()=>[[0,0],[.5,1],[1.16,1],[1.3,3],[1.75,1],[2.1,1],[2.25,3],[2.7,1],[3.05,1],[3.2,3],[3.7,5]],fases:g=>[0,1,2].map(i=>({t:1.3+i*.95,de:i?.35+i*.95:0,fator:1.05,faixa:i,casas:g.casas(12,6,(x,y)=>(((x+g.o.gx+(y+g.o.gy)*(g.par?1:-1)+i*2)%4)+4)%4<2)}))},
 // ── Baltor, o Voraz (A Praga de Nox): o vômito passa por cima de quem está colado nele, as bolhas estouram em cruz e a fome o faz avançar mordendo.
 regurgito:{dica:'O vômito cai longe! Encoste nele!',pose:'attack',gesto:()=>[[0,0],[.6,2],[1.5,3],[1.7,5],[2.6,6],[3,8]],fases:g=>[0,1,2,3,4].map(i=>({t:1.7+i*.2,mudo:true,onda:'vomito',fator:1.25,jato:i,fica:{seg:2.4,fator:.28,lento:true},casas:g.casas(9,6,(x,y)=>{const d=longe(x,y),a=Math.atan2(y*(g.par?1:-1),x*g.s)/Math.PI*180;return d>2.3&&d<=8.6&&Math.abs(a)<=95&&Math.min(4,Math.floor((a+95)/38))===i})})).filter(f=>f.casas.length),
  avisos:g=>[{t:2.5,casas:g.casas(9,6,(x,y)=>{const d=longe(x,y);return d>2.3&&d<=8.6&&x*g.s>=-.8})},{t:1.7,tom:'leaf',casas:g.casas(2,2,(x,y)=>longe(x,y)<=2.3)}]},
 bolhas:{dica:'As bolhas estouram em cruz! Fique na diagonal!',pose:'attack',gesto:()=>[[0,0],[.7,2],[1.2,3],[1.35,5],[1.7,6],[2.1,3],[2.4,5],[3,8]],fases:g=>[0,1].map(i=>{const l=bolhasDe(g,i);return {t:i?2.5:1.35,de:i?1.35:0,fator:1.2,bolhas:l,casas:unicas(l.flatMap(q=>g.casas(4,4,(x,y)=>!x&&Math.abs(y)<=3||!y&&Math.abs(x)<=4,q)))}}).filter(f=>f.casas.length)},
 fome:{dica:'Ele vem mordendo, cada vez maior! Corra!',pose:'attack',gesto:()=>[[0,0],[.75,3],[1.1,5],[1.4,6],[1.7,3],[2,5],[2.3,6],[2.6,3],[2.9,5],[3.4,8]],fases:g=>avanco(g).map((q,i)=>({t:1.1+i*.9,de:i?.25+i*.9:0,fator:1.1+i*.15,centro:q,raio:1.7+i*.65,mordida:i,casas:g.casas(4,4,(x,y)=>longe(x,y)<=1.7+i*.65,q)})),viaja:g=>avanco(g).map((q,i)=>({t:.84+i*.9,dur:.24,ate:q}))}
 // [/selo golpes-dungeons]
 ,// ── T-Rex Rubro (Ruptura Ativa): morde de perto, pula em cima, ruge pedras e atravessa a caldeira correndo. No fim da investida ele
 // fica tonto: é a hora de bater. Ferido, investe três vezes seguidas, cada vez por uma linha.
 bote:{dica:'Saia da frente da boca!',pose:'attack',fases:g=>[{t:1.05,fator:1.5,casas:g.casas(5,4,(x,y)=>x*g.s>=0&&longe(x,y)<=5&&Math.abs(y)<=x*g.s*.55+1)}],viaja:g=>({t:.8,dur:.2,ate:ponta(g,g.s,Math.min(2,Math.max(0,Math.abs(g.at.gx-g.o.gx)-1)),g.o.gy)})},
 pisao:{dica:'Saia da marca, e longe da onda!',pose:'attack2',fases:g=>[{t:1.3,fator:1.45,centro:g.at,casas:bola(g,g.at,1.9)},{t:1.95,de:1.05,fator:.95,empurra:3,centro:g.at,dentro:true,casas:g.casas(5,5,(x,y)=>longe(x,y)>1.9&&longe(x,y)<=4.6,g.at)}],viaja:g=>({t:.9,dur:.36,ate:g.at})},
 rugido:{dica:'Chove fogo! Fuja das marcas!',pose:'rugido',fases:g=>{const n=k=>((g.at.gx*5+g.at.gy*11+(g.par?3:0)+k*13)%9)-4,L=[g.alvos,g.alvos];return [{t:.95,fator:0,empurra:2,mudo:true,casas:g.casas(4,4,(x,y)=>longe(x,y)<=3.6)},...[1.5,2.3].map((t,i)=>{const q=[...L[i].map((a,j)=>i?soma(a,n(j)||3,0):a),...[0,1,2].map(j=>soma(g.at,n(3+i*3+j)+(j-1)*5,n(7+i+j)%3))].filter(c=>linha(c.gx,c.gy));return {t,de:i?1.25:.35,fator:1,alvos:q,casas:unicas(q.flatMap(c=>bola(g,c,1.2)))}})]},setas:()=>({t:.95,para:1,raio:4})},
 investida:{tonto:2.6,dica:'Troque de linha! Ele fica tonto no fim!',pose:'investida',fases:g=>[{t:1.35,fator:1.7,empurra:2,casas:g.casas(26,7,(x,y)=>x*g.s>=0&&x*g.s<=corrida(g)+2&&Math.abs(y+g.o.gy-g.at.gy)<=1)}],viaja:g=>({t:1.2,dur:.45,ate:ponta(g,g.s,corrida(g),g.at.gy)})},
 estouro:{furia:true,tonto:2.6,dica:'São três! Troque de linha a cada uma!',pose:'investida',fases:g=>rumos(g).map((q,i)=>({t:1.25+i*1.15,de:i?.2+i*1.15:0,fator:1.35,empurra:1,volta:i>0,rumo:q,casas:g.casas(26,7,(x,y)=>x*g.s>=0&&x*g.s<=corrida(g)+2&&Math.abs(y+g.o.gy-q.gy)<=(i===1?0:1))})),viaja:g=>rumos(g).map((q,i)=>({t:1.1+i*1.15,dur:.45,ate:ponta(g,g.s,i===1?0:corrida(g),q.gy)}))}
};
// [selo gestos-tres-chefes]
// Rei Gosma, Campeão e Leviatã com a arte nova do dono (29/12/2026, arte/tres-chefes.py). Só o corpo muda: tempo, área e dano são os das linhas deles, acima.
// Os quadros seguem a prévia que veio no pacote. coreo: a mesma batida em cada segundo de T. N: [segundos a partir do contato, quadro] · ate: quanto depois
// do contato ele já está armando a próxima.
const coreo=(T,N,ate)=>T.flatMap((c,i)=>{
 const fim=N[N.length-1][0],de=i?T[i-1]+ate-c:-c,ultimo=i<T.length-1?ate:fim;
 const quadro=t=>{if(t<=N[0][0])return N[0][1];const k=N.findIndex(q=>q[0]>=t),[t1,f1]=N[k],[t0,f0]=N[k-1];return f0+(f1-f0)*(t-t0)/(t1-t0)};
 return [[c+de,quadro(de)],...N.filter(([t])=>t>de&&t<ultimo).map(([t,f])=>[c+t,f]),[c+ultimo,quadro(ultimo)]]
});
// Enche a boca, joga a cabeça para trás e cospe: o globo sai no quadro 10.
GOLPES.cuspe.gesto=(g,f)=>coreo(f.map(q=>q.t-.45),[[-.85,0],[-.24,6],[0,10],[.3,18],[1.17,33]],.38);
// A batida da Enchente tem folha própria: os dois punhos no chão. O salto fica só na Coroa de lodo.
Object.assign(GOLPES.enchente,{pose:'attack4',gesto:{bate:[19],arma:8,solta:20,quando:()=>[.95]}});
GOLPES.trinca.gesto=(g,f)=>coreo(f.map(q=>q.t),[[-1.05,0],[-.45,6],[-.23,9],[0,14],[.15,18],[.34,25],[.85,33]],.34);
GOLPES.mare.gesto=(g,f)=>coreo(f.map(q=>q.t),[[-1.3,0],[-.52,6],[-.25,11],[0,15],[.23,19],[.41,28],[.88,33]],.42);
// A isca toca o chão no primeiro jato e fica lá enquanto o redemoinho anda.
GOLPES.abismo.gesto=()=>[[0,0],[.55,9],[1.45,24],[2.02,25],[2.8,30],[3.55,34],[4.45,53]];
GOLPES.aneis.gesto=(g,f)=>coreo(f.map(q=>q.t),[[-1.25,0],[-.55,9],[-.22,17],[0,24],[.32,48],[.96,53]],.32);
// [/selo gestos-tres-chefes]
// [selo contas-15]
// O bando corre em filas, uma linha sim e outra não: primeiro a do alvo e as iguais a ela, depois as que ficaram livres, de volta.
const bandos=g=>{const l=fileiras(g),i=Math.max(0,l.indexOf(g.at.gy)),f=k=>l.filter((_,j)=>(j-i)%2===0===!k);return [{r:f(0),s:g.par?1:-1},{r:f(1),s:g.par?-1:1}]};
// As colunas da sala, na ordem em que o bando passa.
const colunas=(g,r,s)=>{const v=new Set(g.casas(24,7,(x,y)=>r.includes(y+g.o.gy)).map(c=>c.gx));return [...v].sort((a,b)=>(a-b)*s)};
// [/selo contas-15]
// [selo contas-10-ao-50]
// Contas dos golpes das quests. Todas saem só da casa de origem, da mirada e da vez, para a área ser a mesma em todas as telas.
const dentro=(g,gx,gy)=>linha(gx,gy)&&zones[gy]?.[gx]===g.m.cfg.zone,cabe=(g,l)=>l.find(q=>dentro(g,q.gx,q.gy))||g.o;
// A casa ao lado do alvo, do lado de onde o chefe vem: ele cai junto, nunca em cima.
const perto=(g,q)=>cabe(g,[soma(q,-g.s,0),soma(q,g.s,0),q]);
const fileiras=g=>{const l=[];for(let y=-7;y<=7;y++)if(dentro(g,g.o.gx,g.o.gy+y))l.push(g.o.gy+y);return l};
const metades=g=>{const l=fileiras(g),m=Math.ceil(l.length/2),a=l.slice(0,m),b=l.slice(m);return a.includes(g.at.gy)?[a,b]:[b,a]};
// O canto que não treme: o mesmo lado do alvo, na outra metade da sala.
const canto=g=>{const [,b]=metades(g);return (x,y)=>x*g.s>0&&b.includes(y+g.o.gy)};
// Uma linha livre a cada três. Na primeira batida é a vizinha do alvo; depois ela anda uma linha por batida, para cima ou para baixo.
const naPauta=(g,y,i)=>{const k=g.par?1:-1;return ((y+g.o.gy-g.at.gy-k*(i+1))%3+3)%3===0};
const luzes=g=>{const k=g.par?1:-1,a=cabe(g,[soma(g.at,2*k,0),soma(g.at,-2*k,0),g.at]);return [a,cabe(g,[soma(a,4*k,g.at.gy>g.o.gy?-1:1),soma(a,4*k,0),soma(a,-4*k,0),a])]};
// Três passos do Campeão, um por talho: até duas casas por vez, sem passar do alvo.
const avanco=g=>{const l=[];let q=g.o;for(let i=0;i<3;i++){const n=Math.max(0,Math.min(2,(g.at.gx-q.gx)*g.s-1)),y=q.gy+clamp(g.at.gy-q.gy,-1,1);q=cabe(g,[center(q.gx+n*g.s,y),center(q.gx+Math.min(1,n)*g.s,y),q]);if(q===g.o&&l.length)q=l[l.length-1];l.push(q)}return l};
// Para que lado da sala ainda há `n` linhas a partir do alvo; se os dois servem, a vez decide.
const rumoY=(g,n)=>{const k=g.par?1:-1;return dentro(g,g.at.gx,g.at.gy+k*n)?k:-k};
// A coluna do meio de cada espada: a do alvo cai na vez que a conta manda, e a ordem troca de um golpe para o outro.
const espadas=g=>{const k=g.par?1:-1,l=[g.at.gx,g.at.gx+5*k,g.at.gx-5*k];return (g.at.gx+g.at.gy)%2?[l[0],l[1],l[2]]:[l[1],l[0],l[2]]};
// O redemoinho nasce no alvo e anda três casas por vez para um lado; na parede, para.
const funil=g=>{const k=g.par?1:-1,l=[g.at];for(let i=1;i<4;i++)l.push(dentro(g,g.at.gx+3*k*i,g.at.gy)?soma(g.at,3*k*i,0):l[i-1]);return l};
const saltos=g=>{const b=cabe(g,[soma(g.at,4*g.s,0),soma(g.at,-4*g.s,0),g.o]);return [perto(g,g.at),b,g.o]};
// Duas rodas de luar que se cruzam a três casas do alvo: só o miolo escapa.
const luas=g=>{const k=g.par?1:-1,m=cabe(g,[soma(g.at,3*k,0),soma(g.at,-3*k,0),g.at]);return [soma(m,-2,0),soma(m,2,0),m]};
const cruzam=(g,gx,gy)=>luas(g).slice(0,2).every(q=>longe(gx-q.gx,gy-q.gy)<=3.4);
// [/selo contas-10-ao-50]
// [selo contas-dungeons]
// O leque do dobre: abre para a frente, meia casa a mais a cada passo.
const leque=(g,x,y)=>x*g.s>=0&&Math.abs(y)<=x*g.s*.62+.8;
// Um sino em cada herói e mais dois na sala, um para cada lado do alvo: sempre há um para onde correr.
const sinosDe=g=>unicas([...g.alvos,...[1,-1].flatMap(k=>{const q=soma(g.at,5*k,(g.par?1:-1)*k);return dentro(g,q.gx,q.gy)?[q]:[]})]);
// As bolhas: primeiro nos heróis e a seis casas; depois no meio do caminho entre elas.
const bolhasDe=(g,i)=>unicas((i?[3,-3,8]:[0,6,-6]).flatMap((d,k)=>(k||i?[g.at]:g.alvos).map(q=>soma(q,d,i?(k%2?1:-1):k?(g.par?2:-2):0))).filter(q=>dentro(g,q.gx,q.gy)));
// [/selo contas-dungeons]
// A investida passa do alvo e para seis casas depois: quem desviou alcança o T-Rex ainda tonto.
const corrida=g=>Math.min(22,Math.abs(g.at.gx-g.o.gx)+6);
// As três linhas da Fúria do Rubro: a do alvo, a de cima ou de baixo dele, e a do alvo de novo, indo e voltando.
const rumos=g=>{const l=[];for(let y=-7;y<=7;y++)if(linha(g.o.gx,g.o.gy+y)&&zones[g.o.gy+y]?.[g.o.gx]===g.m.cfg.zone&&sight(g.o,center(g.o.gx,g.o.gy+y)))l.push(g.o.gy+y);const a=l.includes(g.at.gy)?g.at.gy:g.o.gy,i=l.indexOf(a),b=l[i>1?i-2:Math.min(l.length-1,i+2)];return [{gy:a,s:g.s},{gy:b,s:-g.s},{gy:a,s:g.s}]};
// As duas linhas sem fogo do Voo de fogo: nunca a do chefe duas vezes seguidas, sempre perto da primeira.
function brechas(g){
 const l=[];for(let y=-7;y<=7;y++)if(linha(g.o.gx,g.o.gy+y)&&zones[g.o.gy+y]?.[g.o.gx]===g.m.cfg.zone&&sight(g.o,center(g.o.gx,g.o.gy+y)))l.push(g.o.gy+y);
 const i=(g.at.gx+g.at.gy*3+(g.par?1:0))%l.length,j=i+(g.par?2:-2);return [l[i],l[j]??l[i+(g.par?-2:2)]??l[(i+1)%l.length]]
}
// @include golpes-pesadelos.js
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
 const fases=G.fases(g);return {G,g,fases,dur:Math.max(...fases.map(f=>f.t)),avisos:G.avisos?.(g)||[],viaja:[].concat(G.viaja?.(g)||[]),setas:G.setas?.(g),some:G.some?.(g)}
}
// total e corta: quando o aviso chega de outra tela, quanto dura o golpe lá e quantos segundos já tinham passado.
function prepara(m,skill,o,t,total,corta,outros){
 const h=monta(m,skill,o,t,outros),cells=unicas(h.fases.flatMap(f=>f.casas));if(!cells.length)return false;
 const s=h.G.costas?-1:1;face(m,(t.x-o.x)*s,(t.y-o.y)*s);if(h.G.costas||t.x===o.x)m.flip=h.g.s*s<0;
 const from=worldTime-corta,end=from+h.dur;
 m.wind={skill,...h,cells,from,end,at:h.g.at,o:h.g.o,s:h.g.s,dica:h.G.dica};
 const nos=gesto(m,h);m.wind.gesto=!!nos;
 posa(m,h.G.pose,nos?nos[nos.length-1][0]:h.fases[0].t+.38);m.actionStart-=corta;m.actionEnd-=corta;if(nos)m.gesto={em:m.actionStart,nos};
 if(h.viaja.length)m.viajaAte=end+.6;
 RPArte.mob.aviso(m,m.wind);window.RPSom?.combat?.golpeChefe?.(m,m.wind);
 m.nextAtk=end+(m.cfg.boss?.91:1.22);
 // O próximo vem depois de um tempo, menor quando a vida cai da metade (FURIA, em efeitos-feras.js, acende o corpo dele). Na sala o tempo e a
 // força (magiaX) vêm de salas.json → forca; os do Eco, na caçada, de salas.json → eco.
 const furia=+(m.hp<m.maxhp*.5);m.nextSkill=end+(m.cfg.espera?m.cfg.espera[furia]:furia?1.25:1.9);
 m.seq=(m.seq||0)+1;return true
}
// Entre um contato e outro o braço passa um pouco do ponto, volta a armar e desce de novo, sem pular quadro. `segue`: sem armar de novo (raio que não apaga).
function gesto(m,h){
 const q=h.G.gesto;if(!q)return null;const pose=h.G.pose,fim=k=>RAW[m.id].anims[k].n-1;
 if(typeof q==='function'){let k=pose;return q(h.g,h.fases).map(([t,f,a])=>[t,f,k=a||k])}
 const T=q.quando?q.quando(h.g,h.fases):h.fases.map(f=>f.t).filter((t,i,l)=>!i||t-l[i-1]>=.4),B=i=>q.bate[Math.min(i,q.bate.length-1)],arma=q.arma??5,N=[[0,0]],poe=(t,f)=>{if(t>N[N.length-1][0]+.01)N.push([t,f])};
 T.forEach((t,i)=>{const b=B(i);if(i&&!q.segue)poe(Math.min(T[i-1]+.16,t-arma/20-.05),B(i-1)+3);if(!i||!q.segue)poe(t-arma/20,b-arma);poe(t,b)});
 const u=B(T.length-1);poe(T[T.length-1]+(fim(pose)-u)/(q.solta||27),fim(pose));return N.map(([t,f])=>[t,f,pose])
}
const posa=(m,pose,dur)=>action(m,RAW[m.id].anims[pose]||window.RP_POSES?.[m.id]?.includes(pose)?pose:'attack',dur);
// Um passo do golpe em curso, aqui e na cópia de outra tela.
function anda(m){
 const h=m.wind;if(!h?.fases)return;const t=worldTime-h.from;
 for(const v of h.viaja)if(!v.foi&&t>=v.t){v.foi=true;vai(m,v.ate,v.dur);if(v.vira)m.flip=v.vira<0}
 h.fases.forEach((f,i)=>{
  // A pose recomeça para bater junto com cada parte que vem bem depois da anterior.
  if(i&&!f.posou&&t>=f.t-.4){f.posou=true;if(f.t-h.fases[i-1].t>=.5&&f.fator){if(f.volta)m.flip=!m.flip;else if(f.lado)m.flip=f.lado<0;if(!h.gesto)posa(m,h.G.pose,.75)}}
  if(!f.foi&&t>=f.t){f.foi=true;bate(m,h,f,i)}
 })
}
// O chefe corre até uma casa, sem parar em quem estiver no caminho.
function vai(m,q,dur){m.route=[];m.fila=[];m.step={fx:m.x,fy:m.y,fgx:m.gx,fgy:m.gy,tx:q.x,ty:q.y,elapsed:0,duration:dur};if(Math.abs(q.x-m.x)>4)m.flip=q.x<m.x;m.gx=q.gx;m.gy=q.gy;m.moving=true}
const pega=(m,casas)=>!p.dead&&!m.dead&&locate(p)?.id===m.cfg.zone&&casas.some(c=>same(c,p));
function bate(m,h,f,i){
 RPArte.mob.estoura(m,h,f,i);
 if(f.motor)m.motorAte=worldTime+f.motor;
 if(f.fica)hazards.push({m,casas:f.casas,fator:f.fica.fator,lento:f.fica.lento,next:worldTime+.72,until:worldTime+f.fica.seg});
 if(!pega(m,f.casas)||f.onda&&h.levou?.has(f.onda))return;
 if(f.onda)(h.levou||=new Set).add(f.onda);
 RPLuta.fere(h,()=>{
  const vida=p.hp;if(f.fator)damagePlayer(m.cfg.dmg*f.fator*(m.cfg.magiaX||1),m);
  if(p.hp<vida){if(f.sangra)RPMales.sangra(m,vida-p.hp);if(f.dorme)RPMales.dorme(m);if(f.atordoa)RPMales.atordoa(m,f.atordoa)}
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
 for(let k=1;k<=Math.min(n,max);k++){const q=center(p.gx+Math.round((gx-p.gx)*k/n),p.gy+Math.round((gy-p.gy)*k/n));if(!walkable(q.gx,q.gy)||Frontier.desvia(q.gx,q.gy,p))break;if(!occupied(q.gx,q.gy,p))fim=q}
 if(!fim)return false;
 p.step={fx:p.x,fy:p.y,fgx:p.gx,fgy:p.gy,tx:fim.x,ty:fim.y,elapsed:0,duration:dur};p.gx=fim.gx;p.gy=fim.gy;p.moving=true;path=[];pendingDir=null;walkGoal=null;clickMark=null;
 p.samLock=Math.max(p.samLock||0,worldTime+dur+.04);return true
}
function resolve(m){anda(m);const h=m.wind;m.wind=null;if(h?.G)emenda(m,h);if(h?.G?.tonto&&!m.dead){m.stun=worldTime+h.G.tonto;m.actionEnd=worldTime;window.RPSom?.combat?.cena?.(m,'tonto')}}
// Golpe da vez. O de fúria só entra abaixo de metade da vida.
function daVez(m){
 const e=emendado(m);if(e)return e;m.emenda=null;const l=m.cfg.skills;let k=m.rotation||0;
 for(let i=0;i<l.length;i++,k++){const s=l[k%l.length];const G=GOLPES[s.type],meia=m.hp>=m.maxhp*.5;if(G?.furia&&meia||G?.calmo&&!meia||G?.passagem)continue;m.rotation=(k+1)%l.length;return s}
}
