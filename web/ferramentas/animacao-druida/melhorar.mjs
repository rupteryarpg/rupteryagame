// Animação do Druida com mais vida: camadas de movimento por cima dos clipes que ele herdou do Mago.
// Lê Druida.base.glb (o modelo como estava), soma rotações no espaço do mundo (tronco que torce e inclina, cabeça que
// compensa, braço do cajado que acompanha, respiração) e grava src/modelos/Druida.glb com a mesma malha, os mesmos
// ossos, sockets, tempos e eventos. Não muda a duração de nenhum clipe.
//   npm i @gltf-transform/core @gltf-transform/extensions meshoptimizer   (pasta de ferramentas)
//   node melhorar.mjs            # grava ../../src/modelos/Druida.glb e atualiza src/dados/tamanhos.json
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import fs from 'node:fs';
const aqui = new URL('.', import.meta.url).pathname, saida = process.argv[2] || aqui + '../../src/modelos/Druida.glb';
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
const doc = await io.read(aqui + 'Druida.base.glb'), root = doc.getRoot();   // só para ler os clipes originais

// ---------------------------------------------------------------- quatérnios [x, y, z, w]
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const inv = q => [-q[0], -q[1], -q[2], q[3]];
const norm = q => { const l = Math.hypot(...q) || 1; return q.map(v => v / l); };
const eixo = (x, y, z, graus) => { const a = graus * Math.PI / 360, s = Math.sin(a); return [x * s, y * s, z * s, Math.cos(a)]; };
// eixos do mundo: X = esquerda do herói, Y = para cima, Z = para a frente
const rx = g => eixo(1, 0, 0, g);   // + inclina para a frente (braço pendurado: + vai para trás)
const ry = g => eixo(0, 1, 0, g);   // + vira o peito para a esquerda (ombro direito vem para a frente)
const rz = g => eixo(0, 0, 1, g);   // + levanta o lado esquerdo
const gira = (q, v) => { const p = mul(mul(q, [v[0], v[1], v[2], 0]), inv(q)); return [p[0], p[1], p[2]]; };
function slerp(a, b, t) {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; if (d < 0) { b = b.map(v => -v); d = -d; }
  if (d > .9995) return norm(a.map((v, i) => v + (b[i] - v) * t));
  const th = Math.acos(d), s = Math.sin(th); return a.map((v, i) => (Math.sin((1 - t) * th) * v + Math.sin(t * th) * b[i]) / s);
}
// curva suave por pontos [tempo, valor] (interpolação em cosseno)
function curva(pts) { return t => { if (t <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const u = (t - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]), k = (1 - Math.cos(Math.PI * u)) / 2; return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k; } return pts[pts.length - 1][1]; }; }

// ---------------------------------------------------------------- esqueleto
const nos = new Map(root.listNodes().map(n => [n.getName(), n]));
const ossos = []; (function desce(n) { for (const c of n.listChildren()) { if (c.getMesh()) continue; ossos.push(c); desce(c); } })(nos.get('Armature'));
const pai = n => n.getParentNode()?.getName();

