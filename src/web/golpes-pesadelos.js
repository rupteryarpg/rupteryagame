// ───────────── Os três assassinos das rupturas de pesadelo ─────────────
// Arte, nomes e ideia de cada habilidade são do dono (Rupterya-Nightmare); a cena de cada uma fica em efeitos-pesadelos.js. Este trecho entra em chefes-golpes.js.
//  some   [de, até]: segundos em que o chefe não aparece · vira, no `viaja`: para que lado ele olha quando chega · emenda: [golpe que sai em seguida, quantas vezes]
//  passagem: golpe que só sai emendado, nunca na vez dele · calmo: só acima de metade da vida (o par dele, com furia, entra abaixo)
//  nas fases: sangra: quem levou fica sangrando · dorme: quem levou dorme (males.js) · motor: por quantos segundos a serra fica ligada
// Um atordoamento no meio de qualquer golpe o cancela, como em todo chefe. Na partida da Caçada é essa a saída.
// O corpo segue o relógio do pacote do dono: [segundo do golpe, milissegundo do pacote] vira o quadro da folha (sprites-pesadelos.js, `q`). O contato dele cai sempre no `t` da fase.
const quadros=(g,pose,l)=>{const q=RAW[g.m.id].anims[pose].q;return l.map(([t,n])=>[t,q.reduce((k,v,i)=>Math.abs(v-n)<Math.abs(q[k]-n)?i:k,0),pose])};
// A marcha: até duas casas por passo, atrás de um alvo e depois do outro. Pisado o último, ele passa por cima e volta: não larga o lugar.
const marcha=(g,n)=>{const l=[],fila=[...g.alvos];let q=g.o,ux=g.s,uy=0;for(let i=0;i<n;i++){while(fila.length>1&&Math.max(Math.abs(fila[0].gx-q.gx),Math.abs(fila[0].gy-q.gy))<1)fila.shift();const a=fila[0],dx=a.gx-q.gx,dy=a.gy-q.gy;if(dx||dy){ux=clamp(dx,-2,2);uy=clamp(dy,-2,2)}else if(!Math.abs(ux)){ux=2*g.s;uy=0}
 q=cabe(g,[soma(q,ux,uy),soma(q,ux,0),soma(q,Math.sign(ux),0),soma(q,0,uy),q]);if(q===g.o&&l.length)q=l[l.length-1];l.push(q)}return l};
