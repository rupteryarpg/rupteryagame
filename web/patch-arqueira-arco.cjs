// Arqueira: tiro de arqueiro de verdade (animações novas em src/modelos/Arqueira.glb, feitas por
// ferramentas/animacoes/arqueira-arco.mjs). De lado para o alvo, braço do arco esticado na direção da flecha,
// cabeça olhando para onde a flecha vai; a mão de trás busca a próxima flecha na aljava das costas.
// - entre um tiro e outro ela segura o arco no alto com a flecha encaixada (antes voltava à pose de descanso e o
//   arco descia deitado a cada tiro); depois de um ataque básico ela segura a mira por 1,3 s;
// - a flecha na mão some no disparo e volta quando ela encaixa a próxima (nock_s);
// - os clipes de cima foram feitos com o quadril reto: tocando sobre as pernas de Idle/Walk/Run, o tronco desfaz o
//   giro do quadril (e boa parte da inclinação) para a flecha sair para onde ela olha. Vale também para os outros jogadores.
const fs = require('fs');
let s = fs.readFileSync('src/main.js', 'utf8');
function trocar(a, b, nome) {
  const n = s.split(a).length - 1;
  if (n !== 1) throw new Error(`[arqueira-arco] ${nome}: ${n} ocorrências`);
  s = s.replace(a, () => b);
}

trocar('if (heroi.anim.camadas) heroi.anim.setMira(mirando && !arq); // a arqueira não segura a mira depois do tiro: volta para a pose base',
  'if (heroi.anim.camadas) heroi.anim.setMira(mirando); // a arqueira segura o arco no alto, flecha encaixada, entre um tiro e outro',
  'arco no alto entre os tiros');
trocar('v = ac.time < ev[EV_MAO[clip][0]]; } // depois do disparo o arco fica vazio (ela volta para a pose base)',
  'v = ac.time < ev.release_s || (ev.nock_s !== undefined && ac.time >= ev.nock_s); } // vazio do disparo até encaixar a próxima flecha',
  'flecha na mão');
trocar('H.miraAte = T + preparo + .3;', "H.miraAte = T + preparo + (heroi.nome === 'Arqueira' ? 1.3 : .3);", 'arqueira segura a mira entre os básicos');
trocar('heroi.g.position.copy(H.pos); heroi.g.rotation.y = H.rot; heroi.anim.update(dt);',
  'heroi.g.position.copy(H.pos); heroi.g.rotation.y = H.rot; heroi.anim.update(dt); rpAprumarArqueira(heroi);',
  'tronco reto (eu)');
trocar('r.obj.g.rotation.y=r.rot;r.obj.anim.update(dt);', 'r.obj.g.rotation.y=r.rot;r.obj.anim.update(dt);rpAprumarArqueira(r.obj);', 'tronco reto (outros)');
trocar('function flechaNaMao() {', `// tronco da arqueira sem o giro do quadril das pernas de baixo (só enquanto o clipe de tiro está tocando)
const rpArqQ = [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()], rpArqV = new THREE.Vector3(), rpArqId = new THREE.Quaternion();
function rpAprumarArqueira(h) {
  const a = h?.anim; if (!a?.camadas || h.nome !== 'Arqueira') return;
  const o = h.rpOssos || (h.rpOssos = {quadril:h.sock('Hips'), tronco:h.sock('Spine'), base:new THREE.Quaternion(), ultimo:null});
  if (!o.quadril || !o.tronco) return;
  // o mixer só regrava o osso quando o valor do clipe muda: se ele não regravou, volta ao valor do clipe antes de corrigir
  // (senão a correção se acumula quadro a quadro e ela vai girando)
  const t = o.tronco.quaternion;
  if (o.ultimo && t.equals(o.ultimo)) t.copy(o.base); else o.base.copy(t);
  const clip = a.full ? null : a.cima || (a.mira ? 'Aim' : null), ac = clip && a.a['U:' + clip], w = ac ? Math.min(1, ac.w) : 0;
  if (w < .01) { o.ultimo = null; return; }
  const qh = o.quadril.quaternion, [giro, fica, novo] = rpArqQ;
  rpArqV.set(0, 0, 1).applyQuaternion(qh);
  giro.setFromAxisAngle(Y, -Math.atan2(rpArqV.x, rpArqV.z));
  fica.copy(rpArqId).slerp(giro.multiply(qh), .3);                     // fica só 30% da inclinação, nada do giro
  novo.copy(qh).invert().multiply(fica).multiply(o.tronco.quaternion); // tronco = quadril⁻¹ · o que fica · tronco do clipe
  t.slerp(novo, w);
  (o.ultimo || (o.ultimo = new THREE.Quaternion())).copy(t);
}
function flechaNaMao() {`, 'função do tronco reto');
fs.writeFileSync('src/main.js', s);
console.log('[arqueira-arco] ok: arco no alto entre os tiros, flecha na mão até soltar e de novo ao encaixar, tronco mirando certo');
