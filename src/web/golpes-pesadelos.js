// ───────────── Os três assassinos das rupturas de pesadelo ─────────────
// Arte, nomes e ideia de cada habilidade são do dono (Rupterya-Nightmare); a cena de cada uma fica em efeitos-pesadelos.js. Este trecho entra em chefes-golpes.js.
//  some   [de, até]: segundos em que o chefe não aparece · vira, no `viaja`: para que lado ele olha quando chega · emenda: [golpe que sai em seguida, quantas vezes]
//  passagem: golpe que só sai emendado, nunca na vez dele · calmo: só acima de metade da vida (o par dele, com furia, entra abaixo)
//  nas fases: sangra: quem levou fica sangrando · atordoa: por quantos segundos quem levou fica zonzo · dorme: quem levou dorme (males.js) · motor: por quantos segundos a serra fica ligada
// Um atordoamento no meio de qualquer golpe o cancela, como em todo chefe. Na partida da Caçada é essa a saída.
// O corpo segue os quadros do pacote, que tem 24 por segundo: [segundo do golpe, quadro do pacote] vira o quadro da folha (sprites-pesadelos.js, `q`).
const quadros=(g,pose,l)=>{const q=RAW[g.m.id].anims[pose].q;return l.map(([t,n])=>[t,q.reduce((k,v,i)=>Math.abs(v-n)<Math.abs(q[k]-n)?i:k,0),pose])};
// A marcha: até duas casas por passo, atrás de um alvo e depois do outro. Pisado o último, ele passa por cima e volta: não larga o lugar.
const marcha=(g,n)=>{const l=[],fila=[...g.alvos];let q=g.o,ux=g.s,uy=0;for(let i=0;i<n;i++){while(fila.length>1&&Math.max(Math.abs(fila[0].gx-q.gx),Math.abs(fila[0].gy-q.gy))<1)fila.shift();const a=fila[0],dx=a.gx-q.gx,dy=a.gy-q.gy;if(dx||dy){ux=clamp(dx,-2,2);uy=clamp(dy,-2,2)}else if(!Math.abs(ux)){ux=2*g.s;uy=0}
 q=cabe(g,[soma(q,ux,uy),soma(q,ux,0),soma(q,Math.sign(ux),0),soma(q,0,uy),q]);if(q===g.o&&l.length)q=l[l.length-1];l.push(q)}return l};