const passos=(g,T,D)=>marcha(g,T.length).map((q,i)=>({t:T[i],de:i?Math.max(0,T[i]-1):0,onda:'p'+(i>>1),fator:1.05,centro:q,passo:i,casas:bola(g,q,1.65),dur:D[i]}));
// Passos implacáveis. Ele sai andando e corre: 973 a 1.269 ms é uma volta da corrida, em quatro poses, e a bota bate aos 1.060 e aos 1.205. A rebatida
// de baixo para cima coincide com o último passo, sem acrescentar dano ou mover a área do golpe.
const VOLTA=[973,1053,1129,1201,1269]
const andar=(g,f)=>{
 const T=f.at(-1).t,N=[[0,0],[.25,325],[f[0].t-f[0].dur,555],[f[0].t,1060]];let t=f[0].t,k=1
 const corre=(ate,poses,fim)=>{const passo=(ate-t)/poses;for(let i=0;i<poses;i++){t+=passo;k++;if(k===4){N.push([t-.001,1268],[t,973]);k=0}else N.push([t,VOLTA[k]+(i===poses-1&&fim?7:0)])}}
 for(let i=1;i<f.length-1;i++)corre(f[i].t,f[i].t-f[i-1].t>.42?6:4,true)
 corre(T-.17,T-t>.4?4:2)
 N.push([T-.169,1501],[T-.06,1601],[T,1659],[T+.09,1739],[T+.2,1855],[T+.36,2050],[T+.45,2180],[T+.52,2285])
 return quadros(g,'attack4',N)
}
// Onde ele reaparece: do outro lado de cada alvo, um por vez (até três), sempre virado para ele.
const sombras=g=>g.alvos.slice(0,3).map((a,i)=>{const s=i%2?-g.s:g.s,q=cabe(g,[soma(a,2*s,0),soma(a,s,0),soma(a,-2*s,0),a]);return {q,s:Math.sign(a.gx-q.gx)||-s}});
const tSombra=i=>1.9+i*.85;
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
// Uma volta da corrida por perna: oito poses, de 2.000 a 2.432 ms do pacote.
const passada=(g,ini,antes)=>{const N=[...antes];for(let i=0;i<4;i++)N.push([ini+i*PERNA+.001,2000],[ini+(i+1)*PERNA,2431]);return quadros(g,'attack4',N)};
Object.assign(GOLPES,{
 // ── Algoz do Lago: não para de andar, desce o taco no chão e some na névoa para voltar atrás de alguém.
 marcha:{calmo:true,dica:'Ele não para! Saia do caminho dos passos!',pose:'attack4',gesto:andar,fases:g=>passos(g,[1.05,1.6,2.1,2.55],[.5,.5,.46,.42]),viaja:g=>GOLPES.marcha.fases(g).map(f=>({t:f.t-f.dur,dur:f.dur,ate:f.centro}))},
 marchaferida:{furia:true,dica:'Ferido, ele anda mais rápido! Saia do caminho!',pose:'attack4',gesto:andar,fases:g=>passos(g,[.95,1.33,1.68,2,2.3,2.58],[.38,.36,.33,.3,.28,.26]),viaja:g=>GOLPES.marchaferida.fases(g).map(f=>({t:f.t-f.dur,dur:f.dur,ate:f.centro}))},
 execucao:{dica:'Saia da frente do taco! A pancada faz sangrar!',pose:'attack2',gesto:g=>quadros(g,'attack2',[[0,0],[.33,350],[.51,530],[.65,670],[.8,820],[1.47,1500],[1.54,1565],[1.6,1620],[1.98,2010],[2.15,2180],[2.31,2340],[2.7,2730]]),
  fases:g=>[{t:1.6,fator:1.6,sangra:true,casas:g.casas(6,5,(x,y)=>x*g.s>=0&&longe(x,y)<=5.4&&Math.abs(y)<=x*g.s*.62+1)}]},
 presenca:{dica:'Ele some e volta atrás de você! Saia da marca!',pose:'attack3',gesto:(g,f)=>quadros(g,'attack3',[[0,0],[.32,320],[.52,520],...f.flatMap(({t},i)=>i%2?[[t-.42,1655],[t-.07,1871],[t,1934],[t+.08,2017],[t+.18,2115]]:[[t-.6,930],[t-.36,1115],[t-.08,1375],[t,1439],[t+.1,1539],[t+.18,1610]]),[f.at(-1).t+.32,2281],[f.at(-1).t+.44,2398],[f.at(-1).t+.55,2510],[f.at(-1).t+.9,2860]]),
  fases:g=>sombras(g).map(({q,s},i)=>({t:tSombra(i),de:i?tSombra(i)-1:.55,fator:1.35,centro:q,rumo:s,casas:g.casas(4,4,(x,y)=>longe(x,y)<=3.7&&x*s>=-.1,q)})),
  some:g=>sombras(g).map((_,i)=>i?[tSombra(i-1)+.16,tSombra(i)-.4]:[.5,1.1]),
  viaja:g=>sombras(g).map(({q,s},i)=>({t:i?tSombra(i)-.52:.78,dur:.03,ate:q,vira:s}))},
 // ── Pesadelo: três tesouradas seguidas, o sono nas marcas e as duas cópias que cercam.
 garras:{dica:'Três tesouradas: para trás, fora da diagonal, para o lado!',pose:'attack3',gesto:g=>quadros(g,'attack3',[[0,0],[.28,235],[.42,363],[.57,498],[.9,743],[.99,817],[1.06,887],[1.1,922],[1.2,1014],[1.3,1102],[1.4,1198],[1.6,1305],[1.71,1379],[1.75,1413],[1.86,1518],[2,1628],[2.24,1788],[2.41,1880],[2.45,1912],[2.53,1989],[2.6,2062],[2.73,2193],[2.87,2328],[2.98,2443],[3.08,2551],[3.2,2670]]),
  fases:g=>{const k=g.par?1:-1,l=g.alvos.slice(0,3);return [{t:1.1,fator:1,corte:0,centro:g.o,casas:g.casas(4,4,(x,y)=>x*g.s>=-.1&&longe(x,y)<=3.7)},{t:1.75,de:.7,fator:1,corte:1,k,centro:g.at,casas:g.casas(5,5,(x,y)=>Math.abs(x-k*y)<=1&&longe(x,y)<=5.2,g.at)},{t:2.45,de:1.35,fator:1.25,corte:2,colunas:l,centro:g.at,casas:unicas(l.flatMap(q=>g.casas(1,7,()=>true,q)))}]},
  viaja:g=>({t:1.38,dur:.3,ate:perto(g,g.at)})},
 sono:{dica:'Saia das marcas! Quem ficar dorme!',pose:'attack2',gesto:g=>quadros(g,'attack2',[[0,0],[.28,275],[.46,442],[.62,594],[.82,779],[1.07,1019],[1.72,1664],[1.8,1738],[1.85,1786],[2.01,1951],[2.17,2119],[2.33,2305],[2.45,2470],[2.65,2860],[2.76,3018],[2.87,3203],[2.9,3240]]),
  fases:g=>{const l=marcas(g);return [{t:1.85,fator:.55,dorme:true,marcas:l,alvos:l,casas:unicas(l.flatMap(q=>bola(g,q,1.65)))}]}},
 pesadelo:{dica:'Uma cópia de cada lado! Corra para a que já atacou!',pose:'attack4',gesto:g=>quadros(g,'attack4',[[0,0],[.3,265],[.48,421],[.63,568],[.82,744],[1.22,1074],[1.55,1336],[1.8,1524],[2.01,1695],[2.05,1735],[2.2,1863],[2.42,2030],[2.56,2134],[2.71,2239],[2.75,2277],[2.89,2411],[3.08,2626],[3.27,2831],[3.45,3069],[3.6,3220]]),
  fases:g=>{const l=copias(g);return [{t:2.05,de:.55,onda:'a',fator:1.15,vez:0,copias:l.map(v=>v[0]),alvos:l.map(v=>v[0].q),casas:unicas(l.flatMap(([{q,s}])=>g.casas(6,1,x=>x*s>=0&&x*s<=5,q)))},{t:2.75,de:1.5,onda:'b',fator:1.15,vez:1,copias:l.map(v=>v[1]),alvos:l.map(v=>v[1].q),casas:unicas(l.flatMap(([,{q,s}])=>g.casas(4,4,(x,y)=>x*s>=-.1&&longe(x,y)<=3.9,q)))}]}},
 // ── Açougueiro: liga o motor, arranca pelo corredor e caça em zigue-zague até alguém o atordoar.
 motor:{dica:'A serra ligou: ele corre mais! A fumaça deixa lento!',pose:'attack2',gesto:g=>quadros(g,'attack2',[[0,0],[.12,125],[.33,375],[.45,500],[.61,666],[.77,833],[1,1083],[1.1,1208],[1.27,1374],[1.4,1500],[1.56,1666],[1.73,1833],[1.87,1973],[2,2110],[2.32,2729],[2.4,2849],[2.5,2993]]),
  fases:g=>[{t:2,mudo:true,fator:0,motor:9,fica:{seg:4,fator:0,lento:true},casas:bola(g,g.o,2.3)}],avisos:g=>[{t:2,tom:'blunt',casas:bola(g,g.o,2.3)}]},
 serra:{dica:'Saia do corredor pelo lado! A serra pega três vezes!',pose:'attack3',gesto:g=>quadros(g,'attack3',[[0,0],[.25,260],[.41,428],[.63,652],[.86,888],[1.44,1138],[1.441,1482],[1.52,1596],[1.56,1658],[1.6,1722],[1.72,1848],[1.84,1932],[1.96,2058],[2.08,2142],[2.24,2309],[2.241,3485],[2.55,3654],[2.7,3802],[3,4100]]),
  fases:g=>[0,1,2].map(i=>({t:1.6+i*.24,mudo:true,fator:.75,sangra:true,contato:i,casas:g.casas(12,7,(x,y)=>x*g.s>=i*3&&x*g.s<=i*3+5&&Math.abs(y+g.o.gy-g.at.gy)<=1)})).filter(f=>f.casas.length),
  avisos:g=>[{t:1.6,casas:g.casas(12,7,(x,y)=>x*g.s>=0&&x*g.s<=11&&Math.abs(y+g.o.gy-g.at.gy)<=1)}],viaja:g=>({t:1.5,dur:.64,ate:ponta(g,g.s,7,g.at.gy)})},
 zigue:{dica:'Atordoe ele antes da partida! Ou fique fora do risco!',pose:'attack4',emenda:['zigue2',2],gesto:g=>passada(g,2,[[0,0],[.12,125],[.37,375],[.5,500],[.66,666],[.83,833],[1.08,1083],[1.2,1208],[1.37,1374],[1.5,1500],[1.66,1666],[1.83,1833],[1.99,1990]]),fases:g=>pernas(g,2),viaja:g=>correndo(g,2)},
 zigue2:{passagem:true,dica:'Ele volta! Só um atordoamento para a serra!',pose:'attack4',gesto:g=>passada(g,.85,[[0,2000],[.42,2431],[.421,2000],[.84,2431]]),fases:g=>pernas(g,.85),viaja:g=>correndo(g,.85)}
});
// Um golpe emendado sai logo depois do outro, se nada parou o chefe. Só a tela que o controla o solta; as outras fazem a mesma conta, porque na
// Caçada ele corre para perto de outro herói e o comando troca de tela no meio.
function emenda(m,h){const E=h.G.emenda||m.emenda?.resta&&h.G.passagem&&[h.skill.type,m.emenda.resta];if(!E||m.dead)return m.emenda=null;const s=m.cfg.skills.find(s=>s.type===E[0]);m.emenda=s&&E[1]>0?{s,resta:E[1]-1,ate:worldTime+1.2}:null;if(m.emenda)m.nextSkill=worldTime}
const emendado=m=>{const e=m.emenda;if(!e||e.usada)return null;if(worldTime>e.ate){m.emenda=null;return null}e.usada=true;return e.s};
