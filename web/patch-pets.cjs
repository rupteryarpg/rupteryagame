// Pets novos (Meshy) e pets visíveis para os outros jogadores.
//   - corvo, fantasminha e caveira em chamas vêm de src/modelos/pet_*.glb (55 a 90 KB cada); até carregar, fica o
//     pet antigo do kit;
//   - o pet vai junto no estado de rede do herói (campo "pt"): quem está na mesma caçada ou no Salão da Guilda vê o
//     seu pet seguindo você, do mesmo jeito que você vê o seu;
//   - o fantasminha some e aparece aos poucos (fica transparente e volta); a caveira tem fogo (chamas, brasas e
//     um brilho que tremula);
//   - no Dev menu, uma linha "Pets" para pegar e equipar qualquer pet.
// Roda depois do patch-servidor e do patch-salao (o estado de rede é o mesmo nos dois) e do patch-musica.
const fs = require('node:fs');
let total = 0;
function trocar(s, a, b, rotulo) {
  if (s.split(a).length !== 2) throw Error('[pets] ' + rotulo + ': âncora não única (' + (s.split(a).length - 1) + '): ' + a.slice(0, 110));
  total++; return s.replace(a, () => b);
}
const depois = (s, a, b, r) => trocar(s, a, a + b, r);
let s = fs.readFileSync('src/main.js', 'utf8');

// ---- modelos do Meshy: carregam uma vez; ITKIT.Pet_<id> (como os itens do kit)
s = depois(s, 'const KIT_LIDO = new Set(), MAT_KIT = new Set();\n', `// pets do Meshy (src/modelos/pet_*.glb): tamanho de cada um no jogo (a maior medida)
const RP_PETS_MESHY = {corvo_vigia:['pet_corvo', .57], fantasminha:['pet_fantasma', .47], caveira_flamejante:['pet_caveira', .43]};   // 40% menores que no começo
const rpPetMeshy = id => !!ITKIT['Pet_' + id];
function rpMalhaPet(id) {
  const g = rpPetMeshy(id) ? malhaItem('Pet_' + id, RP_PETS_MESHY[id][1]) : malhaItem(ITENS[id].ic, {corvo_vigia:.51, caveira_flamejante:.33, fantasminha:.36}[id]);
  if (id === 'fantasminha') {   // material próprio: cada fantasma some e aparece no seu tempo
    g.userData.mats = [];
    g.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.depthWrite = false; g.userData.mats.push(o.material); } });
  }
  if (id === 'caveira_flamejante') {   // brilho de fogo em volta da cabeça
    const br = new THREE.Sprite(new THREE.SpriteMaterial({map:rpFogoTex(), color:0xff7a2a, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, opacity:.5}));
    br.scale.set(.55, .55, 1); br.position.y = .07; g.add(br); g.userData.brilho = br;
  }
  return g;
}
let rpFogoTextura = null;
function rpFogoTex() {
  if (rpFogoTextura) return rpFogoTextura;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,240,180,1)'); gr.addColorStop(.3, 'rgba(255,150,40,.7)'); gr.addColorStop(1, 'rgba(255,60,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  return (rpFogoTextura = new THREE.CanvasTexture(c));
}
// animação própria de cada pet (o seu e o dos outros): o fantasma some e aparece aos poucos; a caveira pega fogo
function rpPetAnimar(p) {
  const g = p.g;
  if (p.id === 'fantasminha' && g.userData.mats) {
    // ciclo de 7 s: visível, vai ficando transparente, quase some, e volta devagar
    const c = (T + (p.fase ??= Math.random() * 7)) % 7;
    const k = c < 3.6 ? 1 : c < 5.1 ? 1 - (c - 3.6) / 1.5 : c < 5.6 ? 0 : (c - 5.6) / 1.4, a = .07 + .93 * k * k * (3 - 2 * k);
    for (const m of g.userData.mats) m.opacity = a;
  }
  if (p.id === 'caveira_flamejante') {
    const br = g.userData.brilho;
    if (br) { const f = .7 + .3 * Math.sin(T * 17) * Math.sin(T * 5.3 + 1); br.material.opacity = .25 + .35 * f; br.scale.set(.45 + .18 * f, .51 + .21 * f, 1); }
    if (!semTela && g.visible) {   // chamas: amarelo no meio, vermelho por fora, e umas brasas soltas
      for (let i = 0; i < 2; i++) ALMAS.emitir({x:p.pos.x + rr(-.06, .06), y:p.pos.y + .13, z:p.pos.z + rr(-.06, .06), vx:rr(-.09, .09), vy:rr(.6, 1.15), vz:rr(-.09, .09),
        vida:rr(.2, .36), s0:rr(.07, .12), s1:.01, c:i ? [2.6, 1.7, .5] : [2.3, .75, .18], a:1});
      if (Math.random() < .14) ALMAS.emitir({x:p.pos.x + rr(-.13, .13), y:p.pos.y + .06, z:p.pos.z + rr(-.13, .13), vx:rr(-.2, .2), vy:rr(.4, .8), vz:rr(-.2, .2),
        vida:rr(.6, 1.1), s0:.035, s1:.008, c:[3, 1.6, .5], a:1});
    }
  }
}
for (const [id, [arq]] of Object.entries(RP_PETS_MESHY)) (async () => {
  try {
    const url = URL_MODELO[arq]; if (!url) return;
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
    const raiz = gltf.scene, partes = []; raiz.updateMatrixWorld(true);
    raiz.traverse(o => { if (!o.isMesh) return;
      const mat = new THREE.MeshLambertMaterial({map:o.material.map || null}); mat.color.setScalar(1.25); MAT_KIT.add(mat);
      partes.push({geo:o.geometry.clone().applyMatrix4(o.matrixWorld), mat}); });
    const box = new THREE.Box3(); for (const p of partes) { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox); }
    if (partes.length) ITKIT['Pet_' + id] = {partes, box};
  } catch (e) { console.warn('[pets] modelo novo indisponível, fica o do kit:', id, e); }
})();
`, 'carregar os pets do Meshy');

