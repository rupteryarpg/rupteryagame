// Laboratório de animações: catálogo por classe (public/animacoes/catalogo.json) + clipes dos próprios modelos do jogo,
// com prévia em qualquer herói ou inimigo. Todos usam o mesmo esqueleto (nomes do Mixamo sem prefixo), então um
// clipe de qualquer origem toca em qualquer personagem: a rotação de cada osso é aplicada em relação ao repouso dele.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import '@fontsource/grenze-gotisch/latin-600.css';
import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-800.css';
import PAL from './dados/paletas.json';
import META from './dados/meta.json';
import './monge-viewer.css';
import './laboratorio.css';

const URLS = import.meta.glob('./modelos/*.glb', {eager: true, query: '?url', import: 'default'});
const urlModelo = nome => URLS[`./modelos/${nome}.glb`];
const CATALOGO_URL = new URL('../animacoes/catalogo.json', window.location.href).href;
const PERSONAGENS = ['Mago', 'Druida', 'Necromante', 'Guerreiro', 'Ninja', 'Monge', 'Arqueira', 'Cowboy',
  'Esqueleto', 'Zumbi', 'Carnical', 'Goblin', 'GoblinFacas', 'GoblinBruto'];
const NOME_PERSONAGEM = {Carnical: 'Carniçal', GoblinFacas: 'Goblin das facas', GoblinBruto: 'Goblin bruto'};
const TIPOS = [['parado', 'Parado'], ['correr', 'Correr'], ['ataque', 'Ataques'], ['habilidade', 'Habilidades'],
  ['defesa', 'Defesa'], ['esquiva', 'Esquiva'], ['provocar', 'Provocação'], ['surgir', 'Surgir'], ['dano', 'Dano'], ['morte', 'Morte']];
// Clipes dos modelos do jogo: nome em português e tipo. "Walk" fica de fora: no jogo os personagens só correm.
const CLIPES_JOGO = {
  Idle: ['Parado', 'parado'], Run: ['Correr', 'correr'], Hit: ['Dano', 'dano'], Die: ['Morte', 'morte'],
  Basic: ['Ataque básico', 'ataque'], Basic1: ['Ataque básico 1', 'ataque'], Basic2: ['Ataque básico 2', 'ataque'],
  Attack: ['Ataque', 'ataque'], Rise: ['Sair da cova', 'surgir'],
  Cast: ['Feitiço', 'habilidade'], CastArea: ['Feitiço em área', 'habilidade'], CastBuff: ['Feitiço de reforço', 'habilidade'],
  CastUltimate: ['Suprema', 'habilidade'], Raizes: ['Raízes', 'habilidade'], Cura: ['Cura', 'habilidade'], Ira: ['Ira da floresta', 'habilidade'],
  Slash1: ['Corte 1', 'ataque'], Slash2: ['Corte 2', 'ataque'], Slash3: ['Corte 3', 'ataque'], Taunt: ['Provocação', 'provocar'],
  Charge: ['Investida', 'habilidade'], Spin: ['Giro', 'habilidade'],
  Stab1: ['Estocada 1', 'ataque'], Stab2: ['Estocada 2', 'ataque'], Stab3: ['Estocada 3', 'ataque'], Dash: ['Avanço', 'habilidade'],
  Poison: ['Veneno', 'habilidade'], Vanish: ['Sumir', 'habilidade'], Ambush: ['Emboscada', 'habilidade'], Emerge: ['Emergir', 'habilidade'],
  Palm1: ['Palma 1', 'ataque'], Palm2: ['Palma 2', 'ataque'], Palm3: ['Palma 3', 'ataque'], Flurry: ['Rajada de golpes', 'habilidade'],
  Leap: ['Salto', 'habilidade'], Golden: ['Corpo dourado', 'habilidade'],
  Aim: ['Mirar', 'parado'], Shoot: ['Atirar', 'ataque'], Recuo: ['Tiro de recuo', 'habilidade'], Leque: ['Leque de flechas', 'habilidade'],
  Chuva: ['Chuva de flechas', 'habilidade'], Reload: ['Recarregar', 'habilidade'], Dodge: ['Esquiva', 'esquiva'],
  Throw: ['Arremessar dinamite', 'habilidade'], DeadEye: ['Olho de águia', 'habilidade'],
};
const EVENTOS = {hit_s: 'acerto', hits_s: 'acertos', release_s: 'soltar', impact_s: 'impacto', fire_s: 'disparo', cast_s: 'conjurar',
  buff_s: 'reforço', heal_s: 'cura', burst_s: 'explosão', touch_s: 'toque', channel_s: 'canalizar', grab_s: 'pegar flecha',
  nock_s: 'encaixar', air_s: 'no ar', dash_s: 'avanço', bash_s: 'pancada', spin_s: 'giro', clang_s: 'escudo', roar_s: 'grito',
  takeoff_s: 'decolagem', land_s: 'pouso', cut_s: 'corte', coat_s: 'veneno', sink_s: 'afundar', out_s: 'sair', stab_s: 'estocada',
  up_s: 'subir', shots_s: 'tiros', twirl_s: 'girar', ammo_s: 'munição', airborne_s: 'no ar', hand_s: 'mão', climb_s: 'subir', skull_s: 'crânio'};

