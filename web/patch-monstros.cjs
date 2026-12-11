// Monstros do Meshy (Esqueleto, Carniçal, Necromante e Vampiro) e o Vampiro hemomante: sem cajado, lança sangue com as
// mãos (projétil vermelho-escuro, sem brilho), recupera vida com o dano que causa e de vez em quando abre uma Sangria
// (explosão de sangue marcada no chão, que deixa sangramento). Roda por último, depois do patch-servidor.
const fs = require('node:fs');
function arquivo(f, fn) {
  let s = fs.readFileSync(f, 'utf8');
  const troca = (a, b) => {
    const n = s.split(a).length - 1;
    if (n !== 1) throw Error(`Monstros (${f}): âncora ${n === 0 ? 'ausente' : 'repetida'}: ` + a.slice(0, 90));
    s = s.replace(a, () => b);
  };
  fn(troca, () => s);
  fs.writeFileSync(f, s);
}

// a Sangria no lugar do bote (o Vampiro agora luta de longe); a lança de sangue é dano mágico
arquivo('src/combate/balanceamento.js', troca => troca(
  " Vampiro:{nome:'Bote sanguinário',cd:9,aviso:1.0,alcance:6.5,raio:1.5,mult:1.35,tipo:'leap'}",
  " Vampiro:{nome:'Sangria',cd:11,aviso:.9,alcance:9,raio:1.6,mult:1.15,tipo:'bleed',ticks:4,dot:.2}"));
arquivo('src/combate/equipamento-combate.js', troca => troca("Necromante:['Magic',.25]});", "Necromante:['Magic',.25],Vampiro:['Magic',.4]});"));
arquivo('src/combate/progressao.js', troca => troca(
  "  // Vampiro: dois acertos por ataque (como o Carniçal) e rouba vida\n  Vampiro:{vida:1.1, dano:.7, armadura:1, xp:1.4}",
  "  // Vampiro: hemomante (ataca de longe com sangue) e rouba vida\n  Vampiro:{vida:1.1, dano:.95, armadura:.9, xp:1.4}"));

