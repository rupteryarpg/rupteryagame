// Visão lateral (side-scroller 60%): o mapa é uma faixa comprida que rola para os lados. O chão ocupa 60% da tela
// e o fundo (paredão, montanhas, céu) os 40% de cima. O herói continua andando por casas (SQM), como no resto do jogo:
// só mudam a forma do mapa (faixas de 5 linhas), a câmera e o desenho do cenário. Servidor, party, PvP e auto farm
// usam as mesmas casas de sempre.
//  · ZONAS: uma entrada por chave de andar. Cada faixa tem a linha do horizonte (y0), as colunas (x0 a x1) e a cena.
//  · solido(): o chão da zona, para montaMundo (game.js) levantar o andar com as passagens e as vagas daqui.
//  · camera(): horizonte a 40% da tela; em tela baixa (celular deitado) desce junto com o herói.
//  · desenha(): cenário (lateral-cenas.js, uma cena por chave) e moradores. frente(): o que passa por cima dos heróis.
// Arte da casa em lateral-arte.js (cena `casa`), a da cidade em lateral-arte-cidade.js (praça e mercado) e a de cada mapa em lateral-arte-<mapa>.js, 1 px da arte = 1 px do jogo: o herói (40 px) é a régua. Rocha de 1 casa
// = 32 px, monstro humano do mesmo tamanho. Não ampliar o cenário: em dobro o herói parecia pequeno demais.
const Lateral=(()=>{
 const T=32,LINHAS=5,VISTA=290,{floor,round,max,min,abs}=Math
 const VAGAS={
  legacy:[["w_rat",40,9],["w_rat",20,11],["w_rat",30,8],["w_rat",48,11],["w_rat",35,12],["w_rat",10,8],["w_rat",44,12],["w_rat",15,11],["w_rat",25,10],["w_rat",44,8],["w_rat",35,8],["w_rat",54,8],["w_rat",54,12],["w_rat",59,10],["w_rat",10,12],["w_rat",50,8],["w_rat",31,12],["w_rat",18,8],["w_rat",26,32],["w_rat",14,33],["w_rat",19,35],["w_rat",12,36],["w_rat",8,32],["w_rat",7,36],["w_rat_gigante",49,34],["w_rat_gigante",53,34],["w_rat_gigante",46,36],["w_rat_gigante",58,32],["w_rat_gigante",42,36],["w_rat_gigante",37,36],["w_rat_gigante",23,35],["w_rat_gigante",35,32],["w_rat_gigante",31,33],["w_rat_gigante",46,32],["w_rat_gigante",57,36],["w_rat_gigante",42,32]],
  bosque:[["liz",15,8],["liz",24,10],["liz",34,9],["liz",39,11],["liz",44,10],["liz",29,8],["liz",18,12],["liz",11,9],["liz",8,12],["liz",30,12],["liz",19,8],["liz",14,12],["liz",26,12],["kob",58,8],["kob",49,9],["kob",53,11],["kob",47,12],["kob",59,12],["liz",15,34],["liz",20,32],["liz",24,33],["liz",11,33],["liz",19,36],["kob",34,33],["kob",32,36],["kob",40,35],["w_wolf",51,36],["kob",29,32],["w_wolf",44,32],["kob",27,36],["w_wolf",57,33],["w_wolf",51,32],["w_wolf",59,36],["w_wolf",46,35],["kob",38,32],["w_wolf",55,36]],
  olimpo:[["w_harpy",9,8],["w_harpy",33,8],["w_harpy",24,9],["w_harpy",39,11],["w_harpy",12,10],["w_harpy",17,12],["w_harpy",29,12],["w_harpy",29,8],["w_harpy",35,11],["w_harpy",19,9],["w_harpy",9,12],["w_satyr",52,10],["w_satyr",55,12],["w_satyr",44,9],["w_satyr",59,9],["w_satyr",46,12],["w_satyr",37,8],["w_satyr",55,8],["w_satyr",26,32],["w_satyr",17,33],["w_satyr",11,34],["w_satyr",8,32],["w_satyr",22,33],["w_satyr",15,36],["w_satyr3",48,33],["w_satyr3",41,33],["w_satyr3",57,34],["w_satyr3",36,34],["w_satyr3",51,35],["w_satyr3",20,36],["w_satyr3",32,34],["w_satyr3",45,35],["w_satyr3",25,36],["w_satyr3",53,32],["w_satyr3",29,36],["w_satyr3",39,36]],
  estige:[["w_skeleton",18,11],["w_skeleton",20,8],["w_skeleton",24,12],["w_skeleton",12,11],["w_skeleton",26,9],["w_skeleton",15,8],["w_skeleton",10,8],["w_skull",42,12],["w_skull",39,8],["w_skull",29,11],["w_skull",33,10],["w_skull",36,12],["w_skull",44,9],["w_watcher",56,8],["w_watcher",48,12],["w_watcher",55,12],["w_watcher",52,8],["w_watcher",23,32],["w_watcher",12,32],["w_watcher",21,35],["w_watcher",14,36],["w_orc",27,32],["w_orc",41,33],["w_orc",29,35],["w_orc",36,33],["w_orc",33,36],["w_orc",25,36],["w_orc",44,35],["w_witch",50,33],["w_witch",57,35],["w_witch",52,36],["w_witch",38,36],["w_witch",59,32],["w_witch",54,33],["w_witch",48,36]],
  plague:[["pg_mosca",31,8],["pg_mosca",8,9],["pg_mosca",20,11],["pg_mosca",38,12],["pg_mosca",15,8],["pg_mosca",26,12],["pg_mosca",12,12],["pg_mosca",23,8],["pg_mosca",34,11],["pg_mosca",36,8],["pg_inchado",48,8],["pg_inchado",59,11],["pg_inchado",53,12],["pg_inchado",43,10],["pg_inchado",55,8],["pg_inchado",46,12],["pg_inchado",50,11],["pg_inchado",29,11],["pg_varejeira",10,34],["pg_varejeira",25,32],["pg_varejeira",36,34],["pg_varejeira",18,36],["pg_varejeira",29,36],["pg_varejeira",15,32],["pg_varejeira",32,33],["pg_varejeira",21,33],["pg_varejeira",13,36],["pg_putrido",58,33],["pg_putrido",47,36],["pg_putrido",42,32],["pg_putrido",52,32],["pg_putrido",55,36],["pg_putrido",39,36],["pg_putrido",50,35],["pg_putrido",44,35],["pg_putrido",48,32]],
  hades2:[["inf_cabeca",19,10],["inf_cabeca",8,8],["inf_cabeca",28,12],["inf_cabeca",13,12],["inf_cabeca",24,8],["inf_cabeca",15,8],["inf_retorcido",44,9],["inf_retorcido",35,8],["inf_retorcido",39,12],["inf_retorcido",32,11],["inf_retorcido",22,12],["inf_retorcido",41,8],["inf_vela",57,10],["inf_vela",50,12],["inf_vela",53,9],["inf_vela",46,12],["inf_vela",48,8],["inf_vela",42,12],["inf_azul",20,24],["inf_azul",8,21],["inf_azul",30,20],["inf_azul",13,24],["inf_azul",25,22],["inf_azul",17,20],["inf_azul",22,20],["inf_cranio_azul",46,24],["inf_cranio_azul",38,22],["inf_cranio_azul",33,24],["inf_cranio_azul",43,20],["inf_cranio_azul",28,24],["inf_cranio_azul",41,24],["inf_arvore",57,22],["inf_arvore",51,20],["inf_arvore",53,24],["inf_arvore",48,21],["inf_arvore",50,24],["inf_mina",14,33],["inf_mina",33,34],["inf_mina",24,32],["inf_mina",9,36],["inf_mina",19,36],["inf_mina",28,35],["inf_mina",11,32],["inf_krampus",46,36],["inf_krampus",40,32],["inf_krampus",37,36],["inf_krampus",43,34],["inf_krampus",30,32],["inf_krampus",36,32],["inf_caldeirao",56,32],["inf_caldeirao",51,34],["inf_caldeirao",54,36],["inf_caldeirao",48,32],["inf_caldeirao",57,36]],
  hades:[["inf_condenado",26,9],["inf_condenado",19,10],["inf_condenado",9,10],["inf_condenado",16,8],["inf_condenado",13,12],["inf_condenado",22,12],["inf_condenado",22,8],["inf_diabrete",34,9],["inf_diabrete",38,12],["inf_diabrete",30,10],["inf_diabrete",44,8],["inf_diabrete",40,9],["inf_diabrete",42,12],["inf_cranio",57,8],["inf_cranio",56,12],["inf_cranio",53,9],["inf_cranio",47,10],["inf_cranio",51,12],["inf_olho",19,36],["inf_olho",23,32],["inf_olho",7,36],["inf_olho",17,33],["inf_olho",14,36],["inf_olho",11,34],["inf_ardente",37,34],["inf_ardente",31,36],["inf_ardente",42,34],["inf_ardente",29,32],["inf_ardente",25,35],["inf_ardente",34,32],["inf_ardente",44,36],["inf_anciao",54,33],["inf_anciao",59,32],["inf_anciao",50,33],["inf_anciao",59,36],["inf_anciao",46,33],["w_drake",18,24],["w_drake",8,20],["w_drake",22,20],["w_drake",13,22],["w_imp",30,24],["w_imp",26,22],["w_imp",16,21],["tiny",40,20],["tiny",35,22],["tiny",32,20],["w_cerberus",48,24],["w_cerberus",44,22],["w_cerberus",38,24],["w_cerberus",47,20],["fly",56,21],["fly",53,24],["blood",59,24],["blood",52,20]],
  esgotos:[["w_rat_gigante",31,11],["w_rat_gigante",12,11],["w_rat_gigante",21,8],["w_rat_gigante",25,12],["w_rat_gigante",8,8],["w_rat_gigante",16,8],["w_rat_gigante",18,12],["w_rat_gigante",34,8],["w_slime",47,8],["w_slime",58,12],["w_slime",42,12],["w_slime",53,9],["w_slime",38,10],["w_slime",28,8],["w_slime",50,12],["w_slime",35,12],["w_slime",56,8],["w_slime",44,9],["w_slime",21,33],["w_slime",8,32],["w_slime",30,35],["w_slime",14,36],["w_slime",25,36],["w_slime",27,32],["w_slime",17,32],["w_slime_azul",45,35],["w_slime_azul",59,34],["w_slime_azul",38,33],["w_slime_azul",52,32],["w_slime_azul",55,36],["w_slime_azul",33,32],["w_slime_azul",41,36],["w_slime_azul",49,36],["w_slime_azul",43,32],["w_slime_azul",35,36],["w_slime_azul",48,32]],
  templo:[["w_centaur_patio",15,8],["w_centaur_patio",27,7],["w_centaur_patio",8,4],["w_centaur_patio",20,4],["w_centaur_patio",12,5],["w_centaur_patio",23,6],["w_cyclops_patio",43,7],["w_cyclops_patio",35,4],["w_cyclops_patio",32,8],["w_cyclops_patio",38,8],["w_cyclops_patio",30,4],["w_cyclops_patio",40,4],["w_minotaur_patio",55,8],["w_minotaur_patio",49,4],["w_minotaur_patio",59,4],["w_minotaur_patio",47,8],["w_minotaur_patio",52,6],["w_minotaur_patio",45,4],["w_centaur_templo",10,23],["w_centaur_templo",24,21],["w_centaur_templo",18,24],["w_centaur_templo",14,20],["w_centaur_templo",20,20],["w_centaur_templo",22,24],["w_satyr1",35,24],["w_satyr1",31,20],["w_satyr1",28,24],["w_satyr1",36,20],["w_cyclops_templo",46,24],["w_cyclops_templo",41,22],["w_cyclops_templo",44,20],["w_cyclops_templo",38,23],["w_minotaur_templo",59,23],["w_minotaur_templo",52,20],["w_minotaur_templo",55,24],["w_minotaur_templo",49,22],["w_centaur_labirinto",17,36],["w_centaur_labirinto",28,39],["w_centaur_labirinto",8,40],["w_centaur_labirinto",22,40],["w_centaur_labirinto",13,39],["w_centaur_labirinto",10,36],["w_cyclops_labirinto",42,38],["w_cyclops_labirinto",35,36],["w_cyclops_labirinto",25,36],["w_cyclops_labirinto",38,40],["w_cyclops_labirinto",32,40],["w_cyclops_labirinto",30,36],["w_minotaur_labirinto",54,39],["w_minotaur_labirinto",48,36],["w_minotaur_labirinto",57,36],["w_minotaur_labirinto",46,40],["w_minotaur_labirinto",50,40],["w_asterio",58,40]],
  atrio:[["lance",12,8],["lance",28,11],["lance",19,12],["lance",36,8],["lance",23,8],["lance",8,12],["lance",33,12],["lance",16,9],["lance",31,8],["pal",49,11],["pal",59,8],["pal",41,12],["pal",45,8],["pal",53,8],["pal",56,12],["pal",38,11],["pal",46,12],["pal",52,12],["hammer",30,36],["hammer",18,36],["hammer",8,32],["hammer",24,32],["hammer",36,32],["hammer",12,36],["hammer",15,32],["hammer",21,34],["hammer",27,34],["w_satyr_atrio",56,35],["w_satyr_atrio",45,36],["w_satyr_atrio",50,32],["w_satyr_atrio",40,35],["w_satyr_atrio",59,32],["w_satyr_atrio",43,32],["w_satyr_atrio",52,36],["w_satyr_atrio",33,34],["w_satyr_atrio",47,33]],
  ceu:[["w_golem",27,11],["w_golem",8,9],["w_golem",36,8],["w_golem",18,8],["w_golem",13,12],["w_golem",32,12],["w_golem",22,12],["w_golem",30,8],["w_golem",24,8],["w_satyr2",48,9],["w_satyr2",58,12],["w_satyr2",42,12],["w_satyr2",52,12],["w_satyr2",55,9],["w_satyr2",44,8],["w_satyr2",39,10],["w_satyr2",46,12],["w_satyr2",59,8],["w_satyr2",17,33],["w_satyr2",28,36],["w_satyr2",8,36],["w_satyr2",23,32],["w_satyr2",12,32],["w_satyr2",21,36],["w_satyr2",14,36],["w_centaur",42,32],["w_centaur",57,32],["w_centaur",49,36],["w_centaur",36,36],["w_centaur",32,32],["w_centaur",54,36],["w_centaur",46,33],["w_centaur",59,36],["w_centaur",52,32],["w_centaur",39,34],["w_centaur",26,33]],
  harpias:[["w_harpy_tempestade",32,10],["w_harpy_tempestade",11,12],["w_harpy_tempestade",21,9],["w_harpy_tempestade",15,8],["w_harpy_tempestade",26,12],["w_harpy_tempestade",8,8],["w_harpy_tempestade",36,12],["w_harpy_tempestade",18,12],["w_harpy_tempestade",28,8],["w_satyr_ventos",57,10],["w_satyr_ventos",45,8],["w_satyr_ventos",51,12],["w_satyr_ventos",42,12],["w_satyr_ventos",39,9],["w_satyr_ventos",47,12],["w_satyr_ventos",53,8],["w_satyr_ventos",49,8],["w_satyr_ventos",54,12],["w_centaur_celeste",13,32],["w_centaur_celeste",34,34],["w_centaur_celeste",23,36],["w_centaur_celeste",28,32],["w_centaur_celeste",8,36],["w_centaur_celeste",18,34],["w_centaur_celeste",31,36],["w_centaur_celeste",15,36],["w_centaur_celeste",21,33],["w_gryphon_nuvens",46,35],["w_gryphon_nuvens",58,33],["w_gryphon_nuvens",53,36],["w_gryphon_nuvens",41,32],["w_gryphon_nuvens",50,32],["w_gryphon_nuvens",38,36],["w_gryphon_nuvens",55,32],["w_gryphon_nuvens",43,36],["w_gryphon_nuvens",37,32]],
  muralhas:[["w_gargoyle",20,11],["w_gargoyle",36,9],["w_gargoyle",8,8],["w_gargoyle",29,12],["w_gargoyle",13,12],["w_gargoyle",25,8],["w_gargoyle",16,8],["w_gargoyle",32,8],["w_gargoyle",34,12],["w_gorgon1",56,12],["w_gorgon1",47,8],["w_gorgon1",41,12],["w_gorgon1",52,9],["w_gorgon1",59,8],["w_gorgon1",45,12],["w_gorgon1",50,12],["w_gorgon1",43,8],["w_gorgon1",39,8],["w_gorgon2",23,36],["w_gorgon2",10,32],["w_gorgon2",30,32],["w_gorgon2",18,32],["w_gorgon2",14,36],["w_gorgon2",26,33],["w_gorgon3",43,33],["w_gorgon3",36,36],["w_gorgon3",39,32],["w_gorgon3",46,36],["w_gorgon3",32,36],["w_gorgon3",34,32],["w_cyclops",57,32],["w_cyclops",52,35],["w_cyclops",49,32],["w_cyclops",59,36],["w_cyclops",55,36],["w_cyclops",41,36]],
  coroa:[["w_harpy_dourada",16,10],["w_harpy_dourada",35,9],["w_harpy_dourada",26,12],["w_harpy_dourada",8,12],["w_harpy_dourada",21,8],["w_harpy_dourada",30,8],["w_harpy_dourada",11,9],["w_harpy_dourada",32,12],["w_harpy_dourada",13,12],["w_gargoyle_solar",59,11],["w_gargoyle_solar",46,12],["w_gargoyle_solar",52,8],["w_gargoyle_solar",42,8],["w_gargoyle_solar",39,12],["w_gargoyle_solar",54,12],["w_gargoyle_solar",49,10],["w_gargoyle_solar",56,8],["w_gargoyle_solar",38,8],["w_gryphon_aurora",30,34],["w_gryphon_aurora",17,33],["w_gryphon_aurora",40,36],["w_gryphon_aurora",8,36],["w_gryphon_aurora",23,36],["w_gryphon_aurora",36,32],["w_gryphon_aurora",12,32],["w_gryphon_aurora",26,33],["w_gryphon_aurora",14,36],["w_gryphon_aurora",34,36],["w_gryphon_solar",55,33],["w_gryphon_solar",48,35],["w_gryphon_solar",59,36],["w_gryphon_solar",44,32],["w_gryphon_solar",52,36],["w_gryphon_solar",50,32],["w_gryphon_solar",58,32],["w_gryphon_solar",41,32]],
  cais:[["cs_cao",8,10],["cs_cao",11,11],["cs_cao",14,11],["cs_viuva",17,8],["cs_cao",20,9],["cs_cao",23,12],["cs_guarda",26,9],["cs_cao",29,12],["cs_cao",32,10],["cs_viuva",35,9],["cs_cao",38,9],["cs_cao",41,9],["cs_viuva",44,9],["cs_cao",47,9],["cs_guarda",50,11],["cs_viuva",53,8],["cs_cao",56,8],["cs_viuva",59,12],["cs_guarda",8,36],["cs_viuva",11,32],["cs_cao",14,35],["cs_guarda",17,34],["cs_cao",20,34],["cs_cao",23,36],["cs_viuva",26,35],["cs_guarda",29,34],["cs_guarda",32,36],["cs_viuva",35,32],["cs_cao",38,36],["cs_cao",41,32],["cs_guarda",44,35],["cs_viuva",47,36],["cs_guarda",50,36],["cs_cao",53,35],["cs_viuva",56,35],["cs_guarda",59,35]],
  fundicao:[["fs_mastim",8,10],["fs_mastim",11,8],["fs_besteiro",14,9],["fs_mastim",17,12],["fs_mastim",20,10],["fs_mastim",23,9],["fs_golem",26,8],["fs_besteiro",29,8],["fs_mastim",32,8],["fs_mastim",35,12],["fs_besteiro",38,8],["fs_mastim",41,10],["fs_mastim",44,8],["fs_golem",47,12],["fs_mastim",50,12],["fs_besteiro",53,12],["fs_mastim",56,9],["fs_besteiro",59,11],["fs_golem",8,32],["fs_mastim",11,33],["fs_besteiro",14,35],["fs_golem",17,32],["fs_mastim",20,36],["fs_golem",23,35],["fs_besteiro",26,35],["fs_mastim",29,33],["fs_mastim",32,34],["fs_golem",35,35],["fs_besteiro",38,32],["fs_golem",41,36],["fs_mastim",44,36],["fs_mastim",47,36],["fs_besteiro",50,35],["fs_golem",53,32],["fs_besteiro",56,33],["fs_golem",59,32]],
  pomar:[["pd_pera",8,12],["pd_pera",11,10],["pd_pera",14,11],["pd_flor",17,12],["pd_pera",20,10],["pd_pera",23,8],["pd_pera",26,8],["pd_tronco",29,10],["pd_pera",32,11],["pd_flor",35,11],["pd_pera",38,8],["pd_pera",41,12],["pd_pera",44,12],["pd_tronco",47,10],["pd_pera",50,8],["pd_pera",53,9],["pd_flor",56,8],["pd_pera",59,8],["pd_pera",8,36],["pd_tronco",11,35],["pd_pera",14,35],["pd_flor",17,35],["pd_tronco",20,33],["pd_pera",23,35],["pd_pera",26,32],["pd_tronco",29,36],["pd_flor",32,35],["pd_pera",35,33],["pd_tronco",38,34],["pd_pera",41,34],["pd_pera",44,35],["pd_flor",47,36],["pd_tronco",50,33],["pd_pera",53,32],["pd_tronco",56,34],["pd_flor",59,36]],
  salinas:[["sl_tesoura",8,8],["sl_camarao",11,10],["sl_tesoura",14,11],["sl_tesoura",17,8],["sl_tesoura",20,12],["sl_camarao",23,11],["sl_ermitao",26,10],["sl_ermitao",29,8],["sl_camarao",32,10],["sl_tesoura",35,12],["sl_tesoura",38,8],["sl_camarao",41,12],["sl_tesoura",44,9],["sl_tesoura",47,8],["sl_tesoura",50,9],["sl_camarao",53,10],["sl_tesoura",56,11],["sl_tesoura",59,9],["sl_camarao",8,33],["sl_camarao",11,34],["sl_tesoura",14,32],["sl_tesoura",17,34],["sl_tesoura",20,35],["sl_ermitao",23,32],["sl_camarao",26,36],["sl_ermitao",29,33],["sl_ermitao",32,32],["sl_tesoura",35,34],["sl_camarao",38,35],["sl_tesoura",41,36],["sl_ermitao",44,33],["sl_ermitao",47,32],["sl_tesoura",50,33],["sl_ermitao",53,32],["sl_ermitao",56,34],["sl_camarao",59,32]],
  mosteiro:[["mo_broca",8,12],["mo_traca",11,10],["mo_traca",14,9],["mo_broca",17,8],["mo_traca",20,9],["mo_abade",23,11],["mo_broca",26,12],["mo_traca",29,9],["mo_broca",32,12],["mo_traca",35,10],["mo_abade",38,11],["mo_broca",41,10],["mo_abade",44,12],["mo_broca",47,11],["mo_traca",50,8],["mo_traca",53,11],["mo_broca",56,10],["mo_traca",59,8],["mo_broca",8,33],["mo_abade",11,32],["mo_abade",14,34],["mo_broca",17,35],["mo_abade",20,36],["mo_traca",23,35],["mo_broca",26,32],["mo_abade",29,33],["mo_traca",32,35],["mo_broca",35,33],["mo_abade",38,35],["mo_traca",41,36],["mo_broca",44,35],["mo_broca",47,34],["mo_traca",50,36],["mo_traca",53,33],["mo_broca",56,35],["mo_abade",59,34]],
  caravana:[["cv_faqueira",8,10],["cv_faqueira",11,8],["cv_faqueira",14,10],["cv_atirador",17,8],["cv_porteiro",20,11],["cv_atirador",23,10],["cv_faqueira",26,11],["cv_faqueira",29,12],["cv_faqueira",32,11],["cv_atirador",35,12],["cv_faqueira",38,10],["cv_faqueira",41,12],["cv_atirador",44,11],["cv_atirador",47,10],["cv_faqueira",50,12],["cv_faqueira",53,11],["cv_faqueira",56,9],["cv_porteiro",59,11],["cv_atirador",8,35],["cv_atirador",11,34],["cv_porteiro",14,32],["cv_porteiro",17,36],["cv_porteiro",20,33],["cv_faqueira",23,34],["cv_porteiro",26,36],["cv_porteiro",29,34],["cv_porteiro",32,33],["cv_faqueira",35,32],["cv_atirador",38,35],["cv_faqueira",41,34],["cv_faqueira",44,32],["cv_faqueira",47,35],["cv_faqueira",50,32],["cv_atirador",53,33],["cv_atirador",56,32],["cv_porteiro",59,36]],
  geleira:[["ge_bode",8,12],["ge_bode",11,10],["ge_bode",14,8],["ge_bode",17,10],["ge_foca",20,11],["ge_bode",23,12],["ge_bode",26,9],["ge_bode",29,12],["ge_foca",32,9],["ge_foca",35,8],["ge_bode",38,9],["ge_bode",41,10],["ge_urso",44,8],["ge_foca",47,11],["ge_bode",50,12],["ge_bode",53,11],["ge_foca",56,10],["ge_urso",59,9],["ge_bode",8,34],["ge_urso",11,33],["ge_foca",14,35],["ge_bode",17,34],["ge_foca",20,32],["ge_bode",23,36],["ge_bode",26,33],["ge_urso",29,32],["ge_urso",32,33],["ge_bode",35,34],["ge_urso",38,33],["ge_bode",41,35],["ge_urso",44,34],["ge_urso",47,36],["ge_foca",50,32],["ge_urso",53,33],["ge_foca",56,36],["ge_foca",59,34]],
  piche:[["pi_brasinha",8,11],["pi_brasinha",11,9],["pi_chamine",14,8],["pi_chamine",17,9],["pi_carvoeiro",20,10],["pi_brasinha",23,8],["pi_brasinha",26,10],["pi_brasinha",29,11],["pi_chamine",32,9],["pi_chamine",35,12],["pi_brasinha",38,10],["pi_brasinha",41,11],["pi_brasinha",44,10],["pi_brasinha",47,12],["pi_brasinha",50,9],["pi_chamine",53,8],["pi_carvoeiro",56,10],["pi_brasinha",59,9],["pi_chamine",8,34],["pi_chamine",11,32],["pi_brasinha",14,33],["pi_carvoeiro",17,32],["pi_carvoeiro",20,36],["pi_brasinha",23,33],["pi_chamine",26,32],["pi_brasinha",29,36],["pi_brasinha",32,33],["pi_carvoeiro",35,35],["pi_carvoeiro",38,36],["pi_carvoeiro",41,32],["pi_carvoeiro",44,33],["pi_chamine",47,34],["pi_chamine",50,32],["pi_brasinha",53,36],["pi_brasinha",56,34],["pi_carvoeiro",59,33]],
  teatro:[["te_bailarina",8,9],["te_ponto",11,11],["te_bailarina",14,10],["te_ponto",17,8],["te_bailarina",20,10],["te_bailarina",23,12],["te_bailarina",26,9],["te_bailarina",29,8],["te_bailarina",32,10],["te_ponto",35,8],["te_bailarina",38,9],["te_bailarina",41,10],["te_ponto",44,8],["te_bailarina",47,12],["te_bailarina",50,9],["te_ponto",53,8],["te_rei",56,9],["te_rei",59,8],["te_bailarina",8,32],["te_ponto",11,33],["te_rei",14,36],["te_rei",17,32],["te_rei",20,36],["te_rei",23,35],["te_ponto",26,36],["te_bailarina",29,32],["te_ponto",32,34],["te_bailarina",35,32],["te_bailarina",38,34],["te_rei",41,32],["te_rei",44,34],["te_bailarina",47,33],["te_ponto",50,32],["te_bailarina",53,36],["te_rei",56,32],["te_ponto",59,35]],
  jardimossos:[["jo_cervo",8,9],["jo_cervo",11,8],["jo_coruja",14,10],["jo_cervo",17,8],["jo_coveiro",20,9],["jo_coruja",23,11],["jo_cervo",26,8],["jo_coveiro",29,9],["jo_cervo",32,12],["jo_cervo",35,8],["jo_cervo",38,10],["jo_cervo",41,11],["jo_coruja",44,8],["jo_cervo",47,11],["jo_cervo",50,9],["jo_coruja",53,11],["jo_cervo",56,8],["jo_coruja",59,9],["jo_coveiro",8,33],["jo_cervo",11,35],["jo_coruja",14,33],["jo_cervo",17,36],["jo_cervo",20,33],["jo_coveiro",23,34],["jo_coveiro",26,32],["jo_cervo",29,36],["jo_cervo",32,35],["jo_coveiro",35,34],["jo_coruja",38,32],["jo_coveiro",41,36],["jo_coruja",44,33],["jo_cervo",47,36],["jo_coruja",50,33],["jo_coveiro",53,35],["jo_coveiro",56,36],["jo_coruja",59,34]],
  estacao:[["es_maquinista",8,10],["es_picotador",11,8],["es_picotador",14,10],["es_maquinista",17,11],["es_passageira",20,8],["es_picotador",23,11],["es_maquinista",26,10],["es_picotador",29,12],["es_picotador",32,11],["es_maquinista",35,12],["es_picotador",38,11],["es_maquinista",41,9],["es_picotador",44,12],["es_passageira",47,8],["es_maquinista",50,11],["es_picotador",53,10],["es_passageira",56,8],["es_maquinista",59,11],["es_passageira",8,34],["es_passageira",11,32],["es_maquinista",14,36],["es_picotador",17,34],["es_picotador",20,33],["es_maquinista",23,35],["es_picotador",26,34],["es_maquinista",29,32],["es_passageira",32,33],["es_maquinista",35,35],["es_picotador",38,36],["es_maquinista",41,33],["es_passageira",44,35],["es_maquinista",47,32],["es_picotador",50,36],["es_passageira",53,33],["es_maquinista",56,32],["es_passageira",59,35]],
  barragem:[["ba_ariete",8,10],["ba_ariete",11,11],["ba_ariete",14,9],["ba_ariete",17,12],["ba_ariete",20,8],["ba_garca",23,12],["ba_carcereiro",26,11],["ba_ariete",29,9],["ba_ariete",32,11],["ba_garca",35,8],["ba_ariete",38,12],["ba_ariete",41,9],["ba_garca",44,8],["ba_garca",47,11],["ba_carcereiro",50,10],["ba_ariete",53,12],["ba_ariete",56,8],["ba_garca",59,9],["ba_ariete",8,32],["ba_garca",11,35],["ba_carcereiro",14,33],["ba_garca",17,35],["ba_carcereiro",20,32],["ba_ariete",23,33],["ba_carcereiro",26,34],["ba_ariete",29,35],["ba_carcereiro",32,33],["ba_ariete",35,32],["ba_carcereiro",38,34],["ba_garca",41,36],["ba_ariete",44,34],["ba_garca",47,32],["ba_ariete",50,35],["ba_garca",53,36],["ba_carcereiro",56,32],["ba_carcereiro",59,36]],
  enxame:[["en_vespa",8,10],["en_vespa",11,9],["en_louva",14,10],["en_louva",17,8],["en_vespa",20,10],["en_escaravelho",23,9],["en_vespa",26,11],["en_vespa",29,10],["en_vespa",32,12],["en_louva",35,11],["en_vespa",38,12],["en_vespa",41,9],["en_escaravelho",44,10],["en_vespa",47,12],["en_louva",50,9],["en_vespa",53,10],["en_louva",56,11],["en_vespa",59,8],["en_vespa",8,33],["en_louva",11,34],["en_escaravelho",14,36],["en_escaravelho",17,34],["en_vespa",20,33],["en_escaravelho",23,35],["en_escaravelho",26,36],["en_escaravelho",29,32],["en_vespa",32,36],["en_vespa",35,32],["en_louva",38,34],["en_louva",41,36],["en_vespa",44,33],["en_escaravelho",47,34],["en_vespa",50,32],["en_escaravelho",53,35],["en_louva",56,36],["en_louva",59,34]],
  mangueolhos:[["mg_salamandra",8,12],["mg_ra",11,10],["mg_salamandra",14,12],["mg_ra",17,10],["mg_ra",20,12],["mg_sapo",23,8],["mg_salamandra",26,11],["mg_salamandra",29,10],["mg_salamandra",32,9],["mg_salamandra",35,11],["mg_salamandra",38,12],["mg_salamandra",41,9],["mg_salamandra",44,8],["mg_salamandra",47,12],["mg_sapo",50,11],["mg_ra",53,9],["mg_ra",56,8],["mg_salamandra",59,11],["mg_ra",8,35],["mg_salamandra",11,32],["mg_salamandra",14,35],["mg_sapo",17,33],["mg_sapo",20,34],["mg_sapo",23,35],["mg_sapo",26,34],["mg_ra",29,35],["mg_sapo",32,36],["mg_ra",35,35],["mg_salamandra",38,34],["mg_ra",41,35],["mg_sapo",44,34],["mg_ra",47,36],["mg_salamandra",50,32],["mg_salamandra",53,33],["mg_sapo",56,34],["mg_salamandra",59,33]],
  arquivo:[["ar_cao",8,10],["ar_cao",11,12],["ar_escriba",14,9],["ar_cao",17,12],["ar_cao",20,9],["ar_cao",23,8],["ar_escriba",26,10],["ar_escriba",29,12],["ar_cao",32,11],["ar_atlas",35,9],["ar_cao",38,11],["ar_cao",41,9],["ar_escriba",44,11],["ar_atlas",47,10],["ar_cao",50,12],["ar_cao",53,11],["ar_cao",56,10],["ar_escriba",59,8],["ar_cao",8,32],["ar_escriba",11,36],["ar_atlas",14,33],["ar_atlas",17,35],["ar_cao",20,36],["ar_escriba",23,33],["ar_atlas",26,34],["ar_atlas",29,35],["ar_escriba",32,32],["ar_escriba",35,35],["ar_cao",38,36],["ar_cao",41,35],["ar_cao",44,33],["ar_cao",47,35],["ar_atlas",50,34],["ar_escriba",53,33],["ar_atlas",56,36],["ar_atlas",59,34]],
  recife:[["re_moreia",8,9],["re_raia",11,12],["re_moreia",14,10],["re_moreia",17,11],["re_moreia",20,9],["re_moreia",23,12],["re_moreia",26,10],["re_raia",29,11],["re_moreia",32,9],["re_peixe",35,11],["re_moreia",38,8],["re_raia",41,11],["re_moreia",44,9],["re_raia",47,10],["re_moreia",50,12],["re_raia",53,9],["re_peixe",56,12],["re_moreia",59,8],["re_raia",8,36],["re_peixe",11,34],["re_moreia",14,33],["re_raia",17,35],["re_raia",20,36],["re_moreia",23,34],["re_peixe",26,36],["re_peixe",29,32],["re_moreia",32,36],["re_moreia",35,35],["re_moreia",38,32],["re_peixe",41,36],["re_raia",44,33],["re_moreia",47,35],["re_raia",50,33],["re_peixe",53,36],["re_moreia",56,35],["re_raia",59,36]],
  invertida:[["in_querubim",8,9],["in_querubim",11,12],["in_querubim",14,11],["in_querubim",17,9],["in_serafim",20,8],["in_penitente",23,10],["in_serafim",26,11],["in_serafim",29,12],["in_querubim",32,10],["in_penitente",35,8],["in_serafim",38,9],["in_querubim",41,12],["in_querubim",44,10],["in_querubim",47,8],["in_querubim",50,9],["in_serafim",53,11],["in_querubim",56,9],["in_querubim",59,12],["in_querubim",8,36],["in_serafim",11,34],["in_querubim",14,35],["in_penitente",17,34],["in_penitente",20,33],["in_penitente",23,36],["in_querubim",26,32],["in_serafim",29,34],["in_querubim",32,36],["in_penitente",35,33],["in_penitente",38,35],["in_serafim",41,34],["in_penitente",44,32],["in_penitente",47,33],["in_serafim",50,32],["in_querubim",53,34],["in_serafim",56,35],["in_querubim",59,34]],
  poco:[["po_chacal",8,12],["po_chacal",11,11],["po_chacal",14,10],["po_olho",17,9],["po_chacal",20,10],["po_olho",23,9],["po_olho",26,11],["po_chacal",29,10],["po_chacal",32,8],["po_chacal",35,12],["po_chacal",38,10],["po_chacal",41,12],["po_brutamontes",44,9],["po_chacal",47,8],["po_olho",50,12],["po_olho",53,11],["po_chacal",56,12],["po_brutamontes",59,10],["po_brutamontes",8,32],["po_brutamontes",11,34],["po_brutamontes",14,33],["po_olho",17,32],["po_chacal",20,36],["po_olho",23,34],["po_chacal",26,35],["po_chacal",29,34],["po_chacal",32,33],["po_chacal",35,36],["po_brutamontes",38,35],["po_brutamontes",41,36],["po_olho",44,33],["po_chacal",47,35],["po_brutamontes",50,32],["po_olho",53,33],["po_olho",56,36],["po_brutamontes",59,35]],
  ossario:[["os_mamute",8,12],["os_raptor",11,10],["os_raptor",14,12],["os_mamute",17,11],["os_mamute",20,10],["os_raptor",23,9],["os_mamute",26,10],["os_tatu",29,12],["os_mamute",32,9],["os_raptor",35,10],["os_raptor",38,11],["os_raptor",41,9],["os_raptor",44,8],["os_tatu",47,12],["os_raptor",50,8],["os_raptor",53,9],["os_tatu",56,8],["os_mamute",59,11],["os_tatu",8,32],["os_raptor",11,36],["os_mamute",14,32],["os_tatu",17,33],["os_raptor",20,35],["os_mamute",23,33],["os_mamute",26,34],["os_raptor",29,35],["os_tatu",32,36],["os_tatu",35,35],["os_tatu",38,33],["os_tatu",41,36],["os_tatu",44,33],["os_raptor",47,34],["os_raptor",50,33],["os_raptor",53,32],["os_mamute",56,35],["os_mamute",59,34]],
  bazar:[["bz_bolsa",8,12],["bz_bolsa",11,8],["bz_tapete",14,10],["bz_bolsa",17,11],["bz_bolsa",20,9],["bz_bolsa",23,10],["bz_tapete",26,8],["bz_tapete",29,12],["bz_balanca",32,9],["bz_bolsa",35,11],["bz_bolsa",38,8],["bz_balanca",41,11],["bz_bolsa",44,8],["bz_bolsa",47,10],["bz_tapete",50,9],["bz_tapete",53,11],["bz_bolsa",56,9],["bz_bolsa",59,12],["bz_tapete",8,33],["bz_bolsa",11,34],["bz_tapete",14,36],["bz_balanca",17,34],["bz_bolsa",20,35],["bz_balanca",23,36],["bz_tapete",26,32],["bz_bolsa",29,33],["bz_balanca",32,35],["bz_bolsa",35,33],["bz_bolsa",38,32],["bz_balanca",41,34],["bz_balanca",44,33],["bz_tapete",47,32],["bz_tapete",50,33],["bz_balanca",53,35],["bz_bolsa",56,34],["bz_balanca",59,33]]}
 // Trechos do mais fraco ao mais forte, ligados pelas pontas: a direita de um passa para a esquerda do seguinte. `linhas` é a primeira linha
 // de cada um; 12 linhas ou mais entre dois trechos, para a tela em pé não alcançar o vizinho.
 const hunt=(passo,vaga0,cena,nomes,vagas,linhas=[8,32])=>({passo,vaga0,chegada:[3,linhas[0]+2],faixas:nomes.map((nome,i)=>({y0:linhas[i],x0:0,x1:63,cena:cena+(i+1),nome})),
  passagens:linhas.slice(1).flatMap((y,i)=>[{x:63,y0:linhas[i],para:[2,y+2]},{x:0,y0:y,para:[61,linhas[i]+2]}]),vagas:vagas.map(([k,x,y])=>({k:'rpg_'+k,x,y,count:1,radius:0,seconds:30}))})
 // Passagem para um trecho de outro andar. O servidor aceita a mesma ida e volta (world_command, servidor/inferno-e-praga.sql).
 const liga=(Z,...q)=>({...Z,passagens:[...Z.passagens,...q]})
 const ZONAS={
  // A cidade, zona segura, onde todos se encontram: a praça (primeira faixa, onde se chega) e a rua do mercado, ligadas pelas pontas. A casa de
  // cada jogador é a última faixa, aberta pelo botão MINHA CASA ou pela porta no fim da praça: lá dentro ninguém vê ninguém.
  // As casas de chegada são as que o servidor aceita no andar 0 (world_command): mudar uma daqui pede mudar o servidor.
  // Moradores com serviço ficam na linha do fundo da faixa `f`, cada um com a própria mesa (já vem na arte deles). O baú do depot fica dentro da casa. `lugares`: portas que se tocam.
  inicial:{passo:4,chegada:[32,24],lar:[32,11],faixas:[{y0:21,x0:0,x1:63,cena:'cidade1',nome:'Praça Central'},{y0:33,x0:0,x1:63,cena:'cidade2',nome:'Rua do Mercado'},
    {y0:9,x0:24,x1:39,cena:'casa',nome:'Minha casa',sons:[['fogo',408,260,.7],['fogo',-3,150,.45]]}],
   passagens:[{x:63,y0:21,para:[9,35]},{x:0,y0:33,para:[56,22]}],vagas:[],
   moradores:[{id:'w_alchemist',x:15,f:0},{id:'w_enchanter',x:23,f:0},{id:'w_blacksmith',x:41,f:0},{id:'w_quests',x:37,f:0,gente:'cartografa'},{id:'w_hunt',x:52,f:0,arte:'huge'},{id:'w_depot',x:28,f:2,bau:true}],
   lugares:[{id:'minha_casa',nome:'Minha casa',px:1968,f:0,larg:60},{id:'w_hunt',nome:'Casa de Caça',px:1626,f:0,larg:44,mudo:true},{id:'w_hunt',nome:'Casa de Caça',px:1270,f:1,larg:60},{id:'w_hunt',nome:'Portão das Caçadas',px:1740,f:1,larg:90,alto:52},{id:'w_casa',nome:'Arrumar a casa',px:408,f:2,larg:96,alto:52}]},
  // Hunts: dois ou três trechos, sem portal: andar até o fim da faixa passa para o trecho vizinho. A volta para a cidade é pelo botão
  // IR PARA A CIDADE. A chegada fica na ponta esquerda do primeiro. `vaga0` é o primeiro índice das vagas no servidor: os mapas
  // vistos de cima continuam com as deles, porque a versão anterior do jogo ainda as usa.
  legacy:hunt(3,15000,'cursed',['Alameda das Velas','Fundo do Cemitério'],VAGAS.legacy),
  bosque:hunt(0,15100,'bosque',['Clareira de Sylvaren','Raízes Antigas'],VAGAS.bosque),
  olimpo:hunt(3,15200,'altheon',['Jardins de Altheon','Templo Suspenso'],VAGAS.olimpo),
  estige:hunt(4,15300,'nerethis',['Margens do Estige','Cripta Submersa'],VAGAS.estige),
  // Vorgath tem seis trechos em dois andares: `liga` leva do Trono de Hades ao Ossário e de volta (as pontas são de zonas diferentes).
  hades:liga(hunt(4,10000,'vorgath',['Portões de Vorgath','Campos de Lava','Trono de Hades'],VAGAS.hades,[8,32,20]),{x:63,y0:20,zona:'hades2',para:[2,10],nome:'Ossário dos Condenados'}),
  hades2:liga(hunt(4,16200,'fundo',['Ossário dos Condenados','Bosque da Chama Azul','Cozinha do Diabo'],VAGAS.hades2,[8,20,32]),{x:0,y0:8,zona:'hades',para:[61,22],nome:'Trono de Hades'}),
  // Só o zumbi que explode e as moscas (pedido do dono, 25/12/2026).
  plague:hunt(3,16100,'plague',['Vila Empesteada','Ninho das Moscas'],VAGAS.plague),
  // Mapas que estavam fechados e voltaram com cenário de lado (23/12/2026). `templo` reúne os três andares das Ruínas de Cnossos.
  esgotos:hunt(3,15400,'esgoto',['Galerias do Esgoto','Poço da Roda'],VAGAS.esgotos),
  templo:hunt(3,15500,'cnossos',['Pátio das Estátuas','Templo Partido','Labirinto de Astério'],VAGAS.templo,[4,20,36]),
  atrio:hunt(3,15600,'atrio',['Arcos do Átrio','Átrio do Sol'],VAGAS.atrio),
  ceu:hunt(0,15700,'eter',['Jardins do Éter','Ponte do Eclipse'],VAGAS.ceu),
  harpias:hunt(0,15800,'harpias',['Campos das Harpias','Ninhal da Tempestade'],VAGAS.harpias),
  muralhas:hunt(4,15900,'muralhas',['Muralhas Vivas','Olhos de Kharveth'],VAGAS.muralhas),
  coroa:hunt(0,16000,'coroa',['Escadaria da Aurora','Trono Solar'],VAGAS.coroa),
  // As hunts de dados (hunts.json), do 55 ao 67.
  cais:hunt(4,16300,'cais',['Cais dos Afogados','Estaleiro Afundado'],VAGAS.cais),
  fundicao:hunt(4,16400,'fundicao',['Fundição do Silêncio','Sala das Fornalhas'],VAGAS.fundicao),
  pomar:hunt(0,16500,'pomar',['Pomar de Dentes','Pomar Velho'],VAGAS.pomar),
  // Do 60 ao 100 (28/12/2026): andares 33 a 49, depois dos reservados das dungeons (mundo.json, `andar`).
  salinas:hunt(4,16600,'salinas',['Porto do Sal','Caverna dos Prismas'],VAGAS.salinas),
  mosteiro:hunt(4,16700,'mosteiro',['Claustro da Seda','Biblioteca Devorada'],VAGAS.mosteiro),
  caravana:hunt(3,16800,'caravana',['Trilha do Eclipse','Acampamento dos Mercadores'],VAGAS.caravana),
  geleira:hunt(4,16900,'geleira',['Passo do Degelo','Santuário da Aurora'],VAGAS.geleira),
  piche:hunt(4,17000,'piche',['Minas de Carvão','Coração da Caldeira'],VAGAS.piche),
  teatro:hunt(4,17100,'teatro',['Plateia Vazia','Bastidores da Meia-Noite'],VAGAS.teatro),
  jardimossos:hunt(0,17200,'jardimossos',['Alameda das Costelas','Jazigo em Flor'],VAGAS.jardimossos),
  estacao:hunt(4,17300,'estacao',['Plataforma de Cinza','Viaduto das Almas'],VAGAS.estacao),
  barragem:hunt(4,17400,'barragem',['Muralha das Águas','Galeria das Turbinas'],VAGAS.barragem),
  enxame:hunt(0,17500,'enxame',['Ninhos do Eclipse','Colmeia de Âmbar'],VAGAS.enxame),
  mangueolhos:hunt(0,17600,'mangueolhos',['Várzea dos Espreitadores','Santuário da Íris'],VAGAS.mangueolhos),
  arquivo:hunt(4,17700,'arquivo',['Estantes de Pele','Câmara dos Nervos'],VAGAS.arquivo),
  recife:hunt(4,17800,'recife',['Ilhas de Madrepérola','Farol das Nuvens'],VAGAS.recife),
  invertida:hunt(4,17900,'invertida',['Átrio de Cabeça para Baixo','Nave do Céu Partido'],VAGAS.invertida),
  poco:hunt(3,18000,'poco',['Deserto sem Sombra','Altar do Sol Negro'],VAGAS.poco),
  ossario:hunt(3,18100,'ossario',['Ravina dos Fósseis','Cripta da Ampulheta'],VAGAS.ossario),
  bazar:hunt(3,18200,'bazar',['Rua das Mil Ofertas','Feira do Último Dia'],VAGAS.bazar),
  // Salas de chefe (salas.js troca a cena e o nome na entrada) e arena da GvG (gvg.js). Uma faixa só, sem passagem; `origem` é a coluna onde
  // começa a cena, que é mais larga que o chão. As colunas da GvG são as que o servidor aceita (gvg_piso).
  boss_room:{passo:4,chegada:[15,24],faixas:[{y0:22,x0:12,x1:51,origem:0,cena:'cume1',nome:'Sala de chefe'}],vagas:[]},
  varkhun_arena:{passo:3,chegada:[8,27],faixas:[{y0:23,x0:0,x1:16,cena:'varkhun',nome:'Arena do Varkhun'}],vagas:[]}, // cenário, câmera e escala em varkhun.js
  gvg_arena:{passo:3,chegada:[10,24],faixas:[{y0:22,x0:8,x1:55,origem:0,cena:'gvg1',nome:'Arena da GvG'}],vagas:[]}
 }
 const api={zonas:ZONAS,linhas:LINHAS}
 LateralCenas.carrega('cidade1') // é a primeira tela: a arte começa a baixar junto com o jogo
 const de=z=>z&&ZONAS[z.key]||null
 api.de=z=>!!de(z)
 // Faixa em que a linha local y (0 a 47) cai; fora de todas, a mais próxima.
 function faixa(z,y){const Z=de(z);return Z.faixas.find(f=>y>=f.y0&&y<f.y0+LINHAS)||Z.faixas.slice().sort((a,b)=>abs(a.y0+2-y)-abs(b.y0+2-y))[0]}
 api.faixa=(z,o)=>faixa(z,(o.gy??floor(o.y/T))-z.base)
 const ocupado=(Z,x,y)=>Z.moradores?.some(m=>y===Z.faixas[m.f].y0&&abs(x-m.x)<=1)
 // A casa do jogador divide o andar com a cidade, mas não é vista de lá nem no mapa grande.
 const lar=f=>f.cena==='casa'||f.cena==='casa2',vizinhas=(z,f)=>de(z).faixas.filter(g=>lar(g)===lar(f))
 api.emCasa=(z,o)=>!!de(z)&&lar(api.faixa(z,o))
 const livre=(Z,x,y)=>Z.faixas.some(f=>y>=f.y0&&y<f.y0+LINHAS&&x>=f.x0&&x<=f.x1)&&!ocupado(Z,x,y)
 // Onde começa a cena de uma faixa, em pixels do mundo.
 const origem=api.origem=f=>(f.origem??f.x0)*T
 // Chão de uma zona em texto (0 livre, 1 parede), linha por linha: montaMundo (game.js), salas de chefe e GvG.
 api.solido=k=>Array.from({length:3072},(_,i)=>livre(ZONAS[k],i%64,i>>6)?'0':'1').join('')
 // Moradores com serviço: cada um ganha o seu lugar, para o clique e para os testes.
 api.moradores=hosts=>{const Z=ZONAS.inicial
  for(const m of Z.moradores){const h=hosts.find(h=>h.id===m.id),y=Z.faixas[m.f].y0;if(h){h.x=m.x;h.y=y;h.building={id:'lt-'+m.id,x:m.x,y,w:0,h:0,lateral:true}}}}
 // Clique ou aproximação: devolve o morador (ou o baú do depot) mais perto, ou a porta perto do ponto.
 api.alvo=(o,z,hosts)=>{const Z=de(z);if(!Z?.moradores)return null
  const f=api.faixa(z,o),n=Z.faixas.indexOf(f),yh=(z.base+f.y0)*T,longe=m=>abs(o.x-m.x*T-16)
  const perto=o.y>=yh-60&&o.y<=yh+34&&Z.moradores.filter(m=>m.f===n&&longe(m)<=46).sort((a,b)=>longe(a)-longe(b))[0];if(perto)return hosts.find(h=>h.id===perto.id)
  for(const l of Z.lugares)if(l.f===n&&abs(o.x-origem(f)-l.px)<=l.larg/2&&o.y>=yh-96&&o.y<yh+6)return {id:l.id}
  return null}
 // Altura do que se vê, em pixels do jogo: mais perto que na visão de cima, para o herói não ficar pequeno.
 // Em tela em pé, garante 9 casas de largura.
 const varkhun=f=>f.cena==='varkhun'
 api.escala=(larg,alt,zoom)=>window.RPVarkhun?.escala(larg,alt)??max(VISTA/alt,290/larg)*100/min(180,max(90,zoom))
 // Onde a câmera deve ficar: horizonte a 40% da altura. Se o chão não couber nos 60% de baixo, desce com o herói.
 api.camera=(z,foco,vw,vh)=>{const f=api.faixa(z,foco);if(varkhun(f))return RPVarkhun.camera(z,foco,vw,vh);const yh=(z.base+f.y0)*T,x0=f.x0*T,x1=(f.x1+1)*T
  const cima=yh-round(vh*.4),baixo=yh+LINHAS*T+14-vh
  const y=(baixo<=cima?cima:max(cima,min(baixo,foco.y-round(vh*.64))))+max(0,min(30,foco.y-yh-88)) // nas linhas da frente sobe um pouco: a barra de habilidades não cobre o herói
  // Folga nas pontas: os painéis da tela não cobrem quem está encostado na parede. No celular eles são maiores.
  const m=lar(f)?(document.body.classList.contains('rp-touch')?180:70):130,a=x0-m,b=x1-vw+m
  const x=a>b?(x0+x1-vw)/2:max(a,min(b,foco.x-vw/2))
  return {x,y,horizonte:yh}}
 // Baú do depot (arte/lateral/depot.py): seis quadros. A tampa sobe quando a janela dele abre e desce quando fecha; fechado, a fechadura brilha.
 let bauImg=null,tampa=0,tampaEm=0
 function bau(c,x,y,t){
  const A=DEPOT_ARTE;if(!bauImg){bauImg=new Image();bauImg.src=A.src}if(!bauImg.naturalWidth)return
  const alvo=window.RPDepot?.aberto()?4:0;if(tampa!==alvo&&abs(t-tampaEm)>.07){tampaEm=t;tampa+=alvo>tampa?1:-1}
  const q=tampa===4?4+(floor(t*2.5)&1):tampa,X=x-A.w/2,Y=y-A.h+A.pe;c.drawImage(bauImg,q*A.w,0,A.w,A.h,X,Y,A.w,A.h)
  const s=t%4.6;if(!tampa&&s<.36){const r=s<.12||s>.24?1:3;c.fillStyle='#fff6cc';c.fillRect(x-4-r,Y+37,2*r+1,1);c.fillRect(x-4,Y+37-r,1,2*r+1)}
 }
 // Por cima da cena da cidade, na ordem: moradores com serviço, vapor do caldeirão da Encantadora e o nome de cada um e das portas.
 const VAPOR=[['v',[[3,9,34,5,'#a8e89a',4,9,2]]]]
 function servicos(c,z,f,cx,cy,vw,vh,t){
  const Z=de(z),n=Z.faixas.indexOf(f),M=Z.moradores.filter(m=>m.f===n&&abs(m.x*T-cx-vw/2)<vw/2+90),yh=(z.base+f.y0)*T
  for(const m of M){const id=m.arte||m.id;if(m.bau){bau(c,m.x*T+16,yh+22,t);continue}if(m.gente){LateralGente.pinta(c,m.gente,window.RPQuests?.falando()?'parado':'faz',m.x*T+16,yh+22,t);continue}if(!imgs[id]?.idle?.width){Sprites.load(id).catch(e=>console.warn(id,e));continue} // passa na frente do bestiário, que chega um por vez
   sprite(c,{id,x:m.x*T+16,y:yh+22,flip:!!m.flip,phase:m.x*.37},t);RPArte.morador?.(c,id,m.x*T+16,yh+22,t,m.x*.37,!!m.flip)
   if(id==='w_enchanter')LateralCenas.lista(c,{},VAPOR,m.x*T+16,yh,cx,cy,vw,vh,t)}
  // Nome sobre a cabeça ou a porta, como as placas das lojas.
  c.font='13px Jersey,monospace';c.textAlign='center';c.lineWidth=3;c.strokeStyle='#1c1410'
  const nome=(texto,x,y,cor)=>{c.strokeText(texto,x,y);c.fillStyle=cor;c.fillText(texto,x,y)}
  for(const m of M)if(MOB_TYPES[m.id]?.name)nome(MOB_TYPES[m.id].name,m.x*T+16,yh-42,'#f4db9d')
  const q=M.find(m=>m.id==='w_quests');if(q)window.RPQuests?.sinal(c,q.x*T+16,yh-56,t)
  window.RPRuptura?.praca(c,z,n,yh,cx,vw,t)
  for(const l of Z.lugares)if(l.f===n&&!l.mudo)nome(l.nome,origem(f)+l.px,yh-(l.alto||70),'#bfe3ff')
 }
 // Setas no chão de cada ponta com passagem: a direita sempre avança (ouro), a esquerda sempre volta (azul), com o nome do trecho para onde vai.
 // Passagem ainda fechada (dungeon com elite vivo) fica apagada. Pixel do tamanho do cenário: luz na aba de cima, sombra na de baixo, contorno de 1 px.
 const TONS={avanca:['#fff0b4','#ffd36a','#c98f34'],volta:['#e2f3ff','#9fd4ff','#5a8fc4'],fechada:['#a59c91','#8b8177','#625a52']},prontas={}
 function seta(tom,d){const k=tom+d;if(prontas[k])return prontas[k]
  const c=document.createElement('canvas'),g=c.getContext('2d'),[luz,cor,sombra]=TONS[tom];c.width=25;c.height=29
  const ponto=(i,j,q)=>{g.fillStyle=q;g.fillRect(d>0?i:24-i,j,1,1)},tem=(i,j)=>{const m=j>=0&&j<27?13-abs(13-j):-1;return m>=0&&i>=m&&i<m+9}
  for(let j=-1;j<28;j++)for(let i=-1;i<24;i++)if(tem(i,j)){const m=13-abs(13-j);ponto(i+1,j+1,i===m+8||j===0?luz:j<14?cor:i===m?sombra:j>24?sombra:(i+j)%7?cor:sombra)}else if(tem(i-1,j)||tem(i+1,j)||tem(i,j-1)||tem(i,j+1))ponto(i+1,j+1,'#17100c')
  return prontas[k]=c}
 // As setas de cada ponta da faixa, para o desenho e o toque.
 const nomes={} // largura de cada nome de trecho, medida ao desenhar
 // Do fim do chão ao meio das setas. No celular deitado os botões e o painel ficam nas pontas.
 const recuo=(d,vw,vh)=>vw>vh&&document.body.classList.contains('rp-touch')?(d>0?112:78):46
 // Quantas casas de cada ponta têm o meio em cima das setas (30 px para cada lado): pisar nelas atravessa.
 api.casasDaSeta=(d,vw,vh)=>floor((recuo(d,vw,vh)+30-T/2)/T)+1
 function pontas(z,f,vw,vh){
  const Z=de(z)
  return (Z.passagens||[]).filter(q=>q.y0===f.y0).map(q=>{const d=q.x>31?1:-1,fora=recuo(d,vw,vh)
   return {q,d,x:f.x0*T+(d>0?(f.x1-f.x0+1)*T-fora:fora),nome:(q.zona?q:Z.faixas.find(g=>q.para[1]>=g.y0&&q.para[1]<g.y0+LINHAS)).nome}})
 }
 function setas(c,z,f,cx,vw,vh,t){
  const yh=(z.base+f.y0)*T
  for(const {d,x,nome} of pontas(z,f,vw,vh)){if(x<cx-90||x>cx+vw+90)continue
   const fechada=d>0&&!!window.RPDungeon?.fechada(z,f),im=seta(fechada?'fechada':d>0?'avanca':'volta',d)
   for(let k=0;k<3;k++){const vez=(t*2.2-k*.28)%1;c.globalAlpha=fechada?.55:.6+.4*max(0,1-abs((vez+1)%1-.2)*3.2);c.drawImage(im,round(x+d*(k*17-17)-12),yh+74)}
   c.globalAlpha=1;c.font='13px Jersey,monospace';c.textAlign=d>0?'right':'left';c.lineWidth=3;c.strokeStyle='#1c1410';const tx=x+d*30,ty=yh+68
   nomes[nome]=c.measureText(nome).width;c.strokeText(nome,tx,ty);c.fillStyle=fechada?'#b3a99c':d>0?'#ffe2a0':'#cfe9ff';c.fillText(nome,tx,ty)}
 }
 // Tocou nas setas, no nome do trecho ou depois do fim do chão: a casa da passagem, na linha do herói.
 api.naPassagem=(z,foco,o,vw,vh)=>{
  if(!de(z))return null;const f=api.faixa(z,foco),yh=(z.base+f.y0)*T,Y=o.y-yh;if(lar(f))return null
  for(const {q,d,x,nome} of pontas(z,f,vw,vh)){
   const u=(o.x-x)*d,seta=Y>=70&&Y<=108&&u>=-33,letra=Y>=54&&Y<70&&u>=26-(nomes[nome]||0),fora=(d>0?o.x>=(q.x+1)*T:o.x<q.x*T)&&Y>=0&&Y<LINHAS*T
   if(seta||letra||fora){const l=(fora?floor(o.y/T):foco.gy)-z.base;return {gx:q.x,gy:z.base+max(f.y0,min(f.y0+LINHAS-1,l))}}}
  return null}
 // Cenário da faixa onde o herói está. O contexto já vem deslocado pela câmera (coordenadas do mundo).
 api.desenha=(c,z,foco,cx,cy,vw,vh,t)=>{
  const f=api.faixa(z,foco),x0=origem(f),yh=(z.base+f.y0)*T;c.save();c.imageSmoothingEnabled=false
  if(varkhun(f)){RPVarkhun.pinta(c,z,x0,yh,cx,cy,vw,vh,t);c.restore();return}
  LateralCenas.fundo(c,f.cena,x0,yh,cx,cy,vw,vh,t,f.tinta)
  if(!lar(f))setas(c,z,f,cx,vw,vh,t)
  if(de(z).moradores){if(lar(f))window.RPCasa?.desenha(c,x0,yh,cx,cy,vw,vh,t);servicos(c,z,f,cx,cy,vw,vh,t)}
  window.RPDungeon?.desenha(c,z,f,x0,yh,cx,cy,vw,vh,t) // na cidade, só a entrada de teste do menu Dev
  for(const g of vizinhas(z,f))LateralCenas.carrega(g.cena) // o trecho vizinho já fica pronto
  c.restore()}
 // Por cima dos personagens: o primeiro plano da cena.
 api.frente=(c,z,foco,cx,cy,vw,vh)=>{const f=api.faixa(z,foco),x0=origem(f);c.save();c.imageSmoothingEnabled=false
  if(varkhun(f)){RPVarkhun.frente(c,z,x0,(z.base+f.y0)*T,worldTime);c.restore();return}
  LateralCenas.frente(c,f.cena,x0,(z.base+f.y0)*T,cx,cy,vw,vh,worldTime);c.restore()}
 // Mapa grande (M): as faixas uma embaixo da outra, sem vazio entre elas. `quadro` dá o tamanho em px; `noQuadro` leva um ponto do mundo para lá
 // (de 0 a 1) e `doQuadro` devolve a casa tocada. `mini` pinta o cenário e devolve false enquanto falta arte de alguma faixa. `foco` é um ponto do
 // mundo, em geral o herói: na cidade aparecem as ruas dela; dentro de casa, só a casa.
 // Casa e arenas mostram só a parte com arte; as arenas, com quatro colunas de folga de cada lado do chão.
 const CEU=110,ALTO=280,VAO=28,esq=f=>f.origem==null?origem(f):(f.x0-4)*T,larg=f=>lar(f)?(f.x1-f.x0+1)*T:f.origem==null?2048:(f.x1-f.x0+9)*T
 const doMapa=(z,foco)=>vizinhas(z,foco?api.faixa(z,foco):de(z).faixas[0])
 api.quadro=(z,foco)=>{const F=doMapa(z,foco);return {w:larg(F[0]),h:F.length*(ALTO+VAO)-VAO}}
 api.noQuadro=(z,o)=>{const q=api.quadro(z,o),f=api.faixa(z,o);return [(o.x-esq(f))/q.w,(doMapa(z,o).indexOf(f)*(ALTO+VAO)+CEU+o.y-(z.base+f.y0)*T)/q.h]}
 api.doQuadro=(z,a,b,foco)=>{const q=api.quadro(z,foco),F=doMapa(z,foco),y=b*q.h,n=max(0,min(F.length-1,floor(y/(ALTO+VAO)))),f=F[n]
  return [max(f.x0,min(f.x1,floor((a*q.w+esq(f))/T))),z.base+f.y0+max(0,min(LINHAS-1,floor((y-n*(ALTO+VAO)-CEU)/T)))]}
 api.mini=(c,z,foco)=>{const q=api.quadro(z,foco);let ok=true;c.fillStyle='#131116';c.fillRect(0,0,q.w,q.h)
  for(const [n,f] of doMapa(z,foco).entries()){c.save();c.translate(0,n*(ALTO+VAO)+CEU);c.beginPath();c.rect(0,-CEU,q.w,ALTO);c.clip()
   c.translate(origem(f)-esq(f),0)
   if(varkhun(f)){const im=RPVarkhun.cena();if(im)c.drawImage(im,544,0,544,430,0,-CEU-60,q.w,430);c.restore();ok=!!im&&ok;continue}
   const tem=LateralCenas.mini(c,f.cena,0,0);ok=tem&&ok
   // A casa vai inteira, com a paisagem da janela.
   if(tem&&lar(f)){LateralCenas.fundo(c,f.cena,0,0,0,-CEU,q.w,ALTO,worldTime);window.RPCasa?.desenha(c,0,0,0,-CEU,q.w,ALTO,worldTime)}
   if(tem&&de(z).moradores){c.translate(-origem(f),-(z.base+f.y0)*T);servicos(c,z,f,origem(f),(z.base+f.y0)*T-CEU,q.w,ALTO,worldTime)}
   c.restore()}
  return ok}
 api.nome=(z,o)=>api.faixa(z,o).nome
 // Só para conferir arte pelo console: Lateral.trocaCena('cursed1') mostra essa cena no lugar da faixa n do mapa.
 api.trocaCena=(k,n=0,mapa='hades')=>{if(!LateralCenas.CENAS[k])return Object.keys(LateralCenas.CENAS);ZONAS[mapa].faixas[n].cena=k;return LateralCenas.carrega(k)}
 return api
})();
