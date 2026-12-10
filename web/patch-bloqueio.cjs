// Aplica a colisao solida a caminhada. O dash e as habilidades continuam com regras proprias.
const fs=require('node:fs');
const p='src/main.js';let src=fs.readFileSync(p,'utf8');
function fix(nome,expressao,substituicao){let n=0;src=src.replace(expressao,()=>{n++;return substituicao});if(n!==1)throw Error('Nao localizei ponto unico: '+nome+' (encontrados '+n+')');console.log('[Colisao] '+nome+' OK')}
fix('importar colisao',/import \* as THREE from 'three';/,"import * as THREE from 'three';\nimport { bloquearPassagemPorCorpos } from './combate/colisao-corpos.js';");
fix('registrar origem do passo',/function atualizar\(dt\) \{/,"const ANTES_PASSO_SOLIDO = new THREE.Vector3();\nfunction atualizar(dt) {\n  let houveCaminhada = false;");
fix('marcar movimento do heroi',/if \(mag > \.1 && !preso\) \{ H\.pos\.x \+= ix \* H\.vel \* dt;/,"if (mag > .1 && !preso) { ANTES_PASSO_SOLIDO.copy(H.pos); houveCaminhada = true; H.pos.x += ix * H.vel * dt;");
fix('bloquear passagem apos cenario',/  resolver\(H\.pos, \.36\);\n  if \(heroi\.anim\.camadas\)/,"  resolver(H.pos, .36);\n  if (houveCaminhada && bloquearPassagemPorCorpos(ANTES_PASSO_SOLIDO, H.pos, esqs, .38)) {\n    if (Math.hypot(H.pos.x - ANTES_PASSO_SOLIDO.x, H.pos.z - ANTES_PASSO_SOLIDO.z) < .012 && AA.fase !== 'preparo') heroi.anim.setLoco('Idle');\n  }\n  if (heroi.anim.camadas)");
fs.writeFileSync(p,src);