// Materiais com brilho, iguais aos do jogo (main.js).
const brilho = (cor, k) => new THREE.MeshBasicMaterial({color: new THREE.Color(cor).multiplyScalar(k), toneMapped: false});
const MATS = {
  M_FantasmaVerde: brilho('#7dffa8', 2.2), M_Chama: brilho('#ffb24a', 2.6), M_Lanterna: brilho('#ffd27a', 2.3), M_Ritual: brilho('#ff3b2a', 2.4),
  M_OlhoFantasma: brilho('#7dffa8', 3.2), M_Orbe: brilho('#ffb347', 2.4), M_CristalArcano: brilho('#aa69ec', 1.6),
  M_Mana: brilho('#5aa8ff', 2.2), M_Ouro: brilho('#ffd25a', 2.2), M_Fantasma: brilho('#c8f4ff', 1.6), M_Runa: brilho('#c27aff', 2.4),
  M_Natureza: brilho('#8dffb0', 2.2), M_Veneno: brilho('#a6ff3c', 2.0), M_Necro: brilho('#7dffcf', 2.2),
  M_LaminaNinja: new THREE.MeshStandardMaterial({color: '#e6ebf1', roughness: .32, metalness: .2, emissive: '#262b33'}),
};

const $ = s => document.querySelector(s);
const canvas = $('#model-canvas');
const stage = $('#viewer');
const fundo = new THREE.Color('#0e1524');
const direcaoInicial = new THREE.Vector3(.72, .3, 1.35).normalize();
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const fmt = (n, d = 2) => n.toLocaleString('pt-BR', {minimumFractionDigits: d, maximumFractionDigits: d});

let renderer, scene, camera, controls, chao, grade;
let catalogo, categoria, variante, selecionado = null, busca = '';
let modelo = null, mixer = null, acao = null, pausado = false, falhou = false;
let limites = null;
const cacheGLB = new Map();      // url -> Promise<gltf>
const relogio = new THREE.Clock();
const ARMAS = ['Staff', 'Espada', 'Escudo', 'AdagaL', 'AdagaR', 'Arco', 'Corda', 'Weapon'];
const CORPO = new Set(['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand',
  'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase',
  'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase']);

// ---------------------------------------------------------------------------------------------------- cena
function iniciarCena() {
  try {
    renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
  } catch (e) {
    erro('A visualização 3D não está disponível', 'Este navegador não conseguiu ativar o WebGL.', e);
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene();
  scene.background = fundo;
  scene.fog = new THREE.Fog(fundo, 9, 26);
  camera = new THREE.PerspectiveCamera(36, 1, .01, 100);
  controls = new OrbitControls(camera, canvas);
  Object.assign(controls, {enableDamping: true, dampingFactor: .08, enablePan: false, rotateSpeed: .7, zoomSpeed: .8,
    autoRotateSpeed: .8, minPolarAngle: .12, maxPolarAngle: Math.PI * .49});
  scene.add(new THREE.HemisphereLight('#f4f1eb', '#525a68', .9));
  const sol = new THREE.DirectionalLight('#fff4e5', 1.8);
  sol.position.set(3.2, 5, 4.2);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.bias = -.0002;
  sol.shadow.normalBias = .012;
  Object.assign(sol.shadow.camera, {left: -4, right: 4, top: 4, bottom: -4, near: .1, far: 18});
  scene.add(sol);
  const preench = new THREE.DirectionalLight('#dce8ff', .7);
  preench.position.set(-3.5, 2, 2);
  const contra = new THREE.DirectionalLight('#ffffff', 1.1);
  contra.position.set(-1.8, 4, -3.2);
  scene.add(preench, contra);
  chao = new THREE.Mesh(new THREE.CircleGeometry(30, 64), new THREE.MeshStandardMaterial({color: '#252e3b', roughness: 1}));
  chao.rotation.x = -Math.PI / 2;
  chao.position.y = -.004;
  chao.receiveShadow = true;
  grade = new THREE.GridHelper(12, 24, '#4b5a70', '#2f3a4b');
  grade.material.transparent = true;
  grade.material.opacity = .55;
  scene.add(chao, grade);
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    erro('A visualização 3D foi interrompida', 'A conexão com a placa gráfica foi perdida. Recarregue a página.');
  });
  return true;
}