// ---- o seu pet: usa o modelo novo assim que ele chega
s = trocar(s, '  if ((petAtual?.id || null) !== id) {\n', '  if ((petAtual?.id || null) !== id || (petAtual && petAtual.meshy !== rpPetMeshy(id))) {\n', 'trocar quando o modelo chega');
s = trocar(s, "    if (id) { const g = malhaItem(ITENS[id].ic, {corvo_vigia:.85, caveira_flamejante:.55, fantasminha:.6}[id]); scene.add(g);\n      petAtual = {id, g, pos:H.pos.clone().add(new THREE.Vector3(.8, 1.4, .6)), dir:0}; }",
  "    if (id) { const g = rpMalhaPet(id); scene.add(g);\n      petAtual = {id, g, pos:H.pos.clone().add(new THREE.Vector3(.8, 1.4, .6)), dir:0, meshy:rpPetMeshy(id)}; }", 'malha do seu pet');

// ---- pet dos outros jogadores
s = trocar(s, "  p.g.visible = H.vivo || p.id === 'fantasminha';\n", "  p.g.visible = H.vivo || p.id === 'fantasminha';\n  rpPetAnimar(p);\n", 'animar o seu pet');
s = trocar(s, 'vm:H.vidaMax, d:H.vivo ? 0 : 1,', 'vm:H.vidaMax, ...(SAVE.pet ? {pt:SAVE.pet} : {}), d:H.vivo ? 0 : 1,', 'pet no estado de rede');
s = trocar(s, '  if (r.nome !== m.nm) { r.nome = m.nm; renderGrupo(); }\n', '  r.petId = typeof m.pt === \'string\' && ITENS[m.pt]?.tipo === \'pet\' ? m.pt : null;   // o pet de quem está aqui\n  if (r.nome !== m.nm) { r.nome = m.nm; renderGrupo(); }\n', 'pet recebido');
s = trocar(s, 'if (r.obj.g.visible !== ver) r.obj.g.visible = ver;', 'if (r.obj.g.visible !== ver) r.obj.g.visible = ver; rpPetRemoto(r, dt, ver);', 'pet remoto segue o dono');
s = trocar(s, 'r.tag.remove();REMOTOS.delete(id);', 'if(r.petG)scene.remove(r.petG.g);r.tag.remove();REMOTOS.delete(id);', 'pet some com o dono');
s = trocar(s, '// ---- montaria: o herói vai em pé sobre ela (surfando), mais rápido; usar uma habilidade desmonta\n', `// pet de outro jogador: o mesmo voo do seu, atrás do herói dele (só o visual; o bônus é de quem tem o pet)
function rpPetRemoto(r, dt, ver) {
  const quer = r.petId || null;
  if ((r.petG?.id || null) !== quer || (r.petG && r.petG.meshy !== rpPetMeshy(r.petG.id))) {
    if (r.petG) scene.remove(r.petG.g);
    r.petG = quer ? {id:quer, g:rpMalhaPet(quer), pos:r.pos.clone().add(new THREE.Vector3(.8, 1.4, .6)), dir:0, meshy:rpPetMeshy(quer)} : null;
    if (r.petG) scene.add(r.petG.g);
  }
  const p = r.petG; if (!p) return;
  p.g.visible = !!ver && (r.vivo || p.id === 'fantasminha');
  if (!p.g.visible) { p.pos.copy(r.pos).setY(1.4); return; }
  const lado = new THREE.Vector3(Math.cos(T * .7 + 1) * .7, 0, Math.sin(T * .7 + 1) * .5);
  const alvo = r.pos.clone().addScaledVector(frente(r.rot), -.6).add(lado); alvo.y = (p.id === 'corvo_vigia' ? 1.75 : 1.45) + .12 * Math.sin(T * 2.4);
  const v = alvo.clone().sub(p.pos); p.pos.lerp(alvo, 1 - Math.exp(-dt * 3.2));
  if (Math.hypot(v.x, v.z) > .05) p.dir += difAng(Math.atan2(v.x, v.z), p.dir) * Math.min(1, dt * 5);
  p.g.position.copy(p.pos); p.g.rotation.set(p.id === 'corvo_vigia' ? Math.sin(T * 14) * .12 : 0, p.dir, p.id === 'fantasminha' ? Math.sin(T * 2) * .15 : 0);
  rpPetAnimar(p);
}
// ---- montaria: o herói vai em pé sobre ela (surfando), mais rápido; usar uma habilidade desmonta
`, 'pet remoto');
// ---- Dev menu: pegar e equipar qualquer pet (a conta de equipe recebe pelo servidor, como os itens do menu)
s = trocar(s, 'function rpInstalarDev(){\n', `// linha "Pets" no Dev menu: um botão por pet (recebe se não tiver e equipa) e "Guardar pet"
function rpDevPets(alvo) {
  if (!alvo || alvo.querySelector('.rp-dev-pets')) return null;
  const linha = document.createElement('div'); linha.className = 'rp-gear-filters rp-dev-pets';
  linha.innerHTML = '<strong>Pets</strong>' + PETS.map(id => \`<button type="button" data-rp-pet="\${id}">\${ITENS[id].nome}</button>\`).join('') + '<button type="button" data-rp-pet="">Guardar pet</button>';
  const marcar = () => { for (const b of linha.querySelectorAll('[data-rp-pet]')) b.classList.toggle('on', (b.dataset.rpPet || null) === (SAVE.pet || null)); };
  linha.addEventListener('click', async e => {
    const b = e.target.closest('[data-rp-pet]'); if (!b || PERFIL_ATUAL === null || !await rpPermitirDev()) return;
    const id = b.dataset.rpPet || null;
    if (id && !SAVE.pets.includes(id)) { if (SRV) SRV.pedir({t:'dev_item', id, n:1}); pegar(id, 1); }
    SAVE.pet = id; rpOtim({t:'pet', tipo:'pet', id}); recalcular(); salvar(true); marcar();
    mensagem(id ? 'Pet: ' + ITENS[id].nome : 'Pet guardado', 1.4);
  });
  alvo.after(linha); marcar();
  return linha;
}
function rpInstalarDev(){
`, 'pets no Dev menu');
{ const i = s.indexOf('function rpInstalarDev(){\n'), f = s.indexOf('\n}\n', i); if (i < 0 || f < 0) throw Error('[pets] fim do rpInstalarDev');
  s = s.slice(0, f) + "\n rpDevPets(document.querySelector('#rpLojaTeste .rp-staff-level'));" + s.slice(f); total++; }
s = trocar(s, 'musica:() => rpMusica,', 'musica:() => rpMusica, devPets:el => rpDevPets(el),', 'testes: linha de pets');
fs.writeFileSync('src/main.js', s);
console.log(`[pets] ${total} trechos`);