const passos=(g,T,D)=>marcha(g,T.length).map((q,i)=>({t:T[i],de:i?Math.max(0,T[i]-1):0,onda:'p'+(i>>1),fator:1.05,centro:q,passo:i,casas:bola(g,q,1.65),dur:D[i],...(i===T.length-1?{ultimo:true,empurra:2}:{})}));
// Passos implacáveis: a cada passo, duas voltas da corrida (quadros 23 a 36); no último, o taco baixo sobe e acerta junto com a pisada.
const andar=(g,f)=>{
 const T=f.at(-1).t,N=[[0,0],[Math.max(.05,f[0].t-f[0].dur-.12),8],[f[0].t-f[0].dur,14]];
 f.slice(0,-1).forEach((q,i)=>N.push(...(i?[[f[i-1].t+.001,23]]:[]),[q.t,35]));
 N.push([f.at(-2).t+.001,23],[T-.16,34],[T-.12,36],[T-.05,39],[T,40],[T+.1,42],[T+.2,45],[T+.36,49],[T+.55,60]);
 return quadros(g,'attack4',N.filter(([t],i,l)=>!i||t>l[i-1][0]))
}
// Onde ele reaparece: do outro lado de cada alvo, um por vez (até três), sempre virado para ele.
const sombras=g=>g.alvos.slice(0,3).map((a,i)=>{const s=i%2?-g.s:g.s,q=cabe(g,[soma(a,2*s,0),soma(a,s,0),soma(a,-2*s,0),a]);return {q,s:Math.sign(a.gx-q.gx)||-s}});
const tSombra=i=>1.8+i*.8;
// No último alvo ele fica e bate de novo, de baixo para cima; nos outros, uma rebatida e névoa.
const rebate=g=>sombras(g).flatMap((v,i,l)=>[{...v,i,t:tSombra(i)},...(i===l.length-1?[{...v,i,t:tSombra(i)+.5,sobe:true}]:[])]);
// As marcas do sono: uma em cada herói e, se faltar, mais ao lado do primeiro, até três.
const marcas=g=>{const k=g.par?1:-1,l=[...g.alvos];for(const [x,y] of [[4*k,1],[-4*k,-1],[4*k,-1],[-4*k,1]]){if(l.length>2)break;const q=soma(g.at,x,y);if(dentro(g,q.gx,q.gy))l.push(q)}return unicas(l)};
// Duas cópias por alvo (até três alvos): uma de cada lado, a três casas dele.
const copias=g=>g.alvos.slice(0,3).map(a=>{const s=g.par?1:-1,de=k=>cabe(g,[soma(a,3*k,0),soma(a,2*k,0),soma(a,k,0),a]);return [de(s),de(-s)].map(q=>({q,s:Math.sign(a.gx-q.gx)||(q.gx>g.o.gx?-1:1)}))});
// O zigue-zague: passa por cima do alvo e depois vai de uma beira à outra da sala, quatro casas por perna; na parede, volta.
const zigue=(g,n)=>{const l=fileiras(g),alto=l[0],baixo=l[l.length-1],P=[g.o];let s=g.s,q=center(g.o.gx+clamp(g.at.gx-g.o.gx,-6,6),g.at.gy);P.push(cabe(g,[q,g.o]));
 let sobe=g.at.gy*2>alto+baixo?true:g.at.gy*2<alto+baixo?false:!!g.par;for(let i=1;i<n;i++){const d=P[i],y=sobe?alto:baixo;if(!dentro(g,d.gx+4*s,y))s=-s;P.push(cabe(g,[center(d.gx+4*s,y),center(d.gx+2*s,y),center(d.gx,y),d]));sobe=!sobe}return P};
