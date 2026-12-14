// Samurai: herói lutador de katana, kit todo de trovão.
// As habilidades deixam marcas de raio nos monstros (até 3, somem em 6 s) e outras estouram as marcas:
//   básico: a cada 3 golpes, 1 marca · Q Corte do Trovão: corte em cone que marca
//   W Passo do Relâmpago: avança no marcado mais perto do mouse e estoura as marcas, até 3 passos seguidos em 3 s
//   E Tambor de Raijin: estrondo em volta que marca todos · R O Último Suspiro: some e vira raio entre os monstros
// Roda no fim da cadeia do build (depois do patch-hunts), sobre o main.js e os módulos já montados.
const fs = require('fs');
const ler = f => fs.readFileSync(f, 'utf8');
function editar(arq, fn) { let s = ler(arq); s = fn(s); fs.writeFileSync(arq, s); }
function trocarEm(s, a, b, nome) {
  const n = s.split(a).length - 1;
  if (n !== 1) throw new Error(`[samurai] ${nome}: ${n} ocorrências`);
  return s.replace(a, () => b);
}
// --------------------------------------------------------------------------------------------- main.js
let s = ler('src/main.js');
if (s.includes("'Ninja', 'Samurai']")) { console.log('[samurai] já aplicado'); process.exit(0); }
const T_ = (a, b, nome) => { s = trocarEm(s, a, b, nome); };

T_("'Druida', 'Ninja']; // cada herói", "'Druida', 'Ninja', 'Samurai']; // cada herói", 'HEROIS');
T_("Ninja:'o Ninja'};", "Ninja:'o Ninja', Samurai:'o Samurai'};", 'NOME_HEROI');
T_("const Nj = {ocupado:0, preso:0, combo:0, fimGolpe:-9, dash:null, veneno:-99, venenoOn:false, ult:null};",
  "const Nj = {ocupado:0, preso:0, combo:0, fimGolpe:-9, dash:null, veneno:-99, venenoOn:false, ult:null};\n" +
  "const Sm = {ocupado:0, preso:0, dash:null, passos:0, janela:0, fila:false, golpes:0, vento:-99, ult:null, qN:0, som:0};", 'estado Sm');
T_("    {nome:'Emboscada das sombras', tecla:'R', ico:'R', cd:26, f:() => emboscada(), sup:true, curto:'Sombras'},\n  ],",
  "    {nome:'Emboscada das sombras', tecla:'R', ico:'R', cd:26, f:() => emboscada(), sup:true, curto:'Sombras'},\n  ],\n" +
  "  Samurai: [\n" +
  "    {nome:'Corte do Trovão', tecla:'Q', ico:'Q', cd:3, f:() => corteTrovao(), curto:'Corte'},\n" +
  "    {nome:'Passo do Relâmpago', tecla:'W', ico:'W', cd:7, f:() => passoTrovao(), curto:'Passo'},\n" +
  "    {nome:'Tambor de Raijin', tecla:'E', ico:'E', cd:10, f:() => tamborRaijin(), cls:'trovao', curto:'Tambor'},\n" +
  "    {nome:'O Último Suspiro', tecla:'R', ico:'R', cd:26, f:() => ultimoSuspiro(), sup:true, curto:'Suspiro'},\n" +
  "  ],", 'HAB');
T_("  Ninja:{basico:BASE_HEROI.Ninja.alcanceBasico, habilidades:[2.3, 7, 0, 10]}\n};",
  "  Ninja:{basico:BASE_HEROI.Ninja.alcanceBasico, habilidades:[2.3, 7, 0, 10]},\n  Samurai:{basico:BASE_HEROI.Samurai.alcanceBasico, habilidades:[3, 6, 3.5, 10]}\n};", 'ALCANCE');
T_("  Ninja:['adagas até 2,3 m', 'avanço até 7 m', 'pessoal', 'alvos até 10 m']\n};",
  "  Ninja:['adagas até 2,3 m', 'avanço até 7 m', 'pessoal', 'alvos até 10 m'],\n  Samurai:['corte até 3 m', 'passo até 6 m (3 vezes)', 'estrondo de 3,5 m', 'alvos até 10 m']\n};", 'ALCANCE_DESC');
T_("Cowboy:1.30, Arqueira:1.30};\nfunction tocarHabilidadeQ", "Cowboy:1.30, Arqueira:1.30, Samurai:1.20};\nfunction tocarHabilidadeQ", 'VEL_HABILIDADE_Q');
T_("  Ninja:{preparo:.26, clips:['Basic1', 'Basic2'], velho:'Stab1'},\n};",
  "  Ninja:{preparo:.26, clips:['Basic1', 'Basic2'], velho:'Stab1'},\n  Samurai:{preparo:.28, clips:['Basic1', 'Basic2'], velho:'Basic1'},\n};", 'BASICO');
T_("(n === 'Ninja' && ocupadoNj()); };", "(n === 'Ninja' && ocupadoNj()) || (n === 'Samurai' && ocupadoSm()); };", 'ocupadoBasico');
T_("    golpeVisual(n, H.pos, H.rot, alvo.g.position, AA.k);\n",
  "    golpeVisual(n, H.pos, H.rot, alvo.g.position, AA.k);\n    if (n === 'Samurai') basicoSamurai(alvo);\n", 'básico marca');
T_("  else { ventoSoco(ponto.clone().addScaledVector(f, -.55), f, .7); }",
  "  else if (n === 'Samurai') { arcoEspada(pos, rot + (k ? .3 : -.3), 2.2, .85, 'aco', 1.05, .2, 0, .45, k ? -1 : 1); FX.impacto(ponto, 'trovao', .6, f); }\n" +
  "  else { ventoSoco(ponto.clone().addScaledVector(f, -.55), f, .7); }", 'golpeVisual');
// W: até 3 passos seguidos; os passos 2 e 3 não pagam mana nem reiniciam a recarga
T_("  if (!semRecarga && T < pronto[n][i]) { negar(i); return; }\n  const custo = custoMana(CUSTO,n,i);",
  "  const smRe = n === 'Samurai' && i === 1 && smRecast();\n  if (!semRecarga && T < pronto[n][i] && !smRe) { negar(i); return; }\n  const custo = smRe ? 0 : custoMana(CUSTO,n,i);", 'usar recarga');
T_("    if (h.cd) { cdUsado[n][i] = semRecarga", "    if (h.cd && !smRe) { cdUsado[n][i] = semRecarga", 'usar cd');
T_("  Ninja:['adagas', 'passo relâmpago', 'veneno', 'emboscada'],\n}).map",
  "  Ninja:['adagas', 'passo relâmpago', 'veneno', 'emboscada'],\n  Samurai:['corte do trovão', 'passo do relâmpago', 'tambor de raijin', 'último suspiro'],\n}).map", 'AJUDA');
