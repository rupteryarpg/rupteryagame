// Palco 3D da seleção de personagem: a praça de Rupterya ao entardecer, montada com as peças do CidadeKit
// (o mesmo estilo polygon do jogo), com um pódio de pedra no meio e o herói escolhido em cima dele.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import PRACA from './praca.json';

const PODIO = new THREE.Vector3(0, 0, 5.2), TOPO_PODIO = .52, ALTURA_HEROI = 1.85;
const LIVRE_EM_VOLTA = 2.3; // nada da praça fica em cima do pódio
const LUZ_DO_POSTE = 2.82;  // altura da lanterna do SM_Prop_Lamp_Post_01 (meta do kit)

function texturaRadial(cor, tamanho = 128) {
  const c = document.createElement('canvas'); c.width = c.height = tamanho;
  const g = c.getContext('2d'), r = tamanho / 2, grad = g.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, cor); grad.addColorStop(.35, cor.replace(/[\d.]+\)$/, '.45)')); grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad; g.fillRect(0, 0, tamanho, tamanho);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function ceu() {
  const mat = new THREE.ShaderMaterial({
    side:THREE.BackSide, depthWrite:false, fog:false,
    uniforms:{topo:{value:new THREE.Color('#4f74b8')}, meio:{value:new THREE.Color('#f1b98a')}, horizonte:{value:new THREE.Color('#ffcf94')}, sol:{value:new THREE.Vector3(-.55, .18, -.82).normalize()}},
    vertexShader:'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:`uniform vec3 topo; uniform vec3 meio; uniform vec3 horizonte; uniform vec3 sol; varying vec3 vDir;
      void main(){ float h = clamp(vDir.y, -0.2, 1.0);
        vec3 c = mix(horizonte, meio, smoothstep(0.0, 0.18, h)); c = mix(c, topo, smoothstep(0.16, 0.75, h));
        float s = max(dot(normalize(vDir), sol), 0.0); c += vec3(1.0, 0.72, 0.42) * (pow(s, 40.0) * 0.9 + pow(s, 6.0) * 0.18);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), mat); m.renderOrder = -1; return m;
}

function podio() {
  const g = new THREE.Group(); g.position.copy(PODIO);
  const pedra = new THREE.MeshStandardMaterial({color:'#8e887a', roughness:.92, flatShading:true});
  const clara = new THREE.MeshStandardMaterial({color:'#b9b19c', roughness:.88, flatShading:true});
  const ouro = new THREE.MeshBasicMaterial({color:new THREE.Color('#ffcf6a').multiplyScalar(1.6), toneMapped:false});
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.52, .34, 12), pedra); base.position.y = .17;
  const degrau = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.22, .18, 12), clara); degrau.position.y = .43;
  for (const m of [base, degrau]) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
  const anel = new THREE.Mesh(new THREE.TorusGeometry(1.25, .035, 6, 60), ouro); anel.rotation.x = Math.PI / 2; anel.position.y = .345; g.add(anel);
  const runa = new THREE.Mesh(new THREE.RingGeometry(.86, .93, 60), new THREE.MeshBasicMaterial({color:new THREE.Color('#ffd98a').multiplyScalar(1.5), toneMapped:false, transparent:true, opacity:.85}));
  runa.rotation.x = -Math.PI / 2; runa.position.y = TOPO_PODIO + .006; g.add(runa);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, b = new THREE.Mesh(new THREE.BoxGeometry(.1, .05, .025), ouro);
    b.position.set(Math.sin(a) * 1.18, .43, Math.cos(a) * 1.18); b.rotation.y = a; g.add(b);
  }
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({map:texturaRadial('rgba(255,214,140,.9)'), transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, toneMapped:false}));
  halo.rotation.x = -Math.PI / 2; halo.position.y = TOPO_PODIO + .01; g.add(halo);
  // fiapos de luz subindo em volta do pódio
  const N = 46, pos = new Float32Array(N * 3), fase = new Float32Array(N);
  for (let i = 0; i < N; i++) { fase[i] = Math.random(); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pontos = new THREE.Points(geo, new THREE.PointsMaterial({map:texturaRadial('rgba(255,226,160,1)', 64), size:.13, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, toneMapped:false}));
  g.add(pontos);
  const ang = Array.from({length:N}, () => Math.random() * Math.PI * 2), raio = Array.from({length:N}, () => .55 + Math.random() * .75);
  g.userData.animar = (t, impulso) => {
    for (let i = 0; i < N; i++) {
      const f = (fase[i] + t * (.12 + (i % 5) * .02)) % 1, a = ang[i] + t * .25;
      pos[i * 3] = Math.sin(a) * raio[i] * (1 - f * .3); pos[i * 3 + 1] = TOPO_PODIO + f * (2.3 + impulso); pos[i * 3 + 2] = Math.cos(a) * raio[i] * (1 - f * .3);
    }
    geo.attributes.position.needsUpdate = true;
    pontos.material.opacity = .55 + impulso * .4; runa.material.opacity = .7 + Math.sin(t * 2.2) * .15 + impulso * .2;
  };
  return g;
}