function erro(titulo, texto, e) {
  falhou = true;
  renderer?.setAnimationLoop(null);
  stage.setAttribute('aria-busy', 'false');
  const st = $('#loading-state');
  st.hidden = false;
  st.setAttribute('role', 'alert');
  $('#loading-spinner').hidden = true;
  $('#loading-title').textContent = titulo;
  $('#loading-description').textContent = texto;
  $('#retry-button').hidden = false;
  if (e) console.error('[Laboratório]', e);
}
$('#retry-button').addEventListener('click', () => window.location.reload());

function carregando(sim, texto = 'Carregando…') {
  stage.setAttribute('aria-busy', String(sim));
  $('#loading-state').hidden = !sim;
  if (sim) {
    $('#loading-title').textContent = texto;
    $('#loading-description').textContent = '';
  }
}

function enquadrar(manterAngulo = false) {
  if (!limites) return;
  const dir = manterAngulo ? camera.position.clone().sub(controls.target).normalize() : direcaoInicial;
  const tam = limites.getSize(new THREE.Vector3());
  const centro = limites.getCenter(new THREE.Vector3());
  const tg = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const larg = Math.hypot(tam.x, tam.z);
  const dist = Math.max(tam.y / (2 * tg), larg / (2 * tg * camera.aspect)) * 1.15 + tam.z * .2;
  controls.target.copy(centro);
  controls.minDistance = .8;
  controls.maxDistance = Math.max(9, dist * 1.6);
  camera.position.copy(centro).addScaledVector(dir, dist);
  camera.updateProjectionMatrix();
  controls.update();
}

function redimensionar() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / Math.max(h, 1);
  camera.updateProjectionMatrix();
  enquadrar(true);
}

// ---------------------------------------------------------------------------------------------------- arquivos
function glb(url) {
  if (!cacheGLB.has(url)) cacheGLB.set(url, loader.loadAsync(url).catch(e => { cacheGLB.delete(url); throw e; }));
  return cacheGLB.get(url);
}

// Repouso de cada nó com nome (osso): rotação e posição locais do próprio arquivo.
function repouso(raiz) {
  const r = new Map();
  raiz.traverse(o => { if (o.name && !r.has(o.name)) r.set(o.name, {q: o.quaternion.clone(), p: o.position.clone()}); });
  return r;
}

function textura(nome) {
  const t = new THREE.TextureLoader().load(PAL[nome]);
  t.flipY = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  return t;
}

async function personagem(nome) {
  const gltf = await glb(urlModelo(nome));
  if (!gltf.userData.rest) {
    gltf.userData.rest = repouso(gltf.scene);
    let m = PAL[nome] ? new THREE.MeshStandardMaterial({map: textura(nome), roughness: .85, metalness: 0}) : null;
    gltf.scene.traverse(o => {
      if (!o.isMesh) return;
      const nm = (o.material.name || '').split('.')[0];
      if (MATS[nm]) { if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); o.material = MATS[nm]; return; } // GLB do Meshy vem sem normais: as lâminas do Ninja usam um material com luz
      if (!m) m = new THREE.MeshStandardMaterial({map: o.material.map, roughness: .85, metalness: 0, flatShading: true});
      o.material = m;
      o.castShadow = true;
      o.frustumCulled = false;
    });
  }
  return gltf;
}

