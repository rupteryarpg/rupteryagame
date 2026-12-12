// Esqueleto comum só com ataque básico (o Golpe esmagador fica com o Rei Esqueleto) e os efeitos novos das
// habilidades do Vampiro e do Necromante (src/vfx/trevas.js).
const fs = require('node:fs');
function editar(p, fn) { const t = fs.readFileSync(p, 'utf8'), n = fn(t); if (n === t) throw Error('Sem alteração em ' + p); fs.writeFileSync(p, n); }
function trocar(s, a, b, rotulo) {
  if (s.split(a).length !== 2) throw Error(rotulo + ': âncora não única: ' + a.slice(0, 120));
  console.log('[trevas] ' + rotulo + ' OK'); return s.replace(a, () => b);
}

editar('src/combate/balanceamento.js', s => {
  s = trocar(s, "Esqueleto:{nome:'Golpe esmagador',cd:9,aviso:1.05,alcance:2.6,raio:1.45,mult:1.65,tipo:'impacto'},",
    "Esqueleto:{nome:'Golpe esmagador',cd:9,aviso:1.05,alcance:2.6,raio:1.45,mult:1.65,tipo:'impacto',soChefe:true},", 'Golpe esmagador só do chefe');
  s = trocar(s, "const a=ESPECIAIS[e.tipo];return !!a&&!e.boneco", "const a=ESPECIAIS[e.tipo];return !!a&&(!a.soChefe||!!e.chefe)&&!e.boneco", 'esqueleto comum sem especial');
  return s;
});

editar('src/main.js', s => {
  s = trocar(s, "import { criarSangue } from './vfx/sangue.js';", "import { criarSangue } from './vfx/sangue.js';\nimport { criarTrevas } from './vfx/trevas.js';", 'import');
  s = trocar(s, "const rpSangue = criarSangue(THREE, scene, FX);", "const rpSangue = criarSangue(THREE, scene, FX);\nconst rpTrevas = criarTrevas(THREE, scene, FX);", 'módulo');
  // projéteis: lança de sangue e orbe do necromante
  s = trocar(s, "const m = sangue ? new THREE.Mesh(geoLanca, matRaioSangue) : new THREE.Mesh(geoRaio, matRaio); m.position.copy(o); if (sangue) m.lookAt(o.x + dir.x, o.y, o.z + dir.z); scene.add(m);",
    "const m = sangue ? rpTrevas.lanca() : rpTrevas.orbe(); m.position.copy(o); m.lookAt(o.x + dir.x, o.y, o.z + dir.z); scene.add(m);", 'malha do projétil');
  s = trocar(s, "if (!semTela) { if (sangue) FX.detritos(o, 5, 'sangue', .45); else { FX.clarao(o, .9, 'necro', .15); FX.faiscas(o, 'necro', 5, .8, dir); } }",
    "if (!semTela) { rpTrevas.disparo(o, dir, sangue); if (sangue) FX.detritos(o, 5, 'sangue', .45); else { FX.clarao(o, .9, 'necro', .15); FX.faiscas(o, 'necro', 5, .8, dir); } }", 'disparo');
  s = trocar(s, "r.m.position.copy(r.p); if (r.sangue) { if (!semTela && T > r.proxGota) { r.proxGota = T + .07; FX.detritos(r.p, 1, 'sangue', .22); } } else { r.m.rotation.x += dt * 7; r.m.rotation.y += dt * 9; }",
    "r.m.position.copy(r.p); rpTrevas.voo(r, dt * lento, semTela); if (r.sangue) { if (!semTela && T > r.proxGota) { r.proxGota = T + .07; FX.detritos(r.p, 1, 'sangue', .22); } }", 'voo');
  s = trocar(s, "if (!semTela) { if (r.sangue) rpSangue.jorrar(new THREE.Vector3(r.p.x, 0, r.p.z), .42 * k);",
    "if (!semTela) { rpTrevas.estouro(r.p, r.v, r.sangue, k); if (r.sangue) rpSangue.jorrar(new THREE.Vector3(r.p.x, 0, r.p.z), .42 * k);", 'estouro');
  s = trocar(s, "function limparRaios() { for (const r of RAIOS) scene.remove(r.m); RAIOS.length = 0;", "function limparRaios() { for (const r of RAIOS) scene.remove(r.m); RAIOS.length = 0; rpTrevas.limpar();", 'limpar');
  // Sangria do Vampiro e invocação do Necromante
  s = trocar(s, " scene.add(marca);e.rpEspecial={a,centro,inicio:T,origem:pos.clone(),marca};e.rpProxEspecial=T+a.cd+Math.random()*1.5;",
    " scene.add(marca);e.rpEspecial={a,centro,inicio:T,origem:pos.clone(),marca};e.rpProxEspecial=T+a.cd+Math.random()*1.5;\n if(!semTela){if(a.tipo==='summon'){e.rpEspecial.fx=rpTrevas.ritual(pos,a.aviso,a.raio);marca.visible=false;}else if(e.T.sangue)e.rpEspecial.fx=rpTrevas.sigilo(centro,a.raio,a.aviso,pos);}", 'aviso');
  s = trocar(s, " const a=e.rpEspecial;if(!a)return;e.rpEspecial=null;", " const a=e.rpEspecial;if(!a)return;e.rpEspecial=null;rpTrevas.cancelar(a.fx);", 'cancelar aviso');
  s = trocar(s, " if(a.tipo==='summon'){rpInvocarEsqueletos(e)}", " if(a.tipo==='summon'){rpInvocarEsqueletos(e);if(!semTela)rpTrevas.fimRitual(e.g.position)}", 'fim do ritual');
  s = trocar(s, "if(!semTela){if(e.T.sangue)rpSangue.jorrar(p,a.raio*.62);else{", "if(!semTela){if(e.T.sangue){rpSangue.jorrar(p,a.raio*.62);rpTrevas.espinhos(p,a.raio)}else{", 'espinhos de sangue');
  s = trocar(s, "esqs.push(q);limite--;if(!semTela)FX.circulo(p,1,'arcano',1,.8,1);", "esqs.push(q);limite--;if(!semTela)rpTrevas.surgir(p.clone(),origem.clone());", 'esqueleto invocado');
  // maldição
  s = trocar(s, "FX.circulo(p, cfg.raio * .92, 'maldicao', restoAviso + .1, 2.2, .55, 'profano'); FX.onda(p, cfg.raio, 'maldicao', restoAviso, .2); }",
    "FX.circulo(p, cfg.raio * .92, 'maldicao', restoAviso + .1, 2.2, .55, 'profano'); FX.onda(p, cfg.raio, 'maldicao', restoAviso, .2); rpTrevas.maldicaoAviso(p, cfg.raio, restoAviso); }", 'aviso da maldição');
  s = trocar(s, "m.aceso = true; FX.circulo(p, m.r, 'maldicao', m.fim - T, .35, 1.25, 'profano');", "m.aceso = true; rpTrevas.maldicaoAtiva(p, m.r, m.fim - T); FX.circulo(p, m.r, 'maldicao', m.fim - T, .35, 1.25, 'profano');", 'maldição ativa');
  s = trocar(s, "FX.update(dt * lento); rpSangue.atualizar(dt);",
    "FX.update(dt * lento); rpSangue.atualizar(dt); rpTrevas.atualizar(dt * lento); if (!semTela) for (const q of esqs) if (q.rpInvocador && !q.morto && !q.sumir) rpTrevas.auraInvocado(q.g.position, dt);", 'atualização');
  return s;
});
console.log('TREVAS: Esqueleto só com ataque básico; VFX novo do Vampiro e do Necromante.');
