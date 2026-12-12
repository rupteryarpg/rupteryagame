// Chão de textura fina (capim e terra batida) dos kits de cenário.
// As peças trazem o chão num material à parte (M_Grama, M_Terra); o jogo troca pelo material daqui, que desenha um
// grão miúdo pela posição no mundo (e não pela peça). Por isso o desenho não recomeça a cada tile: o gramado é um só,
// sem quadrados. A textura é feita na hora (256 × 256, nenhum arquivo a baixar) e repete a cada 5,12 m; uma variação
// larga e suave por cima (no canal alfa da mesma textura) esconde a repetição.
export const CHAO_TAM = 256;        // lado da textura, em pontos
export const CHAO_METROS = 5.12;    // lado da textura no mundo: 50 pontos por metro, perto de 1 ponto da tela por ponto da textura

export const CHAO_CORES = {
  // cores em sRGB (0 a 255): fundo, grão escuro, grão claro, e o salpico raro (capim seco, pedrisco)
  // (as peças do kit usam a paleta já clareada nas faces de cima; estas cores ficam no mesmo claro)
  M_Grama: {base:[112, 128, 70], escuro:[84, 100, 46], claro:[142, 154, 92], salpico:[162, 158, 104], raro:.03, semente:11},
  M_Terra: {base:[120, 100, 84], escuro:[92, 74, 60], claro:[146, 126, 106], salpico:[164, 154, 138], raro:.035, semente:29},
};

function sorteio(semente) {   // mulberry32
  let a = semente >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ruído suave que emenda nas bordas: `celulas` valores por lado, interpolados
function ruidoSuave(tam, celulas, rnd) {
  const g = new Float32Array(celulas * celulas); for (let i = 0; i < g.length; i++) g[i] = rnd();
  const out = new Float32Array(tam * tam), suave = t => t * t * (3 - 2 * t);
  for (let y = 0; y < tam; y++) {
    const fy = y / tam * celulas, y0 = Math.floor(fy), ty = suave(fy - y0), y1 = (y0 + 1) % celulas;
    for (let x = 0; x < tam; x++) {
      const fx = x / tam * celulas, x0 = Math.floor(fx), tx = suave(fx - x0), x1 = (x0 + 1) % celulas;
      const a = g[y0 * celulas + x0], b = g[y0 * celulas + x1], c = g[y1 * celulas + x0], d = g[y1 * celulas + x1];
      out[y * tam + x] = a + (b - a) * tx + (c - a + (a - b + d - c) * tx) * ty;
    }
  }
  return out;
}

// RGBA: a cor do grão em RGB e a variação larga (manchas de alguns metros) no alfa. Sempre o mesmo desenho para a mesma semente.
export function gerarGraos({base, escuro, claro, salpico, raro = .03, semente = 1}, tam = CHAO_TAM) {
  const rnd = sorteio(semente), n = tam * tam;
  const branco = new Float32Array(n); for (let i = 0; i < n; i++) branco[i] = rnd() * 2 - 1;
  const tufos = ruidoSuave(tam, tam / 4, rnd), manchas = ruidoSuave(tam, 6, rnd), manchas2 = ruidoSuave(tam, 13, rnd);
  const px = new Uint8Array(n * 4), em = (x, y) => ((y + tam) % tam) * tam + (x + tam) % tam;
  for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) {
    const i = y * tam + x;
    // fio de capim: cada ponto puxa um pouco dos dois de cima (risquinhos curtos), mais um tufo de 4 pontos
    let v = branco[i] * .62 + branco[em(x, y - 1)] * .3 + branco[em(x, y - 2)] * .14 + (tufos[i] * 2 - 1) * .42;
    v = Math.max(-1, Math.min(1, v * 1.05));
    const alvo = v < 0 ? escuro : claro, k = Math.abs(v);
    let r = base[0] + (alvo[0] - base[0]) * k, g = base[1] + (alvo[1] - base[1]) * k, b = base[2] + (alvo[2] - base[2]) * k;
    if (rnd() < raro) { const q = .45 + rnd() * .4; r += (salpico[0] - r) * q; g += (salpico[1] - g) * q; b += (salpico[2] - b) * q; }
    px[i * 4] = Math.round(r); px[i * 4 + 1] = Math.round(g); px[i * 4 + 2] = Math.round(b);
    px[i * 4 + 3] = Math.round(255 * Math.max(0, Math.min(1, manchas[i] * .68 + manchas2[i] * .32)));
  }
  return px;
}

// o material de um chão: Lambert (como o resto do kit), com as coordenadas da textura tiradas da posição no mundo
export function materialDoChao(THREE, nome, anisotropia = 1) {
  const tex = new THREE.DataTexture(gerarGraos(CHAO_CORES[nome]), CHAO_TAM, CHAO_TAM, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true;
  tex.anisotropy = Math.max(1, Math.min(4, anisotropia)); tex.needsUpdate = true;
  // o chão vai um fio para trás no teste de profundidade: manchas, poças e pedras deitadas em cima dele nunca piscam
  const recuo = nome === 'M_Grama' ? 2 : 1;
  const m = new THREE.MeshLambertMaterial({map:tex, polygonOffset:true, polygonOffsetFactor:recuo, polygonOffsetUnits:recuo});
  m.name = nome;
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec4 rpNoMundo = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        rpNoMundo = instanceMatrix * rpNoMundo;
      #endif
      rpNoMundo = modelMatrix * rpNoMundo;
      vMapUv = rpNoMundo.xz * ${(1 / CHAO_METROS).toFixed(6)};`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
      vec4 rpGrao = texture2D( map, vMapUv );
      float rpMancha = texture2D( map, vMapUv * 0.113 + vec2( 0.37, 0.61 ) ).a;
      diffuseColor.rgb *= rpGrao.rgb * ( 0.88 + 0.24 * rpMancha );`);
  };
  m.customProgramCacheKey = () => 'rp-chao';
  return m;
}

export function materiaisDoChao(THREE, anisotropia = 1) {
  const out = {}; for (const nome of Object.keys(CHAO_CORES)) out[nome] = materialDoChao(THREE, nome, anisotropia);
  return out;
}
