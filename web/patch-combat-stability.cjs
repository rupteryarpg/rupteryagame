
const fs=require('node:fs'),p='src/main.js';let s=fs.readFileSync(p,'utf8');
function once(a,b,desc){if(s.split(a).length!==2)throw Error(desc+': trecho nao localizado ou duplicado');s=s.replace(a,b);}
s="import { posicaoCajado, duracaoBola, passoRemoto, executarEfeitoSeguro } from './online/combat-stability.js';\n"+s;
once("const agendar = (t, f) => pend.push({t, f});",
"const agendar = (t, f) => pend.push({t:Number.isFinite(t)?Math.max(0,t):0, f});\n"+
"const rpErrosRecentes=new Map();\n"+
"function rpErro(etapa,e){const m=String(e?.message||e),k=etapa+': '+m,agora=performance.now();window.__rpUltimoErro={etapa,mensagem:m,stack:String(e?.stack||''),tempo:agora};if(agora-(rpErrosRecentes.get(k)??-1e9)>5000){console.error('[Rupterya]',etapa,e);rpErrosRecentes.set(k,agora);if(rpErrosRecentes.size>50)rpErrosRecentes.delete(rpErrosRecentes.keys().next().value);}}\n"+
"function rpEfeito(etapa,f){return executarEfeitoSeguro(etapa,f,rpErro);}\n"+
"function origemFogo(obj,pos,rot,out=new THREE.Vector3()){return posicaoCajado(obj,pos,rot,out);}\n"+
"function bolaMago(a,b,forte,visual=false){const dur=duracaoBola(a,b);if(dur===null)return;bolas.push({a,b,t0:T,t1:T+dur,forte,visual});}\n",
"protecoes de magias");
once("    const o = heroi.sock('OrbSocket').getWorldPosition(new THREE.Vector3()), forte = Mg.buff > T;\n    const b = new THREE.Vector3(p.x, .55, p.z); FX.clarao(o, .9, 'fogo', .15); FX.estrelas(o, 'fogo', 2, .15, .3, .3);\n    bolas.push({a:o, b, t0:T, t1:T + o.distanceTo(b) / 13, forte});",
"    const o=origemFogo(heroi,H.pos,H.rot),forte=Mg.buff>T,b=new THREE.Vector3(p.x,.55,p.z);\n    bolaMago(o,b,forte);rpEfeito('Mago Q visual',()=>{FX.clarao(o,.9,'fogo',.15);FX.estrelas(o,'fogo',2,.15,.3,.3);});","Q local");
once("    heroi.sock('OrbSocket').getWorldPosition(Mg.orbe); buffFX(H.pos, Mg.orbe);",
"    origemFogo(heroi,H.pos,H.rot,Mg.orbe);rpEfeito('Mago E visual',()=>buffFX(H.pos,Mg.orbe));","E local");
once("if (m.k === 0) { o.anim.tocar('Cast'); agendar(ck.Cast.release_s, () => { if (!ainda()) return; const a = o.sock('OrbSocket').getWorldPosition(new THREE.Vector3()), b = new THREE.Vector3(alvo.x, .55, alvo.z); bolas.push({a, b, t0:T, t1:T + a.distanceTo(b) / 13, forte:!!m.f, visual:true}); }); }",
"if (m.k === 0) { o.anim.tocar('Cast'); agendar(ck.Cast.release_s, () => { if (!ainda()||r.mapa!==MAPA_ID) return; const a=origemFogo(o,r.pos,r.rot),b=new THREE.Vector3(alvo.x,.55,alvo.z);bolaMago(a,b,!!m.f,true); }); }","Q remoto");
once("else if (m.k === 2) { o.anim.tocar('CastBuff'); agendar(ck.CastBuff.buff_s, () => { if (ainda()) buffFX(r.pos, o.sock('OrbSocket').getWorldPosition(new THREE.Vector3())); }); }",
"else if (m.k === 2) { o.anim.tocar('CastBuff'); agendar(ck.CastBuff.buff_s, () => { if(ainda()&&r.mapa===MAPA_ID)rpEfeito('Mago E remoto',()=>buffFX(r.pos,origemFogo(o,r.pos,r.rot))); }); }","E remoto");
once("  FX.explosao(p, {r:meteoro ? 1.25 : forte ? 1.05 : .8, terra:!!meteoro, faiscas:meteoro ? 18 : undefined});\n  if (meteoro) explosoes.push({p:p.clone(), t0:T, forte}); // as pedras de lava e a fumaça do meteoro continuam no vfx\n  if (meteoro || forte) queimado(p, meteoro ? 1.25 : .9);",
"  rpEfeito('Impacto de fogo visual',()=>{FX.explosao(p,{r:meteoro?1.25:forte?1.05:.8,terra:!!meteoro,faiscas:meteoro?18:undefined});if(meteoro)explosoes.push({p:p.clone(),t0:T,forte});if(meteoro||forte)queimado(p,meteoro?1.25:.9);});","separar dano dos efeitos");
once("  if (!m || !ONLINE.sala) return;","  if (!m || !ONLINE.sala) return;\n  if((m.t==='h'||m.t==='a'||m.t==='b')&&(!Number.isFinite(m.x)||!Number.isFinite(m.z)||(m.t==='h'&&!Number.isFinite(m.r))))return;","validar coordenadas rede");
once("    const ox = r.pos.x, oz = r.pos.z, k = Math.min(1, dt * 10);\n    r.pos.x += (r.alvoPos.x - r.pos.x) * k; r.pos.z += (r.alvoPos.z - r.pos.z) * k;\n    if (d2(r.pos, r.alvoPos) > 4) r.pos.copy(r.alvoPos);\n    const vx = (r.pos.x - ox) / Math.max(dt, 1e-4), vz = (r.pos.z - oz) / Math.max(dt, 1e-4), vel = Math.hypot(vx, vz);",
"    const p=passoRemoto(r.pos,r.alvoPos,dt);\n    r.pos.x=p.x;r.pos.z=p.z;\n    const vx=p.vx,vz=p.vz,vel=p.speed;","movimento original sem salto");
once("sentido * Math.max(.55, vel / ck[clip].speed_mps) : 1);","sentido * Math.min(1.65,Math.max(.55,vel/ck[clip].speed_mps)) : 1);","evitar animacao acelerada");
once("for (let i = pend.length - 1; i >= 0; i--) { pend[i].t -= dt; if (pend[i].t <= 0) { const f = pend[i].f; pend.splice(i, 1); f(); } }",
"for (let i = pend.length - 1; i >= 0; i--) { pend[i].t -= dt; if (pend[i].t <= 0) { const f = pend[i].f; pend.splice(i, 1); rpEfeito('Evento agendado',f); } }","evento com falha nao encerra o quadro");
once("    const b = bolas[i], u = Math.min(1, (T - b.t0) / (b.t1 - b.t0)), pos = b.a.clone().lerp(b.b, u);",
"    const b=bolas[i],dur=b.t1-b.t0;if(!Number.isFinite(dur)||dur<=0||![b.a.x,b.a.y,b.a.z,b.b.x,b.b.y,b.b.z].every(Number.isFinite)){bolas.splice(i,1);continue;}\n    const u=Math.max(0,Math.min(1,(T-b.t0)/dur)),pos=b.a.clone().lerp(b.b,u);","projetil finito");
once("explodir(new THREE.Vector3(pos.x, .55, pos.z), b.forte, b.meteoro, b.visual); bolas.splice(i, 1);","bolas.splice(i,1);explodir(new THREE.Vector3(pos.x,.55,pos.z),b.forte,b.meteoro,b.visual);","remove projetil antes do impacto");
once("  atualizarIndicadores(); efeitosFogo(); FX.desenhar(camera, renderer);","  atualizarIndicadores(); rpEfeito('Render fogo',efeitosFogo); FX.desenhar(camera, renderer);","isolar render de fogo");
once("  if (heroi && !document.hidden && !congelado && !VIAGEM.ativa) { atualizar(dt); desenhar(dt); }\n  requestAnimationFrame(laco);","  requestAnimationFrame(laco);\n  if(heroi&&!document.hidden&&!congelado&&!VIAGEM.ativa){rpEfeito('Atualizacao do jogo',()=>atualizar(dt));rpEfeito('Render do jogo',()=>desenhar(dt));}","continuidade do loop de frames");
fs.writeFileSync(p,s);console.log('Estabilidade Mago Q/E e movimento sem buffer: OK');
