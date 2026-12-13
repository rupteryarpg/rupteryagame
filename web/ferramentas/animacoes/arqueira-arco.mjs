// Refaz as animações de tiro da Arqueira (Aim, Basic, Shoot, Leque, Chuva) do jeito de um arqueiro de verdade:
// corpo de lado para o alvo, braço do arco esticado na direção da flecha, cabeça virada para onde a flecha vai,
// a mão de trás puxa a corda até o queixo, solta, vai buscar outra flecha na aljava das costas (por cima do ombro
// direito), encaixa na corda junto do arco e puxa de novo. O arco fica sempre em pé e no alto entre um tiro e outro.
//
// Roda no navegador com three.js (ferramentas/animacoes/visor.html): gerarClipes(THREE, gltf) devolve os clipes
// novos; depois gravar-arqueira.mjs (Node) troca esses clipes dentro de src/modelos/Arqueira.glb.
// O modelo olha para +Z (o jogo vira o personagem para o alvo), então a flecha sai para +Z.
// Os clipes de cima (Aim, Basic, Shoot) tocam por cima das pernas de Idle/Walk/Run: são feitos com o quadril reto, e o
// jogo desfaz o giro do quadril dessas pernas para a mira não entortar (rpAprumarArqueira).

export const TEMPOS = {   // instantes que o jogo usa (src/dados/meta.json): soltar, pegar na aljava, encaixar
  Aim:{dur:1.6},
  Basic:{dur:.8, solta:.24, pega:.54, encaixa:.64},
  Shoot:{dur:.8, solta:.22, pega:.52, encaixa:.62},
  Leque:{dur:.8, solta:.34, pega:.64, encaixa:.74, cant:.35},
  Chuva:{dur:1.0, solta:.42, pega:.72, encaixa:.82, sobe:1.05},
};
const FPS = 30;
const CIMA = ['Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand'];

