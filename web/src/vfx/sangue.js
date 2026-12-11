// Sangue sem brilho: poça vermelho-escura que se espalha no chão (com respingos em volta) e gotas que voam.
// Usado quando o Necromante e o Vampiro surgem, no lugar do círculo e da coluna de luz.
export function criarSangue(THREE, cena, FX) {
  const poças = [];
  const mat = new THREE.MeshBasicMaterial({color:'#3e0408', transparent:true, depthWrite:false});
  const matBorda = new THREE.MeshBasicMaterial({color:'#6a0a10', transparent:true, depthWrite:false});
  function forma(raio, n, irregular) {
    const pts = [];
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2, r = raio * (1 - irregular / 2 + Math.random() * irregular);
      pts.push(new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r));
    }
    return new THREE.ShapeGeometry(new THREE.Shape(pts)).rotateX(-Math.PI / 2);
  }
  function jorrar(p, tam = 1) {
    const g = new THREE.Group(); g.position.set(p.x, .045, p.z); g.rotation.y = Math.random() * 6.28;
    const borda = new THREE.Mesh(forma(1.05 * tam, 22, .35), matBorda.clone()); borda.renderOrder = 2;
    const miolo = new THREE.Mesh(forma(.85 * tam, 18, .3), mat.clone()); miolo.position.y = .004; miolo.renderOrder = 2;
    g.add(borda, miolo);
    for (let k = 0; k < 7; k++) { // respingos em volta
      const a = Math.random() * 6.28, d = (1.1 + Math.random() * .9) * tam;
      const r = new THREE.Mesh(forma((.08 + Math.random() * .14) * tam, 9, .5), mat.clone());
      r.position.set(Math.cos(a) * d, .002, Math.sin(a) * d); r.renderOrder = 2; g.add(r);
    }
    g.scale.setScalar(.15); cena.add(g);
    poças.push({g, t:0});
    FX.detritos(p, 14, 'sangue', 1.05);
    FX.poeira(p, 7, .45, 'sangueNevoa', .7);
  }
  function atualizar(dt) {
    for (let i = poças.length - 1; i >= 0; i--) {
      const q = poças[i]; q.t += dt;
      const cresce = Math.min(1, q.t / .55), some = q.t > 6 ? Math.max(0, 1 - (q.t - 6) / 2) : 1;
      q.g.scale.setScalar(.15 + .85 * (1 - (1 - cresce) ** 3));
      q.g.traverse(o => { if (o.material) o.material.opacity = .92 * some; });
      if (q.t > 8) { cena.remove(q.g); q.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); poças.splice(i, 1); }
    }
  }
  return {jorrar, atualizar};
}