T_("  Ninja:'Adagas, veneno e seis sombras'};", "  Ninja:'Adagas, veneno e seis sombras', Samurai:'Katana, marcas de raio e o último suspiro'};", 'SUB');
T_("  pararNinja();\n  if (montado) montar(false);", "  pararNinja(); pararSamurai();\n  if (montado) montar(false);", 'trocarJa');
T_("Dr.curaAte = Math.min(Dr.curaAte, T); pararNinja();", "Dr.curaAte = Math.min(Dr.curaAte, T); pararNinja(); pararSamurai();", 'morte');
T_("    || (n === 'Ninja' && ocupadoNj());\n}", "    || (n === 'Ninja' && ocupadoNj()) || (n === 'Samurai' && ocupadoSm());\n}", 'heroiOcupado');
T_("  Ninja:[{t:'cone', a:80}, {t:'avanco'}, {t:'pessoal', r:0}, {t:'cone', a:130}],\n};",
  "  Ninja:[{t:'cone', a:80}, {t:'avanco'}, {t:'pessoal', r:0}, {t:'cone', a:130}],\n  Samurai:[{t:'cone', a:70}, {t:'avanco'}, {t:'pessoal', r:3.5}, {t:'pessoal', r:10}],\n};", 'FORMA_HAB');
T_("  // ---- itens com os atributos novos (velocidade de ataque",
  "  // Samurai\n" +
  "  katana_ronin:{nome:'Katana do Ronin', tipo:'arma', classe:'Samurai', rar:'incomum', ic:'SM_Item_Sword_Long_01', st:{dano:10, danoBase:2, velAtq:4, critico:3}, txt:'Lâmina sem dono e sem mestre. Corta do mesmo jeito.'},\n" +
  "  katana_tempestade:{nome:'Katana da Tempestade', tipo:'arma', classe:'Samurai', rar:'epico', ic:'SM_Item_Sword_Oath_01', st:{dano:22, danoBase:4, velAtq:6, critico:6}, txt:'Forjada numa noite de trovoada. O aço ainda estala quando chove.'},\n" +
  "  katana_raiju:{nome:'Raijū, a Fera do Trovão', tipo:'arma', classe:'Samurai', rar:'lendario', ic:'SM_Item_Sword_Executioner_01', st:{dano:26, danoBase:5, velAtq:6, critico:12, danoCritico:35}, txt:'Dizem que um raio caiu na bainha e ficou morando lá dentro.'},\n" +
  "  chapeu_palha:{nome:'Chapéu de Palha Largo', tipo:'cabeca', classe:'Samurai', rar:'incomum', ic:'SM_Item_Hat_Straw_01', st:{vida:12, defesa:2}, txt:'Protege do sol, da chuva e de olhares curiosos.'},\n" +
  "  faixa_tempestade:{nome:'Faixa da Tempestade', tipo:'cabeca', classe:'Samurai', rar:'raro', ic:'SM_Item_Headband_Temple_01', st:{vida:14, dano:3, critico:3}, txt:'Amarrada bem firme. O cabelo fica em pé mesmo assim.'},\n" +
  "  do_lamelar:{nome:'Dō Laqueado', tipo:'peito', classe:'Samurai', rar:'incomum', ic:'SM_Item_Vest_Lamellar_01', st:{vida:20, defesa:5}, txt:'Placas de laca vermelha amarradas com seda. Barulhento, mas segura o tranco.'},\n" +
  "  haori_trovao:{nome:'Haori do Trovão', tipo:'peito', classe:'Samurai', rar:'epico', ic:'SM_Item_Robe_Master_01', st:{vida:30, defesa:6, vel:3}, txt:'Bordado com nuvens de tempestade. Quem veste nunca se molha.'},\n" +
  "  cabaca_sake:{nome:'Cabaça de Saquê', tipo:'secundaria', classe:'Samurai', rar:'comum', ic:'SM_Item_Gourd_01', st:{vida:10}, txt:'Um gole antes da luta. Dois depois.'},\n" +
  "  bracadeiras_trovao:{nome:'Braçadeiras do Trovão', tipo:'secundaria', classe:'Samurai', rar:'raro', ic:'SM_Item_Bracers_Thunder_01', st:{defesa:3, velAtq:5}, txt:'Faíscas azuis correm pelo couro a cada golpe.'},\n" +
  "  hakama_seda:{nome:'Hakama de Seda', tipo:'pernas', classe:'Samurai', rar:'comum', ic:'SM_Item_Pants_Silk_01', st:{vida:8, vel:2}, txt:'Sete pregas, sete virtudes. Ninguém lembra das sete.'},\n" +
  "  suneate_ferro:{nome:'Suneate de Ferro', tipo:'pernas', classe:'Samurai', rar:'raro', ic:'SM_Item_Greaves_Steel_01', st:{vida:15, defesa:3, vel:2}, txt:'Caneleiras de ferro batido. Chutar um samurai dói em quem chuta.'},\n" +
  "  geta_madeira:{nome:'Geta de Madeira', tipo:'pes', classe:'Samurai', rar:'comum', ic:'SM_Item_Geta_01', st:{vel:4}, txt:'Toc, toc, toc. O inimigo sempre sabe que você está chegando.'},\n" +
  "  waraji_vento:{nome:'Waraji do Vento', tipo:'pes', classe:'Samurai', rar:'epico', ic:'SM_Item_Sandals_Vine_01', st:{vel:9, velAtq:4}, txt:'Sandálias de palha trançada com fio de nuvem. Mal tocam o chão.'},\n" +
  "  // ---- itens com os atributos novos (velocidade de ataque", 'ITENS');
T_("Ninja:'SM_Item_Daggers_Twin_01'};", "Ninja:'SM_Item_Daggers_Twin_01', Samurai:'SM_Item_Sword_Long_01'};", 'ARMA_SOMBRA');
T_("  Ninja:[10, 15, 20, 45]};", "  Ninja:[10, 15, 20, 45], Samurai:[10, 15, 20, 45]};", 'CUSTO');
T_("Depois o ninja volta.'],\n};",
  "Depois o ninja volta.'],\n" +
  "  Samurai:['Corte em cone à frente (até 3 m): 40 e 1 marca de raio em cada monstro atingido.',\n" +
  "    'Avança até o monstro marcado mais perto do mouse (até 6 m): 32 em quem estiver no caminho e estoura as marcas (28 por marca). Aperte de novo para mais um passo, até 3 em 3 s.',\n" +
  "    'Estrondo em volta (3,5 m): 45 de dano, 1 marca de raio em todos e +20% de velocidade por 3 s.',\n" +
  "    'Some e vira raio: atravessa até 5 monstros a até 10 m (os marcados primeiro), 140 em cada, estourando as marcas. Volta com um estrondo que marca todos por perto.'],\n};", 'DESC');
T_("  Ninja: [null, {onde:'na linha da corrida (3,5 a 7 m)', min:1}, {onde:'perto (até 5 m)', min:2}, {onde:'à frente (até 10 m)', min:3}],\n};",
  "  Ninja: [null, {onde:'na linha da corrida (3,5 a 7 m)', min:1}, {onde:'perto (até 5 m)', min:2}, {onde:'à frente (até 10 m)', min:3}],\n" +
  "  Samurai: [null, {onde:'com marca de raio (até 6 m)', min:1}, {onde:'perto (até 3,5 m)', min:2}, {onde:'em volta (até 10 m)', min:3}],\n};", 'REGRAS_HAB');
