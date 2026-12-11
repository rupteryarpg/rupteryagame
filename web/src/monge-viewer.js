import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import '@fontsource/grenze-gotisch/latin-600.css';
import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-800.css';
import PAL from './dados/paletas.json';
import './monge-viewer.css';

// This is the same compressed asset and palette that main.js loads for Monge.
// Vite fingerprints the URL again whenever the game model is regenerated.
const MODEL_URL = new URL('./modelos/Monge.glb', import.meta.url).href;
const $ = selector => document.querySelector(selector);
const canvas = $('#model-canvas');
const stage = $('#viewer');
const status = $('#loading-state');
const fields = $('#viewer-controls');
const animationSelect = $('#animation-select');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const background = new THREE.Color('#0e1524');
const homeDirection = new THREE.Vector3(.72, .28, 1.35).normalize();
const clipOrder = ['Idle', 'Walk', 'Run', 'Palm1', 'Palm2', 'Palm3', 'Flurry', 'Leap', 'Golden', 'Basic1', 'Basic2', 'Hit', 'Die'];
const clipLabels = {
  Idle: 'Repouso', Walk: 'Caminhada', Run: 'Corrida',
  Palm1: 'Golpe de palma 1', Palm2: 'Golpe de palma 2', Palm3: 'Golpe de palma 3',
  Flurry: 'Rajada de golpes', Leap: 'Salto', Golden: 'Corpo dourado',
  Basic1: 'Ataque básico 1', Basic2: 'Ataque básico 2', Hit: 'Impacto recebido', Die: 'Queda',
};

let renderer, scene, camera, controls, mixer, model, action;
let currentBounds, idleBounds, modelHeight = 1.8;
let paused = reducedMotion;
let failed = false;
const boundsByClip = new Map();
const clock = new THREE.Clock();

function showError(title, description, error) {
  failed = true;
  renderer?.setAnimationLoop(null);
  fields.disabled = true;
  stage.setAttribute('aria-busy', 'false');
  status.hidden = false;
  status.setAttribute('role', 'alert');
  $('#loading-spinner').hidden = true;
  $('#loading-title').textContent = title;
  $('#loading-description').textContent = description;
  $('#retry-button').hidden = false;
  if (error) console.error('[Monge 3D]', error);
}

$('#retry-button').addEventListener('click', () => window.location.reload());

function initializeRenderer() {
  try {
    renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
  } catch (error) {
    showError('A visualização 3D não está disponível',
      'Este navegador não conseguiu ativar o WebGL. Tente atualizar a página ou abrir em um navegador com aceleração gráfica habilitada.', error);
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene();
  scene.background = background;
  camera = new THREE.PerspectiveCamera(38, 1, .01, 100);
  camera.position.set(1.5, 1.4, 3);
  controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = .075;
  controls.enablePan = false;
  controls.rotateSpeed = .7;
  controls.zoomSpeed = .8;
  controls.autoRotateSpeed = .65;
  controls.minPolarAngle = .12;
  controls.maxPolarAngle = Math.PI * .49;
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    showError('A visualização 3D foi interrompida',
      'A conexão com a placa gráfica foi perdida. Tente carregar a página novamente.');
  });
  return true;
}

function addStudio() {
  const h = modelHeight;
  scene.fog = new THREE.Fog(background, h * 4, h * 12);
  scene.add(new THREE.HemisphereLight('#f4f1eb', '#525a68', .9));

  const key = new THREE.DirectionalLight('#fff4e5', 1.8);
  key.position.set(h * 1.8, h * 2.8, h * 2.4);
  key.target.position.set(0, h * .55, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -.0002;
  key.shadow.normalBias = .012;
  Object.assign(key.shadow.camera, {left: -h * 2, right: h * 2, top: h * 2, bottom: -h * 2, near: .1, far: h * 10});
  scene.add(key, key.target);

  const fill = new THREE.DirectionalLight('#dce8ff', .75);
  fill.position.set(-h * 2, h * 1.1, h * 1.2);
  scene.add(fill);
  const rim = new THREE.DirectionalLight('#ffffff', 1.25);
  rim.position.set(-h, h * 2.2, -h * 1.8);
  scene.add(rim);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(h * 80, h * 80),
    new THREE.MeshStandardMaterial({color: '#252e3b', roughness: 1, metalness: 0}));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = idleBounds.min.y - .012;
  floor.receiveShadow = true;
  scene.add(floor);
}

function frameCamera(keepAngle = false) {
  if (!currentBounds) return;
  const direction = keepAngle ? camera.position.clone().sub(controls.target).normalize() : homeDirection;
  const size = currentBounds.getSize(new THREE.Vector3());
  const center = currentBounds.getCenter(new THREE.Vector3());
  const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const width = Math.hypot(size.x, size.z);
  const distance = Math.max(size.y / (2 * tangent), width / (2 * tangent * camera.aspect)) * 1.16 + size.z * .25;
  controls.target.copy(center);
  controls.minDistance = modelHeight * .55;
  controls.maxDistance = Math.max(modelHeight * 5, distance * 1.5);
  camera.position.copy(center).addScaledVector(direction, distance);
  camera.near = .01;
  camera.far = Math.max(100, distance * 10);
  camera.updateProjectionMatrix();
  controls.update();
}

function resize() {
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  renderer.setSize(width, height, false);
  camera.aspect = width / Math.max(height, 1);
  camera.updateProjectionMatrix();
  frameCamera(true);
}