arquivo('src/main.js', (troca, ler) => {
  if (ler().includes('matRaioSangue')) throw Error('Monstros já instalados');
  // ---- Vampiro com modelo próprio, de longe
  troca("INIMIGOS.Vampiro = {nome:'Vampiro', alcance:1.5, visao:14, leque:120, cd:1.35, raio:.36, loco:'Run', ret:'Retrato_Carnical'};\n"
    + "META.Vampiro ||= META.Carnical; URL_MODELO.Vampiro ||= URL_MODELO.Carnical; TAM.Vampiro ||= TAM.Carnical;\n",
    "INIMIGOS.Vampiro = {nome:'Vampiro', alcance:9, visao:15, leque:40, cd:2.3, raio:.38, loco:'Walk', ret:'Retrato_Vampiro', distancia:true, perto:3.6, sangue:true};\n");
  troca("const ALTURA_MARCA = {Vampiro:1.95, ", "const ALTURA_MARCA = {Vampiro:2.3, ");
  troca("d <= I.maldicao.alcance && this.cdMaldicao <= 0", "I.maldicao && d <= I.maldicao.alcance && this.cdMaldicao <= 0");
  troca("this.T.distancia ? 2 : 1", "(this.T.distancia && !this.T.sangue) ? 2 : 1"); // o saque do Vampiro continua igual (o servidor sorteia como corpo a corpo)

  // ---- lança de sangue: o mesmo projétil do necromante, vermelho-escuro, comprido e sem brilho
  troca("criarRaio(o, dir, this.danoAtaque, this.T.alcance + 2.5, this.id, false, undefined, this.nivel);",
    "criarRaio(o, dir, this.danoAtaque, this.T.alcance + 2.5, this.id, false, undefined, this.nivel, !!this.T.sangue);");
  troca("const geoRaio = new THREE.IcosahedronGeometry(.17, 0), matRaio = ", "const matRaioSangue = new THREE.MeshBasicMaterial({color:'#a30f1a'}), geoLanca = new THREE.ConeGeometry(.13, 1.2, 5).rotateX(Math.PI / 2);\nconst geoRaio = new THREE.IcosahedronGeometry(.17, 0), matRaio = ");
  troca("function criarRaio(o, dir, dano, alcance, dono, visual = false, id = proxIdRaio++, nivel = 1) {",
    "function criarRaio(o, dir, dano, alcance, dono, visual = false, id = proxIdRaio++, nivel = 1, sangue = false) {");
  troca("const m = new THREE.Mesh(geoRaio, matRaio); m.position.copy(o); scene.add(m);",
    "const m = sangue ? new THREE.Mesh(geoLanca, matRaioSangue) : new THREE.Mesh(geoRaio, matRaio); m.position.copy(o); if (sangue) m.lookAt(o.x + dir.x, o.y, o.z + dir.z); scene.add(m);");
  troca("const r = {id, m, p:o.clone(), v:dir.clone().setLength(9.5), resto:alcance, dano, dono, visual, nivel};",
    "const r = {id, m, p:o.clone(), v:dir.clone().setLength(9.5), resto:alcance, dano, dono, visual, nivel, sangue, proxGota:0};");
  troca("Math.round(dir.z * 1000), Math.round(alcance * 10)]);", "Math.round(dir.z * 1000), Math.round(alcance * 10) * (sangue ? -1 : 1)]);");
  troca("if (!semTela) { FX.clarao(o, .9, 'necro', .15); FX.faiscas(o, 'necro', 5, .8, dir); }",
    "if (!semTela) { if (sangue) FX.detritos(o, 5, 'sangue', .45); else { FX.clarao(o, .9, 'necro', .15); FX.faiscas(o, 'necro', 5, .8, dir); } }");
  troca("if (!semTela) { FX.impacto(r.p, 'necro', 1.1 * k, r.v.clone().normalize()); FX.subir(r.p, 'necro', 4, .4, 'ring', .9, .15); }",
    "if (!semTela) { if (r.sangue) rpSangue.jorrar(new THREE.Vector3(r.p.x, 0, r.p.z), .42 * k); else { FX.impacto(r.p, 'necro', 1.1 * k, r.v.clone().normalize()); FX.subir(r.p, 'necro', 4, .4, 'ring', .9, .15); } }");
  troca("r.m.position.copy(r.p); r.m.rotation.x += dt * 7; r.m.rotation.y += dt * 9;",
    "r.m.position.copy(r.p); if (r.sangue) { if (!semTela && T > r.proxGota) { r.proxGota = T + .07; FX.detritos(r.p, 1, 'sangue', .22); } } else { r.m.rotation.x += dt * 7; r.m.rotation.y += dt * 9; }");
  troca("if (!semTela && Math.random() < .9) FX.emitir('brilho', {x:r.p.x + rr(-.06, .06)", "if (!semTela && !r.sangue && Math.random() < .9) FX.emitir('brilho', {x:r.p.x + rr(-.06, .06)");
  // o sangue que acerta alimenta o vampiro que lançou (rpAndares.drenar)
  troca("if (!r.visual) ferir(r.dano,null,r.nivel,'Magic'); estourarRaio(r); continue; }",
    "if (!r.visual) ferir(r.dano, r.sangue ? (esqs.find(q => q.id === r.dono && !q.morto) || null) : null, r.nivel, 'Magic'); estourarRaio(r); continue; }");
  troca("0, al / 10, null, true, -id);", "0, Math.abs(al) / 10, null, true, -id, 1, al < 0);");

  // ---- Sangria: marca vermelho-escura no chão, clipe de conjurar e sangue no lugar da onda de poeira
  troca("m.material.color.set(a.tipo==='summon'?'#a272fb':'#f45f25');", "m.material.color.set(a.tipo==='summon'?'#a272fb':e.T.sangue?'#8a0f16':'#f45f25');");
  troca("e.anim.tocar(a.tipo==='summon'&&e.anim.a.Cast?'Cast':'Attack',.08);", "e.anim.tocar((a.tipo==='summon'||e.T.sangue)&&e.anim.a.Cast?'Cast':'Attack',.08);");
  troca("if(!semTela){FX.onda(p,a.raio*1.5,'raiva',.35);poeiraEm(p,12);}", "if(!semTela){if(e.T.sangue)rpSangue.jorrar(p,a.raio*.62);else{FX.onda(p,a.raio*1.5,'raiva',.35);poeiraEm(p,12);}}");
  troca("ferir(Math.max(1,Math.round(e.danoAtaque*a.mult)),e,e.nivel,'Physical');", "ferir(Math.max(1,Math.round(e.danoAtaque*a.mult)),e,e.nivel,e.T.sangue?'Magic':'Physical');");

  // ---- quadro do alvo: retratos novos (folha dos retratos) e o nome do ataque
  troca("${e.T.distancia ? 'Raio' : 'Ataque'}", "${e.T.sangue ? 'Sangue' : e.T.distancia ? 'Raio' : 'Ataque'}");
  troca("$('#alvoIc').style.backgroundPosition = icPos(e.T.ret);", "$('#alvoIc').style.backgroundPosition = icPos(e.T.ret); $('#alvoIc').classList.toggle('ic-heroi', RETRATOS.idx[e.T.ret] != null);");
});