T_("Ninja:{arma:'adagas_gemeas', cabeca:'capuz_ninja', peito:'gi_noturno'}},",
  "Ninja:{arma:'adagas_gemeas', cabeca:'capuz_ninja', peito:'gi_noturno'}, Samurai:{arma:'katana_ronin', cabeca:'chapeu_palha', peito:'do_lamelar'}},", 'equip inicial');
T_("Ar.recuo||Nj.dash)", "Ar.recuo||Nj.dash||Sm.dash)", 'rpMovLocal');
T_("  Ninja:   {longe:1.2},\n", "  Ninja:   {longe:1.2},\n  Samurai: {longe:1.3},\n", 'PERFIL_AUTO');
T_("heroi.nome === 'Monge' || heroi.nome === 'Ninja';", "heroi.nome === 'Monge' || heroi.nome === 'Ninja' || heroi.nome === 'Samurai';", 'rpCorpo');
T_("  } else {\n    if (Mo.ocupado > T || Mo.salto) return;",
  "  } else if (n === 'Samurai') {\n" +
  "    if (ocupadoSm()) return;\n" +
  "    if (usa(3) && ate(10) >= min(3)) { mirar(p); usar(3); return; }\n" +
  "    if (usa(2) && ate(3.5) >= min(2)) { usar(2); return; }\n" +
  "    if (usa(1)) { const m = vivos.filter(e => marcasRaio(e) > 0 && d2(e.g.position, H.pos) < 6).length; if (m >= min(1)) { mirar(alvoPassoDe(p)?.g.position || p); usar(1); return; } }\n" +
  "    if (d < 3 && T >= pronto.Samurai[0] && podeGastarMana(H, custoMana(CUSTO, 'Samurai', 0)) && liberada(0)) { mirar(p); usar(0); return; }\n" +
  "    if (d < 2.6) ataqueAutoPadrao(alvo);\n" +
  "  } else {\n    if (Mo.ocupado > T || Mo.salto) return;", 'auto');
T_("  else if (nin && Nj.dash) passoDashNinja(dt);", "  else if (nin && Nj.dash) passoDashNinja(dt);\n  else if (heroi.nome === 'Samurai' && Sm.dash) passoDashSm(dt);", 'movimento dash');
T_("|| (dru && Dr.preso > T) || (nin && (Nj.preso > T || !!Nj.ult));",
  "|| (dru && Dr.preso > T) || (nin && (Nj.preso > T || !!Nj.ult)) || (heroi.nome === 'Samurai' && (Sm.preso > T || !!Sm.ult));", 'preso');
T_("(nin && Nj.ocupado > T) ? .55 : 1;", "(nin && Nj.ocupado > T) ? .55 : (heroi.nome === 'Samurai' && Sm.ocupado > T) ? .5 : 1;", 'lentoH');
T_("nin && Nj.veneno > T && mel(2) >= 3 ? 1.2 : 1}", "nin && Nj.veneno > T && mel(2) >= 3 ? 1.2 : heroi.nome === 'Samurai' && Sm.vento > T ? 1.2 : 1}", 'velocidade');
T_("efeitosNinja(dt); atualizarFlechas(dt);", "efeitosNinja(dt); efeitosSamurai(dt); atualizarFlechas(dt);", 'efeitos');
T_("{fim:Nj.veneno, dur:VENENO.dur, txt:'Adagas envenenadas', cls:'veneno'} : null;",
  "{fim:Nj.veneno, dur:VENENO.dur, txt:'Adagas envenenadas', cls:'veneno'}\n    : heroi.nome === 'Samurai' && Sm.vento > T ? {fim:Sm.vento, dur:3, txt:'Tambor de Raijin · +20% de velocidade', cls:'trovao'} : null;", 'buff');
// a dupla vê os golpes do samurai (só o desenho; o dano é de quem lançou)
T_("  } else {\n    if (m.k === 0) { const c=Number.isInteger(m.c)&&m.c>=0&&m.c<3?m.c:0,clip= ['Palm1'",
  "  } else if (r.heroi === 'Samurai') {\n" +
  "    if (m.k === 0) { o.anim.tocar('Slash', .05); programar(.35, () => { if (ainda()) { arcoEspada(r.pos, r.rot, 2.8, 1, 'trovao', 1.1, .22, 0, .5, 1); FX.faiscas(r.pos.clone().addScaledVector(frente(r.rot), 1.5).setY(1), 'trovao', 6, 1); } }); }\n" +
  "    else if (m.k === 1) { o.anim.tocar('Dash', .03); programar(.25, () => { if (ainda()) { raioEntre(r.pos.clone().addScaledVector(frente(r.rot), -2.5).setY(1), r.pos.clone().setY(1), .04, .22, 6); ecoSmDe(o, r.pos, r.rot); } }); }\n" +
  "    else if (m.k === 2) { o.anim.tocar('Gust', .05); programar(.4, () => { if (ainda()) { FX.onda(r.pos, 3.5, 'trovao', .45); raioCai(r.pos, 1); } }); }\n" +
  "    else { o.anim.tocar('Iai', .05); programar(.35, () => { if (ainda()) { raioCai(r.pos, 1.3); FX.clarao(r.pos.clone().setY(1), 1.4, 'trovao', .15); } }); }\n" +
  "  } else {\n    if (m.k === 0) { const c=Number.isInteger(m.c)&&m.c>=0&&m.c<3?m.c:0,clip= ['Palm1'", 'remoto');

