// Os efeitos do jogo. Cada linha: nome no jogo → efeito da biblioteca pixelfx (arte/pixelfx/src/fx) e como ele entra.
//  fx      efeito da biblioteca (os nossos ficam em rupterya/)
//  cores   rampa do escuro ao claro: nome de PAL (pixelfx/src/core/color.js) ou lista de cores
//  o       opções do próprio efeito (raio, alcance, altura...) · semente  outra variação igual
//  de, ate trecho usado, em segundos · r  tiques de 20 ms por quadro (2 = 25 quadros por segundo) · passos  [[até, r], ...] quando o ritmo muda
//  pico    segundo do impacto dentro do efeito: o jogo encaixa esse instante na hora do dano
//  pivo    ponto de apoio, a partir da origem do efeito · junto  desenha frente e fundo na mesma folha · luz  força do brilho
// O prefixo diz de quem é: pyro, arc (Arcanista), aco (Knight e Centurião), vk, an (Anão), arq, luz (Clériga), mg (Monge), sam;
// bt = marca do golpe em quem levou, tr = o que voa, ca = carga na mão, cai = golpe forte que cai no ponto marcado, selo = marca no chão.
const PEITO=[0,-20]
const VAZIO=['#1c0f33','#3a1a66','#5f2da0','#8a46d8','#b678f4','#dcb4ff','#f6e8ff','#ffffff'] // sombra legível em chão escuro
const ALMA=['#06170f','#0d3a24','#167040','#2cb85a','#63e96a','#b4ff96','#f0ffe0'] // o fogo verde do Cavaleiro sem Cabeça
const GOSMA=['#0a2416','#134c2c','#1e7a34','#3fae3c','#86dc4c','#ccf872','#f8ffd8'],PEDRA=['#22242e','#444a58','#6c7484','#98a0aa','#c4c8c6','#ecbc4a','#fff2c0'],BRASA=['#2a0e14','#6a2018','#b8441c','#f0801e','#ffb24a','#ffe08c','#fff8dc']
const TERRA=['#1a120e','#38281c','#5c4430','#86684a','#b49468','#dcc49a','#f6ead0']
const LUA=['#141a3a','#28407a','#3f78c0','#74b8ee','#b4e4ff','#e8faff','#ffffff']
const cores={fogo:undefined,sombra:VAZIO,acido:'poison',agua:'water',osso:'bone',vento:'cyber',luz:'holy',arcano:'arcane',sangue:'blood',ouro:'gold',aco:'metal',folha:'leaf',gelo:'ice',raio:'electric'}
const marcas=Object.fromEntries(Object.entries(cores).map(([n,c],i)=>['bt-'+n,{fx:'impacts/hit-spark',cores:c,pivo:PEITO,semente:4+i,ate:.44}]))
const cargas=Object.fromEntries(['fogo','sombra','acido','arcano','luz','gelo','raio'].map(n=>['ca-'+n,{fx:'arcane/spell-charge',cores:n==='fogo'?'fire':cores[n],pivo:[15,-22],de:.7,ate:1.2}]))
const tiros=Object.fromEntries(['sombra','acido','arcano','luz','gelo'].map(n=>['tr-'+n,{fx:'projectiles/plasma-shot',cores:cores[n],o:{size:5},r:2}]))
// Cores que o jogo pede na hora, para o Eco de um chefe: o mesmo efeito com outra rampa (`nome%gelo`).
export const TINTAS={gelo:'ice',raio:'electric',agua:'cyber',ambar:'gold',verde:'poison',rosa:['#2a0a24','#5c1a50','#9c2f8a','#d957c0','#f08ae0','#ffc0f2','#ffffff'],sombra:VAZIO}
const talho=(cores,x={})=>({fx:'melee/sword-slash',cores,o:{radius:26},pivo:[24,-24],ate:.5,...x}),garra=(cores,x={})=>({fx:'melee/claw-swipe',cores,pivo:[38,-24],ate:.7,...x})
export const LISTA={
 ...marcas,...cargas,...tiros,
 // ── Pyromancer
 'pyro-bola':{fx:'fire/fireball',r:3},
 'pyro-bolao':{fx:'fire/fireball',r:3,o:{radius:8},margem:8},
 'pyro-estouro':{fx:'explosions/small-explosion',o:{size:.5},pivo:[0,-14],passos:[[.5,2],[1.5,4]]},
 'pyro-tornado':{fx:'fire/fire-tornado',o:{height:66},r:3},
 'pyro-chao':{fx:'rupterya/chao-de-fogo',r:3},
 'pyro-sopro':{fx:'fire/fire-breath',r:3},
 'pyro-meteoro':{fx:'fire/meteor',pico:.62,passos:[[1.1,2],[2.6,5]]},
 'pyro-meteorito':{fx:'rupterya/meteorito',pico:.4,passos:[[.8,2],[1.6,4]]},
 'pyro-arde':{fx:'rupterya/arde',r:3},
 // ── Arcanista
 'arc-orbe':{fx:'projectiles/plasma-shot',cores:'arcane',o:{size:7}},
 'arc-dardo':{fx:'ice/ice-lance',cores:'arcane',o:{length:34}},
 'arc-flor':{fx:'arcane/mana-burst',pivo:[0,-28],de:.18,ate:1.4},
 'arc-chuva':{fx:'arcane/star-fall',pico:.5},
 'arc-onda':{fx:'rupterya/onda',cores:'arcane',o:{reach:96}},
 'arc-relogio':{fx:'arcane/time-stop',pivo:[0,-42],pico:1.75,passos:[[1.75,2,2.7],[2.42,3,1],[3.6,3,1.4]]},
 'arc-tempo':{fx:'rupterya/onda',cores:'arcane',o:{reach:130},semente:2},
 'arc-prende':{fx:'status/slowed',cores:'arcane',corpo:'vazio',r:5},
 'arc-poco':{fx:'shadow/black-hole',r:5},
 'arc-fim':{fx:'explosions/plasma-explosion',cores:'arcane',ate:1.3},
 // ── Knight e Centurião
 'aco-corte':{fx:'melee/sword-slash',pivo:PEITO,r:2,pico:.06},
 'aco-estocada':{fx:'melee/thrust',cores:LUA,pivo:PEITO,o:{reach:96},margem:28},
 'aco-lancas':{fx:'melee/thrust',cores:'gold',pivo:PEITO,o:{reach:128},margem:60,pico:.07},
 'aco-golpe':{fx:'impacts/crit-hit',pivo:[0,-26]},
 'aco-escudo':{fx:'impacts/shield-block',r:2},
 'aco-redoma':{fx:'holy/divine-shield',cores:LUA,o:{radius:27},r:4},
 'aco-giro':{fx:'melee/spin-slash',o:{radius:62},margem:24,r:2},
 'aco-brado':{fx:'rupterya/brado'},
 po:{fx:'impacts/heavy-landing',ate:1.2,r:3},
 // ── Viking
 'vk-raio':{fx:'lightning/lightning-strike',pico:.76,de:.4,passos:[[1.5,2],[2.4,4]]},
 'vk-faisca':{fx:'lightning/electrified',corpo:'solto',r:3},
 'vk-corrente':{fx:'rupterya/corrente'},
 'vk-sangra':{fx:'rupterya/sangra',r:3},
 'vk-choque':{fx:'lightning/zap-hit',ate:.7},
 'vk-golpe':{fx:'impacts/crit-hit',cores:'electric',pivo:[0,-26]},
 'vk-impeto':{fx:'status/rage',cores:'electric',corpo:'vazio',r:3},
 'vk-furia':{fx:'status/rage',corpo:'vazio',r:3},
 'vk-trovao':{fx:'lightning/thunderclap',o:{reach:76}},
 // ── Anão
 'an-martelo':{fx:'melee/hammer-smash',pico:.15,passos:[[.6,2],[1.8,4]]},
 'an-pedra':{fx:'rupterya/pedra'},
 'an-pedregulho':{fx:'impacts/ground-slam',o:{reach:56},passos:[[.6,2],[1.8,4]]},
 'an-lava':{fx:'rupterya/jorro',pico:.24,passos:[[.8,2],[1.5,4]]},
 'an-forja':{fx:'fire/fire-ring',o:{reach:44},passos:[[1,2],[3,5]],ate:3},
 'an-brasa':{fx:'rupterya/arde',semente:8,luz:.7,r:4},
 'an-espinho':{fx:'rupterya/lasca',pico:.12,passos:[[.5,2],[.8,5],[1.5,3]]},
 'an-cratera':{fx:'fire/flame-pillar',o:{height:92},pico:.55,de:.4,passos:[[1,2],[2,5]],ate:2},
 // ── Arqueiro
 'arq-flecha':{fx:'rupterya/flecha',o:{power:.35}},
 'arq-flechao':{fx:'rupterya/flecha',o:{power:1},semente:5},
 'arq-corte':{fx:'impacts/crit-hit',cores:'leaf',pivo:[0,-26]},
 'arq-crava':{fx:'rupterya/crava',passos:[[.3,2],[1.1,4]]},
 'arq-folhas':{fx:'nature/leaf-storm',laco:false,ate:1,r:3},
 'arq-marca':{fx:'rupterya/alvo'},
 'arq-chuva':{fx:'arcane/star-fall',cores:'gold',pico:.5},
 // ── Clériga
 'luz-orbe':{fx:'projectiles/plasma-shot',cores:'holy',o:{size:7}},
 'luz-castigo':{fx:'holy/smite',pico:.54,de:.44,passos:[[1,2],[2.2,4]]},
 'luz-cura':{fx:'holy/heal',pico:.35,r:3},
 'luz-solo':{fx:'arcane/rune-circle',cores:'holy',r:5,junto:true},
 'luz-onda':{fx:'holy/heal-aoe',cores:'holy',o:{reach:76},pico:.3,passos:[[1.2,2],[2.2,4]]},
 'luz-milagre':{fx:'holy/resurrection',de:.7,pico:1.24,passos:[[2,3],[4,5]]},
 'luz-redoma':{fx:'holy/divine-shield',o:{radius:27},r:4},
 // ── Monge
 'mg-estocada':{fx:'melee/thrust',cores:'cyber',pivo:PEITO,o:{reach:96},margem:28,pico:.07},
 'mg-fura':{fx:'melee/thrust',cores:'cyber',pivo:PEITO,o:{reach:88},margem:20,semente:11,ate:.36},
 'mg-soco':{fx:'impacts/blunt-hit',pivo:[0,-22]},
 'mg-impacto':{fx:'impacts/ground-slam',o:{reach:60},passos:[[.6,2],[1.8,4]]},
 'mg-fenda':{fx:'nature/quake',o:{reach:64},passos:[[1,2],[2.6,5]]},
 'mg-onda':{fx:'impacts/ground-slam',o:{reach:44},semente:9,ate:.7},
 // ── Samurai
 'sam-corte':{fx:'melee/sword-slash',cores:LUA,o:{radius:36},pivo:[20,-24],semente:5},
 'sam-duplo':{fx:'melee/double-slash',cores:LUA,pivo:PEITO,pico:.1},
 'sam-pesado':{fx:'melee/heavy-cleave',cores:LUA,pico:.335,passos:[[.8,2],[1.7,4]]},
 'sam-lamina':{fx:'projectiles/energy-disc',cores:LUA,r:1},
 'sam-foice':{fx:'melee/scythe-reap',cores:LUA,pivo:PEITO,de:.3,passos:[[.6,2],[1.4,4]]},
 'sam-vulto':{fx:'status/haste',corpo:'vazio',r:3},
 'sam-lasca':{fx:'rupterya/lasca',cores:'metal',o:{height:34,glow:'ice'},semente:7,pico:.12,passos:[[.5,2],[.8,5],[1.5,3]]},
 // ── Monstros
 'mb-talho':talho('bone',{semente:7}),'mb-talho-sombra':talho(VAZIO,{semente:4}),'mb-talho-fogo':talho('ember',{semente:9}),
 'mb-ceifa':{fx:'melee/scythe-reap',cores:VAZIO,pivo:[10,-24],de:.3,ate:1.2},
 'mb-arranha':garra('bone'),'mb-arranha-raio':garra('electric',{semente:2}),'mb-arranha-ouro':garra('gold',{semente:5}),'mb-arranha-sangue':garra('blood',{semente:6}),
 'mb-garra-fogo':garra('ember',{semente:3}),'mb-garra-sombra':garra(VAZIO,{semente:4}),
 'mb-lanca':{fx:'melee/thrust',cores:'bone',o:{reach:40},pivo:[46,-20],ate:.5},
 'mb-pancada':{fx:'impacts/blunt-hit',pivo:[0,-22],ate:.7},
 'mb-poeira':{fx:'impacts/heavy-landing',o:{},semente:3,ate:.8,r:3},
 'mb-mordida':{fx:'rupterya/mordida',de:.04},'mb-mordida-p':{fx:'rupterya/mordida',de:.04,o:{width:12},semente:2},
 'mb-mordida-fogo':{fx:'rupterya/mordida',de:.04,cores:'ember',o:{sparks:['#fff3a6','#ffc23d','#f2561d','#8a1f17']}},
 'mb-mordida-acida':{fx:'rupterya/mordida',de:.04,cores:'poison',o:{sparks:['#f2ffc4','#a8e63a','#4a9a1e','#1f4a18']}},
 'mb-gosma':{fx:'rupterya/gosma'},'mb-gosma-azul':{fx:'rupterya/gosma',cores:'water',semente:3},
 'mb-bola':{fx:'fire/fireball',r:3,o:{radius:4}},
 'mb-flecha':{fx:'projectiles/arrow',r:2},
 'mb-raio':{fx:'rupterya/olhar'},
 'tr-nota':{fx:'rupterya/nota'},'tr-vento':{fx:'projectiles/energy-disc',cores:'cyber',r:1},'tr-folha':{fx:'projectiles/plasma-shot',cores:'leaf',o:{size:5}},
 'cai-fogo':{fx:'rupterya/meteorito',semente:3,pico:.4,passos:[[.8,2],[1.6,4]]},
 'cai-acido':{fx:'nature/acid-splash',pico:.3,passos:[[.8,2],[2.4,5]]},
 'cai-luz':{fx:'holy/smite',semente:3,pico:.54,passos:[[1,2],[2.2,5]]},
 'cai-sombra':{fx:'shadow/grasping-hands',cores:VAZIO,pico:.42,passos:[[1,2],[2.9,5]]},
 // ── Chefes
 'gr-rajada':{fx:'melee/thrust',cores:'cyber',o:{reach:172},margem:100,pivo:[0,-20]},
 'gr-tornado':{fx:'nature/tornado',cores:'cyber',o:{height:88},r:2},
 'gr-onda':{fx:'rupterya/onda',cores:'cyber',o:{reach:142},semente:3},
 'gr-penas':{fx:'rupterya/penas',pico:.5,passos:[[1,2],[2.2,4]]},
 'gr-plumas':{fx:'holy/feather-burst',ate:2,r:4},
 'gr-ovo':{fx:'rupterya/ovo',r:4},'gr-ovo1':{fx:'rupterya/ovo',o:{estagio:1},r:4},'gr-ovo2':{fx:'rupterya/ovo',o:{estagio:2},r:3},
 'gr-quebra':{fx:'rupterya/ovo-fim',o:{nasce:false},r:3},'gr-nasce':{fx:'rupterya/ovo-fim',passos:[[.6,2],[2.2,4]]},
 // A foice dele risca roxo no próprio sprite; o fogo é verde, o da cabeça.
 'cv-cabeca':{fx:'critters/flying-skull',cores:ALMA,o:{hover:10,floor:false},r:3},
 'cv-alma':{fx:'rupterya/alma',r:3},
 'cv-solta':{fx:'spawn/soul-rise',cores:'ice',de:.3,ate:2.6,r:3},
 'cv-cura':{fx:'holy/heal',cores:ALMA,pico:.35,r:3},
 'cv-ceifa':{fx:'melee/scythe-reap',cores:VAZIO,pico:.42,de:.2,passos:[[.9,2],[2.1,4]]},
 'cv-lanca':{fx:'melee/thrust',cores:ALMA,o:{reach:172},margem:100,pivo:[0,-20]},
 'cv-chamas':{fx:'shadow/shadow-flames',cores:ALMA,r:4},
 'cv-almas':{fx:'shadow/necro-skulls',cores:VAZIO,r:4},
 'mi-chifre':{fx:'melee/thrust',cores:'gold',o:{reach:172},margem:100,pivo:[0,-20]},
 'mi-fenda':{fx:'nature/quake',o:{reach:92},passos:[[1,2],[2.8,5]]},
 'mi-machado':{fx:'melee/heavy-cleave',pico:.335,de:.1,passos:[[.8,2],[1.9,4]]},
 'mi-estouro':{fx:'explosions/dirt-explosion',ate:2.4,passos:[[.8,2],[2.4,5]]},
 'mi-racha':{fx:'impacts/ground-slam',o:{reach:88},passos:[[.6,2],[1.8,4]]},
 'mi-espinho':{fx:'rupterya/lasca',o:{height:56},margem:8,semente:9,pico:.12,passos:[[.5,2],[.8,5],[1.5,3]]},
 'me-olhar':{fx:'rupterya/olhar',cores:'poison'},
 'me-poeira':{fx:'impacts/heavy-landing',cores:'poison',semente:5,ate:1,r:3},
 'me-pedra':{fx:'status/petrified',passos:[[1.2,3],[3.8,4,1.6]]},
 'me-poca':{fx:'nature/toxic-puddle',o:{width:44},r:4},
 'me-nuvem':{fx:'nature/poison-cloud',r:5},
 'me-onda':{fx:'rupterya/onda',cores:'poison',o:{reach:142},semente:4},
 'me-chicote':{fx:'nature/vine-whip',cores:'poison',pico:.42},
 'me-cauda':{fx:'rupterya/cauda',pico:.16},
 'me-cobra':{fx:'critters/snake',r:5},
 'me-espinhos':{fx:'nature/thorns',ate:2},
 'dr-sopro':{fx:'fire/fire-breath',o:{spread:.3,speed:500},margem:110,r:3},
 'dr-anel':{fx:'fire/fire-ring',o:{reach:134},margem:46,passos:[[1,2],[2.8,5]],ate:2.8},
 'dr-cauda':{fx:'rupterya/cauda',cores:['#2a0c10','#5c1414','#9c2a1c','#d8502a','#ff8a4a','#ffd08a','#fff6dc'],o:{reach:122,ventre:['#4a2412','#b0602a','#f0b060']},pico:.16},
 'dr-explosao':{fx:'explosions/big-explosion',ate:4.2,passos:[[1.2,2],[4.2,5]]},
 'dr-coluna':{fx:'fire/flame-pillar',o:{height:104},pico:.55,de:.4,passos:[[1,2],[2.4,5]],ate:2.4},
 'de-tentaculos':{fx:'shadow/shadow-tendrils',cores:VAZIO,pico:.34,passos:[[1,2],[2.8,5]]},
 'de-fenda':{fx:'nature/quake',cores:'shadow',o:{reach:92,glow:'arcane'},passos:[[1,2],[2.8,5]]},
 'de-raio':{fx:'lightning/lightning-strike',cores:'arcane',pico:.76,de:.4,passos:[[1.4,2],[2.2,4]],ate:2.2},
 'de-implode':{fx:'explosions/implosion',cores:VAZIO,pivo:[0,-30]},
 'de-runa':{fx:'arcane/rune-circle',cores:VAZIO,r:4,junto:true},
 'de-feixe':{fx:'arcane/magic-circle-cast',cores:'holy',de:1.4,passos:[[2.6,2],[3.9,4]]},
 'de-selo':{fx:'shadow/hex-sigil',cores:VAZIO,r:3,ate:2.4,junto:true},
 'de-chamas':{fx:'shadow/shadow-flames',cores:VAZIO,semente:5,r:4},
 'de-explosao':{fx:'shadow/dark-explosion',cores:VAZIO,pico:.52,passos:[[1.2,2],[3,5]]},
 'de-buraco':{fx:'shadow/black-hole',cores:VAZIO,pivo:[0,-44],r:3,ate:1.2},
 // [selo chefe-olho]
 // Olho da Ruptura (quest do nível 5): luz ciana da íris e cristal violeta
 'ol-raio':{fx:'rupterya/olhar',cores:'electric'},
 'ol-cristal':{fx:'rupterya/lasca',cores:'arcane',o:{height:44,glow:'arcane'},semente:13,pico:.12,passos:[[.5,2],[.8,5],[1.5,3]]},
 'ol-mundo':{fx:'explosions/dirt-explosion',semente:6,ate:2.4,passos:[[.8,2],[2.4,5]]},
 'ol-onda':{fx:'rupterya/onda',cores:'arcane',o:{reach:118},semente:9},
 'ol-racha':{fx:'impacts/ground-slam',cores:'arcane',o:{reach:52},semente:4,passos:[[.6,2],[1.8,4]]},
 // [/selo chefe-olho]
 // [selo chefe-15]
 // Tirano do Vale (15): a pegada, a terra que sobe e a poeira do bando
 'ti-pegada':{fx:'rupterya/pegada',pico:.1,passos:[[.6,2],[1.9,4]]},
 'ti-terra':{fx:'nature/earth-spike',cores:TERRA,semente:5,pico:.2,passos:[[.8,2],[2.4,5]]},
 'ti-po':{fx:'impacts/heavy-landing',cores:TERRA,o:{stone:'#5c4430'},semente:4,ate:1.2,r:3},
 'ti-rabo':{fx:'impacts/ground-slam',cores:TERRA,o:{reach:104,stone:'#5c4430'},semente:11,passos:[[.6,2],[1.8,4]]},
 'ti-brado':{fx:'rupterya/onda',cores:TERRA,o:{reach:170},semente:19},
 'ti-pedra':{fx:'rupterya/pedra',o:{radius:13},semente:6},
 // [/selo chefe-15]
 // [selo chefes-10-ao-50]
 // Rei Gosma (nível 10): tudo verde e pegajoso, o mesmo tom do corpo dele
 'gs-pingo':{fx:'water/splash',cores:GOSMA,o:{size:1.5},de:.2,pico:.28,passos:[[.8,2],[1.6,4]]},
 'gs-jorro':{fx:'water/geyser',cores:GOSMA,de:.9,pico:1.3,ate:3.4,passos:[[1.7,2],[3.4,4]]},
 'gs-poca':{fx:'nature/toxic-puddle',cores:GOSMA,o:{width:52},semente:5,r:4},
 'gs-onda':{fx:'rupterya/onda',cores:GOSMA,o:{reach:126},semente:12},
 // Colosso Partido (20): pedra clara e o ouro que cola os pedaços
 'co-pedra':{fx:'nature/boulder',cores:PEDRA,r:3},
 'co-espinho':{fx:'nature/earth-spike',cores:PEDRA,pico:.2,passos:[[.8,2],[2.4,5]]},
 'co-golpe':{fx:'melee/hammer-smash',cores:'gold',semente:4,pico:.3,passos:[[.8,2],[2,4]]},
 'co-tremor':{fx:'nature/quake',cores:PEDRA,o:{reach:96,glow:'gold'},semente:6,passos:[[1,2],[2.8,5]]},
 // Maestro sem Rosto (25): máscaras, notas roxas e a luz do holofote
 'ma-ri':{fx:'rupterya/mascara',pico:.42},'ma-chora':{fx:'rupterya/mascara',o:{chora:true},semente:8,pico:.42},
 'ma-luz':{fx:'rupterya/holofote',r:4},
 'ma-nota':{fx:'rupterya/nota',cores:VAZIO},
 'ma-onda':{fx:'rupterya/onda',cores:VAZIO,o:{reach:150},semente:15},
 // Campeão Esquecido (35): bronze, aço e a areia da arena
 'cp-corte':{fx:'melee/double-slash',cores:'gold',o:{radius:46},margem:40,pico:.12},
 'cp-escudo':{fx:'rupterya/escudo-voa',r:2},
 'cp-anel':{fx:'fire/fire-ring',cores:'gold',o:{reach:118},margem:40,passos:[[1,2],[2.8,5]],ate:2.8},
 'cp-queda':{fx:'impacts/ground-slam',cores:'gold',o:{reach:92},semente:7,passos:[[.6,2],[1.8,4]]},
 // Leviatã Pálido (40): água funda e espuma
 'lv-onda':{fx:'water/wave-crash',de:.3,pico:1.25,ate:2.6,passos:[[1.6,2],[2.6,4]]},
 'lv-coluna':{fx:'water/geyser',semente:4,de:.9,pico:1.3,ate:3.4,passos:[[1.7,2],[3.4,4]]},
 'lv-funil':{fx:'water/whirlpool',r:3},
 'lv-jato':{fx:'water/splash',o:{size:1.6},semente:4,de:.2,pico:.28,passos:[[.8,2],[1.6,4]]},
 'lv-anel':{fx:'rupterya/onda',cores:'water',o:{reach:150},semente:17},
 // Fera das Duas Luas (45): a lua de prata e a lua em brasa
 'fe-prata':{fx:'rupterya/luar',pico:.5,passos:[[1,2],[1.7,4]]},'fe-brasa':{fx:'rupterya/luar',cores:BRASA,o:{minguante:true},semente:9,pico:.5,passos:[[1,2],[1.7,4]]},
 'fe-garra':{fx:'melee/claw-swipe',cores:LUA,o:{size:1.5},margem:30,pivo:[38,-24],ate:.7},
 'fe-salto':{fx:'impacts/ground-slam',cores:LUA,o:{reach:74},semente:8,passos:[[.6,2],[1.8,4]]},
 'fe-chama':{fx:'fire/spirit-flame',cores:BRASA,r:3},
 'fe-eclipse':{fx:'shadow/eclipse',cores:LUA,r:3},
 // [/selo chefes-10-ao-50]
 'ch-portal':{fx:'spawn/spawn-portal',cores:'fire',o:{width:44},margem:30,r:3},
 'ch-onda':{fx:'rupterya/onda',cores:'fire',o:{reach:110},semente:8},
 'ch-furia':{fx:'status/rage',corpo:'vazio',r:3},
 'ch-fim':{fx:'explosions/plasma-explosion',cores:'gold',ate:1.3},
 'ch-saque':{fx:'pickups/loot-beam',cores:'gold',r:4},
 // ── De todos
 alerta:{fx:'ui/exclamation',ate:1.3,r:2},
 atordoado:{fx:'status/stunned',r:4},
 'selo-gold':{fx:'arcane/rune-circle',cores:'holy',r:4,junto:true},
 chegada:{fx:'spawn/respawn-beam',cores:'holy',r:3},
 nivel:{fx:'ui/level-up',o:{text:'NOVO NIVEL!'},r:3},
 'pocao-vida':{fx:'holy/heal',cores:'leaf',r:3},
 'pocao-mana':{fx:'holy/heal',cores:'ice',r:3},
 'raro-3':{fx:'pickups/loot-beam',cores:'arcane',r:4},'raro-4':{fx:'pickups/loot-beam',cores:'gold',r:4},'raro-5':{fx:'pickups/loot-beam',cores:'blood',r:4},
 brilho:{fx:'pickups/collect-burst',cores:'gold',ate:1,r:3},'brilho-arcano':{fx:'pickups/collect-burst',cores:'arcane',ate:1,r:3},
 fogueira:{fx:'fire/campfire',r:3}
}