// Origem do clipe: arquivo da biblioteca (só ossos) ou um clipe de um modelo do jogo.
async function clipeDe(item) {
  if (item.modelo) {
    const g = await personagem(item.modelo);
    return {clip: g.animations.find(c => c.name === item.clipe), rest: g.userData.rest};
  }
  const g = await glb(new URL(`../animacoes/${item.arquivo}`, window.location.href).href);
  if (!g.userData.rest) g.userData.rest = repouso(g.scene);
  return {clip: g.animations[0], rest: g.userData.rest};
}

// Leva o clipe para o personagem: q_alvo = q_rep_alvo · q_rep_origem⁻¹ · q_origem (a mesma rotação local, relativa
// ao repouso de cada um); o quadril é escalado pela altura do quadril.
function adaptar(clip, restOrigem, restAlvo, noLugar) {
  const faixas = [];
  const q = new THREE.Quaternion(), C = new THREE.Quaternion();
  for (const f of clip.tracks) {
    const i = f.name.lastIndexOf('.');
    const osso = f.name.slice(0, i), prop = f.name.slice(i + 1);
    const a = restAlvo.get(osso), o = restOrigem.get(osso);
    if (!a || !o) continue;
    if (prop === 'quaternion') {
      C.copy(o.q).invert().premultiply(a.q);
      const v = f.values.slice();
      for (let k = 0; k < v.length; k += 4) { q.fromArray(v, k).premultiply(C).normalize().toArray(v, k); }
      faixas.push(new THREE.QuaternionKeyframeTrack(f.name, f.times, v));
    } else if (prop === 'position' && osso === 'Hips') {
      const s = a.p.y / Math.max(o.p.y, 1e-4), v = f.values.slice();
      for (let k = 0; k < v.length; k += 3) {
        v[k] = noLugar ? a.p.x : a.p.x + (v[k] - o.p.x) * s;
        v[k + 1] = a.p.y + (v[k + 1] - o.p.y) * s;
        v[k + 2] = noLugar ? a.p.z : a.p.z + (v[k + 2] - o.p.z) * s;
      }
      faixas.push(new THREE.VectorKeyframeTrack(f.name, f.times, v));
    } else {
      faixas.push(f.clone());
    }
  }
  return new THREE.AnimationClip(clip.name, clip.duration, faixas);
}

// ---------------------------------------------------------------------------------------------------- catálogo
function itensDaVariante(cat, varId) {
  const v = cat.variantes.find(x => x.id === varId);
  const lista = catalogo.animacoes.filter(a => a.categoria === cat.id && a.variante === varId)
    .map(a => ({...a, chave: a.id, origem: 'Meshy'}));
  for (const m of v.modelos || []) {
    for (const [clipe, d] of Object.entries(META[m]?.clips || {})) {
      if (clipe === 'Walk') continue;
      const [nome, tipo] = CLIPES_JOGO[clipe] || [clipe, 'habilidade'];
      lista.push({chave: `jogo/${m}/${clipe}`, categoria: cat.id, variante: varId, nome, tipo, modelo: m, clipe,
        duracao: d.seconds, quadros: d.frames, repete: !!d.loop, origem: 'Jogo', eventos: d});
    }
  }
  return lista;
}

function todosItens() {
  return catalogo.categorias.flatMap(c => c.variantes.flatMap(v => itensDaVariante(c, v.id)));
}

function rotuloModelo(m) { return NOME_PERSONAGEM[m] || m; }

function montarClasses() {
  const raiz = $('#classes');
  raiz.replaceChildren();
  for (const c of catalogo.categorias) {
    const bloco = document.createElement('div');
    bloco.className = 'classe';
    bloco.setAttribute('role', 'listitem');
    const h = document.createElement('h3');
    h.textContent = c.nome;
    bloco.append(h);
    if (c.descricao) h.title = c.descricao;
    const chips = document.createElement('div');
    chips.className = 'chips';
    for (const v of c.variantes) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.dataset.cat = c.id;
      b.dataset.var = v.id;
      const n = itensDaVariante(c, v.id).length;
      b.innerHTML = `<span></span><small>${n}</small>`;
      b.firstChild.textContent = v.nome;
      b.title = v.descricao || v.nome;
      b.addEventListener('click', () => escolherVariante(c.id, v.id));
      chips.append(b);
    }
    bloco.append(chips);
    raiz.append(bloco);
  }
}