// ---- o bloco do samurai entra antes das marcas em cima dos monstros
const BLOCO = String.raw`
// ---------------------------------------------------------------- Samurai: katana e trovão (marcas de raio que estouram)
const SM_CLIPS = () => META.Samurai?.clips || {};
const RAIO_MAX = 3, RAIO_DUR = 6, RAIO_DANO = 28, SM_Q_DANO = 40, SM_DASH_DANO = 32, SM_ULT_DANO = 140;
const ocupadoSm = () => Sm.ocupado > T || !!Sm.dash || !!Sm.ult;
const smRecast = () => Sm.passos > 0 && Sm.passos < 3 && T < Sm.janela && heroi?.nome === 'Samurai' && H.vivo;
// toca o clipe e acelera para o golpe sair em "quer" segundos (os clipes da biblioteca são lentos para um herói)
function tocarSm(clip, fade, hit, quer) {
  const dur = heroi.anim.tocar(clip, fade), vel = hit && quer ? Math.max(1, hit / quer) : 1;
  const a = heroi.anim.a[clip]; if (a) a.timeScale = vel;
  return {dur, vel};
}
function somTrovao(forca = 1) { if (T - Sm.som < .12) return; Sm.som = T; rpMusica?.efeito('Samurai', forca > 1 ? 'trovaoForte' : 'trovao'); }
// ---- marcas de raio: ϟ em cima do monstro, uma por acúmulo
function marcasRaio(e) { const r = e?.rpRaio; return r && r.ate > T && !e.morto ? r.n : 0; }
function desenhaRaio(e) {
  const r = e.rpRaio; if (!r) return;
  if (!r.mk || !r.mk.el.isConnected || !marcas.includes(r.mk)) { const m = document.createElement('em'); m.className = 'raio'; popEl.appendChild(m); r.mk = {el:m, e}; marcas.push(r.mk); }
  r.mk.el.textContent = 'ϟ'.repeat(r.n); r.mk.el.dataset.n = r.n;
}
function tirarRaio(e) {
  const r = e.rpRaio; if (!r) return;
  if (r.mk) { r.mk.el.remove(); const i = marcas.indexOf(r.mk); if (i >= 0) marcas.splice(i, 1); }
  e.rpRaio = null;
}
function poeRaio(e, n = 1) {
  if (!e || e.morto || e.estado === 'subindo' || n <= 0) return;
  const r = e.rpRaio && e.rpRaio.ate > T ? e.rpRaio : (tirarRaio(e), e.rpRaio = {n:0, ate:0, mk:null});
  r.n = Math.min(RAIO_MAX, r.n + n); r.ate = T + RAIO_DUR; desenhaRaio(e);
  if (!semTela) FX.faiscas(e.g.position.clone().setY(1.4), 'trovao', 3 + r.n, .5);
}
// estoura as marcas: um raio cai no monstro, 28 por marca (mais com melhoria). Devolve quantas estouraram.
function estourarMarcas(e, extra = 0) {
  const n = marcasRaio(e); if (!n) return 0;
  tirarRaio(e); raioCai(e.g.position, .8 + n * .2);
  e.dano(Math.round((RAIO_DANO + (mel(1) >= 1 ? 6 : 0)) * n * (1 + extra)), n >= RAIO_MAX, false, '#bfe4ff');
  tremor = Math.max(tremor, .06 + n * .03); somTrovao(n >= RAIO_MAX ? 2 : 1);
  return n;
}
// ---- o raio: segmentos finos em zigue-zague, brancos e azuis, que apagam rápido
const matRaioSm = new THREE.MeshBasicMaterial({color:new THREE.Color('#d8ecff').multiplyScalar(2.6), transparent:true, toneMapped:false});
const matRaioSm2 = new THREE.MeshBasicMaterial({color:new THREE.Color('#5aa8ff').multiplyScalar(1.8), transparent:true, toneMapped:false, depthWrite:false});
function segRaio(a, b, esp, dur, mat = matRaioSm) {
  const len = a.distanceTo(b); if (len < .01) return;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(esp, esp, len, 4).rotateX(Math.PI / 2), mat.clone());
  m.position.copy(a).lerp(b, .5); m.lookAt(b); scene.add(m); fx.push({g:m, t:0, dur, tipo:'tracer'});
}
function raioEntre(a, b, esp = .035, dur = .24, quebras = 7) {
  if (semTela) return;
  let ant = a.clone(); const des = Math.min(.45, a.distanceTo(b) * .08);
  for (let i = 1; i <= quebras; i++) {
    const u = i / quebras, p = a.clone().lerp(b, u);
    if (i < quebras) { p.x += rr(-des, des); p.y += rr(-des, des) * .7; p.z += rr(-des, des); }
    segRaio(ant, p, esp * (1 - u * .35), dur); segRaio(ant, p, esp * 2.6, dur * .7, matRaioSm2);
    if (i > 1 && i < quebras && Math.random() < .35) { const g = p.clone().add(new THREE.Vector3(rr(-.5, .5), rr(-.4, .2), rr(-.5, .5))); segRaio(p, g, esp * .5, dur * .8); }
    ant = p;
  }
  FX.clarao(b, .8, 'trovao', .12); FX.faiscas(b, 'trovao', 6, 1);
}
// raio que cai do céu num ponto do chão
function raioCai(p, k = 1) {
  if (semTela) return;
  const ch = new THREE.Vector3(p.x, .05, p.z), ceu = new THREE.Vector3(p.x + rr(-.6, .6), 7.5, p.z + rr(-.6, .6));
  raioEntre(ceu, ch, .05 * k, .28, 9); FX.onda(ch, 1.1 * k, 'trovao', .3); FX.clarao(ch.clone().setY(.9), 1.1 * k, 'trovao', .14);
  for (let i = 0; i < 6; i++) { const a = rr(0, 6.283), v = rr(2, 5) * k;
    FX.emitir('brilho', {x:ch.x, y:.3, z:ch.z, vx:Math.cos(a) * v, vy:rr(1, 4), vz:Math.sin(a) * v, g:6, vida:rr(.18, .32), s0:.3, s1:.06, forma:'streak', estica:5, orienta:true, pal:'trovao', modo:'some'}); }
}
function rastroTrovao(p, f) {
  FX.emitir('brilho', {x:p.x + rr(-.3, .3), y:rr(.4, 1.5), z:p.z + rr(-.3, .3), vx:-f.x * 7, vz:-f.z * 7, arr:4, vida:.2, s0:.42, s1:.08, forma:'streak', estica:8, orienta:true, pal:'trovao', a:.85, modo:'some'});
  if (Math.random() < .25) FX.faiscas(new THREE.Vector3(p.x, rr(.3, 1.4), p.z), 'trovao', 2, .6);
}
// ---- ecos azuis: a pose do samurai naquele instante, apagando (corrida e suprema)
const ECOS_SM = [];
function ecoSmPose(clip, t, p, rot) {
  if (semTela || !tpl.Samurai) return;
  let s = ECOS_SM.find(k => !k.ativa);
  if (!s) {
    if (ECOS_SM.length >= 12) return;
    const root = SkeletonUtils.clone(tpl.Samurai.scene), g = new THREE.Group(); g.add(root); scene.add(g);
    const mat = new THREE.MeshBasicMaterial({color:new THREE.Color('#8fcaff').multiplyScalar(1.5), transparent:true, depthWrite:false, toneMapped:false});
    root.traverse(o => { if (o.isMesh) { o.material = mat; o.frustumCulled = false; o.castShadow = false; } });
    const mixer = new THREE.AnimationMixer(root), acts = {};
    for (const c of tpl.Samurai.clips) { const a = mixer.clipAction(c); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; acts[c.name] = a; }
    s = {g, mat, mixer, acts, ativa:false}; ECOS_SM.push(s);
  }
  s.ativa = true; s.t = 0; s.dur = .4; s.g.visible = true; s.g.position.set(p.x, 0, p.z); s.g.rotation.y = rot;
  for (const a of Object.values(s.acts)) a.stop();
  const a = s.acts[clip] || s.acts.Idle;
  if (a) { a.reset(); a.play(); a.time = Math.min(Math.max(0, t), a.getClip().duration - .01); a.paused = true; }
  s.mixer.update(0);
}
function ecoSmDe(o, p, rot) { ecoSmPose('Dash', (SM_CLIPS().Dash?.seconds || .6) * .4, p, rot); }
// acerta quem está num cone à frente; devolve a lista de atingidos
function golpeSm(alcance, cone, dano, marca, empurrao = 0, critico = false) {
  const f = frente(H.rot), cosc = Math.cos(cone * Math.PI / 180), lista = [];
  for (const e of esqs) {
    if (e.morto || e.estado === 'subindo') continue;
    vTmp.copy(e.g.position).sub(H.pos); vTmp.y = 0; const d = vTmp.length();
    if (d > alcance + e.T.raio || (d > .35 && vTmp.normalize().dot(f) < cosc)) continue;
    e.dano(dano, false, false, '#e8f4ff', false, false, false, critico ? melCritico() : null);
    if (empurrao) e.empurrar(H.pos, empurrao);
    poeRaio(e, marca); FX.impacto(e.g.position.clone().setY(1.1), 'trovao', .7, f); lista.push(e);
  }
  return lista;
}
// básico: a cada 3 golpes que acertam, 1 marca no alvo
function basicoSamurai(alvo) { Sm.golpes = (Sm.golpes + 1) % 3; if (Sm.golpes === 0) poeRaio(alvo, 1); }
// 1: Corte do Trovão — corte em cone à frente: 40 e marca quem acerta
function corteTrovao() {
  if (!H.vivo || heroi.nome !== 'Samurai' || ocupadoSm()) return false;
  const ev = SM_CLIPS().Slash || {}, hit = ev.hit_s ?? .35;
  virarParaMira();
  const {dur, vel} = tocarSm('Slash', .05, hit, .3), tHit = hit / vel;
  Sm.ocupado = T + Math.min(dur / vel * .85, tHit + .3); Sm.preso = T + tHit + .05; Sm.qN++;
  const mq = mel(0), dano = Math.round(SM_Q_DANO * (mq >= 1 ? 1.25 : 1)), marca = mq >= 2 ? 2 : 1, linha = mq >= 3 && Sm.qN % 3 === 0;
  agendar(tHit, () => {
    if (heroi.nome !== 'Samurai' || !H.vivo) return;
    arcoEspada(H.pos, H.rot, 2.9, 1.05, 'trovao', 1.1, .24, 0, .5, 1); arcoEspada(H.pos, H.rot, 2.5, .9, 'aco', 1.0, .18, 0, .45, 1);
    const f = frente(H.rot); if (!semTela) for (let i = 0; i < 3; i++) FX.faiscas(H.pos.clone().addScaledVector(f, 1.2 + i * .6).setY(1.05), 'trovao', 4, .8);
    const ac = golpeSm(ev.range_m ?? 3, 70, dano, marca, .6);
    if (ac.length) { tremor = Math.max(tremor, .1); somTrovao(); }
    if (linha) linhaTrovao();
  });
  return true;
}
// Corte do Trovão, melhoria 3: um raio corre 7 m à frente rente ao chão
function linhaTrovao() {
  const f = frente(H.rot), fim = ateParede(H.pos, H.pos.clone().addScaledVector(f, 7));
  raioEntre(H.pos.clone().setY(.9), fim.clone().setY(.9), .05, .3, 10); FX.onda(fim, 1.2, 'trovao', .3);
  for (const e of esqs) { if (e.morto || e.estado === 'subindo' || distSeg(e.g.position, H.pos, fim) > .9 + e.T.raio) continue;
    e.dano(Math.round(SM_Q_DANO * .6), false, false, '#bfe4ff'); poeRaio(e, 1); }
  somTrovao();
}
// 2: Passo do Relâmpago (shunpo) — avança no monstro marcado mais perto do mouse (até 6 m) ou 4,5 m para o mouse;
// corta quem estiver no caminho e estoura as marcas. Aperte de novo para mais um passo: até 3 em 3 s.
function alvoPassoDe(mira) {
  let melhor = null, nota = Infinity;
  for (const e of esqs) {
    if (e.morto || e.estado === 'subindo' || !marcasRaio(e)) continue;
    const d = d2(e.g.position, H.pos); if (d > 6 + e.T.raio || d < .3 || !linhaLivre(H.pos, e.g.position)) continue;
    const k = d2(e.g.position, mira) - marcasRaio(e) * .4; if (k < nota) { nota = k; melhor = e; }
  }
  return melhor;
}
function passoTrovao() {
  if (!H.vivo || heroi.nome !== 'Samurai') return false;
  if (Sm.dash) { if (Sm.passos < 3) Sm.fila = true; return false; }
  if (Sm.ocupado > T || Sm.ult) return false;
  const recast = smRecast(); Sm.passos = recast ? Sm.passos + 1 : 1; Sm.janela = T + 3; Sm.fila = false;
  const ev = SM_CLIPS().Dash || {}, alvo = alvoPassoDe(H.mira);
  let dest;
  if (alvo) { const dir = new THREE.Vector3(alvo.g.position.x - H.pos.x, 0, alvo.g.position.z - H.pos.z); const d = dir.length(); dir.normalize();
    dest = ateParede(H.pos, H.pos.clone().addScaledVector(dir, d + alvo.T.raio + .8)); }
  else dest = ateParede(H.pos, noAlcance(H.mira, 4.5, 3));
  rpAnotarAlvo(dest); H.rot = H.alvoRot = angulo(dest);
  const {dur, vel} = tocarSm('Dash', .03, ev.cut_s ?? .43, .3);
  const ta = (ev.dash_s?.[0] ?? .05) / vel, tb = Math.max(ta + .12, (ev.dash_s?.[1] ?? .45) / vel);
  Sm.dash = {t:0, dur:dur / vel, ta, tb, vel, de:H.pos.clone(), para:dest, ja:new Set(), ant:H.pos.clone(), passo:Sm.passos, ecos:0};
  Sm.ocupado = T + dur / vel * .9; Sm.preso = T + dur / vel; H.iframes = tb + .1;
  if (!semTela) { FX.clarao(H.pos.clone().setY(1), .9, 'trovao', .1); FX.onda(H.pos, 1.2, 'trovao', .3); }
  somTrovao();
  return true;
}
function passoDashSm(dt) {
  const s = Sm.dash; s.t += dt; const u = Math.min(1, Math.max(0, (s.t - s.ta) / (s.tb - s.ta)));
  s.ant.copy(H.pos); H.pos.copy(s.de).lerp(s.para, u * u * (3 - 2 * u)); H.vel = 0;
  if (s.t > s.ta && s.t < s.tb + dt) {
    const f = frente(H.rot); if (!semTela) rastroTrovao(H.pos, f);
    while (s.ecos < 2 && u >= (s.ecos + 1) / 3) { s.ecos++; ecoSmPose('Dash', s.t * s.vel, H.pos, H.rot); }
    const md = mel(1), terceiro = s.passo === 3 && md >= 3, dano = Math.round(SM_DASH_DANO * (md >= 1 ? 1.25 : 1));
    for (const e of esqs) {
      if (e.morto || e.estado === 'subindo' || s.ja.has(e) || distSeg(e.g.position, s.ant, H.pos) > .9 + e.T.raio) continue;
      s.ja.add(e); const n = estourarMarcas(e, terceiro ? .5 : 0);
      if (!e.morto) e.dano(dano, terceiro, false, '#e8f4ff', false, false, false, terceiro ? melCritico() : null);
      if (n && md >= 2 && !melCaiu(e)) e.lentificar(1.5);
      if (terceiro && !melCaiu(e)) e.atordoar(1);
      FX.impacto(e.g.position.clone().setY(1.05), 'trovao', 1, f); arcoEspada(e.g.position, H.rot + Math.PI / 2, .9, .7, 'trovao', 1.05, .16, 0, .45, 1);
    }
  }
  if (s.t >= s.dur) {
    Sm.dash = null; FX.poeira(H.pos, 5, .4, 'poeira', .8);
    if (Sm.fila) { Sm.fila = false; if (smRecast()) usar(1); }
  }
}
// 3: Tambor de Raijin — estrondo em volta: 45, marca todos e empurra; +20% de velocidade por 3 s
function estrondo(p, r, dano, atordoa) {
  if (!semTela) { FX.onda(p, r, 'trovao', .45); FX.onda(p, r * .55, 'luz', .3); FX.clarao(p.clone().setY(1), 1.6, 'trovao', .18);
    for (let i = 0; i < 4; i++) { const a = rr(0, 6.283), d = rr(.8, r * .85); raioCai(new THREE.Vector3(p.x + Math.cos(a) * d, 0, p.z + Math.sin(a) * d), .6); } }
  tremor = Math.max(tremor, .18); somTrovao(2);
  for (const e of esqs) {
    if (e.morto || e.estado === 'subindo' || d2(e.g.position, p) > r + e.T.raio) continue;
    e.dano(dano, false, false, '#e8f4ff'); poeRaio(e, 1); e.empurrar(p, 1.4); if (atordoa && !melCaiu(e)) e.atordoar(1);
  }
}
function tamborRaijin() {
  if (!H.vivo || heroi.nome !== 'Samurai' || ocupadoSm()) return false;
  const ev = SM_CLIPS().Gust || {}, hit = ev.hit_s ?? .5, {vel} = tocarSm('Gust', .05, hit, .38), t = hit / vel;
  Sm.ocupado = T + t + .25; Sm.preso = T + t + .1;
  const me = mel(2), dano = Math.round(45 * (me >= 1 ? 1.25 : 1));
  if (!semTela) agendar(t * .5, () => { if (heroi.nome === 'Samurai' && H.vivo) FX.faiscas(H.pos.clone().setY(1.2), 'trovao', 8, 1); });
  agendar(t, () => {
    if (heroi.nome !== 'Samurai' || !H.vivo) return;
    estrondo(H.pos.clone(), 3.5, dano, me >= 2); Sm.vento = T + 3;
    if (me >= 3) agendar(.6, () => { if (heroi.nome === 'Samurai' && H.vivo) estrondo(H.pos.clone(), 3.5, Math.round(dano * .6), false); });
  });
  return true;
}
// 4: O Último Suspiro (suprema) — some num trovão; o raio passa por até 5 monstros (7 com melhoria), os marcados primeiro,
// 140 em cada estourando as marcas; volta com um estrondo que marca todos por perto
function alvosSuspiro(max) {
  const alc = ALCANCE.Samurai.habilidades[3];
  const perto = esqs.filter(e => !e.morto && e.estado !== 'subindo' && d2(e.g.position, H.pos) < alc && linhaLivre(H.pos, e.g.position));
  perto.sort((a, b) => (marcasRaio(b) - marcasRaio(a)) || (d2(a.g.position, H.pos) - d2(b.g.position, H.pos)));
  const escolhidos = perto.slice(0, max), rota = []; let de = H.pos;
  while (escolhidos.length) { let k = 0; for (let i = 1; i < escolhidos.length; i++) if (d2(escolhidos[i].g.position, de) < d2(escolhidos[k].g.position, de)) k = i;
    const e = escolhidos.splice(k, 1)[0]; rota.push(e); de = e.g.position; }
  return rota;
}
function ultimoSuspiro() {
  if (!H.vivo || heroi.nome !== 'Samurai' || ocupadoSm()) return false;
  const alvos = alvosSuspiro(mel(3) >= 1 ? 7 : 5);
  if (!alvos.length) { mensagem('Nenhum monstro por perto', 1.2); return false; }
  rpCastIds = alvos.map(e => e.id);
  const ev = SM_CLIPS().Iai || {}, some = Math.min(.45, ev.vanish_s ?? .35), passo = .17, volta = some + .1 + alvos.length * passo + .1;
  H.rot = H.alvoRot = angulo(alvos[0].g.position);
  heroi.anim.tocar('Iai', .05);
  const u = Sm.ult = {de:H.pos.clone(), fim:T + volta + 1.2};
  Sm.ocupado = T + volta + .6; Sm.preso = Sm.ocupado; H.iframes = volta + .5;
  mensagem('O Último Suspiro!', 1.4);
  for (const e of alvos) FX.circulo(e.g.position, .55 + e.T.raio * .8, 'trovao', volta + .1, 1.8, .7);
  if (!semTela) for (let i = 0; i < 2; i++) agendar(i * .15, () => { if (Sm.ult === u) FX.faiscas(H.pos.clone().setY(1.1), 'trovao', 6, .8); });
  agendar(some, () => { if (Sm.ult !== u || !H.vivo) return; somTrovao(2); raioCai(H.pos, 1.3); ecoSmPose('Iai', some, H.pos, H.rot); heroi.g.visible = false; });
  let ant = null;
  alvos.forEach((e, k) => agendar(some + .1 + k * passo, () => {
    if (Sm.ult !== u || heroi.nome !== 'Samurai' || !H.vivo) return;
    const de = (ant || u.de).clone().setY(1); ant = e.g.position.clone();
    raioEntre(de, ant.clone().setY(1), .06, .32, 9); raioCai(ant, 1.1); somTrovao(2);
    // o samurai reaparece um instante ao lado do monstro e some de novo
    const dir = new THREE.Vector3(de.x - ant.x, 0, de.z - ant.z); if (dir.lengthSq() < .01) dir.set(0, 0, 1); dir.normalize();
    const pouso = ant.clone().addScaledVector(dir, e.T.raio + .7); pouso.y = 0;
    if (!rochaEm(pouso.x, pouso.z) && linhaLivre(H.pos, pouso)) { H.pos.copy(pouso); H.rot = H.alvoRot = Math.atan2(-dir.x, -dir.z); }
    ecoSmPose('Final', (SM_CLIPS().Final?.hit_s ?? .6), H.pos, H.rot);
    if (!e.morto && e.estado !== 'subindo') {
      estourarMarcas(e, .5); if (!e.morto) { e.dano(SM_ULT_DANO, true, false, '#cfe8ff'); e.empurrar(H.pos, 1); }
      if (melCaiu(e)) { if (mel(3, 'Samurai') >= 3) pronto.Samurai[3] -= 3; } else if (mel(3, 'Samurai') >= 2) e.atordoar(1);
    }
    tremor = Math.max(tremor, .16);
  }));
  agendar(volta, () => { if (Sm.ult === u && heroi.nome === 'Samurai') voltaSamurai(u); });
  return true;
}
function voltaSamurai(u) {
  heroi.g.visible = true;
  const ev = SM_CLIPS().Final || {}, hit = ev.hit_s ?? .5, {vel} = tocarSm('Final', .02, hit, .25), t = hit / vel;
  raioCai(H.pos, 1.4); FX.clarao(H.pos.clone().setY(1), 1.6, 'trovao', .16);
  Sm.ocupado = T + t + .3; Sm.preso = Sm.ocupado; u.fim = T + t + .35;
  agendar(t, () => { if (Sm.ult !== u || heroi.nome !== 'Samurai' || !H.vivo) return; estrondo(H.pos.clone(), 3, 80, false); Sm.ult = null; });
}
// some com tudo do samurai (troca de herói, morte, viagem)
function pararSamurai() {
  Sm.ocupado = Sm.preso = 0; Sm.dash = null; Sm.fila = false; Sm.passos = 0; Sm.vento = Math.min(Sm.vento, T);
  if (Sm.ult) { Sm.ult = null; if (herois.Samurai) herois.Samurai.g.visible = heroi === herois.Samurai; }
}
function efeitosSamurai(dt) {
  if (Sm.ult && T > Sm.ult.fim) { Sm.ult = null; if (herois.Samurai && heroi === herois.Samurai) heroi.g.visible = true; }
  for (const e of esqs) if (e.rpRaio && (e.morto || e.rpRaio.ate <= T)) tirarRaio(e);
  if (heroi.nome === 'Samurai' && H.vivo && Sm.vento > T && !semTela && Math.random() < dt * 10)
    FX.emitir('brilho', {x:H.pos.x + rr(-.3, .3), y:rr(.1, .4), z:H.pos.z + rr(-.3, .3), vy:rr(.3, 1), vida:.25, s0:.2, s1:.04, forma:'streak', estica:3, pal:'trovao', modo:'some'});
  for (const s of ECOS_SM) {
    if (!s.ativa) continue;
    s.t += dt; const k = s.t / s.dur; s.mat.opacity = .55 * (1 - k);
    if (k >= 1) { s.ativa = false; s.g.visible = false; }
  }
}

`;
T_("// marcas em cima dos monstros: \"!\" vermelho", BLOCO + "// marcas em cima dos monstros: \"!\" vermelho", 'bloco Samurai');
fs.writeFileSync('src/main.js', s);

