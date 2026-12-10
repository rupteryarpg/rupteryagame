import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import '@fontsource/grenze-gotisch/latin-600.css';
import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-800.css';
import './estilo.css';
import { criarVFX } from './vfx/meteoros.js';
import { criarPolyFX } from './vfx/polyfx.js';
import { RAIO_ATIVACAO, posicaoOrigem, encontrarAtivador } from './inimigos/ativacao.js';
import { BASE_HEROI, NIVEL_MESTRIA_MAGIAS, calcularAtributos, danoBaseAtaque, calcularDano, reducaoArmadura, danoAposArmadura } from './combate/atributos.js';
import { prepararEquipamentos, idItemNivel, bonusConjuntoNivel } from './combate/equipamentos.js';
import { FAIXAS_INIMIGOS, faixaNivelOrigem, nivelDeInimigo, calcularInimigo, fatorRecompensa } from './combate/progressao.js';
import { MOVIMENTO, velocidadeHeroi, velocidadePerseguicao, recargaHabilidade } from './combate/movimento.js';
import META from './dados/meta.json';
import PAL from './dados/paletas.json';
import ATLAS from './dados/atlas.json';
import RETRATOS from './dados/retratos.json';
import TAM from './dados/tamanhos.json';
import urlIcones from './icones.webp';
import urlRetratos from './retratos.webp';
const URL_MODELO = Object.fromEntries(Object.entries(import.meta.glob('./modelos/*.glb', {query:'?url', import:'default', eager:true}))
  .map(([k, v]) => [k.slice(10, -4), v]));
{
const $ = s => document.querySelector(s);
const HEROIS = ['Mago', 'Cowboy', 'Monge', 'Guerreiro', 'Arqueira', 'Druida', 'Ninja']; // cada herói só baixa quando é escolhido
const NOME_HEROI = {Mago:'o Mago', Cowboy:'o Cowboy', Monge:'o Monge', Guerreiro:'o Guerreiro', Arqueira:'a Arqueira', Druida:'o Druida', Ninja:'o Ninja'};
const CAMADAS = new Set(['Cowboy', 'Arqueira']); // a parte de cima mira e atira enquanto as pernas andam
const BASE = ['ItensKit', 'ComumKit']; // sempre (ItensKit = pets e montarias); o resto vem com o herói e com o mapa
const SAQUE = ['SaqueKit']; // o que cai no chão (equipamento, poções, materiais): baixa com o primeiro mapa de caça
const kitsDe = id => [...MAPAS[id].kits, ...(MAPAS[id].inimigos.length ? SAQUE : []), ...MAPAS[id].inimigos];
const DADOS_MAPA = {cidade:() => import('./dados/mapa_cidade.json'), cemiterio:() => import('./dados/mapa_cemiterio.json'),
  floresta:() => import('./dados/mapa_floresta.json'), catacumba:() => import('./dados/mapa_catacumba.json')};
const TOQUE = matchMedia('(pointer: coarse)').matches;

// ---------------------------------------------------------------- cena
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, TOQUE ? 1.5 : 1.75));
renderer.shadowMap.enabled = false; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const CEU = new THREE.Color('#0e121c'), CEU_SANGUE = new THREE.Color('#320a0e'), CEU_RAIO = new THREE.Color('#8fa2c8'); // o céu de cada mapa vem de MAPAS
scene.background = CEU.clone(); // sem neblina: os mapas ficam limpos até a borda
const camera = new THREE.PerspectiveCamera(42, 1, .1, 120);
const HEMI = {cor:'#5d6ea2', forca:.62, heroi:1.4};
const hemi = new THREE.HemisphereLight(HEMI.cor, '#1d1b15', HEMI.forca); scene.add(hemi);
const lua = new THREE.DirectionalLight('#9fb4ff', .95);
const luzHeroi = new THREE.PointLight('#ffd9b0', 1.4, 7, 1.5); scene.add(luzHeroi);
lua.shadow.mapSize.set(2048, 2048); lua.shadow.bias = -.0004; lua.shadow.normalBias = .03;
Object.assign(lua.shadow.camera, {left:-15, right:15, top:15, bottom:-15, near:1, far:70});
scene.add(lua, lua.target);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .85, .55, .78);
composer.addPass(bloom); composer.addPass(new OutputPass());
bloom.enabled = !TOQUE;
const vfx = criarVFX(THREE, scene, {linear:true, brilho:1.15, luzForca:.9, anel:.5, luzes:4});
// efeitos das habilidades no estilo do POLYGON Particle FX (bolinhas, estrelas, faíscas, anéis e círculos mágicos)
const FX = criarPolyFX(THREE, scene, {ativo:() => !semTela});
const PAL_COR = {'#ffcf6a':'ouro', '#fff0b0':'luz', '#fff0c8':'luz', '#ff5a3a':'raiva', '#ffb07a':'fogo', '#ffe0a0':'luz', '#7dff6a':'natureza', '#b8ff9a':'natureza',
  '#7dff8a':'cura', '#eef4ff':'aco', '#fff4d8':'luz', '#cfe0ff':'aco'};

// ---------------------------------------------------------------- carregar
const tpl = {}, baixando = {};
// baixa o que falta de uma lista de modelos, avisando o progresso (KB baixados, KB no total)
async function carregar(nomes, aviso) {
  const falta = nomes.filter(n => !tpl[n]), total = falta.reduce((s, n) => s + (TAM[n] || 0), 0) || 1;
  let feito = 0;
  aviso?.(0, total);
  await Promise.all(falta.map(n => baixando[n] ||= baixarComTentativa(n, k => { feito += k; aviso?.(feito, total); }).finally(() => delete baixando[n])));
}
async function baixarComTentativa(nome, aviso) {
  let erro;
  for (let tentativa = 0; tentativa < 2; tentativa++) {
    try { return await baixar(nome, tentativa === 0 ? aviso : undefined); }
    catch (e) { erro = e; if (tentativa === 0) await new Promise(r => setTimeout(r, 450)); }
  }
  throw new Error(`${nome}: ${erro?.message || 'falha ao baixar ou interpretar o modelo'}`);
}
function progresso(feito, total) { $('#bar i').style.width = Math.min(100, feito / total * 100) + '%'; $('#loadtxt').textContent = `${Math.round(feito / 1024)} KB de ${Math.round(total / 1024)} KB`; }
function textura(nome) {
  const tex = new THREE.TextureLoader().load(PAL[nome] || PAL[{SaqueKit:'ItensKit'}[nome]]);
  tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
  return tex;
}
const brilho = (cor, k) => new THREE.MeshBasicMaterial({color:new THREE.Color(cor).multiplyScalar(k), toneMapped:false});
const MATS = {
  M_FantasmaVerde: brilho('#7dffa8', 2.2), M_Chama: brilho('#ffb24a', 2.6), M_Lanterna: brilho('#ffd27a', 2.3), M_Ritual: brilho('#ff3b2a', 2.4),
  M_OlhoFantasma: brilho('#7dffa8', 3.2), M_Orbe: brilho('#ffb347', 2.4), M_CristalArcano: brilho('#aa69ec', 1.6),
  M_Mana: brilho('#5aa8ff', 2.2), M_Ouro: brilho('#ffd25a', 2.2), M_Fantasma: brilho('#c8f4ff', 1.6), M_Runa: brilho('#c27aff', 2.4),
  M_Janela: brilho('#ffcf7a', 1.7), M_Forja: brilho('#ff8a2a', 2.6), M_Fogo: brilho('#ff8a2a', 2.6), M_Caldo: brilho('#9dff5a', 2.2),
  M_PortalRuna: brilho('#9ff0ff', 1.5), M_PortalCristal: brilho('#c9f6ff', 2.2), M_Natureza: brilho('#8dffb0', 2.2), M_Veneno: brilho('#a6ff3c', 2.0),
  M_Necro: brilho('#7dffcf', 2.2),
  // lâminas do ninja: aço claro; com veneno viram MAT_VENENO (verde que brilha)
  M_LaminaNinja: new THREE.MeshStandardMaterial({color:'#e6ebf1', roughness:.32, metalness:.2, emissive:'#262b33'}),
};
const MAT_VENENO = brilho('#a6ff3c', 2.3), MAT_LAMINA_SOMBRA = brilho('#c39aff', 2.2);
async function baixar(nome, aviso) {
  const url = URL_MODELO[nome]; if (!url) throw new Error('arquivo não encontrado no build');
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const rd = r.body.getReader(), partes = []; let n = 0;
  for (;;) { const {done, value} = await rd.read(); if (done) break; partes.push(value); n += value.length; aviso?.(value.length); }
  const buf = new Uint8Array(n); let o = 0; for (const p of partes) { buf.set(p, o); o += p.length; }
  const gltf = await new Promise((ok, erro) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(buf.buffer, '', ok, erro));
  // heróis feitos no Meshy (Monge e Arqueira) trazem a textura dentro do GLB e não têm paleta
  const ehKit = nome.endsWith('Kit'), temPaleta = !!(PAL[nome] || PAL[{SaqueKit:'ItensKit'}[nome]]), tex = temPaleta ? textura(nome) : null;
  let m = !tex ? null : ehKit ? new THREE.MeshLambertMaterial({map:tex, side:nome === 'ItensKit' || nome === 'SaqueKit' ? THREE.DoubleSide : THREE.FrontSide})
    : new THREE.MeshStandardMaterial({map:tex, roughness:.85, metalness:0});
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    o.frustumCulled = ehKit;
    const nm = (o.material.name || '').split('.')[0];
    if (MATS[nm]) { o.material = MATS[nm]; return; }
    // sem normais no GLB: faces chapadas no shader (o mesmo visual facetado, com bem menos vértices)
    if (!m) { const map = o.material.map; if (map) map.anisotropy = 4; m = new THREE.MeshStandardMaterial({map, roughness:.85, metalness:0, flatShading:true}); }
    o.material = m;
  });
  tpl[nome] = {scene:gltf.scene, clips:gltf.animations, mat:m};
}
function criar(nome) {
  const t = tpl[nome], root = SkeletonUtils.clone(t.scene), g = new THREE.Group();
  g.add(root); scene.add(g);
  let mi = null;
  if (INIMIGOS[nome]) { mi = t.mat.clone(); mi.emissive = new THREE.Color(0); root.traverse(o => { if (o.isMesh && o.material === t.mat) o.material = mi; }); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return {nome, g, root, mat:mi, sock:n => root.getObjectByName(n)};
}

// ---------------------------------------------------------------- mapas: a cidade (ponto de partida) e os mapas de caça
// Cada mapa tem o próprio kit de cenário, céu, luz e inimigos; o ComumKit (portais e a dinamite do Cowboy) vale para todos.
const MAPAS = {
  cidade: {nome:'Cidade de Rupterya', titulo:'Cidade', kits:['CidadeKit'], inimigos:[], chao:'#4d6a35', portal:'#7fd4ff',
    ceu:'#b98c78', hemi:{cor:'#ffe2c6', baixo:'#4a3b2a', forca:.95}, sol:{cor:'#ffd2a4', forca:1.3, dx:-11, dz:-4}, heroi:.8,
    raios:false, centro:[0, 4.6]},
  cemiterio: {nome:'Cemitério dos Esqueletos', titulo:'Cemitério', kits:['CemiterioKit'], inimigos:['Esqueleto'], chao:'#2b3426', portal:'#7dffa8', nivel:1, nivelMax:10,
    ceu:'#0e121c', hemi:{cor:'#5d6ea2', baixo:'#1d1b15', forca:.62}, sol:{cor:'#9fb4ff', forca:.95, dx:-9, dz:-7}, heroi:1.4,
    raios:true, centro:[0, 3]},
  floresta: {nome:'Floresta dos Goblins', titulo:'Floresta', kits:['FlorestaKit'], inimigos:['Goblin', 'GoblinFacas', 'GoblinBruto'], chao:'#2f4a26',
    portal:'#b6ff6a', nivel:10, nivelMax:24, ceu:'#7fa596', hemi:{cor:'#e2f2d6', baixo:'#2c3a1f', forca:.9}, sol:{cor:'#fff0c8', forca:1.35, dx:-8, dz:-9},
    heroi:.8, raios:false, centro:[0, .6]},
  // embaixo do cemitério: corredores e salas em grade, mortos do nível 25 ao 50
  catacumba: {nome:'Catacumbas', titulo:'Catacumbas', kits:['CatacumbaKit', 'CemiterioKit'], inimigos:['Zumbi', 'Carnical', 'Necromante'], chao:'#050406',
    portal:'#8dffd2', nivel:25, nivelMax:50, ceu:'#050406', hemi:{cor:'#7b86b0', baixo:'#231d16', forca:.95}, sol:{cor:'#a9b4e0', forca:.72, dx:-9, dz:-7},
    heroi:2.1, raios:false, centro:[0, 26], maxVivos:20, monstros:[25, 50]},
};
let MAPA = {tiles:[], itens:[], covas:[], tendas:[], portais:[], colisao:{circulos:[], caixas:[]}, limites:{x:14.3, z:12.3}, inicio:[0, 4.6, Math.PI]};
let MAPA_ID = null, CFG = MAPAS.cidade;
const mapaG = new THREE.Group(); scene.add(mapaG); // todo o cenário do mapa atual (sai inteiro na viagem)
const KITS = {}, kit = {};
const covas = [], tendas = [], tocas = [], luzesMapa = [], corvos = [], portais = [];
const Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), M4 = new THREE.Matrix4(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
// as peças de um kit, com a geometria já no lugar (guardadas: voltar a um mapa não refaz nada)
function pecasDoKit(nomeKit) {
  if (KITS[nomeKit]) return KITS[nomeKit];
  const raiz = tpl[nomeKit].scene, pecas = {}; raiz.updateMatrixWorld(true);
  for (const no of raiz.children) {
    const partes = [];
    no.traverse(o => { if (o.isMesh && !o.isSkinnedMesh) partes.push({geo:o.geometry.clone().applyMatrix4(o.matrixWorld), mat:o.material}); });
    pecas[no.name] = {no, partes, info:META[nomeKit].pieces[no.name] || {}};
  }
  return KITS[nomeKit] = pecas;
}
function usarKits(nomes) {
  for (const k of Object.keys(kit)) delete kit[k];
  for (const n of ['ComumKit', ...nomes]) Object.assign(kit, pecasDoKit(n));
}
function luzDoKit(nome, x, z, r, s, y0 = 0) {
  if (nome.includes('Portal')) return; // o portal ganha a luz da cor do destino em criarPortal
  for (const L of kit[nome]?.info.lights || []) {
    const lx = L.pos[0] * s, ly = L.pos[2] * s, lz = -L.pos[1] * s, c = Math.cos(r), sn = Math.sin(r);
    luzesMapa.push({pos:new THREE.Vector3(x + lx * c + lz * sn, y0 + ly, z - lx * sn + lz * c), cor:new THREE.Color(L.color), alcance:L.range * 1.6,
      forca:L.color === '#ffb24a' ? 2.2 : L.color === '#ffd27a' ? 3.2 : L.color === '#ffcf7a' ? 2.2 : 2.6, pisca:['#ffb24a', '#ff8a2a', '#ff3b2a'].includes(L.color),
      fase:Math.random() * 9, desde:L.from_s, cova:null});
  }
}
const chao = new THREE.Mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({color:'#2b3426'}));
chao.position.y = -.03; chao.receiveShadow = true; scene.add(chao);
function montarMapa() {
  usarKits(CFG.kits);
  const grupos = {};
  const pegar = (p) => grupos[p] ||= [];
  for (const t of MAPA.tiles) if (!t.p.includes('Rise')) pegar(t.p).push(t);
  for (const it of MAPA.itens) if (!it.crow) pegar(it.p).push(it);
  for (const [p, lista] of Object.entries(grupos)) {
    const k = kit[p]; if (!k) { console.warn('peça ausente', p); continue; }
    for (const parte of k.partes) {
      const im = new THREE.InstancedMesh(parte.geo, parte.mat, lista.length);
      lista.forEach((e, i) => { Q.setFromAxisAngle(Y, e.r); P3.set(e.x, e.y || 0, e.z); S3.setScalar(e.s || 1); M4.compose(P3, Q, S3); im.setMatrixAt(i, M4); });
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
      im.receiveShadow = true; im.castShadow = !p.includes('Ground') && !p.includes('Path') && !p.includes('Cobble') && !p.includes('Dirt');
      mapaG.add(im);
    }
    for (const e of lista) luzDoKit(p, e.x, e.z, e.r, e.s || 1, e.y || 0);
  }
  for (const c of MAPA.covas) {
    const k = kit[c.p], obj = SkeletonUtils.clone(k.no);
    obj.position.set(c.x, 0, c.z); obj.rotation.y = c.r; mapaG.add(obj);
    obj.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.receiveShadow = true; } });
    const mixer = new THREE.AnimationMixer(obj), clip = tpl.CemiterioKit.clips.find(a => a.name === c.p + '_Open');
    const ac = mixer.clipAction(clip); ac.setLoop(THREE.LoopOnce, 1); ac.clampWhenFinished = true; ac.play(); ac.paused = true; ac.time = 0; mixer.update(0);
    const info = k.info.clips.Open;
    const cova = {id:c.id, x:c.x, z:c.z, r:c.r, obj, mixer, ac, dur:clip.duration, burst:info.burst_s, estado:'fechada', t0:-99, livre:0, ocupante:null};
    luzesMapa.push({pos:new THREE.Vector3(c.x, -.4, c.z), cor:new THREE.Color('#7dffa8'), alcance:4.5, forca:0, pisca:false, fase:0, cova});
    covas.push(cova);
  }
  for (const t of MAPA.tendas || []) tendas.push({...t, livre:0, ocupante:null});
  for (const t of MAPA.tocas || []) tocas.push({...t, toca:true, livre:0, ocupante:null});
  // Os pontos começam dormentes. A aproximação de um herói ativa cada encontro no laço do anfitrião.
  for (const it of MAPA.itens) if (it.crow) {
    const g = new THREE.Group(); for (const parte of kit[it.p].partes) g.add(new THREE.Mesh(parte.geo, parte.mat));
    g.position.set(it.x, it.y || 0, it.z); g.rotation.y = it.r; mapaG.add(g);
    corvos.push({g, casa:g.position.clone(), r:it.r, voando:0, v:new THREE.Vector3(), volta:0});
  }
  for (const p of MAPA.portais || []) criarPortal(p);
}
function desmontarMapa() {
  for (const o of [...mapaG.children]) {
    mapaG.remove(o);
    if (o.isInstancedMesh) o.dispose();
    o.traverse(q => { if (q.userData.descartar) { q.geometry.dispose(); q.material.dispose(); } });
  }
  for (const p of portais) p.tag.remove();
  covas.length = 0; tendas.length = 0; tocas.length = 0; luzesMapa.length = 0; corvos.length = 0; portais.length = 0; zerarLuzes();
}
// ---- portais: o arco vem do kit; o redemoinho da cor do destino é um shader no vão do arco
function matPortal(cor, centro) {
  return new THREE.ShaderMaterial({uniforms:{t:{value:0}, cor:{value:cor.clone()}, c:{value:centro}}, transparent:true, depthWrite:false, side:THREE.DoubleSide,
    vertexShader:'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:`uniform float t; uniform vec3 cor; uniform float c; varying vec2 vP;
      void main(){
        vec2 d = vP - vec2(0.0, c); float r = length(d * vec2(1.0, .72)); float a = atan(d.y, d.x);
        float s1 = sin(a * 3.0 + r * 6.0 - t * 3.4) * .5 + .5, s2 = sin(a * 5.0 - r * 9.0 + t * 2.3) * .5 + .5;
        float miolo = smoothstep(1.4, .0, r), borda = smoothstep(.55, 1.25, r);
        vec3 col = mix(cor * .28, cor * 1.05, s1 * .65 + s2 * .35) * (.75 + .45 * borda) + cor * pow(miolo, 2.0) * .35;
        gl_FragColor = vec4(col, .62 + .2 * s1);
      }`});
}
// p.porta: o portal é o vão de uma porta (a da cripta do cemitério) em vez do arco do kit; p.gatilho: a área que leva
function criarPortal(p) {
  const peca = kit[p.destino ? 'SM_Bld_Portal_01' : 'SM_Bld_Portal_Sealed_01'], info = p.porta || peca?.info.portal || {hw:1.02, z0:.42, za:3.05, r:1.02};
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = p.r; mapaG.add(g); g.updateMatrixWorld(true);
  let disco = null, cor = null;
  if (p.destino) {
    cor = new THREE.Color(MAPAS[p.destino].portal);
    const hw = info.hw - .03, sh = new THREE.Shape();
    sh.moveTo(-hw, info.z0); sh.lineTo(hw, info.z0); sh.lineTo(hw, info.za);
    if (p.porta) sh.lineTo(-hw, info.za); else sh.absarc(0, info.za, hw, 0, Math.PI, false);
    sh.lineTo(-hw, info.z0);
    disco = new THREE.Mesh(new THREE.ShapeGeometry(sh, 20), matPortal(cor, (info.z0 + info.za + (p.porta ? 0 : info.r)) / 2));
    disco.userData.descartar = true; disco.renderOrder = 4; g.add(disco);
    luzesMapa.push({pos:g.localToWorld(new THREE.Vector3(0, 1.9, .8)), cor, alcance:7.5, forca:2.8, pisca:false, fase:0, portal:true});
  }
  const tag = document.createElement('div'); tag.className = 'portalTag' + (p.destino ? '' : ' breve');
  const nv = MAPAS[p.destino]?.nivel, nvMax = MAPAS[p.destino]?.nivelMax, volta = p.destino === 'cidade' || (MAPAS[p.destino]?.nivel || 0) < (CFG.nivel || 0);
  tag.innerHTML = p.destino ? `<b>${MAPAS[p.destino].nome}</b><small>${p.destino === 'cidade' ? 'Voltar para a cidade' : volta ? 'Voltar' : nvMax ? `Nível ${nv} a ${nvMax}` : 'Nível ' + nv + '+'}</small>`
    : '<b>Em breve</b><small>Novo mapa de caça</small>';
  if (cor) tag.style.setProperty('--cor', '#' + cor.getHexString());
  $('#portaisTags').appendChild(tag);
  portais.push({...p, g, disco, info, tag, cor, proxFagulha:0});
}
// dentro do vão de um portal? (coordenadas do portal: x ao longo do arco, z atravessando)
function noPortal(p, folga = 0) {
  if (p.gatilho) { const g = p.gatilho; return Math.abs(H.pos.x - g.x) < g.hw + folga && Math.abs(H.pos.z - g.z) < g.hd + folga; }
  const dx = H.pos.x - p.x, dz = H.pos.z - p.z, c = Math.cos(p.r), s = Math.sin(p.r);
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return Math.abs(lx) < .95 + folga && Math.abs(lz) < .55 + folga;
}
function atualizarPortais() {
  for (const p of portais) {
    if (!p.disco) continue;
    p.disco.material.uniforms.t.value = T;
    if (!semTela && T > p.proxFagulha && Math.abs(p.x - alvoCam.x) < 16 && Math.abs(p.z - alvoCam.z) < 16) {
      p.proxFagulha = T + .09;
      const q = p.g.localToWorld(new THREE.Vector3(rr(-.9, .9), rr(.5, 3.6), rr(-.1, .1))), k = p.cor;
      ALMAS.emitir({x:q.x, y:q.y, z:q.z, vx:rr(-.15, .15), vy:rr(.3, .8), vz:rr(-.15, .15), vida:rr(.7, 1.3), s0:rr(.08, .15), s1:.01, c:[k.r * 2, k.g * 2, k.b * 2], a:.8});
    }
  }
}
// pool de luzes do cenário: as mais perto da câmera acendem (o número de luzes nunca muda). Uma luz que já está acesa
// tem preferência sobre outra quase tão perto, e a troca acontece em fade, para nada ficar piscando quando a câmera anda.
const poolLuz = [0, 1, 2, 3, 4].map(() => { const l = new THREE.PointLight('#fff', 0, 6, 1.6); scene.add(l); return {l, L:null, k:0}; });
function zerarLuzes() { for (const s of poolLuz) { if (s.L) s.L.slot = null; s.L = null; s.k = 0; s.l.intensity = 0; } }
function luzesDoCenario(dt) {
  for (const L of luzesMapa) {
    let f = L.forca;
    if (L.cova) { const c = L.cova; f = c.estado === 'fechada' ? 0 : 3.2 * Math.min(1, Math.max(0, (T - c.t0 - c.burst) / .3)) * (0.85 + .15 * Math.sin(T * 7 + c.id)); }
    else if (L.portal) f *= .85 + .15 * Math.sin(T * 3.1);
    else if (L.pisca) f *= .86 + .1 * Math.sin(T * 13 + L.fase) + .06 * Math.sin(T * 29 + L.fase * 2);
    L.agora = f; L.d = L.pos.distanceToSquared(alvoCam) / Math.max(.2, f) * (L.slot ? .6 : 1);
  }
  const quer = new Set(luzesMapa.filter(L => L.agora > .01).sort((a, b) => a.d - b.d).slice(0, poolLuz.length));
  for (const s of poolLuz) if (s.L && !quer.has(s.L)) { s.k -= dt * 3; if (s.k <= 0) { s.L.slot = null; s.L = null; s.k = 0; } }
  for (const L of quer) if (!L.slot) { const s = poolLuz.find(q => !q.L); if (s) { s.L = L; L.slot = s; s.k = 0; } }
  for (const s of poolLuz) {
    if (!s.L) { s.l.intensity = 0; continue; }
    if (quer.has(s.L)) s.k = Math.min(1, s.k + dt * 3);
    s.l.position.copy(s.L.pos); s.l.color.copy(s.L.cor); s.l.distance = s.L.alcance; s.l.intensity = s.L.agora * s.k;
  }
}

// céu e luz do mapa atual (nenhum mapa tem neblina)
const SOL = {dx:-9, dz:-7};
function aplicarClima() {
  CEU.set(CFG.ceu); scene.background.copy(CEU);
  HEMI.cor = CFG.hemi.cor; HEMI.forca = CFG.hemi.forca; hemi.color.set(HEMI.cor); hemi.groundColor.set(CFG.hemi.baixo); hemi.intensity = HEMI.forca;
  lua.color.set(CFG.sol.cor); lua.intensity = CFG.sol.forca; SOL.dx = CFG.sol.dx; SOL.dz = CFG.sol.dz; luzHeroi.intensity = CFG.heroi;
  chao.material.color.set(CFG.chao);
  raioT = 0; proxRaio = T + 9;
  document.title = `Rupterya · ${CFG.nome}`;
  canvas.setAttribute('aria-label', `${CFG.nome} em 3D, visto de cima`);
  $('#campoTitulo').textContent = CFG.titulo;
}

// ---------------------------------------------------------------- partículas simples: almas (verde, aditivo) e poeira
function particulas(max, aditivo) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(max * 3), cor = new Float32Array(max * 4), tam = new Float32Array(max);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('rgba', new THREE.BufferAttribute(cor, 4)); geo.setAttribute('size', new THREE.BufferAttribute(tam, 1));
  const mat = new THREE.ShaderMaterial({uniforms:{escala:{value:600}}, transparent:true, depthWrite:false, blending:aditivo ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader:'attribute float size; attribute vec4 rgba; varying vec4 vC; uniform float escala; void main(){ vC = rgba; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * escala / max(.1, -mv.z); gl_Position = projectionMatrix * mv; }',
    fragmentShader:'varying vec4 vC; void main(){ vec2 d = gl_PointCoord - .5; float a = smoothstep(.5, 0., length(d)); gl_FragColor = vec4(vC.rgb, vC.a * a); }'});
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 6; scene.add(pts);
  const vivas = [];
  return {mat, emitir(p) { if (vivas.length < max) vivas.push(Object.assign({t:0}, p)); },
    update(dt) {
      let n = 0;
      for (let i = vivas.length - 1; i >= 0; i--) {
        const p = vivas[i]; p.t += dt; if (p.t >= p.vida) { vivas.splice(i, 1); continue; }
        p.vy -= (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < .02) { p.y = .02; p.vy *= -.2; }
        const u = p.t / p.vida;
        pos[n * 3] = p.x; pos[n * 3 + 1] = p.y; pos[n * 3 + 2] = p.z;
        cor[n * 4] = p.c[0]; cor[n * 4 + 1] = p.c[1]; cor[n * 4 + 2] = p.c[2]; cor[n * 4 + 3] = p.a * (1 - u) * Math.min(1, p.t * 8); tam[n] = p.s0 + (p.s1 - p.s0) * u; n++;
      }
      geo.setDrawRange(0, n); for (const k of ['position', 'rgba', 'size']) geo.attributes[k].needsUpdate = true;
      mat.uniforms.escala.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
    }};
}
const ALMAS = particulas(500, true), POEIRA = particulas(400, false);
const rr = (a, b) => a + Math.random() * (b - a);
function almas(p, n = 18) { for (let i = 0; i < n; i++) ALMAS.emitir({x:p.x + rr(-.35, .35), y:rr(.2, 1.2), z:p.z + rr(-.35, .35), vx:rr(-.3, .3), vy:rr(.6, 1.8), vz:rr(-.3, .3), vida:rr(.8, 1.6), s0:rr(.12, .26), s1:.02, c:[.7, 2.2, 1.2], a:.9}); }
// poeira de desenho (bolinhas bege que abrem e somem)
function poeiraEm(p, n = 26) { FX.poeira(p, Math.max(1, Math.round(n * .45)), .5, 'poeira', n > 20 ? 1.25 : 1); }

// ---------------------------------------------------------------- animação (pesos em rampa; cowboy em duas camadas)
const BAIXO = new Set(['Hips', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase']);
const osso = t => t.name.slice(0, t.name.lastIndexOf('.'));
const sub = (c, baixo, nome) => new THREE.AnimationClip(nome, c.duration, c.tracks.filter(t => BAIXO.has(osso(t)) === baixo));
const LOCO = ['Idle', 'Walk', 'Run'], CIMA = ['Aim', 'Shoot', 'Reload', 'Basic']; // 'Basic' só fica na parte de cima no Cowboy e na Arqueira
class Anim {
  constructor(root, clips, camadas) {
    this.mixer = new THREE.AnimationMixer(root); this.a = {}; this.camadas = camadas;
    this.dur = Object.fromEntries(clips.map(c => [c.name, c.duration]));
    for (const c of clips) {
      const loop = LOCO.includes(c.name) || c.name === 'Aim';
      if (camadas && LOCO.includes(c.name)) { this.novo('L:' + c.name, sub(c, true, 'L:' + c.name), true); this.novo('U:' + c.name, sub(c, false, 'U:' + c.name), true); }
      else if (camadas && CIMA.includes(c.name)) this.novo('U:' + c.name, sub(c, false, 'U:' + c.name), loop);
      else this.novo(c.name, c, loop);
    }
    this.loco = 'Idle'; this.full = null; this.cima = null; this.mira = false; this.alvos(.01);
  }
  novo(nome, clip, loop) {
    const a = this.mixer.clipAction(clip);
    a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = !loop;
    a.w = 0; a.tw = 0; a.fade = .15; a.setEffectiveWeight(0); a.play(); this.a[nome] = a;
  }
  alvos(fade = .15) {
    const q = {};
    if (this.full) q[this.full] = 1;
    else if (this.camadas) { q['L:' + this.loco] = 1; q['U:' + (this.cima || (this.mira ? 'Aim' : this.loco))] = 1; }
    else q[this.loco] = 1;
    for (const [n, a] of Object.entries(this.a)) { a.tw = q[n] || 0; a.fade = fade; }
  }
  cortar() { for (const a of Object.values(this.a)) { a.w = a.tw; a.setEffectiveWeight(a.w); } }
  setLoco(n, ts = 1) {
    if (n !== this.loco) { this.loco = n; this.alvos(.2); }
    for (const k of this.camadas ? ['L:' + n, 'U:' + n] : [n]) this.a[k].timeScale = ts;
  }
  setMira(m) { if (m !== this.mira) { this.mira = m; this.alvos(.12); } }
  tocar(n, fade = .1) {
    const cima = this.camadas && CIMA.includes(n), a = this.a[cima ? 'U:' + n : n];
    if (!a) return 0;
    a.reset(); a.timeScale = 1; a.play();
    if (cima) this.cima = n; else { this.full = n; this.cima = null; }
    this.alvos(fade); return this.dur[n];
  }
  soltar() { this.full = null; this.cima = null; this.alvos(.25); }
  update(dt) {
    if (this.full && this.full !== 'Die' && this.full !== 'Rise' && this.a[this.full].time >= this.dur[this.full] - 1e-3) { this.full = null; this.alvos(.18); }
    if (this.cima && this.cima !== 'Aim' && this.a['U:' + this.cima].time >= this.dur[this.cima] - 1e-3) { this.cima = null; this.alvos(.12); }
    if (this.camadas) this.a['U:' + this.loco].time = this.a['L:' + this.loco].time;
    for (const a of Object.values(this.a)) {
      if (a.w !== a.tw) { const s = dt / a.fade; a.w = a.tw > a.w ? Math.min(a.tw, a.w + s) : Math.max(a.tw, a.w - s); }
      a.setEffectiveWeight(a.w);
    }
    this.mixer.update(dt);
  }
}

// ---------------------------------------------------------------- estado
let T = 0, heroi = null, abatidos = 0, proxSpawn = 0, tremor = 0, semRecarga = false, lento = 1, lentoAte = 0;
let ceuSangue = 0, ceuMostrado = 0, raioT = 0, proxRaio = 9;
const herois = {}, esqs = [], renascimentos = [], bolas = [], fx = [], pend = [], dinas = [], marcas = [];
const H = {pos:new THREE.Vector3(0, 0, 10.5), rot:Math.PI, alvoRot:Math.PI, vel:0, vida:100, vidaMax:100, mana:100, manaMax:100, vivo:true, iframes:0, mira:new THREE.Vector3(0, 0, 6), miraAte:0};
const C = {balas:6, recarga:0, prox:0, esq:null, acao:0, muz:new THREE.Vector3(-.2, 1.35, .6), dina:null};
const Mg = {ocupado:0, buff:-99, buffT0:-99, buffOn:false, orbe:new THREE.Vector3(), ult:null};
const Mo = {ocupado:0, preso:0, combo:0, fimGolpe:-9, salto:null, dourado:-99, douradoOn:false, mat:null, ouro:null, anel:null};
const Gu = {ocupado:0, preso:0, combo:0, fimGolpe:-9, investida:null, giro:null, postura:-99};
const Ar = {prox:0, acao:0, recuo:null, mao:null};
const Dr = {ocupado:0, preso:0, curaAte:-99};
const Nj = {ocupado:0, preso:0, combo:0, fimGolpe:-9, dash:null, veneno:-99, venenoOn:false, ult:null};
let flashOuro = 0;
const explosoes = [], chuvas = [];
const BUFF_DUR = META.Mago.clips.CastBuff.buff_dur_s || 60;
const agendar = (t, f) => pend.push({t, f});
const angulo = p => Math.atan2(p.x - H.pos.x, p.z - H.pos.z);
const frente = r => new THREE.Vector3(Math.sin(r), 0, Math.cos(r));
const difAng = (a, b) => ((a - b + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
const alvoCam = new THREE.Vector3(0, 0, 10.5), tmp = new THREE.Vector3();
function noAlcanceDe(de, p, max, min = 0) {
  const v = p.clone().sub(de); v.y = 0; const d = v.length();
  if (d < min) { if (d < .01) v.set(0, 0, 1); v.setLength(min); } else if (d > max) v.setLength(max);
  return de.clone().add(v);
}
function noAlcance(p, max, min = 0) {
  const v = p.clone().sub(H.pos); v.y = 0; const d = v.length();
  if (d < min) { if (d < .01) v.copy(frente(H.rot)); v.setLength(min); } else if (d > max) v.setLength(max);
  return H.pos.clone().add(v);
}

// ---------------------------------------------------------------- colisão com o cenário
let COL = MAPA.colisao, LIM = MAPA.limites; // trocam com o mapa
function empurrarCaixa(p, raio, x0, x1, z0, z1) {
  const qx = Math.max(x0, Math.min(p.x, x1)), qz = Math.max(z0, Math.min(p.z, z1)), dx = p.x - qx, dz = p.z - qz, d = Math.hypot(dx, dz);
  if (d >= raio) return;
  if (d > 1e-4) { p.x = qx + dx / d * raio; p.z = qz + dz / d * raio; return; }
  const e = [p.x - x0, x1 - p.x, p.z - z0, z1 - p.z], i = e.indexOf(Math.min(...e));
  if (i === 0) p.x = x0 - raio; else if (i === 1) p.x = x1 + raio; else if (i === 2) p.z = z0 - raio; else p.z = z1 + raio;
}
function resolver(p, raio, ignorarCova = -1) {
  for (const [x, z, r] of COL.circulos) {
    const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = r + raio;
    if (d < m && d > 1e-4) { p.x = x + dx / d * m; p.z = z + dz / d * m; }
  }
  for (const b of COL.caixas) {
    if (b.cova === ignorarCova && ignorarCova >= 0) continue;
    empurrarCaixa(p, raio, b.x0, b.x1, b.z0, b.z1);
  }
  if (GRADE.on) { // paredes da grade: cada célula de rocha perto é uma caixa
    const c = GRADE.cel, i0 = celI(p.x - raio), i1 = celI(p.x + raio), j0 = celJ(p.z - raio), j1 = celJ(p.z + raio);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++)
      if (rocha(i, j)) empurrarCaixa(p, raio, GRADE.x0 + i * c, GRADE.x0 + (i + 1) * c, GRADE.z0 + j * c, GRADE.z0 + (j + 1) * c);
    if (rocha(celI(p.x), celJ(p.z))) sairDaRocha(p);
  }
  p.x = Math.max(-LIM.x, Math.min(LIM.x, p.x)); p.z = Math.max(-LIM.z, Math.min(LIM.z, p.z));
}

// ---------------------------------------------------------------- mapas em grade (catacumbas)
// Células de 2 m: rocha bloqueia. Os mortos seguem um campo de distância (Dijkstra a partir do alvo) para virar as
// quinas dos corredores; a linha de visão (DDA) decide quem vê quem e até onde vão os avanços e os projéteis.
const GRADE = {on:false, x0:0, z0:0, cel:2, nx:0, nz:0, s:null, campos:new Map()};
const vTmp2 = new THREE.Vector3();
function prepararGrade(g) {
  GRADE.on = !!g; GRADE.campos.clear();
  if (!g) return;
  Object.assign(GRADE, {x0:g.x0, z0:g.z0, cel:g.cel, nx:g.nx, nz:g.nz});
  GRADE.s = new Uint8Array(g.nx * g.nz); for (let k = 0; k < g.s.length; k++) GRADE.s[k] = g.s.charCodeAt(k) - 48; // 0 chão, 1 rocha, 2 vão
}
const celI = x => Math.floor((x - GRADE.x0) / GRADE.cel), celJ = z => Math.floor((z - GRADE.z0) / GRADE.cel);
const rocha = (i, j) => i < 0 || j < 0 || i >= GRADE.nx || j >= GRADE.nz || GRADE.s[j * GRADE.nx + i] !== 0;
const rochaEm = (x, z) => GRADE.on && rocha(celI(x), celJ(z));
const centroCel = (i, j, v = new THREE.Vector3()) => v.set(GRADE.x0 + (i + .5) * GRADE.cel, 0, GRADE.z0 + (j + .5) * GRADE.cel);
// caiu dentro da rocha (empurrão forte, salto): volta para a célula de chão mais perto
function sairDaRocha(p) {
  const i0 = celI(p.x), j0 = celJ(p.z); let m = null, md = 1e9;
  for (let r = 1; r <= 4 && !m; r++) for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) {
    if (rocha(i, j)) continue; const c = centroCel(i, j, vTmp2), d = Math.hypot(c.x - p.x, c.z - p.z); if (d < md) { md = d; m = c.clone(); }
  }
  if (m) { p.x = m.x; p.z = m.z; }
}
// a reta de (x0, z0) a (x1, z1) só passa por chão? (percorre as células com DDA)
function linhaCel(x0, z0, x1, z1) {
  let i = celI(x0), j = celJ(z0); const i1 = celI(x1), j1 = celJ(z1), c = GRADE.cel;
  if (rocha(i, j)) return false;
  const dx = x1 - x0, dz = z1 - z0, si = Math.sign(dx), sj = Math.sign(dz);
  const tdx = si ? c / Math.abs(dx) : Infinity, tdz = sj ? c / Math.abs(dz) : Infinity;
  let tx = si ? (si > 0 ? GRADE.x0 + (i + 1) * c - x0 : x0 - (GRADE.x0 + i * c)) / Math.abs(dx) : Infinity;
  let tz = sj ? (sj > 0 ? GRADE.z0 + (j + 1) * c - z0 : z0 - (GRADE.z0 + j * c)) / Math.abs(dz) : Infinity;
  for (let n = 0; n < 120 && (i !== i1 || j !== j1); n++) {
    if (tx < tz) { if (tx > 1) break; i += si; tx += tdx; } else { if (tz > 1) break; j += sj; tz += tdz; }
    if (rocha(i, j)) return false;
  }
  return true;
}
// linha de visão; folga > 0 testa duas retas paralelas (o corpo inteiro passa)
function linhaLivre(a, b, folga = 0) {
  const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, nx = -dz / L * folga, nz = dx / L * folga;
  if (GRADE.on && !(folga > 0
    ? linhaCel(a.x + nx, a.z + nz, b.x + nx, b.z + nz) && linhaCel(a.x - nx, a.z - nz, b.x - nx, b.z - nz)
    : linhaCel(a.x, a.z, b.x, b.z))) return false;
  // Árvores, tendas e túmulos também bloqueiam fora da grade. A pequena folga
  // numérica permite caminhar tangenciando uma colisão, sem atravessar seu corpo.
  const comprimento2 = dx * dx + dz * dz;
  for (const [x, z, raio] of COL.circulos) {
    const u = comprimento2 > 1e-10 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / comprimento2)) : 0;
    if (Math.hypot(a.x + u * dx - x, a.z + u * dz - z) < raio + folga - 1e-5) return false;
  }
  for (const q of COL.caixas) {
    let entrada = 0, saida = 1;
    const eixos = [[a.x, dx, q.x0 - folga + 1e-5, q.x1 + folga - 1e-5], [a.z, dz, q.z0 - folga + 1e-5, q.z1 + folga - 1e-5]];
    for (const [p, v, minimo, maximo] of eixos) {
      if (Math.abs(v) < 1e-10) { if (p < minimo || p > maximo) { entrada = 2; break; } }
      else { const t0 = (minimo - p) / v, t1 = (maximo - p) / v;
        entrada = Math.max(entrada, Math.min(t0, t1)); saida = Math.min(saida, Math.max(t0, t1)); }
    }
    if (entrada <= saida) return false;
  }
  return true;
}
// até onde dá para ir de 'de' na direção 'dir' (unitária) sem entrar na rocha, guardando 'margem' da parede
function alcanceLivre(de, dir, dist, margem = .45) {
  if (!GRADE.on || dist <= 0) return dist;
  let d = 0;
  for (const passo = .2; d < dist;) { const t = Math.min(dist, d + passo); if (rochaEm(de.x + dir.x * (t + margem), de.z + dir.z * (t + margem))) break; d = t; }
  return d;
}
function ateParede(de, para, margem = .45) {
  if (!GRADE.on) return para;
  const v = vTmp2.set(para.x - de.x, 0, para.z - de.z), L = v.length(); if (L < 1e-3) return para;
  v.divideScalar(L); const d = alcanceLivre(de, v, L, margem);
  return d >= L ? para : new THREE.Vector3(de.x + v.x * d, para.y || 0, de.z + v.z * d);
}
// campo de distância (metros pelo caminho) até p; refeito quando p troca de célula, no máximo 4 vezes por segundo
const VIZ8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
function campoAte(chave, p) {
  const nx = GRADE.nx, i0 = celI(p.x), j0 = celJ(p.z), k0 = j0 * nx + i0;
  let c = GRADE.campos.get(chave);
  if (c && (c.k === k0 || T < c.prox)) return c;
  if (!c) { c = {d:new Float32Array(nx * GRADE.nz), k:-1, prox:0, heap:[]}; GRADE.campos.set(chave, c); }
  c.k = k0; c.prox = T + .25; c.d.fill(-1);
  if (rocha(i0, j0)) return c;
  const h = c.heap; h.length = 0; c.d[k0] = 0; h.push([0, i0, j0]);
  const sobe = () => { let n = h.length - 1; const x = h[n]; while (n > 0) { const m = (n - 1) >> 1; if (h[m][0] <= x[0]) break; h[n] = h[m]; n = m; } h[n] = x; };
  const desce = () => { const x = h.pop(); if (!h.length) return x; const top = h[0]; h[0] = x; let n = 0;
    for (;;) { const a = 2 * n + 1, b = a + 1; let m = n; if (a < h.length && h[a][0] < h[m][0]) m = a; if (b < h.length && h[b][0] < h[m][0]) m = b; if (m === n) break; [h[n], h[m]] = [h[m], h[n]]; n = m; }
    return top; };
  while (h.length) {
    const [d, i, j] = desce();
    if (d > c.d[j * nx + i] + 1e-6) continue;
    for (const [di, dj, w] of VIZ8) {
      const ii = i + di, jj = j + dj; if (rocha(ii, jj)) continue;
      if (di && dj && (rocha(i + di, j) || rocha(i, j + dj))) continue; // sem cortar quina
      const nd = d + w * GRADE.cel, kk = jj * nx + ii;
      if (c.d[kk] < 0 || nd < c.d[kk] - 1e-6) { c.d[kk] = nd; h.push([nd, ii, jj]); sobe(); }
    }
  }
  return c;
}
const distCampo = (c, p) => { const i = celI(p.x), j = celJ(p.z); return rocha(i, j) ? -1 : c.d[j * GRADE.nx + i]; };
// para onde andar seguindo o campo: desce até 7 células e mira na mais longe que dá para ver sem raspar na parede
function rumoPeloCampo(c, de, folga = .35) {
  const nx = GRADE.nx; let i = celI(de.x), j = celJ(de.z), melhor = null, primeiro = null;
  for (let n = 0; n < 7; n++) {
    const d0 = c.d[j * nx + i]; if (!(d0 > 0)) break;
    let bi = -1, bj = -1, bd = d0;
    for (const [di, dj] of VIZ8) {
      const ii = i + di, jj = j + dj; if (rocha(ii, jj) || (di && dj && (rocha(i + di, j) || rocha(i, j + dj)))) continue;
      const dd = c.d[jj * nx + ii]; if (dd >= 0 && dd < bd - 1e-6) { bd = dd; bi = ii; bj = jj; }
    }
    if (bi < 0) break;
    i = bi; j = bj; const q = centroCel(i, j);
    if (!primeiro) primeiro = q;
    if (linhaLivre(de, q, folga)) melhor = q; else if (melhor) break;
  }
  return melhor || primeiro;
}
// distância pelo caminho entre um ponto e o herói daqui (ou a reta, fora da grade)
function distCaminho(p, alvoPos = H.pos, chave = 'eu') {
  if (!GRADE.on) return d2(p, alvoPos);
  const d = distCampo(campoAte(chave, alvoPos), p); return d < 0 ? 1e9 : d + d2(p, centroCel(celI(p.x), celJ(p.z), vTmp2)) * .5;
}

// ---------------------------------------------------------------- HUD
const popEl = $('#pops'), pops = [];
function pop(txt, p, cor = '#fff4d6', grande = false) {
  if (semTela) return;
  const el = document.createElement('span'); el.textContent = txt; el.style.color = cor; if (grande) el.style.fontSize = '25px';
  popEl.appendChild(el); pops.push({el, p:p.clone().add(new THREE.Vector3(0, 1.9, 0)), t:0});
}
let msgT = 0; function mensagem(t, dur = 2.2) { const m = $('#msg'); m.textContent = t; m.style.opacity = 1; msgT = dur; }
let feridaT = 0;
function hudBalas() {
  $('#balas').innerHTML = heroi?.nome === 'Cowboy' ? Array.from({length:6}, (_, i) => `<b class="${i >= C.balas ? 'vazia' : ''}${i === 0 && C.balas >= 1 ? ' cabeca' : ''}"></b>`).join('') : '';
}
const HAB = {
  Mago: [
    {nome:'Bola de fogo', tecla:'Q', ico:'Q', cd:3, f:() => lancarFogo(H.mira)},
    {nome:'Gelo em área', tecla:'W', ico:'W', cd:3.5, f:() => gelo(), cls:'gelo'},
    {nome:'Orbes de fogo', tecla:'E', ico:'E', cd:10, f:() => buff()},
    {nome:'Chuva de meteoros', tecla:'R', ico:'R', cd:24, f:() => chuva(), sup:true},
  ],
  Cowboy: [
    {nome:'Tiro', tecla:'Q', ico:'Q', cd:3, f:() => atirar()},
    {nome:'Mortal', tecla:'W', ico:'W', cd:2.5, f:() => esquivar()},
    {nome:'Dinamite', tecla:'E', ico:'E', cd:6, f:() => dinamite(), cls:'din'},
    {nome:'Olho morto', tecla:'R', ico:'R', cd:24, f:() => olhoMorto(), sup:true},
  ],
  Monge: [
    {nome:'Palmas', tecla:'Q', ico:'Q', cd:3, f:() => palmas()},
    {nome:'Cem palmas', tecla:'W', ico:'W', cd:6, f:() => cemPalmas(), curto:'Cem palmas'},
    {nome:'Salto da palma', tecla:'E', ico:'E', cd:7, f:() => saltoPalma()},
    {nome:'Corpo dourado', tecla:'R', ico:'R', cd:30, f:() => corpoDourado(), sup:true, curto:'Dourado'},
  ],
  Guerreiro: [
    {nome:'Golpe de espada', tecla:'Q', ico:'Q', cd:3, f:() => golpeEspada(), curto:'Golpe'},
    {nome:'Provocar', tecla:'W', ico:'W', cd:8, f:() => provocar(), cls:'provoca'},
    {nome:'Investida', tecla:'E', ico:'E', cd:6, f:() => investida()},
    {nome:'Redemoinho de aço', tecla:'R', ico:'R', cd:22, f:() => redemoinho(), sup:true, curto:'Redemoinho'},
  ],
  Arqueira: [
    {nome:'Flecha', tecla:'Q', ico:'Q', cd:3, f:() => flechaTiro()},
    {nome:'Tiro de recuo', tecla:'W', ico:'W', cd:4, f:() => tiroRecuo(), curto:'Recuo'},
    {nome:'Leque de flechas', tecla:'E', ico:'E', cd:6, f:() => leque(), curto:'Leque'},
    {nome:'Chuva de flechas', tecla:'R', ico:'R', cd:24, f:() => chuvaFlechas(), sup:true, curto:'Chuva'},
  ],
  Druida: [
    {nome:'Espinho', tecla:'Q', ico:'Q', cd:3, f:() => espinho()},
    {nome:'Raízes', tecla:'W', ico:'W', cd:7, f:() => raizes(), cls:'raiz'},
    {nome:'Cura', tecla:'E', ico:'E', cd:9, f:() => curaDruida(), cls:'cura'},
    {nome:'Ira da floresta', tecla:'R', ico:'R', cd:28, f:() => iraFloresta(), sup:true, curto:'Ira'},
  ],
  Ninja: [
    {nome:'Adagas', tecla:'Q', ico:'Q', cd:3, f:() => adagas()},
    {nome:'Passo relâmpago', tecla:'W', ico:'W', cd:5, f:() => passoRelampago(), curto:'Relâmpago'},
    {nome:'Lâminas envenenadas', tecla:'E', ico:'E', cd:14, f:() => envenenarLaminas(), cls:'veneno', curto:'Veneno'},
    {nome:'Emboscada das sombras', tecla:'R', ico:'R', cd:26, f:() => emboscada(), sup:true, curto:'Sombras'},
  ],
};
const ALCANCE = {
  Mago:{basico:BASE_HEROI.Mago.alcanceBasico, habilidades:[5.5, 3, 0, 9]},
  Cowboy:{basico:BASE_HEROI.Cowboy.alcanceBasico, habilidades:[6, 4.3, 8, 10]},
  Monge:{basico:BASE_HEROI.Monge.alcanceBasico, habilidades:[2.3, 2.2, 6.5, 0]},
  Guerreiro:{basico:BASE_HEROI.Guerreiro.alcanceBasico, habilidades:[2.6, 9, 6, 2.8]},
  Arqueira:{basico:BASE_HEROI.Arqueira.alcanceBasico, habilidades:[6.5, 8, 8, 10]},
  Druida:{basico:BASE_HEROI.Druida.alcanceBasico, habilidades:[5, 7, 10, 5.5]},
  Ninja:{basico:BASE_HEROI.Ninja.alcanceBasico, habilidades:[2.3, 7, 0, 10]}
};
const ALCANCE_DESC = {
  Mago:['projétil até 5,5 m', 'área de 3 m', 'pessoal', 'alvo até 9 m · área de 5,6 m'],
  Cowboy:['tiro até 6 m', 'avanço de 4,3 m', 'arremesso até 8 m · explosão de 3,2 m', 'alvos até 10 m'],
  Monge:['golpe até 2,3 m', 'cone até 2,2 m', 'salto até 6,5 m · impacto de 2,8 m', 'pessoal · aura de 3,8 m'],
  Guerreiro:['golpe até 2,6 m', 'raio de 9 m', 'investida até 6 m', 'raio de 2,8 m'],
  Arqueira:['flecha até 6,5 m', 'flecha até 8 m · recuo de 4,5 m', 'leque até 8 m', 'alvo até 10 m · área de 4,5 m'],
  Druida:['espinho até 5 m', 'alvo até 7 m · raízes em 3 m', 'cura até 10 m', 'anéis até 5,5 m'],
  Ninja:['adagas até 2,3 m', 'avanço até 7 m', 'pessoal', 'alvos até 10 m']
};
// Habilidades abrem progressivamente; no nível 50 o herói completa a progressão de magias.
const DESBLOQUEIO = [5, 15, 25, 35];
const liberada = (i, n = heroi.nome) => SAVE.nivel[n].lv >= DESBLOQUEIO[i];
// Velocidade visual das habilidades Q. Não participa da cadência dos ataques básicos.
const VEL_HABILIDADE_Q = {Mago:1.10, Guerreiro:1.10, Monge:1.20, Ninja:1.20, Druida:1.20, Cowboy:1.30, Arqueira:1.30};
function tocarHabilidadeQ(clip, fade = .1, extra = 1) {
  const dur = heroi.anim.tocar(clip, fade), vel = (VEL_HABILIDADE_Q[heroi.nome] || 1) * extra;
  const chave = heroi.anim.camadas && heroi.anim.cima === clip ? 'U:' + clip : clip;
  const acao = heroi.anim.a[chave] || heroi.anim.a[clip]; if (acao) acao.timeScale = vel;
  return {dur, vel};
}
// ---------------------------------------------------------------- ataque básico (estilo LoL)
// Cada golpe tem preparo (windup) e recuperação. No preparo o herói fica parado de frente para o alvo: andar, parar (S) ou
// lançar habilidade nesse trecho cancela o golpe, e o próximo pode sair na hora. Depois do golpe ou do disparo, andar só corta a
// animação: o relógio do próximo ataque continua correndo, e é isso que permite kitar. Os de longe soltam um projétil que
// persegue o alvo; o dano chega com ele.
function registrarCombate() { H.combateAte = Math.max(H.combateAte || 0, T + MOVIMENTO.combateSegundos); }
function emCombate() {
  if (!H.vivo) return false;
  if ((H.combateAte || 0) > T) return true;
  return esqs.some(e => !e.morto && !e.sumir && !e.retornando && e.estado !== 'subindo'
    && d2(e.g.position, H.pos) <= (e.T.visao || 12)
    && (e.boneco ? d2(e.g.position, H.pos) <= 8 : e.alvoH && e.alvoH.id === null));
}
const BASICO = {
  Mago:{preparo:.3, clips:['Basic'], velho:'Cast', proj:'orbe', vel:19, sock:'OrbSocket', cor:'#ffc06a'},
  Druida:{preparo:.3, clips:['Basic'], velho:'Cast', proj:'espinho', vel:22, sock:'LeftHand', cor:'#a6ef78'},
  Cowboy:{preparo:.18, clips:['Basic'], velho:'Shoot', proj:'bala', vel:70, sock:'MuzzleSocket'},
  Arqueira:{preparo:.24, clips:['Basic'], velho:'Shoot', proj:'flecha', vel:34, sock:'ArrowRest'},
  Guerreiro:{preparo:.32, clips:['Basic1', 'Basic2'], velho:'Slash1'},
  Monge:{preparo:.28, clips:['Basic1', 'Basic2'], velho:'Palm1'},
  Ninja:{preparo:.26, clips:['Basic1', 'Basic2'], velho:'Stab1'},
};
const AA = {fase:'livre', alvo:null, golpe:0, fim:0, prox:0, n:0, clip:null, k:0, ts:1, ataque:null};
const intervaloBasico = (n = heroi.nome) => (n === heroi?.nome ? EST : statsDe(n, false)).intervaloBasico;
const danoBasico = (n = heroi.nome) => danoBaseAtaque(n); // potência: os atributos são aplicados uma única vez ao acertar.
const podeAtacar = e => !!e && !e.morto && !e.sumir && !e.retornando && e.estado !== 'subindo' && !e.quase && esqs.includes(e);
const alcanceBasico = e => EST.alcanceBasico + (e?.T.raio ?? .35);
const dentroDoBasico = e => d2(e.g.position, H.pos) <= alcanceBasico(e) && linhaLivre(H.pos, e.g.position);
const ocupadoBasico = () => { const n = heroi.nome; return (n === 'Cowboy' && ocupadoCow()) || (n === 'Mago' && Mg.ocupado > T) || (n === 'Monge' && (Mo.ocupado > T || !!Mo.salto))
  || (n === 'Guerreiro' && ocupadoGu()) || (n === 'Arqueira' && ocupadaAr()) || (n === 'Druida' && ocupadaDr()) || (n === 'Ninja' && ocupadoNj()); };
// tempo do clipe até o golpe (ou o disparo); a animação acelera ou desacelera para bater junto com o fim do preparo
const instanteGolpe = (n, clip) => { const c = META[n].clips[clip] || {}; return c.hit_s ?? c.release_s ?? c.impact_s ?? null; };
function iniciarBasico(alvo) {
  if (!heroi || !H.vivo || AA.fase === 'preparo' || T < AA.prox || !podeAtacar(alvo) || !dentroDoBasico(alvo) || ocupadoBasico()) return false;
  if (montado) montar(false);
  const n = heroi.nome, b = BASICO[n], ck = META[n].clips, intervalo = intervaloBasico(n), preparo = Math.max(.07, b.preparo * intervalo);
  registrarCombate();
  const lista = b.clips.filter(c => ck[c]), clip = lista.length ? lista[AA.n++ % lista.length] : b.velho;
  const ev = instanteGolpe(n, clip) ?? preparo, ts = ev > 0 ? ev / preparo : 1;
  H.mira.set(alvo.g.position.x, 0, alvo.g.position.z); H.rot = H.alvoRot = angulo(alvo.g.position); H.miraAte = T + preparo + .3;
  const dur = heroi.anim.tocar(clip, .06), a = heroi.anim.a[heroi.anim.camadas && heroi.anim.cima === clip ? 'U:' + clip : clip];
  if (a) a.timeScale = ts;
  Object.assign(AA, {fase:'preparo', alvo, golpe:T + preparo, fim:T + (dur || preparo) / ts, prox:T + intervalo, clip, ts,
    k:Math.max(0, lista.indexOf(clip)), ataque:{origem:'basico', atributos:EST}});
  return true;
}
// cancela o golpe que ainda não saiu (o relógio volta: dá para atacar de novo na hora)
function cancelarBasico() {
  if (AA.fase !== 'preparo') return;
  AA.fase = 'livre'; AA.prox = T; AA.alvo = null;
  if (heroi.anim.full === AA.clip || heroi.anim.cima === AA.clip) heroi.anim.soltar();
}
function passoBasico() {
  if (AA.fase === 'preparo') {
    if (!H.vivo || !podeAtacar(AA.alvo)) { cancelarBasico(); return; }
    H.alvoRot = angulo(AA.alvo.g.position); H.mira.set(AA.alvo.g.position.x, 0, AA.alvo.g.position.z);
    if (T >= AA.golpe) { AA.fase = 'recuo'; dispararBasico(); }
  } else if (AA.fase === 'recuo' && T >= AA.fim) AA.fase = 'livre';
}
function dispararBasico() {
  // O alvo precisa continuar ao alcance e à vista quando o golpe efetivamente sai.
  if (!podeAtacar(AA.alvo) || !dentroDoBasico(AA.alvo)) return;
  const n = heroi.nome, b = BASICO[n], alvo = AA.alvo, dano = danoBasico();
  if (b.proj) {
    heroi.g.updateMatrixWorld(true);
    const s = heroi.sock(b.sock), o = s ? s.getWorldPosition(new THREE.Vector3()) : H.pos.clone().setY(1.3);
    novoTiro(b.proj, o, alvo, dano, b.vel, false, n, null, AA.ataque);
    if (b.proj === 'bala') { flash(o); FX.faiscas(o, 'tiro', 3, 1, frente(H.rot)); }
    else if (!semTela) FX.clarao(o, .45, b.proj === 'espinho' ? 'natureza' : b.proj === 'orbe' ? 'fogo' : 'luz', .1);
  } else {
    alvo.dano(dano, false, false, undefined, false, false, false, AA.ataque);
    golpeVisual(n, H.pos, H.rot, alvo.g.position, AA.k);
  }
  if (ONLINE.sala) enviarSala({t:'b', i:EU.id, k:AA.k, c:AA.clip, v:AA.ts, x:Math.round(alvo.g.position.x * 100), z:Math.round(alvo.g.position.z * 100)});
}
// o efeito do golpe corpo a corpo (também mostra o golpe do parceiro da dupla)
function golpeVisual(n, pos, rot, alvoPos, k) {
  if (semTela) return;
  const ponto = alvoPos.clone().setY(1.05), f = frente(rot);
  if (n === 'Guerreiro') { arcoEspada(pos, rot + (k ? .3 : -.3), 2.1, .85, 'aco', 1.05, .2, 0, .45, k ? -1 : 1); FX.impacto(ponto, 'aco', .75, f); }
  else if (n === 'Ninja') { corteAdaga(pos, rot, 1.6, .55, 'aco', 1.0, k ? -1 : 1); FX.impacto(ponto, 'aco', .55, f); }
  else { FX.impacto(ponto, 'ouro', .7, f); FX.estrelas(ponto, 'ouro', 2, .15, .25, .25); }
}
// projéteis do ataque básico: perseguem o alvo e o dano chega junto (visual = só o desenho, para o parceiro da dupla)
const TIROS = [];
let malhasTiro = null;
function malhaTiro(tipo) {
  if (tipo === 'flecha') return flechaMalha(false);
  if (tipo === 'espinho') return espinhoMalha();
  malhasTiro ||= {orbe:[new THREE.IcosahedronGeometry(.13, 0), brilho('#ffb45a', 2.8)], bala:[new THREE.CylinderGeometry(.028, .028, .7, 4).rotateX(Math.PI / 2), brilho('#ffe7a0', 3.2)]};
  const [geo, mat] = malhasTiro[tipo]; return new THREE.Mesh(geo, mat);
}
function novoTiro(tipo, de, alvo, dano, vel, visual, n, fim = null, ataque = null) {
  const g = malhaTiro(tipo); g.position.copy(de); scene.add(g);
  TIROS.push({tipo, g, p:de.clone(), alvo, fim:(fim || alvo.g.position).clone().setY(1), dano, vel, visual, ataque, cor:BASICO[n]?.cor, proxFx:0});
}
function atualizarTiros(dt) {
  for (let i = TIROS.length - 1; i >= 0; i--) {
    const t = TIROS[i], vivo = !!t.alvo && !t.alvo.morto && esqs.includes(t.alvo);
    if (vivo) t.fim.set(t.alvo.g.position.x, (ALTURA_MARCA[t.alvo.tipo] || 2) * .45 * (t.alvo.escala || 1), t.alvo.g.position.z);
    const v = vTmp.copy(t.fim).sub(t.p), d = v.length(), passo = t.vel * dt * lento;
    if (d <= passo + .04) {
      if (vivo && !t.visual) t.alvo.dano(t.dano, false, false, t.cor, false, false, false, t.ataque);
      if (!semTela) FX.impacto(t.fim, t.tipo === 'orbe' ? 'fogo' : t.tipo === 'espinho' ? 'natureza' : t.tipo === 'bala' ? 'tiro' : 'luz', t.tipo === 'orbe' ? .8 : .6, v.normalize());
      scene.remove(t.g); TIROS.splice(i, 1); continue;
    }
    t.p.addScaledVector(v, passo / d); t.g.position.copy(t.p); t.g.lookAt(t.fim);
    if (!semTela && T > t.proxFx && t.tipo !== 'bala') {
      t.proxFx = T + .03;
      FX.emitir('brilho', {x:t.p.x, y:t.p.y, z:t.p.z, vida:.22, s0:t.tipo === 'orbe' ? .22 : .12, s1:.02, forma:'dot', pal:t.tipo === 'orbe' ? 'fogo' : t.tipo === 'espinho' ? 'natureza' : 'luz', modo:'some', chao:false});
    }
  }
}
function limparTiros() { for (const t of TIROS) scene.remove(t.g); TIROS.length = 0; }
// ataca o monstro mais perto que já está no alcance (botão de ataque do celular, herói parado)
function maisPertoNoAlcance() {
  let m = null, md = 1e9;
  for (const e of esqs) { if (!podeAtacar(e)) continue; const d = d2(e.g.position, H.pos); if (d < md && d <= alcanceBasico(e) && linhaLivre(H.pos, e.g.position)) { md = d; m = e; } }
  return m;
}
function ataqueBasico(alvo = null) { alvo ||= maisPertoNoAlcance(); return alvo ? iniciarBasico(alvo) : false; }
const pronto = Object.fromEntries(HEROIS.map(n => [n, [0, 0, 0, 0]])), cdUsado = Object.fromEntries(HEROIS.map(n => [n, [0, 0, 0, 0]]));
let avisoMana = 0, avisoTrava = 0;
function usar(i) {
  if (!heroi || !H.vivo) return;
  const n = heroi.nome, h = HAB[n][i];
  if (!liberada(i)) { negar(i); if (T > avisoTrava) { mensagem(`${h.nome} abre no nível ${DESBLOQUEIO[i]}`, 1.4); avisoTrava = T + 1.2; } return; }
  if (!semRecarga && T < pronto[n][i]) { negar(i); return; }
  const custo = semRecarga ? 0 : CUSTO[n][i];
  if (custo && H.mana < custo) { negar(i); if (T > avisoMana) { pop('sem mana', H.pos, '#8cc4ff'); avisoMana = T + .8; } return; }
  if (montado) montar(false);
  if (AA.fase === 'preparo') cancelarBasico();
  if (h.f()) {
    registrarCombate();
    if (h.cd) { cdUsado[n][i] = semRecarga ? 0 : recargaHabilidade(n, i, h.cd, EST.recarga); pronto[n][i] = T + cdUsado[n][i]; } H.mana -= custo; if (i === 3) { SAVE.stats.supremas++; salvar(); }
    if (ONLINE.sala) enviarSala({t:'a', i:EU.id, k:i, x:Math.round(H.mira.x * 100), z:Math.round(H.mira.z * 100), c:n === 'Monge' ? Mo.combo : n === 'Guerreiro' ? Gu.combo : n === 'Ninja' ? Nj.combo : 0,
      f:(n === 'Mago' && Mg.buff > T) || (n === 'Ninja' && Nj.veneno > T) ? 1 : 0});
  }
}
function negar(i) { const el = document.querySelector(`.hab[data-i="${i}"]`); if (!el) return; el.classList.remove('nao'); void el.offsetWidth; el.classList.add('nao'); }
const AJUDA = Object.fromEntries(Object.entries({
  Mago:['bola de fogo', 'gelo', 'orbes', 'meteoros'],
  Cowboy:['tiro', 'mortal', 'dinamite', 'olho morto'],
  Monge:['palmas', 'cem palmas', 'salto da palma', 'corpo dourado'],
  Guerreiro:['golpe de espada', 'provocar', 'investida', 'redemoinho'],
  Arqueira:['flecha', 'tiro de recuo', 'leque', 'chuva de flechas'],
  Druida:['espinho', 'raízes', 'cura', 'ira da floresta'],
  Ninja:['adagas', 'passo relâmpago', 'veneno', 'emboscada'],
}).map(([n, h]) => [n, `<div><b>Clique direito</b> anda e ataca · <b>A</b> ataca no cursor (kitar) · <b>S</b> para</div>`
  + `<div><b>Q</b> ${h[0]} · <b>W</b> ${h[1]} · <b>E</b> ${h[2]} · <b>R</b> ${h[3]}</div><div>Segure a tecla para ver a mira; solte para lançar</div>`
  + `<div><b>H</b> troca de herói · <b>T</b> automático · <b>5 6</b> poções</div>`]));
const SUB = {Cowboy:'Seis tiros, dinamite e o olho morto', Mago:'Fogo, gelo e chuva de meteoros', Monge:'Palmas, cem palmas e corpo dourado',
  Guerreiro:'Espada, escudo e provocação', Arqueira:'Arco, tiro de recuo e chuva de flechas', Druida:'Raízes que prendem, cura e a ira da floresta',
  Ninja:'Adagas, veneno e seis sombras'};
function hudHeroi() {
  const n = heroi.nome;
  $('#nome').textContent = n;
  $('#sub').textContent = SUB[n];
  $('#help').innerHTML = AJUDA[n];
  $('#habs').innerHTML = HAB[n].map((h, i) => `<button class="hab ${h.sup ? 'sup' : ''} ${h.cls || ''}" data-i="${i}" data-h="${n}" aria-label="${h.nome}">
    <span class="ico">${h.ico}</span><span class="n">${h.sup ? 'Suprema · ' : ''}${h.nome}</span><span class="k">${h.tecla}</span><span class="cd"></span><span class="s"></span>${CUSTO[n][i] ? `<span class="mc">${CUSTO[n][i]}</span>` : ''}<span class="nv"></span></button>`).join('')
    + ['pocao_vida', 'pocao_mana'].map((id, j) => `<button class="hab pocao" data-pocao="${id}" aria-label="${ITENS[id].nome}">${ic(ITENS[id].ic)}<span class="q" id="q_${id}">0</span><span class="k">${5 + j}</span></button>`).join('');
  hudNivel();
  for (let i = 0; i < 4; i++) $('#t' + (i + 1)).textContent = HAB[n][i].curto || HAB[n][i].nome.split(' ')[0];
  for (const b of document.querySelectorAll('[data-h]')) if (!b.classList.contains('hab')) b.classList.toggle('on', b.dataset.h === n);
  hudBalas(); hudTrava();
}
// habilidades ainda fechadas: cinza, com o nível em que abrem
function hudTrava() {
  if (!heroi) return;
  const n = heroi.nome;
  document.querySelectorAll('.hab[data-i]').forEach(el => {
    const i = +el.dataset.i, fechada = !liberada(i, n), nv = el.querySelector('.nv');
    el.classList.toggle('bloq', fechada); nv.textContent = fechada ? 'Nível ' + DESBLOQUEIO[i] : '';
    el.setAttribute('aria-label', HAB[n][i].nome + (fechada ? ` (abre no nível ${DESBLOQUEIO[i]})` : ''));
  });
  tbs.forEach((tb, i) => tb.classList.toggle('bloq', !liberada(i, n)));
}
$('#habs').addEventListener('click', e => { const b = e.target.closest('.hab'); if (!b) return; if (b.dataset.pocao) usarPocao(b.dataset.pocao); else usar(+b.dataset.i); canvas.focus(); });
const tbs = [1, 2, 3, 4].map(i => document.getElementById('t' + i));
function hudHabs() {
  const n = heroi.nome;
  document.querySelectorAll('.hab[data-i]').forEach((el, i) => {
    const h = HAB[n][i], resto = semRecarga ? 0 : Math.max(0, pronto[n][i] - T), cd = cdUsado[n][i] || h.cd, p = cd ? Math.min(1, resto / cd) : 0;
    el.style.setProperty('--p', p.toFixed(3));
    const s = resto > 0 ? Math.ceil(resto) + '' : '';
    const sEl = el.querySelector('.s'); if (sEl.textContent !== s) sEl.textContent = s;
    if (h.sup) el.classList.toggle('pronta', resto <= 0);
    const tb = tbs[i]; tb.style.setProperty('--p', p.toFixed(3)); if (h.sup) tb.classList.toggle('pronta', resto <= 0);
    const sem = H.mana < CUSTO[n][i]; if (el.classList.contains('semMana') !== sem) { el.classList.toggle('semMana', sem); tb.classList.toggle('semMana', sem); }
  });
  for (const id of ['pocao_vida', 'pocao_mana']) { const q = document.getElementById('q_' + id), c = String(contar(id)); if (q && q.textContent !== c) q.textContent = c; }
}

// ---------------------------------------------------------------- heróis
// o que vale para todos os heróis (o anel do corpo dourado e a dinamite do ComumKit)
function montarComum() {
  Mo.anel = new THREE.Mesh(new THREE.RingGeometry(.62, .86, 40).rotateX(-Math.PI / 2), brilho('#ffc23a', 1.8));
  Mo.anel.material.transparent = true; Mo.anel.material.opacity = .5; Mo.anel.material.depthWrite = false; Mo.anel.material.blending = THREE.AdditiveBlending;
  Mo.anel.visible = false; scene.add(Mo.anel);
  const d = kit.SM_Prop_Dynamite_01, g = new THREE.Group();
  for (const p of d.partes) g.add(new THREE.Mesh(p.geo, p.mat));
  const faisca = new THREE.Mesh(new THREE.IcosahedronGeometry(.03, 0), brilho('#ffcf6a', 3)); faisca.position.set(.05, .19, .02); g.add(faisca);
  g.visible = false; C.dina = {g, faisca};
}
// corpo dourado: a mesma paleta lida como luminância e tingida de ouro, brilhando (vale para todo Monge, daqui ou da dupla)
function douradoPronto() {
  if (Mo.ouro || !tpl.Monge) return;
  Mo.mat = tpl.Monge.mat; Mo.ouro = Mo.mat.clone();
  Mo.ouro.color.set('#ffc94a'); Mo.ouro.emissive = new THREE.Color('#ff9a1a'); Mo.ouro.emissiveIntensity = .45; Mo.ouro.metalness = .3; Mo.ouro.roughness = .35;
  Mo.ouro.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>',
    '#include <map_fragment>\n diffuseColor.rgb = vec3(dot(diffuseColor.rgb, vec3(.299, .587, .114))) * 1.6;'); };
}
// monta um herói quando o modelo dele chega (cada um baixa só quando é escolhido)
function prepararHeroi(n) {
  if (herois[n] || !tpl[n]) return herois[n];
  const h = criar(n); h.anim = new Anim(h.root, tpl[n].clips, CAMADAS.has(n)); h.g.visible = false; herois[n] = h;
  if (n === 'Monge') douradoPronto();
  if (n === 'Cowboy') {
    const tmp2 = criar('Cowboy'), mx = new THREE.AnimationMixer(tmp2.root);
    mx.clipAction(tpl.Cowboy.clips.find(c => c.name === 'Aim')).play(); mx.update(0); tmp2.g.updateMatrixWorld(true);
    tmp2.sock('MuzzleSocket').getWorldPosition(C.muz); scene.remove(tmp2.g);
  }
  if (n === 'Arqueira' && !Ar.mao) { Ar.mao = flechaMalha(false); Ar.mao.visible = false; scene.add(Ar.mao); }
  return h;
}
let trocando = null;
async function trocar(n) {
  if (heroi?.nome === n || !HEROIS.includes(n)) return;
  if (heroi) { cancelarBasico(); AA.fase = 'livre'; AA.alvo = null; fecharMira(); }
  if (!tpl[n]) {
    if (trocando) return;
    trocando = n; mensagem(`Chamando ${NOME_HEROI[n]}…`, 4);
    try { await carregar([n]); } catch (e) { console.warn('herói:', e); trocando = null; mensagem('Não deu para baixar o herói. Tente de novo.', 2.4); return; }
    trocando = null; mensagem('', 0);
    if (heroi?.nome === n) return;
  }
  prepararHeroi(n); trocarJa(n);
}
function trocarJa(n) {
  if (heroi?.nome === n) return;
  if (heroi) heroi.g.visible = false;
  heroi = herois[n]; heroi.g.visible = true;
  heroi.anim.soltar(); heroi.anim.setLoco('Idle'); heroi.anim.cortar(); // the hero just appeared: no blend from a stale (bind) pose
  C.esq = null; C.recarga = 0; C.acao = 0; Mg.ocupado = 0; H.iframes = 0; soltarDinamite();
  Mo.ocupado = Mo.preso = 0; Mo.salto = null; if (Mo.douradoOn) fimDourado(false);
  Gu.ocupado = Gu.preso = 0; Gu.investida = null; Gu.giro = null; Gu.postura = Math.min(Gu.postura, T); Ar.acao = Ar.prox = 0; Ar.recuo = null; Dr.ocupado = Dr.preso = 0;
  pararNinja();
  if (montado) montar(false);
  if (!H.vivo) { heroi.anim.tocar('Die', .01); heroi.anim.cortar(); }
  if (SAVE.heroi !== n) { SAVE.heroi = n; salvar(); }
  const fm = H.manaMax ? H.mana / H.manaMax : 1; // each hero has its own mana pool: keep the same fraction when switching
  hudHeroi(); recalcular();
  if (Number.isFinite(fm)) H.mana = Math.min(H.manaMax, fm * H.manaMax);
  avisarLobby(); ONLINE.sala?.atualizar({heroi:n});
}
function muzzle() { heroi.g.position.copy(H.pos); heroi.g.rotation.y = H.rot; heroi.g.updateMatrixWorld(true); return heroi.g.localToWorld(C.muz.clone()); }
const ocupadoCow = () => C.recarga > 0 || C.esq || C.acao > T;
function alvoNaLinha(o, dir, alcance = ALCANCE.Cowboy.habilidades[0]) {
  let alvo = null, perto = alcance;
  for (const e of esqs) {
    if (e.morto || e.estado === 'subindo') continue;
    const v = e.g.position.clone().sub(H.pos), proj = v.dot(dir);
    if (proj <= 0 || proj > perto) continue;
    const lat = Math.sqrt(Math.max(0, v.lengthSq() - proj * proj));
    if (lat < Math.max(.42, Math.tan(.07) * proj)) { perto = proj; alvo = e; }
  }
  return {alvo, perto};
}
function atirar() {
  if (!H.vivo || heroi.nome !== 'Cowboy' || ocupadoCow() || T < C.prox) return false;
  if (C.balas <= 0) { recarregar(); return false; }
  H.rot = H.alvoRot = angulo(H.mira); H.miraAte = T + 1.1;
  const cabeca = C.balas === 1, vel = VEL_HABILIDADE_Q.Cowboy; C.balas--; C.prox = T + .27 / vel; hudBalas();
  tocarHabilidadeQ('Shoot');
  const o = muzzle(), dir = frente(H.rot), lim = alcanceLivre(o, dir, ALCANCE.Cowboy.habilidades[0], 0), {alvo, perto} = alvoNaLinha(o, dir, lim);
  const fim = o.clone().addScaledVector(dir, alvo ? perto : lim); fim.y = alvo ? o.y * .85 : o.y;
  tracer(o, fim); flash(o); FX.faiscas(o, 'tiro', 4, 1.2, dir);
  FX.emitir('solido', {x:o.x, y:o.y, z:o.z, vx:dir.x * .6, vy:.5, vz:dir.z * .6, arr:2, vida:.7, s0:.08, s1:.3, pal:'fumacaClara', a:.75, chao:false});
  if (alvo) { alvo.dano(cabeca ? 90 : 26, cabeca); FX.impacto(fim, cabeca ? 'raiva' : 'tiro', cabeca ? 1.5 : .8, dir);
    if (cabeca) { mensagem('Na cabeça!', 1.0); FX.estrelas(fim, 'ouro', 3, .4, .6, .45); } }
  if (C.balas === 0) agendar(.3, recarregar);
  return true;
}
function recarregar() {
  if (!H.vivo || heroi.nome !== 'Cowboy' || ocupadoCow() || C.balas >= 6) return;
  C.recarga = heroi.anim.tocar('Reload');
  agendar(META.Cowboy.clips.Reload.ammo_s, () => { if (C.recarga > 0) { C.balas = 6; hudBalas(); } });
}
function esquivar() {
  if (!H.vivo || heroi.nome !== 'Cowboy' || C.esq || C.acao > T) return false;
  // salto mortal para a frente, na direção do mouse (ou do joystick, no toque)
  const dir = new THREE.Vector3(H.mira.x - H.pos.x, 0, H.mira.z - H.pos.z);
  if (dir.lengthSq() < .04) dir.copy(frente(H.rot)); dir.normalize();
  H.rot = H.alvoRot = Math.atan2(dir.x, dir.z);
  const dur = heroi.anim.tocar('Dodge', .06);
  C.esq = {t:0, dur, de:H.pos.clone(), dir, dist:alcanceLivre(H.pos, dir, ALCANCE.Cowboy.habilidades[1])}; H.iframes = dur; C.recarga = 0;
  FX.poeira(H.pos, 6, .4, 'poeira', .9);
  return true;
}
// 3: dinamite — pega no cinto, arremessa em arco, quica e explode
function soltarDinamite() { if (C.dina?.g.parent) C.dina.g.parent.remove(C.dina.g); if (C.dina) C.dina.g.visible = false; }
function dinamite() {
  if (!H.vivo || heroi.nome !== 'Cowboy' || ocupadoCow()) return false;
  const alvo = noAlcance(H.mira, ALCANCE.Cowboy.habilidades[2], 2.5), ev = META.Cowboy.clips.Throw;
  H.rot = H.alvoRot = angulo(alvo); H.miraAte = 0;
  C.acao = T + heroi.anim.tocar('Throw', .08);
  agendar(ev.grab_s, () => { if (heroi.nome !== 'Cowboy' || !H.vivo) return; const mao = heroi.sock('LeftHand'); mao.add(C.dina.g); C.dina.g.position.set(0, .09, 0); C.dina.g.rotation.set(0, 0, 0); C.dina.g.scale.setScalar(1.25); C.dina.g.visible = true; });
  agendar(ev.release_s, () => {
    if (heroi.nome !== 'Cowboy' || !H.vivo) { soltarDinamite(); return; }
    const p0 = C.dina.g.getWorldPosition(new THREE.Vector3()); soltarDinamite();
    const g = C.dina.g.clone(); g.visible = true; g.position.copy(p0); scene.add(g);
    dinas.push({g, p0, p1:new THREE.Vector3(alvo.x, .12, alvo.z), t0:T, t1:T + .7, bum:T + 1.15, faisca:g.children[g.children.length - 1]});
  });
  return true;
}
function atualizarDinamites() {
  for (let i = dinas.length - 1; i >= 0; i--) {
    const d = dinas[i];
    if (T < d.t1) { const u = (T - d.t0) / (d.t1 - d.t0); d.g.position.lerpVectors(d.p0, d.p1, u); d.g.position.y += Math.sin(Math.PI * u) * 2.2; d.g.rotation.x = T * 11; d.g.rotation.z = T * 5; }
    else { const u = Math.min(1, (T - d.t1) / .3); d.g.position.copy(d.p1); d.g.position.y = .12 + .25 * Math.sin(Math.PI * u) * (1 - u); d.g.rotation.set(Math.PI / 2, T * 2, 0); }
    if (d.faisca?.scale) d.faisca.scale.setScalar(.7 + Math.random() * 1.4);
    if (T >= (d.proxFX || d.t0)) { d.proxFX = T + .12; FX.emitir('brilho', {x:d.g.position.x, y:d.g.position.y + .2, z:d.g.position.z, vx:rr(-1, 1), vy:rr(.8, 2.2), vz:rr(-1, 1), g:6, vida:rr(.2, .4), s0:.13, s1:.03,
      forma:'streak', estica:4, orienta:true, pal:'tiro', modo:'some'});
    if (Math.random() < .25) FX.emitir('brilho', {x:d.g.position.x, y:d.g.position.y + .25, z:d.g.position.z, vida:.16, s0:.3, s1:.05, forma:'star', rot:Math.random(), pal:'luz'}); }
    if (T >= d.bum) {
      scene.remove(d.g); dinas.splice(i, 1);
      const p = new THREE.Vector3(d.p1.x, .4, d.p1.z);
      FX.explosao(p, {r:1.1, terra:true, n:12, faiscas:10, estrelas:2}); poeiraEm(p, 18); tremor = Math.max(tremor, d.visual ? .25 : .5); queimado(p, 1.2);
      if (d.visual) continue;
      for (const e of esqs) { if (e.morto || e.estado === 'subindo') continue; const dd = Math.hypot(e.g.position.x - p.x, e.g.position.z - p.z); if (dd < 3.2) { e.dano(Math.round(100 - 40 * dd / 3.2), false, false, '#ffb36a'); e.empurrar(p, 4.5 * (1 - dd / 3.2)); } }
      const dh = Math.hypot(H.pos.x - p.x, H.pos.z - p.z); if (dh < 2.2 && heroi.nome === 'Cowboy') ferir(12, null, EST.nivel);
    }
  }
}
// 4: olho morto — o tempo quase para, até seis mortos ficam marcados e levam um tiro cada
function olhoMorto() {
  if (!H.vivo || heroi.nome !== 'Cowboy' || ocupadoCow()) return false;
  const vivos = esqs.filter(e => !e.morto && e.estado !== 'subindo' && e.g.position.distanceTo(H.pos) < ALCANCE.Cowboy.habilidades[3] && linhaLivre(H.pos, e.g.position)).sort((a, b) => a.g.position.distanceTo(H.pos) - b.g.position.distanceTo(H.pos)).slice(0, 6);
  if (!vivos.length) { mensagem('Nenhum morto à vista', 1.2); return false; }
  const ev = META.Cowboy.clips.DeadEye, dur = META.Cowboy.clips.DeadEye.seconds;
  H.rot = H.alvoRot = angulo(vivos[0].g.position);
  C.acao = T + heroi.anim.tocar('DeadEye', .08); C.recarga = 0; H.iframes = dur;
  lento = .16; lentoAte = T + dur;
  $('#olho').style.opacity = 1; $('#olhoTint').style.opacity = 1; mensagem('Olho morto', 1.2);
  FX.clarao(H.pos.clone().setY(1.3), 3, 'raiva', .35); FX.onda(H.pos, 7, 'raiva', .7, .25);
  for (const e of vivos) { const m = document.createElement('em'); m.textContent = '✕'; popEl.appendChild(m); marcas.push({el:m, e}); FX.circulo(e.g.position, 1, 'raiva', dur + .4, 2.5, 1.2); }
  ev.shots_s.forEach((ts, k) => agendar(ts, () => {
    if (!H.vivo || heroi.nome !== 'Cowboy') return;
    const alvo = vivos[k % vivos.length];
    if (alvo.morto) return;
    H.rot = H.alvoRot = angulo(alvo.g.position);
    const o = heroi.sock('MuzzleSocket').getWorldPosition(new THREE.Vector3()), fim = alvo.g.position.clone(); fim.y = 1.55;
    tracer(o, fim); flash(o); alvo.dano(160, true); FX.impacto(fim, 'raiva', 1.7); FX.estrelas(fim, 'ouro', 3, .4, .5, .5);
    tremor = Math.max(tremor, .2);
  }));
  agendar(dur, () => { lento = 1; $('#olho').style.opacity = 0; $('#olhoTint').style.opacity = 0; C.balas = 6; hudBalas(); for (const m of marcas) m.el.remove(); marcas.length = 0; });
  return true;
}
// mago
function lancarFogo(alvo) {
  if (!H.vivo || heroi.nome !== 'Mago' || Mg.ocupado > T) return false;
  H.rot = H.alvoRot = angulo(alvo); let p = ateParede(H.pos, noAlcance(alvo, ALCANCE.Mago.habilidades[0], 1.2), .3);
  if (Math.hypot(p.x - H.pos.x, p.z - H.pos.z) < 1.2) p = ateParede(H.pos, H.pos.clone().addScaledVector(frente(H.rot), 4), .3);
  const {dur, vel} = tocarHabilidadeQ('Cast'); Mg.ocupado = T + dur / vel;
  agendar(META.Mago.clips.Cast.release_s / vel, () => {
    if (!H.vivo || heroi.nome !== 'Mago') return;
    const o = heroi.sock('OrbSocket').getWorldPosition(new THREE.Vector3()), forte = Mg.buff > T;
    const b = new THREE.Vector3(p.x, .55, p.z); FX.clarao(o, .9, 'fogo', .15); FX.estrelas(o, 'fogo', 2, .15, .3, .3);
    bolas.push({a:o, b, t0:T, t1:T + o.distanceTo(b) / 13, forte});
  });
  return true;
}
function gelo() {
  if (!H.vivo || heroi.nome !== 'Mago' || Mg.ocupado > T) return false;
  Mg.ocupado = T + heroi.anim.tocar('CastArea');
  agendar(META.Mago.clips.CastArea.impact_s, () => {
    if (!H.vivo || heroi.nome !== 'Mago') return;
    const c = H.pos.clone().addScaledVector(frente(H.rot), .5); c.y = .03;
    const g = new THREE.Group(); g.position.copy(c); scene.add(g);
    const anel = new THREE.Mesh(new THREE.TorusGeometry(1, .05, 4, 32).rotateX(Math.PI / 2), brilho('#bfeaff', 1.6)); anel.material.transparent = true; g.add(anel);
    const mg = new THREE.MeshLambertMaterial({color:'#9fdcff', emissive:'#2a6a9a', emissiveIntensity:.8});
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, r = 1.2 + (k % 3) * .55; const s = new THREE.Mesh(new THREE.ConeGeometry(.12, .55, 4), mg); s.position.set(Math.cos(a) * r, .2, Math.sin(a) * r); s.rotation.set(.25 * Math.sin(a), 0, -.25 * Math.cos(a)); g.add(s); }
    fx.push({g, anel, t:0, dur:1.4, tipo:'gelo'}); geloFX(c);
    for (const e of esqs) if (!e.morto && e.estado !== 'subindo' && e.g.position.distanceTo(c) < 2.9) { e.dano(30); e.lentificar(2.5); }
  });
  return true;
}
function buff() {
  if (!H.vivo || heroi.nome !== 'Mago' || Mg.ocupado > T) return false;
  if (Mg.buff > T) { mensagem('Os orbes já estão girando', 1.2); return false; }
  Mg.ocupado = T + heroi.anim.tocar('CastBuff');
  agendar(META.Mago.clips.CastBuff.buff_s, () => {
    if (!H.vivo || heroi.nome !== 'Mago') return;
    Mg.buff = T + BUFF_DUR; Mg.buffT0 = T; Mg.buffOn = true;
    heroi.sock('OrbSocket').getWorldPosition(Mg.orbe); buffFX(H.pos, Mg.orbe);
    mensagem('Fogo dobrado por 60 s!', 1.8);
  });
  return true;
}
// 4: chuva de meteoros — levita, canaliza (o céu fica vermelho), bate o cajado e os meteoros caem na área
const runas = (() => {
  const g = new THREE.Group(); const m = brilho('#ff6a2a', 2.2); m.transparent = true; m.opacity = 0; m.depthWrite = false;
  g.add(new THREE.Mesh(new THREE.RingGeometry(5.3, 5.5, 64).rotateX(-Math.PI / 2), m));
  g.add(new THREE.Mesh(new THREE.RingGeometry(4.6, 4.7, 64).rotateX(-Math.PI / 2), m));
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, s = new THREE.Mesh(new THREE.CircleGeometry(.22, 3).rotateX(-Math.PI / 2), m); s.position.set(Math.cos(a) * 5, 0, Math.sin(a) * 5); s.rotation.y = -a; g.add(s); }
  g.position.y = .06; g.visible = false; scene.add(g); return {g, m};
})();
function chuva() {
  if (!H.vivo || heroi.nome !== 'Mago' || Mg.ocupado > T) return false;
  const alvo = noAlcance(H.mira, ALCANCE.Mago.habilidades[3], 3), ev = META.Mago.clips.CastUltimate;
  H.rot = H.alvoRot = angulo(alvo);
  Mg.ocupado = T + heroi.anim.tocar('CastUltimate', .08);
  Mg.ult = {alvo, t0:T, canal:T + ev.channel_s[0], golpe:T + ev.impact_s, fim:T + ev.impact_s + 3.2};
  FX.circulo(alvo, 5.6, 'fogo', ev.impact_s + 3.6, .3, 1.1); FX.subir(H.pos, 'brasa', 26, 1, 'dot', 2.6, .13);
  mensagem('Chuva de meteoros!', 1.6);
  agendar(ev.impact_s, () => {
    if (!H.vivo || heroi.nome !== 'Mago') return;
    tremor = Math.max(tremor, .6); poeiraEm(H.pos.clone().addScaledVector(frente(H.rot), .7), 30);
    FX.onda(H.pos, 3.2, 'fogo', .5); FX.clarao(H.pos.clone().setY(1.2), 2.6, 'fogo', .3);
    for (let k = 0; k < 18; k++) {
      const t0 = T + .15 + k * .15 + rr(0, .06);
      chuvas.push({t0, ponto:null, alvo});
    }
  });
  return true;
}
function atualizarChuva() {
  const u = Mg.ult;
  let alvoCeu = 0;
  if (u) {
    if (T > u.canal - .2 && T < u.fim) alvoCeu = 1;
    const a = Math.min(1, Math.max(0, (T - u.t0) / .6)) * (T > u.fim ? Math.max(0, 1 - (T - u.fim) / .6) : 1);
    runas.m.opacity = .85 * a; runas.g.rotation.y = T * .4; runas.g.scale.setScalar(.9 + .1 * Math.sin(T * 6));
    if (T > u.fim + .6) { Mg.ult = null; runas.g.visible = false; }
  }
  ceuSangue += (alvoCeu - ceuSangue) * Math.min(1, 1 / 60 * 3);
  for (let i = chuvas.length - 1; i >= 0; i--) {
    const c = chuvas[i];
    if (!c.ponto && T >= c.t0) {
      const vivos = esqs.filter(e => !e.morto && e.estado !== 'subindo' && e.g.position.distanceTo(c.alvo) < 5.5);
      if (vivos.length && Math.random() < .65) { const e = vivos[Math.floor(Math.random() * vivos.length)]; c.ponto = e.g.position.clone(); c.ponto.x += rr(-.4, .4); c.ponto.z += rr(-.4, .4); }
      else { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 5.2; c.ponto = new THREE.Vector3(c.alvo.x + Math.cos(a) * r, 0, c.alvo.z + Math.sin(a) * r); }
      c.ponto.y = .4; c.de = c.ponto.clone().add(new THREE.Vector3(-3.5, 13, -5)); c.t1 = T + .5;
      bolas.push({a:c.de, b:c.ponto, t0:T, t1:c.t1, forte:true, rocha:true, meteoro:true});
      alvoMeteoro(c.ponto, .5);
      chuvas.splice(i, 1);
    }
  }
}
const marcaGeo = new THREE.RingGeometry(.85, 1, 28).rotateX(-Math.PI / 2);
const discoGeo = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
const matAlvo = brilho('#ff4a1a', 2.4); matAlvo.transparent = true; matAlvo.depthWrite = false;
const matQueimado = new THREE.MeshBasicMaterial({color:'#0b0705', transparent:true, depthWrite:false});
function alvoMeteoro(p, dur) {
  const g = new THREE.Group(), anel = new THREE.Mesh(marcaGeo, matAlvo.clone()), miolo = new THREE.Mesh(discoGeo, matAlvo.clone());
  anel.material.opacity = 0; miolo.material.opacity = 0; g.add(anel, miolo);
  g.position.set(p.x, .07, p.z); g.renderOrder = 3; scene.add(g); fx.push({g, anel, miolo, t:0, dur, tipo:'alvo'});
}
function queimado(p, r) {
  const m = new THREE.Mesh(discoGeo, matQueimado.clone()); m.scale.setScalar(r); m.rotation.y = Math.random() * 6.28;
  m.position.set(p.x, .045 + Math.random() * .01, p.z); m.renderOrder = 1; scene.add(m); fx.push({g:m, t:0, dur:7, tipo:'queimado'});
}
function aviso(raio, leque) {
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({color:'#e0301e', transparent:true, opacity:.3, depthWrite:false});
  const geo = new THREE.CircleGeometry(raio, 24, -Math.PI / 2 - leque * Math.PI / 360, leque * Math.PI / 180);
  g.add(new THREE.Mesh(geo.rotateX(-Math.PI / 2), m));
  const f = new THREE.Mesh(geo.clone(), m.clone()); f.material.opacity = .35; f.scale.setScalar(.01); g.add(f); g.fill = f;
  g.position.y = .04; g.renderOrder = 2; return g;
}


// ---------------------------------------------------------------- Monge: palmas de chi
const texPalma = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  const rret = (x0, y0, w, h, r) => { x.beginPath(); x.moveTo(x0 + r, y0); x.arcTo(x0 + w, y0, x0 + w, y0 + h, r); x.arcTo(x0 + w, y0 + h, x0, y0 + h, r);
    x.arcTo(x0, y0 + h, x0, y0, r); x.arcTo(x0, y0, x0 + w, y0, r); x.closePath(); x.fill(); };
  const mao = (blur, cor, alfa) => {
    x.save(); x.shadowColor = cor; x.shadowBlur = blur; x.fillStyle = cor; x.strokeStyle = cor; x.globalAlpha = alfa; x.lineCap = 'round';
    rret(80, 118, 98, 96, 30);
    for (const [x0, y0, x1, y1, w] of [[98, 124, 92, 48, 22], [121, 120, 121, 30, 23], [144, 122, 150, 38, 22], [165, 130, 178, 64, 19]]) {
      x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); }
    x.lineWidth = 24; x.beginPath(); x.moveTo(90, 182); x.lineTo(46, 132); x.stroke();
    x.restore();
  };
  x.globalCompositeOperation = 'lighter';
  mao(30, '#ff9d1a', .5); mao(12, '#ffcf5a', .75); mao(0, '#fff1c0', .7);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const geoPalma = new THREE.PlaneGeometry(1, 1), geoAnel = new THREE.RingGeometry(.86, 1, 48).rotateX(-Math.PI / 2);
const geoPilar = new THREE.CylinderGeometry(.95, .95, 7, 28, 1, true);
const matPalma = new THREE.MeshBasicMaterial({map:texPalma, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, toneMapped:false,
  color:new THREE.Color(1.15, .85, .42), side:THREE.DoubleSide});
const GEO_COMP = new Set([geoPalma, geoAnel, geoPilar]);
const vTmp = new THREE.Vector3();
function palmaFantasma(p, dir, tam = .9, voo = 1.6, dur = .28, rolo = 0) {
  const m = new THREE.Mesh(geoPalma, matPalma.clone()); m.position.copy(p); m.lookAt(vTmp.copy(p).add(dir)); m.rotateZ(rolo);
  m.scale.setScalar(tam * .6); m.material.opacity = 0; m.renderOrder = 7; scene.add(m);
  fx.push({g:m, t:0, dur, tipo:'palma', de:p.clone(), dir:dir.clone(), voo, tam});
}
function marcaPalma(p, rot, tam = 2.6, dur = 2.6) {
  const g = new THREE.Group(), m = new THREE.Mesh(geoPalma, matPalma.clone()); m.rotation.set(-Math.PI / 2, 0, Math.PI); g.add(m);
  g.rotation.y = rot; g.position.set(p.x, .07, p.z); g.scale.setScalar(tam); m.renderOrder = 3; scene.add(g);
  fx.push({g, m, t:0, dur, tipo:'marca', tam});
}
// anel de choque no chão (cor: nome de paleta do FX ou uma das cores antigas)
function ondaChao(p, r1, dur = .45, cor = 'ouro') { FX.onda(p, r1, PAL_COR[cor] || cor, dur); }
function pilarOuro(p) { FX.coluna(p, 1.05, 6.5, 'ouro', 1.2); }
function faiscasOuro(p, n, forca = 1) {
  const q = new THREE.Vector3(p.x, Math.max(p.y, .6), p.z);
  FX.faiscas(q, 'ouro', Math.ceil(n * .5), forca); FX.estrelas(q, 'ouro', Math.ceil(n / 7), .9 * forca, 1, .35);
}
const ouroAtivo = () => heroi.nome === 'Monge' && Mo.dourado > T;
// ---- efeitos compostos (os mesmos para o herói daqui e para quem está na dupla)
function geloFX(c) {
  FX.circulo(c, 3, 'gelo', 1.3, .5); FX.onda(c, 3.3, 'gelo', .55, .3);
  FX.explosao(new THREE.Vector3(c.x, .4, c.z), {pal:'gelo', solido:'neve', r:.9, fumaca:false, brasa:'neve', onda:false, estrelas:6});
  FX.estrelas(new THREE.Vector3(c.x, .6, c.z), 'gelo', 8, 2.6, .5, .35);
}
function buffFX(p, orbe) {
  FX.circulo(p, 2, 'fogo', 1.3, 1); FX.onda(p, 2.6, 'fogo', .5);
  FX.explosao(orbe, {r:.55, fumaca:false, onda:false, faiscas:10, estrelas:3}); FX.subir(p, 'brasa', 18, .9, 'dot', 2.2, .13);
}
function saltoFX(p, ouro) { FX.circulo(p, ouro ? 3.4 : 2.8, 'ouro', 1, .8); FX.detritos(p, 8, 'terra', 1); FX.clarao(new THREE.Vector3(p.x, .5, p.z), 2, 'ouro', .2); }
function douradoFX(p) { FX.circulo(p, 3.8, 'ouro', 1.8, .6); FX.explosao(new THREE.Vector3(p.x, 1, p.z), {pal:'ouro', r:.7, fumaca:false, onda:false, brasa:'ouro', bSolido:.5, n:10}); }
// acerta os mortos num cone à frente do monge; o corpo dourado dobra o dano e aumenta o alcance
function golpeMonge(alcance, cone, dano, empurrao, mudo = false) {
  const f = frente(H.rot), ouro = ouroAtivo(), alc = alcance + (ouro ? .5 : 0), cosc = Math.cos(cone * Math.PI / 180);
  let n = 0;
  for (const e of esqs) {
    if (e.morto || e.estado === 'subindo') continue;
    vTmp.copy(e.g.position).sub(H.pos); vTmp.y = 0; const d = vTmp.length();
    if (d > alc + e.T.raio || (d > .35 && vTmp.normalize().dot(f) < cosc)) continue;
    e.dano(dano * (ouro ? 2 : 1), false, ouro, ouro ? '#ffd36a' : '#ffe9b0', mudo); if (empurrao) e.empurrar(H.pos, empurrao); n++;
  }
  return n;
}
function maoMundo(lado) { return heroi.sock(lado > 0 ? 'PalmL' : 'PalmR').getWorldPosition(new THREE.Vector3()); }
function virarParaMira() { const d = vTmp.set(H.mira.x - H.pos.x, 0, H.mira.z - H.pos.z); if (d.lengthSq() > .04) H.rot = H.alvoRot = Math.atan2(d.x, d.z); }
// 1: palmas — direita, esquerda e palma dupla; cliques seguidos emendam o combo
function palmas() {
  if (!H.vivo || heroi.nome !== 'Monge' || Mo.ocupado > T || Mo.salto) return false;
  Mo.combo = T - Mo.fimGolpe < .55 ? (Mo.combo + 1) % 3 : 0;
  const clip = ['Palm1', 'Palm2', 'Palm3'][Mo.combo], ev = META.Monge.clips[clip];
  virarParaMira();
  const ouro = ouroAtivo(), {dur, vel} = tocarHabilidadeQ(clip, .05, ouro ? 1.25 : 1);
  Mo.ocupado = T + dur * .74 / vel; Mo.preso = T + dur * .5 / vel; Mo.fimGolpe = Mo.ocupado;
  const combo = Mo.combo;
  agendar(ev.hit_s / vel, () => {
    if (heroi.nome !== 'Monge' || !H.vivo) return;
    const f = frente(H.rot), ouro = ouroAtivo();
    if (combo < 2) {
      const p = maoMundo(combo === 0 ? -1 : 1);
      palmaFantasma(p, f, ouro ? 1.25 : .9, ouro ? 2.2 : 1.6, .3, rr(-.2, .2));
      FX.impacto(p.clone().addScaledVector(f, ouro ? 1.6 : 1.2), 'ouro', ouro ? 1.1 : .8, f);
      golpeMonge(ev.range_m, 45, 24, 1.2);
    } else {
      const c = maoMundo(-1).add(maoMundo(1)).multiplyScalar(.5);
      palmaFantasma(c, f, ouro ? 2.1 : 1.6, ouro ? 2.8 : 2.2, .38);
      palmaFantasma(maoMundo(-1), f, .8, 1.4, .26, .3); palmaFantasma(maoMundo(1), f, .8, 1.4, .26, -.3);
      ondaChao(H.pos.clone().addScaledVector(f, 1.3), 1.8, .35); FX.impacto(c.clone().addScaledVector(f, 1.6), 'ouro', 1.6, f); FX.poeira(H.pos.clone().addScaledVector(f, 1.3), 6, .5);
      golpeMonge(ev.range_m, 62, 38, 4); tremor = Math.max(tremor, .25);
    }
  });
  return true;
}
// 2: cem palmas — rajada de palmas fantasmas num cone à frente
function cemPalmas() {
  if (!H.vivo || heroi.nome !== 'Monge' || Mo.ocupado > T || Mo.salto) return false;
  virarParaMira();
  const ev = META.Monge.clips.Flurry, vel = ouroAtivo() ? 1.2 : 1, dur = heroi.anim.tocar('Flurry', .05);
  heroi.anim.a.Flurry.timeScale = vel;
  Mo.ocupado = T + dur / vel; Mo.preso = T + dur * .92 / vel; Mo.combo = 0;
  mensagem('Cem palmas!', 1.0);
  ev.hits_s.forEach((ts, k) => agendar(ts / vel, () => {
    if (heroi.nome !== 'Monge' || !H.vivo) return;
    const f = frente(H.rot), lado = k % 2 ? 1 : -1, ouro = ouroAtivo();
    for (let j = 0; j < 2; j++) {
      const p = maoMundo(lado).add(new THREE.Vector3(rr(-.35, .35), rr(-.25, .3), rr(-.35, .35)));
      const d = f.clone().applyAxisAngle(Y, rr(-.3, .3));
      palmaFantasma(p, d, ouro ? rr(.66, .9) : rr(.5, .7), rr(1.6, 2.3), .22, rr(-.5, .5));
    }
    if (k % 2 === 0) FX.impacto(H.pos.clone().addScaledVector(f.clone().applyAxisAngle(Y, rr(-.5, .5)), rr(1, 2.2)).setY(rr(.8, 1.5)), 'ouro', .6, f);
    golpeMonge(ev.range_m, 52, 9, .5, k % 4 !== 3);
  }));
  return true;
}
// 3: salto da palma — pula até o mouse e bate a palma no chão
function saltoPalma() {
  if (!H.vivo || heroi.nome !== 'Monge' || Mo.ocupado > T || Mo.salto) return false;
  const ev = META.Monge.clips.Leap, alvo = ateParede(H.pos, noAlcance(H.mira, ev.max_m, 1.5));
  H.rot = H.alvoRot = angulo(alvo);
  const dur = heroi.anim.tocar('Leap', .05);
  Mo.salto = {t:0, dur, ta:ev.takeoff_s, tb:ev.land_s, de:H.pos.clone(), para:alvo}; agendar(ev.takeoff_s, () => FX.poeira(H.pos, 6, .4));
  Mo.ocupado = T + dur * .9; Mo.preso = T + dur * .9; Mo.combo = 0; H.iframes = ev.land_s + .05;
  agendar(ev.land_s, () => {
    if (heroi.nome !== 'Monge' || !H.vivo) return;
    const ouro = ouroAtivo(), p = H.pos.clone().addScaledVector(frente(H.rot), .45);
    marcaPalma(p, H.rot, ouro ? 3.4 : 2.7); ondaChao(p, ouro ? 4.2 : 3.4, .5); poeiraEm(p, 40); faiscasOuro(p, ouro ? 40 : 22); saltoFX(p, ouro);
    tremor = Math.max(tremor, .55);
    for (const e of esqs) { if (e.morto || e.estado === 'subindo') continue; const d = Math.hypot(e.g.position.x - p.x, e.g.position.z - p.z);
      if (d < (ouro ? 3.3 : 2.8)) { e.dano((ouro ? 2 : 1) * Math.round(50 - 18 * d / 2.8), false, ouro, ouro ? '#ffd36a' : '#ffe9b0'); e.empurrar(p, 4.2); } }
  });
  return true;
}
// 4: corpo dourado (suprema) — prece, concentra e explode em ouro: mais dano, mais rápido e muito mais resistente
const DOURADO_DUR = 12;
function corpoDourado() {
  if (!H.vivo || heroi.nome !== 'Monge' || Mo.ocupado > T || Mo.salto || Mo.douradoOn) return false;
  const ev = META.Monge.clips.Golden, dur = heroi.anim.tocar('Golden', .06);
  Mo.ocupado = T + dur; Mo.preso = T + dur * .92; Mo.combo = 0; H.iframes = dur;
  mensagem('Corpo dourado!', 1.6);
  agendar(ev.burst_s * .45, () => { if (heroi.nome === 'Monge' && H.vivo) { faiscasOuro(H.pos, 16, .4); FX.subir(H.pos, 'ouro', 16, .7, 'star', 1.6, .22); } });
  agendar(ev.burst_s, () => {
    if (heroi.nome !== 'Monge' || !H.vivo) return;
    Mo.dourado = T + DOURADO_DUR; Mo.douradoOn = true; dourar(true);
    pilarOuro(H.pos); ondaChao(H.pos, 5.2, .6); ondaChao(H.pos, 3.2, .4, '#fff0b0'); faiscasOuro(H.pos, 70, 1.3); flashOuro = .45; douradoFX(H.pos);
    palmaFantasma(H.pos.clone().add(new THREE.Vector3(0, 2.3, 0)).addScaledVector(frente(H.rot), -.35), new THREE.Vector3(0, .55, .83), 2.2, .25, .9);
    tremor = Math.max(tremor, .6);
    for (const e of esqs) { if (e.morto || e.estado === 'subindo') continue; const d = Math.hypot(e.g.position.x - H.pos.x, e.g.position.z - H.pos.z);
      if (d < 3.6) { e.dano(40, false, true, '#ffd36a'); e.empurrar(H.pos, 6); } }
  });
  return true;
}
function dourar(on) { heroi.root.traverse(o => { if (o.isMesh && (o.material === Mo.mat || o.material === Mo.ouro)) o.material = on ? Mo.ouro : Mo.mat; }); Mo.anel.visible = on; }
function fimDourado(avisar = true) {
  Mo.douradoOn = false; Mo.dourado = Math.min(Mo.dourado, T); Mo.anel.visible = false;
  herois.Monge?.root.traverse(o => { if (o.isMesh && o.material === Mo.ouro) o.material = Mo.mat; });
  if (avisar && heroi.nome === 'Monge' && H.vivo) mensagem('O ouro se apagou', 1.4);
}
function efeitosMonge(dt) {
  if (Mo.douradoOn && (T > Mo.dourado || !H.vivo || heroi.nome !== 'Monge')) fimDourado();
  const on = Mo.douradoOn;
  if (on) {
    Mo.ouro.emissiveIntensity = .26 + .12 * Math.sin(T * 7);
    Mo.anel.position.set(H.pos.x, .07, H.pos.z); Mo.anel.rotation.y = T * 1.5; Mo.anel.scale.setScalar(1 + .06 * Math.sin(T * 5));
    FX.aura(H.pos, dt, 'ouro', 22, .55, 'star', .17, 1.4);
  }
  luzHeroi.color.set(on ? '#ffbf3a' : '#ffd9b0'); luzHeroi.intensity = on ? 2.4 + .5 * Math.sin(T * 7) : 1.4;
  flashOuro = Math.max(0, flashOuro - dt * 1.6); $('#ouroFlash').style.opacity = flashOuro.toFixed(3);
}

// ---------------------------------------------------------------- Guerreiro: espada, escudo e provocação
const PROVOCA_DUR = 6, POSTURA_DEF = .6; // provocado: o monstro caça o guerreiro por 6 s; ele leva 40% menos dano nesse tempo
const matArco = new THREE.MeshBasicMaterial({color:new THREE.Color('#eef4ff').multiplyScalar(1.6), transparent:true, opacity:0,
  blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide, toneMapped:false});
// rastro do golpe: arco deitado na frente do herói (a = metade da abertura, em radianos)
// meia-lua do golpe (FX.corte): varre de um lado para o outro e afina na cauda
function arcoEspada(p, rot, raio, a, cor = 'aco', y = 1.0, dur = .24, giro = 0, dentro = .42, sentido = 1) {
  FX.corte(p, rot, raio, a, PAL_COR[cor] || cor, y, dur * 1.25, sentido, dentro, giro);
}
function faiscas(p, n, cor = [2.4, 1.9, .9], forca = 1) { FX.faiscas(p, cor[1] > cor[0] ? 'natureza' : 'luz', n, forca); }
// acerta quem está num cone à frente (cone em graus, metade da abertura)
function golpeCone(alcance, cone, dano, empurrao, cor) {
  const f = frente(H.rot), cosc = Math.cos(cone * Math.PI / 180);
  let n = 0;
  for (const e of esqs) {
    if (e.morto || e.estado === 'subindo') continue;
    vTmp.copy(e.g.position).sub(H.pos); vTmp.y = 0; const d = vTmp.length();
    if (d > alcance + e.T.raio || (d > .35 && vTmp.normalize().dot(f) < cosc)) continue;
    e.dano(dano, false, false, cor); if (empurrao) e.empurrar(H.pos, empurrao); n++;
    FX.impacto(e.g.position.clone().setY(1.1), 'aco', .8, f);
  }
  return n;
}
function emVolta(p, raio, f) { let n = 0; for (const e of esqs) { if (e.morto || e.estado === 'subindo') continue; const d = d2(e.g.position, p); if (d < raio + e.T.raio) { f(e, d); n++; } } return n; }
const ocupadoGu = () => Gu.ocupado > T || Gu.investida || Gu.giro;
// 1: golpe de espada — corte, revés e golpe de cima; cliques seguidos emendam o combo
function golpeEspada() {
  if (!H.vivo || heroi.nome !== 'Guerreiro' || ocupadoGu()) return false;
  Gu.combo = T - Gu.fimGolpe < .6 ? (Gu.combo + 1) % 3 : 0;
  const clip = ['Slash1', 'Slash2', 'Slash3'][Gu.combo], ev = META.Guerreiro.clips[clip], combo = Gu.combo;
  virarParaMira();
  const {dur, vel} = tocarHabilidadeQ(clip, .05);
  Gu.ocupado = T + dur * .76 / vel; Gu.preso = T + dur * .45 / vel; Gu.fimGolpe = Gu.ocupado;
  agendar(ev.hit_s / vel, () => {
    if (heroi.nome !== 'Guerreiro' || !H.vivo) return;
    if (combo < 2) { arcoEspada(H.pos, H.rot + (combo ? .5 : -.5), 2.1, .95, 'aco', 1, .24, 0, .42, combo ? -1 : 1); golpeCone(ev.range_m, 62, 26, .8); }
    else { const p = H.pos.clone().addScaledVector(frente(H.rot), 1.4); arcoEspada(H.pos, H.rot, 2.5, .5, '#fff4d8', .6);
      ondaChao(p, 2.2, .35, '#fff0c8'); poeiraEm(p, 18); FX.detritos(p, 6, 'terra', .8); FX.impacto(p.clone().setY(.4), 'luz', 1.4);
      golpeCone(ev.range_m, 40, 40, 2.6); tremor = Math.max(tremor, .25); }
  });
  return true;
}
function faiscasEscudo() { const s = heroi.sock('ShieldFace'); if (!s) return; const p = s.getWorldPosition(new THREE.Vector3());
  FX.faiscas(p, 'luz', 12, 1.1); FX.clarao(p, 1, 'luz', .12); FX.estrelas(p, 'luz', 2, .25, .4, .4); FX.luz(p, 5, 4, .12); }
// 2: provocar — bate a espada no escudo duas vezes e ruge: todo monstro a até 9 m passa a caçar o guerreiro
function provocar() {
  if (!H.vivo || heroi.nome !== 'Guerreiro' || ocupadoGu()) return false;
  const ev = META.Guerreiro.clips.Taunt, dur = heroi.anim.tocar('Taunt', .06);
  Gu.ocupado = T + dur * .8; Gu.preso = T + dur * .62; Gu.combo = 0;
  for (const t of ev.clang_s) agendar(t, () => { if (heroi.nome === 'Guerreiro' && H.vivo) { faiscasEscudo(); tremor = Math.max(tremor, .08); } });
  agendar(ev.roar_s, () => {
    if (heroi.nome !== 'Guerreiro' || !H.vivo) return;
    Gu.postura = T + PROVOCA_DUR;
    const n = emVolta(H.pos, ev.range_m, e => e.provocar(null, PROVOCA_DUR));
    rugido(H.pos, ev.range_m);
    mensagem(n ? `Provocou ${n} ${n > 1 ? 'monstros' : 'monstro'}!` : 'Provocação: nenhum monstro perto', 1.4);
  });
  return true;
}
function rugido(p, raio) {
  FX.onda(p, raio, 'raiva', .7, .3); FX.onda(p, raio * .55, 'fogo', .45); FX.circulo(p, 2.4, 'raiva', 1.1, 1.4); tremor = Math.max(tremor, .3);
  for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283, v = rr(4.5, 6.5);
    FX.emitir('brilho', {x:p.x + Math.cos(a) * .5, y:rr(.5, 1.6), z:p.z + Math.sin(a) * .5, vx:Math.cos(a) * v, vz:Math.sin(a) * v, arr:2, vida:rr(.35, .55), s0:.55, s1:.2, forma:'streak', estica:6, orienta:true, pal:'raiva', modo:'some'}); }
  for (let i = 0; i < 10; i++) { const a = Math.random() * 6.28, v = rr(1.5, 3);
    FX.emitir('solido', {x:p.x, y:rr(.7, 1.6), z:p.z, vx:Math.cos(a) * v, vy:rr(.5, 1.5), vz:Math.sin(a) * v, arr:3, vida:rr(.4, .7), s0:.3, s1:.55, pal:'raiva', u0:.2, u1:.95}); }
}
// 3: investida com o escudo — corre até 6 m para o mouse; quem estiver no caminho leva 35, é empurrado e fica atordoado
function investida() {
  if (!H.vivo || heroi.nome !== 'Guerreiro' || ocupadoGu()) return false;
  const ev = META.Guerreiro.clips.Charge, alvo = ateParede(H.pos, noAlcance(H.mira, ev.max_m, 2.5));
  H.rot = H.alvoRot = angulo(alvo);
  const dur = heroi.anim.tocar('Charge', .05);
  Gu.investida = {t:0, dur, ta:ev.dash_s[0], tb:ev.dash_s[1], de:H.pos.clone(), para:alvo, ja:new Set()};
  Gu.ocupado = T + dur * .95; Gu.preso = T + dur; Gu.combo = 0; H.iframes = ev.dash_s[1];
  agendar(ev.bash_s, () => {
    if (heroi.nome !== 'Guerreiro' || !H.vivo) return;
    const p = H.pos.clone().addScaledVector(frente(H.rot), 1.1); ondaChao(p, 2, .35, '#ffe0a0'); faiscasEscudo(); tremor = Math.max(tremor, .3);
    FX.impacto(p.clone().setY(1), 'luz', 1.5, frente(H.rot)); FX.poeira(p, 6, .5);
    emVolta(p, 1.5, e => { if (Gu.investida?.ja.has(e)) return; e.dano(20); e.empurrar(H.pos, 3); e.atordoar(1.2); });
  });
  return true;
}
function passoInvestida(dt) {
  const s = Gu.investida; s.t += dt; const u = Math.min(1, Math.max(0, (s.t - s.ta) / (s.tb - s.ta)));
  H.pos.copy(s.de).lerp(s.para, u * u * (3 - 2 * u)); H.vel = 0;
  if (s.t > s.ta && s.t < s.tb) {
    if (Math.random() < .5) FX.poeira(H.pos, 1, .3, 'poeira', .7);
    const f = frente(H.rot); FX.emitir('brilho', {x:H.pos.x + rr(-.3, .3), y:rr(.5, 1.6), z:H.pos.z + rr(-.3, .3), vx:-f.x * 5, vz:-f.z * 5, arr:4, vida:.22, s0:.42, s1:.1,
      forma:'streak', estica:7, orienta:true, pal:'vento', a:.7, modo:'some'});
    for (const e of esqs) {
      if (e.morto || e.estado === 'subindo' || s.ja.has(e) || d2(e.g.position, H.pos) > 1.1 + e.T.raio) continue;
      s.ja.add(e); e.dano(35); e.atordoar(1.5);
      const lado = vTmp.copy(e.g.position).sub(H.pos), f = frente(H.rot), cr = lado.x * f.z - lado.z * f.x;
      e.empurrar(H.pos.clone().addScaledVector(new THREE.Vector3(f.z, 0, -f.x), cr > 0 ? -1 : 1), 3.2); FX.impacto(e.g.position.clone().setY(1), 'luz', 1.1, f);
    }
  }
  if (s.t >= s.dur) Gu.investida = null;
}
// 4: redemoinho de aço (suprema) — três voltas com a espada aberta: 6 golpes de 30 em volta; dá para andar devagar
function redemoinho() {
  if (!H.vivo || heroi.nome !== 'Guerreiro' || ocupadoGu()) return false;
  const ev = META.Guerreiro.clips.Spin, dur = heroi.anim.tocar('Spin', .05);
  Gu.giro = {fim:T + dur, ini:T + ev.spin_s[0], para:T + ev.spin_s[1]}; Gu.ocupado = T + dur; Gu.combo = 0;
  mensagem('Redemoinho de aço!', 1.2);
  ev.hits_s.forEach(ts => agendar(ts, () => {
    if (heroi.nome !== 'Guerreiro' || !H.vivo || !Gu.giro) return;
    arcoEspada(H.pos, Math.random() * 6.28, ev.range_m + .2, 1.9, '#cfe0ff', 1.05, .28, 9, .72);
    emVolta(H.pos, ev.range_m, e => { e.dano(30, false, false, '#e8f0ff'); e.empurrar(H.pos, 1.4); });
    tremor = Math.max(tremor, .12);
  }));
  return true;
}
const auraGu = (() => {
  const m = new THREE.Mesh(new THREE.RingGeometry(.66, .9, 40).rotateX(-Math.PI / 2), brilho('#ff5a3a', 1.5));
  m.material.transparent = true; m.material.opacity = .45; m.material.depthWrite = false; m.material.blending = THREE.AdditiveBlending; m.visible = false; scene.add(m); return m;
})();
function efeitosGuerreiro(dt) {
  const on = heroi.nome === 'Guerreiro' && H.vivo && Gu.postura > T;
  auraGu.visible = on;
  if (on) { auraGu.position.set(H.pos.x, .07, H.pos.z); auraGu.rotation.y = -T * 1.2; const k = Math.min(1, (Gu.postura - T) / .5); auraGu.material.opacity = .45 * k; }
  if (heroi.nome === 'Guerreiro' && Gu.giro && T > Gu.giro.ini && T < Gu.giro.para) {
    FX.vento(H.pos, dt, 1.7, 50, 'vento');
    if (Math.random() < dt * 8) { const a = Math.random() * 6.28; FX.poeira(H.pos.clone().add(new THREE.Vector3(Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4)), 1, .3, 'poeira', .6); }
  }
  if (Gu.giro && T > Gu.giro.fim) Gu.giro = null;
}

// ---------------------------------------------------------------- Arqueira: arco, recuo e chuva de flechas
const geoHaste = new THREE.CylinderGeometry(.013, .013, .78, 5).rotateX(Math.PI / 2).translate(0, 0, .39);
const geoPonta = new THREE.ConeGeometry(.034, .1, 5).rotateX(Math.PI / 2).translate(0, 0, .82);
const geoPena = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .02, 0, .06, .1, 0, 0, .16,
  0, 0, .02, 0, -.06, .1, 0, 0, .16, 0, 0, .02, .06, 0, .1, 0, 0, .16, 0, 0, .02, -.06, 0, .1, 0, 0, .16], 3)); g.computeVertexNormals(); return g; })();
const matHaste = new THREE.MeshLambertMaterial({color:'#8a5a32'}), matPonta = new THREE.MeshLambertMaterial({color:'#c9ced6'});
const matPena = new THREE.MeshLambertMaterial({color:'#f1ece0', side:THREE.DoubleSide}), matPenaR = new THREE.MeshLambertMaterial({color:'#c8372d', side:THREE.DoubleSide});
const matPontaForte = brilho('#ffe9a0', 2.6);
function flechaMalha(brilhante) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geoHaste, matHaste), new THREE.Mesh(geoPonta, brilhante ? matPontaForte : matPonta), new THREE.Mesh(geoPena, brilhante ? matPenaR : matPena));
  return g;
}
const flechas = [];
// flecha que voa reto e acerta o primeiro monstro no caminho (o espinho da druida usa o mesmo voo)
function dispararFlecha(de, dir, op) {
  const g = op.espinho ? espinhoMalha() : flechaMalha(op.forte);
  g.position.copy(de); g.lookAt(de.clone().add(dir)); scene.add(g);
  flechas.push({g, p:de.clone(), v:dir.clone().setLength(op.vel || 26), resto:op.alcance || 16, dano:op.dano, op, visual:!!op.visual});
}
function atualizarFlechas(dt) {
  for (let i = flechas.length - 1; i >= 0; i--) {
    const f = flechas[i], passo = f.v.length() * dt * lento;
    let alvo = null;
    if (!f.visual) for (const e of esqs) { if (e.morto || e.estado === 'subindo') continue;
      const dx = e.g.position.x - f.p.x, dz = e.g.position.z - f.p.z, along = (dx * f.v.x + dz * f.v.z) / f.v.length();
      if (along < -.2 || along > passo + .2) continue;
      const lat = Math.abs(dx * f.v.z - dz * f.v.x) / f.v.length(); if (lat < e.T.raio + .28) { alvo = e; break; } }
    f.p.addScaledVector(f.v, dt * lento); f.resto -= passo; f.g.position.copy(f.p);
    if (!alvo && rochaEm(f.p.x, f.p.z)) { FX.impacto(f.p, 'poeira', .6, f.v.clone().normalize()); scene.remove(f.g); flechas.splice(i, 1); continue; }
    if (f.op.espinho) { FX.rastro(f.p, 'natureza', 'puff', .17, 1); if (Math.random() < .2) FX.emitir('solido', {x:f.p.x, y:f.p.y, z:f.p.z, vy:.4, g:1.5, arr:2, vida:.7, s0:.16, s1:.16, forma:'leaf', giro:rr(-6, 6), pal:'folha'}); }
    else if (f.op.forte) { FX.rastro(f.p, 'ouro', 'puff', .22, 2); if (Math.random() < .25) FX.rastro(f.p, 'luz', 'star', .35, 1); }
    else FX.rastro(f.p, 'vento', 'dot', .08, 1);
    if (alvo) {
      alvo.dano(f.dano, false, false, f.op.cor); if (f.op.empurra) alvo.empurrar(f.p, f.op.empurra); if (f.op.lento) alvo.lentificar(f.op.lento);
      FX.impacto(f.p, f.op.espinho ? 'natureza' : f.op.forte ? 'ouro' : 'luz', f.op.forte ? 1.2 : .7, f.v.clone().normalize()); if (f.op.espinho) FX.folhas(f.p, 4, .2, .7);
    }
    if (alvo || f.resto <= 0) { scene.remove(f.g); flechas.splice(i, 1); }
  }
}
const ocupadaAr = () => !!Ar.recuo || Ar.acao > T;
function pontoArco() { const s = heroi.sock('ArrowRest'); return s ? s.getWorldPosition(new THREE.Vector3()) : H.pos.clone().setY(1.4); }
function rumoMira(de) { const d = new THREE.Vector3(H.mira.x - de.x, 0, H.mira.z - de.z); if (d.lengthSq() < .04) d.copy(frente(H.rot)); return d.normalize(); }
// 1: flecha — dá para atirar andando (devagar); alcance próprio da habilidade Q.
function flechaTiro() {
  if (!H.vivo || heroi.nome !== 'Arqueira' || ocupadaAr() || T < Ar.prox) return false;
  H.rot = H.alvoRot = angulo(H.mira); H.miraAte = T + 1.4;
  const ev = META.Arqueira.clips.Shoot, {dur, vel} = tocarHabilidadeQ('Shoot');
  Ar.prox = T + dur * .8 / vel;
  agendar(ev.release_s / vel, () => { if (heroi.nome !== 'Arqueira' || !H.vivo) return; const o = pontoArco(), d = rumoMira(o); dispararFlecha(o, d, {dano:38, alcance:ALCANCE.Arqueira.habilidades[0]}); FX.faiscas(o, 'luz', 3, .6, d); });
  return true;
}
// 2: tiro de recuo — atira uma flecha forte no alvo (55, empurra e deixa lento) e salta 4,5 m para trás, intocável no ar
function tiroRecuo() {
  if (!H.vivo || heroi.nome !== 'Arqueira' || ocupadaAr()) return false;
  const ev = META.Arqueira.clips.Recuo;
  H.rot = H.alvoRot = angulo(H.mira); H.miraAte = T + 1.6;
  const dur = heroi.anim.tocar('Recuo', .04);
  const atras = frente(H.rot).negate();
  Ar.recuo = {t:0, dur, ta:ev.air_s[0], tb:ev.air_s[1] + .06, de:H.pos.clone(), dir:atras, dist:alcanceLivre(H.pos, atras, ev.max_m)};
  Ar.acao = T + dur * .92; H.iframes = ev.air_s[1] + .05;
  agendar(ev.release_s, () => { if (heroi.nome !== 'Arqueira' || !H.vivo) return; const o = pontoArco(), d = rumoMira(o);
    dispararFlecha(o, d, {dano:55, alcance:ALCANCE.Arqueira.habilidades[1], empurra:3.5, lento:2.5, forte:true, cor:'#ffe08a'}); flash(o); FX.faiscas(o, 'ouro', 8, 1.2, d); FX.clarao(o, 1.4, 'ouro', .15); });
  agendar(ev.air_s[0], () => { if (heroi.nome === 'Arqueira' && H.vivo) { FX.poeira(H.pos, 7, .4); FX.folhas(H.pos, 5, .3, .8); } });
  return true;
}
function passoRecuo(dt) {
  const s = Ar.recuo; s.t += dt; const u = Math.min(1, Math.max(0, (s.t - s.ta) / (s.tb - s.ta)));
  const alvo = s.de.clone().addScaledVector(s.dir, s.dist * (1 - (1 - u) ** 2)); H.pos.x = alvo.x; H.pos.z = alvo.z; H.vel = 0;
  if (s.t >= s.tb && !s.pousou) { s.pousou = true; poeiraEm(H.pos, 16, [.42, .36, .26]); }
  if (s.t >= s.dur) Ar.recuo = null;
}
// 3: leque de flechas — cinco flechas num leque de 50 graus, 30 cada
function leque() {
  if (!H.vivo || heroi.nome !== 'Arqueira' || ocupadaAr()) return false;
  const ev = META.Arqueira.clips.Leque;
  H.rot = H.alvoRot = angulo(H.mira); H.miraAte = T + 1.6;
  Ar.acao = T + heroi.anim.tocar('Leque', .05) * .88;
  agendar(ev.release_s, () => {
    if (heroi.nome !== 'Arqueira' || !H.vivo) return;
    const o = pontoArco(), d = rumoMira(o);
    for (let k = -2; k <= 2; k++) dispararFlecha(o.clone(), d.clone().applyAxisAngle(Y, k * ev.fan_deg / 4 * Math.PI / 180), {dano:30, alcance:ALCANCE.Arqueira.habilidades[2]});
    FX.corte(o.clone().setY(0), Math.atan2(d.x, d.z), 1.6, ev.fan_deg / 2 * Math.PI / 180, 'luz', o.y, .28, 1, .12); FX.estrelas(o, 'luz', 3, .2, .3, .3);
  });
  return true;
}
// 4: chuva de flechas (suprema) — atira para o céu; depois caem 36 flechas num círculo de 4,5 m: 22 cada e quem fica embaixo anda devagar
function chuvaFlechas() {
  if (!H.vivo || heroi.nome !== 'Arqueira' || ocupadaAr()) return false;
  const ev = META.Arqueira.clips.Chuva, alvo = noAlcance(H.mira, ALCANCE.Arqueira.habilidades[3], 3);
  H.rot = H.alvoRot = angulo(alvo); H.miraAte = T + 1.6;
  Ar.acao = T + heroi.anim.tocar('Chuva', .06) * .9;
  marcaChuva(alvo, ev.release_s + 4.2);
  mensagem('Chuva de flechas!', 1.4);
  agendar(ev.release_s, () => { if (heroi.nome !== 'Arqueira' || !H.vivo) return; const o = pontoArco(); flechaAoCeu(o); FX.clarao(o, 1.4, 'ouro', .15); FX.faiscas(o, 'ouro', 6, 1, {x:0, y:1, z:0}); });
  agendar(ev.release_s + .75, () => { for (let k = 0; k < 36; k++) agendar(k * .085 + rr(0, .04), () => cairFlecha(alvo, false)); });
  return true;
}
function flechaAoCeu(o) {
  const g = flechaMalha(true); g.position.copy(o); g.lookAt(o.clone().add(new THREE.Vector3(0, 1, 0))); scene.add(g);
  fx.push({g, t:0, dur:.6, tipo:'sobe', de:o.clone()});
}
const matChuva = brilho('#ffe28a', 1.6); matChuva.transparent = true; matChuva.depthWrite = false;
function marcaChuva(p, dur) { FX.circulo(p, 4.6, 'luz', dur, .25, .85); FX.onda(p, 4.6, 'ouro', .6, .2); }
// uma flecha da chuva: cai em pé num ponto do círculo (de preferência onde há monstro) e acerta quem está a 0,7 m
function cairFlecha(alvo, visual) {
  const vivos = visual ? [] : esqs.filter(e => !e.morto && e.estado !== 'subindo' && d2(e.g.position, alvo) < 4.5);
  let p;
  if (vivos.length && Math.random() < .55) { const e = vivos[Math.floor(Math.random() * vivos.length)]; p = e.g.position.clone(); p.x += rr(-.5, .5); p.z += rr(-.5, .5); }
  else { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 4.4; p = new THREE.Vector3(alvo.x + Math.cos(a) * r, 0, alvo.z + Math.sin(a) * r); }
  const g = flechaMalha(false); g.rotation.x = Math.PI / 2; g.position.set(p.x + .6, 8, p.z - .4); scene.add(g);
  fx.push({g, t:0, dur:2.1, tipo:'cai', p, chao:.62, bateu:false, visual});
}
function impactoFlecha(e) {
  if (!e.visual) emVolta(e.p, .7, en => { en.dano(22, false, false, '#ffe08a', true); en.lentificar(1.5); });
  poeiraEm(e.p, 4); FX.impacto(new THREE.Vector3(e.p.x, .35, e.p.z), 'luz', .5);
}
// a flecha na mão: vai da corda até o apoio no arco enquanto há flecha encaixada
const EV_MAO = {Shoot:['release_s', 'grab_s'], Basic:['release_s', 'grab_s'], Recuo:['release_s', 'nock_s'], Leque:['release_s', 'nock_s'], Chuva:['release_s', 'nock_s']};
function flechaNaMao() {
  const m = Ar.mao; if (!m) return;
  let v = false;
  if (heroi.nome === 'Arqueira' && H.vivo && !montado) {
    const a = heroi.anim, clip = a.full || a.cima || (a.mira ? 'Aim' : null);
    if (clip === 'Aim') v = true;
    else if (EV_MAO[clip]) { const ac = a.a[a.full ? clip : 'U:' + clip], ev = META.Arqueira.clips[clip]; v = ac.time < ev[EV_MAO[clip][0]] || ac.time >= ev[EV_MAO[clip][1]]; }
  }
  m.visible = v; if (!v) return;
  heroi.g.updateMatrixWorld(true);
  const n = heroi.sock('Nock').getWorldPosition(new THREE.Vector3()), r = heroi.sock('ArrowRest').getWorldPosition(new THREE.Vector3());
  m.position.copy(n); m.lookAt(r);
}

// ---------------------------------------------------------------- Druida: espinho, raízes, cura e a ira da floresta
const matEspinho = brilho('#9dff8a', 2.4);
const geoEspinho = new THREE.ConeGeometry(.07, .55, 5).rotateX(Math.PI / 2).translate(0, 0, .2);
function espinhoMalha() { const g = new THREE.Group(); g.add(new THREE.Mesh(geoEspinho, matEspinho)); return g; }
const ocupadaDr = () => Dr.ocupado > T;
function pontoGema() { const s = heroi.sock('GemSocket'); return s ? s.getWorldPosition(new THREE.Vector3()) : H.pos.clone().setY(1.8); }
// 1: espinho — lança um espinho verde que acerta o primeiro monstro no caminho (34)
function espinho() {
  if (!H.vivo || heroi.nome !== 'Druida' || ocupadaDr()) return false;
  H.rot = H.alvoRot = angulo(H.mira);
  const {dur, vel} = tocarHabilidadeQ('Cast'); Dr.ocupado = T + dur * .9 / vel;
  agendar(META.Druida.clips.Cast.release_s / vel, () => {
    if (heroi.nome !== 'Druida' || !H.vivo) return;
    const o = pontoGema(), d = rumoMira(o); FX.clarao(o, .8, 'natureza', .14); o.y = 1.1; FX.folhas(o, 3, .1, .6);
    dispararFlecha(o, d, {dano:34, vel:17, alcance:ALCANCE.Druida.habilidades[0], espinho:true, cor:'#b8ff9a'});
  });
  return true;
}
// raízes brotando: um anel de pontas que sobem do chão e descem
const matRaiz = new THREE.MeshLambertMaterial({color:'#6b4a2c', emissive:'#1d3a10', emissiveIntensity:.6});
const matRaizV = new THREE.MeshLambertMaterial({color:'#5c9a36', emissive:'#2a6a1a', emissiveIntensity:.5});
const geoRaiz = new THREE.ConeGeometry(.13, 1, 5).translate(0, .5, 0);
function raizesVisual(p, raio, n, dur = 3, alto = 1) {
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z); scene.add(g);
  for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2 + rr(-.2, .2), r = raio * Math.sqrt(rr(.15, 1)), m = new THREE.Mesh(geoRaiz, k % 3 ? matRaiz : matRaizV);
    m.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); m.rotation.set(rr(-.4, .4), rr(0, 6.28), rr(-.4, .4));
    m.userData.h = alto * rr(.6, 1.2); m.userData.w = rr(.8, 1.3); m.scale.set(1, .01, 1); g.add(m);
  }
  // gaiola de raízes nos pés de cada monstro preso (vale também para quem vê pela dupla)
  const dir = new THREE.Vector3();
  for (const e of esqs) {
    if (e.morto || e.estado === 'subindo') continue;
    const q = e.g.position, rq = e.T.raio;
    if (d2(q, p) > raio + rq) continue;
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * Math.PI * 2 + rr(-.25, .25), m = new THREE.Mesh(geoRaiz, k % 2 ? matRaiz : matRaizV);
      m.position.set(q.x - p.x + Math.cos(a) * (rq + .1), 0, q.z - p.z + Math.sin(a) * (rq + .1));
      m.quaternion.setFromUnitVectors(Y, dir.set(-Math.cos(a) * .6, 1, -Math.sin(a) * .6).normalize());
      m.userData.h = (.55 + rq) * rr(.85, 1.1); m.userData.w = 1.25; m.scale.set(1, .01, 1); g.add(m);
    }
  }
  const anel = new THREE.Mesh(new THREE.RingGeometry(raio * .96, raio, 40).rotateX(-Math.PI / 2), brilho('#7dff6a', 1.2));
  anel.material.transparent = true; anel.material.depthWrite = false; anel.position.y = .05; g.add(anel);
  fx.push({g, anel, t:0, dur, tipo:'raizes'});
  poeiraEm(p, 22); FX.circulo(p, raio + .4, 'natureza', dur * .85, .4); FX.onda(p, raio + .3, 'natureza', .5); FX.detritos(p, 10, 'terra', 1); FX.folhas(p, 8, raio * .8, 1);
}
// 2: raízes — brotam no ponto do mouse (até 7 m): 20 de dano e quem está a 3 m fica preso (atordoado) por 3 s
function raizes() {
  if (!H.vivo || heroi.nome !== 'Druida' || ocupadaDr()) return false;
  const alvo = noAlcance(H.mira, ALCANCE.Druida.habilidades[1], 0), ev = META.Druida.clips.Raizes;
  H.rot = H.alvoRot = angulo(alvo);
  Dr.ocupado = T + heroi.anim.tocar('Raizes'); Dr.preso = T + ev.impact_s + .1;
  alvoMeteoro(alvo, ev.impact_s);
  agendar(ev.impact_s, () => {
    if (heroi.nome !== 'Druida' || !H.vivo) return;
    raizesVisual(alvo, 3, 16); tremor = Math.max(tremor, .2);
    const n = emVolta(alvo, 3, e => { e.dano(20, false, false, '#b8ff9a'); e.atordoar(3); });
    if (n) mensagem(`${n} ${n > 1 ? 'monstros presos' : 'monstro preso'} nas raízes`, 1.2);
  });
  return true;
}
// cura: coluna verde, círculo de runas, anel e cruzinhas que sobem
function curaVisual(p, forte) {
  FX.coluna(p, forte ? 1.05 : .85, forte ? 4.6 : 3.6, 'cura', forte ? 1.2 : 1); FX.circulo(p, forte ? 2.4 : 1.4, 'cura', forte ? 1.5 : 1.2, .8, forte ? .8 : 1);
  FX.onda(p, forte ? 3.2 : 2.2, 'cura', .55); FX.subir(p, 'cura', forte ? 18 : 14, forte ? 1.1 : .6, 'plus', 1.5, .26);
  FX.estrelas(new THREE.Vector3(p.x, .8, p.z), 'cura', forte ? 6 : 4, .9, .8, .32);
}
function curar(n, regen = 0, visual = true) {
  if (!H.vivo) return;
  const antes = H.vida; H.vida = Math.min(H.vidaMax, H.vida + n);
  if (H.vida - antes >= 1) pop('+' + Math.round(H.vida - antes), H.pos, '#7dff8a', true);
  if (regen) Dr.curaAte = Math.max(Dr.curaAte, T + regen);
  if (visual) curaVisual(H.pos, false);
}
// cura também quem está na dupla, no mesmo mapa, a até 10 m
function curarDupla(frac, regen) {
  for (const r of REMOTOS.values()) if (r.vivo && r.mapa === MAPA_ID && d2(r.pos, H.pos) < 10) { enviarSala({t:'c', para:r.id, n:Math.round(r.vidaMax * frac), r:regen}); curaVisual(r.pos, false); }
}
// 3: cura — 35% da vida na hora e mais 3% por segundo por 5 s; vale também para quem está na dupla, perto
function curaDruida() {
  if (!H.vivo || heroi.nome !== 'Druida' || ocupadaDr()) return false;
  const ev = META.Druida.clips.Cura;
  Dr.ocupado = T + heroi.anim.tocar('Cura', .06) * .85; Dr.preso = T + ev.heal_s;
  agendar(ev.heal_s * .5, () => { if (heroi.nome === 'Druida' && H.vivo) { ondaChao(H.pos, 1.2, .4, '#b8ff9a'); FX.subir(H.pos, 'cura', 8, .5, 'plus', 1, .2); } });
  agendar(ev.heal_s, () => { if (heroi.nome !== 'Druida' || !H.vivo) return; curar(H.vidaMax * .35, 5); curarDupla(.35, 5); });
  return true;
}
// espinhos gigantes em anéis (visual); ondas a 2, 3,75 e 5,5 m
const geoEspinhao = new THREE.ConeGeometry(.22, 1.6, 5).translate(0, .8, 0);
function espinhosAnel(p, r, n) {
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z); scene.add(g);
  for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + rr(-.1, .1), m = new THREE.Mesh(geoEspinhao, k % 2 ? matRaiz : matRaizV);
    const rr2 = r + rr(-.3, .3); m.position.set(Math.cos(a) * rr2, 0, Math.sin(a) * rr2); m.rotation.set(Math.sin(a) * .35, 0, -Math.cos(a) * .35); m.userData.h = rr(.8, 1.3); m.scale.set(1, .01, 1); g.add(m); }
  fx.push({g, t:0, dur:1.6, tipo:'espinhos'});
  FX.onda(p, r + .5, 'natureza', .5, .3);
  for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + rr(-.3, .3), q = p.clone().add(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
    FX.detritos(q, 2, 'terra', .8); FX.poeira(q, 2, .3); if (k % 2) FX.folhas(q, 2, .3, 1); }
}
// 4: ira da floresta (suprema) — espinhos gigantes rompem em três anéis: 70 de dano, atordoa 2,5 s e cura 25% (também quem está na dupla)
function iraFloresta() {
  if (!H.vivo || heroi.nome !== 'Druida' || ocupadaDr()) return false;
  const ev = META.Druida.clips.Ira, dur = heroi.anim.tocar('Ira', .06);
  Dr.ocupado = T + dur * .95; Dr.preso = T + dur * .9; H.iframes = ev.burst_s + .3;
  mensagem('Ira da floresta!', 1.4);
  agendar(ev.touch_s, () => { if (heroi.nome === 'Druida' && H.vivo) { ondaChao(H.pos, 1.6, .5, '#7dff6a'); tremor = Math.max(tremor, .15);
    FX.circulo(H.pos, 6, 'natureza', 2.2, .5, .8); FX.folhas(H.pos, 10, .6, 1.4); } });
  agendar(ev.burst_s, () => {
    if (heroi.nome !== 'Druida' || !H.vivo) return;
    const c = H.pos.clone(), ja = new Set();
    curar(H.vidaMax * .25, 0, false); curarDupla(.25, 0); curaVisual(c, true);
    [[2, 10], [3.75, 16], [5.5, 22]].forEach(([r, n], k) => agendar(k * .16, () => {
      espinhosAnel(c, r, n); tremor = Math.max(tremor, .4);
      emVolta(c, r + .6, e => { if (ja.has(e)) return; ja.add(e); e.dano(70, false, false, '#b8ff9a'); e.atordoar(2.5); e.empurrar(c, 1.5); });
    }));
  });
  return true;
}
function efeitosDruida(dt) {
  if (Dr.curaAte > T && H.vivo) {
    H.vida = Math.min(H.vidaMax, H.vida + H.vidaMax * .03 * dt);
    FX.aura(H.pos, dt, 'cura', 7, .5, 'plus', .15, 1.1);
  }
  if (heroi.nome === 'Druida' && H.vivo && Math.random() < .05) { const p = pontoGema(); ALMAS.emitir({x:p.x, y:p.y, z:p.z, vx:rr(-.2, .2), vy:rr(.2, .6), vz:rr(-.2, .2), vida:rr(.4, .8), s0:.06, s1:.01, c:[.6, 2.4, 1.1], a:.8}); }
}
// ---------------------------------------------------------------- Ninja: adagas, passo relâmpago, veneno e a emboscada das sombras
const VENENO = {dur:META.Ninja.clips.Poison.dur_s || 10, dps:12, seg:5}; // com veneno: cada golpe deixa o monstro perdendo 12 por segundo por 5 s
const SOMBRA_N = 6, SOMBRA_DANO = 150, DASH_DANO = 45;
const ocupadoNj = () => Nj.ocupado > T || !!Nj.dash || !!Nj.ult;
const envenenado = () => heroi.nome === 'Ninja' && Nj.veneno > T;
function pontaDe(h, lado) { const s = h.sock(lado > 0 ? 'PontaL' : 'PontaR'); return s ? s.getWorldPosition(new THREE.Vector3()) : h.g.position.clone().setY(1.1); }
// troca a lâmina de um ninja (o daqui, o da dupla ou uma sombra) pela verde do veneno, ou de volta
function laminasVeneno(h, on) {
  h.root.traverse(o => { if (o.isMesh && (o.material === MATS.M_LaminaNinja || o.material === MAT_VENENO)) o.material = on ? MAT_VENENO : MATS.M_LaminaNinja; });
}
// distância de um ponto ao segmento a-b, no chão
function distSeg(p, a, b) {
  const abx = b.x - a.x, abz = b.z - a.z, l = abx * abx + abz * abz, u = l > 1e-8 ? Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.z - a.z) * abz) / l)) : 0;
  return Math.hypot(p.x - a.x - abx * u, p.z - a.z - abz * u);
}
// corte de adaga: meia-lua fina (aço, ou verde com veneno)
function corteAdaga(p, rot, raio, a, pal, y, sentido) { FX.corte(p, rot, raio, a, pal, y, .2, sentido, .5, 0, .42); }
function cortesNinja(p, rot, combo, pal) {
  if (pal === 'aco') pal = 'vento'; // sem veneno o corte é um risco de vento (mais leve que o aço da espada)
  if (combo === 0) corteAdaga(p, rot + .35, 1.8, .95, pal, 1.08, 1);
  else if (combo === 1) { corteAdaga(p, rot - .2, 1.6, .55, pal, 1.2, -1); FX.impacto(p.clone().addScaledVector(frente(rot), 1.1).setY(.95), pal, .7, frente(rot)); }
  else { corteAdaga(p, rot - .25, 2.1, .75, pal, 1.2, 1); corteAdaga(p, rot + .25, 2.1, .75, pal, .95, -1); FX.estrelas(p.clone().addScaledVector(frente(rot), 1.4).setY(1), pal === 'veneno' ? 'veneno' : 'luz', 2, .4, .4, .4); }
}
// acerta quem está num cone à frente; com veneno, quem leva o golpe fica envenenado
function golpeNinja(alcance, cone, dano, empurrao) {
  const f = frente(H.rot), cosc = Math.cos(cone * Math.PI / 180), ven = envenenado();
  let n = 0;
  for (const e of esqs) {
    if (e.morto || e.estado === 'subindo') continue;
    vTmp.copy(e.g.position).sub(H.pos); vTmp.y = 0; const d = vTmp.length();
    if (d > alcance + e.T.raio || (d > .35 && vTmp.normalize().dot(f) < cosc)) continue;
    e.dano(dano, false, false, ven ? '#c8ff6a' : '#e8eef8'); if (empurrao) e.empurrar(H.pos, empurrao); if (ven) e.envenenar(VENENO.dps, VENENO.seg);
    FX.impacto(e.g.position.clone().setY(1.1), ven ? 'veneno' : 'aco', .7, f); n++;
  }
  return n;
}
// 1: adagas — corte do tantō, kunai cravado de cima e corte em X com as duas; cliques seguidos emendam o combo
function adagas() {
  if (!H.vivo || heroi.nome !== 'Ninja' || ocupadoNj()) return false;
  Nj.combo = T - Nj.fimGolpe < .5 ? (Nj.combo + 1) % 3 : 0;
  const clip = ['Stab1', 'Stab2', 'Stab3'][Nj.combo], ev = META.Ninja.clips[clip], combo = Nj.combo;
  virarParaMira();
  const {dur, vel} = tocarHabilidadeQ(clip, .04);
  Nj.ocupado = T + dur * .72 / vel; Nj.preso = T + dur * .4 / vel; Nj.fimGolpe = Nj.ocupado;
  agendar(ev.hit_s / vel, () => {
    if (heroi.nome !== 'Ninja' || !H.vivo) return;
    const pal = envenenado() ? 'veneno' : 'aco';
    cortesNinja(H.pos, H.rot, combo, pal);
    if (combo < 2) golpeNinja(ev.range_m, combo ? 45 : 60, 20, .4);
    else { golpeNinja(ev.range_m, 55, 34, 1.8); tremor = Math.max(tremor, .14); }
  });
  return true;
}
// rastro de sombra da corrida: fumaça roxa escura e riscos que ficam para trás
function rastroSombra(p, f, ven) {
  FX.emitir('solido', {x:p.x + rr(-.25, .25), y:rr(.25, 1.3), z:p.z + rr(-.25, .25), vx:-f.x * .6, vy:rr(.1, .5), vz:-f.z * .6, arr:2.5, vida:rr(.35, .6), s0:rr(.22, .34), s1:.5, pal:'sombra', a:.9});
  FX.emitir('brilho', {x:p.x + rr(-.3, .3), y:rr(.4, 1.5), z:p.z + rr(-.3, .3), vx:-f.x * 6, vz:-f.z * 6, arr:4, vida:.22, s0:.45, s1:.1, forma:'streak', estica:7, orienta:true, pal:ven ? 'veneno' : 'arcano', a:.75, modo:'some'});
}
// 2: passo relâmpago — corre em linha reta até 7 m (no mínimo 3,5) para o mouse; quem estiver no caminho leva 45 e, no fim, um corte em X
function passoRelampago() {
  if (!H.vivo || heroi.nome !== 'Ninja' || ocupadoNj()) return false;
  const ev = META.Ninja.clips.Dash, alvo = ateParede(H.pos, noAlcance(H.mira, ev.max_m, 3.5));
  H.rot = H.alvoRot = angulo(alvo);
  const dur = heroi.anim.tocar('Dash', .04);
  Nj.dash = {t:0, dur, ta:ev.dash_s[0], tb:ev.dash_s[1], de:H.pos.clone(), para:alvo, ja:new Set(), ant:H.pos.clone(), fantasmas:0};
  Nj.ocupado = T + dur * .9; Nj.preso = T + dur; Nj.combo = 0; H.iframes = ev.dash_s[1] + .08;
  agendar(ev.dash_s[0], () => { if (heroi.nome === 'Ninja' && H.vivo) { FX.poeira(H.pos, 7, .4, 'poeira', 1.1); FX.onda(H.pos, 1.3, 'arcano', .35); } });
  agendar(ev.cut_s, () => {
    if (heroi.nome !== 'Ninja' || !H.vivo) return;
    const f = frente(H.rot), pal = envenenado() ? 'veneno' : 'aco', ja = Nj.dash?.ja;
    corteAdaga(H.pos, H.rot - .3, 2, .8, pal, 1.15, 1); corteAdaga(H.pos, H.rot + .3, 2, .8, pal, .95, -1); FX.onda(H.pos, 1.8, 'arcano', .35);
    for (const e of esqs) { if (e.morto || e.estado === 'subindo' || ja?.has(e)) continue; vTmp.copy(e.g.position).sub(H.pos); vTmp.y = 0;
      if (vTmp.length() < 1.6 + e.T.raio && vTmp.normalize().dot(f) > .2) { e.dano(20, false, false, '#e8eef8'); if (envenenado()) e.envenenar(VENENO.dps, VENENO.seg); } }
  });
  return true;
}
function passoDashNinja(dt) {
  const s = Nj.dash; s.t += dt; const u = Math.min(1, Math.max(0, (s.t - s.ta) / (s.tb - s.ta)));
  s.ant.copy(H.pos); H.pos.copy(s.de).lerp(s.para, u * u * (3 - 2 * u)); H.vel = 0;
  if (s.t > s.ta && s.t < s.tb) {
    const f = frente(H.rot), ven = envenenado();
    if (!semTela) { rastroSombra(H.pos, f, ven); if (ven && Math.random() < .5) FX.emitir('solido', {x:H.pos.x, y:rr(.6, 1.2), z:H.pos.z, vy:.5, g:6, vida:.6, s0:.09, s1:.07, forma:'dot', pal:'venenoSol'}); }
    while (s.fantasmas < 3 && u >= (s.fantasmas + 1) / 4) { s.fantasmas++; fantasma(heroi, 'Dash', s.t, H.pos, H.rot); }
    for (const e of esqs) {
      if (e.morto || e.estado === 'subindo' || s.ja.has(e) || distSeg(e.g.position, s.ant, H.pos) > .95 + e.T.raio) continue;
      s.ja.add(e); e.dano(DASH_DANO, false, false, ven ? '#c8ff6a' : '#e8eef8'); if (ven) e.envenenar(VENENO.dps, VENENO.seg);
      const lado = vTmp.copy(e.g.position).sub(H.pos), cr = lado.x * f.z - lado.z * f.x;
      e.empurrar(H.pos.clone().addScaledVector(new THREE.Vector3(f.z, 0, -f.x), cr > 0 ? -1 : 1), 2.2);
      FX.impacto(e.g.position.clone().setY(1.05), ven ? 'veneno' : 'aco', 1, f); corteAdaga(e.g.position, H.rot + Math.PI / 2, .9, .7, ven ? 'veneno' : 'aco', 1.05, 1);
    }
  }
  if (s.t >= s.dur) Nj.dash = null;
}
// 3: lâminas envenenadas — raspa uma lâmina na outra; por 10 s cada golpe envenena (12 por segundo por 5 s)
function venenoFX(h, p) {
  for (const l of [1, -1]) { const q = pontaDe(h, l); FX.clarao(q, .8, 'veneno', .16); FX.faiscas(q, 'veneno', 7, .8);
    for (let i = 0; i < 5; i++) FX.emitir('solido', {x:q.x, y:q.y, z:q.z, vx:rr(-1, 1), vy:rr(0, 1.5), vz:rr(-1, 1), g:9, vida:rr(.5, .8), s0:.1, s1:.08, forma:'dot', pal:'venenoSol'}); }
  FX.onda(p, 2.2, 'veneno', .5); FX.subir(p, 'veneno', 10, .55, 'ring', 1.2, .2);
}
function envenenarLaminas() {
  if (!H.vivo || heroi.nome !== 'Ninja' || ocupadoNj()) return false;
  const ev = META.Ninja.clips.Poison, dur = heroi.anim.tocar('Poison', .06);
  Nj.ocupado = T + dur * .82; Nj.preso = T + ev.coat_s; Nj.combo = 0;
  for (const k of [.32, .55]) agendar(ev.coat_s * k + .05, () => { if (heroi.nome === 'Ninja' && H.vivo) { const q = pontaDe(heroi, -1); FX.faiscas(q, 'veneno', 6, .6); FX.emitir('solido', {x:q.x, y:q.y, z:q.z, vy:.3, g:8, vida:.6, s0:.1, s1:.08, forma:'dot', pal:'venenoSol'}); } });
  agendar(ev.coat_s, () => {
    if (heroi.nome !== 'Ninja' || !H.vivo) return;
    Nj.veneno = T + VENENO.dur; if (!Nj.venenoOn) { Nj.venenoOn = true; laminasVeneno(heroi, true); }
    venenoFX(heroi, H.pos); mensagem('Lâminas envenenadas!', 1.3);
  });
  return true;
}
// ---- sombras: cópias do ninja (do mesmo modelo) num material roxo escuro, para a emboscada e para os rastros da corrida
const SOMBRAS = [];
function criarSombra() {
  const root = SkeletonUtils.clone(tpl.Ninja.scene), g = new THREE.Group(); g.add(root); scene.add(g);
  const mat = tpl.Ninja.mat.clone(); mat.color.set('#c2b0ff'); mat.emissive = new THREE.Color('#5a2ca8'); mat.emissiveIntensity = .8; mat.transparent = true;
  const matL = MAT_LAMINA_SOMBRA.clone(); matL.transparent = true;
  root.traverse(o => { if (o.isMesh) { o.material = o.material === MATS.M_LaminaNinja ? matL : mat; o.frustumCulled = false; } });
  const mixer = new THREE.AnimationMixer(root), acts = {};
  for (const c of tpl.Ninja.clips) { const a = mixer.clipAction(c); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; acts[c.name] = a; }
  g.visible = false;
  return {g, root, mat, matL, mixer, acts, ativa:false};
}
function sombraLivre() {
  if (!tpl.Ninja) return null;
  let s = SOMBRAS.find(k => !k.ativa);
  if (!s) { if (SOMBRAS.length >= 14) return null; s = criarSombra(); SOMBRAS.push(s); }
  s.ativa = true; s.t = 0; s.g.visible = true; s.g.position.y = 0; s.mat.opacity = 1; s.matL.opacity = 1;
  for (const a of Object.values(s.acts)) { a.stop(); a.enabled = true; }
  return s;
}
function soltarSombra(s) { s.ativa = false; s.g.visible = false; for (const a of Object.values(s.acts)) a.stop(); }
// imagem que fica para trás na corrida: a pose do herói naquele instante, apagando
function fantasma(h, clip, t, p, rot) {
  if (semTela) return;
  const s = sombraLivre(); if (!s) return;
  s.tipo = 'fantasma'; s.dur = .38; s.g.position.set(p.x, 0, p.z); s.g.rotation.y = rot;
  const a = s.acts[clip]; a.reset(); a.play(); a.time = Math.min(t, a.getClip().duration - .01); a.paused = true; s.mixer.update(0);
  s.matL.color.copy((h === heroi ? envenenado() : false) ? MAT_VENENO.color : MAT_LAMINA_SOMBRA.color);
}
// uma sombra sai do chão atrás do alvo (visto de quem a chamou), pula e crava as duas adagas
function sombraAtaca(e, j, de, op) {
  const s = sombraLivre(); if (!s) return;
  const pe = e.g.position, v = new THREE.Vector3(pe.x - de.x, 0, pe.z - de.z);
  if (v.lengthSq() < .01) v.set(0, 0, 1);
  v.normalize().applyAxisAngle(Y, j * 2.1);
  const pos = new THREE.Vector3(pe.x + v.x * (e.T.raio + .62), 0, pe.z + v.z * (e.T.raio + .62));
  const ck = META.Ninja.clips.Ambush;
  Object.assign(s, {tipo:'ataca', alvo:e, dur:ck.seconds, sai:ck.out_s, crava:ck.stab_s, saiu:false, feito:false, veneno:!!op.veneno, visual:!!op.visual, fim:0});
  s.g.position.copy(pos); s.g.rotation.y = Math.atan2(pe.x - pos.x, pe.z - pos.z);
  s.matL.color.copy(op.veneno ? MAT_VENENO.color : MAT_LAMINA_SOMBRA.color);
  const a = s.acts.Ambush; a.reset(); a.play(); s.mixer.update(0);
  poca(pos, .7, ck.seconds + .2);
}
// poça de sombra no chão (some e reaparece por ela)
const matPoca = new THREE.MeshBasicMaterial({color:'#140c22', transparent:true, depthWrite:false});
function poca(p, r, dur) {
  const m = new THREE.Mesh(discoGeo, matPoca.clone()); m.position.set(p.x, .05 + Math.random() * .008, p.z); m.renderOrder = 2; m.material.opacity = 0; scene.add(m);
  fx.push({g:m, t:0, dur, tipo:'poca', r}); FX.onda(p, r * 1.3, 'arcano', .35, .3);
}
function fumacaSombra(p, n = 8, k = 1) {
  for (let i = 0; i < n; i++) { const a = rr(0, 6.283), v = rr(.8, 2.2) * k;
    FX.emitir('solido', {x:p.x + Math.cos(a) * .2, y:rr(.15, 1), z:p.z + Math.sin(a) * .2, vx:Math.cos(a) * v, vy:rr(.4, 1.3), vz:Math.sin(a) * v, arr:2.8, g:-.3, vida:rr(.4, .7), s0:rr(.16, .24) * k, s1:rr(.34, .5) * k, pal:'sombra', a:.95}); }
  for (let i = 0; i < Math.round(n * .6); i++) { const a = rr(0, 6.283), v = rr(3, 6) * k;
    FX.emitir('brilho', {x:p.x, y:rr(.4, 1.4), z:p.z, vx:Math.cos(a) * v, vy:rr(.5, 2), vz:Math.sin(a) * v, arr:3, vida:rr(.2, .35), s0:.3, s1:.08, forma:'streak', estica:6, orienta:true, pal:'arcano', modo:'some'}); }
}
// 4: emboscada das sombras (suprema) — marca até 6 monstros à frente, some no chão e 6 sombras saem pulando do chão, cada uma
// crava as adagas num marcado (150; com veneno, envenena) e some; depois o original volta do chão
function alvosEmboscada(de, f) {
  const perto = esqs.filter(e => !e.morto && e.estado !== 'subindo' && d2(e.g.position, de) < ALCANCE.Ninja.habilidades[3] && linhaLivre(de, e.g.position)).sort((a, b) => d2(a.g.position, de) - d2(b.g.position, de));
  const frente_ = perto.filter(e => { const vx = e.g.position.x - de.x, vz = e.g.position.z - de.z, d = Math.hypot(vx, vz); return d < 1.4 || (vx * f.x + vz * f.z) / d > Math.cos(65 * Math.PI / 180); });
  return (frente_.length ? frente_ : perto).slice(0, SOMBRA_N);
}
function marcarAlvo(e, dur) {
  const m = document.createElement('em'); m.className = 'sombra'; m.textContent = '✦'; popEl.appendChild(m); const mk = {el:m, e}; marcas.push(mk);
  FX.circulo(e.g.position, .55 + e.T.raio * .8, 'arcano', dur, 1.8, .7); return mk;
}
function tirarMarcas(lista) { for (const mk of lista) { mk.el.remove(); const i = marcas.indexOf(mk); if (i >= 0) marcas.splice(i, 1); } lista.length = 0; }
function emboscada() {
  if (!H.vivo || heroi.nome !== 'Ninja' || ocupadoNj()) return false;
  const f = rumoMira(H.pos), alvos = alvosEmboscada(H.pos, f);
  if (!alvos.length) { mensagem('Nenhum monstro por perto', 1.2); return false; }
  const ck = META.Ninja.clips, sink = ck.Vanish.sink_s, passo = .13, t0 = sink[1] - .1, volta = t0 + (SOMBRA_N - 1) * passo + ck.Ambush.stab_s + .32;
  H.rot = H.alvoRot = Math.atan2(f.x, f.z);
  heroi.anim.tocar('Vanish', .05);
  const u = Nj.ult = {fim:T + volta + ck.Emerge.seconds, volta:T + volta, marcas:[], de:H.pos.clone()};
  Nj.ocupado = T + volta + ck.Emerge.seconds * .8; Nj.preso = Nj.ocupado; Nj.combo = 0; H.iframes = volta + ck.Emerge.seconds * .6;
  mensagem('Emboscada das sombras!', 1.4);
  for (const e of alvos) u.marcas.push(marcarAlvo(e, volta + .2));
  agendar(ck.Vanish.seconds * .2, () => { if (Nj.ult === u) FX.onda(H.pos, 1, 'arcano', .35); });
  agendar(sink[0], () => { if (Nj.ult === u) { poca(H.pos, .85, volta - sink[0] + .5); fumacaSombra(H.pos, 6, .8); } });
  agendar(sink[1] - .02, () => { if (Nj.ult !== u) return; heroi.g.visible = false; fumacaSombra(H.pos, 8, .9); });
  const ven = envenenado(), conta = new Map();
  for (let k = 0; k < SOMBRA_N; k++) {
    const e = alvos[k % alvos.length], j = conta.get(e) || 0; conta.set(e, j + 1);
    agendar(t0 + k * passo, () => { if (Nj.ult === u && heroi.nome === 'Ninja' && H.vivo) sombraAtaca(e, j, u.de, {veneno:ven}); });
  }
  agendar(volta, () => { if (Nj.ult === u && heroi.nome === 'Ninja') voltaNinja(u); });
  return true;
}
function voltaNinja(u) {
  tirarMarcas(u.marcas);
  heroi.g.visible = true; heroi.anim.tocar('Emerge', .02); heroi.anim.cortar();
  fumacaSombra(H.pos, 10, 1); FX.detritos(H.pos, 6, 'terra', .8); tremor = Math.max(tremor, .15);
}
// some com tudo do ninja (troca de herói, morte, viagem)
function pararNinja() {
  Nj.ocupado = Nj.preso = 0; Nj.dash = null;
  if (Nj.ult) { tirarMarcas(Nj.ult.marcas); Nj.ult = null; if (herois.Ninja && heroi === herois.Ninja) herois.Ninja.g.visible = true; }
}
function efeitosNinja(dt) {
  const aqui = heroi.nome === 'Ninja';
  if (Nj.venenoOn && (T > Nj.veneno || !H.vivo || !aqui)) {
    Nj.venenoOn = false; Nj.veneno = Math.min(Nj.veneno, T); if (herois.Ninja) laminasVeneno(herois.Ninja, false);
    if (aqui && H.vivo) mensagem('O veneno secou', 1.2);
  }
  if (aqui && Nj.venenoOn && !semTela && heroi.g.visible) for (const l of [1, -1]) if (Math.random() < dt * 9) { const q = pontaDe(heroi, l);
    FX.emitir('brilho', {x:q.x, y:q.y, z:q.z, vx:rr(-.2, .2), vy:-.3, vz:rr(-.2, .2), g:4, vida:rr(.4, .6), s0:.09, s1:.04, forma:'dot', pal:'veneno', modo:'some', chao:false}); }
  if (Nj.ult && T > Nj.ult.fim) Nj.ult = null;
  for (const s of SOMBRAS) {
    if (!s.ativa) continue;
    s.t += dt;
    if (s.tipo === 'fantasma') { const k = s.t / s.dur; s.mat.opacity = .55 * (1 - k); s.matL.opacity = .7 * (1 - k); if (k >= 1) soltarSombra(s); continue; }
    s.mixer.update(dt);
    const p = s.g.position;
    if (!s.saiu && s.t >= s.sai) { s.saiu = true; fumacaSombra(p, 7, .8); FX.detritos(p, 5, 'terra', .8); }
    if (!s.feito && s.t >= s.crava) {
      s.feito = true; const e = s.alvo, q = e.g.position.clone().setY(1.05), f = new THREE.Vector3(q.x - p.x, 0, q.z - p.z).normalize();
      FX.impacto(q, s.veneno ? 'veneno' : 'arcano', 1.4, f); corteAdaga(e.g.position, s.g.rotation.y + .25, 1, .8, s.veneno ? 'veneno' : 'arcano', 1.1, 1);
      FX.estrelas(q, 'arcano', 2, .35, .5, .45); tremor = Math.max(tremor, .12);
      if (!s.visual && !e.morto && e.estado !== 'subindo') { e.dano(SOMBRA_DANO, true, false, s.veneno ? '#c8ff6a' : '#d9b8ff'); if (s.veneno) e.envenenar(VENENO.dps, VENENO.seg); e.empurrar(p, 1.2); }
    }
    if (!s.fim && s.t >= s.dur + .04) { s.fim = s.t; fumacaSombra(p, 9, .9); }
    if (s.fim) { const k = (s.t - s.fim) / .22; s.mat.opacity = 1 - k; s.matL.opacity = 1 - k; s.g.position.y = -k * .5; if (k >= 1) soltarSombra(s); }
  }
}

// marcas em cima dos monstros: "!" vermelho (provocado) e estrelinhas (atordoado)
function texMarca(desenha) { const c = document.createElement('canvas'); c.width = c.height = 64; desenha(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const matProvoca = new THREE.SpriteMaterial({map:texMarca(x => { x.font = '900 54px Alegreya Sans, sans-serif'; x.textAlign = 'center'; x.lineWidth = 8; x.strokeStyle = '#2a0805'; x.strokeText('!', 32, 52); x.fillStyle = '#ff5a3a'; x.fillText('!', 32, 52); }),
  depthTest:false, transparent:true});
const matTonto = new THREE.SpriteMaterial({map:texMarca(x => { x.fillStyle = '#ffe27a'; x.strokeStyle = '#4a3208'; x.lineWidth = 3;
  for (const [cx, cy, r] of [[18, 26, 10], [44, 22, 8], [32, 44, 9]]) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr2 = i % 2 ? r * .45 : r; x.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2); } x.closePath(); x.stroke(); x.fill(); } }),
  depthTest:false, transparent:true});
// geometrias e materiais divididos entre muitos efeitos: o fim de um efeito não pode descartar
for (const g of [geoHaste, geoPonta, geoPena, geoRaiz, geoEspinhao, geoEspinho]) GEO_COMP.add(g);
const MAT_COMP = new Set([matHaste, matPonta, matPena, matPenaR, matPontaForte, matRaiz, matRaizV, matEspinho]);

// ---------------------------------------------------------------- efeitos
const matTracer = new THREE.MeshBasicMaterial({color:new THREE.Color('#ffe08a').multiplyScalar(2), transparent:true, toneMapped:false});
function tracer(a, b) {
  const len = a.distanceTo(b), m = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, len, 5).rotateX(Math.PI / 2), matTracer.clone());
  m.position.copy(a).lerp(b, .5); m.lookAt(b); scene.add(m); fx.push({g:m, t:0, dur:.09, tipo:'tracer'});
  const n = Math.min(12, Math.ceil(len * 1.1));
  for (let i = 1; i <= n; i++) { const q = a.clone().lerp(b, i / n);
    FX.emitir('brilho', {x:q.x, y:q.y, z:q.z, vy:.3, vida:rr(.12, .22), s0:.14, s1:.03, forma:'dot', pal:'tiro', u0:.1, u1:.8, modo:'some', chao:false, atraso:i * .006}); }
}
// clarão de tiro (sem PointLight nova: as luzes vêm da reserva do vfx, então nenhum material recompila)
function flash(p) {
  FX.clarao(p, .85, 'tiro', .1); FX.luz(p, 6, 5, .1);
  FX.emitir('brilho', {x:p.x, y:p.y, z:p.z, vida:.13, s0:.55, s1:.12, forma:'star', rot:Math.random(), pal:'luz', chao:false});
}
function explodir(p, forte, meteoro, soVisual = false) {
  FX.explosao(p, {r:meteoro ? 1.25 : forte ? 1.05 : .8, terra:!!meteoro, faiscas:meteoro ? 18 : undefined});
  if (meteoro) explosoes.push({p:p.clone(), t0:T, forte}); // as pedras de lava e a fumaça do meteoro continuam no vfx
  if (meteoro || forte) queimado(p, meteoro ? 1.25 : .9);
  if (soVisual) { tremor = Math.max(tremor, meteoro ? .2 : .1); return; }
  const mult = Mg.buff > T ? 2 : 1, raio = meteoro ? 2.4 : 2.2, base = meteoro ? 70 : 42;
  for (const e of esqs) { if (e.morto || e.estado === 'subindo') continue; const d = Math.hypot(e.g.position.x - p.x, e.g.position.z - p.z);
    if (d < raio) { e.dano(Math.round((base - base * .45 * d / raio) * mult), false, mult > 1); if (meteoro) e.empurrar(p, 3); } }
  tremor = Math.max(tremor, meteoro ? .45 : forte ? .35 : .22);
}
function efeitosFogo() {
  const ativo = Mg.buff > T && H.vivo;
  if (Mg.buffOn && !ativo) { Mg.buffOn = false; if (heroi.nome === 'Mago' && H.vivo) mensagem('Os orbes se apagaram', 1.4); }
  vfx.inicio();
  if (heroi.nome === 'Mago') { vfx.ignicao(T, H.pos, Mg.orbe, Mg.buffT0); if (H.vivo) vfx.meteoros(T, H.pos, Mg.buffT0, Mg.orbe, Mg.buff, 5); }
  for (const b of bolas) vfx.projetil(T, b.a, b.b, b.t0, b.t1, b.forte && b.rocha);
  for (let i = explosoes.length - 1; i >= 0; i--) { const e = explosoes[i]; if (T - e.t0 > 3.4) explosoes.splice(i, 1); else vfx.explosao(T, e.p, e.t0, e.forte); }
  FX.luzes((p, f, a) => vfx.luz(p, f, a));
  vfx.fim(camera, renderer);
}

// ---------------------------------------------------------------- inimigos: esqueletos saem das covas, goblins das tendas
// golpes: instantes (s) do clipe de ataque em que o golpe acerta (as facas giram duas vezes; o Bruto bate o porrete no chão)
const INIMIGOS = {
  Esqueleto:   {nome:'Esqueleto', alcance:1.5, visao:14, leque:100, cd:1.5, raio:.34, loco:'Walk', ret:'Retrato_Esqueleto'},
  Goblin:      {nome:'Goblin', alcance:1.35, visao:10, leque:100, cd:1.3, raio:.36, loco:'Run', ret:'Retrato_Goblin'},
  GoblinFacas: {nome:'Goblin das Facas', alcance:1.6, visao:11, leque:170, cd:1.6, raio:.34, loco:'Run', ret:'Retrato_GoblinFacas'},
  GoblinBruto: {nome:'Goblin Bruto', alcance:2.1, visao:9, leque:150, cd:2.6, raio:.55, loco:'Walk', ret:'Retrato_GoblinBruto', bruto:true},
  // Vida, dano, armadura e XP vêm do nível real, em combate/progressao.js.
  Zumbi:       {nome:'Zumbi', alcance:1.45, visao:11, leque:110, cd:1.9, raio:.38, loco:'Walk', ret:'Retrato_Zumbi'},
  Carnical:    {nome:'Carniçal', alcance:1.5, visao:13, leque:120, cd:1.45, raio:.36, loco:'Run', ret:'Retrato_Carnical'},
  Necromante:  {nome:'Necromante', alcance:11, visao:15, leque:40, cd:2.7, raio:.38, loco:'Walk', ret:'Retrato_Necromante',
    distancia:true, perto:4.5, maldicao:{cd:10, alcance:12, raio:2.6, aviso:.75, dur:7}},
};
for (const [k, I] of Object.entries(INIMIGOS)) {
  I.nivel = FAIXAS_INIMIGOS[k];
  const base = calcularInimigo(k, I.nivel[0]);
  I.vida = base.vida; I.dano = base.dano; I.xp = base.xp; I.armadura = base.armadura;
  I.vel = velocidadePerseguicao(k);
  const a = META[k].clips.Attack;
  I.golpes = a.spin_s || a.hits_s || [a.impact_s ?? a.hit_s ?? a.release_s];
}
const TIPOS = Object.keys(INIMIGOS);
const ALTURA_MARCA = {Esqueleto:2.25, Goblin:1.62, GoblinFacas:1.66, GoblinBruto:2.35, Zumbi:2.15, Carnical:1.95, Necromante:2.4}; // onde ficam o "!" e as estrelinhas
// A dificuldade pertence ao ponto do mapa e à espécie; trocar ou subir o herói não altera o encontro.
function nivelDe(I, faixa) {
  return nivelDeInimigo(I.nivel, faixa);
}
const clipe = (tipo, n) => META[tipo].clips[n];
const RISE = META.Esqueleto.clips.Rise;
function abrirCova(c) {
  c.ac.paused = false; c.ac.reset(); c.ac.play(); c.estado = 'abrindo'; c.t0 = T;
  agendar(c.burst, () => { poeiraEm(new THREE.Vector3(c.x, .2, c.z), 34); almas(new THREE.Vector3(c.x, 0, c.z), 10); tremor = Math.max(tremor, .2); });
}
function fecharCova(c) { c.ac.reset(); c.ac.play(); c.ac.paused = true; c.ac.time = 0; c.mixer.update(0); c.estado = 'fechada'; c.ocupante = null; }
// ---- ativação de encontros: distância ao ponto e visão livre, incluindo o parceiro da dupla.
function origemPercebe(origem) {
  if (VIAGEM.ativa) return null;
  return encontrarAtivador(origem, H, REMOTOS.values(), MAPA_ID, linhaLivre);
}
function origemDisponivel(origem, renascimento = false) {
  return !origem.ocupante && T >= (origem.livre || 0) && (!origem.ac || renascimento || origem.estado === 'fechada');
}
function origensDormentes() {
  const reservadas = new Map(renascimentos.map(r => [r.origem, r]));
  return [...covas, ...tendas, ...tocas].filter(origem => {
    const r = reservadas.get(origem);
    return (!r || T >= r.em) && origemDisponivel(origem, !!r);
  });
}
function escolherOrigem(origens) {
  const reservadas = new Set(renascimentos.map(r => r.origem));
  let melhor = null, distancia = Infinity;
  for (const origem of origens) {
    if (reservadas.has(origem) || !origemDisponivel(origem)) continue;
    const alvo = origemPercebe(origem);
    if (alvo && alvo.distancia < distancia) { melhor = origem; distancia = alvo.distancia; }
  }
  return melhor;
}
function escolherCova() { return escolherOrigem(covas); }
function escolherTenda() { return escolherOrigem(tendas); }
function vagasInimigos() {
  return Math.max(0, (CFG.maxVivos || 12) - esqs.filter(e => !e.morto && !e.sumir).length);
}
function podeCriarInimigo() {
  return ONLINE.papel !== 'convidado' && !VIAGEM.ativa && CFG.inimigos.length > 0 && vagasInimigos() > 0;
}
// Tipos variados aparecem na floresta sem depender de avanço por ondas.
function sortearGoblin() {
  const n = Math.random();
  return n < .04 ? 'GoblinBruto' : n < .24 ? 'GoblinFacas' : 'Goblin';
}
// um inimigo; na caçada em dupla, quem entrou pelo convite só tem "bonecos" que seguem o anfitrião
class Esq {
  constructor(saida, op = {}) {
    const tipo = this.tipo = op.tipo || 'Esqueleto', I = this.T = INIMIGOS[tipo];
    Object.assign(this, criar(tipo));
    this.anim = new Anim(this.root, tpl[tipo].clips, false);
    this.id = op.id ?? proxIdEsq++; this.boneco = !!op.boneco;
    this.cova = saida?.ac ? saida : null; this.toca = saida?.toca ? saida : null; this.tenda = saida && !saida.ac && !saida.toca ? saida : null;
    if (this.cova) { this.cova.ocupante = this; this.g.position.set(saida.x, 0, saida.z); this.rot = saida.r; }
    else if (this.toca) { this.toca.ocupante = this; this.g.position.set(saida.x, 0, saida.z); this.rot = saida.r; this.subida = 0; }
    else if (this.tenda) { const t = this.tenda; t.ocupante = this; t.livre = Math.max(t.livre || 0, T + 1.1); this.rot = t.r; this.g.position.set(t.sx - Math.sin(t.r) * .75, 0, t.sz - Math.cos(t.r) * .75); this.saindo = 0; }
    else { this.g.position.set(op.x, 0, op.z); this.rot = op.r || 0; }
    this.patrulha = !!op.patrulha; this.patrulhaCentro = this.g.position.clone(); this.patrulhaAlvo = this.g.position.clone();
    this.patrulhaEspera = .4 + Math.random() * 1.5;
    this.g.rotation.y = this.rot;
    this.nivel = op.nivel ?? nivelDe(I, faixaNivelOrigem(MAPA_ID, saida || {x:op.x, z:op.z, tipo}, MAPA.inicio, MAPA.limites));
    const perfil = calcularInimigo(tipo, this.nivel); this.nivel = perfil.nivel;
    this.danoAtaque = perfil.dano; this.xp = perfil.xp; this.armadura = perfil.armadura;
    this.vida = this.max = perfil.vida; this.morto = false; this.estado = saida ? 'subindo' : 'andando'; this.at = null; this.flash = 0; this.lentoAte = 0;
    this.cdMaldicao = 2.5 + Math.random() * 3; this.proxVer = 0; this.vejo = false;
    this.atordoadoAte = 0; this.provocadoAte = 0; this.provocador = null; this.mkT = null; this.mkP = null;
    this.venenoAte = 0; this.venenoDps = 0; this.venenoTick = 0; this.venenoVer = 0;
    this.cd = .6 + Math.random() * .8; this.kv = new THREE.Vector3(); this.escala = (I.bruto ? 1 : .95) + Math.random() * (I.bruto ? .06 : .12); this.g.scale.setScalar(this.escala);
    if (this.cova || (this.toca && this.anim.a.Rise)) { this.anim.tocar('Rise', .001); this.anim.cortar(); }
    else if (this.tenda) { this.anim.setLoco('Walk', 1.25); this.anim.cortar(); }
    else this.anim.cortar();
    this.barra = document.createElement('i'); this.barra.innerHTML = '<u></u>'; this.barra.style.display = 'none'; popEl.appendChild(this.barra);
    if (this.cova) abrirCova(this.cova);
    if (this.toca && !semTela) surgirDaToca(this);
    this.alvoH = null; this.proxMira = 0;
    if (this.boneco) { this.alvoPos = this.g.position.clone(); this.alvoRot = this.rot; this.visto = T; this.ultDano = -9; this.atacandoRede = false; this.quase = false; this.sumir = false; }
  }
  terminarSubida() {
    this.estado = 'andando'; this.anim.full = null; this.anim.alvos(.001); this.anim.cortar();
    if (this.cova) this.cova.estado = 'aberta';
    if (this.toca) this.patrulhaCentro.copy(this.g.position);
  }
  // o herói vivo mais perto, daqui ou de quem está na dupla (no mesmo mapa)
  mirarHeroi() {
    if (this.retornando || T < (this.retornoDescansoAte || 0)) return this.alvoH = null;
    if (this.provocadoAte > T) { // provocado: vai atrás de quem provocou (null = o herói daqui)
      const q = this.provocador;
      if (q === null) { if (H.vivo) return this.alvoH = {pos:H.pos, id:null}; }
      else { const r = REMOTOS.get(q); if (r?.vivo && r.obj && r.mapa === MAPA_ID) return this.alvoH = {pos:r.pos, id:r.id}; }
    }
    const atual = this.alvoH?.id ? REMOTOS.get(this.alvoH.id) : null;
    const atualVivo = this.alvoH && (this.alvoH.id ? atual?.vivo && atual.obj && atual.mapa === MAPA_ID : H.vivo);
    if (T < this.proxMira && atualVivo) return this.alvoH;
    this.proxMira = T + .4;
    const dist = (pos, chave) => GRADE.on ? distCaminho(this.g.position, pos, chave) : d2(pos, this.g.position);
    let m = H.vivo ? {pos:H.pos, id:null} : null, md = m ? dist(H.pos, 'eu') : 1e9;
    for (const r of REMOTOS.values()) if (r.vivo && r.obj && r.mapa === MAPA_ID) { const d = dist(r.pos, r.id); if (d < md) { md = d; m = {pos:r.pos, id:r.id}; } }
    const visao = (this.T.visao || 12) * (GRADE.on && this.alvoH ? 1.6 : 1);
    if (this.provocadoAte <= T && md > visao) return this.alvoH = null;
    return this.alvoH = m;
  }
  // Visão com colisores em todos os mapas, reavaliada a cada 0,2 s.
  veAlvo(alvo) {
    if (T >= this.proxVer || this.alvoVisto !== alvo.id) { this.proxVer = T + .2; this.alvoVisto = alvo.id; this.vejo = linhaLivre(this.g.position, alvo.pos, this.T.raio * .8); }
    return this.vejo;
  }
  // A navegação considera também árvores, túmulos e tendas. O caminho é guardado
  // entre quadros, e recalculado no máximo duas vezes por segundo por inimigo.
  rumoAte(alvo, def) {
    const p = this.g.position, folga = this.T.raio + .025;
    if (linhaLivre(p, alvo.pos, folga)) { this.semCaminhoDesde = null; return def; }
    if (!this.caminhoIA || T >= (this.proxCaminhoIA || 0) || this.chaveCaminhoIA !== alvo.id) {
      this.caminhoIA = []; this.iCaminhoIA = 0; this.chaveCaminhoIA = alvo.id;
      this.proxCaminhoIA = T + .5 + (this.id % 4) * .025;
      const original = NAV.b;
      if (original) {
        // O A* é o mesmo do jogador, mas a máscara precisa caber no corpo do
        // monstro. Cache por grade/raio: trocar mapa descarta a chave antiga.
        Esq.mascarasNav ||= new WeakMap();
        let mascaras = Esq.mascarasNav.get(original);
        if (!mascaras) { mascaras = new Map(); Esq.mascarasNav.set(original, mascaras); }
        let mascara = mascaras.get(this.T.raio);
        if (!mascara) {
          mascara = original.slice(); const a = new THREE.Vector3(), b = new THREE.Vector3();
          for (let k = 0; k < mascara.length; k++) if (!mascara[k]) {
            centroNav(k, a); b.copy(a); resolver(b, this.T.raio + .16);
            if (d2(a, b) > 1e-5) mascara[k] = 1;
          }
          mascaras.set(this.T.raio, mascara);
        }
        // A chamada é síncrona; ordens e AUTO continuam usando sua própria máscara.
        NAV.b = mascara;
        try { caminhoNav(p, alvo.pos, this.caminhoIA, folga); } finally { NAV.b = original; }
      } else caminhoNav(p, alvo.pos, this.caminhoIA, folga);
    }
    const caminho = this.caminhoIA;
    while (this.iCaminhoIA < caminho.length - 1 && d2(p, caminho[this.iCaminhoIA]) < .23
      && linhaLivre(p, caminho[this.iCaminhoIA + 1], folga)) this.iCaminhoIA++;
    const q = caminho[this.iCaminhoIA];
    if (!q || !linhaLivre(p, q, folga)) { this.semCaminhoDesde ??= T; return null; }
    this.semCaminhoDesde = null;
    return Math.atan2(q.x - p.x, q.z - p.z);
  }
  moverIA(rumo, distancia) {
    const p = this.g.position, antes = p.clone(), f = frente(rumo), q = p.clone();
    for (let resto = distancia; resto > 1e-6;) {
      const passo = Math.min(.12, resto); q.copy(p).addScaledVector(f, passo); resolver(q, this.T.raio);
      // A resolução da colisão nunca pode empurrar o inimigo através de uma parede.
      if (!linhaLivre(p, q) || d2(p, q) > passo + .025) break;
      p.copy(q); resto -= passo;
    }
    return d2(antes, p);
  }
  animarPassoIA(vel) {
    const clip = this.anim.a.Run && vel > 1.4 ? 'Run' : this.T.loco;
    // Os dois mortos sem Run mantêm uma passada legível, sem um Walk a 5x.
    this.anim.setLoco(vel > .05 ? clip : 'Idle', vel > .05 ? Math.min(2.5, vel / clipe(this.tipo, clip).speed_mps) : 1);
  }
  iniciarRetorno() {
    if (this.boneco || this.retornando || this.morto || !this.origemRetorno) return;
    this.retornando = true; this.alvoH = null; this.at = null; this.conj = null; this.kv.set(0, 0, 0);
    this.lentoAte = this.atordoadoAte = this.provocadoAte = this.venenoAte = this.venenoVer = 0;
    this.lentoImuneAte = this.atordoamentoImuneAte = 0; this.venenoDps = 0; this.venenoTick = T + 1;
    this.vida = this.max; this.caminhoIA = null; this.semCaminhoDesde = null; this.travadoDesde = null; this.semAlvoDesde = null;
    if (this.aviso) { this.g.remove(this.aviso); this.aviso = null; }
    this.anim.soltar();
  }
  passoRetorno(dt) {
    const d = d2(this.g.position, this.origemRetorno);
    if (d < .28) {
      this.retornando = false; this.engajado = false; this.vida = this.max; this.alvoH = null;
      this.cd = Math.max(this.cd, .6); this.retornoDescansoAte = T + 1; this.proxMira = T + 1;
      this.caminhoIA = null; this.semCaminhoDesde = null; this.travadoDesde = null; this.semAlvoDesde = null; this.animarPassoIA(0); return;
    }
    const alvo = {id:'origem', pos:this.origemRetorno}, def = Math.atan2(alvo.pos.x - this.g.position.x, alvo.pos.z - this.g.position.z);
    const rumo = this.rumoAte(alvo, def), sp = velocidadePerseguicao(this.tipo);
    if (rumo === null) { this.animarPassoIA(0); return; }
    this.rot += difAng(rumo, this.rot) * Math.min(1, dt * 6);
    const andou = this.moverIA(rumo, Math.min(d, sp * dt)); this.animarPassoIA(andou / Math.max(dt, 1e-4));
  }
  andarPatrulha(dt) {
    if (this.patrulhaEspera > 0) { this.patrulhaEspera -= dt; this.anim.setLoco('Idle'); return; }
    let dx = this.patrulhaAlvo.x - this.g.position.x, dz = this.patrulhaAlvo.z - this.g.position.z, d = Math.hypot(dx, dz);
    if (d < .3) {
      for (let k = 0; k < 6; k++) {
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 4.5;
        this.patrulhaAlvo.set(this.patrulhaCentro.x + Math.cos(a) * r, 0, this.patrulhaCentro.z + Math.sin(a) * r);
        if (!GRADE.on || (!rochaEm(this.patrulhaAlvo.x, this.patrulhaAlvo.z) && linhaLivre(this.g.position, this.patrulhaAlvo, this.T.raio))) break;
        this.patrulhaAlvo.copy(this.g.position);
      }
      this.patrulhaEspera = .6 + Math.random() * 2.2; this.anim.setLoco('Idle'); return;
    }
    this.rot += difAng(Math.atan2(dx, dz), this.rot) * Math.min(1, dt * 5);
    const antes = this.g.position.clone();
    this.g.position.x += dx / d * .58 * dt; this.g.position.z += dz / d * .58 * dt;
    resolver(this.g.position, this.T.raio);
    if (d2(antes, this.g.position) < .005) { this.patrulhaEspera = .2; this.patrulhaAlvo.copy(this.g.position); }
    this.anim.setLoco('Walk', .58 / clipe(this.tipo, 'Walk').speed_mps);
  }
  lentificar(seg) {
    if (this.morto || this.retornando || this.estado === 'subindo' || !(seg > 0)) return false;
    if (this.boneco) ONLINE.lento.push([this.id, Math.min(seg, MOVIMENTO.slowMax)]);
    if (T < (this.lentoImuneAte || 0)) return false;
    this.lentoAte = T + Math.min(seg, MOVIMENTO.slowMax);
    this.lentoImuneAte = this.lentoAte + MOVIMENTO.controleImunidade;
    return true;
  }
  // atordoado (raízes, investida, ira da floresta): não anda nem ataca; o Bruto se solta mais rápido
  atordoar(seg) {
    if (this.morto || this.retornando || this.estado === 'subindo' || !(seg > 0)) return false;
    if (this.boneco) ONLINE.atord.push([this.id, Math.min(seg, MOVIMENTO.atordoamentoMax)]);
    if (T < (this.atordoamentoImuneAte || 0)) return false;
    seg = Math.min(seg, MOVIMENTO.atordoamentoMax) * (this.T.bruto ? .6 : 1);
    this.atordoadoAte = T + seg;
    this.atordoamentoImuneAte = this.atordoadoAte + MOVIMENTO.controleImunidade;
    if (this.at || this.conj) { this.at = null; this.conj = null; this.cd = Math.max(this.cd, .5); this.anim.tocar('Hit', .06); }
    if (this.aviso) { this.g.remove(this.aviso); this.aviso = null; }
    return true;
  }
  // envenenado pelas adagas do ninja: perde dps de vida a cada segundo por seg segundos (sem tranco)
  envenenar(dps, seg) {
    if (this.morto || this.retornando || this.estado === 'subindo') return;
    const ativo = this.venenoAte > T;
    if (!ativo) this.venenoTick = T + 1;
    this.venenoDps = ativo ? Math.max(this.venenoDps, dps) : dps; this.venenoAte = T + seg; this.venenoVer = this.venenoAte;
    if (this.boneco) ONLINE.ven.push([this.id, seg]);
  }
  // provocado pelo guerreiro (quem: null = o herói daqui; id = herói da dupla)
  provocar(quem, seg) {
    if (this.morto || this.retornando || this.estado === 'subindo') return;
    this.provocadoAte = T + seg; this.provocador = quem; this.proxMira = 0;
    if (this.boneco) ONLINE.prov.push([this.id, seg]);
  }
  marcas(tonto) {
    const prov = this.provocadoAte > T && !tonto;
    if (!this.mkT && !tonto && !prov) return;
    if (!this.mkT) {
      const h = (ALTURA_MARCA[this.tipo] || 2.1) / this.escala;
      this.mkT = new THREE.Sprite(matTonto); this.mkP = new THREE.Sprite(matProvoca);
      for (const m of [this.mkT, this.mkP]) { m.scale.setScalar(.62 / this.escala); m.position.y = h; m.renderOrder = 9; this.g.add(m); }
    }
    const vivo = !this.morto && !this.sumir;
    this.mkT.visible = tonto && vivo; this.mkP.visible = prov && vivo;
    if (this.mkP.visible) this.mkP.position.y = (ALTURA_MARCA[this.tipo] || 2.1) / this.escala + .06 * Math.sin(T * 9);
  }
  get pos() { return this.g.position; }
  // bruto: o número já vem com o bônus de dano de quem bateu (dano mandado por quem está na dupla)
  dano(n, cabeca, fogo2, cor, mudo = false, bruto = false, semTranco = false, ataque = null) {
    if (this.morto || this.retornando) return;
    const atributos = ataque?.atributos || EST;
    if (!bruto) { n = calcularDano(n, atributos, ataque?.origem || 'habilidade'); ALVO.ultimo = this; ALVO.ultimoT = T; }
    if (!bruto && !semTranco && atributos.critico > 0 && Math.random() * 100 < atributos.critico) { n = Math.round(n * atributos.danoCritico / 100); cabeca = true; } // crítico: número dourado com "!"
    if (!bruto) { n = danoAposArmadura(n, this.armadura || 0, atributos.nivel); registrarCombate(); }
    this.vida -= n; this.flash = .16;
    if (!mudo || this.vida <= 0) pop(cabeca ? n + '!' : String(n), this.g.position, cor || (cabeca ? '#ffcf4a' : fogo2 ? '#ff9a3a' : '#fff4d6'), cabeca || fogo2);
    const tranco = !this.at && !this.conj && this.estado !== 'subindo' && !this.T.bruto && !semTranco; // o Bruto não se abala com pancada (nem ninguém com o veneno)
    if (this.boneco) {
      ONLINE.dano.push([this.id, n, (cabeca ? 1 : 0) | (fogo2 ? 2 : 0) | (mudo ? 4 : 0) | (semTranco ? 8 : 0), cor || '']);
      this.ultDano = T; if (this.vida <= 0) this.quase = true;
      if (tranco && !this.quase) this.anim.tocar('Hit', .06);
      return;
    }
    if (this.vida <= 0) return this.morrer();
    if (tranco) this.anim.tocar('Hit', .06);
  }
  empurrar(p, f) {
    if (this.morto || this.retornando || this.estado === 'subindo') return;
    if (this.boneco) { ONLINE.emp.push([this.id, Math.round(p.x * 100), Math.round(p.z * 100), Math.round(f * 100)]); return; }
    const v = this.g.position.clone().sub(p); v.y = 0; if (v.lengthSq() < 1e-4) v.set(1, 0, 0); this.kv.addScaledVector(v.normalize(), f * (this.T.bruto ? .25 : 1));
  }
  morrer() {
    this.morto = true; this.tm = 0; abatidos++; this.anim.tocar('Die', .08);
    SAVE.stats.abatidos[heroi.nome]++; SAVE.stats.tipos[this.tipo] = (SAVE.stats.tipos[this.tipo] || 0) + 1;
    const recompensa = fatorRecompensa(this.nivel, SAVE.nivel[heroi.nome].lv);
    ganharXP(Math.max(1, Math.round((this.xp ?? this.T.xp) * recompensa)), this.g.position);
    soltarLoot(this.g.position, this.T.bruto ? 3 : this.T.distancia ? 2 : 1, this.nivel, recompensa);
    if (this.conj) this.conj = null;
    if (this.aviso) { this.g.remove(this.aviso); this.aviso = null; }
    this.barra.remove(); almas(this.g.position, 22);
    const origem = this.cova || this.tenda || this.toca;
    if (origem) {
      origem.livre = T + 6;
      if (origem.ocupante === this) origem.ocupante = null;
      if (!this.boneco && !renascimentos.some(r => r.origem === origem)) renascimentos.push({origem, tipo:this.tipo, patrulha:this.patrulha, em:T + 20});
    }
  }
  atacar() {
    const I = this.T;
    if (this.retornando || this.morto) return;
    this.at = {t:0, dur:this.anim.tocar('Attack', .08), golpes:I.golpes, i:0, feito:false};
    if (I.distancia) return;
    this.aviso = aviso(I.alcance + .35, I.leque); this.g.add(this.aviso); this.aviso.scale.setScalar(1 / this.escala);
  }
  // necromante: levanta o cajado e marca o chão onde o alvo está; o círculo acende depois do aviso
  conjurar(alvo) {
    const clip = this.anim.a.Cast ? 'Cast' : 'Attack', dur = this.anim.tocar(clip, .08), ev = clipe(this.tipo, clip);
    this.conj = {t:0, dur, em:ev.cast_s ?? ev.release_s ?? dur * .5, feito:false, x:alvo.pos.x, z:alvo.pos.z};
    this.cdMaldicao = this.T.maldicao.cd * (.85 + Math.random() * .3);
  }
  // dispara o raio sombrio na direção do alvo (o projétil é que acerta ou não)
  dispararRaio(alvo) {
    const s = this.sock('StaffTip'), o = s ? s.getWorldPosition(new THREE.Vector3()) : this.g.position.clone().addScaledVector(frente(this.rot), .5).setY(1.5);
    const dir = new THREE.Vector3(alvo.pos.x - o.x, 0, alvo.pos.z - o.z); if (dir.lengthSq() < .01) dir.copy(frente(this.rot)); dir.normalize();
    criarRaio(o, dir, this.danoAtaque, this.T.alcance + 2.5, this.id, false, undefined, this.nivel);
  }
  // inimigo de longe: guarda distância, atira quando vê e de vez em quando lança o círculo que tira a resistência
  agirDistancia(dt, alvo, d, alvoRot, lentoGelo) {
    const I = this.T, ve = linhaLivre(this.g.position, alvo.pos, I.raio * .8);
    this.cd -= dt; this.cdMaldicao -= dt;
    // perto demais: recua só um pouco (1,1 s) e depois fica e revida por uns segundos (antes fugia sem parar e nunca atacava)
    if (ve && d < I.perto && T > (this.proxRecuo || 0)) { this.recuoAte = T + 1.1; this.proxRecuo = T + 5.5; }
    const recuando = this.recuoAte > T;
    const mirando = Math.abs(difAng(alvoRot, this.rot));
    if (!recuando && ve && d <= I.maldicao.alcance && this.cdMaldicao <= 0 && mirando < .6) { this.conjurar(alvo); return; }
    if (!recuando && ve && d <= I.alcance && this.cd <= 0 && mirando < .35) { this.atacar(); return; }
    let quer = null;
    if (!ve || d > I.alcance * .85) quer = this.rumoAte(alvo, alvoRot);
    else if (recuando) { // recua (ou anda de lado, se a parede não deixa)
      quer = alvoRot + Math.PI; const f = frente(quer);
      if (rochaEm(this.g.position.x + f.x * 1.2, this.g.position.z + f.z * 1.2)) { this.lado = this.lado || (Math.random() < .5 ? 1 : -1); quer = alvoRot + this.lado * Math.PI / 2;
        const f2 = frente(quer); if (rochaEm(this.g.position.x + f2.x * 1.2, this.g.position.z + f2.z * 1.2)) { this.lado = -this.lado; quer = null; } }
    }
    if (quer === null) { this.animarPassoIA(0); this.rot += difAng(alvoRot, this.rot) * Math.min(1, dt * 6); return; }
    this.rot += difAng(quer, this.rot) * Math.min(1, dt * 6);
    const sp = velocidadePerseguicao(this.tipo) * lentoGelo;
    const andou = this.moverIA(quer, sp * dt); this.animarPassoIA(andou / Math.max(dt, 1e-4));
    if (andou < sp * dt * .1) this.travadoDesde ??= T; else this.travadoDesde = null;
  }
  update(dtReal) {
    const dt = dtReal * lento, lentoGelo = this.lentoAte > T ? MOVIMENTO.slowMultiplicador : 1, I = this.T, tonto = this.atordoadoAte > T;
    this.anim.mixer.timeScale = tonto ? .15 : 1;
    this.flash = Math.max(0, this.flash - dtReal);
    const ven = this.venenoVer > T && !this.morto, vk = ven ? .16 + .06 * Math.sin(T * 9 + this.id) : 0;
    this.mat.emissive.setRGB(this.flash * 4 + (lentoGelo < 1 ? .05 : 0) + (tonto ? .16 : 0) + vk * .35, this.flash * 4 + (lentoGelo < 1 ? .18 : 0) + (tonto ? .13 : 0) + vk,
      this.flash * 4 + (lentoGelo < 1 ? .35 : 0));
    this.marcas(tonto);
    if (!this.morto && !this.retornando && this.estado !== 'subindo') {
      if (this.venenoDps > 0 && this.venenoAte > T - .05 && T >= this.venenoTick) { // um tique por segundo, no número verde
        this.venenoTick += 1; const p = this.g.position;
        if (!semTela) { FX.emitir('brilho', {x:p.x, y:1.2, z:p.z, vy:.6, vida:.35, s0:.5, s1:.1, forma:'ring', pal:'veneno', a:.7, modo:'some'}); FX.subir(p, 'veneno', 3, .3, 'ring', .8, .16); }
        this.dano(this.venenoDps, false, false, '#b8ff5a', false, false, true);
      }
      if (ven && !semTela && Math.random() < dtReal * 8) { const p = this.g.position;
        FX.emitir('brilho', {x:p.x + rr(-.3, .3), y:rr(.4, 1.6), z:p.z + rr(-.3, .3), vy:rr(.4, .9), vida:rr(.4, .7), s0:rr(.08, .14), s1:.03, forma:'ring', pal:'veneno', a:.8, modo:'some', chao:false}); }
    }
    if (this.sumir) { this.barra.remove(); const origem = this.cova || this.tenda || this.toca; if (origem?.ocupante === this) origem.ocupante = null; return true; }
    if (this.estado === 'subindo') {
      if (this.toca) {
        this.subida += dt;
        if (!this.boneco && this.subida >= (this.anim.a.Rise ? this.anim.dur.Rise : .7) - 1e-3) {
          const out = this.anim.a.Rise ? clipe(this.tipo, 'Rise').rise_out_m || 0 : 0;
          if (out) { this.g.position.addScaledVector(frente(this.rot), out * this.escala); resolver(this.g.position, I.raio); }
          this.terminarSubida();
        }
      } else if (this.cova) {
        if (!this.boneco && this.anim.a.Rise.time >= this.anim.dur.Rise - 1e-3) {
          this.g.position.addScaledVector(frente(this.rot), RISE.rise_out_m * this.escala);
          this.terminarSubida();
        }
      } else if (this.boneco) { // saindo da tenda, do jeito que o anfitrião mostra
        const p = this.g.position, k = Math.min(1, dtReal * 9); p.x += (this.alvoPos.x - p.x) * k; p.z += (this.alvoPos.z - p.z) * k;
      } else { // sai pela porta da tenda andando reto
        this.saindo += dt; this.g.position.addScaledVector(frente(this.rot), clipe(this.tipo, 'Walk').speed_mps * 1.25 * dt);
        if (this.saindo >= .85) this.terminarSubida();
      }
      this.g.rotation.y = this.rot; this.anim.update(dt); return false;
    }
    this.anim.update(dt);
    if (this.morto) { this.tm += dt; if (this.tm > 3.2) this.g.position.y -= dt * .4; return this.tm > 5; }
    if (!this.boneco) {
      this.origemRetorno ||= this.g.position.clone();
      const vivos = H.vivo || [...REMOTOS.values()].some(r => r.vivo && r.obj && r.mapa === MAPA_ID);
      if (!this.retornando && ((!vivos && this.engajado)
        || d2(this.g.position, this.origemRetorno) >= (GRADE.on ? MOVIMENTO.leashGrade : MOVIMENTO.leashAberto)
        || (this.semCaminhoDesde != null && T - this.semCaminhoDesde >= MOVIMENTO.semAlvoMax)
        || (this.travadoDesde != null && T - this.travadoDesde >= MOVIMENTO.semAlvoMax))) this.iniciarRetorno();
      if (this.retornando) { this.passoRetorno(dt); this.g.rotation.y = this.rot; return false; }
    }
    if (tonto && !this.boneco) { // preso: só o empurrão ainda mexe
      this.g.position.addScaledVector(this.kv, dt); this.kv.multiplyScalar(Math.exp(-6 * dt));
      this.anim.setLoco('Idle'); this.g.rotation.y = this.rot; resolver(this.g.position, I.raio); return false;
    }
    let alvo = null, d = 1e9, alvoRot = this.rot;
    if (this.boneco) {
      // segue o que o anfitrião mandou, suavizando entre uma foto e outra
      const p = this.g.position, ox = p.x, oz = p.z, k = Math.min(1, dtReal * 9);
      p.x += (this.alvoPos.x - p.x) * k; p.z += (this.alvoPos.z - p.z) * k;
      if (d2(p, this.alvoPos) > 3) { p.x = this.alvoPos.x; p.z = this.alvoPos.z; }
      this.velRede = Math.hypot(p.x - ox, p.z - oz) / Math.max(dtReal, 1e-4);
      alvoRot = this.alvoRot; this.rot += difAng(alvoRot, this.rot) * Math.min(1, dtReal * 10);
    } else {
      this.g.position.addScaledVector(this.kv, dt); this.kv.multiplyScalar(Math.exp(-6 * dt));
      alvo = this.mirarHeroi();
      if (alvo) {
        this.engajado = true; this.semAlvoDesde = null;
        const vx = alvo.pos.x - this.g.position.x, vz = alvo.pos.z - this.g.position.z; d = Math.hypot(vx, vz); alvoRot = Math.atan2(vx, vz);
      } else if (this.engajado || this.vida < this.max) {
        this.semAlvoDesde ??= T;
        if (T - this.semAlvoDesde >= MOVIMENTO.semAlvoMax) { this.iniciarRetorno(); this.passoRetorno(dt); this.g.rotation.y = this.rot; return false; }
      }
    }
    if (this.at) {
      const a = this.at, ult = a.golpes[a.golpes.length - 1], antes = a.t; a.t += dt;
      if (!this.boneco && a.t < a.golpes[0] * .55) this.rot += difAng(alvoRot, this.rot) * Math.min(1, dt * 8);
      if (!this.boneco && !I.distancia && alvo) {
        const limite = a.golpes[0] * .85, avancar = Math.max(0, Math.min(a.t, limite) - Math.min(antes, limite));
        const sp = velocidadePerseguicao(this.tipo) * lentoGelo;
        if (avancar > 0 && linhaLivre(this.g.position, alvo.pos)) {
          this.moverIA(this.rot, Math.min(sp * avancar, Math.max(0, d - I.raio - .4)));
          d = d2(this.g.position, alvo.pos); alvoRot = Math.atan2(alvo.pos.x - this.g.position.x, alvo.pos.z - this.g.position.z);
        }
      }
      while (a.i < a.golpes.length && a.t >= a.golpes[a.i]) {
        a.i++; if (a.i === a.golpes.length) a.feito = true;
        if (I.distancia) { if (alvo && !this.boneco) this.dispararRaio(alvo); }
        else if (alvo && d < I.alcance + .5 && linhaLivre(this.g.position, alvo.pos)
          && Math.abs(difAng(alvoRot, this.rot)) < I.leque * Math.PI / 360 + .2) acertarHeroi(alvo, this);
        if (I.bruto && !semTela) { const q = this.g.position.clone().addScaledVector(frente(this.rot), 1.3); poeiraEm(q, 22, [.42, .34, .24]);
          tremor = Math.max(tremor, .32 * Math.max(0, 1 - d2(q, H.pos) / 9)); }
      }
      if (this.aviso) {
        const u = Math.min(1, a.t / ult);
        this.aviso.children[0].material.opacity = a.t < ult ? .14 + .3 * u : Math.max(0, .44 - (a.t - ult) * 4);
        this.aviso.fill.scale.setScalar(Math.max(.01, u)); this.aviso.fill.material.opacity = a.t < ult ? .35 : 0;
        if (a.t > ult + .12) { this.g.remove(this.aviso); this.aviso = null; }
      }
      if (a.t >= a.dur) { this.at = null; this.cd = I.cd * (.85 + Math.random() * .3); }
    } else if (this.conj) { // necromante conjurando: parado, olhando para onde o círculo vai cair
      const c = this.conj; c.t += dt;
      this.rot += difAng(Math.atan2(c.x - this.g.position.x, c.z - this.g.position.z), this.rot) * Math.min(1, dt * 8);
      if (!c.feito && c.t >= c.em) { c.feito = true; if (!this.boneco) criarMaldicao(c.x, c.z, this.T.maldicao); else maoMaldicao(this); }
      if (c.t >= c.dur) this.conj = null;
    } else if (this.boneco) {
      const v = this.velRede || 0;
      this.animarPassoIA(v > .2 ? v : 0);
    } else if (!alvo) {
      if (this.patrulha) this.andarPatrulha(dt);
      else { this.anim.setLoco('Idle'); this.rot += difAng(alvoRot, this.rot) * Math.min(1, dt * 3); }
    } else if (I.distancia) this.agirDistancia(dt, alvo, d, alvoRot, lentoGelo);
    else {
      this.cd -= dt;
      const ve = linhaLivre(this.g.position, alvo.pos, I.raio * .8);
      if (d > I.alcance + .1 || !ve) { // longe (ou atrás de uma quina): vai pelo caminho
        const rumo = this.rumoAte(alvo, alvoRot);
        const sp = velocidadePerseguicao(this.tipo) * lentoGelo;
        if (rumo !== null) {
          this.rot += difAng(rumo, this.rot) * Math.min(1, dt * 6);
          const andou = this.moverIA(rumo, sp * dt); this.animarPassoIA(andou / Math.max(dt, 1e-4));
          if (andou < sp * dt * .1) this.travadoDesde ??= T; else this.travadoDesde = null;
        } else this.animarPassoIA(0);
      } else {
        this.rot += difAng(alvoRot, this.rot) * Math.min(1, dt * 6);
        this.anim.setLoco('Idle');
        if (this.cd <= 0 && Math.abs(difAng(alvoRot, this.rot)) < .5) this.atacar();
      }
    }
    this.g.rotation.y = this.rot;
    if (!this.boneco) resolver(this.g.position, I.raio);
    return false;
  }
}
function acertarHeroi(alvo, e, n = e.danoAtaque ?? e.T.dano) { if (alvo.id) enviarSala({t:'f', para:alvo.id, n, nivel:e.nivel}); else ferir(n, e, e.nivel); }
// nome da sala em que o herói está (catacumbas): aparece ao entrar e fica no quadro do mapa
const ZONA = {atual:null, prox:0};
function zonaAtual() {
  if (!MAPA.zonas || T < ZONA.prox) return; ZONA.prox = T + .4;
  const z = MAPA.zonas.find(k => H.pos.x >= k.x0 && H.pos.x <= k.x1 && H.pos.z >= k.z0 && H.pos.z <= k.z1);
  if (z && z.id !== ZONA.atual) { ZONA.atual = z.id; $('#campoTitulo').textContent = z.nome; if (T > 3) mensagem(z.nome, 1.5); }
}
// ---- catacumbas: surgimento nas tocas, raio sombrio e o círculo que tira a resistência
function surgirDaToca(e) {
  const p = e.g.position;
  if (e.tipo === 'Necromante') { FX.coluna(p, .9, 3.2, 'necro', 1.1); FX.circulo(p, 1.3, 'necro', 1.4, 1.2, 1, 'profano'); FX.subir(p, 'necro', 10, .9, 'ring', 1.6, .25); }
  else { poeiraEm(new THREE.Vector3(p.x, .2, p.z), 26); FX.detritos(p, 6, 'terra', .7); if (e.tipo === 'Zumbi') almas(p, 8); }
}
const RAIOS = []; let proxIdRaio = 1;
const geoRaio = new THREE.IcosahedronGeometry(.17, 0), matRaio = brilho('#7dffcf', 2.6);
// raio sombrio do necromante: voa reto, para na parede e acerta quem estiver no caminho (o anfitrião decide o dano)
function criarRaio(o, dir, dano, alcance, dono, visual = false, id = proxIdRaio++, nivel = 1) {
  const m = new THREE.Mesh(geoRaio, matRaio); m.position.copy(o); scene.add(m);
  const r = {id, m, p:o.clone(), v:dir.clone().setLength(9.5), resto:alcance, dano, dono, visual, nivel};
  RAIOS.push(r); if (!visual && ONLINE.papel === 'anfitriao') ONLINE.raios.push([id, Math.round(o.x * 100), Math.round(o.y * 100), Math.round(o.z * 100), Math.round(dir.x * 1000), Math.round(dir.z * 1000), Math.round(alcance * 10)]);
  if (!semTela) { FX.clarao(o, .9, 'necro', .15); FX.faiscas(o, 'necro', 5, .8, dir); }
  return r;
}
function estourarRaio(r, k = 1) {
  if (!semTela) { FX.impacto(r.p, 'necro', 1.1 * k, r.v.clone().normalize()); FX.subir(r.p, 'necro', 4, .4, 'ring', .9, .15); }
  scene.remove(r.m); RAIOS.splice(RAIOS.indexOf(r), 1);
}
function atualizarRaios(dt) {
  for (let i = RAIOS.length - 1; i >= 0; i--) {
    const r = RAIOS[i], passo = r.v.length() * dt * lento;
    r.p.addScaledVector(r.v, dt * lento); r.resto -= passo; r.m.position.copy(r.p); r.m.rotation.x += dt * 7; r.m.rotation.y += dt * 9;
    if (!semTela && Math.random() < .9) FX.emitir('brilho', {x:r.p.x + rr(-.06, .06), y:r.p.y + rr(-.06, .06), z:r.p.z + rr(-.06, .06), vx:-r.v.x * .08, vz:-r.v.z * .08, vy:rr(-.1, .3),
      vida:rr(.25, .45), s0:rr(.16, .26), s1:.02, forma:Math.random() < .3 ? 'star' : 'dot', pal:'necro', modo:'some'});
    if (rochaEm(r.p.x, r.p.z) || r.resto <= 0) { estourarRaio(r, .8); continue; }
    if (H.vivo && d2(r.p, H.pos) < .55) { if (!r.visual) ferir(r.dano, null, r.nivel); estourarRaio(r); continue; }
    if (!r.visual) { // na dupla, o raio também acerta o herói de quem entrou
      let ac = null; for (const q of REMOTOS.values()) if (q.vivo && q.mapa === MAPA_ID && d2(r.p, q.pos) < .55) { ac = q; break; }
      if (ac) { enviarSala({t:'f', para:ac.id, n:r.dano, nivel:r.nivel}); estourarRaio(r); }
    } else for (const q of REMOTOS.values()) if (q.vivo && q.mapa === MAPA_ID && d2(r.p, q.pos) < .55) { estourarRaio(r); break; }
  }
}
function limparRaios() { for (const r of RAIOS) scene.remove(r.m); RAIOS.length = 0; MALDICOES.length = 0; MALDICOES_VISTAS.clear(); H.semResist = 0; }
const MALDICOES = [], MALDICOES_VISTAS = new Set(); let proxIdMaldicao = 1;
// círculo profano: depois do aviso, quem fica em cima perde toda a resistência (defesa 0) enquanto estiver nele e por mais 1 s
function criarMaldicao(x, z, cfg, id = proxIdMaldicao++, restoAviso = cfg.aviso, restoDur = cfg.dur) {
  const p = new THREE.Vector3(x, 0, z), m = {id, x, z, r:cfg.raio, ativa:T + restoAviso, fim:T + restoAviso + restoDur, aceso:false, proxFx:0};
  MALDICOES.push(m);
  if (!semTela && restoAviso > .05) { FX.circulo(p, cfg.raio * .92, 'maldicao', restoAviso + .1, 2.2, .55, 'profano'); FX.onda(p, cfg.raio, 'maldicao', restoAviso, .2); }
  return m;
}
function maoMaldicao(e) { if (semTela) return; const s = e.sock('StaffTip'), o = s ? s.getWorldPosition(new THREE.Vector3()) : e.g.position.clone().setY(1.8); FX.clarao(o, 1.2, 'maldicao', .25); FX.faiscas(o, 'maldicao', 6, .8); }
const naMaldicao = p => MALDICOES.some(m => T >= m.ativa && T < m.fim && Math.hypot(p.x - m.x, p.z - m.z) < m.r);
function atualizarMaldicoes() {
  for (let i = MALDICOES.length - 1; i >= 0; i--) {
    const m = MALDICOES[i];
    if (T >= m.fim) { MALDICOES.splice(i, 1); continue; }
    if (T < m.ativa) continue;
    const p = new THREE.Vector3(m.x, 0, m.z);
    // com a aba em segundo plano não há desenho: o círculo acende quando a tela voltar, com o tempo que resta
    if (!m.aceso && !semTela) { m.aceso = true; FX.circulo(p, m.r, 'maldicao', m.fim - T, .35, 1.25, 'profano'); FX.onda(p, m.r * 1.1, 'maldicao', .5, .3); FX.clarao(p.clone().setY(.4), 2.2, 'maldicao', .25); }
    if (!semTela && T > m.proxFx) { m.proxFx = T + .09; const a = Math.random() * 6.28, rr_ = Math.sqrt(Math.random()) * m.r;
      FX.emitir('brilho', {x:m.x + Math.cos(a) * rr_, y:.1, z:m.z + Math.sin(a) * rr_, vy:rr(.5, 1.2), vida:rr(.6, 1.1), s0:rr(.12, .22), s1:.02, forma:Math.random() < .5 ? 'ring' : 'dot', pal:'maldicao', a:.8, modo:'some'}); }
  }
  if (H.vivo && naMaldicao(H.pos)) {
    if (!(H.semResist > T)) { pop('sem resistência!', H.pos, '#d59aff', true); FX.subir(H.pos, 'maldicao', 6, .5, 'ring', 1.2, .2); }
    H.semResist = T + 1;
  }
  $('#maldicao').hidden = !(H.semResist > T && H.vivo);
}
function separar() {
  const vivos = esqs.filter(e => !e.morto && e.estado !== 'subindo' && !e.boneco);
  for (let i = 0; i < vivos.length; i++) {
    const a = vivos[i].g.position, ra = vivos[i].T.raio;
    for (let j = i + 1; j < vivos.length; j++) {
      const b = vivos[j].g.position, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01, min = (ra + vivos[j].T.raio) * 1.1;
      if (d < min) { const k = (min - d) / 2 / d; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; }
    }
    const dx = a.x - H.pos.x, dz = a.z - H.pos.z, d = Math.hypot(dx, dz) || .01, min = ra + .38;
    if (d < min && H.vivo) { a.x += dx / d * (min - d); a.z += dz / d * (min - d); }
    for (const r of REMOTOS.values()) {
      if (!r.vivo || r.mapa !== MAPA_ID) continue;
      const rx = a.x - r.pos.x, rz = a.z - r.pos.z, rd = Math.hypot(rx, rz) || .01;
      if (rd < min) { a.x += rx / rd * (min - rd); a.z += rz / rd * (min - rd); }
    }
  }
}
// Solta um inimigo apenas quando um ponto disponível percebe um herói.
function escolherToca(tipo) { return escolherOrigem(tocas.filter(t => !tipo || t.tipo === tipo)); }
function erguer(perto, tipo) {
  if (!podeCriarInimigo()) return false;
  if (tocas.length) { const t = escolherToca(tipo); if (!t) return false; esqs.push(new Esq(t, {tipo:t.tipo, patrulha:true})); return true; }
  if (covas.length) { const c = escolherCova(); if (!c) return false; esqs.push(new Esq(c, {tipo:'Esqueleto', patrulha:true})); return true; }
  const t = escolherTenda(); if (!t) return false;
  esqs.push(new Esq(t, {tipo:tipo || sortearGoblin(), patrulha:true})); return true;
}
function erguerEm(id) {
  if (!podeCriarInimigo()) return false;
  const c = escolherOrigem(covas.filter(k => k.id === id)); if (!c) return false;
  esqs.push(new Esq(c, {tipo:'Esqueleto', patrulha:true})); return true;
}
function processarRenascimentos() {
  if (!podeCriarInimigo()) return;
  let vagas = vagasInimigos();
  for (let i = renascimentos.length - 1; i >= 0; i--) {
    if (vagas <= 0) break;
    const r = renascimentos[i]; if (T < r.em) continue;
    const {origem} = r;
    if (!origemDisponivel(origem, true) || !origemPercebe(origem)) continue;
    if (origem.ac && origem.estado !== 'fechada') fecharCova(origem);
    esqs.push(new Esq(origem, {tipo:r.tipo, patrulha:r.patrulha})); renascimentos.splice(i, 1); vagas--;
  }
}
// ocupado numa habilidade (não leva o tranco do golpe, não monta)
function heroiOcupado() {
  const n = heroi.nome;
  return (n === 'Cowboy' && ocupadoCow()) || (n === 'Mago' && Mg.ocupado > T) || (n === 'Monge' && (Mo.ocupado > T || !!Mo.salto || ouroAtivo()))
    || (n === 'Guerreiro' && (ocupadoGu() || Gu.postura > T)) || (n === 'Arqueira' && ocupadaAr()) || (n === 'Druida' && ocupadaDr())
    || (n === 'Ninja' && ocupadoNj());
}
function gastarDurabilidadeArmadura(dano) {
  const eq = SAVE.equip[heroi.nome]; let quebrou = false;
  for (const [slot, id] of Object.entries(eq)) if (id && ehArmadura(slot, id)) {
    const antes = durabilidadeItem(id), depois = Math.max(0, antes - 1); // um ponto por golpe recebido, em qualquer nível
    if (depois !== antes) SAVE.durabilidade[id] = depois;
    if (antes > 0 && depois === 0) { quebrou = true; mensagem(`${ITENS[id].nome} quebrou! Repare na mochila com ouro.`, 2.4); }
  }
  if (Object.keys(eq).some(slot => eq[slot] && ehArmadura(slot, eq[slot]))) {
    salvar(); marcarInv();
    if (quebrou) recalcular();
  }
}
function perderXPNaMorte() {
  const nv = SAVE.nivel[heroi.nome];
  if (nv.xp > 0) {
    const perda = Math.min(nv.xp, Math.max(1, Math.floor(nv.xp * .1)));
    nv.xp -= perda; hudNivel(); salvar();
    mensagem(`Você morreu e perdeu ${perda} XP (10% da barra).`, 2.4);
  } else if (nv.lv > 1) {
    nv.lv--; nv.xp = 0; recalcular(); hudTrava(); salvar();
    mensagem(`Você morreu sem XP e perdeu um nível. Agora está no nível ${nv.lv}.`, 3);
  } else mensagem('Você morreu. No nível 1 não é possível perder mais níveis.', 2.4);
}
function ferir(n, de, nivelAtacante = de?.nivel ?? 1) {
  if (!H.vivo) return;
  if (H.iframes > 0) { pop('esquivou!', H.pos, '#9fd0ff'); return; }
  const ouro = ouroAtivo(), postura = heroi.nome === 'Guerreiro' && Gu.postura > T;
  registrarCombate();
  n = danoAposArmadura(n, H.semResist > T ? 0 : EST.armadura, nivelAtacante); // o círculo do necromante anula a armadura
  if (ouro) n = Math.max(1, Math.round(n * .3));
  if (postura) n = Math.max(1, Math.round(n * POSTURA_DEF));
  H.vida = Math.max(0, H.vida - n); pop('-' + n, H.pos, ouro ? '#ffd36a' : postura ? '#ffb08a' : '#ff8a7a'); feridaT = ouro ? .12 : postura ? .2 : .35;
  gastarDurabilidadeArmadura(n);
  if (H.vida <= 0) { perderXPNaMorte(); H.vivo = false; heroi.anim.tocar('Die', .08); C.esq = null; Mo.salto = null; if (Mo.douradoOn) fimDourado(false); Mg.buff = Math.min(Mg.buff, T); soltarDinamite();
    Gu.investida = null; Gu.giro = null; Gu.postura = Math.min(Gu.postura, T); Ar.recuo = null; Dr.curaAte = Math.min(Dr.curaAte, T); pararNinja();
    $('#morto').style.display = 'block'; mensagem('', 0); lento = 1; }
  else if (!heroiOcupado()) heroi.anim.tocar('Hit', .06);
}
function reviver() {
  if (H.vivo) return;
  H.vivo = true; H.vida = H.vidaMax; H.mana = H.manaMax; $('#morto').style.display = 'none';
  const a = heroi.anim; a.full = null; a.cima = null; for (const x of Object.values(a.a)) { x.w = 0; x.tw = 0; } a.setLoco('Idle'); a.alvos(.01);
  for (const e of esqs) { const v = e.g.position.clone().sub(H.pos); v.y = 0; if (v.length() < 5 && !e.morto && e.estado !== 'subindo') e.g.position.addScaledVector(v.normalize(), 5 - v.length()); }
}

// ---------------------------------------------------------------- entrada
const teclas = new Set(), ndc = new THREE.Vector2(), ray = new THREE.Raycaster(), chaoPlano = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
// câmera sempre de cima e de longe (top-down): inclinada 60 graus; a roda só afasta ou aproxima dentro da faixa de longe
const CAM = {sen:Math.sin(Math.PI / 3), cos:Math.cos(Math.PI / 3), perto:17, longe:30};
let dist = innerWidth < innerHeight ? 27 : 21;
function pontoChao(cx, cy) { const r = canvas.getBoundingClientRect(); ndc.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(chaoPlano, new THREE.Vector3()); }
// ---------------------------------------------------------------- comandos no estilo LoL
// Clique direito: no chão anda, num monstro ataca (segurar o botão continua andando para onde o cursor está).
// A: atacar-mover no cursor (ataca o monstro mais perto do cursor que já está no alcance, ou anda até lá atacando quem
// entrar no alcance) · S: para tudo (cancela o golpe em preparo) · Q W E R (ou 1 a 4): segurar mostra a mira, soltar lança.
// Clique esquerdo seleciona o monstro (quadro do alvo); com a mira aberta, lança.
const CURSOR = {x:0, y:0, ok:false, p:new THREE.Vector3(0, 0, 6), dir:false, proxDir:0, sobre:null, estilo:''};
const tela3 = new THREE.Vector3();
const CURSOR_NORMAL = `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28' viewBox='0 0 28 28'><path d='M3 2 3 22 8.5 17 12.5 26 16 24.5 12 15.5 19.5 15.5Z' fill='#ecdcaa' stroke='#3a2a12' stroke-width='1.6' stroke-linejoin='round'/></svg>")}") 3 2, auto`;
const CURSOR_ATAQUE = `url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='30' height='30' viewBox='0 0 30 30'><path d='M2 2 8 2 21 15 15 21 2 8Z' fill='#ff5a4a' stroke='#3a0d08' stroke-width='1.5' stroke-linejoin='round'/><path d='M14 22 22 14 M18 22 22 26 26 22 22 18' fill='#c9a36a' stroke='#3a0d08' stroke-width='2.2' stroke-linecap='round'/></svg>")}") 2 2, auto`;
// o monstro sob o cursor: perto do corpo na tela ou perto do pé no chão
function inimigoSob(cx, cy) {
  const r = canvas.getBoundingClientRect(), chao = pontoChao(cx, cy); let m = null, md = 1e9;
  for (const e of esqs) {
    if (e.morto || e.sumir) continue;
    tela3.copy(e.g.position); tela3.y = (ALTURA_MARCA[e.tipo] || 2) * .45 * (e.escala || 1); tela3.project(camera);
    const sx = r.left + (tela3.x + 1) / 2 * r.width, sy = r.top + (1 - tela3.y) / 2 * r.height, dp = Math.hypot(sx - cx, sy - cy);
    const perto = dp < 34 || (chao && d2(chao, e.g.position) < (e.T.raio || .4) + .45);
    if (perto && dp < md) { md = dp; m = e; }
  }
  return m;
}
// a cada quadro: o ponto do chão sob o cursor (a câmera anda), o cursor de ataque e o clique direito segurado
function cursorPorQuadro() {
  if (!CURSOR.ok || TOQUE) return;
  const p = pontoChao(CURSOR.x, CURSOR.y); if (p) CURSOR.p.copy(p);
  CURSOR.sobre = inimigoSob(CURSOR.x, CURSOR.y);
  const estilo = CURSOR.sobre && !CURSOR.sobre.morto ? CURSOR_ATAQUE : CURSOR_NORMAL;
  if (estilo !== CURSOR.estilo) { CURSOR.estilo = estilo; canvas.style.cursor = estilo; }
  if (CURSOR.dir && T > CURSOR.proxDir && H.vivo) {
    CURSOR.proxDir = T + .15;
    if (podeAtacar(CURSOR.sobre)) { if (ORDEM.tipo !== 'atacar' || ORDEM.alvo !== CURSOR.sobre) ordemAtacar(CURSOR.sobre, false); }
    else if (ORDEM.tipo !== 'atacar') ordemMover(CURSOR.p, false);
  }
}
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { CURSOR.x = e.clientX; CURSOR.y = e.clientY; CURSOR.ok = true; } });
canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') CURSOR.dir = false; });
canvas.addEventListener('pointerdown', e => {
  canvas.focus(); esconderDica();
  const p = pontoChao(e.clientX, e.clientY);
  if (e.pointerType !== 'mouse') { document.body.classList.add('toque'); toqueNoMapa(e.clientX, e.clientY, p); return; }
  CURSOR.x = e.clientX; CURSOR.y = e.clientY; CURSOR.ok = true; if (p) CURSOR.p.copy(p);
  if (e.button === 2) {
    if (MIRA.i >= 0) { fecharMira(); return; } // com a mira aberta, o clique direito desiste da habilidade
    if (!H.vivo) return;
    const alvo = inimigoSob(e.clientX, e.clientY);
    if (podeAtacar(alvo)) ordemAtacar(alvo); else if (p) ordemMover(p);
    CURSOR.dir = true; CURSOR.proxDir = T + .2;
  } else if (e.button === 0) {
    if (MIRA.i >= 0) { lancarMira(); return; }
    if (p) fixarAlvo(p);
  }
});
addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && e.button === 2) CURSOR.dir = false; });
canvas.addEventListener('wheel', e => { e.preventDefault(); dist = Math.min(CAM.longe, Math.max(CAM.perto, dist * (e.deltaY > 0 ? 1.06 : .95))); }, {passive:false});
// celular: tocar num monstro manda atacar; no chão só seleciona (ataque e habilidades ficam nos botões do canto)
function toqueNoMapa(cx, cy, p) { const e = inimigoSob(cx, cy); if (podeAtacar(e)) ordemAtacar(e); else if (p) fixarAlvo(p); }
// mira das habilidades (lançamento rápido com indicador): a tecla abre, soltar lança no cursor
const MIRA = {i:-1, tecla:null, p:new THREE.Vector3(), toque:false};
const TECLA_HAB = {KeyQ:0, KeyW:1, KeyE:2, KeyR:3, Digit1:0, Digit2:1, Digit3:2, Digit4:3};
function abrirMira(i, tecla) {
  if (!heroi || !H.vivo) return;
  if (!prontaAuto(i)) { usar(i); return; } // usar() mostra o motivo: nível, recarga ou mana
  MIRA.i = i; MIRA.tecla = tecla; MIRA.toque = false;
}
function fecharMira() { MIRA.i = -1; MIRA.tecla = null; MIRA.toque = false; }
function lancarMira() {
  const i = MIRA.i, p = MIRA.toque ? MIRA.p : CURSOR.p; fecharMira();
  if (i < 0) return;
  H.mira.set(p.x, 0, p.z); usar(i);
}
addEventListener('keydown', e => {
  if (e.target.closest?.('input, textarea')) { if (e.code === 'Escape') e.target.blur(); return; }
  if (grupoAberto()) { if (e.code === 'Escape' || (e.code === 'KeyG' && !e.repeat)) fecharGrupo(); return; }
  if (e.target.closest?.('button, summary') && (e.code === 'Space' || e.code === 'Enter')) return;
  if (e.code === 'KeyI' || e.code === 'KeyB') { if (!e.repeat) invAberto() ? fecharInv() : abrirInv(); return; }
  if (invAberto()) { if (e.code === 'Escape') fecharInv(); return; }
  if (!e.repeat && e.code === 'KeyM') montar();
  if (!e.repeat && e.code === 'Digit5') usarPocao('pocao_vida');
  if (!e.repeat && e.code === 'Digit6') usarPocao('pocao_mana');
  teclas.add(e.code); esconderDica();
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  if (e.repeat) return;
  if (e.code in TECLA_HAB) abrirMira(TECLA_HAB[e.code], e.code);
  else if (e.code === 'KeyA') { if (H.vivo) ordemAtacarMover(CURSOR.ok ? CURSOR.p : H.pos.clone().addScaledVector(frente(H.rot), 3)); }
  else if (e.code === 'KeyS') pararTudo();
  else if (e.code === 'Escape') fecharMira();
  if (e.code === 'KeyH') trocar(HEROIS[(HEROIS.indexOf(heroi.nome) + 1) % HEROIS.length]);
  if (e.code === 'Enter') reviver();
  if (e.code === 'KeyT') alternarAuto();
  if (e.code === 'KeyG') abrirGrupo();
});
addEventListener('keyup', e => { teclas.delete(e.code); if (MIRA.tecla === e.code) lancarMira(); });
addEventListener('blur', () => { teclas.clear(); CURSOR.dir = false; fecharMira(); });
const joy = {x:0, y:0, on:false}, joyEl = $('#joy'), knob = $('#knob');
function mover(e) { const r = joyEl.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } joy.x = x; joy.y = y; knob.style.transform = `translate(${x * 35}px,${y * 35}px)`; }
const soltarJoy = () => { joy.on = false; joy.x = joy.y = 0; knob.style.transform = ''; };
joyEl.addEventListener('pointerdown', e => { joy.on = true; joyEl.setPointerCapture(e.pointerId); mover(e); });
joyEl.addEventListener('pointermove', e => joy.on && mover(e));
joyEl.addEventListener('pointerup', soltarJoy); joyEl.addEventListener('pointercancel', soltarJoy);
// ---- celular no estilo Wild Rift: o botão de ataque bate no monstro mais perto (segurar continua caçando) e as habilidades
// se arrastam para mirar: soltar lança, um toque sem arrastar mira sozinho no monstro mais perto e soltar em "Cancelar" desiste
const TQ = {ataque:false, arraste:null}, tAtk = $('#tAtk'), tCancel = $('#tCancel');
function alvoDoBotao() {
  const f = ALVO.fixo; if (podeAtacar(f) && d2(f.g.position, H.pos) < ALCANCE[heroi.nome].basico + 5) return f;
  let m = null, md = ALCANCE[heroi.nome].basico + 4;
  for (const e of esqs) { if (!podeAtacar(e)) continue; const d = d2(e.g.position, H.pos); if (d < md && linhaLivre(H.pos, e.g.position)) { md = d; m = e; } }
  return m;
}
function botaoAtaque() { if (!H.vivo) return; const e = alvoDoBotao(); if (e && (ORDEM.tipo !== 'atacar' || ORDEM.alvo !== e)) ordemAtacar(e); }
tAtk.addEventListener('pointerdown', e => { e.preventDefault(); tAtk.setPointerCapture(e.pointerId); TQ.ataque = true; tAtk.classList.add('on'); botaoAtaque(); });
const soltarAtaque = () => { TQ.ataque = false; tAtk.classList.remove('on'); };
tAtk.addEventListener('pointerup', soltarAtaque); tAtk.addEventListener('pointercancel', soltarAtaque);
// segurando o botão de ataque: quando o alvo cai, já pega o próximo
function passoToque() { if (TQ.ataque && H.vivo && !(ORDEM.tipo === 'atacar' && podeAtacar(ORDEM.alvo))) botaoAtaque(); }
function miraSozinha(i) {
  if (heroi.nome === 'Cowboy' && i === 1) { const d = joy.on && Math.hypot(joy.x, joy.y) > .2 ? new THREE.Vector3(joy.x, 0, joy.y).normalize() : frente(H.rot); return H.pos.clone().addScaledVector(d, 4); }
  const alvo = podeAtacar(ALVO.fixo) ? ALVO.fixo : maisPerto(); return alvo ? alvo.g.position.clone() : H.pos.clone().addScaledVector(frente(H.rot), 6);
}
for (let i = 0; i < 4; i++) {
  const b = $('#t' + (i + 1));
  b.addEventListener('pointerdown', e => {
    e.preventDefault(); if (!heroi || !H.vivo) return;
    if (!prontaAuto(i)) { usar(i); return; }
    b.setPointerCapture(e.pointerId);
    TQ.arraste = {i, x:e.clientX, y:e.clientY, mov:false, cancela:false};
    MIRA.i = i; MIRA.tecla = null; MIRA.toque = true; MIRA.p.copy(miraSozinha(i)); b.classList.add('mirando');
  });
  b.addEventListener('pointermove', e => {
    const a = TQ.arraste; if (!a || a.i !== i) return;
    const dx = e.clientX - a.x, dy = e.clientY - a.y, L = Math.hypot(dx, dy);
    if (L > 14) a.mov = true;
    if (!a.mov) return;
    tCancel.hidden = false;
    const r = tCancel.getBoundingClientRect();
    a.cancela = e.clientX > r.left - 12 && e.clientX < r.right + 12 && e.clientY > r.top - 12 && e.clientY < r.bottom + 12;
    tCancel.classList.toggle('sobre', a.cancela);
    // a tela olha para o norte: arrastar para a direita mira para +x e para baixo mira para +z
    const f = FORMA_HAB[heroi.nome][i], R = Math.max(ALCANCE[heroi.nome].habilidades[i], 1), k = f.t === 'area' || f.t === 'avanco' ? Math.min(1, L / 110) * R : R;
    MIRA.p.set(H.pos.x + dx / L * k, 0, H.pos.z + dy / L * k);
  });
  const fim = () => {
    const a = TQ.arraste; if (!a || a.i !== i) return;
    TQ.arraste = null; b.classList.remove('mirando'); tCancel.hidden = true; tCancel.classList.remove('sobre');
    if (a.cancela) { fecharMira(); return; }
    if (!a.mov) MIRA.p.copy(miraSozinha(i));
    lancarMira();
  };
  b.addEventListener('pointerup', fim);
  b.addEventListener('pointercancel', () => { TQ.arraste = null; b.classList.remove('mirando'); tCancel.hidden = true; fecharMira(); });
}
function maisPerto() { let m = null, md = 14; for (const e of esqs) { if (e.morto || e.estado === 'subindo') continue; const d = e.g.position.distanceTo(H.pos); if (d < md) { md = d; m = e; } } return m; }
for (const b of document.querySelectorAll('#herois [data-h]')) b.addEventListener('click', () => trocar(b.dataset.h));
$('#bRecarga').addEventListener('click', () => { semRecarga = !semRecarga; $('#bRecarga').classList.toggle('on', semRecarga); $('#bRecarga').setAttribute('aria-pressed', semRecarga); });
$('#bSombra').addEventListener('click', () => {
  const on = !lua.castShadow; lua.castShadow = on; renderer.shadowMap.enabled = on;
  scene.traverse(o => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) m.needsUpdate = true; } });
  $('#bSombra').classList.toggle('on', on); $('#bSombra').setAttribute('aria-pressed', on);
});
$('#bBrilho').addEventListener('click', () => { bloom.enabled = !bloom.enabled; $('#bBrilho').classList.toggle('on', bloom.enabled); $('#bBrilho').setAttribute('aria-pressed', bloom.enabled); });
$('#bReviver').addEventListener('click', reviver);
$('#bNivel').addEventListener('click', () => { const nv = SAVE.nivel[heroi.nome]; ganharXP(precisa(nv.lv) - nv.xp); });
$('#autoBtn').addEventListener('click', () => alternarAuto());
let dica = true; function esconderDica() { if (dica) { dica = false; mensagem('', 0); } }


// ---------------------------------------------------------------- ordens do jogador (estilo LoL)
// mover: anda até o ponto pelo caminho livre · atacar: vai até o alcance do monstro e bate até ele cair ·
// amover (tecla A): anda até o ponto atacando quem entrar no alcance · sem ordem: bate em quem já está no alcance.
const ORDEM = {tipo:null, alvo:null, ponto:new THREE.Vector3(), caminho:[], i:0, proxCaminho:0, destino:new THREE.Vector3(), ref:new THREE.Vector3(), proxChecar:0, travas:0};
const rumoOrdem = new THREE.Vector3();
function limparOrdem() { ORDEM.tipo = null; ORDEM.alvo = null; ORDEM.caminho.length = 0; ORDEM.i = 0; }
function tracarCaminho(p) {
  caminhoNav(H.pos, p, ORDEM.caminho); ORDEM.i = 0; ORDEM.destino.copy(p); ORDEM.proxCaminho = T + .35;
  ORDEM.ref.copy(H.pos); ORDEM.proxChecar = T + .6;
}
function ordemMover(p, marca = true) {
  cancelarBasico();
  ORDEM.tipo = 'mover'; ORDEM.alvo = null; ORDEM.ponto.copy(p); ORDEM.travas = 0; tracarCaminho(p);
  if (marca) marcaClique(ORDEM.caminho.length ? ORDEM.caminho[ORDEM.caminho.length - 1] : p, false);
}
function ordemAtacar(e, marca = true) {
  if (!podeAtacar(e)) return;
  if (AA.fase === 'preparo' && AA.alvo !== e) cancelarBasico();
  ORDEM.tipo = 'atacar'; ORDEM.alvo = e; ORDEM.caminho.length = 0; ORDEM.i = 0; ORDEM.proxCaminho = 0; ORDEM.travas = 0; ALVO.fixo = e;
  if (marca) marcaAlvo(e);
}
function ordemAtacarMover(p) {
  let m = null, md = 1e9;
  for (const e of esqs) { if (!podeAtacar(e) || !dentroDoBasico(e)) continue; const d = d2(e.g.position, p); if (d < md) { md = d; m = e; } }
  if (AA.fase === 'preparo' && AA.alvo !== m) cancelarBasico();
  ORDEM.tipo = 'amover'; ORDEM.alvo = m; ORDEM.ponto.copy(p); ORDEM.travas = 0;
  if (m) { ORDEM.caminho.length = 0; ORDEM.i = 0; marcaAlvo(m); } else tracarCaminho(p);
  marcaClique(p, true); IND.alcanceAte = T + .9;
}
function pararTudo() { limparOrdem(); cancelarBasico(); CURSOR.dir = false; }
function marcaClique(p, ataque) { if (!semTela) { FX.onda(new THREE.Vector3(p.x, .06, p.z), .6, ataque ? 'raiva' : 'cura', .32, .3); FX.circulo(new THREE.Vector3(p.x, 0, p.z), .32, ataque ? 'raiva' : 'cura', .3, 2, .8); } }
function marcaAlvo(e) { if (!semTela) FX.onda(new THREE.Vector3(e.g.position.x, .06, e.g.position.z), (e.T.raio || .4) + .5, 'raiva', .3, .35); }
function seguirCaminho() {
  const c = ORDEM.caminho;
  while (ORDEM.i < c.length && d2(c[ORDEM.i], H.pos) < (ORDEM.i === c.length - 1 ? .15 : .4)) ORDEM.i++;
  if (ORDEM.i >= c.length) return null;
  if (T > ORDEM.proxChecar) { // travou (monstro no caminho, empurrão): refaz o caminho; desiste depois de algumas tentativas
    if (d2(H.pos, ORDEM.ref) < .15) { if (++ORDEM.travas > 3) return null; tracarCaminho(ORDEM.destino); if (!c.length) return null; }
    ORDEM.ref.copy(H.pos); ORDEM.proxChecar = T + .6;
  }
  const p = c[Math.min(ORDEM.i, c.length - 1)]; return rumoOrdem.set(p.x - H.pos.x, 0, p.z - H.pos.z).normalize();
}
// devolve a direção de andar desta rodada (ou null) e começa os golpes quando dá
function passoOrdem() {
  if (!H.vivo) { if (ORDEM.tipo) limparOrdem(); return null; } // caiu: a ordem acaba (ao levantar ele não sai correndo atrás de ninguém)
  if (!ORDEM.tipo) { if (AA.fase !== 'preparo') ataqueBasico(); return null; } // o relógio do básico também vale sem uma ordem explícita.
  if (ORDEM.tipo === 'mover') { const d = seguirCaminho(); if (!d) limparOrdem(); return d; }
  if (ORDEM.tipo === 'amover' && !podeAtacar(ORDEM.alvo)) {
    ORDEM.alvo = maisPertoNoAlcance();
    if (!ORDEM.alvo) {
      if (ORDEM.destino.distanceToSquared(ORDEM.ponto) > .01 || !ORDEM.caminho.length) tracarCaminho(ORDEM.ponto);
      const d = seguirCaminho(); if (!d) limparOrdem(); return d;
    }
  }
  const e = ORDEM.alvo;
  if (!podeAtacar(e)) { limparOrdem(); return null; }
  if (AA.fase === 'preparo') return null;
  if (dentroDoBasico(e)) { iniciarBasico(e); return null; } // no alcance: espera parado o relógio do próximo golpe
  if (T > ORDEM.proxCaminho || ORDEM.destino.distanceToSquared(e.g.position) > 1) tracarCaminho(e.g.position);
  return seguirCaminho() || rumoOrdem.set(e.g.position.x - H.pos.x, 0, e.g.position.z - H.pos.z).normalize();
}

// ---------------------------------------------------------------- caminho do herói (clique para andar)
// Grade de 0,5 m feita ao abrir o mapa: a célula fica bloqueada se o centro cai na rocha ou num colisor (com a folga do corpo).
// O caminho sai de um A* (8 vizinhos, sem cortar quina) e é encurtado pela linha de visão na própria grade.
const NAV = {c:.5, x0:0, z0:0, nx:0, nz:0, b:null, g:null, pai:null, visto:null, fechado:null, gen:1, heap:[], hf:[]};
function prepararNav() {
  const c = NAV.c, f = .36;
  NAV.x0 = -LIM.x; NAV.z0 = -LIM.z; NAV.nx = Math.max(1, Math.ceil(2 * LIM.x / c)); NAV.nz = Math.max(1, Math.ceil(2 * LIM.z / c));
  const n = NAV.nx * NAV.nz;
  NAV.b = new Uint8Array(n); NAV.g = new Float32Array(n); NAV.pai = new Int32Array(n); NAV.visto = new Uint32Array(n); NAV.fechado = new Uint32Array(n); NAV.gen = 1;
  const marcar = (x0, x1, z0, z1, dentro) => {
    const i0 = Math.max(0, Math.floor((x0 - NAV.x0) / c)), i1 = Math.min(NAV.nx - 1, Math.floor((x1 - NAV.x0) / c));
    const j0 = Math.max(0, Math.floor((z0 - NAV.z0) / c)), j1 = Math.min(NAV.nz - 1, Math.floor((z1 - NAV.z0) / c));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (dentro(NAV.x0 + (i + .5) * c, NAV.z0 + (j + .5) * c)) NAV.b[j * NAV.nx + i] = 1;
  };
  for (const [x, z, r] of COL.circulos) { const m = r + f; marcar(x - m, x + m, z - m, z + m, (px, pz) => (px - x) ** 2 + (pz - z) ** 2 < m * m); }
  for (const b of COL.caixas) marcar(b.x0 - f, b.x1 + f, b.z0 - f, b.z1 + f, (px, pz) => {
    const qx = Math.max(b.x0, Math.min(px, b.x1)), qz = Math.max(b.z0, Math.min(pz, b.z1)); return (px - qx) ** 2 + (pz - qz) ** 2 < f * f; });
  if (GRADE.on) {
    const k = f * .7071;
    for (let j = 0; j < NAV.nz; j++) for (let i = 0; i < NAV.nx; i++) {
      const x = NAV.x0 + (i + .5) * c, z = NAV.z0 + (j + .5) * c;
      if (rochaEm(x, z) || rochaEm(x - f, z) || rochaEm(x + f, z) || rochaEm(x, z - f) || rochaEm(x, z + f)
        || rochaEm(x - k, z - k) || rochaEm(x + k, z - k) || rochaEm(x - k, z + k) || rochaEm(x + k, z + k)) NAV.b[j * NAV.nx + i] = 1;
    }
  }
}
const navLivre = (i, j) => i >= 0 && j >= 0 && i < NAV.nx && j < NAV.nz && !NAV.b[j * NAV.nx + i];
const navI = x => Math.floor((x - NAV.x0) / NAV.c), navJ = z => Math.floor((z - NAV.z0) / NAV.c);
function navPerto(i, j) {
  if (navLivre(i, j)) return j * NAV.nx + i;
  for (let r = 1; r <= 10; r++) {
    let m = -1, md = 1e9;
    for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r || !navLivre(i + di, j + dj)) continue;
      const d = di * di + dj * dj; if (d < md) { md = d; m = (j + dj) * NAV.nx + i + di; }
    }
    if (m >= 0) return m;
  }
  return -1;
}
// linha livre na grade de navegação (DDA)
function linhaNav(x0, z0, x1, z1) {
  let i = navI(x0), j = navJ(z0); const i1 = navI(x1), j1 = navJ(z1), c = NAV.c;
  if (!navLivre(i, j)) return false;
  const dx = x1 - x0, dz = z1 - z0, si = Math.sign(dx), sj = Math.sign(dz);
  const tdx = si ? c / Math.abs(dx) : Infinity, tdz = sj ? c / Math.abs(dz) : Infinity;
  let tx = si ? (si > 0 ? NAV.x0 + (i + 1) * c - x0 : x0 - (NAV.x0 + i * c)) / Math.abs(dx) : Infinity;
  let tz = sj ? (sj > 0 ? NAV.z0 + (j + 1) * c - z0 : z0 - (NAV.z0 + j * c)) / Math.abs(dz) : Infinity;
  for (let n = 0; n < 2000 && (i !== i1 || j !== j1); n++) {
    if (tx < tz) { if (tx > 1) break; i += si; tx += tdx; } else { if (tz > 1) break; j += sj; tz += tdz; }
    if (!navLivre(i, j)) return false;
  }
  return true;
}
function heapPor(k, f) {
  const A = NAV.heap, F = NAV.hf; let i = A.length; A.push(k); F.push(f);
  while (i > 0) { const p = (i - 1) >> 1; if (F[p] <= f) break; A[i] = A[p]; F[i] = F[p]; i = p; }
  A[i] = k; F[i] = f;
}
function heapTirar() {
  const A = NAV.heap, F = NAV.hf, topo = A[0], k = A.pop(), f = F.pop(), n = A.length;
  if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && F[c + 1] < F[c]) c++; if (F[c] >= f) break; A[i] = A[c]; F[i] = F[c]; i = c; } A[i] = k; F[i] = f; }
  return topo;
}
const centroNav = (k, v = new THREE.Vector3()) => v.set(NAV.x0 + (k % NAV.nx + .5) * NAV.c, 0, NAV.z0 + (Math.floor(k / NAV.nx) + .5) * NAV.c);
// caminho de 'de' até 'para' (pontos de virada em 'saida'); sem caminho, vai reto
// NPCs informam a folga física também na suavização: a máscara de células
// sozinha não impede que um atalho tangencie uma quina entre seus centros.
function caminhoNav(de, para, saida, folga = null) {
  saida.length = 0;
  if (!NAV.b) { saida.push(new THREE.Vector3(para.x, 0, para.z)); return; }
  const livre = (x0, z0, x1, z1) => linhaNav(x0, z0, x1, z1)
    && (folga === null || linhaLivre({x:x0, z:z0}, {x:x1, z:z1}, folga));
  const s = navPerto(navI(de.x), navJ(de.z)), g = navPerto(navI(para.x), navJ(para.z));
  if (s < 0 || g < 0) { saida.push(new THREE.Vector3(para.x, 0, para.z)); return; }
  const fim = navLivre(navI(para.x), navJ(para.z)) ? new THREE.Vector3(para.x, 0, para.z) : centroNav(g);
  if (livre(de.x, de.z, fim.x, fim.z)) { saida.push(fim); return; }
  const nx = NAV.nx, gen = ++NAV.gen, gi = g % nx, gj = Math.floor(g / nx);
  const h = k => { const dx = Math.abs(k % nx - gi), dz = Math.abs(Math.floor(k / nx) - gj); return dx + dz - .5858 * Math.min(dx, dz); };
  NAV.heap.length = 0; NAV.hf.length = 0;
  NAV.g[s] = 0; NAV.visto[s] = gen; NAV.pai[s] = -1; heapPor(s, h(s));
  let achou = false;
  for (let it = 0; NAV.heap.length && it < 90000; it++) {
    const k = heapTirar(); if (NAV.fechado[k] === gen) continue; NAV.fechado[k] = gen;
    if (k === g) { achou = true; break; }
    const ki = k % nx, kj = Math.floor(k / nx);
    for (const [di, dj, custo] of VIZ8) {
      const ni = ki + di, nj = kj + dj; if (!navLivre(ni, nj)) continue;
      if (di && dj && (!navLivre(ki + di, kj) || !navLivre(ki, kj + dj))) continue;
      const nk = nj * nx + ni; if (NAV.fechado[nk] === gen) continue;
      const ng = NAV.g[k] + custo;
      if (NAV.visto[nk] !== gen || ng < NAV.g[nk]) { NAV.visto[nk] = gen; NAV.g[nk] = ng; NAV.pai[nk] = k; heapPor(nk, ng + h(nk)); }
    }
  }
  if (!achou) { saida.push(fim); return; }
  const cels = []; for (let k = g; k !== -1; k = NAV.pai[k]) cels.push(k); cels.reverse();
  let ax = de.x, az = de.z; const a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let j = 1; j < cels.length; j++) {
    centroNav(cels[j], a);
    if (!livre(ax, az, a.x, a.z)) { centroNav(cels[j - 1], b); saida.push(b.clone()); ax = b.x; az = b.z; }
  }
  if (folga !== null && !livre(ax, az, fim.x, fim.z)) {
    centroNav(g, b); saida.push(b.clone());
    if (!livre(b.x, b.z, fim.x, fim.z)) return;
  }
  saida.push(fim);
}

// ---------------------------------------------------------------- indicadores no chão (alcance e mira das habilidades)
// forma da mira de cada habilidade: linha (projétil), área (no ponto), cone, avanço (até o ponto) ou pessoal (em volta do herói)
const FORMA_HAB = {
  Mago:[{t:'linha', l:1}, {t:'pessoal', r:3}, {t:'pessoal', r:0}, {t:'area', r:5.6}],
  Cowboy:[{t:'linha', l:.5}, {t:'avanco'}, {t:'area', r:3.2}, {t:'pessoal', r:22}],
  Monge:[{t:'cone', a:70}, {t:'cone', a:80}, {t:'area', r:2.8}, {t:'pessoal', r:3.8}],
  Guerreiro:[{t:'cone', a:100}, {t:'pessoal', r:9}, {t:'avanco'}, {t:'pessoal', r:2.8}],
  Arqueira:[{t:'linha', l:.6}, {t:'linha', l:.6}, {t:'cone', a:56}, {t:'area', r:4.5}],
  Druida:[{t:'linha', l:.8}, {t:'area', r:3}, {t:'pessoal', r:10}, {t:'pessoal', r:5.5}],
  Ninja:[{t:'cone', a:80}, {t:'avanco'}, {t:'pessoal', r:0}, {t:'cone', a:130}],
};
const IND = {g:null, anel:null, linha:null, area:null, borda:null, cones:{}, alcanceAte:0, mat:null, matForte:null};
function criarIndicadores() {
  const mat = (cor, op) => new THREE.MeshBasicMaterial({color:cor, transparent:true, opacity:op, depthWrite:false, side:THREE.DoubleSide});
  IND.g = new THREE.Group(); IND.mat = mat('#7fc8ff', .26); IND.matForte = mat('#ffcf6a', .26);
  IND.anel = new THREE.Mesh(new THREE.RingGeometry(.975, 1, 96).rotateX(-Math.PI / 2), mat('#e8f4ff', .5));
  IND.linha = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), IND.mat);
  IND.area = new THREE.Mesh(new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2), IND.mat);
  IND.borda = new THREE.Mesh(new THREE.RingGeometry(.94, 1, 56).rotateX(-Math.PI / 2), mat('#cfeaff', .75));
  for (const m of [IND.anel, IND.linha, IND.area, IND.borda]) { m.renderOrder = 5; m.visible = false; IND.g.add(m); }
  scene.add(IND.g);
}
function coneInd(graus) {
  if (!IND.cones[graus]) {
    const a = graus * Math.PI / 180, m = new THREE.Mesh(new THREE.CircleGeometry(1, 40, -Math.PI / 2 - a / 2, a).rotateX(-Math.PI / 2), IND.mat);
    m.renderOrder = 5; m.visible = false; IND.g.add(m); IND.cones[graus] = m;
  }
  return IND.cones[graus];
}
function atualizarIndicadores() {
  if (!IND.g) criarIndicadores();
  for (const m of IND.g.children) m.visible = false;
  if (!heroi || !H.vivo) return;
  const y = .07, n = heroi.nome;
  if (MIRA.i < 0) {
    if (T < IND.alcanceAte) { const r = ALCANCE[n].basico; IND.anel.visible = true; IND.anel.position.set(H.pos.x, y, H.pos.z); IND.anel.scale.setScalar(r); IND.anel.material.opacity = .5 * Math.min(1, (IND.alcanceAte - T) / .25); }
    return;
  }
  const i = MIRA.i, f = FORMA_HAB[n][i], R = ALCANCE[n].habilidades[i], p = MIRA.toque ? MIRA.p : CURSOR.p, sup = i === 3;
  const dx = p.x - H.pos.x, dz = p.z - H.pos.z, d = Math.hypot(dx, dz), ang = d > .05 ? Math.atan2(dx, dz) : H.rot;
  const mat = sup ? IND.matForte : IND.mat;
  if (R > 0) { IND.anel.visible = true; IND.anel.material.opacity = .5; IND.anel.position.set(H.pos.x, y, H.pos.z); IND.anel.scale.setScalar(R); }
  if (f.t === 'linha' || f.t === 'avanco') {
    const L = f.t === 'linha' ? R : Math.min(R, Math.max(1, d));
    IND.linha.visible = true; IND.linha.material = mat; IND.linha.position.set(H.pos.x, y, H.pos.z); IND.linha.rotation.y = ang; IND.linha.scale.set(f.l || .55, 1, L);
    if (f.t === 'avanco') { IND.borda.visible = true; IND.borda.position.set(H.pos.x + Math.sin(ang) * L, y, H.pos.z + Math.cos(ang) * L); IND.borda.scale.setScalar(.5); }
  } else if (f.t === 'area') {
    const k = d > R ? R / d : 1, cx = H.pos.x + dx * k, cz = H.pos.z + dz * k;
    IND.area.visible = true; IND.area.material = mat; IND.area.position.set(cx, y, cz); IND.area.scale.setScalar(f.r);
    IND.borda.visible = true; IND.borda.position.set(cx, y + .002, cz); IND.borda.scale.setScalar(f.r);
  } else if (f.t === 'cone') {
    const c = coneInd(f.a); c.visible = true; c.material = mat; c.position.set(H.pos.x, y, H.pos.z); c.rotation.y = ang; c.scale.setScalar(Math.max(R, 1));
  } else if (f.r > 0) {
    IND.area.visible = true; IND.area.material = mat; IND.area.position.set(H.pos.x, y, H.pos.z); IND.area.scale.setScalar(f.r);
    IND.borda.visible = true; IND.borda.position.set(H.pos.x, y + .002, H.pos.z); IND.borda.scale.setScalar(f.r);
  }
}

// ---------------------------------------------------------------- itens, mochila, níveis, mana, saque, pets e montarias
const RAR = {comum:{nome:'Comum', cor:'#b9b3a5'}, incomum:{nome:'Incomum', cor:'#7fd36a'}, raro:{nome:'Raro', cor:'#5aa8ff'},
  epico:{nome:'Épico', cor:'#c27aff'}, lendario:{nome:'Lendário', cor:'#ffb340'}, conjunto:{nome:'Conjunto', cor:'#2ee6c8'}};
const TIPO = {arma:'Arma', cabeca:'Cabeça', colar:'Colar', capa:'Capa', peito:'Peito', secundaria:'Mão secundária', anel:'Anel', pernas:'Pernas',
  pes:'Pés', consumivel:'Consumível', material:'Material', pet:'Pet', montaria:'Montaria'};
const ST_NOME = {vida:'vida', mana:'mana', dano:'% de dano', danoBase:'poder de ataque', defesa:'armadura', vel:'% de velocidade', regen:'mana por segundo',
  velAtq:'% de velocidade de ataque', recarga:'% de redução de recarga', critico:'% de chance de crítico', danoCritico:'% de dano crítico'};
const fmtSt = (k, v) => `${v > 0 ? '+' : ''}${fmtNumero(v, 2)}${ST_NOME[k][0] === '%' ? '' : ' '}${ST_NOME[k]}`;
const fmtNumero = (v, casas = 1) => v.toLocaleString('pt-BR', {maximumFractionDigits:casas});
const ITENS = {
  cajado_brasa:{nome:'Cajado de Brasa', tipo:'arma', classe:'Mago', rar:'incomum', ic:'SM_Item_Staff_Ember_01', st:{dano:10, danoBase:2, mana:15}, txt:'Uma brasa que nunca apaga, presa em garras de carvalho.'},
  cajado_ossuario:{nome:'Cajado do Ossuário', tipo:'arma', classe:'Mago', rar:'epico', ic:'SM_Item_Staff_Bone_01', st:{dano:22, danoBase:4, mana:35}, txt:'Feito com os ossos de um necromante que perdeu a aposta.'},
  revolver:{nome:'Revólver Cantor', tipo:'arma', classe:'Cowboy', rar:'incomum', ic:'SM_Item_Revolver_01', st:{dano:10, danoBase:2, vel:2}, txt:'Seis balas e uma canção triste para cada uma.'},
  peacemaker:{nome:'Peacemaker de Prata', tipo:'arma', classe:'Cowboy', rar:'lendario', ic:'SM_Item_Revolver_Silver_01', st:{dano:28, danoBase:5, vel:5}, txt:'Prata pura e cabo de marfim. Os mortos odeiam o brilho dela.'},
  faixas:{nome:'Faixas do Punho de Ferro', tipo:'arma', classe:'Monge', rar:'incomum', ic:'SM_Item_Wraps_01', st:{dano:10, danoBase:2, defesa:3}, txt:'Linho grosso e uma placa de ferro sobre os nós dos dedos.'},
  manoplas_jade:{nome:'Manoplas de Jade', tipo:'arma', classe:'Monge', rar:'epico', ic:'SM_Item_Bracers_Jade_01', st:{dano:22, danoBase:4, defesa:6}, txt:'Jade do templo da montanha. Cada golpe ecoa como um sino.'},
  espada_longa:{nome:'Espada Longa', tipo:'arma', classe:'Guerreiro', rar:'incomum', ic:'SM_Item_Sword_Long_01', st:{dano:10, danoBase:2, vida:10}, txt:'Aço bom, fio reto e um cabo que já conheceu muitas mãos.'},
  lamina_juramento:{nome:'Lâmina do Juramento', tipo:'arma', classe:'Guerreiro', rar:'epico', ic:'SM_Item_Sword_Oath_01', st:{dano:22, danoBase:4, defesa:4}, txt:'O fio dourado acende quando alguém precisa de proteção.'},
  arco_longo:{nome:'Arco Longo', tipo:'arma', classe:'Arqueira', rar:'incomum', ic:'SM_Item_Bow_Long_01', st:{dano:10, danoBase:2, vel:3}, txt:'Teixo curvado no vapor e uma corda que nunca desafina.'},
  arco_bosque:{nome:'Arco do Bosque Antigo', tipo:'arma', classe:'Arqueira', rar:'epico', ic:'SM_Item_Bow_Grove_01', st:{dano:22, danoBase:4, vel:5}, txt:'Ainda brota folha nova nas pontas a cada primavera.'},
  cajado_galho:{nome:'Cajado de Galho Vivo', tipo:'arma', classe:'Druida', rar:'incomum', ic:'SM_Item_Staff_Branch_01', st:{dano:8, danoBase:2, mana:20}, txt:'Cortado de uma árvore que pediu para ir junto.'},
  cajado_cristal:{nome:'Cajado do Cristal Verde', tipo:'arma', classe:'Druida', rar:'epico', ic:'SM_Item_Staff_Crystal_01', st:{dano:18, danoBase:4, mana:40, regen:1}, txt:'O cristal guarda a luz de cem manhãs na floresta.'},
  chapeu_estrelado:{nome:'Chapéu Estrelado', tipo:'cabeca', classe:'Mago', rar:'incomum', ic:'SM_Item_Hat_Wizard_01', st:{mana:30}, txt:'As estrelas bordadas brilham mais perto da meia-noite.'},
  chapeu_xerife:{nome:'Chapéu do Xerife', tipo:'cabeca', classe:'Cowboy', rar:'incomum', ic:'SM_Item_Hat_Cowboy_01', st:{vida:15, dano:3}, txt:'A estrela ainda vale alguma coisa, até no cemitério.'},
  chapeu_palha:{nome:'Chapéu de Palha', tipo:'cabeca', classe:'Monge', rar:'incomum', ic:'SM_Item_Hat_Straw_01', st:{vida:12, vel:3}, txt:'Trançado à mão no caminho para o templo.'},
  elmo_penacho:{nome:'Elmo de Penacho', tipo:'cabeca', classe:'Guerreiro', rar:'incomum', ic:'SM_Item_Helm_Plume_01', st:{vida:18, defesa:3}, txt:'O penacho vermelho mostra aos monstros para onde olhar.'},
  capuz_bosque:{nome:'Capuz do Bosque', tipo:'cabeca', classe:'Arqueira', rar:'incomum', ic:'SM_Item_Hood_Green_01', st:{vida:10, vel:4}, txt:'Some entre as folhas, menos a trança ruiva.'},
  coroa_chifres:{nome:'Coroa de Chifres', tipo:'cabeca', classe:'Druida', rar:'incomum', ic:'SM_Item_Crown_Antler_01', st:{mana:25, regen:1}, txt:'Presente de um cervo velho. As flores nascem sozinhas.'},
  elmo_cranio:{nome:'Elmo de Crânio', tipo:'cabeca', classe:'Guerreiro', rar:'epico', ic:'SM_Item_Helm_Skull_01', st:{vida:30, defesa:6}, txt:'Ainda tem um dono lá dentro. Ele não reclama.'},
  colar_contas:{nome:'Colar de Contas', tipo:'colar', rar:'incomum', ic:'SM_Item_Beads_01', st:{mana:20, regen:1}, txt:'Cento e oito contas, uma para cada preocupação.'},
  amuleto_fantasma:{nome:'Amuleto Fantasma', tipo:'colar', rar:'raro', ic:'SM_Item_Amulet_Ghost_01', st:{mana:20, defesa:4}, txt:'O crânio pisca quando alguém morre por perto.'},
  capa_andarilho:{nome:'Capa do Andarilho', tipo:'capa', rar:'comum', ic:'SM_Item_Cape_01', st:{vida:10, vel:2}, txt:'Já viu muita estrada e muita cova aberta.'},
  mortalha:{nome:'Mortalha Esfarrapada', tipo:'capa', rar:'raro', ic:'SM_Item_Shroud_01', st:{defesa:5, vel:5}, txt:'Costurada com fio de cova. Os mortos te confundem com um deles.'},
  tunica_arcana:{nome:'Túnica Arcana', tipo:'peito', classe:'Mago', rar:'raro', ic:'SM_Item_Robe_Arcane_01', st:{mana:40, vida:10}, txt:'Roxo de quem estudou demais e dormiu de menos.'},
  colete_couro:{nome:'Colete de Couro', tipo:'peito', classe:'Cowboy', rar:'incomum', ic:'SM_Item_Vest_01', st:{vida:20, defesa:3}, txt:'Três furos de bala, todos remendados.'},
  tunica_acafrao:{nome:'Túnica Açafrão', tipo:'peito', classe:'Monge', rar:'incomum', ic:'SM_Item_Tunic_Monk_01', st:{vida:15, vel:3}, txt:'Leve como a manhã no mosteiro.'},
  cota_malha:{nome:'Cota de Malha', tipo:'peito', classe:'Guerreiro', rar:'incomum', ic:'SM_Item_Mail_01', st:{vida:25, defesa:5}, txt:'Dez mil anéis de ferro e um tabardo vermelho por cima.'},
  corpete_couro:{nome:'Corpete de Couro', tipo:'peito', classe:'Arqueira', rar:'incomum', ic:'SM_Item_Corset_01', st:{vida:15, vel:3}, txt:'Justo o bastante para a corda não enroscar.'},
  vestido_folhas:{nome:'Vestido de Folhas', tipo:'peito', classe:'Druida', rar:'incomum', ic:'SM_Item_Dress_Leaf_01', st:{vida:12, mana:25}, txt:'A barra troca de folhas conforme a estação.'},
  peitoral_costelas:{nome:'Peitoral de Costelas', tipo:'peito', classe:'Guerreiro', rar:'epico', ic:'SM_Item_Chest_Ribs_01', st:{vida:35, defesa:8}, txt:'Costelas de verdade sobre ferro de verdade.'},
  grimorio_rubro:{nome:'Grimório Rubro', tipo:'secundaria', classe:'Mago', rar:'raro', ic:'SM_Item_Grimoire_01', st:{dano:8, mana:25}, txt:'As páginas viram sozinhas para o feitiço certo.'},
  lanterna_coveiro:{nome:'Lanterna do Coveiro', tipo:'secundaria', classe:'Mago', rar:'incomum', ic:'SM_Item_Lantern_01', st:{regen:2, vida:10}, txt:'A chama não se apaga nem com chuva de meteoros.'},
  escudo_lapide:{nome:'Escudo de Lápide', tipo:'secundaria', classe:'Guerreiro', rar:'epico', ic:'SM_Item_Shield_Tomb_01', st:{defesa:10, vida:20}, txt:'Aqui jaz quem não bloqueou.'},
  escudo_estrela:{nome:'Escudo da Estrela', tipo:'secundaria', classe:'Guerreiro', rar:'raro', ic:'SM_Item_Shield_Star_01', st:{defesa:8, vida:15}, txt:'A estrela dourada já parou um machado de goblin. Duas vezes.'},
  aljava_penas:{nome:'Aljava de Penas', tipo:'secundaria', classe:'Arqueira', rar:'raro', ic:'SM_Item_Quiver_01', st:{dano:8, vel:3}, txt:'Penas de corvo e de garça. As vermelhas são para os chefes.'},
  anel_rubi:{nome:'Anel de Rubi', tipo:'anel', rar:'raro', ic:'SM_Item_Ring_Ruby_01', st:{dano:6}, txt:'Quente ao toque, como se tivesse um coração.'},
  anel_espectral:{nome:'Anel Espectral', tipo:'anel', rar:'raro', ic:'SM_Item_Ring_Ghost_01', st:{mana:20, defesa:3}, txt:'A pedra verde enxerga os mortos antes de você.'},
  anel_osso:{nome:'Anel de Osso', tipo:'anel', rar:'incomum', ic:'SM_Item_Ring_Bone_01', st:{vida:15}, txt:'Entalhado num dedo que não precisava mais dele.'},
  calcas_linho:{nome:'Calças de Linho', tipo:'pernas', classe:'Monge', rar:'comum', ic:'SM_Item_Pants_Linen_01', st:{vida:8}, txt:'Simples, limpas e com bolso para ossos.'},
  chaparreiras:{nome:'Chaparreiras', tipo:'pernas', classe:'Cowboy', rar:'raro', ic:'SM_Item_Chaps_01', st:{vida:15, vel:4}, txt:'Franjas que estalam a cada passo.'},
  botas_andarilho:{nome:'Botas de Andarilho', tipo:'pes', classe:'Arqueira', rar:'incomum', ic:'SM_Item_Boots_Walker_01', st:{vel:6}, txt:'Sola nova, mesma estrada de sempre.'},
  botas_espora:{nome:'Botas de Espora', tipo:'pes', classe:'Cowboy', rar:'raro', ic:'SM_Item_Boots_Spur_01', st:{vel:8, dano:3}, txt:'O tilintar avisa os mortos. Eles fogem mesmo assim.'},
  sapatos_pano:{nome:'Sapatos de Pano', tipo:'pes', classe:'Monge', rar:'comum', ic:'SM_Item_Shoes_Cloth_01', st:{vel:4}, txt:'Não fazem barulho nem em cima de cascalho.'},
  // ---- itens de classe (arma, cabeça, peito, mão secundária, pernas e pés são de um herói só; anel, colar e capa são de todos)
  // Mago
  chapeu_arquimago:{nome:'Chapéu do Arquimago', tipo:'cabeca', classe:'Mago', rar:'lendario', ic:'SM_Item_Hat_Archmage_01', st:{mana:50, dano:10, regen:1}, txt:'A lua bordada na aba muda de fase junto com a do céu.'},
  manto_aprendiz:{nome:'Manto de Aprendiz', tipo:'peito', classe:'Mago', rar:'comum', ic:'SM_Item_Robe_Apprentice_01', st:{mana:20, vida:8}, txt:'Ainda tem cheiro de biblioteca e de chá frio.'},
  calcas_seda:{nome:'Calças de Seda Azul', tipo:'pernas', classe:'Mago', rar:'comum', ic:'SM_Item_Pants_Silk_01', st:{mana:12, vida:4}, txt:'Leves, frescas e à prova de faísca. Quase.'},
  calcas_estreladas:{nome:'Calças Estreladas', tipo:'pernas', classe:'Mago', rar:'raro', ic:'SM_Item_Pants_Starry_01', st:{mana:25, vida:10, regen:1}, txt:'As estrelas bordadas mudam de lugar quando ninguém olha.'},
  sapatilhas_aprendiz:{nome:'Sapatilhas de Aprendiz', tipo:'pes', classe:'Mago', rar:'comum', ic:'SM_Item_Slippers_Blue_01', st:{vel:4, mana:5}, txt:'A ponta enrolada é só estilo. Não ajuda em nada.'},
  sapatilhas_astrais:{nome:'Sapatilhas Astrais', tipo:'pes', classe:'Mago', rar:'epico', ic:'SM_Item_Slippers_Astral_01', st:{vel:8, mana:20, regen:1}, txt:'Andam um palmo acima do chão quando o dono se distrai.'},
  // Cowboy
  chapeu_pistoleiro:{nome:'Chapéu do Pistoleiro', tipo:'cabeca', classe:'Cowboy', rar:'epico', ic:'SM_Item_Hat_Gunslinger_01', st:{vida:28, dano:7}, txt:'Preto, com conchas de prata. Ninguém pergunta de onde veio.'},
  guarda_po:{nome:'Guarda-pó do Forasteiro', tipo:'peito', classe:'Cowboy', rar:'raro', ic:'SM_Item_Duster_01', st:{vida:30, defesa:5, vel:2}, txt:'Comprido o bastante para esconder dois coldres e um segredo.'},
  laco:{nome:'Laço de Couro', tipo:'secundaria', classe:'Cowboy', rar:'incomum', ic:'SM_Item_Lasso_01', st:{dano:5, vel:3}, txt:'Já laçou boi, cavalo e uma vez um esqueleto inteiro.'},
  bandoleira:{nome:'Bandoleira de Prata', tipo:'secundaria', classe:'Cowboy', rar:'epico', ic:'SM_Item_Bandolier_01', st:{dano:12, vel:4}, txt:'Vinte balas de prata em fila. A vigésima primeira é por conta da casa.'},
  calcas_brim:{nome:'Calças de Brim', tipo:'pernas', classe:'Cowboy', rar:'comum', ic:'SM_Item_Jeans_01', st:{vida:8, vel:2}, txt:'Desbotadas pelo sol do deserto e por muita lavagem no rio.'},
  botas_montaria:{nome:'Botas de Montaria', tipo:'pes', classe:'Cowboy', rar:'incomum', ic:'SM_Item_Boots_Riding_01', st:{vel:6, vida:5}, txt:'Salto alto para o estribo e bico fino para chutar porta.'},
  // Monge
  faixa_templo:{nome:'Faixa do Templo', tipo:'cabeca', classe:'Monge', rar:'raro', ic:'SM_Item_Headband_Temple_01', st:{vida:16, dano:6}, txt:'A placa de ouro tem o nome de cada mestre que a usou.'},
  manto_mestre:{nome:'Manto do Grão-Mestre', tipo:'peito', classe:'Monge', rar:'lendario', ic:'SM_Item_Robe_Master_01', st:{vida:40, vel:6, defesa:6}, txt:'Branco e ouro. Dizem que nenhum golpe o sujou em cem anos.'},
  cabaca:{nome:'Cabaça do Peregrino', tipo:'secundaria', classe:'Monge', rar:'incomum', ic:'SM_Item_Gourd_01', st:{vida:12, regen:1}, txt:'Chá de montanha que nunca acaba e nunca esfria.'},
  sino_templo:{nome:'Sino de Bronze', tipo:'secundaria', classe:'Monge', rar:'epico', ic:'SM_Item_Bell_01', st:{dano:10, defesa:6}, txt:'Um toque e os mortos lembram que já descansaram.'},
  calcas_mestre:{nome:'Calças do Mestre', tipo:'pernas', classe:'Monge', rar:'raro', ic:'SM_Item_Pants_Master_01', st:{vida:15, vel:4}, txt:'Faixas apertadas na canela para nenhum chute enroscar.'},
  geta:{nome:'Sandálias de Madeira', tipo:'pes', classe:'Monge', rar:'raro', ic:'SM_Item_Geta_01', st:{vel:7, defesa:2}, txt:'Toc, toc, toc. Os goblins ouvem e já começam a correr.'},
  // Guerreiro
  calcas_malha:{nome:'Calças de Malha', tipo:'pernas', classe:'Guerreiro', rar:'incomum', ic:'SM_Item_Pants_Mail_01', st:{vida:15, defesa:2}, txt:'Pesam como um bezerro, mas param qualquer faca de goblin.'},
  coxotes_aco:{nome:'Coxotes de Aço', tipo:'pernas', classe:'Guerreiro', rar:'epico', ic:'SM_Item_Greaves_Steel_01', st:{vida:30, defesa:6}, txt:'Placas polidas e joelheiras com a estrela da guarda.'},
  botas_ferradas:{nome:'Botas Ferradas', tipo:'pes', classe:'Guerreiro', rar:'comum', ic:'SM_Item_Boots_Iron_01', st:{vel:3, defesa:2}, txt:'Bico de ferro. Bom para marchar e melhor ainda para chutar.'},
  sabatons:{nome:'Sabatons do Rei', tipo:'pes', classe:'Guerreiro', rar:'lendario', ic:'SM_Item_Sabatons_01', st:{vel:7, defesa:8, vida:25}, txt:'Ouro na ponta de cada placa. O chão do castelo ainda lembra dos passos.'},
  // Arqueira
  capuz_falcao:{nome:'Capuz do Falcão', tipo:'cabeca', classe:'Arqueira', rar:'epico', ic:'SM_Item_Hood_Falcon_01', st:{vida:20, vel:5, dano:6}, txt:'As penas do falcão dizem para onde o vento vai.'},
  gibao_cacador:{nome:'Gibão do Caçador', tipo:'peito', classe:'Arqueira', rar:'raro', ic:'SM_Item_Jerkin_01', st:{vida:24, vel:4, dano:3}, txt:'Couro verde com bolsos para tudo, até para um sanduíche.'},
  aljava_simples:{nome:'Aljava Simples', tipo:'secundaria', classe:'Arqueira', rar:'comum', ic:'SM_Item_Quiver_Plain_01', st:{dano:4}, txt:'Doze flechas retas e uma torta, para dar sorte.'},
  calcas_couro_macio:{nome:'Calças de Couro Macio', tipo:'pernas', classe:'Arqueira', rar:'incomum', ic:'SM_Item_Pants_Leather_01', st:{vida:10, vel:3}, txt:'Não rangem. O coelho só percebe quando já é tarde.'},
  perneiras_cacador:{nome:'Perneiras do Caçador', tipo:'pernas', classe:'Arqueira', rar:'raro', ic:'SM_Item_Leggings_Hunter_01', st:{vida:15, vel:5}, txt:'Tiras de couro trançadas sobre lã verde da floresta.'},
  botas_elficas:{nome:'Botas Élficas', tipo:'pes', classe:'Arqueira', rar:'lendario', ic:'SM_Item_Boots_Elven_01', st:{vel:12, dano:6}, txt:'Folhas de ouro no cano. Não deixam pegada nem na neve.'},
  // Druida
  grinalda_flores:{nome:'Grinalda de Flores', tipo:'cabeca', classe:'Druida', rar:'raro', ic:'SM_Item_Wreath_01', st:{mana:22, vida:10, regen:1}, txt:'As flores nunca murcham, só trocam de cor.'},
  manto_musgo:{nome:'Manto de Musgo', tipo:'peito', classe:'Druida', rar:'epico', ic:'SM_Item_Robe_Moss_01', st:{vida:25, mana:35, regen:1}, txt:'Ainda cresce. De vez em quando sai um cogumelo.'},
  lanterna_vagalumes:{nome:'Lanterna de Vaga-lumes', tipo:'secundaria', classe:'Druida', rar:'incomum', ic:'SM_Item_Firefly_Jar_01', st:{mana:15, regen:1}, txt:'Eles entram e saem quando querem. É só pedir com jeito.'},
  totem_cervo:{nome:'Totem do Cervo', tipo:'secundaria', classe:'Druida', rar:'lendario', ic:'SM_Item_Totem_Stag_01', st:{mana:40, regen:2, defesa:5}, txt:'Entalhado no carvalho mais velho. O cristal bate como um coração.'},
  calcas_fibra:{nome:'Calças de Fibra', tipo:'pernas', classe:'Druida', rar:'comum', ic:'SM_Item_Pants_Fiber_01', st:{vida:6, mana:8}, txt:'Tecidas com fibra de urtiga. Coçam só no primeiro dia.'},
  perneiras_casca:{nome:'Perneiras de Casca', tipo:'pernas', classe:'Druida', rar:'raro', ic:'SM_Item_Leggings_Bark_01', st:{vida:15, mana:15, defesa:2}, txt:'Casca de bétula curtida no orvalho. Rangem como galho ao vento.'},
  sandalias_cipo:{nome:'Sandálias de Cipó', tipo:'pes', classe:'Druida', rar:'comum', ic:'SM_Item_Sandals_Vine_01', st:{vel:4, mana:5}, txt:'Um cipó amarrado com jeito vale mais que bota de couro.'},
  botas_raiz:{nome:'Botas de Raiz', tipo:'pes', classe:'Druida', rar:'epico', ic:'SM_Item_Boots_Root_01', st:{vel:7, vida:15, regen:1}, txt:'As raízes se soltam do chão a cada passo. E pedem desculpa.'},
  // Ninja
  adagas_gemeas:{nome:'Adagas Gêmeas', tipo:'arma', classe:'Ninja', rar:'incomum', ic:'SM_Item_Daggers_Twin_01', st:{dano:10, danoBase:2, vel:3}, txt:'Um tantō para cortar e um kunai para cravar. Nunca brigam entre si.'},
  presas_vibora:{nome:'Presas da Víbora', tipo:'arma', classe:'Ninja', rar:'epico', ic:'SM_Item_Daggers_Viper_01', st:{dano:22, danoBase:4, vel:5}, txt:'As lâminas verdes ainda pingam. Ninguém sabe de quê.'},
  capuz_ninja:{nome:'Capuz da Sombra', tipo:'cabeca', classe:'Ninja', rar:'incomum', ic:'SM_Item_Hood_Ninja_01', st:{vida:10, vel:4}, txt:'Só os olhos ficam de fora. E eles não piscam.'},
  mascara_oni:{nome:'Máscara Oni', tipo:'cabeca', classe:'Ninja', rar:'lendario', ic:'SM_Item_Mask_Oni_01', st:{dano:12, vida:25, vel:5}, txt:'Chifres de ferro e um sorriso que os goblins veem nos pesadelos.'},
  gi_noturno:{nome:'Gi Noturno', tipo:'peito', classe:'Ninja', rar:'incomum', ic:'SM_Item_Gi_Night_01', st:{vida:18, vel:3}, txt:'Tingido sete vezes na tinta da lula. A lua nem acha.'},
  colete_escamas:{nome:'Colete de Escamas Negras', tipo:'peito', classe:'Ninja', rar:'epico', ic:'SM_Item_Vest_Lamellar_01', st:{vida:30, defesa:5, vel:3}, txt:'Placas laqueadas presas com cordão roxo. Não fazem barulho.'},
  shuriken:{nome:'Estrelas de Arremesso', tipo:'secundaria', classe:'Ninja', rar:'comum', ic:'SM_Item_Shuriken_01', st:{dano:5}, txt:'Três pontas, quatro pontas, tanto faz: todas voltam sujas.'},
  bomba_fumaca:{nome:'Bombas de Fumaça', tipo:'secundaria', classe:'Ninja', rar:'raro', ic:'SM_Item_Smoke_Bomb_01', st:{defesa:4, vel:5}, txt:'Uma no chão e o ninja já está atrás de você.'},
  calcas_sombra:{nome:'Calças da Sombra', tipo:'pernas', classe:'Ninja', rar:'comum', ic:'SM_Item_Pants_Ninja_01', st:{vida:8, vel:2}, txt:'Largas em cima, presas na canela. Dá para saltar um muro.'},
  caneleiras_ferro:{nome:'Caneleiras de Ferro Negro', tipo:'pernas', classe:'Ninja', rar:'raro', ic:'SM_Item_Shinguards_Ninja_01', st:{vida:15, defesa:3, vel:2}, txt:'Ferro escurecido no fogo. Chute que encontra isso volta mancando.'},
  tabi:{nome:'Tabi de Pano', tipo:'pes', classe:'Ninja', rar:'comum', ic:'SM_Item_Tabi_01', st:{vel:5}, txt:'O dedão separado ajuda a subir em telhado. E em lápide.'},
  tabi_seda:{nome:'Tabi de Seda Silenciosa', tipo:'pes', classe:'Ninja', rar:'epico', ic:'SM_Item_Tabi_Silk_01', st:{vel:9, dano:4}, txt:'Sola de seda em sete camadas. Nem o corvo ouve chegar.'},
  // ---- itens com os atributos novos (velocidade de ataque, redução de recarga, chance e dano de crítico)
  anel_pressa:{nome:'Anel da Pressa', tipo:'anel', rar:'raro', ic:'SM_Item_Ring_Haste_01', st:{velAtq:10}, txt:'A esmeralda pulsa mais rápido que o coração de quem usa.'},
  anel_carrasco:{nome:'Anel do Carrasco', tipo:'anel', rar:'epico', ic:'SM_Item_Ring_Executioner_01', st:{critico:8, danoCritico:25}, txt:'Ferro negro e um rubi que só brilha quando o golpe é certeiro.'},
  anel_ampulheta:{nome:'Anel da Ampulheta', tipo:'anel', rar:'epico', ic:'SM_Item_Ring_Hourglass_01', st:{recarga:10, mana:15}, txt:'A areia dentro da pedra corre para trás.'},
  anel_sangue_frio:{nome:'Anel do Sangue Frio', tipo:'anel', rar:'lendario', ic:'SM_Item_Ring_ColdBlood_01', st:{critico:10, danoCritico:30, velAtq:6}, txt:'Gelado ao toque. A mão que o usa nunca treme.'},
  colar_tempo:{nome:'Colar do Tempo Partido', tipo:'colar', rar:'raro', ic:'SM_Item_Amulet_Hourglass_01', st:{recarga:12}, txt:'O relógio lá dentro parou ao meio-dia de algum século.'},
  medalhao_furia:{nome:'Medalhão da Fúria', tipo:'colar', rar:'epico', ic:'SM_Item_Beads_Fury_01', st:{velAtq:12, dano:8}, txt:'Contas de brasa. Esquentam quando a luta começa.'},
  olho_necromante:{nome:'Olho do Necromante', tipo:'colar', rar:'lendario', ic:'SM_Item_Amulet_Necro_01', st:{critico:10, danoCritico:40, mana:20}, txt:'Arrancado do último ritual. Ainda escolhe onde você deve bater.'},
  capa_vento:{nome:'Capa do Vento Cortante', tipo:'capa', rar:'raro', ic:'SM_Item_Cape_Wind_01', st:{velAtq:10, vel:4}, txt:'Estala como chicote a cada golpe.'},
  manto_lua_negra:{nome:'Manto da Lua Negra', tipo:'capa', rar:'epico', ic:'SM_Item_Shroud_Moon_01', st:{critico:8, defesa:4, vel:3}, txt:'Feito de uma noite sem lua. Os mortos não acham quem está embaixo.'},
  cajado_eclipse:{nome:'Cajado do Eclipse', tipo:'arma', classe:'Mago', rar:'epico', ic:'SM_Item_Staff_Eclipse_01', st:{dano:20, danoBase:4, recarga:10}, txt:'Uma brasa que engoliu o sol. As magias voltam mais cedo.'},
  revolver_relampago:{nome:'Revólver Relâmpago', tipo:'arma', classe:'Cowboy', rar:'epico', ic:'SM_Item_Revolver_Storm_01', st:{dano:18, danoBase:4, velAtq:18}, txt:'O tambor gira sozinho. Dizem que foi carregado numa tempestade.'},
  manoplas_trovao:{nome:'Manoplas do Trovão', tipo:'arma', classe:'Monge', rar:'epico', ic:'SM_Item_Bracers_Thunder_01', st:{dano:18, danoBase:4, velAtq:15}, txt:'Cada soco chega antes do barulho.'},
  montante_carrasco:{nome:'Montante do Carrasco', tipo:'arma', classe:'Guerreiro', rar:'lendario', ic:'SM_Item_Sword_Executioner_01', st:{dano:26, danoBase:5, critico:10, danoCritico:50}, txt:'Só precisa de um golpe. Às vezes dois.'},
  arco_gemeo:{nome:'Arco Gêmeo', tipo:'arma', classe:'Arqueira', rar:'epico', ic:'SM_Item_Bow_Twin_01', st:{dano:18, danoBase:4, velAtq:20}, txt:'Corda de gelo. A segunda flecha já está no ar antes da primeira chegar.'},
  cajado_inverno:{nome:'Cajado do Inverno Verde', tipo:'arma', classe:'Druida', rar:'epico', ic:'SM_Item_Staff_Winter_01', st:{dano:18, danoBase:4, mana:25, recarga:15}, txt:'O cristal congelou no meio da primavera e nunca derreteu.'},
  adagas_lua_rubra:{nome:'Adagas da Lua Rubra', tipo:'arma', classe:'Ninja', rar:'lendario', ic:'SM_Item_Daggers_Crimson_01', st:{dano:26, danoBase:5, critico:15, danoCritico:40}, txt:'Forjadas numa noite de lua vermelha. Cortam o que a vista nem acompanha.'},
  // ---- conjuntos de classe (seis peças; o bônus cresce com 2, 4 e 6 peças vestidas)
  // Mago · Vigília do Arquimago
  vigilia_arma:{nome:'Cajado da Vigília', tipo:'arma', classe:'Mago', rar:'conjunto', conj:'vigilia', ic:'SM_Set_Vigilia_Arma_01', st:{dano:24, danoBase:5, mana:30, recarga:5}, txt:'O osso do cajado nunca dorme, e o dono também não.'},
  vigilia_cabeca:{nome:'Chapéu da Vigília', tipo:'cabeca', classe:'Mago', rar:'conjunto', conj:'vigilia', ic:'SM_Set_Vigilia_Cabeca_01', st:{mana:40, vida:15, critico:5}, txt:'A lua da aba fica cheia quando um feitiço vai acertar em cheio.'},
  vigilia_peito:{nome:'Túnica da Vigília', tipo:'peito', classe:'Mago', rar:'conjunto', conj:'vigilia', ic:'SM_Set_Vigilia_Peito_01', st:{vida:30, mana:40, defesa:4}, txt:'Violeta de quem passou mil noites lendo à luz de vela.'},
  vigilia_pernas:{nome:'Calças da Vigília', tipo:'pernas', classe:'Mago', rar:'conjunto', conj:'vigilia', ic:'SM_Set_Vigilia_Pernas_01', st:{vida:18, mana:20, recarga:4}, txt:'As estrelas bordadas marcam a hora de cada magia.'},
  vigilia_pes:{nome:'Sapatilhas da Vigília', tipo:'pes', classe:'Mago', rar:'conjunto', conj:'vigilia', ic:'SM_Set_Vigilia_Pes_01', st:{vel:9, mana:15, regen:1}, txt:'Não fazem barulho no corredor da biblioteca.'},
  vigilia_sec:{nome:'Tomo da Vigília', tipo:'secundaria', classe:'Mago', rar:'conjunto', conj:'vigilia', ic:'SM_Set_Vigilia_Sec_01', st:{dano:10, mana:25, danoCritico:20}, txt:'Cada página é um feitiço que alguém esqueceu de terminar.'},
  // Cowboy · Pistoleiro do Crepúsculo
  crepusculo_arma:{nome:'Revólver do Crepúsculo', tipo:'arma', classe:'Cowboy', rar:'conjunto', conj:'crepusculo', ic:'SM_Set_Crepusculo_Arma_01', st:{dano:24, danoBase:5, velAtq:8}, txt:'Só sai do coldre quando o sol encosta no horizonte.'},
  crepusculo_cabeca:{nome:'Chapéu do Crepúsculo', tipo:'cabeca', classe:'Cowboy', rar:'conjunto', conj:'crepusculo', ic:'SM_Set_Crepusculo_Cabeca_01', st:{vida:28, dano:6, critico:5}, txt:'A aba larga esconde o olho que mira.'},
  crepusculo_peito:{nome:'Guarda-pó do Crepúsculo', tipo:'peito', classe:'Cowboy', rar:'conjunto', conj:'crepusculo', ic:'SM_Set_Crepusculo_Peito_01', st:{vida:38, defesa:6, vel:2}, txt:'Cor de poeira ao entardecer, com forro cor de sangue.'},
  crepusculo_pernas:{nome:'Chaparreiras do Crepúsculo', tipo:'pernas', classe:'Cowboy', rar:'conjunto', conj:'crepusculo', ic:'SM_Set_Crepusculo_Pernas_01', st:{vida:20, vel:4, velAtq:5}, txt:'As franjas param de balançar um segundo antes do tiro.'},
  crepusculo_pes:{nome:'Botas do Crepúsculo', tipo:'pes', classe:'Cowboy', rar:'conjunto', conj:'crepusculo', ic:'SM_Set_Crepusculo_Pes_01', st:{vel:10, dano:4}, txt:'As esporas de prata tilintam uma vez. Depois é silêncio.'},
  crepusculo_sec:{nome:'Bandoleira do Crepúsculo', tipo:'secundaria', classe:'Cowboy', rar:'conjunto', conj:'crepusculo', ic:'SM_Set_Crepusculo_Sec_01', st:{dano:10, danoCritico:25}, txt:'Cada bala tem um nome gravado. Nenhum é de gente viva.'},
  // Monge · Punho do Lótus Dourado
  lotus_arma:{nome:'Manoplas do Lótus Dourado', tipo:'arma', classe:'Monge', rar:'conjunto', conj:'lotus', ic:'SM_Set_Lotus_Arma_01', st:{dano:24, danoBase:5, velAtq:8}, txt:'Ouro do templo e jade do rio. Florescem a cada combo.'},
  lotus_cabeca:{nome:'Faixa do Lótus Dourado', tipo:'cabeca', classe:'Monge', rar:'conjunto', conj:'lotus', ic:'SM_Set_Lotus_Cabeca_01', st:{vida:24, dano:6, recarga:4}, txt:'Amarrada por um mestre que nunca precisou dela.'},
  lotus_peito:{nome:'Manto do Lótus Dourado', tipo:'peito', classe:'Monge', rar:'conjunto', conj:'lotus', ic:'SM_Set_Lotus_Peito_01', st:{vida:42, defesa:7, vel:3}, txt:'Branco como a flor, leve como o vento sobre o lago.'},
  lotus_pernas:{nome:'Calças do Lótus Dourado', tipo:'pernas', classe:'Monge', rar:'conjunto', conj:'lotus', ic:'SM_Set_Lotus_Pernas_01', st:{vida:20, vel:4, defesa:2}, txt:'Faixas douradas nas canelas, para nenhum chute se perder.'},
  lotus_pes:{nome:'Getas do Lótus Dourado', tipo:'pes', classe:'Monge', rar:'conjunto', conj:'lotus', ic:'SM_Set_Lotus_Pes_01', st:{vel:9, defesa:3}, txt:'O toc-toc da madeira marca o ritmo dos golpes.'},
  lotus_sec:{nome:'Sino do Lótus Dourado', tipo:'secundaria', classe:'Monge', rar:'conjunto', conj:'lotus', ic:'SM_Set_Lotus_Sec_01', st:{dano:10, defesa:4, critico:5}, txt:'Um toque e o golpe seguinte encontra o ponto fraco.'},
  // Guerreiro · Bastião do Juramento
  bastiao_arma:{nome:'Lâmina do Bastião', tipo:'arma', classe:'Guerreiro', rar:'conjunto', conj:'bastiao', ic:'SM_Set_Bastiao_Arma_01', st:{dano:24, danoBase:5, vida:20}, txt:'O fio azul acende quando um aliado cai.'},
  bastiao_cabeca:{nome:'Elmo do Bastião', tipo:'cabeca', classe:'Guerreiro', rar:'conjunto', conj:'bastiao', ic:'SM_Set_Bastiao_Cabeca_01', st:{vida:32, defesa:4}, txt:'O penacho azul é a última coisa que os mortos veem cair.'},
  bastiao_peito:{nome:'Peitoral do Bastião', tipo:'peito', classe:'Guerreiro', rar:'conjunto', conj:'bastiao', ic:'SM_Set_Bastiao_Peito_01', st:{vida:45, defesa:9}, txt:'Aço azul e um juramento costurado por dentro.'},
  bastiao_pernas:{nome:'Coxotes do Bastião', tipo:'pernas', classe:'Guerreiro', rar:'conjunto', conj:'bastiao', ic:'SM_Set_Bastiao_Pernas_01', st:{vida:28, defesa:5}, txt:'Firmes como a muralha que juraram defender.'},
  bastiao_pes:{nome:'Sabatons do Bastião', tipo:'pes', classe:'Guerreiro', rar:'conjunto', conj:'bastiao', ic:'SM_Set_Bastiao_Pes_01', st:{vel:7, defesa:5, vida:15}, txt:'Não dão um passo para trás.'},
  bastiao_sec:{nome:'Escudo do Bastião', tipo:'secundaria', classe:'Guerreiro', rar:'conjunto', conj:'bastiao', ic:'SM_Set_Bastiao_Sec_01', st:{defesa:10, vida:25, recarga:5}, txt:'A estrela do centro já parou a magia de três necromantes.'},
  // Arqueira · Olho do Falcão
  falcao_arma:{nome:'Arco do Olho do Falcão', tipo:'arma', classe:'Arqueira', rar:'conjunto', conj:'falcao', ic:'SM_Set_Falcao_Arma_01', st:{dano:24, danoBase:5, velAtq:8}, txt:'A corda canta uma nota só, e o alvo cai na mesma nota.'},
  falcao_cabeca:{nome:'Capuz do Olho do Falcão', tipo:'cabeca', classe:'Arqueira', rar:'conjunto', conj:'falcao', ic:'SM_Set_Falcao_Cabeca_01', st:{vida:20, critico:6, vel:3}, txt:'Por baixo do capuz, o mundo fica mais perto.'},
  falcao_peito:{nome:'Gibão do Olho do Falcão', tipo:'peito', classe:'Arqueira', rar:'conjunto', conj:'falcao', ic:'SM_Set_Falcao_Peito_01', st:{vida:30, defesa:4, vel:3}, txt:'Verde da mata, com fivelas de bronze que não brilham.'},
  falcao_pernas:{nome:'Perneiras do Olho do Falcão', tipo:'pernas', classe:'Arqueira', rar:'conjunto', conj:'falcao', ic:'SM_Set_Falcao_Pernas_01', st:{vida:18, vel:5}, txt:'Feitas para ficar horas agachada no galho.'},
  falcao_pes:{nome:'Botas do Olho do Falcão', tipo:'pes', classe:'Arqueira', rar:'conjunto', conj:'falcao', ic:'SM_Set_Falcao_Pes_01', st:{vel:12, dano:4}, txt:'Pisam folha seca sem estalar.'},
  falcao_sec:{nome:'Aljava do Olho do Falcão', tipo:'secundaria', classe:'Arqueira', rar:'conjunto', conj:'falcao', ic:'SM_Set_Falcao_Sec_01', st:{dano:10, danoCritico:25}, txt:'Penas de falcão em cada flecha. Elas acham o caminho sozinhas.'},
  // Druida · Coração do Bosque
  bosque_arma:{nome:'Cajado do Coração do Bosque', tipo:'arma', classe:'Druida', rar:'conjunto', conj:'bosque', ic:'SM_Set_Bosque_Arma_01', st:{dano:22, danoBase:5, mana:30, regen:1}, txt:'Ainda tem seiva correndo por dentro.'},
  bosque_cabeca:{nome:'Coroa do Coração do Bosque', tipo:'cabeca', classe:'Druida', rar:'conjunto', conj:'bosque', ic:'SM_Set_Bosque_Cabeca_01', st:{mana:30, vida:18, recarga:4}, txt:'Os chifres brotam folhas novas a cada lua cheia.'},
  bosque_peito:{nome:'Manto do Coração do Bosque', tipo:'peito', classe:'Druida', rar:'conjunto', conj:'bosque', ic:'SM_Set_Bosque_Peito_01', st:{vida:35, mana:35, defesa:5}, txt:'Musgo antigo que já cobriu um gigante adormecido.'},
  bosque_pernas:{nome:'Perneiras do Coração do Bosque', tipo:'pernas', classe:'Druida', rar:'conjunto', conj:'bosque', ic:'SM_Set_Bosque_Pernas_01', st:{vida:22, mana:15, defesa:3}, txt:'Casca de carvalho que se dobra como couro.'},
  bosque_pes:{nome:'Botas do Coração do Bosque', tipo:'pes', classe:'Druida', rar:'conjunto', conj:'bosque', ic:'SM_Set_Bosque_Pes_01', st:{vel:8, vida:15, regen:1}, txt:'As raízes guiam o passo até a próxima clareira.'},
  bosque_sec:{nome:'Totem do Coração do Bosque', tipo:'secundaria', classe:'Druida', rar:'conjunto', conj:'bosque', ic:'SM_Set_Bosque_Sec_01', st:{mana:35, regen:2, recarga:5}, txt:'O cervo entalhado abre os olhos quando a floresta pede ajuda.'},
  // Ninja · Lua Silenciosa
  lua_arma:{nome:'Adagas da Lua Silenciosa', tipo:'arma', classe:'Ninja', rar:'conjunto', conj:'lua', ic:'SM_Set_Lua_Arma_01', st:{dano:24, danoBase:5, critico:6}, txt:'Lâminas foscas. Não refletem nem a lua.'},
  lua_cabeca:{nome:'Máscara da Lua Silenciosa', tipo:'cabeca', classe:'Ninja', rar:'conjunto', conj:'lua', ic:'SM_Set_Lua_Cabeca_01', st:{vida:22, dano:6, velAtq:5}, txt:'O demônio de ameixa sorri por você.'},
  lua_peito:{nome:'Colete da Lua Silenciosa', tipo:'peito', classe:'Ninja', rar:'conjunto', conj:'lua', ic:'SM_Set_Lua_Peito_01', st:{vida:32, defesa:5, vel:3}, txt:'Placas laqueadas em cor de vinho, presas sem um nó que faça barulho.'},
  lua_pernas:{nome:'Caneleiras da Lua Silenciosa', tipo:'pernas', classe:'Ninja', rar:'conjunto', conj:'lua', ic:'SM_Set_Lua_Pernas_01', st:{vida:18, vel:4, defesa:2}, txt:'Ferro escurecido e seda: um salto e o muro fica para trás.'},
  lua_pes:{nome:'Tabi da Lua Silenciosa', tipo:'pes', classe:'Ninja', rar:'conjunto', conj:'lua', ic:'SM_Set_Lua_Pes_01', st:{vel:11, dano:4}, txt:'Sete camadas de seda. Nem a sombra escuta.'},
  lua_sec:{nome:'Fumaça da Lua Silenciosa', tipo:'secundaria', classe:'Ninja', rar:'conjunto', conj:'lua', ic:'SM_Set_Lua_Sec_01', st:{defesa:4, vel:4, critico:6}, txt:'A fumaça roxa some, e o alvo junto.'},
  pocao_vida:{nome:'Poção de Vida', tipo:'consumivel', rar:'comum', ic:'SM_Item_Potion_Red_01', usar:{vida:60}, pilha:20, txt:'Recupera 60 de vida. Tecla 5.'},
  pocao_mana:{nome:'Poção de Mana', tipo:'consumivel', rar:'comum', ic:'SM_Item_Potion_Blue_01', usar:{mana:60}, pilha:20, txt:'Recupera 60 de mana. Tecla 6.'},
  elixir_dourado:{nome:'Elixir Dourado', tipo:'consumivel', rar:'lendario', ic:'SM_Item_Elixir_Gold_01', usar:{vida:999, mana:999, xp:150}, pilha:5, txt:'Vida e mana cheias e 150 de experiência.'},
  osso:{nome:'Osso', tipo:'material', rar:'comum', ic:'SM_Item_Bone_01', pilha:99, txt:'Serve para uma caçada. E para assustar cachorro.'},
  ectoplasma:{nome:'Ectoplasma', tipo:'material', rar:'raro', ic:'SM_Item_Ecto_01', pilha:30, txt:'Ainda se mexe dentro do pote.'},
  vela:{nome:'Vela de Cova', tipo:'material', rar:'comum', ic:'SM_Item_Candle_01', pilha:30, txt:'Acesa em cima de uma lápide, a noite inteira.'},
  corvo_vigia:{nome:'Corvo Vigia', tipo:'pet', rar:'raro', ic:'SM_Pet_Crow_01', st:{dano:5}, txt:'Busca o saque para você: pega itens de mais longe.'},
  caveira_flamejante:{nome:'Caveira Flamejante', tipo:'pet', rar:'epico', ic:'SM_Pet_Skull_01', st:{regen:3}, txt:'Ri baixinho e devolve mana a quem a carrega.'},
  fantasminha:{nome:'Fantasminha', tipo:'pet', rar:'epico', ic:'SM_Pet_Ghost_01', st:{defesa:6}, txt:'Fica na frente dos golpes. Não sente nada.'},
  caixao_voador:{nome:'Caixão Voador', tipo:'montaria', rar:'epico', ic:'SM_Mount_Coffin_01', st:{vel:35}, txt:'Flutua sobre chamas verdes. O dono não quer de volta.'},
  lapide_flutuante:{nome:'Lápide Flutuante', tipo:'montaria', rar:'lendario', ic:'SM_Mount_Slab_01', st:{vel:30, defesa:5}, txt:'Runas roxas a mantêm no ar e você no topo dela.'},
};
const SLOTS = [['colar', 'cabeca', 'capa'], ['arma', 'peito', 'secundaria'], ['anel1', 'pernas', 'anel2'], [null, 'pes', null]];
const SLOT_TIPO = {colar:'colar', cabeca:'cabeca', capa:'capa', arma:'arma', peito:'peito', secundaria:'secundaria', anel1:'anel', anel2:'anel', pernas:'pernas', pes:'pes'};
const SLOT_SOMBRA = {colar:'SM_Item_Beads_01', cabeca:'SM_Item_Helm_Skull_01', capa:'SM_Item_Cape_01', peito:'SM_Item_Robe_Arcane_01',
  secundaria:'SM_Item_Shield_Tomb_01', anel1:'SM_Item_Ring_Ruby_01', anel2:'SM_Item_Ring_Ruby_01', pernas:'SM_Item_Pants_Linen_01', pes:'SM_Item_Boots_Walker_01'};
const ARMA_SOMBRA = {Mago:'SM_Item_Staff_Ember_01', Cowboy:'SM_Item_Revolver_01', Monge:'SM_Item_Wraps_01', Guerreiro:'SM_Item_Sword_Long_01',
  Arqueira:'SM_Item_Bow_Long_01', Druida:'SM_Item_Staff_Branch_01', Ninja:'SM_Item_Daggers_Twin_01'};
const ORDEM_RAR = ['comum', 'incomum', 'raro', 'epico', 'lendario', 'conjunto'];
// conjuntos de classe: o bônus de cada faixa (2, 4 e 6 peças vestidas) soma com o das faixas de baixo
prepararEquipamentos(ITENS);
const CONJUNTOS = {
  vigilia:{nome:'Vigília do Arquimago', classe:'Mago', bonus:{2:{recarga:10}, 4:{critico:12}, 6:{danoCritico:40, dano:10}}},
  crepusculo:{nome:'Pistoleiro do Crepúsculo', classe:'Cowboy', bonus:{2:{velAtq:15}, 4:{critico:15}, 6:{danoCritico:50}}},
  lotus:{nome:'Punho do Lótus Dourado', classe:'Monge', bonus:{2:{velAtq:15}, 4:{recarga:10}, 6:{critico:12, danoCritico:30}}},
  bastiao:{nome:'Bastião do Juramento', classe:'Guerreiro', bonus:{2:{defesa:6}, 4:{vida:35, recarga:10}, 6:{dano:20, critico:10}}},
  falcao:{nome:'Olho do Falcão', classe:'Arqueira', bonus:{2:{velAtq:15}, 4:{critico:15}, 6:{danoCritico:60}}},
  bosque:{nome:'Coração do Bosque', classe:'Druida', bonus:{2:{recarga:12}, 4:{vida:35, regen:3}, 6:{recarga:13, dano:15}}},
  lua:{nome:'Lua Silenciosa', classe:'Ninja', bonus:{2:{velAtq:15}, 4:{critico:20}, 6:{danoCritico:60}}},
};
const pecasConjunto = (c, n = heroi?.nome) => n ? Object.values(SAVE.equip[n] || {}).filter(id => id && ITENS[id]?.conj === c).length : 0;
const ART = n => ['Arqueira', 'Druida'].includes(n) ? 'a' : 'o', DO = n => (ART(n) === 'a' ? 'da ' : 'do ') + n;
// espaço vazio mostra a peça mais simples que aquele herói pode usar ali
function sombraSlot(k, n) {
  const t = SLOT_TIPO[k]; if (t === 'arma') return ARMA_SOMBRA[n];
  const meu = Object.values(ITENS).filter(it => it.tipo === t && it.classe === n).sort((a, b) => ORDEM_RAR.indexOf(a.rar) - ORDEM_RAR.indexOf(b.rar))[0];
  return meu ? meu.ic : SLOT_SOMBRA[k];
}
// prêmio "@peito:epico": a peça daquele espaço do herói atual, na raridade pedida (ou a mais perto, de preferência acima)
function premioId(id, n = heroi?.nome || 'Mago') {
  if (id[0] !== '@') return ITENS[id]?.nivelItem ? idItemNivel(id, SAVE.nivel[n].lv) : id;
  const [tipo, rar] = id.slice(1).split(':'), alvo = ORDEM_RAR.indexOf(rar);
  const lista = Object.keys(ITENS).filter(k => ITENS[k].idBase === k && ITENS[k].tipo === tipo && ITENS[k].classe === n);
  lista.sort((a, b) => { const da = ORDEM_RAR.indexOf(ITENS[a].rar) - alvo, db = ORDEM_RAR.indexOf(ITENS[b].rar) - alvo; return Math.abs(da) - Math.abs(db) || db - da; });
  return lista[0] ? idItemNivel(lista[0], SAVE.nivel[n].lv) : 'pocao_vida';
}
const EQUIPAVEIS = Object.keys(ITENS).filter(k => ITENS[k].idBase === k);
const PETS = ['corvo_vigia', 'caveira_flamejante', 'fantasminha'], MONTARIAS = ['caixao_voador', 'lapide_flutuante'];
const CUSTO = {Mago:[0, 15, 25, 45], Cowboy:[0, 10, 20, 45], Monge:[0, 15, 20, 50], Guerreiro:[0, 15, 20, 45], Arqueira:[0, 10, 20, 45], Druida:[0, 20, 25, 50],
  Ninja:[0, 15, 20, 45]};
const DESC = {
  Mago:['Projétil de fogo que explode no alvo.', 'Anel de gelo em volta: dano e mortos lentos.', 'Três orbes giram por 60 s e dobram o dano de fogo.',
    'Levita, o céu fica vermelho e 18 meteoros caem na área marcada.'],
  Cowboy:['Seis balas; a sexta é na cabeça. R recarrega.', 'Salto mortal para onde o mouse aponta, sem levar dano no ar.',
    'Acende e arremessa a dinamite; explode pouco depois.', 'O tempo quase para e até seis mortos levam um tiro na cabeça.'],
  Monge:['Combo de três golpes; a palma dupla empurra.', 'Rajada de 15 palmas fantasmas num cone à frente.', 'Salta até o mouse e bate a palma no chão.',
    'Por 12 s fica dourado: dano em dobro, 45% mais rápido e só 30% do dano recebido.'],
  Guerreiro:['Combo de três golpes de espada; o golpe de cima bate mais forte e empurra.',
    'Bate a espada no escudo e ruge: todo monstro a até 9 m passa a caçar o guerreiro por 6 s, e ele leva 40% menos dano nesse tempo.',
    'Corre até 6 m com o escudo na frente: quem estiver no caminho leva 35, é empurrado e fica atordoado.',
    'Gira três voltas com a espada aberta: 6 golpes de 30 em quem estiver a até 2,8 m. Dá para andar devagar enquanto gira.'],
  Arqueira:['Flecha de potência 38 até 6,5 m. Dá para atirar andando, um pouco mais devagar.',
    'Atira uma flecha forte no alvo (55, empurra e deixa lento) e salta 4,5 m para trás, sem levar dano no ar.',
    'Cinco flechas de uma vez, num leque de 50 graus, 30 cada.',
    'Atira para o céu: caem 36 flechas num círculo de 4,5 m no mouse, 22 cada, e quem fica embaixo anda mais devagar.'],
  Druida:['Espinho verde que acerta o primeiro monstro no caminho: 34.',
    'Raízes brotam no mouse (até 7 m): 20 de dano e quem está a 3 m fica preso, sem andar nem atacar, por 3 s.',
    'Cura 35% da vida na hora e mais 3% por segundo por 5 s. Cura também quem está na dupla, a até 10 m.',
    'Espinhos gigantes rompem em três anéis até 5,5 m: 70 de dano, prendem por 2,5 s e curam 25% (você e a dupla).'],
  Ninja:['Três golpes rápidos de adaga: corte do tantō, kunai cravado e corte em X com as duas (20, 20 e 34).',
    'Corre em linha reta até 7 m na direção do mouse: quem estiver no caminho leva 45 e, no fim, um corte em X. Não leva dano na corrida.',
    'Passa veneno nas adagas por 10 s: cada golpe envenena o monstro, que perde 12 de vida por segundo durante 5 s.',
    'Marca até 6 monstros à frente e some no chão: 6 sombras saem pulando do chão, cada uma crava as adagas num marcado (150) e some. Depois o ninja volta.'],
};
const precisa = lv => Math.round(80 + 55 * lv + .8 * lv * lv);
// ---- caçadas
const totalAbatidos = () => Object.values(SAVE.stats.abatidos).reduce((a, b) => a + b, 0);
const contar = id => SAVE.mochila.reduce((a, s) => a + (s && s.id === id ? s.n : 0), 0);
const CACADAS = [
  {id:'ossos', nome:'Primeiros ossos', desc:'Derrote 10 esqueletos.', meta:10, prog:() => SAVE.stats.tipos.Esqueleto || 0, premio:[['corvo_vigia', 1], ['pocao_vida', 3]], ouro:40},
  {id:'portao', nome:'Guardião do portão', desc:'Derrote 50 esqueletos.', meta:50, prog:() => SAVE.stats.tipos.Esqueleto || 0, premio:[['caixao_voador', 1], ['pocao_mana', 3]], ouro:60},
  {id:'coletor', nome:'Coletor de ossos', desc:'Junte 12 ossos (eles são entregues).', meta:12, prog:() => contar('osso'), gasta:['osso', 12], premio:[['@peito:epico', 1]], ouro:50},
  {id:'vigilia', nome:'Vigília', desc:'Junte 6 velas de cova (são entregues).', meta:6, prog:() => contar('vela'), gasta:['vela', 6], premio:[['@secundaria:incomum', 1], ['anel_espectral', 1]], ouro:50},
  {id:'supremo', nome:'Poder supremo', desc:'Use 5 habilidades supremas.', meta:5, prog:() => SAVE.stats.supremas, premio:[['elixir_dourado', 2]], ouro:60},
  {id:'ecto', nome:'Pote de alma', desc:'Junte 4 ectoplasmas (são entregues).', meta:4, prog:() => contar('ectoplasma'), gasta:['ectoplasma', 4], premio:[['fantasminha', 1]], ouro:80},
  {id:'tres', nome:'Mestre das três artes', desc:'Derrote 10 monstros com cada herói.', meta:30,
    prog:() => ['Mago', 'Cowboy', 'Monge'].reduce((a, n) => a + Math.min(10, SAVE.stats.abatidos[n] || 0), 0), premio:[['lapide_flutuante', 1]], ouro:120},
  {id:'novos', nome:'Novos caminhos', desc:'Derrote 10 monstros com o Guerreiro, a Arqueira e a Druida.', meta:30,
    prog:() => ['Guerreiro', 'Arqueira', 'Druida'].reduce((a, n) => a + Math.min(10, SAVE.stats.abatidos[n] || 0), 0),
    premio:[['@secundaria:raro', 1], ['@pes:raro', 1], ['elixir_dourado', 1]], ouro:120},
  {id:'sombra', nome:'Lâmina na sombra', desc:'Derrote 25 monstros com o Ninja.', meta:25, prog:() => SAVE.stats.abatidos.Ninja || 0,
    premio:[['mascara_oni', 1], ['elixir_dourado', 1]], ouro:140},
  {id:'cripta', nome:'Caçador da cripta', desc:'Derrote 60 esqueletos.', meta:60, prog:() => SAVE.stats.tipos.Esqueleto || 0, premio:[['caveira_flamejante', 1], ['@secundaria:epico', 1]], ouro:150},
  {id:'goblins', nome:'Invasores da mata', desc:'Derrote 20 goblins na Floresta dos Goblins.', meta:20,
    prog:() => ['Goblin', 'GoblinFacas', 'GoblinBruto'].reduce((a, k) => a + (SAVE.stats.tipos[k] || 0), 0), premio:[['pocao_vida', 4], ['pocao_mana', 3]], ouro:90},
  {id:'bruto', nome:'Queda do Bruto', desc:'Derrote 3 Goblins Brutos.', meta:3, prog:() => SAVE.stats.tipos.GoblinBruto || 0,
    premio:[['amuleto_fantasma', 1], ['elixir_dourado', 1]], ouro:160},
  {id:'mortos_andam', nome:'Mortos que andam', desc:'Derrote 30 zumbis nas Catacumbas.', meta:30, prog:() => SAVE.stats.tipos.Zumbi || 0,
    premio:[['pocao_vida', 5], ['@pes:raro', 1]], ouro:260},
  {id:'carnicais', nome:'Fome das profundezas', desc:'Derrote 25 carniçais nas Catacumbas.', meta:25, prog:() => SAVE.stats.tipos.Carnical || 0,
    premio:[['@pernas:epico', 1], ['elixir_dourado', 2]], ouro:340},
  {id:'necromantes', nome:'Fim do ritual', desc:'Derrote 10 necromantes no fundo das Catacumbas.', meta:10, prog:() => SAVE.stats.tipos.Necromante || 0,
    premio:[['@arma:epico', 1], ['@cabeca:lendario', 1]], ouro:520},
  {id:'fogueira', nome:'Fogueira apagada', desc:'Derrote 30 goblins na Floresta dos Goblins.', meta:30, prog:() => ['Goblin', 'GoblinFacas', 'GoblinBruto'].reduce((a, k) => a + (SAVE.stats.tipos[k] || 0), 0),
    premio:[['@pernas:raro', 1], ['elixir_dourado', 2]], ouro:220},
];
// ---- salvar
const SAVE_K = 'cemiterio-esqueletos-v1';
const CATS_SAQUE = ['consumivel', 'material', 'comum', 'incomum', 'raro', 'epico', 'lendario', 'conjunto'];
// regras do modo automático (aba Automático da mochila); o "mínimo" conta monstros onde cada habilidade alcança
const REGRAS_HAB = {
  Mago:   [null, {onde:'encostando (até 2,8 m)', min:1}, {onde:'à vista (até 12 m)', min:1}, {onde:'juntos no mesmo ponto', min:3}],
  Cowboy: [null, {onde:'encostando (até 2,1 m)', min:1}, {onde:'juntos no mesmo ponto', min:2}, {onde:'à vista (até 10 m)', min:3}],
  Monge:  [null, {onde:'à frente (até 2,3 m)', min:2}, {onde:'juntos onde ele cai', min:1}, {onde:'perto (até 3,4 m), ou com a vida abaixo de 55%', min:1}],
  Guerreiro: [null, {onde:'perto (até 9 m)', min:2}, {onde:'juntos a uma corrida (3 a 6 m)', min:1}, {onde:'encostando (até 2,8 m)', min:3}],
  Arqueira: [null, {onde:'encostando (até 2,6 m)', min:1}, {onde:'à frente, dentro do leque', min:2}, {onde:'juntos no mesmo ponto', min:3}],
  Druida: [null, {onde:'juntos no mesmo ponto (até 7 m), ou um encostando', min:2}, {pct:true, onde:'com a vida (sua ou da dupla, perto) abaixo de', min:60},
    {onde:'perto (até 5,5 m), ou com a vida abaixo de 40%', min:3}],
  Ninja: [null, {onde:'na linha da corrida (3,5 a 7 m)', min:1}, {onde:'perto (até 5 m)', min:2}, {onde:'à frente (até 10 m)', min:3}],
};
function regrasPadrao() {
  return {pocaoVida:40, pocaoMana:20, pocaoManual:false,
    habs:Object.fromEntries(Object.entries(REGRAS_HAB).map(([n, l]) => [n, l.map(r => ({on:true, min:r ? r.min : 1}))])),
    saque:{...Object.fromEntries(CATS_SAQUE.map(k => [k, 'guardar'])), outros:'raridade'}};
}
let avisoClasse = 0; // itens de outra classe que saíram do corpo ao abrir o jogo
function ajustarRegras() { // completa um save antigo com as regras que faltam
  const pd = regrasPadrao(), a = SAVE.auto || {};
  const antigo = a.pegar ? Object.fromEntries(Object.entries(a.pegar).map(([k, v]) => [k, v === false ? 'excluir' : 'guardar'])) : {}; // regras de antes da venda
  SAVE.auto = {...pd, ...a, habs:{...pd.habs, ...(a.habs || {})}, saque:{...pd.saque, ...antigo, ...(a.saque || {})}};
  delete SAVE.auto.pegar;
  SAVE.stats.vendas ||= {n:0, ouro:0};
  for (const n of Object.keys(pd.habs)) if (!Array.isArray(SAVE.auto.habs[n]) || SAVE.auto.habs[n].length !== 4) SAVE.auto.habs[n] = pd.habs[n];
  // antes da cidade só existiam esqueletos: o que foi abatido até aqui conta como esqueleto
  SAVE.stats.tipos ||= {Esqueleto:Object.values(SAVE.stats.abatidos).reduce((a, b) => a + b, 0)};
  if (!MAPAS[SAVE.mapa]) SAVE.mapa = 'cidade';
  // heróis que chegaram depois do save: equipamento inicial, nível 1 e contagem zerada
  const novo = saveNovo();
  for (const n of HEROIS) { SAVE.equip[n] ||= novo.equip[n]; SAVE.nivel[n] ||= {lv:1, xp:0}; SAVE.stats.abatidos[n] ??= 0; }
  if (!HEROIS.includes(SAVE.heroi)) SAVE.heroi = 'Mago';
  // regra das classes: o que o herói não pode usar sai do corpo e vai para a mochila (sem vaga, vira ouro)
  for (const n of HEROIS) for (const [slot, id] of Object.entries(SAVE.equip[n])) {
    if (!id || !ITENS[id] || !ITENS[id].classe || ITENS[id].classe === n) continue;
    SAVE.equip[n][slot] = null; avisoClasse++;
    const i = SAVE.mochila.indexOf(null);
    if (i >= 0) SAVE.mochila[i] = {id, n:1}; else SAVE.ouro += preco(id);
  }
}
// saque (aba Automático): cada categoria é guardada na mochila, vendida na hora em que o herói pega ou excluída (nem cai)
function catSaque(id) { const it = ITENS[id]; return it.tipo === 'consumivel' ? 'consumivel' : it.tipo === 'material' ? 'material' : it.rar; }
function destinoSaque(id) {
  const it = ITENS[id], o = SAVE.auto.saque.outros; // peça de outro herói pode ter regra própria
  if (it.classe && heroi && it.classe !== heroi.nome && (o === 'vender' || o === 'excluir')) return o;
  return SAVE.auto.saque[catSaque(id)] || 'guardar';
}
function lootPermitido(id) { return destinoSaque(id) !== 'excluir'; }
// preço de venda: equipamento pela raridade; poções, elixir e materiais têm preço próprio
const PRECO_RAR = {comum:8, incomum:20, raro:50, epico:140, lendario:450, conjunto:320};
const PRECO_ITEM = {pocao_vida:6, pocao_mana:6, elixir_dourado:90, osso:3, vela:4, ectoplasma:30};
function preco(id) { return PRECO_ITEM[id] ?? Math.round((PRECO_RAR[ITENS[id].rar] ?? 5) * (1 + .025 * ((ITENS[id].nivelItem || 1) - 1))); }
function vender(id, n = 1, onde) {
  const v = preco(id) * n;
  SAVE.ouro += v; SAVE.stats.vendas.n += n; SAVE.stats.vendas.ouro += v; $('#ouroN').textContent = SAVE.ouro; salvar(); marcarInv();
  if (onde) pop(`${ITENS[id].nome} +${v} ouro`, onde, '#ffd36a', ITENS[id].rar !== 'comum');
  return v;
}
function saveNovo() {
  const mochila = Array(30).fill(null);
  [['pocao_vida', 3], ['pocao_mana', 2], ['capa_andarilho', 1], ['calcas_seda', 1], ['anel_osso', 1], ['sapatilhas_aprendiz', 1], ['osso', 2]]
    .forEach(([id, n], i) => mochila[i] = {id, n});
  return {v:1, ouro:25, mochila,
    equip:{Mago:{arma:'cajado_brasa', cabeca:'chapeu_estrelado', peito:'tunica_arcana'}, Cowboy:{arma:'revolver', cabeca:'chapeu_xerife', peito:'colete_couro', pes:'botas_espora'},
      Monge:{arma:'faixas', peito:'tunica_acafrao', pes:'sapatos_pano', colar:'colar_contas'},
      Guerreiro:{arma:'espada_longa', cabeca:'elmo_penacho', peito:'cota_malha'}, Arqueira:{arma:'arco_longo', cabeca:'capuz_bosque', peito:'corpete_couro'},
      Druida:{arma:'cajado_galho', cabeca:'coroa_chifres', peito:'vestido_folhas'}, Ninja:{arma:'adagas_gemeas', cabeca:'capuz_ninja', peito:'gi_noturno'}},
    nivel:Object.fromEntries(HEROIS.map(n => [n, {lv:1, xp:0}])), durabilidade:{}, pets:[], montarias:[], pet:null, montaria:null, heroi:'Mago',
    cacadas:{}, stats:{abatidos:Object.fromEntries(HEROIS.map(n => [n, 0])), tipos:{}, supremas:0, vendas:{n:0, ouro:0}}, auto:regrasPadrao(), mapa:'cidade'};
}
let SAVE = (() => {
  try { const t = localStorage.getItem(SAVE_K); if (t) { const v = JSON.parse(t); if (v && v.v === 1 && Array.isArray(v.mochila)) return v; } } catch (e) {}
  return saveNovo();
})();
SAVE.durabilidade ||= {};
ajustarRegras();
let sujo = false, proxSalvar = 0;
function salvar(ja) { sujo = true; if (ja) gravar(); }
function gravar() { sujo = false; try { localStorage.setItem(SAVE_K, JSON.stringify(SAVE)); } catch (e) {} }
addEventListener('visibilitychange', () => { if (document.hidden && sujo) gravar(); });
// ---- atlas de ícones (fetch -> blob: a página carrega o próprio arquivo)
function icPos(nome) { const atlas = RETRATOS.idx[nome] != null ? RETRATOS : ATLAS;
  const i = atlas.idx[nome] ?? 0, c = i % atlas.cols, r = Math.floor(i / atlas.cols);
  return `${c / Math.max(1, atlas.cols - 1) * 100}% ${r / Math.max(1, atlas.rows - 1) * 100}%`; }
function ic(nome, cls = '') { return `<span class="ic ${RETRATOS.idx[nome] != null ? 'ic-heroi ' : ''}${cls}" style="background-position:${icPos(nome)}"></span>`; }
async function carregarAtlas() {
  document.documentElement.style.setProperty('--atlas', `url(${urlIcones})`);
  document.documentElement.style.setProperty('--atlas-tam', `${ATLAS.cols * 100}% ${ATLAS.rows * 100}%`);
  document.documentElement.style.setProperty('--retratos', `url(${urlRetratos})`);
  document.documentElement.style.setProperty('--retratos-tam', `${RETRATOS.cols * 100}% ${RETRATOS.rows * 100}%`);
  for (const el of document.querySelectorAll('.ic[data-ic]')) el.style.backgroundPosition = icPos(el.dataset.ic);
}
// ---- atributos
let EST = calcularAtributos('Mago', 1);
function somar(st, alvo) { for (const [k, v] of Object.entries(st || {})) alvo[k] = (alvo[k] || 0) + v; }
function durabilidadeItem(id) { return Math.max(0, Math.min(100, Number(SAVE.durabilidade?.[id] ?? 100))); }
function ehArmadura(slot, id) { return ['cabeca', 'peito', 'pernas', 'pes'].includes(slot) || (slot === 'secundaria' && (ITENS[id]?.st?.defesa || 0) > 0); }
function custoReparo(id, falta) {
  const fator = {comum:.15, incomum:.25, raro:.4, epico:.65, lendario:.9, conjunto:.8}[ITENS[id]?.rar] || .15;
  return Math.max(1, Math.ceil(Math.max(0, falta) * fator * (1 + .025 * ((ITENS[id]?.nivelItem || 1) - 1))));
}
function statsDe(n, comMontaria = montado) {
  const lv = SAVE.nivel[n].lv;
  const t = {vida:0, mana:0, dano:0, danoBase:0, defesa:0, vel:0, regen:0, velAtq:0, recarga:0, critico:0, danoCritico:0};
  for (const [slot, id] of Object.entries(SAVE.equip[n])) if (id) {
    const st = ITENS[id].st || {};
    if (ehArmadura(slot, id) && durabilidadeItem(id) <= 0) { const {defesa, ...resto} = st; somar(resto, t); }
    else somar(st, t);
  }
  for (const [c, cj] of Object.entries(CONJUNTOS)) {
    const niveis = Object.values(SAVE.equip[n]).filter(id => id && ITENS[id]?.conj === c).map(id => ITENS[id].nivelItem || 1).sort((a, b) => b - a);
    for (const [q, b] of Object.entries(cj.bonus)) if (niveis.length >= +q) somar(bonusConjuntoNivel(b, niveis.slice(0, +q)), t);
  }
  if (SAVE.pet) somar(ITENS[SAVE.pet].st, t);
  if (comMontaria && SAVE.montaria) { const {vel = 0, ...outros} = ITENS[SAVE.montaria].st; somar(outros, t); t.velMontaria = vel; }
  return calcularAtributos(n, lv, t);
}
function recalcular() {
  const vidaMaxAntes = H.vidaMax; EST = statsDe(heroi.nome);
  H.vidaMax = EST.vidaMax; H.manaMax = EST.manaMax;
  if (vidaMaxAntes > 0 && vidaMaxAntes !== EST.vidaMax && H.vivo) H.vida = Math.min(EST.vidaMax, H.vida / vidaMaxAntes * EST.vidaMax);
  H.vida = Math.min(H.vida, H.vidaMax); H.mana = Math.min(H.mana ?? H.manaMax, H.manaMax);
  hudNivel();
}
function hudNivel() {
  const n = heroi.nome, nv = SAVE.nivel[n];
  $('#nivel').textContent = nv.lv; $('#xpBar').style.width = Math.min(100, nv.xp / precisa(nv.lv) * 100) + '%';
  const xt = `${nv.xp} / ${precisa(nv.lv)} XP`; if ($('#xpTxt').textContent !== xt) { $('#xpTxt').textContent = xt; $('#xpBar').parentElement.title = `Nível ${nv.lv} · ${xt}`; }
  $('#retratoIc').style.backgroundPosition = icPos('Retrato_' + n); $('#abaRetrato').style.backgroundPosition = icPos('Retrato_' + n);
  $('#ouroN').textContent = SAVE.ouro;
  $('#montarBtn').hidden = !SAVE.montaria;
}
function ganharXP(x, onde) {
  const n = heroi.nome, nv = SAVE.nivel[n], antes = nv.lv;
  nv.xp += x;
  if (onde && x > 0) popXP(x, onde);
  while (nv.xp >= precisa(nv.lv)) { nv.xp -= precisa(nv.lv); nv.lv++; }
  if (nv.lv > antes) subiuNivel(n, antes, nv.lv);
  hudNivel(); salvar();
}
// +XP pequeno e roxo em cima do monstro que caiu
function popXP(x, p) {
  if (semTela) return;
  const el = document.createElement('span'); el.className = 'xp'; el.textContent = `+${x} XP`;
  popEl.appendChild(el); pops.push({el, p:p.clone().add(new THREE.Vector3(.35, 2.3, 0)), t:0});
}
// subiu de nível: vida e mana cheias, aviso com o bônus e com a habilidade que abriu
function subiuNivel(n, de, para) {
  recalcular(); H.vida = H.vidaMax; H.mana = H.manaMax;
  faiscasOuro(H.pos, 40, .9); mensagem('', 0); FX.coluna(H.pos, .8, 4, 'luz', 1); FX.onda(H.pos, 2.4, 'ouro', .5);
  const b = $('#nivel'); b.classList.remove('sobe'); void b.offsetWidth; b.classList.add('sobe');
  const novas = [0, 1, 2, 3].filter(i => DESBLOQUEIO[i] > de && DESBLOQUEIO[i] <= para), k = para - de;
  $('#subiuNv').textContent = `${n} · nível ${para}`;
  const toque = document.body.classList.contains('toque'), tecla = h => toque ? `botão ${h.curto || h.nome.split(' ')[0]}` : h.tecla;
  $('#subiuTxt').innerHTML = novas.map(i => `<span class="nova">${HAB[n][i].sup ? 'Suprema liberada' : 'Nova habilidade'}: <b>${HAB[n][i].nome}</b> · ${tecla(HAB[n][i])}</span>`).join('')
    + `<span>+${BASE_HEROI[n].vidaPorNivel * k} de vida · +${10 * k} de mana · +${(BASE_HEROI[n].danoPorNivel * k).toFixed(1)} de dano base · +${(BASE_HEROI[n].defesaPorNivel * k).toFixed(1)} de armadura</span>`;
  const el = $('#subiu'); el.hidden = false; el.classList.remove('mostra', 'longo'); void el.offsetWidth; el.classList.add('mostra'); el.classList.toggle('longo', novas.length > 0);
  hudTrava();
  for (const i of novas) { const h = document.querySelector(`.hab[data-i="${i}"]`); if (h) { h.classList.remove('abriu'); void h.offsetWidth; h.classList.add('abriu'); } }
  avisarLobby(); marcarInv();
}
// ---- mochila
function pegar(id, n = 1) {
  const it = ITENS[id];
  if (it.tipo === 'pet' || it.tipo === 'montaria') {
    const lista = it.tipo === 'pet' ? SAVE.pets : SAVE.montarias;
    if (!lista.includes(id)) lista.push(id);
    if (it.tipo === 'pet' && !SAVE.pet) SAVE.pet = id;
    if (it.tipo === 'montaria' && !SAVE.montaria) SAVE.montaria = id;
    recalcular(); salvar(); return true;
  }
  const pilha = it.pilha || 1;
  for (const s of SAVE.mochila) if (s && s.id === id && s.n < pilha) { const k = Math.min(n, pilha - s.n); s.n += k; n -= k; if (!n) break; }
  while (n > 0) { const i = SAVE.mochila.indexOf(null); if (i < 0) { salvar(); return false; } const k = Math.min(n, pilha); SAVE.mochila[i] = {id, n:k}; n -= k; }
  salvar(); marcarInv(); return true;
}
function gastar(id, n) {
  for (let i = SAVE.mochila.length - 1; i >= 0 && n > 0; i--) { const s = SAVE.mochila[i]; if (s && s.id === id) { const k = Math.min(n, s.n); s.n -= k; n -= k; if (!s.n) SAVE.mochila[i] = null; } }
}
function podeUsar(id, n = heroi.nome) { const it = ITENS[id]; return (!it.classe || it.classe === n) && SAVE.nivel[n].lv >= (it.nivelMin || 1); }
function equiparDe(i, slotAlvo) {
  const s = SAVE.mochila[i]; if (!s) return false;
  const it = ITENS[s.id], eq = SAVE.equip[heroi.nome];
  if (it.tipo === 'consumivel') return usarDe(i);
  if (!SLOT_TIPO[it.tipo === 'anel' ? 'anel1' : it.tipo]) return false;
  if (it.classe && it.classe !== heroi.nome) { avisoInv(`Só ${ART(it.classe)} ${it.classe} usa ${it.nome}.`); return false; }
  if (SAVE.nivel[heroi.nome].lv < (it.nivelMin || 1)) { avisoInv(`${it.nome} exige nível ${it.nivelMin}.`); return false; }
  let slot = slotAlvo || (it.tipo === 'anel' ? (!eq.anel1 ? 'anel1' : !eq.anel2 ? 'anel2' : 'anel1') : it.tipo);
  if (SLOT_TIPO[slot] !== it.tipo) return false;
  const antigo = eq[slot]; eq[slot] = s.id; SAVE.mochila[i] = antigo ? {id:antigo, n:1} : null;
  recalcular(); salvar(); return true;
}
function desequipar(slot, para = -1) {
  const eq = SAVE.equip[heroi.nome], id = eq[slot]; if (!id) return false;
  const i = para >= 0 && !SAVE.mochila[para] ? para : SAVE.mochila.indexOf(null);
  if (i < 0) { avisoInv('A mochila está cheia.'); return false; }
  SAVE.mochila[i] = {id, n:1}; eq[slot] = null; recalcular(); salvar(); return true;
}
function repararItemSelecionado() {
  if (!selInv) return false;
  const eq = SAVE.equip[heroi.nome], id = selInv.f === 'e' ? eq[selInv.k] : SAVE.mochila[selInv.k]?.id;
  const slot = selInv.f === 'e' ? selInv.k : ITENS[id]?.tipo;
  if (!id || !ehArmadura(slot, id)) { avisoInv('Este item não tem durabilidade.'); return false; }
  const dur = durabilidadeItem(id), custo = custoReparo(id, 100 - dur);
  if (dur >= 100) { avisoInv('A armadura já está inteira.'); return false; }
  if (SAVE.ouro < custo) { avisoInv(`Faltam ${custo - SAVE.ouro} ouro para reparar.`); return false; }
  SAVE.ouro -= custo; SAVE.durabilidade[id] = 100; $('#ouroN').textContent = SAVE.ouro;
  recalcular(); salvar(); marcarInv(); mensagem(`${ITENS[id].nome} reparado por ${custo} ouro.`, 1.8); return true;
}
function usarDe(i) {
  const s = SAVE.mochila[i]; if (!s) return false;
  const it = ITENS[s.id]; if (it.tipo !== 'consumivel') return false;
  if (!H.vivo) { avisoInv('Reviva antes.'); return false; }
  const u = it.usar;
  if (u.vida && H.vida >= H.vidaMax && !u.mana && !u.xp) { avisoInv('A vida já está cheia.'); return false; }
  if (u.mana && H.mana >= H.manaMax && !u.vida && !u.xp) { avisoInv('A mana já está cheia.'); return false; }
  if (u.vida) { H.vida = Math.min(H.vidaMax, H.vida + u.vida); pop('+' + Math.min(u.vida, 999) + ' vida', H.pos, '#ff9a8a'); }
  if (u.mana) { H.mana = Math.min(H.manaMax, H.mana + u.mana); }
  if (u.xp) ganharXP(u.xp);
  almas(H.pos, 6);
  if (--s.n <= 0) SAVE.mochila[i] = null;
  salvar(); marcarInv(); return true;
}
function usarPocao(id) { const i = SAVE.mochila.findIndex(s => s && s.id === id); if (i < 0) { mensagem(`Sem ${ITENS[id].nome.toLowerCase()}`, 1); return; } usarDe(i); }
// ---- saque no chão (uma bolsa de ouro, a mesma para qualquer item)
const ITKIT = {}, drops = [];
const KIT_LIDO = new Set(), MAT_KIT = new Set();
function itensDoKit(nome) {
  if (!tpl[nome] || KIT_LIDO.has(nome)) return;
  KIT_LIDO.add(nome); MAT_KIT.add(tpl[nome].mat);
  const raiz = tpl[nome].scene; raiz.updateMatrixWorld(true);
  for (const no of raiz.children) {
    const partes = [];
    no.traverse(o => { if (o.isMesh) partes.push({geo:o.geometry.clone().applyMatrix4(o.matrixWorld), mat:o.material}); });
    const box = new THREE.Box3(); for (const p of partes) { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox); }
    ITKIT[no.name] = {partes, box};
  }
}
function malhaItem(nome, alvo = 0) {
  const k = ITKIT[nome], g = new THREE.Group(), inner = new THREE.Group(); if (!k) return g;
  for (const p of k.partes) inner.add(new THREE.Mesh(p.geo, p.mat));
  const sz = k.box.getSize(new THREE.Vector3()), c = k.box.getCenter(new THREE.Vector3());
  if (alvo) { const s = alvo / Math.max(sz.x, sz.y, sz.z); inner.scale.setScalar(s); inner.position.copy(c).multiplyScalar(-s); }
  g.add(inner); return g;
}
// faixa 0: cemitério · 1: floresta · 2: catacumba (lá caem mais peças boas e de conjunto)
const PESO_RAR = [
  [['comum', 40], ['incomum', 32], ['raro', 18], ['epico', 8.3], ['lendario', 1.4], ['conjunto', .3]],
  [['comum', 26], ['incomum', 34], ['raro', 26], ['epico', 11.2], ['lendario', 2.2], ['conjunto', .6]],
  [['comum', 12], ['incomum', 28], ['raro', 33], ['epico', 19], ['lendario', 5], ['conjunto', 3]]];
function sortearEquip(faixa = 0, nivel = CFG.nivel || 1) {
  const peso = PESO_RAR[+faixa] || PESO_RAR[0];
  let x = Math.random() * 100, rar = 'comum'; for (const [k, w] of peso) { if ((x -= w) < 0) { rar = k; break; } }
  let pool = EQUIPAVEIS.filter(id => ITENS[id].rar === rar); if (!pool.length) pool = EQUIPAVEIS;
  const meus = pool.filter(id => !ITENS[id].classe || ITENS[id].classe === heroi.nome); if (meus.length && Math.random() < .7) pool = meus;
  return idItemNivel(pool[Math.floor(Math.random() * pool.length)], nivel);
}
function soltarLoot(p, vezes = 1, nivel = CFG.nivel || 1, recompensa = 1) {
  const flor = MAPA_ID === 'floresta', cata = MAPA_ID === 'catacumba';
  const ouro = (2 + Math.floor(Math.random() * 5)) * (1 + .12 * (nivel - 1)) * vezes * recompensa;
  SAVE.ouro += Math.floor(ouro) + (Math.random() < ouro % 1 ? 1 : 0); $('#ouroN').textContent = SAVE.ouro;
  for (let k = 0; k < vezes; k++) {
    if (Math.random() >= recompensa) continue;
    const r = Math.random();
    const id = cata ? (r < .15 ? 'pocao_vida' : r < .26 ? 'pocao_mana' : r < .33 ? 'osso' : r < .38 ? 'vela' : r < .44 ? 'ectoplasma' : r < .66 ? sortearEquip(2, nivel) : null)
      : flor ? (r < .14 ? 'pocao_vida' : r < .26 ? 'pocao_mana' : r < .44 ? sortearEquip(1, nivel) : null)
      : (r < .26 ? 'osso' : r < .38 ? 'pocao_vida' : r < .48 ? 'pocao_mana' : r < .54 ? 'vela' : r < .58 ? 'ectoplasma' : r < .7 ? sortearEquip(0, nivel) : null);
    if (id && lootPermitido(id)) criarDrop(id, p);
  }
}
// o saque cai como uma bolsa de ouro, sem cor de raridade (a raridade só aparece no aviso ao pegar e na mochila);
// pega, ela fica aberta e vazia e some
const BOLSA = {fechada:'SM_Prop_Bag_Loot_01', aberta:'SM_Prop_Bag_Loot_Open_01', tam:.62, fica:7, some:1.2};
function malhaBolsa(aberta) {
  const m = malhaItem(aberta ? BOLSA.aberta : BOLSA.fechada, aberta ? BOLSA.tam * 1.15 : BOLSA.tam), k = ITKIT[aberta ? BOLSA.aberta : BOLSA.fechada];
  const alt = k ? k.box.getSize(P3).y * m.children[0].scale.y : .5; m.userData.alt = alt / 2; m.position.y = alt / 2; return m;
}
function criarDrop(id, p) {
  const g = new THREE.Group(), m = malhaBolsa(false); m.rotation.y = rr(0, Math.PI * 2); g.add(m);
  g.position.set(p.x + rr(-.45, .45), 0, p.z + rr(-.45, .45)); resolver(g.position, .25);
  scene.add(g); drops.push({id, g, m, t0:T, aberta:0});
}
// pegou: a bolsa abre (vazia), umas moedas pulam e, depois de alguns segundos, ela afunda no chão
function abrirBolsa(d) {
  d.aberta = T; const rot = d.m.rotation.y; d.g.remove(d.m); d.m = malhaBolsa(true); d.m.rotation.y = rot; d.g.add(d.m);
  if (!semTela) faiscasOuro(d.g.position.clone().setY(.45), 8, .45);
}
function tirarDrop(i) { const d = drops[i]; scene.remove(d.g); d.g.traverse(o => { if (o.material && !matDoKit(o.material)) { o.material.map?.dispose?.(); o.material.dispose?.(); } }); drops.splice(i, 1); }
let avisoCheia = 0;
function atualizarDrops(dt) {
  const raio = 1.25 + (SAVE.pet === 'corvo_vigia' ? 1.6 : 0);
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i], u = T - d.t0;
    if (d.aberta) { // aberta e vazia: espera e afunda
      const v = T - d.aberta, k = Math.max(0, (v - BOLSA.fica) / BOLSA.some);
      d.m.position.y = d.m.userData.alt - k * d.m.userData.alt * 2.2;
      if (k >= 1) tirarDrop(i);
      continue;
    }
    // cai do alto com um quique e fica parada
    const q = Math.min(1, u / .45), salto = q < 1 ? (1 - q) * (1 - q) * 1.1 + Math.abs(Math.sin(q * Math.PI * 1.5)) * .12 * (1 - q) : 0;
    d.m.position.y = d.m.userData.alt + salto;
    const dist = Math.hypot(d.g.position.x - H.pos.x, d.g.position.z - H.pos.z);
    if (u > 60) { tirarDrop(i); continue; }
    if (H.vivo && dist < raio && u > .5) {
      if (destinoSaque(d.id) === 'vender') { vender(d.id, 1, d.g.position); abrirBolsa(d); }
      else if (pegar(d.id, 1)) { const it = ITENS[d.id]; pop('+ ' + it.nome, d.g.position, RAR[it.rar].cor, it.rar !== 'comum'); abrirBolsa(d); }
      else if (T > avisoCheia) { mensagem('Mochila cheia', 1.2); avisoCheia = T + 4; }
    }
  }
}
const matDoKit = m => MAT_KIT.has(m);
// ---- pet que segue o herói
let petAtual = null;
function atualizarPet(dt) {
  const id = SAVE.pet;
  if ((petAtual?.id || null) !== id) {
    if (petAtual) scene.remove(petAtual.g);
    petAtual = null;
    if (id) { const g = malhaItem(ITENS[id].ic, {corvo_vigia:.85, caveira_flamejante:.55, fantasminha:.6}[id]); scene.add(g);
      petAtual = {id, g, pos:H.pos.clone().add(new THREE.Vector3(.8, 1.4, .6)), dir:0}; }
  }
  if (!petAtual) return;
  const p = petAtual, lado = new THREE.Vector3(Math.cos(T * .7) * .7, 0, Math.sin(T * .7) * .5);
  const alvo = H.pos.clone().addScaledVector(frente(H.rot), -.6).add(lado); alvo.y = (p.id === 'corvo_vigia' ? 1.75 : 1.45) + .12 * Math.sin(T * 2.4);
  const v = alvo.clone().sub(p.pos); p.pos.lerp(alvo, 1 - Math.exp(-dt * 3.2));
  if (Math.hypot(v.x, v.z) > .05) p.dir += difAng(Math.atan2(v.x, v.z), p.dir) * Math.min(1, dt * 5);
  p.g.position.copy(p.pos); p.g.rotation.set(p.id === 'corvo_vigia' ? Math.sin(T * 14) * .12 : 0, p.dir, p.id === 'fantasminha' ? Math.sin(T * 2) * .15 : 0);
  p.g.visible = H.vivo || p.id === 'fantasminha';
  if (p.id === 'caveira_flamejante' && Math.random() < .5) ALMAS.emitir({x:p.pos.x + rr(-.08, .08), y:p.pos.y + .18, z:p.pos.z + rr(-.08, .08), vx:0, vy:rr(.6, 1.2), vz:0,
    vida:rr(.25, .45), s0:rr(.08, .14), s1:.01, c:[2.2, 1.3, .35], a:1});
  if (p.id === 'fantasminha' && Math.random() < .25) ALMAS.emitir({x:p.pos.x + rr(-.15, .15), y:p.pos.y - .1, z:p.pos.z + rr(-.15, .15), vx:0, vy:rr(-.2, .1), vz:0,
    vida:rr(.5, .9), s0:.08, s1:.02, c:[1.4, 2, 2.2], a:.5});
}
// ---- montaria: o herói vai em pé sobre ela (surfando), mais rápido; usar uma habilidade desmonta
let montado = false, montariaG = null;
function montar(on = !montado) {
  if (on && !SAVE.montaria) { mensagem('Equipe uma montaria em Montaria e Pet', 1.6); return false; }
  if (on && emCombate()) { mensagem('A montaria espera você sair de combate.', 1.6); return false; }
  if (on && (!H.vivo || heroiOcupado() || C.esq)) return false;
  if (on === montado) return true;
  montado = on;
  if (montariaG) { scene.remove(montariaG); montariaG = null; }
  if (on) { montariaG = malhaItem(ITENS[SAVE.montaria].ic, SAVE.montaria === 'caixao_voador' ? 1.55 : 1.3); scene.add(montariaG); poeiraEm(H.pos, 16, [.3, .5, .35]); }
  heroi.g.position.y = 0; recalcular(); $('#montarBtn').classList.toggle('on', montado);
  return true;
}
function atualizarMontaria(dt) {
  if (!montado) return;
  if (emCombate()) { montar(false); return; }
  if (!H.vivo || !SAVE.montaria) { montar(false); return; }
  const k = ITKIT[ITENS[SAVE.montaria].ic], topo = SAVE.montaria === 'caixao_voador' ? .62 : .42, bob = .05 * Math.sin(T * 3);
  montariaG.position.set(H.pos.x, .3 + bob, H.pos.z); montariaG.rotation.set(0, H.rot, 0);
  heroi.g.position.y = topo + bob; heroi.anim.setLoco('Idle');
  if (H.vel > .5 && Math.random() < .6) ALMAS.emitir({x:H.pos.x + rr(-.3, .3), y:.15, z:H.pos.z + rr(-.3, .3), vx:0, vy:rr(-.2, .2), vz:0, vida:rr(.3, .6), s0:rr(.12, .22), s1:.02,
    c:SAVE.montaria === 'caixao_voador' ? [.6, 2.2, 1.1] : [1.6, .9, 2.2], a:.9});
}
// ---- janela: abas
let abaAtual = 'mochila', selInv = null, invSujo = false, proxInv = 0, toqueInv = 0;
// o jogo segue com a mochila aberta: o que muda sozinho (saque, poção, caçadas) redesenha a janela no máximo
// uma vez por segundo, e nunca logo depois de um clique nem durante um arrasto
function marcarInv() { invSujo = true; }
function redesenharInv() {
  if (!invSujo || !invAberto() || arrasto || T < proxInv || performance.now() - toqueInv < 900) return;
  if (document.activeElement?.closest?.('#invCorpo input, #invCorpo select')) return;
  invSujo = false; proxInv = T + 1; renderInv();
}
function abrirInv(aba = abaAtual) { abaAtual = aba; selInv = null; teclas.clear(); CURSOR.dir = false; fecharMira(); $('#inv').hidden = false; renderInv(); $('#abas [data-aba="' + aba + '"]').focus(); }
function fecharInv() { $('#inv').hidden = true; gravar(); canvas.focus(); }
const invAberto = () => !$('#inv').hidden;
function avisoInv(t) { mensagem(t, 1.6); const d = document.querySelector('.detalhe'); if (d) { d.classList.remove('nao'); void d.offsetWidth; d.classList.add('nao'); } }
function linhasStats(st, comparar) {
  const ks = new Set([...Object.keys(st || {}), ...Object.keys(comparar || {})]);
  return [...ks].map(k => {
    const v = (st || {})[k] || 0, c = comparar ? Math.round((v - ((comparar || {})[k] || 0)) * 100) / 100 : null;
    const dif = c ? ` <span>(${c > 0 ? '+' : ''}${fmtNumero(c, 2)})</span>` : '';
    return v ? `<li class="mais">${fmtSt(k, v)}${dif}</li>` : (c ? `<li class="menos">${fmtSt(k, 0).replace(/^0/, '0')}${dif}</li>` : '');
  }).join('');
}
function htmlDetalhe() {
  if (!selInv) return `<div class="dica">Clique num item para ver os detalhes. Dois cliques equipam ou usam; dá para arrastar da mochila para o equipamento.</div>`;
  const eq = SAVE.equip[heroi.nome];
  const id = selInv.f === 'm' ? SAVE.mochila[selInv.k]?.id : eq[selInv.k];
  if (!id) return '';
  const it = ITENS[id], cor = RAR[it.rar].cor, slotTipo = it.tipo === 'anel' ? 'anel1' : it.tipo;
  const atual = selInv.f === 'm' && SLOT_TIPO[slotTipo] ? eq[it.tipo === 'anel' ? (eq.anel1 ? 'anel1' : 'anel2') : it.tipo] : null;
  const classe = it.classe ? (it.classe === heroi.nome ? ` · ${it.classe}` : ` · <b style="color:#ff7a6a">só ${ART(it.classe)} ${it.classe}</b>`) : (['anel', 'colar', 'capa'].includes(it.tipo) ? ' · todos os heróis' : '');
  const nivel = it.nivelItem ? `<div class="tipo"${SAVE.nivel[heroi.nome].lv < it.nivelMin ? ' style="color:#ff7a6a"' : ''}>Nível do item ${it.nivelItem} · exige nível ${it.nivelMin} para equipar</div>` : '';
  let acoes = '';
  if (selInv.f === 'e') acoes = `<button class="prim" data-acao="tirar">Desequipar</button>`;
  else if (it.tipo === 'consumivel') acoes = `<button class="prim" data-acao="usar">Usar</button>`;
  else if (SLOT_TIPO[slotTipo]) acoes = `<button class="prim" data-acao="equipar" ${podeUsar(id) ? '' : 'disabled'}>Equipar</button>`;
  const armadura = ehArmadura(selInv.f === 'e' ? selInv.k : it.tipo, id);
  const dur = durabilidadeItem(id), custo = custoReparo(id, 100 - dur);
  const durHtml = armadura ? `<li class="mais">Durabilidade: <b>${dur}/100</b>${dur === 0 ? ' · defesa desativada' : ''}</li>` : '';
  if (armadura && dur < 100) acoes += `<button class="prim" data-acao="reparar" ${SAVE.ouro < custo ? 'disabled' : ''}>Reparar · ${custo} ouro</button>`;
  if (selInv.f === 'm') { const q = SAVE.mochila[selInv.k]?.n || 1; acoes += `<button data-acao="vender">Vender${q > 1 ? ' ×' + q : ''} · ${preco(id) * q} ouro</button><button data-acao="excluir">Excluir${q > 1 ? ' ×' + q : ''}</button>`; }
  const usar = it.usar ? `<li class="mais">${it.usar.vida >= 999 ? 'Vida e mana cheias' : [it.usar.vida && `+${it.usar.vida} vida`, it.usar.mana && `+${it.usar.mana} mana`].filter(Boolean).join(' · ')}${it.usar.xp ? ` · +${it.usar.xp} XP` : ''}</li>` : '';
  return `<div class="detalhe" style="--rc:${cor}"><div class="grande">${ic(it.ic)}</div><div>
    <h3>${it.nome}</h3><div class="tipo">${RAR[it.rar].nome} · ${TIPO[it.tipo]}${classe} · vale ${preco(id)} ouro</div>${nivel}
    <ul>${linhasStats(it.st, atual ? ITENS[atual].st : null)}${durHtml}${usar}</ul>${htmlConjunto(it.conj)}<p>${it.txt}</p>
    ${atual && atual !== id ? `<div class="tipo">Comparando com ${ITENS[atual].nome} · nível ${ITENS[atual].nivelItem || 1}</div>` : ''}<div class="acoes">${acoes}</div></div></div>`;
}
function htmlConjunto(c) {
  const cj = CONJUNTOS[c]; if (!cj) return '';
  const k = pecasConjunto(c, cj.classe), fmt = b => Object.entries(b).map(([s, v]) => fmtSt(s, v)).join(' · ');
  const niveis = Object.values(SAVE.equip[cj.classe]).filter(id => id && ITENS[id]?.conj === c).map(id => ITENS[id].nivelItem || 1).sort((a, b) => b - a);
  return `<div class="conj"><b>${cj.nome}</b> <span>(${k}/6 vestidas ${DO(cj.classe)})</span>${Object.entries(cj.bonus).map(([q, b]) =>
    `<div class="${k >= +q ? 'on' : ''}">${q} peças: ${fmt(bonusConjuntoNivel(b, k >= +q ? niveis.slice(0, +q) : 1))}${k >= +q ? '' : ' (base nível 1)'}</div>`).join('')}</div>`;
}
function slotHtml(f, k, id, n, sombra) {
  const it = id && ITENS[id], sel = selInv && selInv.f === f && selInv.k === k ? ' sel' : '', bloq = it && f === 'm' && !podeUsar(id) ? ' bloq' : '';
  const rot = it ? `${it.nome}${it.nivelItem ? ' · nível ' + it.nivelItem : ''}${n > 1 ? ' ×' + n : ''}` : (f === 'e' ? `Vazio: ${TIPO[SLOT_TIPO[k]]}` : 'Vazio');
  return `<button class="slot${it ? ' cheio' : ''}${sel}${bloq}" data-f="${f}" data-k="${k}" ${it ? 'draggable="true"' : ''} style="${it ? '--rc:' + RAR[it.rar].cor : ''}" aria-label="${rot}" title="${rot}">
    ${it ? ic(it.ic) : (sombra ? ic(sombra, 'vazio') : '')}${n > 1 ? `<span class="n">${n}</span>` : it?.nivelItem ? `<span class="n">Nv ${it.nivelItem}</span>` : ''}</button>`;
}
function renderMochila() {
  const eq = SAVE.equip[heroi.nome];
  const eqHtml = SLOTS.flat().map(k => k ? slotHtml('e', k, eq[k], 1, sombraSlot(k, heroi.nome)) : '<span class="vaga"></span>').join('');
  const moHtml = SAVE.mochila.map((s, i) => slotHtml('m', i, s?.id, s?.n || 0)).join('');
  return `<div class="colunas"><section><h2>Equipamento</h2><div class="grade-eq">${eqHtml}</div></section>
    <section><h2>Mochila <small>${ic('SM_Item_Coins_01')}${SAVE.ouro}</small></h2><div class="grade-mo">${moHtml}</div>${resumoVenda()}</section></div><div id="detalheBox">${htmlDetalhe()}</div>`;
}
function cartaoColecao(id, tem, ativo, fonte) {
  const it = ITENS[id];
  const btn = tem ? (ativo ? `<button data-col="${id}" data-on="0">Guardar</button>` : `<button class="prim" data-col="${id}" data-on="1">Equipar</button>`) : '';
  return `<div class="cartao${ativo ? ' sup' : ''}" style="--rc:${RAR[it.rar].cor}"><div class="slot${tem ? ' cheio' : ''}" style="--rc:${RAR[it.rar].cor}">${ic(it.ic, tem ? '' : 'vazio')}</div>
    <div><h4>${it.nome}</h4><p>${tem ? it.txt : 'Como conseguir: ' + fonte}</p><div class="meta">${Object.entries(it.st).map(([k, v]) => fmtSt(k, v)).join(' · ')}${it.tipo === 'montaria' ? ' enquanto montado' : ''}</div></div>${btn}</div>`;
}
function renderMontaria() {
  const fonte = id => (CACADAS.find(c => c.premio.some(p => p[0] === id)) || {}).nome;
  return `<h2>Pet</h2><div class="cartoes">${PETS.map(id => cartaoColecao(id, SAVE.pets.includes(id), SAVE.pet === id, `caçada “${fonte(id)}”`)).join('')}</div>
    <h2 style="margin-top:18px">Montaria ${SAVE.montaria ? `<button data-acao="montar" class="${montado ? 'on' : ''}">${montado ? 'Desmontar' : 'Montar'} (M)</button>` : ''}</h2>
    <div class="cartoes">${MONTARIAS.map(id => cartaoColecao(id, SAVE.montarias.includes(id), SAVE.montaria === id, `caçada “${fonte(id)}”`)).join('')}</div>
    <div class="dica">O pet segue você e dá o bônus o tempo todo. A montaria acelera a viagem fora de combate. Atacar ou ser perseguido desmonta; é preciso ficar ${MOVIMENTO.combateSegundos} s sem lutar e escapar da perseguição para montar de novo.</div>`;
}
function renderHabilidades() {
  const n = heroi.nome;
  return `<h2>Habilidades ${DO(n)}</h2><div class="dica" style="margin-top:0">Ataque básico: clique direito no monstro ou <b>A</b>. Dano por golpe: <b>${EST.danoBasico}</b> · <b>${fmtNumero(EST.ataquesPorSegundo, 2)}</b> ataques/s · intervalo de <b>${fmtNumero(EST.intervaloBasico, 2)} s</b> · alcance de <b>${fmtNumero(EST.alcanceBasico)} m</b>. Andar antes do golpe sair cancela o golpe; depois dele, dá para andar e voltar a atacar (kitar).</div><div class="cartoes">${HAB[n].map((h, i) => { const ok = liberada(i, n);
    return `<div class="cartao${h.sup ? ' sup' : ''}${ok ? '' : ' fechada'}"><span class="ico">${h.ico}</span>
    <div><h4>${h.sup ? 'Suprema · ' : ''}${h.nome}</h4><p>${DESC[n][i]}</p><div class="meta">${h.tecla} · ${ALCANCE_DESC[n][i]} · recarga ${h.cd ? fmtNumero(recargaHabilidade(n, i, h.cd, EST.recarga), 2) + ' s' : 'nenhuma'} · ${CUSTO[n][i] ? CUSTO[n][i] + ' de mana' : 'sem custo'}</div>
    ${ok ? '' : `<div class="abre">Abre no nível ${DESBLOQUEIO[i]} (${ART(n)} ${n} está no ${SAVE.nivel[n].lv})</div>`}</div><span></span></div>`; }).join('')}</div>
    <div class="dica">Habilidade 1 abre no nível ${DESBLOQUEIO[0]} (recarga de 3 s); as seguintes abrem nos níveis ${DESBLOQUEIO[1]}, ${DESBLOQUEIO[2]} e ${DESBLOQUEIO[3]}. No nível ${NIVEL_MESTRIA_MAGIAS}, as magias recebem +10% de dano.
      A cada nível, esta classe ganha +${BASE_HEROI[n].vidaPorNivel} de vida, +${BASE_HEROI[n].manaPorNivel} de mana, +${fmtNumero(BASE_HEROI[n].danoPorNivel, 2)} de poder de ataque e +${fmtNumero(BASE_HEROI[n].defesaPorNivel, 2)} de armadura. A proteção depende do nível do atacante e dos equipamentos. O poder de ataque aumenta o dano dos básicos e das habilidades. A mana volta sozinha (${fmtNumero(EST.regen)} por segundo agora). Poções: tecla 5 (vida) e 6 (mana).</div>`;
}
function renderCacadas() {
  return `<h2>Caçadas</h2><div class="cartoes">${CACADAS.map(c => {
    const feita = SAVE.cacadas[c.id], pr = Math.min(c.meta, c.prog()), ok = pr >= c.meta;
    const premios = c.premio.map(([id0, q]) => { const id = premioId(id0);
      return `<span title="${ITENS[id].nome}${id0[0] === '@' ? ' (peça ' + DO(heroi.nome) + ')' : ''}">${ic(ITENS[id].ic)}</span>${q > 1 ? '×' + q : ''}`; }).join(' ') + ` · ${ic('SM_Item_Coins_01')}${c.ouro}`;
    return `<div class="cartao${feita ? ' feito' : ok ? ' sup' : ''}"><span class="ico" style="background:none">${ic('SM_Icon_Scroll_01')}</span>
      <div><h4>${c.nome}</h4><p>${c.desc}</p><div class="progresso"><i style="width:${pr / c.meta * 100}%"></i></div>
      <div class="premios">${pr} / ${c.meta} · ${premios}</div></div>
      ${feita ? '<span class="meta">Resgatada</span>' : `<button class="prim" data-cacada="${c.id}" ${ok ? '' : 'disabled'}>Resgatar</button>`}</div>`;
  }).join('')}</div><div class="dica">Quando o prêmio é uma peça de equipamento, ela vem para o herói que resgatar a caçada.</div>`;
}
function renderPerfil() {
  const n = heroi.nome, nv = SAVE.nivel[n], e = EST, ab = SAVE.stats.abatidos;
  return `<div class="perfil-topo"><div class="ret">${ic('Retrato_' + n)}</div><div><h2 style="margin:0">${n}</h2>
    <div class="tipo" style="color:#a9a18e">Nível ${nv.lv} · ${nv.xp} / ${precisa(nv.lv)} XP · faltam ${precisa(nv.lv) - nv.xp} para o nível ${nv.lv + 1}</div><div class="progresso"><i style="width:${nv.xp / precisa(nv.lv) * 100}%"></i></div>
    <div class="prox-habs">${HAB[n].map((h, i) => `<span class="${liberada(i, n) ? 'ok' : ''}">${h.nome} · nível ${DESBLOQUEIO[i]}</span>`).join('')}</div>
    <div class="tipo" style="color:#8f8877">Bônus de nível: +${BASE_HEROI[n].vidaPorNivel * (nv.lv - 1)} de vida · +${BASE_HEROI[n].manaPorNivel * (nv.lv - 1)} de mana · +${fmtNumero(BASE_HEROI[n].danoPorNivel * (nv.lv - 1), 2)} de poder de ataque · +${fmtNumero(BASE_HEROI[n].defesaPorNivel * (nv.lv - 1), 2)} de armadura</div></div></div>
    <div class="stats"><div>Vida máxima <b>${fmtNumero(e.vidaMax)}</b></div><div>Mana máxima <b>${fmtNumero(e.manaMax)}</b></div><div>Poder de ataque <b>${fmtNumero(e.danoBase, 2)}</b></div>
    <div>Bônus de dano <b>${e.danoBonus >= 0 ? '+' : ''}${fmtNumero(e.danoBonus)}%</b></div><div>Dano do básico <b>${e.danoBasico}</b></div><div>Crítico do básico <b>${e.danoBasicoCritico}</b></div>
    <div>Cadência base <b>${fmtNumero(e.ataquesBase, 2)} ataques/s</b></div><div>Velocidade de ataque adicional <b>+${fmtNumero(e.velAtq)}%</b></div><div>Cadência atual <b>${fmtNumero(e.ataquesPorSegundo, 2)} ataques/s</b></div>
    <div>Intervalo entre ataques <b>${fmtNumero(e.intervaloBasico, 2)} s</b></div><div>Alcance básico <b>${fmtNumero(e.alcanceBasico)} m</b></div><div>DPS básico médio <b>${fmtNumero(e.dpsBasico, 2)}</b></div>
    <div>Armadura base <b>${fmtNumero(e.armaduraBase, 2)}</b></div><div>Armadura dos itens e bônus <b>${fmtNumero(e.armaduraEquip, 2)}</b></div><div>Armadura total <b>${fmtNumero(e.armadura, 2)}</b></div>
    <div>Redução contra nível ${nv.lv} <b>${fmtNumero(e.defesa, 2)}%</b></div><div>Corrida fora de combate <b>${fmtNumero(velocidadeHeroi(e), 2)} m/s</b></div><div>Corrida em combate <b>${fmtNumero(velocidadeHeroi(e, {combate:true}), 2)} m/s</b></div>
    <div>Redução de recarga <b>${fmtNumero(e.recarga)}%</b></div><div>Chance de crítico <b>${fmtNumero(e.critico)}%</b></div><div>Dano crítico <b>${fmtNumero(e.danoCritico)}%</b></div><div>Mana por segundo <b>${fmtNumero(e.regen)}</b></div>
    <div>Pet <b>${SAVE.pet ? ITENS[SAVE.pet].nome : '—'}</b></div><div>Montaria <b>${SAVE.montaria ? ITENS[SAVE.montaria].nome : '—'}</b></div>
    <div>Abatidos com ${n} <b>${ab[n]}</b></div><div>Abatidos no total <b>${totalAbatidos()}</b></div><div>Esqueletos abatidos <b>${SAVE.stats.tipos.Esqueleto || 0}</b></div><div>Supremas usadas <b>${SAVE.stats.supremas}</b></div></div>
    <h2>Heróis</h2><div class="herois3">${HEROIS.map(h => `<button data-heroi="${h}" class="${h === n ? 'on' : ''}">${ic('Retrato_' + h)}<b>${h}</b><span class="tipo">Nível ${SAVE.nivel[h].lv}</span></button>`).join('')}</div>
    <div class="dica">DPS é a média do básico contínuo antes da armadura do alvo. A mesma armadura protege menos contra atacantes de nível maior; equipamentos possuem nível próprio e não crescem com o herói. O movimento a pé recebe no máximo +15%, com teto de ${fmtNumero(MOVIMENTO.combateMax)} m/s durante o combate. Correr abre distância aos poucos; parar para atacar permite ao monstro se aproximar. Velocidade de ataque acelera o básico; redução de recarga afeta as habilidades.</div>
    <h2>Status base por classe (nível 1, sem equipamentos)</h2><div class="stats">${HEROIS.map(h => { const b = BASE_HEROI[h], s = calcularAtributos(h, 1); return `<div>${h}<b>Vida ${b.vida} · Mana ${b.mana} · Armadura ${fmtNumero(b.defesa)}</b><small>Poder ${b.danoBase} · básico ${s.danoBasico} · ${fmtNumero(s.ataquesPorSegundo, 2)} ataques/s · ${fmtNumero(s.alcanceBasico)} m</small><small>Por nível: +${b.vidaPorNivel} vida · +${b.manaPorNivel} mana · +${fmtNumero(b.danoPorNivel, 2)} poder · +${fmtNumero(b.defesaPorNivel, 2)} armadura</small></div>`; }).join('')}</div>
    <div class="dica" style="margin-top:14px"><button data-acao="zerar">Apagar progresso</button></div>`;
}
function resumoVenda() {
  const cats = CATS_SAQUE.filter(k => SAVE.auto.saque[k] === 'vender'), nome = k => k === 'consumivel' ? 'poções' : k === 'material' ? 'materiais' : RAR[k].nome.toLowerCase();
  const lista = [...cats.map(nome), ...(SAVE.auto.saque.outros === 'vender' ? ['peças de outros heróis'] : [])], txt = lista.length > 1 ? lista.slice(0, -1).join(', ') + ' e ' + lista[lista.length - 1] : lista[0];
  return `<div class="venda-resumo">${lista.length ? `Venda automática: <b>${txt}</b>` : 'Venda automática desligada'} · <button data-ir="auto">ajustar</button></div>`;
}
function renderAuto() {
  const n = heroi.nome, R = SAVE.auto, cfg = R.habs[n];
  const opcoes = v => Array.from({length:8}, (_, i) => `<option value="${i + 1}" ${v === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('');
  const opcoesPct = v => [30, 40, 50, 60, 70, 80, 90].map(x => `<option value="${x}" ${v === x ? 'selected' : ''}>${x}%</option>`).join('');
  const habs = HAB[n].map((h, i) => {
    const r = REGRAS_HAB[n][i], c = cfg[i], fech = liberada(i, n) ? '' : ' fechada', abre = fech ? `<div class="abre">Abre no nível ${DESBLOQUEIO[i]}: até lá o automático não usa</div>` : '';
    if (!r) return `<div class="cartao regra${c.on ? '' : ' off'}${fech}"><span class="ico">${h.ico}</span><div><h4>${h.nome} · habilidade Q</h4><p>Usa a habilidade quando está pronta, entre os ataques básicos. Recarga atual: ${fmtNumero(recargaHabilidade(n, 0, h.cd, EST.recarga), 2)} s.</p>${abre}</div><label class="liga"><input type="checkbox" data-regra="on" data-i="${i}" ${c.on ? 'checked' : ''}> Usar</label></div>`;
    if (r.pct) return `<div class="cartao regra${h.sup ? ' sup' : ''}${c.on ? '' : ' off'}${fech}"><span class="ico">${h.ico}</span><div><h4>${h.nome}</h4>
      <p>Usa ${r.onde} <select data-regra="min" data-i="${i}" aria-label="Vida para usar ${h.nome}">${opcoesPct(c.min)}</select>.</p>${abre}</div>
      <label class="liga"><input type="checkbox" data-regra="on" data-i="${i}" ${c.on ? 'checked' : ''}> Usar</label></div>`;
    return `<div class="cartao regra${h.sup ? ' sup' : ''}${c.on ? '' : ' off'}${fech}"><span class="ico">${h.ico}</span><div><h4>${h.sup ? 'Suprema · ' : ''}${h.nome}</h4>
      <p>Usa com <select data-regra="min" data-i="${i}" aria-label="Mínimo de monstros para ${h.nome}">${opcoes(c.min)}</select> monstro${c.min > 1 ? 's' : ''} ou mais ${r.onde}.</p>${abre}</div>
      <label class="liga"><input type="checkbox" data-regra="on" data-i="${i}" ${c.on ? 'checked' : ''}> Usar</label></div>`;
  }).join('');
  const SQ = R.saque, OPC = [['guardar', 'Guardar'], ['vender', 'Vender'], ['excluir', 'Excluir']];
  const valor = k => k === 'consumivel' ? 'poção 6 · elixir 90 ouro' : k === 'material' ? 'osso 3 · vela 4 · ectoplasma 30 ouro' : `vale ${PRECO_RAR[k]} ouro`;
  const linha = (k, rot, cor) => `<div class="saque-linha" style="--rc:${cor || '#cfc5ad'}"><b>${rot}</b><div class="seg" role="radiogroup" aria-label="${rot}">${OPC.map(([v, t]) =>
    `<label class="${SQ[k] === v ? 'on ' + v : ''}"><input type="radio" name="sq_${k}" value="${v}" data-saque="${k}" ${SQ[k] === v ? 'checked' : ''}>${t}</label>`).join('')}</div><small>${valor(k)}</small></div>`;
  const fora = SAVE.mochila.filter(x => x && !lootPermitido(x.id)).length;
  const avender = SAVE.mochila.filter(x => x && destinoSaque(x.id) === 'vender'), qv = avender.reduce((a, x) => a + (x.n || 1), 0), ov = avender.reduce((a, x) => a + preco(x.id) * (x.n || 1), 0);
  const vd = SAVE.stats.vendas;
  return `<h2>Automático</h2><div class="dica" style="margin-top:0">Regras do modo automático (tecla T). As habilidades são do herói atual: troque de herói para ajustar os outros.</div>
    <h3 class="sub">Poções</h3><div class="pocoes-cfg">
      <label><span>Poção de vida com a vida abaixo de <b id="vPocaoVida">${R.pocaoVida}%</b></span><input type="range" min="0" max="90" step="5" value="${R.pocaoVida}" data-cfg="pocaoVida" aria-label="Vida para tomar poção"></label>
      <label><span>Poção de mana com a mana abaixo de <b id="vPocaoMana">${R.pocaoMana}%</b></span><input type="range" min="0" max="90" step="5" value="${R.pocaoMana}" data-cfg="pocaoMana" aria-label="Mana para tomar poção"></label>
      <label class="liga"><input type="checkbox" data-cfg="pocaoManual" ${R.pocaoManual ? 'checked' : ''}> Tomar poção sozinho também no modo manual</label>
      <small>0% = nunca toma</small></div>
    <h3 class="sub">Ataque básico</h3><div class="dica">O herói usa o básico sempre que pode: ${EST.danoBasico} de dano por golpe, ${fmtNumero(EST.ataquesPorSegundo, 2)} ataques/s e ${fmtNumero(EST.alcanceBasico)} m de alcance. A habilidade Q tem sua própria recarga e pode ser desligada abaixo.</div>
    <h3 class="sub">Habilidades ${DO(n)}</h3><div class="cartoes">${habs}</div>
    <h3 class="sub">Saque e venda automática</h3><div class="saque">${linha('consumivel', 'Poções e elixires')}${linha('material', 'Materiais')}${['comum', 'incomum', 'raro', 'epico', 'lendario', 'conjunto'].map(k => linha(k, RAR[k].nome, RAR[k].cor)).join('')}
      <div class="saque-linha" style="--rc:#cfc5ad"><b>De outros heróis</b><div class="seg" role="radiogroup" aria-label="Equipamento de outros heróis">${[['raridade', 'Pela raridade'], ['vender', 'Vender'], ['excluir', 'Excluir']].map(([v, t]) =>
        `<label class="${SQ.outros === v ? 'on ' + v : ''}"><input type="radio" name="sq_outros" value="${v}" data-saque="outros" ${SQ.outros === v ? 'checked' : ''}>${t}</label>`).join('')}</div><small>peças que ${ART(n)} ${n} não pode usar</small></div></div>
    <div class="dica"><b>Vender:</b> o item cai e, quando o herói pega, vira ouro na hora (não ocupa a mochila). <b>Excluir:</b> o item nem cai.
      <b>De outros heróis:</b> arma, cabeça, peito, mão secundária, pernas e pés são de uma classe só; em <b>Pela raridade</b> essas peças seguem as linhas de cima.
      Materiais são os ossos, as velas e o ectoplasma que algumas caçadas pedem.</div>
    <div class="acoes-auto"><button data-acao="venderMochila" ${qv ? '' : 'disabled'}>Vender da mochila o que está em Vender (${qv}${qv ? ' · ' + ov + ' ouro' : ''})</button>
      <button data-acao="limparMochila" ${fora ? '' : 'disabled'}>Excluir da mochila o que está em Excluir (${fora})</button></div>
    <div class="dica">Vendidos até agora: <b>${vd.n}</b> ${vd.n === 1 ? 'item' : 'itens'} · <b>${vd.ouro}</b> ouro</div>`;
}
$('#invCorpo').addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.cfg === 'pocaoVida' || t.dataset.cfg === 'pocaoMana') { SAVE.auto[t.dataset.cfg] = +t.value; $(t.dataset.cfg === 'pocaoVida' ? '#vPocaoVida' : '#vPocaoMana').textContent = t.value + '%'; salvar(); }
});
$('#invCorpo').addEventListener('change', e => {
  const t = e.target, R = SAVE.auto;
  if (t.dataset.cfg === 'pocaoManual') R.pocaoManual = t.checked;
  else if (t.dataset.regra) { const c = R.habs[heroi.nome][+t.dataset.i]; if (t.dataset.regra === 'on') c.on = t.checked; else c.min = +t.value; }
  else if (t.dataset.saque) R.saque[t.dataset.saque] = t.value;
  else return;
  salvar(); renderInv();
});
$('#invCorpo').addEventListener('pointerdown', () => { toqueInv = performance.now(); });
function renderInv() {
  for (const b of document.querySelectorAll('#abas [data-aba]')) b.setAttribute('aria-selected', b.dataset.aba === abaAtual);
  const f = {mochila:renderMochila, montaria:renderMontaria, habilidades:renderHabilidades, cacadas:renderCacadas, perfil:renderPerfil, auto:renderAuto}[abaAtual];
  $('#invCorpo').innerHTML = f();
}
$('#abas').addEventListener('click', e => { const b = e.target.closest('[data-aba]'); if (b) { abaAtual = b.dataset.aba; selInv = null; renderInv(); } });
$('#invFechar').addEventListener('click', fecharInv);
$('#inv').addEventListener('click', e => { if (e.target.id === 'inv') fecharInv(); });
$('#bolsaBtn').addEventListener('click', () => invAberto() ? fecharInv() : abrirInv('mochila'));
$('#montarBtn').addEventListener('click', () => { montar(); canvas.focus(); });
$('#invCorpo').addEventListener('click', e => {
  const sl = e.target.closest('.slot[data-f]');
  if (sl) {
    const k = sl.dataset.f === 'm' ? +sl.dataset.k : sl.dataset.k; selInv = sl.classList.contains('cheio') ? {f:sl.dataset.f, k} : null;
    for (const x of document.querySelectorAll('#invCorpo .slot.sel')) x.classList.remove('sel');
    if (selInv) sl.classList.add('sel');
    const box = $('#detalheBox'); if (box) box.innerHTML = htmlDetalhe(); return;
  }
  const a = e.target.closest('[data-acao]');
  if (a) {
    const ac = a.dataset.acao;
    if (ac === 'equipar' && selInv) { if (equiparDe(selInv.k)) selInv = null; }
    else if (ac === 'usar' && selInv) { usarDe(selInv.k); if (!SAVE.mochila[selInv.k]) selInv = null; }
    else if (ac === 'reparar' && selInv) { repararItemSelecionado(); }
    else if (ac === 'tirar' && selInv) { if (desequipar(selInv.k)) selInv = null; }
    else if (ac === 'excluir' && selInv) {
      const s = SAVE.mochila[selInv.k];
      if (s && !a.dataset.certeza) { a.dataset.certeza = 1; a.textContent = 'Clique de novo para excluir'; return; }
      if (s) { mensagem(`Excluído: ${ITENS[s.id].nome}`, 1.4); SAVE.mochila[selInv.k] = null; selInv = null; salvar(); }
    }
    else if (ac === 'vender' && selInv) {
      const sl = SAVE.mochila[selInv.k];
      if (sl && ['epico', 'lendario'].includes(ITENS[sl.id].rar) && !a.dataset.certeza) { a.dataset.certeza = 1; a.textContent = 'Clique de novo para vender'; return; }
      if (sl) { const v = vender(sl.id, sl.n || 1); mensagem(`Vendido: ${ITENS[sl.id].nome} por ${v} ouro`, 1.4); SAVE.mochila[selInv.k] = null; selInv = null; salvar(); }
    }
    else if (ac === 'venderMochila') {
      let n = 0, v = 0;
      SAVE.mochila = SAVE.mochila.map(x => { if (x && destinoSaque(x.id) === 'vender') { n += x.n || 1; v += vender(x.id, x.n || 1); return null; } return x; });
      selInv = null; salvar(); if (n) mensagem(`Vendido: ${n} ${n > 1 ? 'itens' : 'item'} por ${v} ouro`, 1.8);
    }
    else if (ac === 'limparMochila') {
      const fora = SAVE.mochila.filter(x => x && !lootPermitido(x.id)).length;
      if (!a.dataset.certeza) { a.dataset.certeza = 1; a.textContent = `Clique de novo para excluir ${fora} ${fora > 1 ? 'itens' : 'item'}`; return; }
      SAVE.mochila = SAVE.mochila.map(x => x && !lootPermitido(x.id) ? null : x); selInv = null; salvar(); mensagem(`${fora} ${fora > 1 ? 'itens excluídos' : 'item excluído'}`, 1.6);
    }
    else if (ac === 'montar') montar();
    else if (ac === 'zerar') { if (a.dataset.certeza) { SAVE = saveNovo(); gravar(); recalcular(); H.vida = H.vidaMax; H.mana = H.manaMax; } else { a.dataset.certeza = 1; a.textContent = 'Clique de novo para apagar tudo'; return; } }
    renderInv(); return;
  }
  const col = e.target.closest('[data-col]');
  if (col) { const id = col.dataset.col, on = col.dataset.on === '1', t = ITENS[id].tipo;
    if (t === 'pet') SAVE.pet = on ? id : null; else { if (montado) montar(false); SAVE.montaria = on ? id : null; }
    recalcular(); salvar(); renderInv(); return; }
  const ir = e.target.closest('[data-ir]');
  if (ir) { abaAtual = ir.dataset.ir; selInv = null; renderInv(); return; }
  const ca = e.target.closest('[data-cacada]');
  if (ca) { const c = CACADAS.find(x => x.id === ca.dataset.cacada);
    if (c && !SAVE.cacadas[c.id] && c.prog() >= c.meta) {
      const livres = SAVE.mochila.filter(x => !x).length, precisaVaga = c.premio.filter(([id]) => !['pet', 'montaria'].includes(ITENS[premioId(id)].tipo)).length;
      if (livres < precisaVaga) { avisoInv('Libere espaço na mochila primeiro.'); return; }
      if (c.gasta) gastar(...c.gasta);
      for (const [id, q] of c.premio) pegar(premioId(id), q);
      SAVE.ouro += c.ouro; SAVE.cacadas[c.id] = 1; salvar(true); hudNivel(); mensagem(`Caçada concluída: ${c.nome}`, 1.8); faiscasOuro(H.pos, 30, .8);
    }
    renderInv(); return; }
  const hb = e.target.closest('[data-heroi]');
  if (hb) { trocar(hb.dataset.heroi).then(() => { if (invAberto()) renderInv(); }); renderInv(); }
});
$('#invCorpo').addEventListener('dblclick', e => {
  const sl = e.target.closest('.slot[data-f].cheio'); if (!sl) return;
  if (sl.dataset.f === 'm') { const i = +sl.dataset.k; const it = ITENS[SAVE.mochila[i].id]; if (it.tipo === 'consumivel') usarDe(i); else equiparDe(i); }
  else desequipar(sl.dataset.k);
  selInv = null; renderInv();
});
let arrasto = null;
$('#invCorpo').addEventListener('dragstart', e => { const sl = e.target.closest('.slot[data-f].cheio'); if (!sl) return; arrasto = {f:sl.dataset.f, k:sl.dataset.f === 'm' ? +sl.dataset.k : sl.dataset.k};
  e.dataTransfer.setData('text/plain', 'item'); e.dataTransfer.effectAllowed = 'move'; });
$('#invCorpo').addEventListener('dragover', e => { const sl = e.target.closest('.slot[data-f]'); if (sl && arrasto) { e.preventDefault(); sl.classList.add('alvo'); } });
$('#invCorpo').addEventListener('dragleave', e => { const sl = e.target.closest('.slot[data-f]'); if (sl) sl.classList.remove('alvo'); });
$('#invCorpo').addEventListener('drop', e => {
  e.preventDefault(); const sl = e.target.closest('.slot[data-f]'); if (!sl || !arrasto) return;
  const de = arrasto; arrasto = null;
  const para = {f:sl.dataset.f, k:sl.dataset.f === 'm' ? +sl.dataset.k : sl.dataset.k};
  let ok = true;
  if (de.f === 'm' && para.f === 'm') {
    const a = SAVE.mochila[de.k], b = SAVE.mochila[para.k];
    if (b && a && a.id === b.id && (ITENS[a.id].pilha || 1) > 1) { const k = Math.min(a.n, ITENS[a.id].pilha - b.n); b.n += k; a.n -= k; if (!a.n) SAVE.mochila[de.k] = null; }
    else { SAVE.mochila[de.k] = b; SAVE.mochila[para.k] = a; }
    salvar();
  } else if (de.f === 'm' && para.f === 'e') ok = equiparDe(de.k, para.k);
  else if (de.f === 'e' && para.f === 'm') { const b = SAVE.mochila[para.k]; if (!b) ok = desequipar(de.k, para.k); else if (SLOT_TIPO[de.k] === ITENS[b.id].tipo && podeUsar(b.id)) { ok = equiparDe(para.k, de.k); } else ok = false; }
  else if (de.f === 'e' && para.f === 'e') { const eq = SAVE.equip[heroi.nome]; if (SLOT_TIPO[de.k] === SLOT_TIPO[para.k]) { [eq[de.k], eq[para.k]] = [eq[para.k], eq[de.k]]; salvar(); } else ok = false; }
  selInv = null; renderInv();
  if (!ok) { const alvo = document.querySelector(`.slot[data-f="${para.f}"][data-k="${para.k}"]`); alvo?.classList.add('nao'); }
});
$('#invCorpo').addEventListener('dragend', () => { arrasto = null; });

// ---------------------------------------------------------------- caçada em dupla (online)
// Quem cria a sala é o anfitrião: escolhe o mapa, comanda os monstros e manda uma foto deles algumas vezes por segundo.
// Quem entra pelo convite vê os mesmos mortos (bonecos) e manda para o anfitrião o dano que causa.
// Cada um manda a posição do próprio herói; os heróis dos outros aparecem com o nome e a vida em cima.
const REDE_LOCAL = new URLSearchParams(location.search).get('rede') === 'local'; // teste entre abas, sem servidor
const EU = (() => {
  let id = null, nome = null;
  try { id = sessionStorage.getItem('rupterya-id'); } catch (e) {}
  if (!id) { id = (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/-/g, '').slice(0, 16); try { sessionStorage.setItem('rupterya-id', id); } catch (e) {} }
  try { nome = localStorage.getItem('rupterya-nome'); } catch (e) {}
  return {id, nome:nome || 'Caçador ' + Math.floor(1000 + Math.random() * 9000)};
})();
const ONLINE = {rede:null, estado:'desligado', ligando:null, sala:null, codigo:null, papel:null, membros:[], lobby:[], viuAnfitriao:false, esperaAnfitriao:0, semAnfitriao:0,
  proxH:0, proxE:0, proxD:0, dano:[], emp:[], lento:[], atord:[], prov:[], ven:[], raios:[], convite:null, conviteAte:0, proxLobby:0, lobbySujo:false};
const REMOTOS = new Map();
let proxIdEsq = 1;
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const gerarCodigo = () => Array.from({length:6}, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');
const linkConvite = c => location.origin + location.pathname + '?sala=' + c + (REDE_LOCAL ? '&rede=local' : '');
const metaLobby = () => ({id:EU.id, nome:EU.nome, heroi:heroi?.nome || 'Mago', nivel:heroi ? SAVE.nivel[heroi.nome].lv : 1, sala:ONLINE.codigo});
function enviarSala(m) { ONLINE.sala?.enviar(m); }
function estadoRede(e) {
  ONLINE.estado = e;
  const el = $('#redeEstado'); el.textContent = {desligado:'Desconectado', conectando:'Conectando…', ok:'Online', erro:'Sem conexão com o servidor'}[e];
  el.className = e === 'ok' ? 'ok' : e === 'erro' ? 'erro' : '';
}
function ligarRede() {
  if (ONLINE.rede) return Promise.resolve(true);
  if (ONLINE.ligando) return ONLINE.ligando;
  estadoRede('conectando');
  ONLINE.ligando = (async () => {
    try {
      const [mod, cfg] = await Promise.all([REDE_LOCAL ? import('./online/local.js') : import('./online/supabase.js'), import('./online/config.js')]);
      ONLINE.rede = await mod.conectar(cfg.SUPABASE, metaLobby(), eventoRede);
      estadoRede('ok'); return true;
    } catch (e) { console.warn('rede:', e); estadoRede('erro'); return false; }
    finally { ONLINE.ligando = null; }
  })();
  return ONLINE.ligando;
}
function avisarLobby() { ONLINE.lobbySujo = true; }
function eventoRede(tipo, d) {
  if (tipo === 'lobby') { ONLINE.lobby = d.filter(p => p && p.id !== EU.id); renderGrupo(); }
  else if (tipo === 'convite') mostrarConvite(d);
  else if (tipo === 'resposta') { if (d.recusou) mensagem(`${d.nome} não pode agora`, 2); }
  else if (tipo === 'membros') atualizarMembros(d);
  else if (tipo === 'msg') receber(d);
  else if (tipo === 'conexao') estadoRede(d === 'ok' ? 'ok' : 'erro');
}
function receber(m) {
  if (!m || !ONLINE.sala) return;
  if (m.t === 'h') heroiRemoto(m);
  else if (m.t === 'a') efeitoRemoto(m);
  else if (m.t === 'b') basicoRemoto(m);
  else if (m.t === 'e' && ONLINE.papel === 'convidado') aplicarFoto(m);
  else if (m.t === 'd' && ONLINE.papel === 'anfitriao') danoRemoto(m);
  else if (m.t === 'f' && m.para === EU.id) ferir(m.n, null, m.nivel ?? 1);
  else if (m.t === 'c' && m.para === EU.id) curar(m.n, m.r || 0); // cura da druida da dupla
  else if (m.t === 'x') {
    if (ONLINE.papel === 'convidado' && ONLINE.membros.some(k => k.id === m.i && k.anfitriao)) { sairDaSala(false); mensagem('Quem criou a sala saiu: de volta à caçada sozinho', 2.6); }
    else removerRemoto(m.i, true);
  }
}
// ---- sala
async function criarSala(copiar = true) {
  if (ONLINE.sala && ONLINE.papel === 'anfitriao') { if (copiar) copiarConvite(); return true; }
  const ok = await entrarNaSala(gerarCodigo(), 'anfitriao');
  if (ok && copiar) copiarConvite();
  return ok;
}
async function entrarNaSala(codigo, papel) {
  codigo = String(codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  if (codigo.length < 4) { mensagem('Código de sala inválido', 1.6); return false; }
  if (!await ligarRede()) { mensagem('Sem conexão com o servidor', 2); return false; }
  if (ONLINE.sala) await sairDaSala(false);
  let sala;
  try { sala = await ONLINE.rede.entrarSala(codigo, {id:EU.id, nome:EU.nome, heroi:heroi.nome, mapa:MAPA_ID, anfitriao:papel === 'anfitriao'}); }
  catch (e) { console.warn('sala:', e); mensagem('Não deu para entrar na sala', 2); return false; }
  Object.assign(ONLINE, {sala, codigo, papel, viuAnfitriao:false, proxH:0, proxE:0, dano:[], emp:[], lento:[], atord:[], prov:[], ven:[]});
  if (papel === 'convidado') { limparEsqueletos(); ONLINE.esperaAnfitriao = T + 10; mensagem('Entrando na caçada…', 2); }
  else mensagem('Sala criada: mande o convite', 2.2);
  try { history.replaceState(null, '', '?sala=' + codigo + (REDE_LOCAL ? '&rede=local' : '')); } catch (e) {}
  avisarLobby(); renderGrupo(); $('#grupoBtn').classList.add('on');
  return true;
}
async function sairDaSala(avisar = true) {
  const s = ONLINE.sala, convidado = ONLINE.papel === 'convidado';
  s?.enviar({t:'x', i:EU.id}); // avisa a sala na hora, sem esperar a presença expirar
  Object.assign(ONLINE, {sala:null, codigo:null, papel:null, membros:[], viuAnfitriao:false});
  for (const id of [...REMOTOS.keys()]) removerRemoto(id, false);
  if (convidado) limparEsqueletos();
  if (s) try { await s.sair(); } catch (e) {}
  try { history.replaceState(null, '', location.pathname + (REDE_LOCAL ? '?rede=local' : '')); } catch (e) {}
  avisarLobby(); renderGrupo(); $('#grupoBtn').classList.remove('on');
  if (avisar) mensagem('De volta à caçada sozinho', 1.8);
}
function limparEsqueletos() {
  for (const e of esqs) { scene.remove(e.g); e.mat.dispose(); e.barra.remove(); const origem = e.cova || e.tenda || e.toca; if (origem?.ocupante === e) origem.ocupante = null; }
  esqs.length = 0; renascimentos.length = 0; AUTO.alvo = null; ALVO.fixo = ALVO.ultimo = ALVO.sel = null; limparRaios(); limparTiros(); limparOrdem();
  limparExploracaoAuto();
  for (const t of tocas) { t.ocupante = null; t.livre = 0; }
  for (const m of marcas) m.el.remove(); marcas.length = 0;
  for (const c of covas) { if (c.estado !== 'fechada') fecharCova(c); c.ocupante = null; c.livre = 0; }
  for (const t of tendas) { t.ocupante = null; t.livre = 0; }
}
function copiarConvite() {
  if (!ONLINE.codigo) return;
  const url = linkConvite(ONLINE.codigo);
  const ok = () => mensagem('Convite copiado: mande o link para quem vai caçar junto', 2.6);
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(ok, () => mensagem('Código da sala: ' + ONLINE.codigo, 3));
  else mensagem('Código da sala: ' + ONLINE.codigo, 3);
}
async function convidar(id) {
  const alvo = ONLINE.lobby.find(p => p.id === id); if (!alvo) return;
  if (!ONLINE.sala || ONLINE.papel !== 'anfitriao') { if (ONLINE.papel === 'convidado') { mensagem('Só quem criou a sala pode convidar', 1.8); return; } if (!await criarSala(false)) return; }
  ONLINE.rede.convidar(id, {de:EU.id, nome:EU.nome, heroi:heroi.nome, sala:ONLINE.codigo});
  mensagem(`Convite enviado para ${alvo.nome}`, 1.8);
}
function mostrarConvite(d) {
  if (!d?.sala || (ONLINE.sala && ONLINE.codigo === d.sala)) return;
  ONLINE.convite = d; ONLINE.conviteAte = T + 25;
  $('#conviteTxt').textContent = `${d.nome} (${d.heroi || 'herói'}) te chamou para caçar junto`;
  $('#convite').hidden = false;
}
function fecharConvite() { ONLINE.convite = null; $('#convite').hidden = true; }
function atualizarMembros(lista) {
  ONLINE.membros = lista.filter(Boolean);
  const ids = new Set(ONLINE.membros.map(m => m.id));
  // quem sumiu da lista só sai de vez depois de alguns segundos sem voltar (uma oscilação da conexão não derruba a dupla)
  for (const r of REMOTOS.values()) r.fora = ids.has(r.id) ? 0 : r.fora || T;
  const anf = ONLINE.membros.find(m => m.anfitriao && m.id !== EU.id);
  if (ONLINE.papel === 'convidado') {
    if (anf) { ONLINE.viuAnfitriao = true; ONLINE.semAnfitriao = 0; }
    else if (ONLINE.viuAnfitriao && !ONLINE.semAnfitriao) ONLINE.semAnfitriao = T;
  }
  if (ONLINE.papel === 'anfitriao') ONLINE.proxE = 0; // quem acabou de entrar recebe a foto dos mortos na hora
  renderGrupo();
}
// ---- heróis de quem está na dupla
function heroiRemoto(m) {
  let r = REMOTOS.get(m.i);
  if (!r) {
    const tag = document.createElement('b'); tag.className = 'nomeTag'; tag.innerHTML = '<span></span><i><u></u></i>'; popEl.appendChild(tag);
    r = {id:m.i, nome:m.nm, heroi:null, obj:null, pos:new THREE.Vector3(m.x / 100, 0, m.z / 100), alvoPos:new THREE.Vector3(), rot:m.r / 100, alvoRot:m.r / 100,
      vivo:true, vida:m.vi, vidaMax:m.vm, visto:T, tag, ouro:false, mapa:m.mp};
    REMOTOS.set(m.i, r); mensagem(`${m.nm} entrou na caçada`, 2);
  }
  if (r.heroi !== m.n && HEROIS.includes(m.n)) {
    if (tpl[m.n]) trocarRemoto(r, m.n);
    else carregar([m.n]).then(() => { if (REMOTOS.get(m.i) === r && r.heroi !== m.n && r.querHeroi === m.n) trocarRemoto(r, m.n); }).catch(() => {});
    r.querHeroi = m.n;
  }
  if (r.mapa !== m.mp) { r.mapa = m.mp; r.pos.set(m.x / 100, 0, m.z / 100); renderGrupo(); }
  r.alvoPos.set(m.x / 100, 0, m.z / 100); r.alvoRot = m.r / 100; r.vida = m.vi; r.vidaMax = m.vm; r.visto = T; r.fora = 0;
  if (r.nome !== m.nm) { r.nome = m.nm; renderGrupo(); }
  const vivo = !m.d;
  if (vivo !== r.vivo) {
    r.vivo = vivo; // o estado recebido vale mesmo enquanto o modelo está carregando.
    if (r.obj) { if (!vivo) r.obj.anim.tocar('Die', .08); else { const a = r.obj.anim; a.full = null; a.cima = null; a.setLoco('Idle'); a.alvos(.05); } }
  }
  const ven = !!m.v; if (ven !== !!r.veneno && r.obj && r.heroi === 'Ninja') { r.veneno = ven; laminasVeneno(r.obj, ven); }
  const ouro = !!m.o; if (ouro !== r.ouro && r.obj && r.heroi === 'Monge' && Mo.ouro) { r.ouro = ouro; r.obj.root.traverse(o => { if (o.isMesh && (o.material === Mo.mat || o.material === Mo.ouro)) o.material = ouro ? Mo.ouro : Mo.mat; }); }
}
function trocarRemoto(r, nome) {
  if (r.obj) scene.remove(r.obj.g);
  if (nome === 'Monge') douradoPronto();
  r.heroi = nome; r.ouro = false; r.veneno = false; r.sumiu = 0; r.obj = criar(nome); r.obj.anim = new Anim(r.obj.root, tpl[nome].clips, CAMADAS.has(nome));
  r.obj.g.position.copy(r.pos); r.obj.g.rotation.y = r.rot; r.obj.anim.setLoco('Idle'); r.obj.anim.cortar();
  if (!r.vivo) { r.obj.anim.tocar('Die', .01); r.obj.anim.cortar(); }
}
function removerRemoto(id, avisar) {
  const r = REMOTOS.get(id); if (!r) return;
  if (r.obj) scene.remove(r.obj.g); r.tag.remove(); REMOTOS.delete(id);
  if (avisar) mensagem(`${r.nome} saiu da caçada`, 2);
}
function atualizarRemotos(dt) {
  for (const [id, r] of REMOTOS) {
    if (T - r.visto > 8 || (r.fora && T - r.fora > 6)) { removerRemoto(id, true); continue; }
    if (!r.obj) continue;
    const aqui = r.mapa === MAPA_ID, ver = aqui && !(r.sumiu > T); if (r.obj.g.visible !== ver) r.obj.g.visible = ver; // o ninja da dupla some no chão na suprema
    if (!aqui) continue;
    const ox = r.pos.x, oz = r.pos.z, k = Math.min(1, dt * 10);
    r.pos.x += (r.alvoPos.x - r.pos.x) * k; r.pos.z += (r.alvoPos.z - r.pos.z) * k;
    if (d2(r.pos, r.alvoPos) > 4) r.pos.copy(r.alvoPos);
    const vx = (r.pos.x - ox) / Math.max(dt, 1e-4), vz = (r.pos.z - oz) / Math.max(dt, 1e-4), vel = Math.hypot(vx, vz);
    r.rot += difAng(r.alvoRot, r.rot) * Math.min(1, dt * 12);
    if (r.vivo) {
      const ck = META[r.heroi].clips, corre = vel > 2.4, clip = corre ? 'Run' : 'Walk';
      const sentido = vel > .3 && (Math.sin(r.rot) * vx + Math.cos(r.rot) * vz) / vel < -.3 ? -1 : 1;
      r.obj.anim.setLoco(vel > .3 ? clip : 'Idle', vel > .3 ? sentido * Math.max(.55, vel / ck[clip].speed_mps) : 1);
    }
    r.obj.g.position.copy(r.pos); r.obj.g.rotation.y = r.rot; r.obj.anim.update(dt);
  }
}
// o que cada habilidade de quem está na dupla mostra aqui (só o visual: o dano já foi contado por quem usou)
// golpe básico do parceiro: a animação a partir do golpe e o projétil (só o desenho; o dano vem do anfitrião)
function basicoRemoto(m) {
  const r = REMOTOS.get(m.i); if (!r?.obj || !r.vivo || r.mapa !== MAPA_ID) return;
  const o = r.obj, n = r.heroi, b = BASICO[n], alvo = new THREE.Vector3(m.x / 100, 0, m.z / 100);
  if (d2(alvo, r.pos) > .05) r.rot = r.alvoRot = Math.atan2(alvo.x - r.pos.x, alvo.z - r.pos.z);
  o.g.position.copy(r.pos); o.g.rotation.y = r.rot; o.g.updateMatrixWorld(true);
  const clip = META[n].clips[m.c] ? m.c : b.velho, ev = instanteGolpe(n, clip) ?? 0;
  o.anim.tocar(clip, .05);
  const a = o.anim.a[o.anim.camadas && o.anim.cima === clip ? 'U:' + clip : clip];
  if (a) { a.time = Math.min(ev, Math.max(0, (o.anim.dur[clip] || 1) - .05)); a.timeScale = Number.isFinite(m.v) && m.v > 0 ? Math.max(.1, Math.min(4, m.v)) : 1; }
  if (b.proj) {
    const s = o.sock(b.sock), de = s ? s.getWorldPosition(new THREE.Vector3()) : r.pos.clone().setY(1.3);
    let e = null, md = 1.4; for (const k of esqs) { if (k.morto) continue; const dd = d2(k.g.position, alvo); if (dd < md) { md = dd; e = k; } }
    novoTiro(b.proj, de, e, 0, b.vel, true, n, alvo); if (b.proj === 'bala') flash(de);
  } else golpeVisual(n, r.pos, r.rot, alvo, m.k || 0);
}
function efeitoRemoto(m) {
  const r = REMOTOS.get(m.i); if (!r?.obj || !r.vivo || r.mapa !== MAPA_ID) return;
  const o = r.obj, ck = META[r.heroi].clips, alvo = new THREE.Vector3(m.x / 100, 0, m.z / 100);
  const ainda = () => REMOTOS.get(m.i) === r && r.obj === o && r.vivo;
  const dx = alvo.x - r.pos.x, dz = alvo.z - r.pos.z; if (dx * dx + dz * dz > .04 && !(r.heroi === 'Monge' && m.k === 3)) r.rot = r.alvoRot = Math.atan2(dx, dz);
  o.g.position.copy(r.pos); o.g.rotation.y = r.rot; o.g.updateMatrixWorld(true);
  const mao = lado => o.sock(lado > 0 ? 'PalmL' : 'PalmR').getWorldPosition(new THREE.Vector3());
  if (r.heroi === 'Mago') {
    if (m.k === 0) { o.anim.tocar('Cast'); agendar(ck.Cast.release_s, () => { if (!ainda()) return; const a = o.sock('OrbSocket').getWorldPosition(new THREE.Vector3()), b = new THREE.Vector3(alvo.x, .55, alvo.z); bolas.push({a, b, t0:T, t1:T + a.distanceTo(b) / 13, forte:!!m.f, visual:true}); }); }
    else if (m.k === 1) { o.anim.tocar('CastArea'); agendar(ck.CastArea.impact_s, () => { if (ainda()) geloVisual(r.pos.clone().addScaledVector(frente(r.rot), .5)); }); }
    else if (m.k === 2) { o.anim.tocar('CastBuff'); agendar(ck.CastBuff.buff_s, () => { if (ainda()) buffFX(r.pos, o.sock('OrbSocket').getWorldPosition(new THREE.Vector3())); }); }
    else { o.anim.tocar('CastUltimate', .08); FX.circulo(alvo, 5.6, 'fogo', ck.CastUltimate.impact_s + 3.6, .3, 1.1);
      agendar(ck.CastUltimate.impact_s, () => { for (let k = 0; k < 18; k++) agendar(.15 + k * .15, () => meteoroVisual(alvo)); }); }
  } else if (r.heroi === 'Cowboy') {
    if (m.k === 0) { o.anim.tocar('Shoot'); const a = o.sock('MuzzleSocket').getWorldPosition(new THREE.Vector3()), b = a.clone().addScaledVector(frente(r.rot), Math.min(15, Math.max(2, d2(alvo, r.pos)))); b.y = a.y * .85; tracer(a, b); flash(a); }
    else if (m.k === 1) o.anim.tocar('Dodge', .06);
    else if (m.k === 2) { o.anim.tocar('Throw', .08); const v = alvo.clone().sub(r.pos); v.y = 0; const d = v.length(); if (d > 10) v.setLength(10); else if (d < 2.5) v.setLength(2.5); const fim = r.pos.clone().add(v);
      agendar(ck.Throw.release_s, () => { if (ainda()) dinamiteVisual(mao(1).add(new THREE.Vector3(0, .1, 0)), fim); }); }
    else o.anim.tocar('DeadEye', .08);
  } else if (r.heroi === 'Guerreiro') {
    if (m.k === 0) { const c = m.c || 0, clip = ['Slash1', 'Slash2', 'Slash3'][c]; o.anim.tocar(clip, .05);
      agendar(ck[clip].hit_s, () => { if (ainda()) arcoEspada(r.pos, r.rot + (c === 2 ? 0 : c ? .5 : -.5), c === 2 ? 2.5 : 2.1, c === 2 ? .5 : .95); }); }
    else if (m.k === 1) { o.anim.tocar('Taunt', .06); agendar(ck.Taunt.roar_s, () => { if (ainda()) rugido(r.pos, ck.Taunt.range_m); }); }
    else if (m.k === 2) { o.anim.tocar('Charge', .05); agendar(ck.Charge.bash_s, () => { if (!ainda()) return; const q = r.pos.clone().addScaledVector(frente(r.rot), 1.1);
      ondaChao(q, 2, .35, '#ffe0a0'); FX.impacto(q.clone().setY(1), 'luz', 1.5, frente(r.rot)); FX.poeira(q, 6, .5); }); }
    else { o.anim.tocar('Spin', .05); ck.Spin.hits_s.forEach(ts => agendar(ts, () => { if (ainda()) arcoEspada(r.pos, Math.random() * 6.28, ck.Spin.range_m + .2, 1.9, '#cfe0ff', 1.05, .28, 9, .72); })); }
  } else if (r.heroi === 'Arqueira') {
    const arco = () => o.sock('ArrowRest').getWorldPosition(new THREE.Vector3());
    const rumo = q => { const d = new THREE.Vector3(alvo.x - q.x, 0, alvo.z - q.z); return d.lengthSq() < .04 ? frente(r.rot) : d.normalize(); };
    const solta = (clip, op, n = 1) => agendar(ck[clip].release_s, () => { if (!ainda()) return; const q = arco(), d = rumo(q);
      for (let k = 0; k < n; k++) dispararFlecha(q.clone(), d.clone().applyAxisAngle(Y, (k - (n - 1) / 2) * 12.5 * Math.PI / 180), {dano:0, visual:true, ...op}); });
    if (m.k === 0) { o.anim.tocar('Shoot'); solta('Shoot', {}); }
    else if (m.k === 1) { o.anim.tocar('Recuo', .04); solta('Recuo', {forte:true}); }
    else if (m.k === 2) { o.anim.tocar('Leque', .05); solta('Leque', {alcance:14}, 5); }
    else { o.anim.tocar('Chuva', .06); const c = noAlcanceDe(r.pos, alvo, 13, 3); marcaChuva(c, ck.Chuva.release_s + 4.2);
      agendar(ck.Chuva.release_s, () => { if (ainda()) flechaAoCeu(arco()); });
      agendar(ck.Chuva.release_s + .75, () => { for (let k = 0; k < 36; k++) agendar(k * .085, () => cairFlecha(c, true)); }); }
  } else if (r.heroi === 'Druida') {
    if (m.k === 0) { o.anim.tocar('Cast'); agendar(ck.Cast.release_s, () => { if (!ainda()) return; const q = o.sock('GemSocket').getWorldPosition(new THREE.Vector3()); q.y = 1.1;
      const d = new THREE.Vector3(alvo.x - q.x, 0, alvo.z - q.z); dispararFlecha(q, d.lengthSq() < .04 ? frente(r.rot) : d.normalize(), {dano:0, vel:17, alcance:13, espinho:true, visual:true}); }); }
    else if (m.k === 1) { o.anim.tocar('Raizes'); const c = noAlcanceDe(r.pos, alvo, 9, 0); agendar(ck.Raizes.impact_s, () => { if (ainda()) raizesVisual(c, 3, 16); }); }
    else if (m.k === 2) { o.anim.tocar('Cura', .06); agendar(ck.Cura.heal_s, () => { if (ainda()) curaVisual(r.pos, false); }); }
    else { o.anim.tocar('Ira', .06); agendar(ck.Ira.burst_s, () => { if (!ainda()) return; const c = r.pos.clone(); curaVisual(c, true); FX.circulo(c, 6, 'natureza', 1.6, .5, 1.1); FX.folhas(c, 10, .6, 1.4);
      [[2, 10], [3.75, 16], [5.5, 22]].forEach(([rd, n], k) => agendar(k * .16, () => espinhosAnel(c, rd, n))); }); }
  } else if (r.heroi === 'Ninja') {
    const pal = m.f ? 'veneno' : 'aco';
    if (m.k === 0) { const c = m.c || 0, clip = ['Stab1', 'Stab2', 'Stab3'][c]; o.anim.tocar(clip, .04);
      agendar(ck[clip].hit_s, () => { if (ainda()) cortesNinja(r.pos, r.rot, c, pal); }); }
    else if (m.k === 1) { o.anim.tocar('Dash', .04); const ev = ck.Dash;
      for (let k = 1; k <= 3; k++) agendar(ev.dash_s[0] + (ev.dash_s[1] - ev.dash_s[0]) * k / 4 + .1, () => { if (ainda()) { fantasma(o, 'Dash', ev.dash_s[0] + (ev.dash_s[1] - ev.dash_s[0]) * k / 4, r.pos, r.rot); rastroSombra(r.pos, frente(r.rot), !!m.f); } });
      agendar(ev.cut_s + .1, () => { if (!ainda()) return; corteAdaga(r.pos, r.rot - .3, 2, .8, pal, 1.15, 1); corteAdaga(r.pos, r.rot + .3, 2, .8, pal, .95, -1); FX.onda(r.pos, 1.8, 'arcano', .35); }); }
    else if (m.k === 2) { o.anim.tocar('Poison', .06); agendar(ck.Poison.coat_s, () => { if (ainda()) venenoFX(o, r.pos); }); }
    else { o.anim.tocar('Vanish', .05); const de = r.pos.clone(), f = new THREE.Vector3(alvo.x - de.x, 0, alvo.z - de.z); if (f.lengthSq() < .04) f.copy(frente(r.rot)); f.normalize();
      const alvos = alvosEmboscada(de, f), sink = ck.Vanish.sink_s, t0 = sink[1] - .1, volta = t0 + (SOMBRA_N - 1) * .13 + ck.Ambush.stab_s + .32;
      for (const e of alvos) FX.circulo(e.g.position, .55 + e.T.raio * .8, 'arcano', volta + .2, 1.8, .7);
      agendar(sink[0], () => { if (ainda()) poca(r.pos, .85, volta - sink[0] + .5); });
      agendar(sink[1] - .02, () => { if (REMOTOS.get(m.i) === r) { r.sumiu = T + volta + .5; fumacaSombra(r.pos, 8, .9); } });
      const conta = new Map();
      if (alvos.length) for (let k = 0; k < SOMBRA_N; k++) { const e = alvos[k % alvos.length], j = conta.get(e) || 0; conta.set(e, j + 1);
        agendar(t0 + k * .13, () => { if (REMOTOS.get(m.i) === r && !e.sumir) sombraAtaca(e, j, de, {veneno:!!m.f, visual:true}); }); }
      agendar(volta, () => { if (REMOTOS.get(m.i) !== r || r.obj !== o) return; r.sumiu = 0; o.g.visible = r.mapa === MAPA_ID; o.anim.tocar('Emerge', .02); o.anim.cortar(); fumacaSombra(r.pos, 10, 1); }); }
  } else {
    if (m.k === 0) { const c = m.c || 0, clip = ['Palm1', 'Palm2', 'Palm3'][c]; o.anim.tocar(clip, .05);
      agendar(ck[clip].hit_s, () => { if (!ainda()) return; const f = frente(r.rot);
        if (c < 2) { palmaFantasma(mao(c === 0 ? -1 : 1), f, r.ouro ? 1.25 : .9, r.ouro ? 2.2 : 1.6, .3); FX.impacto(mao(c === 0 ? -1 : 1).addScaledVector(f, 1.2), 'ouro', .8, f); }
        else { palmaFantasma(mao(-1).add(mao(1)).multiplyScalar(.5), f, 1.6, 2.2, .38); ondaChao(r.pos.clone().addScaledVector(f, 1.3), 1.8, .35); FX.impacto(mao(-1).add(mao(1)).multiplyScalar(.5).addScaledVector(f, 1.6), 'ouro', 1.6, f); } }); }
    else if (m.k === 1) { o.anim.tocar('Flurry', .05); ck.Flurry.hits_s.forEach((ts, k) => { if (k % 2) return; agendar(ts, () => { if (ainda()) palmaFantasma(mao(k % 4 ? 1 : -1), frente(r.rot).applyAxisAngle(Y, rr(-.3, .3)), rr(.5, .7), rr(1.6, 2.3), .22); }); }); }
    else if (m.k === 2) { o.anim.tocar('Leap', .05); agendar(ck.Leap.land_s, () => { const p = r.pos.clone().addScaledVector(frente(r.rot), .45); marcaPalma(p, r.rot, 2.7); ondaChao(p, 3.4, .5); poeiraEm(p, 30); saltoFX(p, !!r.ouro); }); }
    else { o.anim.tocar('Golden', .06); agendar(ck.Golden.burst_s, () => { if (!ainda()) return; pilarOuro(r.pos); ondaChao(r.pos, 5.2, .6); faiscasOuro(r.pos, 50, 1.1); douradoFX(r.pos); }); }
  }
}
// ---- monstros: o anfitrião manda a foto (com o mapa), quem entrou segue
function fotoEsqs() {
  const s = [];
  for (const e of esqs) {
    if (e.morto && e.tm > 1.5) continue;
    const f = (e.estado === 'subindo' ? 1 : 0) | (e.morto ? 2 : 0) | (e.at && !e.at.feito ? 4 : 0) | (e.lentoAte > T ? 8 : 0) | (e.atordoadoAte > T ? 16 : 0)
      | (e.provocadoAte > T ? 32 : 0) | (e.venenoVer > T ? 64 : 0) | (e.conj && !e.conj.feito ? 128 : 0) | (e.retornando ? 256 : 0);
    s.push([e.id, e.cova ? e.cova.id : e.tenda ? e.tenda.id : e.toca ? e.toca.id : -1, Math.round(e.g.position.x * 100), Math.round(e.g.position.z * 100), Math.round(e.rot * 100),
      Math.max(0, Math.round(e.vida)), f, TIPOS.indexOf(e.tipo), e.nivel ?? 0]);
  }
  const z = MALDICOES.map(m => [m.id, Math.round(m.x * 100), Math.round(m.z * 100), Math.round(m.r * 100), Math.round(Math.max(0, m.ativa - T) * 100), Math.round(Math.max(0, m.fim - Math.max(T, m.ativa)) * 100)]);
  return {t:'e', mp:MAPA_ID, s, r:ONLINE.raios.splice(0), z};
}
function aplicarFoto(m) {
  ONLINE.viuAnfitriao = true; ONLINE.semAnfitriao = 0;
  if (VIAGEM.ativa) return;
  if (m.mp && m.mp !== MAPA_ID) { viajar(m.mp, true); return; } // o anfitrião está em outro mapa: vai junto
  const vistos = new Set();
  for (const [id, cv, x, z, r, vida, f, ti, nv] of m.s) {
    vistos.add(id);
    let e = esqs.find(k => k.id === id);
    if (!e) {
      const tipo = TIPOS[ti] || 'Esqueleto';
      if (f & 2 || !tpl[tipo]) continue;
      let saida = null;
      if (f & 1 && tocas.length) { saida = tocas.find(k => k.id === cv) || null; if (saida && saida.ocupante && !saida.ocupante.morto) saida = null; }
      else if (f & 1 && tipo === 'Esqueleto') { saida = covas.find(k => k.id === cv) || null; if (saida && saida.ocupante) saida = null; if (saida && saida.estado !== 'fechada') fecharCova(saida); }
      else if (f & 1) saida = tendas.find(k => k.id === cv) || null;
      e = new Esq(saida, {id, tipo, boneco:true, x:x / 100, z:z / 100, r:r / 100, nivel:nv || undefined}); esqs.push(e);
    }
    e.alvoPos.set(x / 100, 0, z / 100); e.alvoRot = r / 100; e.visto = T; e.retornando = !!(f & 256);
    e.vida = T - e.ultDano > .45 ? vida : Math.min(e.vida, vida);
    if (e.quase && T - e.ultDano > .9) e.quase = false;
    if ((f & 2) && !e.morto) e.morrer();
    if (!(f & 1) && e.estado === 'subindo') e.terminarSubida();
    const atacando = !!(f & 4); if (atacando && !e.atacandoRede && !e.morto && e.estado !== 'subindo' && !e.at) e.atacar(); e.atacandoRede = atacando;
    const conj = !!(f & 128); if (conj && !e.conjRede && !e.morto && e.estado !== 'subindo' && !e.conj && e.T.maldicao) e.conjurar({pos:e.alvoPos.clone().addScaledVector(frente(e.alvoRot), 6)}); e.conjRede = conj;
    if (f & 8) e.lentoAte = Math.max(e.lentoAte, T + .3);
    if (f & 16) e.atordoadoAte = Math.max(e.atordoadoAte, T + .3);
    if (f & 32) e.provocadoAte = Math.max(e.provocadoAte, T + .3);
    if (f & 64) e.venenoVer = Math.max(e.venenoVer, T + .3);
  }
  for (const e of esqs) if (e.boneco && !e.morto && !vistos.has(e.id) && T - e.visto > 1.2) e.sumir = true;
  // raios e círculos do necromante, do jeito que o anfitrião mostra
  for (const [id, x, y, z, dx, dz, al] of m.r || []) if (!RAIOS.some(q => q.id === -id)) criarRaio(new THREE.Vector3(x / 100, y / 100, z / 100), new THREE.Vector3(dx / 1000, 0, dz / 1000).normalize(), 0, al / 10, null, true, -id);
  for (const [id, x, z, r, av, du] of m.z || []) if (!MALDICOES_VISTAS.has(id)) { MALDICOES_VISTAS.add(id); criarMaldicao(x / 100, z / 100, {raio:r / 100}, -id, av / 100, du / 100); }
}
function danoRemoto(m) {
  if (m.mp && m.mp !== MAPA_ID) return;
  const achar = id => esqs.find(k => k.id === id && !k.boneco);
  for (const [id, n, f, cor] of m.l || []) achar(id)?.dano(n, !!(f & 1), !!(f & 2), cor || undefined, !!(f & 4), true, !!(f & 8));
  for (const [id, x, z, f] of m.p || []) achar(id)?.empurrar(new THREE.Vector3(x / 100, 0, z / 100), f / 100);
  for (const [id, sg] of m.s || []) achar(id)?.lentificar(sg);
  for (const [id, sg] of m.a || []) achar(id)?.atordoar(sg);
  for (const [id, sg] of m.v || []) achar(id)?.provocar(m.i || null, sg); // provocado pelo guerreiro de quem entrou
  for (const [id, sg] of m.n || []) { const e = achar(id); if (e) e.venenoVer = Math.max(e.venenoVer, T + sg); } // veneno do ninja de quem entrou (o dano vem dele)
}
// manda o próprio herói, a foto dos mortos (anfitrião) e o dano juntado (quem entrou)
function tickRede() {
  if (ONLINE.rede && ONLINE.lobbySujo && T > ONLINE.proxLobby) { ONLINE.lobbySujo = false; ONLINE.proxLobby = T + 1.5; ONLINE.rede.atualizarEu(metaLobby()); }
  if (ONLINE.convite && T > ONLINE.conviteAte) fecharConvite();
  if (!ONLINE.sala) return;
  if (T >= ONLINE.proxH) {
    ONLINE.proxH = T + .125;
    enviarSala({t:'h', i:EU.id, nm:EU.nome, n:heroi.nome, mp:MAPA_ID, x:Math.round(H.pos.x * 100), z:Math.round(H.pos.z * 100), r:Math.round(H.rot * 100), vi:Math.ceil(H.vida), vm:H.vidaMax, d:H.vivo ? 0 : 1, o:ouroAtivo() ? 1 : 0, v:envenenado() ? 1 : 0});
  }
  if (ONLINE.papel === 'anfitriao' && T >= ONLINE.proxE && !VIAGEM.ativa) { ONLINE.proxE = T + .16; enviarSala(fotoEsqs()); }
  if (ONLINE.papel === 'convidado') {
    if (T >= ONLINE.proxD && (ONLINE.dano.length || ONLINE.emp.length || ONLINE.lento.length || ONLINE.atord.length || ONLINE.prov.length || ONLINE.ven.length)) {
      ONLINE.proxD = T + .1; enviarSala({t:'d', i:EU.id, mp:MAPA_ID, l:ONLINE.dano, p:ONLINE.emp, s:ONLINE.lento, a:ONLINE.atord, v:ONLINE.prov, n:ONLINE.ven});
      ONLINE.dano = []; ONLINE.emp = []; ONLINE.lento = []; ONLINE.atord = []; ONLINE.prov = []; ONLINE.ven = [];
    }
    if (!ONLINE.viuAnfitriao && T > ONLINE.esperaAnfitriao) { sairDaSala(false); mensagem('Ninguém nessa sala: peça um convite novo', 2.6); }
    else if (ONLINE.semAnfitriao && T - ONLINE.semAnfitriao > 8) { sairDaSala(false); mensagem('Quem criou a sala saiu: de volta à caçada sozinho', 2.6); }
  }
}
// ---- janela do grupo
const grupoAberto = () => !$('#grupo').hidden;
function abrirGrupo() {
  $('#grupo').hidden = false; $('#meuNome').value = EU.nome; teclas.clear(); CURSOR.dir = false; fecharMira(); renderGrupo();
  if (!ONLINE.rede) ligarRede().then(renderGrupo);
  setTimeout(() => (ONLINE.sala ? $('#copiarConvite') : $('#criarSala')).focus(), 0);
}
function fecharGrupo() { $('#grupo').hidden = true; canvas.focus(); }
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
function renderGrupo() {
  const outros = ONLINE.membros.filter(m => m.id !== EU.id);
  $('#grupoN').hidden = !outros.length; $('#grupoN').textContent = outros.length + 1;
  if (!grupoAberto()) return;
  $('#naSala').hidden = !ONLINE.sala; $('#foraSala').hidden = !!ONLINE.sala;
  if (ONLINE.sala) {
    $('#salaCodigo').textContent = 'sala ' + ONLINE.codigo;
    const todos = [{id:EU.id, nome:EU.nome, heroi:heroi.nome, anfitriao:ONLINE.papel === 'anfitriao'}, ...outros];
    $('#membros').innerHTML = todos.map(m => { const r = REMOTOS.get(m.id), vida = m.id === EU.id ? H.vida / H.vidaMax : r ? r.vida / r.vidaMax : 1;
      const onde = m.id === EU.id ? MAPA_ID : (r?.mapa || m.mapa);
      return `<li>${ic('Retrato_' + (m.heroi || 'Mago'))}<div><b>${esc(m.nome)}${m.id === EU.id ? ' (você)' : ''}</b><small>${esc(m.heroi || '')}${MAPAS[onde] ? ' · ' + MAPAS[onde].titulo : ''}${m.anfitriao ? ' · criou a sala' : ''}</small><div class="vida"><i style="width:${Math.max(0, Math.min(1, vida)) * 100}%"></i></div></div></li>`; }).join('');
  }
  const lista = ONLINE.lobby.filter(p => !ONLINE.membros.some(m => m.id === p.id));
  $('#online').innerHTML = !ONLINE.rede ? `<li class="vazio">${ONLINE.estado === 'erro' ? 'Sem conexão com o servidor' : 'Conectando…'}</li>`
    : !lista.length ? '<li class="vazio">Ninguém mais online agora</li>'
    : lista.map(p => `<li>${ic('Retrato_' + (p.heroi || 'Mago'))}<div><b>${esc(p.nome)}</b><small>${esc(p.heroi)} · nível ${p.nivel || 1}${p.sala ? ' · numa sala' : ''}</small></div><button data-convidar="${esc(p.id)}">Convidar</button></li>`).join('');
}
$('#grupoBtn').addEventListener('click', abrirGrupo);
$('#grupoFechar').addEventListener('click', fecharGrupo);
$('#grupo').addEventListener('click', e => { if (e.target === $('#grupo')) fecharGrupo(); });
$('#criarSala').addEventListener('click', () => criarSala(true));
$('#copiarConvite').addEventListener('click', copiarConvite);
$('#sairSala').addEventListener('click', () => sairDaSala(true));
$('#entrarCodigo').addEventListener('click', () => entrarNaSala($('#codigoSala').value, 'convidado').then(ok => ok && fecharGrupo()));
$('#codigoSala').addEventListener('keydown', e => { if (e.key === 'Enter') $('#entrarCodigo').click(); });
$('#online').addEventListener('click', e => { const b = e.target.closest('[data-convidar]'); if (b) convidar(b.dataset.convidar); });
$('#meuNome').addEventListener('change', () => {
  EU.nome = $('#meuNome').value.trim().slice(0, 16) || EU.nome; $('#meuNome').value = EU.nome;
  try { localStorage.setItem('rupterya-nome', EU.nome); } catch (e) {}
  ONLINE.sala?.atualizar({nome:EU.nome}); avisarLobby(); renderGrupo();
});
$('#aceitar').addEventListener('click', () => { const c = ONLINE.convite; fecharConvite(); if (c) entrarNaSala(c.sala, 'convidado'); });
$('#recusar').addEventListener('click', () => { const c = ONLINE.convite; fecharConvite(); if (c) ONLINE.rede?.responder(c.de, {de:EU.id, nome:EU.nome, recusou:true}); });
// visual sem dano, para as habilidades de quem está na dupla
function geloVisual(c) {
  const g = new THREE.Group(); g.position.set(c.x, .03, c.z); scene.add(g);
  const anel = new THREE.Mesh(new THREE.TorusGeometry(1, .05, 4, 32).rotateX(Math.PI / 2), brilho('#bfeaff', 1.6)); anel.material.transparent = true; g.add(anel);
  const mg = new THREE.MeshLambertMaterial({color:'#9fdcff', emissive:'#2a6a9a', emissiveIntensity:.8});
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, r = 1.2 + (k % 3) * .55; const s = new THREE.Mesh(new THREE.ConeGeometry(.12, .55, 4), mg); s.position.set(Math.cos(a) * r, .2, Math.sin(a) * r); s.rotation.set(.25 * Math.sin(a), 0, -.25 * Math.cos(a)); g.add(s); }
  fx.push({g, anel, t:0, dur:1.4, tipo:'gelo'}); geloFX(c);
}
function meteoroVisual(alvo) {
  const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 5.2, ponto = new THREE.Vector3(alvo.x + Math.cos(a) * r, .4, alvo.z + Math.sin(a) * r);
  bolas.push({a:ponto.clone().add(new THREE.Vector3(-3.5, 13, -5)), b:ponto, t0:T, t1:T + .5, forte:true, rocha:true, meteoro:true, visual:true});
  alvoMeteoro(ponto, .5);
}
function dinamiteVisual(p0, p1) {
  const g = C.dina.g.clone(); g.visible = true; g.scale.setScalar(1.25); g.position.copy(p0); scene.add(g);
  dinas.push({g, p0, p1:new THREE.Vector3(p1.x, .12, p1.z), t0:T, t1:T + .7, bum:T + 1.15, faisca:g.children[g.children.length - 1], visual:true});
}

// ---------------------------------------------------------------- modo automático (idle)
// O herói caça sozinho: prioriza o básico, usa habilidades quando ajudam, esquiva de golpes avisados,
// pega o saque, toma poção e, se cair, levanta sozinho depois de alguns segundos.
const PERFIL_AUTO = {
  Mago:   {}, Cowboy:{}, Arqueira:{}, Druida:{},
  Monge:  {longe:1.25},
  Guerreiro:{longe:1.3},
  Ninja:   {longe:1.2},
};
const AUTO = {on:false, alvo:null, proxAlvo:0, proxDir:0, dir:new THREE.Vector3(0, 0, -1), proxPocao:0, recuo:0, reviver:0,
  ref:new THREE.Vector3(), proxChecar:0, desvio:0, lado:1, sonda:new THREE.Vector3(), quer:new THREE.Vector3(), esquiva:new THREE.Vector3(),
  exploracao:null, proxExplorar:0, exploracaoEvitadas:new Map()};
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const vivosAuto = () => esqs.filter(e => !e.morto && !e.retornando && e.estado !== 'subindo' && !e.quase);
const prontaAuto = i => { const n = heroi.nome; return liberada(i, n) && (semRecarga || T >= pronto[n][i]) && (semRecarga || H.mana >= CUSTO[n][i]); };
const temItem = id => SAVE.mochila.some(s => s && s.id === id);
function limparExploracaoAuto() {
  AUTO.exploracao = null; AUTO.proxExplorar = 0; AUTO.exploracaoEvitadas.clear();
  AUTO.proxDir = 0; AUTO.proxChecar = 0; AUTO.desvio = 0;
}
function alternarAuto(on = !AUTO.on) {
  AUTO.on = on; AUTO.alvo = null; AUTO.reviver = 0; AUTO.desvio = 0;
  limparExploracaoAuto();
  $('#autoBtn').classList.toggle('on', on); $('#autoBtn').setAttribute('aria-pressed', on);
  mensagem(on ? 'Automático: o herói caça sozinho' : 'Manual', 1.6); esconderDica();
  if (on && !H.vivo) AUTO.reviver = T + 1.5;
}
// testa 16 direções, prioriza o destino e descarta passos que empurrem o herói para fora do mapa
function direcaoAuto(desejo, vivos, peso, alvo = null) {
  let melhor = -1e9, bx = 0, bz = 0;
  for (let k = 0; k < 16; k++) {
    const a = k / 16 * Math.PI * 2, dx = Math.sin(a), dz = Math.cos(a), s0 = AUTO.sonda.set(H.pos.x + dx * 1.6, 0, H.pos.z + dz * 1.6);
    resolver(s0, .36);
    const margem = 1.25;
    if ((Math.abs(s0.x) >= LIM.x - margem && Math.sign(s0.x) === Math.sign(dx)) || (Math.abs(s0.z) >= LIM.z - margem && Math.sign(s0.z) === Math.sign(dz))) continue;
    let livre = Math.hypot(s0.x - H.pos.x, s0.z - H.pos.z) / 1.6;
    // na grade a rocha pode jogar a sonda para o lado ou para além da parede: vale só o que ela avançou em linha reta
    if (GRADE.on) { livre = Math.max(0, Math.min(1, ((s0.x - H.pos.x) * dx + (s0.z - H.pos.z) * dz) / 1.6)); if (livre > 0 && !linhaLivre(H.pos, s0, .3)) livre = 0; }
    let s = (dx * desejo.x + dz * desejo.z) * 2 + livre * 3 + (dx * AUTO.dir.x + dz * AUTO.dir.z) * .45;
    for (const e of vivos) { if (e === alvo) continue; const d = d2(e.g.position, s0); if (d < 4.5) s -= (4.5 - d) * peso; }
    const borda = Math.min(LIM.x - Math.abs(s0.x), LIM.z - Math.abs(s0.z)); if (borda < 2.5) s -= (2.5 - borda) * 1.3;
    for (const m of MALDICOES) if (T < m.fim) { const dm = Math.hypot(s0.x - m.x, s0.z - m.z); if (dm < m.r + .7) s -= (m.r + .7 - dm) * 3; }
    for (const p of portais) { const dp = Math.hypot(s0.x - p.x, s0.z - p.z); if (dp < 2.6) s -= (2.6 - dp) * 4; }
    if (s > melhor) { melhor = s; bx = dx; bz = dz; }
  }
  return AUTO.dir.set(bx, 0, bz);
}
function perigoAuto(vivos) {
  let perigo = null, menor = 1e9;
  for (const e of vivos) {
    if (e.morto || !e.at || e.at.feito || e.at.t >= e.at.golpes[0] + .15) continue;
    const d = d2(e.g.position, H.pos);
    if (d > e.T.alcance + .75) continue;
    const ang = Math.atan2(H.pos.x - e.g.position.x, H.pos.z - e.g.position.z);
    if (Math.abs(difAng(ang, e.rot)) > e.T.leque * Math.PI / 360 + .22) continue;
    if (d < menor) { menor = d; perigo = e; }
  }
  return perigo;
}
function fugaAuto(vivos, perigo = perigoAuto(vivos)) {
  if (!perigo) perigo = vivos.filter(e => !e.morto).sort((a, b) => d2(a.g.position, H.pos) - d2(b.g.position, H.pos))[0];
  if (!perigo) return AUTO.quer.copy(frente(H.rot));
  const dx = H.pos.x - perigo.g.position.x, dz = H.pos.z - perigo.g.position.z, d = Math.max(.3, Math.hypot(dx, dz));
  // Sai pela lateral do aviso de golpe; não abre distância correndo para longe do combate.
  return AUTO.quer.set(-dz / d * AUTO.lado, 0, dx / d * AUTO.lado);
}
// rumo até p; na grade, se a parede está no meio, segue o caminho (campo de distância até p)
function rumoAuto(p) {
  if (GRADE.on && !linhaLivre(H.pos, p, .36)) {
    const q = rumoPeloCampo(campoAte('auto', p), H.pos, .36);
    if (q) return AUTO.quer.set(q.x - H.pos.x, 0, q.z - H.pos.z).normalize();
  }
  return AUTO.quer.set(p.x - H.pos.x, 0, p.z - H.pos.z).normalize();
}
// A exploração só anda: abrir uma origem continua sendo responsabilidade do
// gatilho de proximidade do mapa, igual ao movimento manual.
function adiarExploracaoAuto(origem) {
  if (origem) AUTO.exploracaoEvitadas.set(origem, T + 12);
  AUTO.exploracao = null; AUTO.proxExplorar = 0; AUTO.proxDir = 0;
  AUTO.proxChecar = 0; AUTO.desvio = 0;
}
function trajetoExploracaoAuto(origem, p) {
  if (rochaEm(p.x, p.z) || distCaminho(p) >= 1e8) return null;
  const caminho = [];
  caminhoNav(H.pos, p, caminho);
  if (!caminho.length) return null;
  // caminhoNav devolve uma reta quando o A* falha; não tratar essa reta como
  // uma rota válida através de árvores, tumbas ou paredes.
  if (NAV.b) {
    const inicio = navPerto(navI(H.pos.x), navJ(H.pos.z));
    if (inicio < 0) return null;
    let anterior = navLivre(navI(H.pos.x), navJ(H.pos.z)) ? H.pos : centroNav(inicio);
    for (const q of caminho) {
      if (!linhaNav(anterior.x, anterior.z, q.x, q.z)) return null;
      anterior = q;
    }
  }
  const fim = caminho[caminho.length - 1];
  if (d2(fim, p) > RAIO_ATIVACAO - .75 || !linhaLivre(fim, p)) return null;
  return {origem, p, caminho, passo:0, melhor:Infinity, progresso:T, espera:null};
}
function explorarAuto() {
  const livres = origensDormentes();
  let e = AUTO.exploracao;
  // O alvo de combate ainda ignora quem está saindo da tumba/tenda. Esperar
  // essa animação evita sair andando para outro ponto logo após a ativação.
  if (e && esqs.some(m => !m.morto && m.estado === 'subindo' && (m.cova === e.origem || m.tenda === e.origem || m.toca === e.origem))) return null;
  if (e && !livres.includes(e.origem)) { AUTO.exploracao = e = null; AUTO.proxExplorar = 0; }
  if (!e) {
    if (T < AUTO.proxExplorar) return null;
    AUTO.proxExplorar = T + .8;
    for (const [origem, ate] of AUTO.exploracaoEvitadas) if (T >= ate) AUTO.exploracaoEvitadas.delete(origem);
    const candidatas = livres.filter(origem => !AUTO.exploracaoEvitadas.has(origem)).map(origem => {
      const pos = posicaoOrigem(origem), p = new THREE.Vector3(pos.x, 0, pos.z);
      return {origem, p, d:distCaminho(p)};
    }).filter(q => Number.isFinite(q.d) && q.d < 1e8).sort((a, b) => a.d - b.d);
    // Limita o trabalho de navegação por tentativa; as origens inviáveis são
    // puladas na próxima busca, permitindo chegar às mais distantes.
    for (const q of candidatas.slice(0, 6)) {
      e = trajetoExploracaoAuto(q.origem, q.p);
      if (e) { AUTO.exploracao = e; AUTO.proxDir = 0; AUTO.proxChecar = 0; AUTO.desvio = 0; break; }
      AUTO.exploracaoEvitadas.set(q.origem, T + 12);
    }
    if (!e) return null;
  }
  if (d2(H.pos, e.p) <= RAIO_ATIVACAO - .75 && linhaLivre(H.pos, e.p) && origemPercebe(e.origem)) {
    e.espera ??= T;
    if (T - e.espera > 6) adiarExploracaoAuto(e.origem);
    return null;
  }
  e.espera = null;
  if (distCaminho(e.p) >= 1e8) { adiarExploracaoAuto(e.origem); return null; }
  while (e.passo < e.caminho.length - 1 && d2(H.pos, e.caminho[e.passo]) < .5) e.passo++;
  let restante = d2(H.pos, e.caminho[e.passo]);
  for (let i = e.passo + 1; i < e.caminho.length; i++) restante += d2(e.caminho[i - 1], e.caminho[i]);
  if (restante < e.melhor - .25) { e.melhor = restante; e.progresso = T; }
  else if (T - e.progresso > 5) { adiarExploracaoAuto(e.origem); return null; }
  return rumoAuto(e.caminho[e.passo]);
}
// o ponto com mais mortos em volta, ao alcance do herói
function grupoAuto(vivos, alcance, minimo = 0) {
  let melhor = null;
  for (const e of vivos) {
    const de = d2(e.g.position, H.pos); if (de > alcance || de < minimo) continue;
    let n = 0, sx = 0, sz = 0;
    for (const o of vivos) if (d2(o.g.position, e.g.position) < 2.6) { n++; sx += o.g.position.x; sz += o.g.position.z; }
    if (!melhor || n > melhor.n) melhor = {n, p:new THREE.Vector3(sx / n, 0, sz / n)};
  }
  return melhor;
}
function ataqueAutoPadrao(alvo) {
  if (SAVE.auto.habs[heroi.nome][0].on && AA.fase !== 'preparo' && prontaAuto(0)) { H.mira.set(alvo.g.position.x, 0, alvo.g.position.z); usar(0); }
  else iniciarBasico(alvo);
}
function atacarAuto(alvo, vivos) {
  if (GRADE.on && !linhaLivre(H.pos, alvo.g.position, .15)) return; // atrás da parede: primeiro chega lá
  const n = heroi.nome, p = alvo.g.position, d = d2(p, H.pos), mirar = q => H.mira.set(q.x, 0, q.z);
  const ate = r => vivos.filter(e => d2(e.g.position, H.pos) < r).length;
  const cfg = SAVE.auto.habs[n], usa = i => cfg[i].on && prontaAuto(i), min = i => cfg[i].min;
  if (n === 'Mago') {
    if (Mg.ocupado > T) return;
    if (usa(1) && ate(2.8) >= min(1)) { mirar(p); usar(1); return; }
    if (usa(2) && Mg.buff <= T && ate(12) >= min(2)) { usar(2); return; }
    if (usa(3)) { const g = grupoAuto(vivos, ALCANCE.Mago.habilidades[3]); if (g && g.n >= min(3)) { mirar(g.p); usar(3); return; } }
    if (d < ALCANCE.Mago.basico) ataqueAutoPadrao(alvo);
  } else if (n === 'Cowboy') {
    if (C.esq || C.acao > T) return;
    if (usa(1) && ate(2.1) >= min(1)) { const f = direcaoAuto(fugaAuto(vivos), vivos, 1.6); H.mira.copy(H.pos).addScaledVector(f, 4); usar(1); return; }
    if (C.recarga > 0) return;
    if (usa(3) && ate(ALCANCE.Cowboy.habilidades[3]) >= min(3)) { mirar(p); usar(3); return; }
    if (usa(2)) { const g = grupoAuto(vivos, ALCANCE.Cowboy.habilidades[2], 3); if (g && g.n >= min(2)) { mirar(g.p); usar(2); return; } }
    if (d < ALCANCE.Cowboy.basico) ataqueAutoPadrao(alvo);
  } else if (n === 'Guerreiro') {
    if (ocupadoGu()) return;
    if (usa(3) && ate(2.8) >= min(3)) { mirar(p); usar(3); return; }
    if (usa(1) && Gu.postura <= T && ate(9) >= min(1)) { mirar(p); usar(1); return; }
    if (usa(2) && d > 3 && d < 6.2 && vivos.filter(e => d2(e.g.position, p) < 2.5).length >= min(2)) { mirar(p); usar(2); return; }
    if (d < 2.3) ataqueAutoPadrao(alvo);
  } else if (n === 'Arqueira') {
    if (ocupadaAr()) return;
    if (usa(1) && ate(2.6) >= min(1)) { let q = p, md = 1e9; for (const e of vivos) { const de = d2(e.g.position, H.pos); if (de < md) { md = de; q = e.g.position; } } mirar(q); usar(1); return; }
    if (usa(3)) { const g = grupoAuto(vivos, ALCANCE.Arqueira.habilidades[3], 3); if (g && g.n >= min(3)) { mirar(g.p); usar(3); return; } }
    if (usa(2) && d < ALCANCE.Arqueira.habilidades[2]) {
      const f = vTmp.set(p.x - H.pos.x, 0, p.z - H.pos.z).normalize().clone(), cosc = Math.cos(28 * Math.PI / 180);
      const leque = vivos.filter(e => { const v = new THREE.Vector3(e.g.position.x - H.pos.x, 0, e.g.position.z - H.pos.z), dd = v.length(); return dd < ALCANCE.Arqueira.habilidades[2] && v.normalize().dot(f) > cosc; }).length;
      if (leque >= min(2)) { mirar(p); usar(2); return; }
    }
    if (d < ALCANCE.Arqueira.basico) ataqueAutoPadrao(alvo);
  } else if (n === 'Druida') {
    if (ocupadaDr()) return;
    const limite = min(2), dupla = [...REMOTOS.values()].some(r => r.vivo && r.mapa === MAPA_ID && d2(r.pos, H.pos) < 10 && r.vida / r.vidaMax * 100 < limite);
    if (usa(2) && (H.vida / H.vidaMax * 100 < limite || dupla)) { usar(2); return; }
    if (usa(3) && (ate(5.5) >= min(3) || (H.vida < H.vidaMax * .4 && ate(5.5) >= 1))) { mirar(p); usar(3); return; }
    if (usa(1)) {
      let perto = null, md = 2.4; for (const e of vivos) { const de = d2(e.g.position, H.pos); if (de < md) { md = de; perto = e; } }
      const g = grupoAuto(vivos, ALCANCE.Druida.habilidades[1]);
      if (perto) { mirar(perto.g.position); usar(1); return; }
      if (g && g.n >= min(1)) { mirar(g.p); usar(1); return; }
    }
    if (d < ALCANCE.Druida.basico) ataqueAutoPadrao(alvo);
  } else if (n === 'Ninja') {
    if (ocupadoNj()) return;
    if (usa(3)) { const f = vTmp.set(p.x - H.pos.x, 0, p.z - H.pos.z).normalize().clone(), cosc = Math.cos(65 * Math.PI / 180);
      const vistos = vivos.filter(e => { const v = new THREE.Vector3(e.g.position.x - H.pos.x, 0, e.g.position.z - H.pos.z), dd = v.length(); return dd < 10 && (dd < 1.4 || v.normalize().dot(f) > cosc); }).length;
      if (vistos >= min(3)) { mirar(p); usar(3); return; } }
    if (usa(2) && Nj.veneno <= T && ate(5) >= min(2)) { usar(2); return; }
    if (usa(1) && d > 2.6 && d < 7.2) { const fim = H.pos.clone().add(vTmp.set(p.x - H.pos.x, 0, p.z - H.pos.z).setLength(Math.max(3.5, Math.min(7, d))));
      if (vivos.filter(e => distSeg(e.g.position, H.pos, fim) < 1 + e.T.raio).length >= min(1)) { mirar(p); usar(1); return; } }
    if (d < 2.1) ataqueAutoPadrao(alvo);
  } else {
    if (Mo.ocupado > T || Mo.salto) return;
    if (usa(3) && !Mo.douradoOn && (ate(3.4) >= min(3) || H.vida < H.vidaMax * .55)) { mirar(p); usar(3); return; }
    const f = frente(H.rot), naFrente = vivos.filter(e => { const v = vTmp.copy(e.g.position).sub(H.pos); v.y = 0; const dd = v.length(); return dd < 2.3 && (dd < .4 || v.normalize().dot(f) > .5); }).length;
    if (usa(1) && naFrente >= min(1)) { mirar(p); usar(1); return; }
    if (usa(2) && d > 3.2 && d < 6.4 && vivos.filter(e => d2(e.g.position, p) < 2.8).length >= min(2)) { mirar(p); usar(2); return; }
    if (d < 1.9 + (ouroAtivo() ? .5 : 0)) ataqueAutoPadrao(alvo);
  }
}
// poções pelas regras da aba Automático (vida e mana em % do máximo; 0 = nunca)
function pocaoAuto(emLuta) {
  if (!H.vivo || T < AUTO.proxPocao) return;
  const R = SAVE.auto;
  if (R.pocaoVida > 0 && H.vida < H.vidaMax * R.pocaoVida / 100 && temItem('pocao_vida')) { usarPocao('pocao_vida'); AUTO.proxPocao = T + 2.5; }
  else if (R.pocaoMana > 0 && emLuta && H.mana < H.manaMax * R.pocaoMana / 100 && temItem('pocao_mana')) { usarPocao('pocao_mana'); AUTO.proxPocao = T + 2.5; }
}
// devolve a direção de andar desta rodada ({x, z}) ou null para ficar parado (atacando)
function pensarAuto() {
  if (!H.vivo) { if (!AUTO.reviver) AUTO.reviver = T + 4; else if (T > AUTO.reviver) { AUTO.reviver = 0; reviver(); } return null; }
  AUTO.reviver = 0;
  const vivos = vivosAuto(), perf = PERFIL_AUTO[heroi.nome];
  pocaoAuto(vivos.length > 0);
  const fixo = ALVO.fixo && !ALVO.fixo.morto && ALVO.fixo.estado !== 'subindo' && !ALVO.fixo.quase && esqs.includes(ALVO.fixo) ? ALVO.fixo : null;
  if (fixo) AUTO.alvo = fixo;
  else if (!AUTO.alvo || AUTO.alvo.morto || AUTO.alvo.quase || T > AUTO.proxAlvo) {
    let m = null, md = 1e9;
    for (const e of vivos) { const d = (GRADE.on ? distCaminho(e.g.position) : d2(e.g.position, H.pos)) - (e === AUTO.alvo ? 1.5 : 0); if (d < md) { md = d; m = e; } }
    AUTO.alvo = m; AUTO.proxAlvo = T + .6;
  }
  const alvo = AUTO.alvo;
  let desejo = null, peso = 1;
  if (alvo) {
    AUTO.exploracao = null;
    if (montado && d2(alvo.g.position, H.pos) < 9) montar(false);
    atacarAuto(alvo, vivos);
    const d = d2(alvo.g.position, H.pos);
    const perigo = perigoAuto(vivos);
    const tanque = heroi.nome === 'Guerreiro' && (Gu.postura > T || H.vida > H.vidaMax * .4);
    if (perigo && !ouroAtivo() && !tanque && T > AUTO.recuo + .3 && !(Mo.preso > T) && !(Gu.preso > T) && !(Nj.preso > T) && !Nj.ult) {
      AUTO.esquiva.copy(fugaAuto(vivos, perigo)); AUTO.recuo = T + .42;
    }
    if (T < AUTO.recuo) { desejo = AUTO.esquiva; peso = .8; }
    else {
      const alcance = ALCANCE[heroi.nome].basico;
      const distanciaConforto = heroi.nome === 'Guerreiro' || heroi.nome === 'Monge' || heroi.nome === 'Ninja' ? perf.longe : alcance - .35;
      if (d > distanciaConforto) { desejo = rumoAuto(alvo.g.position); peso = .35; }
    }
    // golpe em preparo: espera ele sair (andar cancelaria); só desvia se um monstro vai acertar
    if (AA.fase === 'preparo') { if (T < AUTO.recuo) cancelarBasico(); else return null; }
  }
  if (!desejo) {
    // sem perigo por perto: busca o saque
    const seguro = !alvo || d2(alvo.g.position, H.pos) > 6;
    const drop = seguro && drops.filter(k => !k.aberta && T - k.t0 > .5 && d2(k.g.position, H.pos) < 14).sort((a, b) => d2(a.g.position, H.pos) - d2(b.g.position, H.pos))[0];
    if (drop) { AUTO.exploracao = null; desejo = rumoAuto(drop.g.position); peso = .8; }
  }
  if (!alvo && !desejo && CFG.inimigos.length) { desejo = explorarAuto(); peso = .5; }
  // em cima do círculo do necromante: sai dele antes de qualquer coisa (lá a defesa é zero)
  const mz = MALDICOES.find(m => T < m.fim && T > m.ativa - .5 && Math.hypot(H.pos.x - m.x, H.pos.z - m.z) < m.r + .4);
  if (mz && !(Nj.ult || Mo.salto)) { const dx = H.pos.x - mz.x, dz = H.pos.z - mz.z, L = Math.hypot(dx, dz) || 1; desejo = AUTO.quer.set(dx / L, 0, dz / L); peso = .6; }
  if (!desejo) { AUTO.desvio = 0; AUTO.proxChecar = 0; return null; } // parado atacando não conta como preso
  // preso numa quina: escolhe um lado e se compromete com ele por um instante
  if (T > AUTO.proxChecar) {
    if (AUTO.proxChecar && d2(H.pos, AUTO.ref) < .35) { AUTO.lado = -AUTO.lado; AUTO.desvio = T + .7; }
    AUTO.ref.copy(H.pos); AUTO.proxChecar = T + 1;
  }
  if (T < AUTO.desvio) desejo = AUTO.quer.set(desejo.z * AUTO.lado, 0, -desejo.x * AUTO.lado).add(desejo).normalize();
  if (T > AUTO.proxDir) { direcaoAuto(desejo, vivos, peso, alvo); AUTO.proxDir = T + .15; }
  return AUTO.dir;
}

// ---------------------------------------------------------------- alvo selecionado
// o monstro fixado com um clique; senão o alvo do automático, o que está sob o mouse, o último atingido ou o mais perto
const ALVO = {fixo:null, ultimo:null, ultimoT:-9, sel:null, morteT:0, proxPos:0, tipo:null};
const anelAlvo = new THREE.Mesh(new THREE.RingGeometry(.5, .64, 40).rotateX(-Math.PI / 2), brilho('#ff4a3a', 1.6));
anelAlvo.material.transparent = true; anelAlvo.material.depthWrite = false; anelAlvo.renderOrder = 3; anelAlvo.visible = false; scene.add(anelAlvo);
const COR_ALVO = new THREE.Color('#ff4a3a').multiplyScalar(1.6), COR_FIXO = new THREE.Color('#ffcf4a').multiplyScalar(1.8);
const alvoVivo = e => e && !e.morto && !e.sumir && esqs.includes(e);
function fixarAlvo(p) {
  let m = null, md = 1.4;
  for (const e of esqs) { if (e.morto || e.sumir) continue; const d = d2(e.g.position, p); if (d < md) { md = d; m = e; } }
  ALVO.fixo = m;
  if (m && AUTO.on) AUTO.alvo = m;
}
function escolherAlvo() {
  if (!alvoVivo(ALVO.fixo)) ALVO.fixo = null;
  if (ALVO.fixo) return ALVO.fixo;
  if (AUTO.on && alvoVivo(AUTO.alvo)) return AUTO.alvo;
  const vivos = esqs.filter(e => !e.morto && !e.sumir && e.estado !== 'subindo');
  let m = null, md = 1.6;
  for (const e of vivos) { const d = d2(e.g.position, H.mira); if (d < md) { md = d; m = e; } }
  if (m) return m;
  if (alvoVivo(ALVO.ultimo) && T - ALVO.ultimoT < 6) return ALVO.ultimo;
  md = 9;
  for (const e of vivos) { const d = d2(e.g.position, H.pos); if (d < md) { md = d; m = e; } }
  return m;
}
function hudAlvo() {
  const antes = ALVO.sel;
  let e;
  if (antes?.morto && esqs.includes(antes) && (ALVO.morteT ? T - ALVO.morteT < 1.2 : (ALVO.morteT = T))) e = antes; // mostra a queda por um instante
  else { ALVO.morteT = 0; e = escolherAlvo(); }
  ALVO.sel = e;
  const fixo = !!e && e === ALVO.fixo;
  if (e && !e.morto) {
    anelAlvo.visible = true; anelAlvo.position.set(e.g.position.x, .05, e.g.position.z); anelAlvo.rotation.y = T * .8;
    anelAlvo.scale.setScalar(e.escala * (1 + .06 * Math.sin(T * 6))); anelAlvo.material.color.copy(fixo ? COR_FIXO : COR_ALVO);
    anelAlvo.material.opacity = e.estado === 'subindo' ? .35 : .8;
  } else anelAlvo.visible = false;
  const box = $('#alvoBox');
  if (!e) { if (!box.hidden) box.hidden = true; return; }
  if (box.hidden) { box.hidden = false; ALVO.proxPos = 0; }
  const chave = e.tipo + ':' + (e.nivel ?? '') + ':' + SAVE.nivel[heroi.nome].lv;
  if (ALVO.tipo !== chave) { // a cor avisa quando o inimigo é mais forte que o herói
    ALVO.tipo = chave; $('#alvoNome').textContent = e.T.nome; $('#alvoIc').style.backgroundPosition = icPos(e.T.ret);
    const nv = $('#alvoNv'), dif = e.nivel === undefined ? 0 : e.nivel - SAVE.nivel[heroi.nome].lv;
    nv.hidden = e.nivel === undefined; nv.textContent = `Nv ${e.nivel ?? ''}`; nv.className = dif >= 8 ? 'perigo' : dif >= 3 ? 'forte' : dif <= -8 ? 'fraco' : '';
    $('#alvoAtk').textContent = `${e.T.distancia ? 'Raio' : 'Ataque'} ${e.danoAtaque ?? e.T.dano}${e.T.golpes.length > 1 ? ' ×' + e.T.golpes.length : ''}`;
    $('#alvoAtk').title = `Dano antes da sua armadura. Armadura do alvo: ${fmtNumero(e.armadura || 0, 1)} · reduz ${fmtNumero(reducaoArmadura(e.armadura || 0, SAVE.nivel[heroi.nome].lv) * 100, 1)}% do seu dano.`;
  }
  const vida = Math.max(0, Math.ceil(e.vida)), txt = `${vida} / ${e.max}`;
  $('#alvoBar').style.width = Math.max(0, Math.min(1, e.vida / e.max)) * 100 + '%';
  if ($('#alvoTxt').textContent !== txt) $('#alvoTxt').textContent = txt;
  const [est, cls] = e.morto ? ['Caído', ''] : e.estado === 'subindo' ? [e.tenda ? 'Saindo da tenda' : e.toca ? (e.tipo === 'Necromante' ? 'Surgindo' : 'Saindo do chão') : 'Saindo da cova', 'sobe']
    : e.retornando ? ['Retornando · protegido', ''] : e.conj && !e.conj.feito ? ['Conjurando', 'ataca'] : e.at && !e.at.feito ? ['Atacando', 'ataca']
    : e.lentoAte > T ? ['Congelado', 'lento'] : e.anim.loco === 'Run' ? ['Correndo', ''] : e.anim.loco === 'Walk' ? ['Andando', ''] : ['Parado', ''];
  const ee = $('#alvoEstado'); if (ee.textContent !== est) { ee.textContent = est; ee.className = cls; }
  const dt = `${d2(e.g.position, H.pos).toFixed(1).replace('.', ',')} m`; if ($('#alvoDist').textContent !== dt) $('#alvoDist').textContent = dt;
  box.classList.toggle('morto', e.morto); box.classList.toggle('fixo', fixo); $('#alvoFixo').hidden = !fixo;
  $('#alvoRet').classList.toggle('golpe', e.flash > 0);
  // em telas estreitas o quadro fica logo abaixo do cartão do herói
  if (T > ALVO.proxPos) { ALVO.proxPos = T + .3; box.style.top = innerWidth <= 1000 ? $('#card').getBoundingClientRect().bottom + 8 + 'px' : ''; }
}

// ---------------------------------------------------------------- viagem pelos portais
// Entrar no vão de um portal leva ao mapa dele; cada mapa de caça tem um portal de volta para a cidade.
// Na dupla, quem criou a sala escolhe o mapa: a foto dos monstros leva o mapa e quem entrou vai junto.
const VIAGEM = {ativa:false};
let portalPronto = 0, avisoPortal = 0;
const espera = ms => new Promise(ok => setTimeout(ok, ms));
function checarPortais() {
  if (!H.vivo || VIAGEM.ativa || T < portalPronto || H.autoAnda) return;
  for (const p of portais) {
    if (!p.destino) {
      if (noPortal(p, .55) && T > avisoPortal) { mensagem('Este portal ainda está lacrado: novo mapa em breve', 2.2); avisoPortal = T + 3.5; }
      continue;
    }
    if (!noPortal(p)) continue;
    if (ONLINE.papel === 'convidado') { if (T > avisoPortal) { mensagem('Na dupla, quem criou a sala escolhe o mapa', 2.2); avisoPortal = T + 3.5; } continue; }
    viajar(p.destino);
    return;
  }
}
// o saque no chão vai para a mochila antes de atravessar (o que não couber fica para trás)
function recolherSaque() {
  for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; if (!d.aberta) { if (destinoSaque(d.id) === 'vender') vender(d.id, 1); else pegar(d.id, 1); } tirarDrop(i); }
}
async function abrirMapa(id, aviso) {
  const cfg = MAPAS[id];
  const [dados] = await Promise.all([DADOS_MAPA[id](), carregar(kitsDe(id), aviso)]);
  itensDoKit('SaqueKit');
  if (MAPA_ID) { recolherSaque(); limparEsqueletos(); desmontarMapa(); }
  MAPA = dados.default; MAPA_ID = id; CFG = cfg; COL = MAPA.colisao; LIM = MAPA.limites; prepararGrade(MAPA.grade); ZONA.atual = null;
  montarMapa(); aplicarClima(); prepararNav(); limparOrdem(); limparExploracaoAuto(); AA.fase = 'livre'; AA.alvo = null; fecharMira();
  proxSpawn = cfg.inimigos.length ? T + .25 : 0;
}
// põe o herói na frente do portal que leva de volta para onde ele estava (ou no começo do mapa)
function chegar(origem) {
  const p = origem ? (MAPA.portais || []).find(k => k.destino === origem) : null;
  const [x, z, r] = p ? [p.x + 3.4 * Math.sin(p.r), p.z + 3.4 * Math.cos(p.r), p.r] : MAPA.inicio; // a 3,4 m o arco não tapa o herói
  H.pos.set(x, 0, z); H.rot = H.alvoRot = r; H.vel = 0; H.mira.copy(H.pos).addScaledVector(frente(r), 4);
  alvoCam.copy(H.pos); if (heroi) { heroi.g.position.copy(H.pos); heroi.g.rotation.y = r; }
  if (petAtual) petAtual.pos.copy(H.pos).add(new THREE.Vector3(.8, 1.4, .6));
  portalPronto = T + 1.5; AUTO.alvo = null; limparExploracaoAuto(); ALVO.fixo = ALVO.ultimo = ALVO.sel = null;
}
async function viajar(destino, deRede = false) {
  if (VIAGEM.ativa || !MAPAS[destino] || destino === MAPA_ID) return false;
  VIAGEM.ativa = true;
  const origem = MAPA_ID, tela = $('#viagem');
  $('#viagemNome').textContent = MAPAS[destino].nome; $('#viagemTxt').textContent = deRede ? 'Indo junto com a dupla…' : 'Atravessando o portal…';
  $('#viagemBar').style.width = '0%'; tela.style.setProperty('--cor', MAPAS[destino].portal);
  tela.hidden = false; void tela.offsetWidth; tela.classList.add('on'); teclas.clear(); CURSOR.dir = false; fecharMira();
  await espera(420);
  try {
    await abrirMapa(destino, (f, t) => {
      $('#viagemBar').style.width = Math.min(100, f / t * 100) + '%';
      $('#viagemTxt').textContent = f < t ? `Abrindo o mapa · ${Math.round(f / 1024)} KB de ${Math.round(t / 1024)} KB` : 'Chegando…';
    });
  } catch (e) {
    console.warn('viagem:', e);
    $('#viagemTxt').textContent = 'Não deu para abrir o mapa. Tente de novo.';
    await espera(1800); tela.classList.remove('on'); await espera(400); tela.hidden = true; VIAGEM.ativa = false; portalPronto = T + 2;
    return false;
  }
  chegar(origem);
  SAVE.mapa = destino; salvar(true);
  if (ONLINE.sala) { ONLINE.proxE = 0; ONLINE.proxH = 0; ONLINE.sala.atualizar({mapa:destino}); }
  avisarLobby(); renderGrupo();
  $('#viagemBar').style.width = '100%';
  ultimoPasso = performance.now(); desenhar(0);
  tela.classList.remove('on'); await espera(380); tela.hidden = true;
  VIAGEM.ativa = false;
  const lv = SAVE.nivel[heroi.nome].lv;
  if (CFG.monstros && lv < CFG.nivel) mensagem(`${CFG.nome}: mortos do nível ${CFG.monstros[0]} ao ${CFG.monstros[1]}. ${NOME_HEROI[heroi.nome].replace(/^./, c => c.toUpperCase())} está no nível ${lv}: cuidado!`, 4.5);
  else mensagem(CFG.nome, 2.4);
  return true;
}

// ---------------------------------------------------------------- laço
function atualizar(dt) {
  if (VIAGEM.ativa) return; // atravessando um portal: o mapa está sendo trocado
  T += dt;
  for (let i = pend.length - 1; i >= 0; i--) { pend[i].t -= dt; if (pend[i].t <= 0) { const f = pend[i].f; pend.splice(i, 1); f(); } }
  if (lento < 1 && T > lentoAte) lento = 1;
  const cow = heroi.nome === 'Cowboy', mago = heroi.nome === 'Mago', monge = heroi.nome === 'Monge';
  const guer = heroi.nome === 'Guerreiro', arq = heroi.nome === 'Arqueira', dru = heroi.nome === 'Druida', nin = heroi.nome === 'Ninja';
  // setas e joystick andam direto (cancelam a ordem e o golpe em preparo); senão anda pela ordem do jogador ou pelo automático
  let ix = teclas.has('ArrowRight') - teclas.has('ArrowLeft') + joy.x;
  let iz = teclas.has('ArrowDown') - teclas.has('ArrowUp') + joy.y;
  H.autoAnda = false;
  cursorPorQuadro(); passoToque();
  if (Math.hypot(ix, iz) > .1) { if (ORDEM.tipo) limparOrdem(); cancelarBasico(); }
  else if (ORDEM.tipo || !AUTO.on) { const d = passoOrdem(); if (d) { ix = d.x; iz = d.z; } if (AUTO.on) pocaoAuto(true); }
  else { const ia = pensarAuto(); if (ia) { ix = ia.x; iz = ia.z; H.autoAnda = true; } }
  if (!AUTO.on && SAVE.auto.pocaoManual) pocaoAuto(esqs.some(e => !e.morto && e.estado !== 'subindo'));
  passoBasico();
  if (AA.fase === 'preparo') ix = iz = 0; // no preparo do golpe o herói fica parado de frente para o alvo
  const L = Math.hypot(ix, iz), mag = Math.min(1, L); if (L > 1e-3) { ix /= L; iz /= L; }
  if (AA.fase === 'recuo' && mag > .1) { AA.fase = 'livre'; if (heroi.anim.full === AA.clip) heroi.anim.soltar(); } // andar corta a volta do golpe
  const devagar = teclas.has('ShiftLeft') || teclas.has('ShiftRight') || (joy.on && mag < .55);
  const mirando = (cow && H.vivo && (H.miraAte > T || C.recarga > 0)) || (monge && H.vivo && Mo.ocupado > T)
    || (guer && H.vivo && Gu.ocupado > T && !Gu.giro) || (arq && H.vivo && (H.miraAte > T || Ar.acao > T)) || (dru && H.vivo && Dr.ocupado > T)
    || (nin && H.vivo && Nj.ocupado > T && !Nj.dash && !Nj.ult);
  H.iframes = Math.max(0, H.iframes - dt); C.recarga = Math.max(0, C.recarga - dt);
  const ck = META[heroi.nome].clips;
  if (cow && C.esq) {
    const e = C.esq; e.t += dt; const u = Math.min(1, Math.max(0, (e.t - .06) / (e.dur * .78))); const s = e.dist * u * u * (3 - 2 * u);
    H.pos.copy(e.de).addScaledVector(e.dir, s); H.vel = 0;
    if (u > 0 && u < 1 && Math.random() < .8) FX.emitir('brilho', {x:H.pos.x + rr(-.2, .2), y:rr(.5, 1.5), z:H.pos.z + rr(-.2, .2), vx:-e.dir.x * 3, vz:-e.dir.z * 3, arr:4, vida:.24, s0:.36, s1:.1,
      forma:'streak', estica:6, orienta:true, pal:'vento', a:.6, modo:'some'});
    if (e.t >= e.dur) { C.esq = null; FX.poeira(H.pos, 5, .4, 'poeira', .8); }
  } else if (monge && Mo.salto) {
    const s = Mo.salto; s.t += dt; const u = Math.min(1, Math.max(0, (s.t - s.ta) / (s.tb - s.ta)));
    H.pos.copy(s.de).lerp(s.para, u * u * (3 - 2 * u)); H.vel = 0; if (s.t >= s.dur) Mo.salto = null;
    if (u > 0 && u < 1) FX.rastro(H.pos.clone().setY(1.1), 'ouro', Math.random() < .3 ? 'star' : 'puff', .26, 1);
  } else if (guer && Gu.investida) passoInvestida(dt);
  else if (arq && Ar.recuo) passoRecuo(dt);
  else if (nin && Nj.dash) passoDashNinja(dt);
  else if (H.vivo) {
    const preso = (cow && C.acao > T) || (mago && Mg.ult && T < Mg.ocupado) || (monge && Mo.preso > T) || (guer && Gu.preso > T) || (arq && Ar.acao > T)
      || (dru && Dr.preso > T) || (nin && (Nj.preso > T || !!Nj.ult));
    const lentoH = preso ? 0 : (mago && Mg.ocupado > T) ? .35 : (cow && C.recarga > 0) ? .8 : (monge && Mo.ocupado > T) ? .5 : (guer && Gu.giro) ? .55
      : (guer && Gu.ocupado > T) ? .5 : (arq && heroi.anim.cima === 'Shoot') ? .72 : (dru && Dr.ocupado > T) ? .35 : (nin && Nj.ocupado > T) ? .55 : 1;
    const limiteVel = velocidadeHeroi(EST, {caminhando:devagar, combate:emCombate(), montado, buff:monge && Mo.dourado > T ? 1.45 : 1});
    const quer = mag > .1 ? limiteVel * lentoH : 0;
    H.vel += (quer - H.vel) * Math.min(1, dt * 10);
    H.vel = Math.min(H.vel, limiteVel);
    if (mag > .1 && !preso) { H.pos.x += ix * H.vel * dt; H.pos.z += iz * H.vel * dt; if (!mirando) H.alvoRot = Math.atan2(ix, iz); }
    if (mirando) H.alvoRot = angulo(H.mira);
    H.rot += difAng(H.alvoRot, H.rot) * Math.min(1, dt * ((cow && C.acao > T) || (monge && Mo.ocupado > T) || (guer && Gu.ocupado > T) || (arq && mirando) || (nin && Nj.ocupado > T) ? 30 : 14));
    const anda = H.vel > .15 && mag > .1 && !preso, clip = devagar ? 'Walk' : 'Run';
    const sentido = anda && Math.sin(H.rot) * ix + Math.cos(H.rot) * iz < -.3 ? -1 : 1;
    heroi.anim.setLoco(anda ? clip : 'Idle', anda ? sentido * Math.max(.55, H.vel / ck[clip].speed_mps) : 1);
  }
  resolver(H.pos, .36);
  if (heroi.anim.camadas) heroi.anim.setMira(mirando);
  heroi.g.position.copy(H.pos); heroi.g.rotation.y = H.rot; heroi.anim.update(dt);
  if (CFG.inimigos.length && ONLINE.papel !== 'convidado' && T >= proxSpawn && (H.vivo || [...REMOTOS.values()].some(r => r.vivo && r.obj && r.mapa === MAPA_ID))) {
    processarRenascimentos();
    erguer(false);
    proxSpawn = T + .25;
  }
  for (let i = esqs.length - 1; i >= 0; i--) if (esqs[i].update(dt)) { scene.remove(esqs[i].g); esqs[i].mat.dispose(); esqs.splice(i, 1); }
  separar(); atualizarRaios(dt); atualizarTiros(dt); atualizarMaldicoes(); zonaAtual();
  for (const c of covas) {
    if (c.estado !== 'fechada') c.mixer.update(dt * lento);
    if (c.estado === 'aberta' && !c.ocupante && T > c.livre && !encontrarAtivador(c, H, REMOTOS.values(), MAPA_ID, () => true, 9)) fecharCova(c);
  }
  for (let i = bolas.length - 1; i >= 0; i--) {
    const b = bolas[i], u = Math.min(1, (T - b.t0) / (b.t1 - b.t0)), pos = b.a.clone().lerp(b.b, u);
    if (u < 1) { const q = pos.clone(); q.y += Math.sin(Math.PI * u) * .22 * b.a.distanceTo(b.b) / 6;
      FX.rastro(q, 'fogo', Math.random() < .5 ? 'hex' : 'puff', b.rocha ? .42 : b.forte ? .3 : .22, b.rocha ? 2 : 1, true);
      if (Math.random() < .35) FX.rastro(q, 'brasa', 'dot', .1, 1); }
    const hit = !b.meteoro && esqs.find(g => !g.morto && g.estado !== 'subindo' && Math.hypot(g.g.position.x - pos.x, g.g.position.z - pos.z) < g.T.raio + .25);
    if (hit || u >= 1) { if (u < 1) { b.b.copy(pos); b.t1 = T; } explodir(new THREE.Vector3(pos.x, .55, pos.z), b.forte, b.meteoro, b.visual); bolas.splice(i, 1); }
  }
  if (mago && H.vivo && Mg.buff > T) FX.aura(H.pos, dt, 'brasa', 8, .6, 'dot', .09, 1.6);
  atualizarDinamites(); atualizarChuva(); efeitosMonge(dt); efeitosGuerreiro(dt); efeitosDruida(dt); efeitosNinja(dt); atualizarFlechas(dt); flechaNaMao();
  atualizarPortais(); checarPortais();
  if (H.vivo) H.mana = Math.min(H.manaMax, H.mana + EST.regen * dt);
  if (H.vivo && !CFG.inimigos.length) { H.vida = Math.min(H.vidaMax, H.vida + H.vidaMax * .12 * dt); H.mana = Math.min(H.manaMax, H.mana + H.manaMax * .12 * dt); }
  atualizarDrops(dt); atualizarPet(dt); atualizarMontaria(dt); atualizarRemotos(dt); tickRede();
  if (sujo && T > proxSalvar) { proxSalvar = T + 5; gravar(); }
  for (let i = fx.length - 1; i >= 0; i--) {
    const e = fx[i]; e.t += dt; const u = e.t / e.dur;
    if (e.tipo === 'tracer') e.g.material.opacity = 1 - u;
    else if (e.tipo === 'alvo') { const k = Math.min(1, u); e.anel.scale.setScalar(2.1 - 1.1 * k); e.anel.material.opacity = .25 + .75 * k; e.miolo.scale.setScalar(.15 + .9 * k * k); e.miolo.material.opacity = .12 + .3 * k; }
    else if (e.tipo === 'queimado') e.g.material.opacity = .62 * Math.min(1, e.t * 6) * Math.min(1, (1 - u) * 3);
    else if (e.tipo === 'palma') { const k = 1 - (1 - u) * (1 - u); e.g.position.copy(e.de).addScaledVector(e.dir, e.voo * k); e.g.scale.setScalar(e.tam * (.6 + .75 * k)); e.g.material.opacity = Math.min(1, u * 8) * (1 - u); }
    else if (e.tipo === 'marca') { e.m.material.opacity = u < .06 ? u / .06 * .85 : .85 * (1 - u) * (1 - u); e.g.scale.setScalar(e.tam * (1 + .1 * Math.min(1, u * 8))); }
    else if (e.tipo === 'onda') { const k = 1 - (1 - u) ** 3; e.g.scale.setScalar(.2 + e.r1 * k); e.g.material.opacity = (1 - u) * .9; }
    else if (e.tipo === 'pilar') { e.g.scale.set(1 - .55 * u, 1, 1 - .55 * u); e.g.material.opacity = (u < .12 ? u / .12 : 1 - u) * .42; }
    else if (e.tipo === 'gelo') { e.anel.scale.setScalar(.4 + Math.min(1, u * 3) * 2.4); e.anel.material.opacity = 1 - u; if (u > .7) e.g.scale.setScalar(Math.max(.01, (1 - u) / .3)); }
    else if (e.tipo === 'arco') { e.m.material.opacity = Math.min(1, u * 10) * (1 - u) * (e.giro ? .55 : .9); e.g.scale.setScalar(1 + .18 * u); if (e.giro) e.g.rotation.y += e.giro * dt; }
    else if (e.tipo === 'sobe') { e.g.position.copy(e.de); e.g.position.y += 16 * u * u + 2 * u; e.g.scale.setScalar(Math.max(.01, 1 - .6 * u));
      FX.rastro(e.g.position, 'ouro', 'puff', .3, 2); if (Math.random() < .3) FX.rastro(e.g.position, 'luz', 'star', .4, 1); }
    else if (e.tipo === 'marcaChuva') { const k = Math.min(1, e.t * 4) * Math.min(1, (e.dur - e.t) * 2); e.m.material.opacity = .85 * k; e.g.children[1].material.opacity = .1 * k; e.g.rotation.y += dt * .3; }
    else if (e.tipo === 'cai') { const q = Math.min(1, e.t / .32); e.g.position.set(e.p.x + .6 * (1 - q), e.chao + (8 - e.chao) * (1 - q), e.p.z - .4 * (1 - q));
      if (q < 1) FX.rastro(e.g.position, 'luz', 'dot', .12, 1);
      if (q >= 1 && !e.bateu) { e.bateu = true; impactoFlecha(e); } if (u > .85) e.g.scale.setScalar(Math.max(.01, (1 - u) / .15)); }
    else if (e.tipo === 'raizes') { const sobe = Math.min(1, u / .1), desce = u > .82 ? (1 - u) / .18 : 1;
      for (const c of e.g.children) if (c.userData.h) { const w = c.userData.w || 1; c.scale.set(w, Math.max(.01, c.userData.h * sobe * desce), w); } e.anel.material.opacity = (1 - u) * .8; }
    else if (e.tipo === 'poca') { const k = Math.min(1, e.t * 6) * Math.min(1, (e.dur - e.t) * 4); e.g.material.opacity = .8 * k; e.g.scale.setScalar(e.r * (.55 + .45 * Math.min(1, e.t * 5))); }
    else if (e.tipo === 'espinhos') { const sobe = Math.min(1, u / .07), desce = u > .55 ? (1 - u) / .45 : 1; for (const c of e.g.children) c.scale.set(1, Math.max(.01, c.userData.h * sobe * desce), 1); }
    if (u >= 1) { scene.remove(e.g); e.g.traverse(o => { if (o.material && !MAT_COMP.has(o.material)) o.material.dispose(); if (o.geometry && o.geometry !== marcaGeo && o.geometry !== discoGeo && !GEO_COMP.has(o.geometry)) o.geometry.dispose(); }); fx.splice(i, 1); }
  }
  for (const k of corvos) {
    const d = Math.hypot(k.g.position.x - H.pos.x, k.g.position.z - H.pos.z);
    if (!k.voando && k.volta < T && d < 3.4 && H.vivo) { k.voando = T; k.v.set(k.g.position.x - H.pos.x, 0, k.g.position.z - H.pos.z).setLength(rr(3, 4.5)); k.v.y = rr(2.5, 3.5); k.g.rotation.y = Math.atan2(k.v.x, k.v.z) + Math.PI; }
    if (k.voando) {
      const u = T - k.voando; k.g.position.addScaledVector(k.v, dt); k.v.y += dt * 1.2; k.g.rotation.z = Math.sin(T * 40) * .5;
      if (u > 3) { k.voando = 0; k.volta = T + 20; k.g.visible = false; }
    } else if (!k.g.visible && T > k.volta && Math.hypot(k.casa.x - H.pos.x, k.casa.z - H.pos.z) > 9) { k.g.position.copy(k.casa); k.g.rotation.set(0, k.r, 0); k.g.visible = true; }
  }
  ALMAS.update(dt); POEIRA.update(dt); FX.update(dt * lento);
  // relâmpago de vez em quando
  if (CFG.raios && T > proxRaio) { raioT = .55; proxRaio = T + rr(14, 26); }
  raioT = Math.max(0, raioT - dt);
  // HUD
  $('#vidaBar').style.width = H.vida / H.vidaMax * 100 + '%'; $('#manaBar').style.width = H.mana / H.manaMax * 100 + '%';
  const vt = `${Math.ceil(H.vida)} / ${H.vidaMax}`, mt = `${Math.floor(H.mana)} / ${H.manaMax}`;
  if ($('#vidaTxt').textContent !== vt) $('#vidaTxt').textContent = vt; if ($('#manaTxt').textContent !== mt) $('#manaTxt').textContent = mt;
  hudHabs(); hudAlvo(); redesenharInv();
  const bf = heroi.nome === 'Monge' && Mo.dourado > T ? {fim:Mo.dourado, dur:DOURADO_DUR, txt:'Corpo dourado', cls:'ouro'}
    : heroi.nome === 'Mago' && Mg.buff > T ? {fim:Mg.buff, dur:BUFF_DUR, txt:'Fogo ×2', cls:''}
    : heroi.nome === 'Guerreiro' && Gu.postura > T ? {fim:Gu.postura, dur:PROVOCA_DUR, txt:'Provocação · 40% menos dano', cls:'provoca'}
    : Dr.curaAte > T && H.vivo ? {fim:Dr.curaAte, dur:5, txt:'Cura da floresta', cls:'cura'}
    : heroi.nome === 'Ninja' && Nj.veneno > T ? {fim:Nj.veneno, dur:VENENO.dur, txt:'Adagas envenenadas', cls:'veneno'} : null;
  if ($('#buffBox').hidden === !!bf) $('#buffBox').hidden = !bf;
  if (bf) {
    const resto = bf.fim - T; $('#buffBar').style.width = resto / bf.dur * 100 + '%';
    const bt = `${bf.txt} · ${Math.ceil(resto)} s`; if ($('#buffTxt').textContent !== bt) $('#buffTxt').textContent = bt;
    for (const c of ['ouro', 'provoca', 'cura', 'veneno']) if ($('#buffBox').classList.contains(c) !== (bf.cls === c)) $('#buffBox').classList.toggle(c, bf.cls === c);
  }
  const vivos = esqs.filter(e => !e.morto).length;
  const ot = CFG.inimigos.length ? `${vivos} NPCs no mapa · ${abatidos} abatidos` : 'Lugar seguro · portais ao norte';
  if ($('#campoInfo').textContent !== ot) $('#campoInfo').textContent = ot;
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('#msg').style.opacity = 0; }
  feridaT = Math.max(0, feridaT - dt); $('#ferida').style.opacity = feridaT / .35;
  tremor = Math.max(0, tremor - dt);
}
function desenhar(dt) {
  alvoCam.lerp(H.pos, 1 - Math.exp(-dt * 7)); // a câmera acompanha o herói em qualquer ponto do mapa (sem trava nas bordas)
  const sx = tremor > 0 ? (Math.random() - .5) * tremor * .5 : 0, sz = tremor > 0 ? (Math.random() - .5) * tremor * .5 : 0;
  camera.position.set(alvoCam.x + sx, dist * CAM.sen, alvoCam.z + dist * CAM.cos + sz); camera.lookAt(alvoCam.x + sx, .8, alvoCam.z + sz);
  lua.position.set(alvoCam.x + SOL.dx, 15, alvoCam.z + SOL.dz); lua.target.position.copy(alvoCam);
  const r = raioT > 0 ? (raioT > .45 ? 1 : raioT > .3 ? 0 : raioT > .22 ? .7 : 0) : 0;
  const ceu = CEU.clone().lerp(CEU_SANGUE, ceuSangue).lerp(CEU_RAIO, r * .55);
  scene.background.copy(ceu);
  hemi.intensity = HEMI.forca + r * 2.2; hemi.color.set(HEMI.cor).lerp(new THREE.Color('#c04a38'), ceuSangue * .6);
  if (Math.abs(ceuSangue - ceuMostrado) > .004) { ceuMostrado = ceuSangue; $('#ceu').style.opacity = ceuSangue.toFixed(3); $('#ceuTint').style.opacity = ceuSangue.toFixed(3); }
  luzHeroi.position.set(H.pos.x, 2.6, H.pos.z + .6);
  luzesDoCenario(dt);
  atualizarIndicadores(); efeitosFogo(); FX.desenhar(camera, renderer);
  composer.render(dt);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  for (let i = pops.length - 1; i >= 0; i--) {
    const p = pops[i]; p.t += dt; tmp.copy(p.p); tmp.y += p.t * 1.2; tmp.project(camera);
    p.el.style.left = (tmp.x + 1) / 2 * w + 'px'; p.el.style.top = (1 - tmp.y) / 2 * h + 'px'; p.el.style.opacity = Math.min(1, (1 - p.t / .9) * 2);
    if (p.t > .9) { p.el.remove(); pops.splice(i, 1); }
  }
  for (const e of esqs) {
    if (e.morto || e.estado === 'subindo') { e.barra.style.display = 'none'; continue; }
    const show = e.vida < e.max; e.barra.style.display = show ? 'block' : 'none'; if (!show) continue;
    tmp.copy(e.g.position); tmp.y += 2.05; tmp.project(camera);
    e.barra.style.left = (tmp.x + 1) / 2 * w + 'px'; e.barra.style.top = (1 - tmp.y) / 2 * h + 'px';
    e.barra.firstChild.style.width = Math.max(0, e.vida / e.max * 100) + '%';
  }
  for (const r of REMOTOS.values()) {
    tmp.copy(r.pos); tmp.y += 2.35; tmp.project(camera);
    const ver = !!r.obj && r.mapa === MAPA_ID && tmp.z < 1 && Math.abs(tmp.x) < .97 && tmp.y > -.86 && tmp.y < .97; r.tag.style.display = ver ? 'block' : 'none'; if (!ver) continue;
    r.tag.style.left = (tmp.x + 1) / 2 * w + 'px'; r.tag.style.top = (1 - tmp.y) / 2 * h + 'px';
    if (r.tag.firstChild.textContent !== r.nome) r.tag.firstChild.textContent = r.nome;
    r.tag.lastChild.firstChild.style.width = Math.max(0, r.vida / r.vidaMax * 100) + '%';
  }
  for (const p of portais) {
    tmp.set(p.x, .4, p.z); tmp.project(camera);
    const ver = tmp.z < 1 && Math.abs(tmp.x) < 1.05 && tmp.y > -.95 && tmp.y < .97; if (p.tag.hidden === ver) p.tag.hidden = !ver; if (!ver) continue;
    const base = tmp.y; tmp.set(p.x, p.porta ? 3.4 : 4.65, p.z); tmp.project(camera);
    p.tag.style.left = (tmp.x + 1) / 2 * w + 'px'; p.tag.style.top = Math.max(64, (1 - Math.min(tmp.y, base + 1.6)) / 2 * h) + 'px';
  }
  for (const m of marcas) { if (m.e.morto) { m.el.style.opacity = 0; continue; } tmp.copy(m.e.g.position); tmp.y += 2.3; tmp.project(camera); m.el.style.left = (tmp.x + 1) / 2 * w + 'px'; m.el.style.top = (1 - tmp.y) / 2 * h + 'px'; }
}
function tamanho() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); composer.setSize(w, h); bloom.resolution.set(w / 2, h / 2); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', tamanho);
let congelado = false, ultimoPasso = performance.now(), semTela = false;
function laco() {
  const agora = performance.now(), dt = Math.min((agora - ultimoPasso) / 1000, .05); ultimoPasso = agora;
  if (heroi && !document.hidden && !congelado && !VIAGEM.ativa) { atualizar(dt); desenhar(dt); }
  requestAnimationFrame(laco);
}
// jogo idle: com a aba minimizada ou em segundo plano o navegador para de desenhar. Um Worker dá um toque a cada
// 200 ms e o jogo simula, sem desenhar, o tempo que passou (até 5 s por toque), então a caçada continua
function seguirEmSegundoPlano() {
  try {
    const w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 200)'], {type:'text/javascript'})));
    w.onmessage = () => {
      const agora = performance.now(), falta = agora - ultimoPasso;
      if (!heroi || congelado || VIAGEM.ativa || falta < 300) return;
      ultimoPasso = agora; semTela = true;
      try { for (let i = Math.min(150, Math.round(falta / (1000 / 30))); i > 0; i--) atualizar(1 / 30); } finally { semTela = false; }
    };
  } catch (e) { console.warn('segundo plano indisponível:', e); }
}
function passo(dt, n = 1) { for (let i = 0; i < n; i++) { atualizar(dt); desenhar(dt); } }
function simular(dt, n = 1) { semTela = true; try { for (let i = 0; i < n; i++) atualizar(dt); } finally { semTela = false; } desenhar(Math.min(dt * n, 1)); }

(async () => {
  const inicial = MAPAS[SAVE.mapa] ? SAVE.mapa : 'cidade', primeiro = HEROIS.includes(SAVE.heroi) ? SAVE.heroi : 'Mago';
  try { await carregar([...BASE, primeiro, ...kitsDe(inicial)], progresso); await abrirMapa(inicial); }
  catch (e) { console.error(e); $('#load h2').textContent = 'Não carregou'; $('#loadtxt').textContent = `Falha no modelo: ${e?.message || 'não foi possível carregar os arquivos.'} Recarregue a página.`; return; }
  itensDoKit('ItensKit'); montarComum(); prepararHeroi(primeiro); carregarAtlas(); trocarJa(primeiro); H.vida = H.vidaMax; H.mana = H.manaMax; chegar(null); portalPronto = 0; tamanho();
  if (TOQUE) document.body.classList.add('toque');
  $('#load').style.display = 'none';
  mensagem(avisoClasse ? `${avisoClasse} ${avisoClasse > 1 ? 'itens de outra classe foram' : 'item de outra classe foi'} para a mochila`
    : CFG.inimigos.length ? (TOQUE ? 'Botão de ataque bate · arraste a habilidade para mirar' : 'Clique direito anda e ataca · A ataca no cursor') : (TOQUE ? 'Ande até um portal para caçar' : 'Clique direito para andar até um portal'), 3.2);
  ultimoPasso = performance.now(); laco(); seguirEmSegundoPlano();
  const salaLink = new URLSearchParams(location.search).get('sala');
  ligarRede().then(ok => { renderGrupo(); if (salaLink) { if (ok) entrarNaSala(salaLink, 'convidado'); else mensagem('Sem conexão com o servidor para entrar na sala', 2.6); } });
  window.__jogo = {H, C, Mg, Mo, Gu, Ar, Dr, Nj, esqs, covas, tendas, tocas, portais, herois, GRADE, RAIOS, MALDICOES, ZONA, criarMaldicao, linhaLivre, distCaminho, rochaEm, campoAte, heroi:() => heroi, trocar, usar, erguer, erguerEm, atirar, recarregar, esquivar, lancarFogo, gelo, buff, chuva, dinamite,
    golpeEspada, provocar, investida, redemoinho, flechaTiro, tiroRecuo, leque, chuvaFlechas, espinho, raizes, curaDruida, iraFloresta, curar, flechas, fx,
    mapa:() => MAPA_ID, viajar, viajando:() => VIAGEM.ativa, MAPAS, INIMIGOS, cfg:() => CFG,
    palmas, cemPalmas, saltoPalma, corpoDourado, adagas, passoRelampago, envenenarLaminas, emboscada, SOMBRAS, VENENO,
    inv:{save:() => SAVE, pegar, vender, destinoSaque, preco, abrir:abrirInv, fechar:fecharInv, equiparDe, desequipar, criarDrop, soltar:soltarLoot, montar, recalcular, est:() => EST, drops, ganharXP, podeUsar, premioId, ITENS, ITKIT, saveNovo:() => { SAVE = saveNovo(); recalcular(); }},
    pronto, liberada, DESBLOQUEIO, tpl, META, FX,
    olhoMorto, ferir, reviver, T:() => T, setDist:d => dist = d, congelar:v => congelado = v, passo, simular, semRecarga:v => semRecarga = v,
    renderer, scene, camera, lento:() => lento, luz:{HEMI, hemi, lua, luzHeroi, poolLuz, bloom},
    controle:{ORDEM, AA, TIROS, MIRA, IND, NAV, CURSOR, podeAtacar, dentroDoBasico, ocupadoBasico, alcanceBasico, intervaloBasico, caminhoNav, ordemMover, ordemAtacar, ordemAtacarMover, pararTudo, iniciarBasico, abrirMira, lancarMira},
    auto:{AUTO, alternar:alternarAuto, pensar:pensarAuto, direcao:direcaoAuto, rumo:rumoAuto, perigo:perigoAuto, vivos:vivosAuto}, alvo:ALVO, online:{ONLINE, REMOTOS, EU, ligarRede, criarSala, entrarNaSala, sairDaSala, convidar, abrirGrupo}};
})();
}