function montarLista() {
  const alvo = $('#clips');
  alvo.replaceChildren();
  let itens, titulo;
  if (busca) {
    const t = busca.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    itens = todosItens().filter(i => `${i.nome} ${i.meshy || ''} ${i.clipe || ''} ${i.modelo || ''}`
      .normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().includes(t));
    titulo = `Busca: “${busca}”`;
  } else {
    itens = itensDaVariante(categoria, variante.id);
    titulo = `${categoria.nome} · ${variante.nome}`;
  }
  $('#clips-titulo').textContent = titulo;
  $('#clips-conta').textContent = `${itens.length} ${itens.length === 1 ? 'animação' : 'animações'}`;
  if (!busca && variante.descricao) {
    const p = document.createElement('p');
    p.className = 'var-desc';
    p.textContent = variante.descricao;
    alvo.append(p);
  }
  if (!itens.length) {
    const p = document.createElement('p');
    p.className = 'vazio';
    p.textContent = busca ? 'Nenhuma animação com esse nome.' : 'Ainda não há animações nesta variante.';
    alvo.append(p);
    return;
  }
  for (const [tipo, rot] of TIPOS) {
    const grupo = itens.filter(i => i.tipo === tipo);
    if (!grupo.length) continue;
    const h = document.createElement('h4');
    h.textContent = rot;
    alvo.append(h);
    const ul = document.createElement('ul');
    for (const it of grupo) {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'clip';
      b.dataset.chave = it.chave;
      b.setAttribute('aria-pressed', String(selecionado?.chave === it.chave));
      const nome = document.createElement('span');
      nome.className = 'clip-nome';
      nome.textContent = it.nome;
      const meta = document.createElement('span');
      meta.className = 'clip-meta';
      meta.textContent = `${fmt(it.duracao, 1)} s`;
      const tag = document.createElement('span');
      tag.className = `tag ${it.origem === 'Jogo' ? 'tag-jogo' : 'tag-meshy'}`;
      tag.textContent = it.origem === 'Jogo' ? rotuloModelo(it.modelo) : 'Meshy';
      b.append(nome, tag, meta);
      b.addEventListener('click', () => escolherClipe(it));
      li.append(b);
      ul.append(li);
    }
    alvo.append(ul);
  }
}

function marcarSelecao() {
  document.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed',
    String(!busca && b.dataset.cat === categoria.id && b.dataset.var === variante.id)));
  document.querySelectorAll('.clip').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.chave === selecionado?.chave)));
}

function escolherVariante(catId, varId, clipChave) {
  categoria = catalogo.categorias.find(c => c.id === catId) || catalogo.categorias[0];
  variante = categoria.variantes.find(v => v.id === varId) || categoria.variantes[0];
  busca = '';
  $('#busca').value = '';
  montarLista();
  const itens = itensDaVariante(categoria, variante.id);
  const it = itens.find(i => i.chave === clipChave) || itens.find(i => i.tipo !== 'parado' && i.tipo !== 'correr') || itens[0];
  $('#sem-arma').checked = !!variante.sem_arma;
  const quer = variante.previa && PERSONAGENS.includes(variante.previa) ? variante.previa : $('#personagem').value;
  if ($('#personagem').value !== quer && !clipChave) $('#personagem').value = quer;
  if (it) escolherClipe(it); else marcarSelecao();
}

// ---------------------------------------------------------------------------------------------------- reprodução
let pedido = 0;
async function escolherClipe(item) {
  selecionado = item;
  marcarSelecao();
  mostrarInfo(item);
  const meu = ++pedido;
  const nomeP = $('#personagem').value;
  carregando(true, `Carregando ${item.nome}`);
  try {
    const [p, origem] = await Promise.all([personagem(nomeP), clipeDe(item)]);
    if (meu !== pedido || falhou) return;
    if (!origem.clip) throw new Error(`clipe ${item.clipe || item.arquivo} não encontrado`);
    if (modelo !== p.scene) {
      if (modelo) scene.remove(modelo);
      modelo = p.scene;
      scene.add(modelo);
      mixer = new THREE.AnimationMixer(modelo);
    }
    tocar(adaptar(origem.clip, origem.rest, p.userData.rest, $('#no-lugar').checked));
    esconderArma();
    carregando(false);
    salvarHash();
  } catch (e) {
    if (meu !== pedido) return;
    carregando(false);
    $('#badge-clipe').textContent = 'Não foi possível carregar esta animação';
    console.error('[Laboratório]', e);
  }
}