// --------------------------------------------------------------------------------------------- módulos
editar('src/vfx/polyfx.js', t => trocarEm(t, "    sombra: [['#5e5180', 1], ['#3a3054', .95], ['#1c1729', .9]],\n",
  "    sombra: [['#5e5180', 1], ['#3a3054', .95], ['#1c1729', .9]],\n    // samurai: raio branco e azul\n    trovao: [['#ffffff', 2.7], ['#e8f4ff', 2.4], ['#9fd6ff', 2.0], ['#4a8cff', 1.5], ['#1c3a9a', .95]],\n", 'paleta trovao'));
editar('src/combate/atributos.js', t => trocarEm(t, "    ataquesBase:.55, coefBasico:0.7, alcanceBasico:2.3\n  }\n};",
  "    ataquesBase:.55, coefBasico:0.7, alcanceBasico:2.3\n  },\n  Samurai: {\n    vida:118, mana:100, danoBase:32, defesa:8, vel:7,\n    vidaPorNivel:12, manaPorNivel:10, danoPorNivel:.9, defesaPorNivel:.55,\n    ataquesBase:.75, coefBasico:0.7, alcanceBasico:2.5\n  }\n};", 'BASE_HEROI'));
editar('src/combate/ritmo.js', t => {
  t = trocarEm(t, "  Ninja:'corpo', Monge:'corpo', Guerreiro:'corpo',", "  Ninja:'corpo', Monge:'corpo', Guerreiro:'corpo', Samurai:'corpo',", 'CATEGORIA_RITMO');
  return trocarEm(t, "  Ninja:    {ataquesBase:.85, coefBasico:.61},", "  Ninja:    {ataquesBase:.85, coefBasico:.61},\n  Samurai:  {ataquesBase:.75, coefBasico:.70},", 'RITMO_BASICO');
});
editar('src/combate/balanceamento.js', t => trocarEm(t, "Ninja:.61});", "Ninja:.61,Samurai:.70});", 'AJUSTES_BASICOS'));
editar('src/combate/equipamentos.js', t => trocarEm(t, "Guerreiro:1.50};", "Guerreiro:1.50, Samurai:1.15};", 'MATERIAL'));
editar('src/combate/equipamento-combate.js', t => {
  t = trocarEm(t, "lua_arma:['Physical','Necro']\n});", "lua_arma:['Physical','Necro'],\n katana_ronin:['Physical',null],katana_tempestade:['Physical','Impact',.15],katana_raiju:['Physical','Slash',.20]\n});", 'ARMAS');
  return trocarEm(t, "Guerreiro:.85});", "Guerreiro:.85,Samurai:.80});", 'PROPORCAO');
});
editar('src/combate/tipos-dano.js', t => {
  t = trocarEm(t, "Ninja:'Slash'});", "Ninja:'Slash',Samurai:'Slash'});", 'TIPO_PRINCIPAL');
  return trocarEm(t, "Ninja:['Slash','Slash',null,'Slash']});", "Ninja:['Slash','Slash',null,'Slash'],Samurai:['Slash','Slash','Impact','Slash']});", 'TIPOS_HABILIDADES');
});
editar('src/combate/elementos-arma.js', t => trocarEm(t, " Ninja:['presas_vibora','Adagas','ninja']\n});", " Ninja:['presas_vibora','Adagas','ninja'],\n Samurai:['katana_tempestade','Katana','samurai']\n});", 'FONTES'));
editar('src/combate/melhorias.js', t => {
  const a = "'Cada marcado que morre devolve 3 s de recarga; os monstros perdem o ninja de vista por 2 s.'],\n  ],\n";
  return trocarEm(t, a, a +
    "  Samurai: [\n" +
    "    ['Corte em cone à frente: 40 e 1 marca de raio em cada um.', '+25% de dano.', 'Deixa 2 marcas por golpe.', 'A cada 3 cortes, um raio corre 7 m à frente e marca quem estiver no caminho.'],\n" +
    "    ['Avança até o monstro marcado mais perto do mouse: 32 no caminho e estoura as marcas (28 por marca). Até 3 passos em 3 s.', '+25% de dano e +6 por marca estourada.', 'Estourar marcas deixa o monstro lento.', 'O terceiro passo é crítico e atordoa por 1 s.'],\n" +
    "    ['Estrondo em volta (3,5 m): 45 de dano, 1 marca em todos e +20% de velocidade por 3 s.', '+25% de dano.', 'Atordoa por 1 s.', 'Um segundo estrondo 0,6 s depois (60%).'],\n" +
    "    ['Some e vira raio: atravessa até 5 monstros (marcados primeiro), 140 em cada, estourando as marcas.', 'Até 7 monstros.', 'Quem sobrevive fica atordoado por 1 s.', 'Cada monstro que morre devolve 3 s de recarga.'],\n" +
    "  ],\n", 'MELHORIAS');
});
editar('src/andares/regras.js', t => {
  const a = t.match(/  arma_prata_ninja:\{[^\n]*\n/)?.[0]; if (!a) throw new Error('[samurai] ARMAS_PRATA ninja ausente');
  return trocarEm(t, a, a + "  arma_prata_samurai:{nome:'Katana de Prata', tipo:'arma', classe:'Samurai', rar:'raro', ic:'SM_Item_Sword_Long_01', st:{dano:16, danoBase:3, velAtq:3}},\n", 'ARMAS_PRATA');
});
editar('src/lobby/personagens.js', t => {
  const a = t.match(/  \{nome:'Ninja', [^\n]*\n/)?.[0]; if (!a) throw new Error('[samurai] PERSONAGENS ninja ausente');
  t = trocarEm(t, a, a + "  {nome:'Samurai', funcao:'Lutador', cor:'#8fc8ff', titulo:'Trovão da katana', descricao:'Marca os monstros com raios e estoura as marcas com passos relâmpago.', icone:'ϟ'},\n", 'PERSONAGENS');
  return trocarEm(t, "Ninja:'adagas_gemeas', ", "Ninja:'adagas_gemeas', Samurai:'katana_ronin', ", 'ARMAS_INICIAIS');
});
// ícones das magias: o samurai usa o próprio atlas (public/magias-samurai.webp, 4 x 1)
const IC_SM = "background-image:url(/magias-samurai.webp);background-size:400% 100%;";
editar('src/ui/buffs.js', t => {
  t = trocarEm(t, "veneno:['Ninja', 2]};", "veneno:['Ninja', 2], trovao:['Samurai', 2]};", 'HAB_DO_EFEITO');
  return trocarEm(t, "style=\"background-position:${(ic.i / 3 * 100).toFixed(4)}% ${(Math.max(0, ORDEM_HEROIS.indexOf(ic.h)) / 6 * 100).toFixed(4)}%\"",
    "style=\"${ic.h === 'Samurai' ? '" + IC_SM + "' : ''}background-position:${(ic.i / 3 * 100).toFixed(4)}% ${ic.h === 'Samurai' ? 0 : (Math.max(0, ORDEM_HEROIS.indexOf(ic.h)) / 6 * 100).toFixed(4)}%\"", 'ícone buff');
});
editar('src/lobby/lobby-selecao.js', t => trocarEm(t, "style=\"${linha < 0 ? '' : `background-position:${i / 3 * 100}% ${linha / 6 * 100}%`}\"",
  "style=\"${nome === 'Samurai' ? `" + IC_SM + "background-position:${i / 3 * 100}% 0%` : linha < 0 ? '' : `background-position:${i / 3 * 100}% ${linha / 6 * 100}%`}\"", 'ícone seleção'));
editar('src/audio/efeitos.js', t => {
  t = trocarEm(t, "Cowboy:1.30, Arqueira:1.30};\nconst q = ", "Cowboy:1.30, Arqueira:1.30, Samurai:1.20};\nconst q = ", 'VQ');
  return trocarEm(t, "    3:[P('sombra', .2, .8), ...serie(6, .13, FACAS, .75, 1.103, .02)],\n  },\n});",
    "    3:[P('sombra', .2, .8), ...serie(6, .13, FACAS, .75, 1.103, .02)],\n  },\n" +
    "  Samurai:{\n" +
    "    b:[P(ESPADAS, 0, .7)],\n" +
    "    0:[P(SOPROS, .12, .7), P(ESPADAS, .28, .85), P('relampago', .3, .45, 1.25)],\n" +
    "    1:[P('whoosh', 0, .7), P('relampago', .05, .7, 1.15)],\n" +
    "    2:[P('baque', .3, .8, .8), P('relampago', .33, .8, .6)],\n" +
    "    3:[P('relampago', .05, .9, .85), P('meteoro', .2, .5, 1.3)],\n" +
    "    trovao:[P('relampago', 0, .75, 1.1)],\n" +
    "    trovaoForte:[P('relampago', 0, .95, .8), P('baque', .02, .5, .7)],\n" +
    "  },\n});", 'RECEITAS');
});
editar('src/audio/efeitos-sintese.js', t => {
  const a = "    3:(c, o, t, v) => { S.teleporte(c, o, t, v); varias(6, .09, (c2, o2, t2, v2) => S.lamina(c2, o2, t2, v2 * .8))(c, o, t + .25, v); }},\n";
  return trocarEm(t, a, a +
    "  Samurai:{b:(c, o, t, v) => S.lamina(c, o, t, v * .8),\n" +
    "    0:(c, o, t, v) => { S.lamina(c, o, t + .2, v); S.zap(c, o, t + .25, v * .8, 1400, 300); },\n" +
    "    1:(c, o, t, v) => { S.teleporte(c, o, t, v); S.zap(c, o, t + .05, v, 1800, 260); },\n" +
    "    2:(c, o, t, v) => { S.baque(c, o, t + .3, v); S.explosao(c, o, t + .32, v * .6); },\n" +
    "    3:(c, o, t, v) => { S.zap(c, o, t, v, 2200, 200); S.ronco(c, o, t + .1, v * .9, 1.4); },\n" +
    "    trovao:(c, o, t, v) => { S.zap(c, o, t, v * .9, 2000, 240); S.explosao(c, o, t + .03, v * .45); },\n" +
    "    trovaoForte:(c, o, t, v) => { S.zap(c, o, t, v, 2400, 180); S.explosao(c, o, t + .02, v * .8); S.ronco(c, o, t + .1, v * .6, .9); }},\n", 'RECEITAS_SINTESE');
});
editar('src/estilo.css', t => t + "\n/* samurai: marcas de raio em cima dos monstros e o botão das habilidades */\n" +
  "#pops em.raio{color:#dff1ff;text-shadow:0 0 8px #4a8cff,0 0 3px #1c3a9a,0 0 1px #000;font-size:22px;font-weight:900;letter-spacing:-2px}\n" +
  "#pops em.raio[data-n=\"3\"]{color:#fff;font-size:27px;text-shadow:0 0 12px #8fd0ff,0 0 4px #2a5adf,0 0 1px #000}\n" +
  ".hab[data-h=Samurai] .ico{background:radial-gradient(circle at 40% 35%,#eaf4ff,#4a8cff 55%,#14204a)}\n");
// dados do jogo: tempos dos clipes, tamanho do download
editar('src/dados/meta.json', t => { const j = JSON.parse(t); j.Samurai = JSON.parse(ler('ferramentas/samurai/Samurai.meta.json')); return JSON.stringify(j); });
editar('src/dados/tamanhos.json', t => { const j = JSON.parse(t); j.Samurai = fs.statSync('src/modelos/Samurai.glb').size; return JSON.stringify(j); });
// botão do herói e o css dos ícones
editar('index.html', t => {
  t = trocarEm(t, '<button data-h="Ninja">Ninja</button>', '<button data-h="Ninja">Ninja</button><button data-h="Samurai">Samurai</button>', 'botão Samurai');
  return trocarEm(t, '<link rel="stylesheet" href="./hud-full-icons.css">', '<link rel="stylesheet" href="./hud-full-icons.css"><link rel="stylesheet" href="./magias-samurai.css">', 'css Samurai');
});
console.log('[samurai] herói Samurai aplicado (kit do trovão)');