export function gerarClipes(THREE, gltf, opcoes = {}) {
  const {Vector3:V3, Quaternion:Q, Matrix4:M4} = THREE;
  const GIRO = opcoes.giro ?? -Math.PI / 2;        // tronco de lado: ombro esquerdo para o alvo
  const OLHAR = opcoes.olhar ?? Math.PI / 2 * .96;  // cabeça volta para o alvo
  const raiz = gltf.scene, no = {};
  raiz.traverse(o => { no[o.name] = o; });
  const bind = {};
  for (const n of [...CIMA, 'Hips', 'Corda', 'Arco']) bind[n] = {q:no[n].quaternion.clone(), p:no[n].position.clone()};
  const qArcoLocal = bind.Arco.q.clone(), pArcoLocal = bind.Arco.p.clone();
  const BRACO = [no.LeftForeArm.position.length(), no.LeftHand.position.length()];   // braço e antebraço
  const cordaRepouso = bind.Corda.p.clone();
  const UP = new V3(0, 1, 0), FRENTE = new V3(0, 0, 1);
  const qy = a => new Q().setFromAxisAngle(UP, a), qx = a => new Q().setFromAxisAngle(new V3(1, 0, 0), a), qz = a => new Q().setFromAxisAngle(new V3(0, 0, 1), a);
  const wpos = o => o.getWorldPosition(new V3()), wq = o => o.getWorldQuaternion(new Q());
  const atualizar = () => raiz.updateMatrixWorld(true);
  // gira o osso para que, no mundo, tenha a rotação qMundo
  function porNoMundo(osso, qMundo) {
    osso.parent.updateWorldMatrix(true, false);
    osso.quaternion.copy(wq(osso.parent).invert().multiply(qMundo)); osso.updateMatrixWorld(true);
  }
  const quatBase = (x, y, z) => new Q().setFromRotationMatrix(new M4().makeBasis(x, y, z));
  // IK de dois ossos: ombro -> cotovelo -> punho, com o cotovelo puxado para "polo"
  function ik(lado, alvo, polo) {
    const A = no[lado + 'Arm'], B = no[lado + 'ForeArm'], C = no[lado + 'Hand'];
    const [a, b] = BRACO, S = wpos(A);
    const v = alvo.clone().sub(S); let d = v.length(); const dir = v.normalize();
    d = Math.min(Math.max(d, Math.abs(a - b) + 1e-3), a + b - 1e-3);
    const ao = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - ao * ao));
    const p = polo.clone().sub(dir.clone().multiplyScalar(polo.dot(dir))).normalize();
    const E = S.clone().addScaledVector(dir, ao).addScaledVector(p, h);
    const dU = E.clone().sub(S).normalize(), dF = S.clone().addScaledVector(dir, d).sub(E).normalize();
    // eixo da dobra do cotovelo = eixo Z local dos ossos do braço (no T-pose aponta para cima nos dois lados)
    let n = lado === 'Left' ? dF.clone().cross(dU) : dU.clone().cross(dF);
    if (n.lengthSq() < 1e-8) n = UP.clone(); n.normalize();
    const base = (y, z) => { const x = new V3().crossVectors(y, z).normalize(); return quatBase(x, y, new V3().crossVectors(x, y)); };
    porNoMundo(A, base(dU, n)); porNoMundo(B, base(dF, n));
    return C;
  }
  // ---- uma pose: tronco, cabeça, arco na mão esquerda apontado em "D", mão direita com os dedos em "G"
  function posar(f) {
    for (const n of CIMA) no[n].quaternion.copy(bind[n].q);
    no.Hips.quaternion.copy(f.quadril || bind.Hips.q); no.Hips.position.copy(f.quadrilP || bind.Hips.p);
    const g = f.giro ?? GIRO, inc = f.inclina || 0;
    no.Spine.quaternion.copy(bind.Spine.q).multiply(qy(g * .3)).multiply(qx(inc * .4));
    no.Spine1.quaternion.copy(bind.Spine1.q).multiply(qy(g * .35)).multiply(qx(inc * .3));
    no.Spine2.quaternion.copy(bind.Spine2.q).multiply(qy(g * .35)).multiply(qx(inc * .3));
    const c = f.olhar ?? OLHAR;
    no.Neck.quaternion.copy(bind.Neck.q).multiply(qy(c * .45)).multiply(qx(.05 + (f.olharCima || 0) * .4));
    no.Head.quaternion.copy(bind.Head.q).multiply(qy(c * .55)).multiply(qx(.1 + (f.olharCima || 0) * .6)).multiply(qz(-.08));
    atualizar();
    const D = f.D.clone().normalize(), cab = wpos(no.Head);
    // ponto de ancoragem: canto direito do queixo (o rosto olha para +Z; a direita dela é -X)
    const lat = new V3().crossVectors(UP, D).normalize();            // para a esquerda dela
    const N = cab.clone().addScaledVector(lat, -.055).addScaledVector(UP, -.085).addScaledVector(D, .05);
    // arco: x local aponta da madeira para a corda (-D), y local ao longo da madeira (para cima, inclinado pelo "cant")
    const xA = D.clone().negate(), yA0 = UP.clone().applyAxisAngle(D, f.cant || 0);
    const yA = yA0.sub(xA.clone().multiplyScalar(yA0.dot(xA))).normalize(), zA = new V3().crossVectors(xA, yA);
    const qArco = quatBase(xA, yA, zA), qMao = qArco.clone().multiply(qArcoLocal.clone().invert());
    // o apoio da flecha fica na linha da flecha; afasta até o braço esquerdo ficar quase esticado (uns 96%)
    const ombro = wpos(no.LeftArm), alcance = (BRACO[0] + BRACO[1]) * (f.esticado ?? .96);
    const maoEm = L => { const apoio = N.clone().addScaledVector(D, L); const arco = apoio.addScaledVector(yA, -.06); return arco.sub(pArcoLocal.clone().applyQuaternion(qMao)); };
    let lo = .3, hi = 1.0;
    for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (maoEm(m).distanceTo(ombro) > alcance) hi = m; else lo = m; }
    const L = lo, empurra = f.empurra || 0;   // L: quanto a corda vai atrás (puxada)
    const maoE = maoEm(L).addScaledVector(D, empurra);
    const poloE = lat.clone().multiplyScalar(.35).add(new V3(0, -1, 0)).normalize();   // cotovelo do arco: para baixo e para fora
    porNoMundo(ik('Left', maoE, poloE), qMao.clone().multiply(new Q().setFromAxisAngle(new V3(0, 0, 1), f.coice || 0)));
    atualizar();
    const arcoW = no.Arco.matrixWorld.clone(), arcoInv = arcoW.clone().invert();
    const cordaRepousoW = cordaRepouso.clone().applyMatrix4(arcoW);
    // mão direita: dedos em G (o punho fica um pouco atrás dos dedos)
    const alvoMao = f.G({N, D, lat, cab, ombroD:wpos(no.RightArm), peito:wpos(no.Spine2), corda:cordaRepousoW, L});
    const G = alvoMao.G || alvoMao, tras = (alvoMao.mao || D).clone().normalize();
    const punho = G.clone().addScaledVector(tras, -.07).addScaledVector(UP, -.015);
    const poloD = f.poloD || new V3(0, .35, 0).addScaledVector(D, -1).addScaledVector(lat, -.3).normalize();   // cotovelo alto e para trás
    const C = ik('Right', punho, poloD);
    const qFore = wq(no.RightForeArm), dirMao = G.clone().sub(punho).normalize();
    const zF = new V3(0, 0, 1).applyQuaternion(qFore), xM = new V3().crossVectors(dirMao, zF).normalize();
    porNoMundo(C, quatBase(xM, dirMao, new V3().crossVectors(xM, dirMao)));
    atualizar();
    // corda: puxada (segue os dedos) ou em repouso
    const corda = f.puxada ? G.clone().applyMatrix4(arcoInv) : cordaRepouso.clone();
    const out = {corda};
    for (const n of CIMA) out[n] = no[n].quaternion.clone();
    out.Hips = no.Hips.quaternion.clone();
    return out;
  }
  // ---- caminho da mão direita durante o ciclo: puxada -> solta -> ombro -> aljava -> encaixa no arco -> puxa
  const suave = x => x * x * (3 - 2 * x), entre = (a, b, t) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  function curva(pts, u) {   // Catmull-Rom pelos pontos
    const n = pts.length - 1, s = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(s), t = s - i;
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
    const t2 = t * t, t3 = t2 * t;
    return new V3().addScaledVector(p1, 2).addScaledVector(p2.clone().sub(p0), t).addScaledVector(p0.clone().multiplyScalar(2).sub(p1.clone().multiplyScalar(5)).add(p2.clone().multiplyScalar(4)).sub(p3), t2)
      .addScaledVector(p1.clone().multiplyScalar(3).sub(p0).sub(p2.clone().multiplyScalar(3)).add(p3), t3).multiplyScalar(.5);
  }
  const giroTronco = (v, g = GIRO) => v.clone().applyAxisAngle(UP, g);
  function pontos(c) {
    const solto = c.N.clone().addScaledVector(c.D, -.11).addScaledVector(c.lat, -.06).addScaledVector(UP, .02);
    const aoLado = c.cab.clone().addScaledVector(c.lat, -.16).addScaledVector(UP, .1).addScaledVector(c.D, -.12);
    // aljava nas costas, por cima do ombro direito (no corpo de frente seria direita-atrás-acima do peito)
    const aljava = c.peito.clone().add(giroTronco(new V3(-.13, .41, -.17)));   // as penas das flechas (medido no modelo)
    const dentro = aljava.clone().addScaledVector(UP, -.045);
    const frenteOmbro = c.ombroD.clone().addScaledVector(c.D, .22).addScaledVector(UP, .06).addScaledVector(c.lat, .04);
    const encaixe = c.corda.clone().addScaledVector(UP, .045);   // a mão leva a flecha até a corda, junto do arco
    const paraAljava = aljava.clone().sub(c.ombroD).normalize();   // a mão entra por cima, apontando para a aljava
    return {solto, aoLado, aljava, dentro, frenteOmbro, encaixe, paraAljava};
  }
  function ciclo(T, t, c) {   // onde estão os dedos e se a corda está puxada
    const P = pontos(c);
    const dir = k => c.D.clone().lerp(P.paraAljava, k).normalize();
    if (T.solta === undefined || t <= T.solta) return {G:c.N.clone().addScaledVector(c.D, -.004 * suave(entre(0, T.solta || 1, t))), mao:c.D};
    if (t < T.solta + .06) return {G:c.N.clone().lerp(P.solto, suave(entre(T.solta, T.solta + .06, t))), mao:c.D};
    const ida0 = T.solta + .06, ida1 = T.pega - .05;
    if (t < ida1) { const u = suave(entre(ida0, ida1, t)); return {G:curva([P.solto, P.aoLado, P.aljava], u), mao:dir(u)}; }
    if (t < T.pega + .03) return {G:P.aljava.clone().lerp(P.dentro, Math.sin(Math.PI * entre(ida1, T.pega + .03, t))), mao:P.paraAljava};
    if (t < T.encaixa) { const u = suave(entre(T.pega + .03, T.encaixa, t)); return {G:curva([P.aljava, P.aoLado, P.frenteOmbro, P.encaixe], u), mao:dir(1 - u)}; }
    return {G:P.encaixe.clone().lerp(c.N, suave(entre(T.encaixa, T.dur, t))), mao:c.D};
  }
  // tira do quadril o giro em volta do eixo vertical (fica só a inclinação)
  function semGiro(q) { const z = FRENTE.clone().applyQuaternion(q); return qy(-Math.atan2(z.x, z.z)).multiply(q); }
  // ---- monta cada clipe quadro a quadro
  function clipe(nome, quadro) {
    const T = TEMPOS[nome], orig = gltf.animations.find(a => a.name === nome);
    const n = Math.round(T.dur * FPS) + 1, tempos = new Float32Array(n), vals = {}, cordaV = new Float32Array(n * 3);
    for (const b of [...CIMA, 'Hips']) vals[b] = new Float32Array(n * 4);
    const mixer = new THREE.AnimationMixer(raiz), acao = orig ? mixer.clipAction(orig) : null;
    for (let i = 0; i < n; i++) {
      const t = Math.min(T.dur, i / FPS); tempos[i] = t;
      let quadril = null, quadrilP = null;
      if (quadro.corpoTodo && acao) { acao.reset().play(); mixer.setTime(Math.min(t, orig.duration - 1e-4)); quadril = no.Hips.quaternion.clone(); quadrilP = no.Hips.position.clone(); acao.stop(); }
      const pose = posar({...quadro.pose(t, T), quadril, quadrilP});
      for (const b of [...CIMA, 'Hips']) pose[b].toArray(vals[b], i * 4);
      pose.corda.toArray(cordaV, i * 3);
    }
    const tracks = [];
    // pernas e quadril: do clipe antigo (nos clipes de cima o jogo usa as pernas de Idle/Walk/Run)
    if (orig) for (const tr of orig.tracks) {
      const b = tr.name.split('.')[0]; if (CIMA.includes(b) || b === 'Corda') continue;
      const c = tr.clone();
      if (!quadro.corpoTodo && tr.name === 'Hips.quaternion') {   // sem o giro do quadril (como o jogo faz com as pernas de baixo)
        const q = new Q();
        for (let k = 0; k < c.values.length; k += 4) { q.fromArray(c.values, k); semGiro(q).toArray(c.values, k); }
      }
      tracks.push(c);
    }
    for (const b of CIMA) tracks.push(new THREE.QuaternionKeyframeTrack(b + '.quaternion', tempos, vals[b]));
    tracks.push(new THREE.VectorKeyframeTrack('Corda.position', tempos, cordaV));
    return new THREE.AnimationClip(nome, T.dur, tracks);
  }
  const reto = FRENTE.clone();
  // "puxada" depende só do tempo: calcula sem os pontos
  const puxadaEm = (T, t) => T.solta === undefined || t <= T.solta || t >= T.encaixa;
  const fazer = (nome, extra = () => ({})) => clipe(nome, {corpoTodo:nome === 'Leque' || nome === 'Chuva', pose:(t, T) => {
    const e = extra(t, T);
    return {D:e.D || reto, cant:T.cant ?? .06, inclina:e.inclina, olharCima:e.olharCima,
      empurra:T.solta !== undefined && t > T.solta && t < T.solta + .2 ? .025 * Math.sin(Math.PI * entre(T.solta, T.solta + .2, t)) : 0,
      coice:T.solta !== undefined && t > T.solta && t < T.solta + .25 ? -.12 * Math.sin(Math.PI * entre(T.solta, T.solta + .25, t)) : 0,
      G:c => e.G ? e.G(c) : ciclo(T, t, c), puxada:puxadaEm(T, t)};
  }});
  const clipes = {
    Aim:fazer('Aim', (t, T) => { const r = Math.sin(2 * Math.PI * t / T.dur); return {G:c => c.N.clone().addScaledVector(UP, .003 * r)}; }),
    Basic:fazer('Basic'),
    Shoot:fazer('Shoot'),
    Leque:fazer('Leque'),
    Chuva:fazer('Chuva', (t, T) => {   // mira para o céu: sobe até 60°, solta, e volta reta enquanto busca outra flecha
      const s = suave(entre(0, .32, t)) * (1 - suave(entre(T.solta + .12, T.encaixa, t))), ang = T.sobe * s;
      return {D:new V3(0, Math.sin(ang), Math.cos(ang)), inclina:-.32 * s, olharCima:-.35 * s};
    }),
  };
  return clipes;
}