// ---------------------------------------------------------------- camadas por clipe: (t, dur, fase da perna esquerda de -1 a 1) -> {osso: quatérnio do mundo}
const TAU = Math.PI * 2;
const CAMADAS = {
  // parado: respira, troca o peso de perna, olha em volta e o cajado balança de leve
  Idle(t, dur) {
    const f = TAU * t / dur, b = Math.sin(f), peso = Math.sin(f + .8);
    return {
      Hips: rz(1.6 * peso), LeftUpLeg: rz(-1.6 * peso), RightUpLeg: rz(-1.6 * peso),
      Spine: mul(rz(-1.2 * peso), rx(-1.4 * b)), Spine2: rx(-1.3 * b), LeftShoulder: rz(1.6 * b), RightShoulder: rz(-1.6 * b),
      Neck: rx(1.6 * b), Head: mul(ry(7 * Math.sin(f - .5)), rx(2 * Math.sin(2 * f))),
      RightArm: rx(-3.5 * Math.sin(f + .6)), RightForeArm: rx(-2.5 * Math.sin(f + 1.1)),
      LeftArm: rx(3.5 * Math.sin(f + 2.2)), LeftForeArm: rx(-5 * (.5 + .5 * Math.sin(f + 2.6))),
    };
  },
  // andando: o tronco torce contra as pernas, a cabeça fica firme e o cajado acompanha o passo
  Walk(t, dur, s) {
    return {
      Spine: rx(3), Spine1: ry(5.5 * s), Spine2: ry(4.5 * s), Neck: ry(-5 * s), Head: mul(ry(-4 * s), rx(-1.5)),
      RightArm: rx(-8 * s), RightForeArm: rx(-5 * s - 3), LeftArm: rx(5 * s), LeftForeArm: rx(-6 - 6 * (1 - s) / 2),
    };
  },
  // correndo: inclina para a frente, torce mais e o cajado bombeia junto
  Run(t, dur, s) {
    return {
      Spine: rx(7), Spine1: mul(ry(7 * s), rx(4)), Spine2: ry(6 * s), Neck: mul(ry(-6 * s), rx(-5)), Head: mul(ry(-5 * s), rx(-5)),
      RightArm: rx(-11 * s), RightForeArm: rx(-7 * s), LeftArm: rx(6 * s), LeftForeArm: rx(-10 - 8 * (1 - s) / 2),
    };
  },
  // ataque básico (a mão esquerda lança o espinho aos 0,224 s): arma o tronco para trás e solta com o corpo
  Basic(t) {
    const gi = curva([[0, 0], [.1, 11], [.224, -13], [.36, -5], [.533, 0]])(t), in_ = curva([[0, 0], [.1, -3.5], [.224, 8], [.38, 2.5], [.533, 0]])(t);
    const cj = curva([[0, 0], [.1, -7], [.224, 12], [.4, 4], [.533, 0]])(t);
    return {Spine: rx(in_), Spine1: ry(.5 * gi), Spine2: ry(.5 * gi), Neck: ry(-.35 * gi), Head: mul(ry(-.3 * gi), rx(-.5 * in_)), RightArm: rx(cj), RightForeArm: rx(.5 * cj)};
  },
  // espinho (o cajado dispara aos 0,36 s): recua o ombro do cajado, estoca e volta
  Cast(t) {
    const gi = curva([[0, 0], [.17, -12], [.36, 14], [.56, 6], [.8, 0]])(t), in_ = curva([[0, 0], [.17, -5], [.36, 9], [.56, 3], [.8, 0]])(t);
    const livre = curva([[0, 0], [.17, -9], [.36, 15], [.6, 5], [.8, 0]])(t);
    return {Spine: rx(in_), Spine1: ry(.5 * gi), Spine2: ry(.5 * gi), Neck: ry(-.35 * gi), Head: mul(ry(-.3 * gi), rx(-.5 * in_)), LeftArm: rx(livre), LeftForeArm: rx(-.6 * Math.abs(livre))};
  },
};

// ---------------------------------------------------------------- calcula as rotações novas (sem mexer no arquivo ainda)
const pedidos = [];   // {clipe, grade, ossos: Map(nome -> quatérnios)}
for (const anim of root.listAnimations()) {
  const camada = CAMADAS[anim.getName()]; if (!camada) continue;
  const canais = new Map(anim.listChannels().filter(c => c.getTargetPath() === 'rotation').map(c => [c.getTargetNode().getName(), c]));
  const tempos = [...new Set(anim.listChannels().flatMap(c => [...c.getSampler().getInput().getArray()]))].sort((a, b) => a - b), dur = tempos[tempos.length - 1];
  const N = Math.round(dur * 30) + 1, grade = Array.from({length:N}, (_, i) => Math.min(dur, i / 30));
  // rotação local original de um osso num instante
  const local = (nome, t) => {
    const c = canais.get(nome); if (!c) return norm(nos.get(nome).getRotation());
    const ts = c.getSampler().getInput().getArray(), v = c.getSampler().getOutput().getArray(), q = i => norm([v[i * 4], v[i * 4 + 1], v[i * 4 + 2], v[i * 4 + 3]]);   // alguns canais vêm em int16 normalizado
    if (ts.length === 1 || t <= ts[0]) return q(0);
    for (let i = 1; i < ts.length; i++) if (t <= ts[i] + 1e-6) return slerp(q(i - 1), q(i), Math.min(1, Math.max(0, (t - ts[i - 1]) / (ts[i] - ts[i - 1]))));
    return q(ts.length - 1);
  };
  // fase do passo: para onde aponta a coxa esquerda (frente = +Z), de -1 a 1
  const coxaZ = grade.map(t => { let w = [0, 0, 0, 1]; for (const n of ['Hips', 'LeftUpLeg']) w = mul(w, local(n, t)); return gira(w, [0, 1, 0])[2]; });
  const meio = (Math.max(...coxaZ) + Math.min(...coxaZ)) / 2, amp = (Math.max(...coxaZ) - Math.min(...coxaZ)) / 2 || 1;
  const novos = new Map();
  grade.forEach((t, k) => {
    const s = Math.max(-1, Math.min(1, (coxaZ[k] - meio) / amp)), deltas = camada(t, dur, s), mundo = new Map([['Armature', [0, 0, 0, 1]]]);
    for (const o of ossos) {
      const nome = o.getName(), wp = mundo.get(pai(o)); let w = mul(wp, local(nome, t));
      if (deltas[nome]) { w = norm(mul(deltas[nome], w)); if (!novos.has(nome)) novos.set(nome, []); novos.get(nome)[k] = norm(mul(inv(wp), w)); }
      mundo.set(nome, w);
    }
  });
  // mantém o mesmo hemisfério de um quadro para o outro (interpolação linear sem "pulo")
  for (const qs of novos.values()) for (let k = 1; k < qs.length; k++) if (qs[k][0] * qs[k - 1][0] + qs[k][1] * qs[k - 1][1] + qs[k][2] * qs[k - 1][2] + qs[k][3] * qs[k - 1][3] < 0) qs[k] = qs[k].map(v => -v);
  pedidos.push({clipe:anim.getName(), grade, ossos:novos});
  if (process.env.DBG) console.log('  fase do passo', coxaZ.map(v => ((v - meio) / amp).toFixed(1)).join(' '));
  console.log(anim.getName().padEnd(6), N + ' quadros', [...novos.keys()].join(' '));
}

