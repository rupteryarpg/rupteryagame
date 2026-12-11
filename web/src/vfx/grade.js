// Correção de cor "RPG sombrio" (depois do OutputPass, em sRGB): nitidez leve para tirar o aspecto desfocado,
// contraste em curva S, saturação contida, sombras puxadas para o azul-arroxeado e luzes para o âmbar, pretos mais
// fundos, vinheta e um grão bem fino. Os valores de cada mapa podem ajustar o padrão (MAPAS[id].grade).
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const GRADE_PADRAO = {contraste:1.14, saturacao:.92, nitidez:.38, vinheta:.42, grao:.022, split:.11, pretos:.035,
  sombra:[.16, .2, .36], luz:[1.0, .78, .52]};

export function criarGrade(THREE) {
  const pass = new ShaderPass({
    uniforms:{tDiffuse:{value:null}, texel:{value:new THREE.Vector2(1 / 1024, 1 / 1024)}, aspecto:{value:1}, tempo:{value:0},
      contraste:{value:GRADE_PADRAO.contraste}, saturacao:{value:GRADE_PADRAO.saturacao}, nitidez:{value:GRADE_PADRAO.nitidez},
      vinheta:{value:GRADE_PADRAO.vinheta}, grao:{value:GRADE_PADRAO.grao}, split:{value:GRADE_PADRAO.split}, pretos:{value:GRADE_PADRAO.pretos},
      sombra:{value:new THREE.Vector3(...GRADE_PADRAO.sombra)}, luz:{value:new THREE.Vector3(...GRADE_PADRAO.luz)}},
    vertexShader:'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:`uniform sampler2D tDiffuse; uniform vec2 texel; uniform float aspecto, tempo, contraste, saturacao, nitidez, vinheta, grao, split, pretos;
      uniform vec3 sombra, luz; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec4 t = texture2D(tDiffuse, vUv); vec3 c = t.rgb;
        // nitidez: máscara de desfoque com os quatro vizinhos
        vec3 n = texture2D(tDiffuse, vUv + vec2(texel.x, 0.0)).rgb + texture2D(tDiffuse, vUv - vec2(texel.x, 0.0)).rgb
               + texture2D(tDiffuse, vUv + vec2(0.0, texel.y)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, texel.y)).rgb;
        c = max(c + (c - n * .25) * nitidez, 0.0);
        float l = dot(c, vec3(.2126, .7152, .0722));
        // saturação contida (os vermelhos e os brilhos fortes guardam mais cor)
        float guarda = smoothstep(.15, .6, c.r - max(c.g, c.b)) * .5 + smoothstep(.85, 1.2, l) * .3;
        c = mix(vec3(l), c, saturacao + (1.0 - saturacao) * guarda);
        // curva S de contraste em volta do meio-tom
        c = clamp((c - .42) * contraste + .42, 0.0, 1.0);
        c = mix(c, c * c * (3.0 - 2.0 * c), .25);
        // tons divididos: sombras frias, luzes quentes
        float ws = 1.0 - smoothstep(.0, .45, l), wl = smoothstep(.5, 1.0, l);
        c += (sombra - .25) * ws * split * 1.6;
        c = mix(c, c * luz * 1.2, wl * split * 1.6);
        // pretos mais fundos
        c = max(c - pretos, 0.0) / (1.0 - pretos);
        // vinheta (corrigida pelo formato da tela)
        vec2 d = (vUv - .5) * vec2(aspecto, 1.0);
        c *= 1.0 - vinheta * smoothstep(.32, .95, length(d) * 1.05);
        // grão fino
        c += (hash(vUv * vec2(1931.0, 1373.0) + tempo) - .5) * grao;
        gl_FragColor = vec4(clamp(c, 0.0, 1.0), t.a);
      }`,
  });
  pass.material.name = 'GradeRupterya';
  return {
    pass,
    tamanho(w, h, pr) { pass.uniforms.texel.value.set(1 / (w * pr), 1 / (h * pr)); pass.uniforms.aspecto.value = w / h; },
    quadro(t) { pass.uniforms.tempo.value = t % 100; },
    // valores do mapa (os que faltam voltam ao padrão)
    mapa(cfg = {}) {
      const g = {...GRADE_PADRAO, ...cfg}, u = pass.uniforms;
      for (const k of ['contraste', 'saturacao', 'nitidez', 'vinheta', 'grao', 'split', 'pretos']) u[k].value = g[k];
      u.sombra.value.set(...g.sombra); u.luz.value.set(...g.luz);
    },
  };
}