const perna=(g,a,b)=>{const dx=b.gx-a.gx,dy=b.gy-a.gy,n=dx*dx+dy*dy||1;return g.casas(28,7,(x,y)=>{const px=x+g.o.gx-a.gx,py=y+g.o.gy-a.gy,u=clamp((px*dx+py*dy)/n,0,1);return Math.hypot(px-u*dx,py-u*dy)<=1.05})};
const PERNA=.46,pernas=(g,ini)=>{const P=zigue(g,4);return [0,1,2,3].map(i=>({t:ini+i*PERNA+.28,de:ini>1.5?.25+i*.3:i*.14,onda:'z'+i,fator:1,centro:P[i],fim:P[i+1],perna:i,casas:perna(g,P[i],P[i+1])})).filter(f=>f.casas.length)};
const correndo=(g,ini)=>zigue(g,4).slice(1).map((q,i)=>({t:ini+i*PERNA,dur:PERNA-.02,ate:q}));
// 16 quadros de passada: volta e meia das pernas em cada perna do zigue-zague.
const passada=(g,ini,antes)=>{const N=[...antes];for(let i=0;i<4;i++)N.push([ini+i*PERNA+.001,48],[ini+(i+1)*PERNA,63]);return quadros(g,'attack4',N)};
Object.assign(GOLPES,{
 // ── Algoz do Lago: não para de andar, desce o taco no chão e some na névoa para voltar atrás de alguém.
 marcha:{calmo:true,dica:'Ele não para! Saia do caminho dos passos!',pose:'attack4',gesto:andar,fases:g=>passos(g,[1.05,1.6,2.1,2.55],[.5,.5,.46,.42]),viaja:g=>GOLPES.marcha.fases(g).map(f=>({t:f.t-f.dur,dur:f.dur,ate:f.centro}))},
 marchaferida:{furia:true,dica:'Ferido, ele anda mais rápido! Saia do caminho!',pose:'attack4',gesto:andar,fases:g=>passos(g,[.95,1.33,1.68,2,2.3,2.58],[.38,.36,.33,.3,.28,.26]),viaja:g=>GOLPES.marchaferida.fases(g).map(f=>({t:f.t-f.dur,dur:f.dur,ate:f.centro}))},
 execucao:{dica:'Saia da frente do taco! A onda atordoa!',pose:'attack2',gesto:g=>quadros(g,'attack2',[[0,0],[.3,8],[.62,16],[.75,20],[1.47,35],[1.53,37],[1.6,39],[2.05,47],[2.3,52],[2.7,62]]),
  fases:g=>[{t:1.6,fator:1.6,atordoa:1.2,casas:g.casas(6,5,(x,y)=>x*g.s>=0&&longe(x,y)<=5.4&&Math.abs(y)<=x*g.s*.62+1)}]},
 presenca:{dica:'Ele some e volta atrás de você! Saia da marca!',pose:'attack3',gesto:(g,f)=>quadros(g,'attack3',[[0,0],[.5,10],...f.flatMap(q=>q.sobe?[[q.t-.3,38],[q.t-.2,42],[q.t-.06,45],[q.t,47],[q.t+.08,49],[q.t+.2,52],[q.t+.45,58],[q.t+.75,68]]:[[q.t-.6,22],[q.t-.3,28],[q.t-.07,33],[q.t,35],[q.t+.12,37]])]),
  fases:g=>rebate(g).map(({q,s,i,t,sobe})=>({t,de:sobe?t-.42:i?t-.95:.5,fator:sobe?.8:i===sombras(g).length-1?.75:1.35,...(sobe?{empurra:2}:{}),sobe,centro:q,rumo:s,casas:g.casas(4,4,(x,y)=>longe(x,y)<=3.7&&x*s>=-.1,q)})),
  some:g=>sombras(g).map((_,i)=>i?[tSombra(i-1)+.16,tSombra(i)-.4]:[.5,1.05]),
  viaja:g=>sombras(g).map(({q,s},i)=>({t:i?tSombra(i)-.5:.76,dur:.03,ate:q,vira:s}))},
 // ── Pesadelo: três tesouradas seguidas, o sono nas marcas e as duas cópias que cercam.
 garras:{dica:'Três cortes: para trás, fora da diagonal, para o lado!',pose:'attack3',gesto:g=>quadros(g,'attack3',[[0,0],[.4,8],[.8,13],[1.02,20],[1.1,23],[1.2,24],[1.42,28],[1.66,32],[1.75,34],[1.95,38],[2.2,42],[2.38,44],[2.45,46],[2.6,49],[2.9,54],[3.2,64]]),
  fases:g=>{const k=g.par?1:-1,l=g.alvos.slice(0,3);return [{t:1.1,fator:1,corte:0,centro:g.o,casas:g.casas(4,4,(x,y)=>x*g.s>=-.1&&longe(x,y)<=3.7)},{t:1.75,de:.7,fator:1,corte:1,k,centro:g.at,casas:g.casas(5,5,(x,y)=>Math.abs(x-k*y)<=1&&longe(x,y)<=5.2,g.at)},{t:2.45,de:1.35,fator:1.25,corte:2,colunas:l,centro:g.at,casas:unicas(l.flatMap(q=>g.casas(1,7,()=>true,q)))}]},
  viaja:g=>({t:1.38,dur:.3,ate:perto(g,g.at)})},
 sono:{dica:'Saia das marcas! Quem ficar dorme!',pose:'attack2',gesto:g=>quadros(g,'attack2',[[0,0],[.35,8],[.7,15],[.95,20],[1.65,38],[1.76,41],[1.85,43],[2.3,55],[2.9,78]]),
  fases:g=>{const l=marcas(g);return [{t:1.85,fator:.55,dorme:true,marcas:l,alvos:l,casas:unicas(l.flatMap(q=>bola(g,q,1.65)))}]}},
 pesadelo:{dica:'Uma cópia de cada lado! Corra para a que já atacou!',pose:'attack4',gesto:g=>quadros(g,'attack4',[[0,0],[.35,8],[.6,15],[.8,19],[1.4,28],[1.75,36],[1.96,41],[2.05,42],[2.3,46],[2.5,50],[2.67,54],[2.75,55],[3.1,62],[3.6,80]]),
  fases:g=>{const l=copias(g);return [{t:2.05,de:.55,onda:'a',fator:1.15,vez:0,copias:l.map(v=>v[0]),alvos:l.map(v=>v[0].q),casas:unicas(l.flatMap(([{q,s}])=>g.casas(6,1,x=>x*s>=0&&x*s<=5,q)))},{t:2.75,de:1.5,onda:'b',fator:1.15,vez:1,copias:l.map(v=>v[1]),alvos:l.map(v=>v[1].q),casas:unicas(l.flatMap(([,{q,s}])=>g.casas(4,4,(x,y)=>x*s>=-.1&&longe(x,y)<=3.9,q)))}]}},
 // ── Açougueiro: liga o motor, arranca pelo corredor e caça em zigue-zague até alguém o atordoar.
 motor:{dica:'A serra ligou: ele corre mais! A fumaça deixa lento!',pose:'attack2',gesto:g=>quadros(g,'attack2',[[0,0],[.12,4],[.4,12],[.62,20],[.8,26],[.95,29],[1.2,36],[1.45,43],[1.65,48],[1.8,51],[2.4,64],[2.75,78]]),
  fases:g=>[{t:2,mudo:true,fator:0,motor:9,fica:{seg:4,fator:0,lento:true},casas:bola(g,g.o,2.3)}],avisos:g=>[{t:2,tom:'blunt',casas:bola(g,g.o,2.3)}]},
 serra:{dica:'Saia do corredor pelo lado! A serra pega três vezes!',pose:'attack3',gesto:g=>quadros(g,'attack3',[[0,0],[.25,6],[.6,12],[1.1,22],[1.36,27],[1.52,38],[1.6,41],[1.68,43],[1.681,58],[1.79,62],[1.791,44],[1.84,46],[1.92,48],[1.921,64],[2.03,68],[2.031,49],[2.08,51],[2.28,54],[2.281,84],[2.6,88],[3,95]]),
  fases:g=>[0,1,2].map(i=>({t:1.6+i*.24,mudo:true,fator:.75,sangra:true,contato:i,casas:g.casas(12,7,(x,y)=>x*g.s>=i*3&&x*g.s<=i*3+5&&Math.abs(y+g.o.gy-g.at.gy)<=1)})).filter(f=>f.casas.length),
  avisos:g=>[{t:1.6,casas:g.casas(12,7,(x,y)=>x*g.s>=0&&x*g.s<=11&&Math.abs(y+g.o.gy-g.at.gy)<=1)}],viaja:g=>({t:1.5,dur:.64,ate:ponta(g,g.s,7,g.at.gy)})},
 zigue:{dica:'Atordoe ele antes da partida! Ou fique fora do risco!',pose:'attack4',emenda:['zigue2',2],gesto:g=>passada(g,2,[[0,0],[.15,4],[.5,12],[.8,20],[1.1,26],[1.25,29],[1.5,36],[1.7,41],[1.98,47]]),fases:g=>pernas(g,2),viaja:g=>correndo(g,2)},
 zigue2:{passagem:true,dica:'Ele volta! Só um atordoamento para a serra!',pose:'attack4',gesto:g=>passada(g,.85,[[0,48],[.42,63],[.421,48],[.84,63]]),fases:g=>pernas(g,.85),viaja:g=>correndo(g,.85)}
});
// Um golpe emendado sai logo depois do outro, se nada parou o chefe. Só a tela que o controla o solta; as outras fazem a mesma conta, porque na
// Caçada ele corre para perto de outro herói e o comando troca de tela no meio.
function emenda(m,h){const E=h.G.emenda||m.emenda?.resta&&h.G.passagem&&[h.skill.type,m.emenda.resta];if(!E||m.dead)return m.emenda=null;const s=m.cfg.skills.find(s=>s.type===E[0]);m.emenda=s&&E[1]>0?{s,resta:E[1]-1,ate:worldTime+1.2}:null;if(m.emenda)m.nextSkill=worldTime}
const emendado=m=>{const e=m.emenda;if(!e||e.usada)return null;if(worldTime>e.ate){m.emenda=null;return null}e.usada=true;return e.s};