function updatePauseButton() {
  $('#pause-label').textContent = paused ? 'Retomar' : 'Pausar';
  $('#pause-button').setAttribute('aria-label', paused ? 'Retomar animação' : 'Pausar animação');
  $('#pause-icon path').setAttribute('d', paused ? 'm8 5 11 7-11 7Z' : 'M8 5v14M16 5v14');
}

function playClip(clip, reframe = true) {
  mixer.stopAllAction();
  action = mixer.clipAction(clip);
  action.reset().setLoop(THREE.LoopRepeat, Infinity).play();
  // Bound the animated mesh, including the leap, so a selected clip stays in
  // frame. Idle remains part of the bounds when a character crouches or falls.
  if (!boundsByClip.has(clip.name)) {
    const bounds = idleBounds?.clone() || new THREE.Box3();
    for (let i = 0; i < 24; i++) {
      action.time = clip.duration * i / 24;
      mixer.update(0);
      model.updateMatrixWorld(true);
      bounds.union(new THREE.Box3().setFromObject(model, true));
    }
    boundsByClip.set(clip.name, bounds);
  }
  action.reset().play();
  mixer.update(0);
  currentBounds = boundsByClip.get(clip.name).clone();
  $('#animation-badge').textContent = clip.name;
  animationSelect.value = clip.name;
  if (reframe) frameCamera(true);
  updatePauseButton();
}

async function loadModel() {
  const [gltf, texture] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(MODEL_URL),
    PAL.Monge ? new THREE.TextureLoader().loadAsync(PAL.Monge) : Promise.resolve(null),
  ]);
  if (failed) return;

  // Match main.js: a GLB with palette UVs receives its game texture here; the Monge made in Meshy brings its own
  // texture inside the GLB and no normals (flat faces in the shader).
  let material = null;
  if (texture) {
    texture.flipY = false;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = texture.minFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    texture.needsUpdate = true;
    material = new THREE.MeshStandardMaterial({map: texture, roughness: .85, metalness: 0});
  }
  model = gltf.scene;
  model.traverse(object => {
    if (!object.isMesh) return;
    if (!material) {
      if (!object.material.map) throw new Error('A textura do Monge não foi encontrada.');
      material = new THREE.MeshStandardMaterial({map: object.material.map, roughness: .85, metalness: 0, flatShading: true});
    }
    object.material = material;
    object.frustumCulled = false;
    object.castShadow = true;
    object.receiveShadow = true;
  });
  scene.add(model);
  mixer = new THREE.AnimationMixer(model);
  const clips = [...gltf.animations].sort((a, b) => {
    const indexA = clipOrder.indexOf(a.name), indexB = clipOrder.indexOf(b.name);
    return (indexA < 0 ? 100 : indexA) - (indexB < 0 ? 100 : indexB) || a.name.localeCompare(b.name);
  });
  const idle = clips.find(clip => clip.name === 'Idle');
  if (!idle) throw new Error('O arquivo do Monge não contém a animação Idle.');
  mixer.clipAction(idle).play();
  mixer.update(0);
  model.updateMatrixWorld(true);
  idleBounds = new THREE.Box3().setFromObject(model, true);
  const center = idleBounds.getCenter(new THREE.Vector3());
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.updateMatrixWorld(true);
  idleBounds.setFromObject(model, true);
  modelHeight = idleBounds.getSize(new THREE.Vector3()).y;
  addStudio();

  animationSelect.replaceChildren(...clips.map(clip => {
    const option = document.createElement('option');
    option.value = clip.name;
    option.textContent = clipLabels[clip.name] ? `${clipLabels[clip.name]} · ${clip.name}` : clip.name;
    return option;
  }));
  playClip(idle, false);
  resize();
  frameCamera();
  animationSelect.addEventListener('change', () => playClip(clips.find(clip => clip.name === animationSelect.value)));
  $('#pause-button').addEventListener('click', () => { paused = !paused; updatePauseButton(); });
  $('#auto-rotate').addEventListener('change', event => { controls.autoRotate = event.target.checked; });
  $('#reset-camera').addEventListener('click', () => frameCamera());
  canvas.addEventListener('keydown', handleCameraKeys);
  fields.disabled = false;
  stage.setAttribute('aria-busy', 'false');
  status.hidden = true;
  clock.start();
  renderer.setAnimationLoop(() => {
    const delta = Math.min(clock.getDelta(), .05);
    if (document.hidden) return;
    if (!paused) mixer.update(delta);
    controls.update(delta);
    renderer.render(scene, camera);
  });
}

function handleCameraKeys(event) {
  const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-', '_', 'Home'];
  if (!keys.includes(event.key)) return;
  event.preventDefault();
  if (event.key === 'Home') { frameCamera(); return; }
  const spherical = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
  if (event.key === 'ArrowLeft') spherical.theta -= .14;
  if (event.key === 'ArrowRight') spherical.theta += .14;
  if (event.key === 'ArrowUp') spherical.phi -= .1;
  if (event.key === 'ArrowDown') spherical.phi += .1;
  if (event.key === '+' || event.key === '=') spherical.radius *= .9;
  if (event.key === '-' || event.key === '_') spherical.radius /= .9;
  spherical.phi = THREE.MathUtils.clamp(spherical.phi, controls.minPolarAngle, controls.maxPolarAngle);
  spherical.radius = THREE.MathUtils.clamp(spherical.radius, controls.minDistance, controls.maxDistance);
  camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical));
  controls.update();
}

if (initializeRenderer()) {
  resize();
  new ResizeObserver(resize).observe(stage);
  loadModel().catch(error => showError('Não foi possível carregar o Monge',
    'Confira sua conexão e tente novamente. Se o problema continuar, o arquivo do personagem pode estar temporariamente indisponível.', error));
}
