
export function criarRelogioSegundoPlano(){return {last:0,credit:0};}
export function iniciarSegundoPlano(s,now){s.last=now;s.credit=0;}
export function passosSegundoPlano(s,now,max=12){const dt=Math.max(0,now-s.last);s.last=now;s.credit=Math.min(5000,s.credit+dt);const n=Math.min(max,Math.floor((s.credit+1e-6)/(1000/30)));s.credit=Math.max(0,s.credit-n*(1000/30));return n;}
export function criarMedidorRede(){return {count:0,at:null,intervals:[],seq:null,ep:null,gaps:0,bursts:0,baseline:null,delay:0,bg:false};}
export function medirPacote(m,p,at){if(m.ep!==p.ep){Object.assign(m,criarMedidorRede(),{ep:p.ep});}if(m.at!==null){const dt=at-m.at;m.intervals.push(dt);if(m.intervals.length>90)m.intervals.shift();if(dt<15)m.bursts++;}if(Number.isSafeInteger(p.q)&&Number.isSafeInteger(m.seq)&&p.q>m.seq+1)m.gaps+=p.q-m.seq-1;m.count++;m.at=at;m.seq=p.q;m.bg=!!p.bg;if(Number.isFinite(p.wall)){const diff=Date.now()-p.wall;m.baseline=m.baseline===null?diff:Math.min(m.baseline,diff);m.delay=Math.max(0,diff-m.baseline);}}
export function resumoMedidor(m,now){const a=m.intervals.slice(-60),b=a.slice().sort((x,y)=>x-y);return {hz:a.length?1000*a.length/Math.max(1,a.reduce((x,y)=>x+y,0)):0,p95:b.length?b[Math.floor((b.length-1)*.95)]:0,gaps:m.gaps,bursts:m.bursts,delay:m.delay,last:m.at===null?0:Math.max(0,now-m.at),bg:m.bg};}