function montarPraca(kit) {
  const grupo = new THREE.Group(), raiz = kit.scene; raiz.updateMatrixWorld(true);
  const pecas = {};
  for (const no of raiz.children) {
    const partes = [];
    no.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) partes.push({geo:o.geometry.clone().applyMatrix4(o.matrixWorld), mat:o.material}); });
    pecas[no.name] = partes;
  }
  const longe = e => Math.hypot(e.x - PODIO.x, e.z - PODIO.z) > LIVRE_EM_VOLTA;
  const grupos = {};
  for (const t of PRACA.tiles) (grupos[t.p] ||= []).push(t);
  for (const it of PRACA.itens) if (longe(it)) (grupos[it.p] ||= []).push(it);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  const postes = [];
  for (const [p, lista] of Object.entries(grupos)) {
    for (const parte of pecas[p] || []) {
      const im = new THREE.InstancedMesh(parte.geo, parte.mat, lista.length);
      lista.forEach((e, i) => { Q.setFromAxisAngle(Y, e.r || 0); P.set(e.x, e.y || 0, e.z); S.setScalar(e.s || 1); M.compose(P, Q, S); im.setMatrixAt(i, M); });
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
      im.receiveShadow = true; im.castShadow = !/Cobble|Dirt|Grass/.test(p);
      grupo.add(im);
    }
    if (p === 'SM_Prop_Lamp_Post_01') postes.push(...lista);
  }
  // só os postes da frente acendem (luz pontual custa caro em celular)
  for (const e of postes.filter(e => e.z > -1)) {
    const l = new THREE.PointLight('#ffcf7a', 7, 7.5, 2); l.position.set(e.x, LUZ_DO_POSTE, e.z); grupo.add(l);
  }
  return grupo;
}