// ---------------------------------------------------------------- grava: o GLB original fica como está (malha, textura e clipes comprimidos
// byte a byte); os canais novos entram no fim do binário, em int16 normalizado, e os samplers passam a apontar para eles
const glb = fs.readFileSync(aqui + 'Druida.base.glb'), jsonLen = glb.readUInt32LE(12);
const json = JSON.parse(glb.subarray(20, 20 + jsonLen).toString('utf8')), binIni = 20 + jsonLen + 8, binLen = glb.readUInt32LE(20 + jsonLen);
if (glb.readUInt32LE(0) !== 0x46546c67 || glb.readUInt32LE(16) !== 0x4e4f534a || glb.readUInt32LE(20 + jsonLen + 4) !== 0x004e4942) throw Error('GLB inesperado');
const partes = [glb.subarray(binIni, binIni + binLen)]; let fim = binLen;
const visao = buf => { const pad = (4 - fim % 4) % 4; if (pad) { partes.push(Buffer.alloc(pad)); fim += pad; } partes.push(buf); json.bufferViews.push({buffer:0, byteOffset:fim, byteLength:buf.length}); fim += buf.length; return json.bufferViews.length - 1; };
const idNo = nome => json.nodes.findIndex(n => n.name === nome);
let trocados = 0;
for (const p of pedidos) {
  const a = json.animations.find(x => x.name === p.clipe), ft = new Float32Array(p.grade);
  const tv = visao(Buffer.from(ft.buffer)); json.accessors.push({bufferView:tv, componentType:5126, count:ft.length, type:'SCALAR', min:[ft[0]], max:[ft[ft.length - 1]]});
  const entrada = json.accessors.length - 1;
  for (const [nome, qs] of p.ossos) {
    const i16 = new Int16Array(qs.length * 4); qs.forEach((q, k) => q.forEach((v, j) => { i16[k * 4 + j] = Math.max(-32767, Math.min(32767, Math.round(v * 32767))); }));
    const ov = visao(Buffer.from(i16.buffer)); json.accessors.push({bufferView:ov, componentType:5122, normalized:true, count:qs.length, type:'VEC4'});
    const canal = a.channels.find(c => c.target.node === idNo(nome) && c.target.path === 'rotation');
    a.samplers.push({input:entrada, output:json.accessors.length - 1, interpolation:'LINEAR'});
    if (canal) canal.sampler = a.samplers.length - 1; else a.channels.push({sampler:a.samplers.length - 1, target:{node:idNo(nome), path:'rotation'}});
    trocados++;
  }
}
{ const pad = (4 - fim % 4) % 4; if (pad) { partes.push(Buffer.alloc(pad)); fim += pad; } }
json.buffers[0].byteLength = fim;
let jb = Buffer.from(JSON.stringify(json), 'utf8'); if (jb.length % 4) jb = Buffer.concat([jb, Buffer.alloc(4 - jb.length % 4, 0x20)]);
const cab = Buffer.alloc(12), cj = Buffer.alloc(8), cb = Buffer.alloc(8);
cab.writeUInt32LE(0x46546c67, 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(12 + 8 + jb.length + 8 + fim, 8);
cj.writeUInt32LE(jb.length, 0); cj.writeUInt32LE(0x4e4f534a, 4); cb.writeUInt32LE(fim, 0); cb.writeUInt32LE(0x004e4942, 4);
fs.writeFileSync(saida, Buffer.concat([cab, cj, jb, cb, ...partes]));
const tam = fs.statSync(saida).size; console.log(trocados + ' canais trocados · ' + saida + ' · ' + tam + ' bytes (antes ' + glb.length + ')');
if (!process.argv[2]) {   // o jogo confere o tamanho do download: troca só o número do Druida, sem reformatar o arquivo
  const p = aqui + '../../src/dados/tamanhos.json', t = fs.readFileSync(p, 'utf8'), n = t.replace(/("Druida":\s*)\d+/, '$1' + tam);
  if (n === t && !t.includes('"Druida": ' + tam)) throw Error('tamanhos.json: Druida não encontrado'); fs.writeFileSync(p, n); console.log('tamanhos.json: Druida = ' + tam);
}