function esconderArma() {
  if (!modelo) return;
  const e = $('#sem-arma').checked ? 1e-4 : 1;
  for (const n of ARMAS) { const o = modelo.getObjectByName(n); if (o) o.scale.setScalar(e); }
}

function tocar(clip) {
  mixer.stopAllAction();
  mixer.uncacheRoot(modelo);
  acao = mixer.clipAction(clip);
  acao.setLoop($('#repetir').checked ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
  acao.clampWhenFinished = true;
  acao.timeScale = Number($('#velocidade').value);
  // limites com o personagem em vários instantes do clipe: o quadro segue saltos, quedas e deslocamentos
  acao.play();
  // pelos ossos do corpo (armas compridas não entram), com folga para cabeça, mãos e pés
  limites = new THREE.Box3();
  const ossos = [];
  modelo.traverse(o => { if (o.isBone && CORPO.has(o.name)) ossos.push(o); });
  const v = new THREE.Vector3();
  for (let i = 0; i <= 24; i++) {
    acao.time = clip.duration * i / 24;
    mixer.update(0);
    modelo.updateMatrixWorld(true);
    for (const o of ossos) limites.expandByPoint(o.getWorldPosition(v));
  }
  limites.expandByVector(new THREE.Vector3(.28, .3, .28));
  limites.min.y = Math.min(limites.min.y, 0);
  acao.reset().play();
  mixer.update(0);
  $('#linha').max = String(clip.duration);
  $('#badge-clipe').textContent = `${selecionado.nome} · ${rotuloModelo($('#personagem').value)}`;
  enquadrar(true);
  if (!camera.userData.ok) { enquadrar(false); camera.userData.ok = true; }
}

function mostrarInfo(it) {
  $('#info-classe').textContent = `${catalogo.categorias.find(c => c.id === it.categoria)?.nome || ''} · ${
    catalogo.categorias.find(c => c.id === it.categoria)?.variantes.find(v => v.id === it.variante)?.nome || ''}`;
  $('#info-nome').textContent = it.nome;
  const dl = $('#info-dados');
  dl.replaceChildren();
  const linha = (k, v) => {
    if (v === undefined || v === null || v === '') return;
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = k;
    dd.textContent = v;
    dl.append(dt, dd);
  };
  linha('Tipo', TIPOS.find(t => t[0] === it.tipo)?.[1] || it.tipo);
  linha('Duração', `${fmt(it.duracao)} s${it.quadros ? ` · ${it.quadros} quadros` : ''}`);
  linha('Repete', it.repete ? 'sim (em loop)' : 'não');
  if (it.origem === 'Jogo') {
    linha('Origem', `Modelo do jogo: ${rotuloModelo(it.modelo)}`);
    linha('Arquivo', `web/src/modelos/${it.modelo}.glb · clipe ${it.clipe}`);
    const ev = Object.entries(it.eventos || {}).filter(([k]) => EVENTOS[k])
      .map(([k, v]) => `${EVENTOS[k]} ${Array.isArray(v) ? v.map(x => fmt(x)).join(', ') : fmt(v)} s`);
    linha('Eventos', ev.join(' · '));
  } else {
    linha('Origem', `Meshy, biblioteca: ${it.meshy}`);
    linha('Arquivo', `web/public/animacoes/${it.arquivo}`);
    linha('Deslocamento', it.alcance_m > .05 ? `${fmt(it.alcance_m)} m (termina a ${fmt(it.desloca_m)} m)` : 'fica no lugar');
    linha('Tamanho', `${fmt(it.kb, 1)} KB`);
  }
  const usados = catalogo.categorias.find(c => c.id === it.categoria)?.variantes.find(v => v.id === it.variante)?.modelos || [];
  linha('Classe usa em', usados.length ? usados.map(rotuloModelo).join(', ') : 'qualquer personagem');
  const caminho = it.origem === 'Jogo' ? `web/src/modelos/${it.modelo}.glb#${it.clipe}` : `web/public/animacoes/${it.arquivo}`;
  $('#copiar').hidden = false;
  $('#copiar').onclick = async () => {
    try { await navigator.clipboard.writeText(caminho); $('#copiar-texto').textContent = 'Caminho copiado'; }
    catch { $('#copiar-texto').textContent = caminho; }
    setTimeout(() => { $('#copiar-texto').textContent = 'Copiar caminho'; }, 1800);
  };
  const baixar = $('#baixar');
  baixar.hidden = it.origem === 'Jogo';
  if (!baixar.hidden) {
    baixar.href = new URL(`../animacoes/${it.arquivo}`, window.location.href).href;
    baixar.download = it.arquivo.split('/').pop();
  }
}

function atualizarPlay() {
  $('#play').setAttribute('aria-label', pausado ? 'Tocar' : 'Pausar');
  $('#play-icon').setAttribute('d', pausado ? 'm8 5 11 7-11 7Z' : 'M8 5v14M16 5v14');
}

function salvarHash() {
  if (!selecionado) return;
  const h = `#${encodeURIComponent(selecionado.chave)}@${$('#personagem').value}`;
  if (window.location.hash !== h) history.replaceState(null, '', h);
}

// ---------------------------------------------------------------------------------------------------- início
async function iniciar() {
  const r = await fetch(CATALOGO_URL);
  if (!r.ok) throw new Error(`catálogo: HTTP ${r.status}`);
  catalogo = await r.json();
  const sel = $('#personagem');
  sel.replaceChildren(...PERSONAGENS.filter(urlModelo).map(n => {
    const o = document.createElement('option');
    o.value = n;
    o.textContent = rotuloModelo(n);
    return o;
  }));
  montarClasses();
  sel.addEventListener('change', () => { camera.userData.ok = false; if (selecionado) escolherClipe(selecionado); });
  $('#no-lugar').addEventListener('change', () => selecionado && escolherClipe(selecionado));
  $('#repetir').addEventListener('change', () => {
    if (!acao) return;
    acao.setLoop($('#repetir').checked ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
    if (acao.time >= acao.getClip().duration - 1e-3) acao.reset().play();
  });
  $('#velocidade').addEventListener('change', () => { if (acao) acao.timeScale = Number($('#velocidade').value); });
  $('#girar').addEventListener('change', e => { controls.autoRotate = e.target.checked; });
  $('#sem-arma').addEventListener('change', esconderArma);
  $('#reset-camera').addEventListener('click', () => enquadrar(false));
  $('#play').addEventListener('click', () => {
    pausado = !pausado;
    if (!pausado && acao && !acao.isRunning()) acao.reset().play();
    atualizarPlay();
  });
  $('#linha').addEventListener('input', e => {
    if (!acao) return;
    pausado = true;
    atualizarPlay();
    acao.paused = false;
    acao.enabled = true;
    acao.time = Number(e.target.value);
    mixer.update(0);
  });
  let t = 0;
  $('#busca').addEventListener('input', e => {
    clearTimeout(t);
    t = setTimeout(() => { busca = e.target.value.trim(); montarLista(); marcarSelecao(); }, 120);
  });
  canvas.addEventListener('keydown', e => {
    if (e.key === ' ') { e.preventDefault(); $('#play').click(); }
    if (e.key === 'Home') enquadrar(false);
  });

  // #magos/sem-cajado/feitico-carregado@Mago (ou #jogo/Mago/Cast@Guerreiro)
  const [chave, quem] = decodeURIComponent(window.location.hash.slice(1)).split('@');
  if (quem && PERSONAGENS.includes(quem)) sel.value = quem;
  const alvo = chave && todosItens().find(i => i.chave === chave);
  if (alvo) escolherVariante(alvo.categoria, alvo.variante, alvo.chave);
  else escolherVariante('magos', 'sem-cajado');

  relogio.start();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(relogio.getDelta(), .05);
    if (document.hidden) return;
    if (mixer && !pausado) mixer.update(dt);
    if (acao) {
      const d = acao.getClip().duration;
      const tt = acao.time % (d || 1);
      $('#linha').value = String(tt);
      $('#tempo').textContent = `${fmt(tt)} s`;
    }
    controls.update(dt);
    renderer.render(scene, camera);
  });
}

if (iniciarCena()) {
  redimensionar();
  new ResizeObserver(redimensionar).observe(stage);
  iniciar().catch(e => erro('Não foi possível abrir o laboratório', 'Confira a conexão e tente de novo.', e));
}