/** Cria o palco no canvas. getModelo(nome) devolve {scene, clips} (o mesmo carregador do jogo). */
export function criarPalcoPraca(canvas, {getModelo}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'});
  } catch (erro) { console.warn('Seleção sem 3D:', erro); return null; }
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#f0b98c', 20, 62);
  scene.add(ceu());
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(220, 220).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({color:'#4a6332'}));
  chao.position.y = -.04; chao.receiveShadow = true; scene.add(chao);
  scene.add(new THREE.HemisphereLight('#c9dcff', '#7b5f40', 1.25));
  const sol = new THREE.DirectionalLight('#ffd09a', 3.1); sol.position.set(-16, 13, -9); sol.target.position.copy(PODIO);
  sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -.0006; sol.shadow.normalBias = .03;
  Object.assign(sol.shadow.camera, {left:-17, right:17, top:17, bottom:-17, near:1, far:60});
  scene.add(sol, sol.target);
  const frente = new THREE.DirectionalLight('#ffe9cf', 1.25); frente.position.set(5, 6, 16); frente.target.position.copy(PODIO); scene.add(frente, frente.target);
  const contorno = new THREE.DirectionalLight('#9fc4ff', 1.4); contorno.position.set(6, 5, -6); contorno.target.position.copy(PODIO); scene.add(contorno, contorno.target);
  const palco = podio(); scene.add(palco);
  const camera = new THREE.PerspectiveCamera(34, 1, .1, 200);
  const alvoCam = new THREE.Vector3();

  let heroi = null, mixer = null, nomeAtual = '', pedido = 0, giro = .18, giroVel = 0, entrada = 1, impulso = 0, t = 0, largura = 0, altura = 0, retrato = false;
  const cenario = getModelo('CidadeKit').then(kit => { if (kit?.scene) scene.add(montarPraca(kit)); }).catch(e => console.warn('Praça da seleção sem cenário:', e));

  function ajustar() {
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
    if (w === largura && h === altura) return;
    largura = w; altura = h; renderer.setSize(w, h, false);
    camera.aspect = w / h; retrato = w / h < 1.05;
    // tela deitada: herói no meio, entre a lista e o painel; tela em pé: herói na parte de cima, acima da lista
    if (retrato) { camera.fov = 38; camera.position.set(0, 2.05, 12.2); alvoCam.set(0, 1.12, 5.2); }
    else { camera.fov = 30; camera.position.set(0, 2.45, 14.6); alvoCam.set(0, 1.1, 5.2); }
    camera.lookAt(alvoCam); camera.updateProjectionMatrix();
  }
  async function mostrar(nome) {
    if (nome === nomeAtual && heroi) return;
    const meu = ++pedido; nomeAtual = nome;
    let asset; try { asset = await getModelo(nome); } catch (e) { console.warn('Modelo da seleção:', nome, e); return; }
    if (meu !== pedido || !asset?.scene) return;
    if (heroi) { mixer?.stopAllAction(); mixer?.uncacheRoot(heroi); palco.remove(heroi); }
    const obj = SkeletonUtils.clone(asset.scene);
    obj.updateMatrixWorld(true);
    const caixa = new THREE.Box3().setFromObject(obj), tam = new THREE.Vector3(), centro = new THREE.Vector3();
    caixa.getSize(tam); caixa.getCenter(centro);
    const k = ALTURA_HEROI / Math.max(.5, tam.y);
    const corpo = new THREE.Group(); obj.scale.setScalar(k); obj.position.set(-centro.x * k, -caixa.min.y * k, -centro.z * k);
    obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    corpo.add(obj); corpo.position.y = TOPO_PODIO; corpo.rotation.y = giro; palco.add(corpo);
    heroi = corpo; mixer = null;
    const idle = asset.clips?.find(c => /idle/i.test(c.name));
    if (idle) { mixer = new THREE.AnimationMixer(obj); mixer.clipAction(idle).play(); }
    entrada = 0; impulso = 1;
  }
  function quadro(dt) {
    ajustar(); t += dt;
    giro += giroVel * dt; giroVel *= Math.pow(.04, dt);
    if (heroi) {
      heroi.rotation.y = giro;
      entrada = Math.min(1, entrada + dt * 4); const e = 1 - Math.pow(1 - entrada, 3);
      heroi.scale.setScalar(.86 + .14 * e); heroi.position.y = TOPO_PODIO + (1 - e) * .25;
    }
    impulso = Math.max(0, impulso - dt * 1.4);
    palco.userData.animar(t, impulso);
    mixer?.update(dt);
    // respiro leve da câmera
    const b = Math.sin(t * .35) * .08;
    camera.position.x = b; camera.lookAt(alvoCam);
    renderer.render(scene, camera);
  }
  return {
    cenario, mostrar, quadro, ajustar,
    girar(dx) { giroVel = 0; giro += dx * .012; },
    soltar(vx) { giroVel = Math.max(-6, Math.min(6, vx * .012)); },
    renderer,
  };
}
