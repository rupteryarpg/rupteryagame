// Revisão de habilidades: pontos alteram apenas números, livros escolhem efeitos especiais.
const fs=require('node:fs');
const assert=require('node:assert/strict');
let s=fs.readFileSync('src/main.js','utf8');
function once(a,b,label=a.slice(0,100)){const n=s.split(a).length-1;assert.equal(n,1,'[livros] '+label);s=s.replace(a,()=>b);}
function all(a,b){assert.ok(s.includes(a),'[livros] ausente '+a);s=s.split(a).join(b);}
const rules=[
  [
    "if (!meteoro) { // sem a melhoria 2 a bola acerta um alvo só",
    "if (!meteoro && !rpTemLivro('Mago',0,'explosao')) { // bola base de alvo único"
  ],
  [
    "if (meteoro) e.empurrar(p, 3); if (giga && d < 1.7) e.atordoar(1);",
    "if (giga && d < 1.7) e.atordoar(1);"
  ],
  [
    "const nm = mr >= 1 ? 18 : 12;",
    "const nm = mr >= 1 ? 18 : 12;\n    if (rpTemLivro('Mago',3,'solo')) agendar(3.05, () => { if (H.vivo && heroi.nome === 'Mago') melZona(alvo, raioR, 3, 9); });\n    if (rpTemLivro('Mago',3,'giga')) agendar(3.2, () => { if (!H.vivo || heroi.nome !== 'Mago') return; const pt = new THREE.Vector3(alvo.x,.4,alvo.z); bolas.push({a:pt.clone().add(new THREE.Vector3(-3.5,13,-5)), b:pt,t0:T,t1:T+.6,forte:true,rocha:true,meteoro:'giga'}); alvoMeteoro(pt,.6); });"
  ],
  [
    "if (H.melEscudo && (T > H.melEscudo.fim || !H.vivo))",
    "if (heroi?.nome === 'Mago' && H.vivo && Mg.buff > T && rpTemLivro('Mago',2,'aura') && T >= (Mg.proxQueima || 0)) { Mg.proxQueima = T + .5; emVolta(H.pos,1.6,e=>rpAcerto('Fire',e,10,false,false,'#ffb36a',true)); }\n  if (H.melEscudo && (T > H.melEscudo.fim || !H.vivo))"
  ],
  [
    "if (ouro) n = Math.max(1, Math.round(n * (mel(3) >= 2 ? .3 : .5)));",
    "if (ouro && rpTemLivro('Monge',3,'guarda')) n = Math.max(1,Math.round(n*.3));"
  ],
  [
    "heroi?.nome === 'Monge' && Mo.douradoOn && mel(3) >= 3",
    "heroi?.nome === 'Monge' && Mo.douradoOn && rpTemLivro('Monge',3,'abate')"
  ],
  [
    "golpeMonge(ev.range_m, 45, 24, 1.2)",
    "golpeMonge(ev.range_m,45,24,0)"
  ],
  [
    "golpeMonge(ev.range_m, 62, 38, mel(0) >= 1 ? 4 : 1.2)",
    "golpeMonge(ev.range_m,62,38,rpTemLivro('Monge',0,'repulsao')?4:0)"
  ],
  [
    "if (mel(0) >= 2) melOndaMonge(f, ev.range_m);",
    "if (rpTemLivro('Monge',0,'onda')) melOndaMonge(f,ev.range_m);"
  ],
  [
    "if (n && mel(0) >= 3 && heroi.nome === 'Monge')",
    "if (n && rpTemLivro('Monge',0,'cura') && heroi.nome === 'Monge')"
  ],
  [
    "52, 9, .5, k % 4 !== 3, mel(1) >= 3 && k === ev.hits_s.length - 1",
    "52, 9, 0, k % 4 !== 3, rpTemLivro('Monge',1,'stun') && k === ev.hits_s.length - 1"
  ],
  [
    "e.empurrar(p, 4.2); if (me >= 2) e.lentificar(2); if (me >= 3 && d < 1.5) e.atordoar(1);",
    "if(rpTemLivro('Monge',2,'repulsao'))e.empurrar(p,4.2); if(rpTemLivro('Monge',2,'lento'))e.lentificar(2); if(rpTemLivro('Monge',2,'stun')&&d<1.5)e.atordoar(1);"
  ],
  [
    "if (mel(2) >= 3) melEscudo(.15, 3);",
    "if (rpTemLivro('Monge',2,'escudo')) melEscudo(.15,3);"
  ],
  [
    "e.empurrar(H.pos, 6); if (mel(3) >= 3) e.atordoar(1);",
    "if (rpTemLivro('Monge',3,'stun')) e.atordoar(1);"
  ],
  [
    "if (postura) { n = Math.max(1, Math.round(n * (mel(1) >= 2 ? POSTURA_DEF : .75))); if (mel(1) >= 3 && de?.dano && !de.morto)",
    "if (postura) { if(rpTemLivro('Guerreiro',1,'defesa'))n=Math.max(1,Math.round(n*.6)); if (rpTemLivro('Guerreiro',1,'reflexo') && de?.dano && !de.morto)"
  ],
  [
    "mq >= 1 ? 2.6 : .8, undefined, mq >= 2 ? e => e.lentificar(2) : null",
    "rpTemLivro('Guerreiro',0,'repulsao') ? 2.6 : 0, undefined, rpTemLivro('Guerreiro',0,'lento') ? e => e.lentificar(2) : null"
  ],
  [
    "if (mq >= 3) melRachadura(frente(H.rot), ev.range_m);",
    "if (rpTemLivro('Guerreiro',0,'onda')) melRachadura(frente(H.rot),ev.range_m);"
  ],
  [
    "if (mw >= 3 && n) curar(H.vidaMax * .02 * n, 0, false);",
    "if (rpTemLivro('Guerreiro',1,'cura') && n) curar(H.vidaMax*.02*n,0,false);"
  ],
  [
    "'Provocação · ' + (mel(1) >= 2 ? '40' : '25') + '% menos dano'",
    "'Provocação' + (rpTemLivro('Guerreiro',1,'defesa') ? ' · 40% menos dano' : '')"
  ],
  [
    "if (mel(2) >= 1) e.atordoar(1.5);",
    "if (rpTemLivro('Guerreiro',2,'stun')) e.atordoar(1.5);"
  ],
  [
    "const me = mel(2); if (me >= 3) { ondaChao(p, 2.8",
    "const pancada=rpTemLivro('Guerreiro',2,'pancada'); if (pancada) { ondaChao(p, 2.8"
  ],
  [
    "emVolta(p, me >= 3 ? 2.5 : 1.5, e => { if (me < 3 && Gu.investida?.ja.has(e)) return; rpAcerto('Impact',e,me >= 3 ? 45 : 20); e.empurrar(H.pos, 3); if (me >= 1) e.atordoar(1.2); });",
    "emVolta(p,pancada?2.5:1.5,e=>{if(!pancada&&Gu.investida?.ja.has(e))return;rpAcerto('Impact',e,pancada?45:20);if(rpTemLivro('Guerreiro',2,'repulsao'))e.empurrar(H.pos,3);if(rpTemLivro('Guerreiro',2,'stun'))e.atordoar(1.2);});"
  ],
  [
    "if (mr >= 2) emVolta(H.pos, 4.5, (e, d)",
    "if (rpTemLivro('Guerreiro',3,'puxa')) emVolta(H.pos,4.5,(e,d)"
  ],
  [
    "if (mr >= 3 && fimR) { e.empurrar(H.pos, 6); e.atordoar(1); } else if (mr < 2) e.empurrar(H.pos, 1.4);",
    "if (rpTemLivro('Guerreiro',3,'stun') && fimR) { e.empurrar(H.pos,6); e.atordoar(1); }"
  ],
  [
    "if (mr >= 3 && nr) curar(H.vidaMax * .015, 0, false);",
    "if (rpTemLivro('Guerreiro',3,'cura') && nr) curar(H.vidaMax*.015,0,false);"
  ],
  [
    "!!C.proxCabeca || (mq >= 1 && C.balas === 1) || (mq >= 3 && C.balas === 4)",
    "(rpTemLivro('Cowboy',1,'recarga')&&!!C.proxCabeca) || (rpTemLivro('Cowboy',0,'cabeca') && (C.balas===1||C.balas===4))"
  ],
  [
    "if (alvo && mq >= 2) { const o2",
    "if (alvo && rpTemLivro('Cowboy',0,'perfura')) { const o2"
  ],
  [
    "((i === 0 && mel(0, 'Cowboy') >= 1) || (i === 3 && C.balas >= 4 && mel(0, 'Cowboy') >= 3))",
    "(rpTemLivro('Cowboy',0,'cabeca') && (i===0 || (i===3&&C.balas>=4)))"
  ],
  [
    "if (mel(1) >= 3) { C.balas = 6; C.proxCabeca = true; hudBalas(); }",
    "if (rpTemLivro('Cowboy',1,'recarga')) { C.balas=6;C.proxCabeca=true;hudBalas(); }"
  ],
  [
    "if (mel(1) < 2 || !H.vivo) return;",
    "if (!rpTemLivro('Cowboy',1,'pouso') || !H.vivo) return;"
  ],
  [
    "if (d.m >= 2) { e.empurrar(p, 4.5",
    "if (rpTemLivro('Cowboy',2,'stun')) { e.empurrar(p, 4.5"
  ],
  [
    "if (d.m >= 3) for (let k = 0; k < 3; k++)",
    "if (rpTemLivro('Cowboy',2,'fragmenta')) for (let k = 0; k < 3; k++)"
  ],
  [
    "if (mel(3) >= 2) pronto.Cowboy[3] -= 3; } else if (mel(3) >= 3) alvo.rpVuln = T + 5;",
    "if (rpTemLivro('Cowboy',3,'abate')) pronto.Cowboy[3]-=3; } else if (rpTemLivro('Cowboy',3,'marca')) alvo.rpVuln=T+5;"
  ],
  [
    "const carga = mq >= 3 && Ar.qN % 3 === 0;",
    "const carga = rpTemLivro('Arqueira',0,'carga') && Ar.qN%3===0;"
  ],
  [
    "fura:mq >= 2 ? 2 : 0",
    "fura:rpTemLivro('Arqueira',0,'perfura') ? 2 : 0"
  ],
  [
    "empurra:mel(1) >= 1 ? 3.5 : 0, lento:mel(1) >= 1 ? 2.5 : 0",
    "empurra:rpTemLivro('Arqueira',1,'lento')?3.5:0, lento:rpTemLivro('Arqueira',1,'lento')?2.5:0"
  ],
  [
    "if (mel(1) >= 2) melZona(H.pos, .9, 8, 0, {armadilha:1.5, pal:'natureza'}); if (mel(1) >= 3) Ar.rapida",
    "if (rpTemLivro('Arqueira',1,'armadilha')) melZona(H.pos,.9,8,0,{armadilha:1.5,pal:'natureza'}); if(rpTemLivro('Arqueira',1,'crit')) Ar.rapida"
  ],
  [
    "fura:me >= 3 ? 2 : 0, furaFator:1, aoAcertar:me >= 3 ? e => e.envenenar(6, 4) : null",
    "fura:rpTemLivro('Arqueira',2,'perfura')?2:0,furaFator:1,aoAcertar:rpTemLivro('Arqueira',2,'sangra')?e=>e.envenenar(6,4):null"
  ],
  [
    "opc = {raio:rc, lento:mr >= 1 ? 1.5 : 0}",
    "opc = {raio:rc,lento:rpTemLivro('Arqueira',3,'lento')?1.5:0}"
  ],
  [
    "+ (mr >= 3 ? 1.6 : 0), rc);",
    "+ (rpTemLivro('Arqueira',3,'segunda')?1.6:0), rc);"
  ],
  [
    "if (mr >= 3) agendar(3.06 + 1.5,",
    "if (rpTemLivro('Arqueira',3,'segunda')) agendar(3.06+1.5,"
  ],
  [
    "const lt = e.op ? e.op.lento : 1.5;",
    "const lt = e.op?.lento || 0;"
  ],
  [
    "aoAcertar:mq >= 2 ? (e, f) => { e.envenenar(8, 4); if (mq >= 3) melEstilhaco(e, f); } : null",
    "aoAcertar:(e,f)=>{if(rpTemLivro('Druida',0,'veneno'))e.envenenar(8,4); if(rpTemLivro('Druida',0,'estilhaco'))melEstilhaco(e,f);}"
  ],
  [
    "if (mw >= 3) melZona(alvo, rz, tz, 4, {tipo:'Nature', cor:'#b8ff9a', cura:.005, pal:'natureza'});",
    "if (rpTemLivro('Druida',1,'drena')||rpTemLivro('Druida',1,'dano')) melZona(alvo,rz,tz,4,{tipo:'Nature',cor:'#b8ff9a',cura:rpTemLivro('Druida',1,'drena')?.005:0,pal:'natureza'});"
  ],
  [
    "rg = me >= 2 ? 5 : 0; curar(H.vidaMax * fr, rg); curarDupla(fr, rg); if (me >= 3) { H.rpFeridas = {}; melEscudo(.1, 5); }",
    "rg = rpTemLivro('Druida',2,'regen')?5:0; curar(H.vidaMax*fr,rg);curarDupla(fr,rg);if(rpTemLivro('Druida',2,'limpa'))H.rpFeridas={};if(rpTemLivro('Druida',2,'escudo'))melEscudo(.1,5);"
  ],
  [
    "if (mr >= 2) { curar(H.vidaMax * .25, 0, false);",
    "if (rpTemLivro('Druida',3,'cura')) { curar(H.vidaMax * .25, 0, false);"
  ],
  [
    "if (mr >= 3) agendar(.5, () => melZona(c,",
    "if (rpTemLivro('Druida',3,'zona')) agendar(.5, () => melZona(c,"
  ],
  [
    "e.atordoar(tr); e.empurrar(c, 1.5);",
    "if(rpTemLivro('Druida',3,'raiz'))e.atordoar(tr);"
  ],
  [
    "nin && Nj.veneno > T && mel(2) >= 3 ? 1.2 : 1",
    "nin && Nj.veneno > T && rpTemLivro('Ninja',2,'vel') ? 1.2 : 1"
  ],
  [
    "Nj.veneno > T && mel(2) >= 3 ? Math.max",
    "Nj.veneno > T && rpTemLivro('Ninja',2,'vel') ? Math.max"
  ],
  [
    "(mel(2) >= 2 || EST.buildDano?.elemento==='Poison')",
    "(rpTemLivro('Ninja',2,'veneno') || EST.buildDano?.elemento==='Poison')"
  ],
  [
    "if (combo === 2 && mq >= 3) melSurgirAtras",
    "if (combo===2 && rpTemLivro('Ninja',0,'costas')) melSurgirAtras"
  ],
  [
    "mq >= 3 ? 75 : 55, Math.round(34 * kq), 1.8, mq >= 2 ? e => e.envenenar(8, 4) : null, mq >= 3",
    "rpTemLivro('Ninja',0,'costas')?75:55,Math.round(34*kq),0,rpTemLivro('Ninja',0,'sangra')?e=>e.envenenar(8,4):null,rpTemLivro('Ninja',0,'costas')"
  ],
  [
    "if (!s || mel(1) < 3) return;",
    "if (!s || !rpTemLivro('Ninja',1,'ecos')) return;"
  ],
  [
    "melEcoDash(Nj.dash); if (mel(1) < 1) return;",
    "melEcoDash(Nj.dash); if (!rpTemLivro('Ninja',1,'corte')) return;"
  ],
  [
    "if (mel(1) >= 2 && melCaiu(e)) pronto.Ninja[1] = T;",
    "if (rpTemLivro('Ninja',1,'abate')&&melCaiu(e)) pronto.Ninja[1]=T;"
  ],
  [
    "if (mel(3, 'Ninja') >= 3) pronto.Ninja[3] -= 3; } else if (mel(3, 'Ninja') >= 2) e.atordoar(1.5);",
    "if (rpTemLivro('Ninja',3,'abate')) pronto.Ninja[3]-=3; } else if (rpTemLivro('Ninja',3,'stun')) e.atordoar(1.5);"
  ],
  [
    "if (mel(3) >= 3) Nj.sumidoAte = T + 2;",
    "if (rpTemLivro('Ninja',3,'sumir')) Nj.sumidoAte=T+2;"
  ]
];
for(const [a,b] of rules)once(a,b);
s="import * as rpLivros from './combate/livros.js';\nconst rpEscolhasLivros=Object.create(null);\nconst rpLivrosLocal=()=>new URLSearchParams(location.search).get('livrosTeste')==='1'||new URLSearchParams(location.search).get('magoTeste')==='1';\nconst rpLivrosPermitidos=()=>rpLivrosLocal()&&!SRV&&!ONLINE.sala;\nconst rpLivroSelecionado=(h,i)=>rpLivros.livroAtivo(rpEscolhasLivros,h,i,rpLivrosPermitidos());\nconst rpTemLivro=(h,i,id)=>heroi?.nome===h&&rpLivroSelecionado(h,i)===id;\nfunction rpLivrosUI(h,i){\n const op=rpLivros.listaLivros(h,i),id=rpLivroSelecionado(h,i),permitido=rpLivrosPermitidos();\n if(!permitido)return '<div class=\"rp-livro-skill\"><b>Livros de habilidade</b><small>Em teste local. Não altera inventário nem progresso oficial.</small>'+op.map(x=>'<small>'+x.nome+' · '+x.desc+'</small>').join('')+'</div>';\n return '<div class=\"rp-livro-skill\"><label><b>Livro equipado · teste</b><select data-livro-skill=\"'+i+'\" aria-label=\"Livro de habilidade\"><option value=\"base\">Sem livro</option>'+op.map(x=>'<option value=\"'+x.id+'\"'+(id===x.id?' selected':'')+'>'+x.nome+'</option>').join('')+'</select></label><small>'+ (op.find(x=>x.id===id)?.desc||'Somente efeito base e pontos numéricos.')+'</small></div>';\n}\ndocument.addEventListener('change',e=>{\n const b=e.target.closest?.('select[data-livro-skill]');if(!b||!heroi||!rpLivrosPermitidos())return;\n const h=heroi.nome,i=Number(b.dataset.livroSkill);\n if(!liberada(i,h)||MAPA_ID!=='cidade'){mensagem('Troque livros apenas na cidade, com a habilidade desbloqueada.',2);renderInv();return;}\n (rpEscolhasLivros[h] ||= {})[i]=rpLivros.livroValido(h,i,b.value);renderInv();\n});\n"+'\n'+s;
once("const rpLivroAtivo = () => rpTesteLivro && !SRV && !ONLINE.sala ? rpLivroFogo : 'base';","const rpLivroAtivo = () => rpLivroSelecionado('Mago',1);");
once("${n==='Mago'?rpLivrosMagoUI():''}","");
once("return '<ol class=\"mel-lista\">'","return '<ol class=\"mel-lista\">'"); // check anchor
once("+ '</li>').join('') + '</ol>';","+ '</li>').join('') + '</ol>' + rpLivrosUI(n,i);");
all("rpRecargaMago(n,i,h.cd)","rpLivros.recargaNumerica(n,mel(i,n),rpRecargaMago(n,i,h.cd))");
once("recargaHabilidade(n, 0, h.cd, EST.recarga)","recargaHabilidade(n,0,rpLivros.recargaNumerica(n,mel(0,n),rpRecargaMago(n,0,h.cd)),EST.recarga)");
// The base projectile can still leave a zone only with its selected book.
once("if (!meteoro && !rpTemLivro('Mago',0,'explosao')) {","if (!meteoro && rpTemLivro('Mago',0,'brasas')) melZona(p,1.9,3,8);\n  if (!meteoro && !rpTemLivro('Mago',0,'explosao')) {");
fs.writeFileSync('src/main.js',s);
fs.writeFileSync('src/combate/livros.js',"import { LIVROS_FOGO } from './mago-fogo.js';\nconst defs={\n  \"Mago\": [\n    [\n      [\n        \"explosao\",\n        \"Bola Explosiva\",\n        \"A bola explode em área de 2,2 m.\"\n      ],\n      [\n        \"brasas\",\n        \"Solo Ardente\",\n        \"O impacto deixa fogo no chão por 3 s.\"\n      ]\n    ],\n    null,\n    [\n      [\n        \"aura\",\n        \"Orbes Incandescentes\",\n        \"Orbes queimam inimigos a 1,6 m.\"\n      ]\n    ],\n    [\n      [\n        \"solo\",\n        \"Chuva Ardente\",\n        \"Deixa fogo no chão por 3 s.\"\n      ],\n      [\n        \"giga\",\n        \"Meteoro Colossal\",\n        \"Meteoro gigante no final, com stun no centro.\"\n      ]\n    ]\n  ],\n  \"Cowboy\": [\n    [\n      [\n        \"cabeca\",\n        \"Precisão Fatal\",\n        \"A cada três balas, um tiro na cabeça.\"\n      ],\n      [\n        \"perfura\",\n        \"Bala Perfurante\",\n        \"A bala atravessa um inimigo (50% do dano no segundo).\"\n      ]\n    ],\n    [\n      [\n        \"pouso\",\n        \"Mortal Ofensivo\",\n        \"Ao pousar, atira em até dois monstros.\"\n      ],\n      [\n        \"recarga\",\n        \"Mortal do Pistoleiro\",\n        \"Recarrega as seis balas e prepara tiro na cabeça.\"\n      ]\n    ],\n    [\n      [\n        \"stun\",\n        \"Dinamite de Impacto\",\n        \"Explosão empurra e atordoa por 1 s.\"\n      ],\n      [\n        \"fragmenta\",\n        \"Dinamite Fragmentada\",\n        \"Três pequenas explosões adicionais.\"\n      ]\n    ],\n    [\n      [\n        \"abate\",\n        \"Caçada Implacável\",\n        \"Abates devolvem 3 s de recarga.\"\n      ],\n      [\n        \"marca\",\n        \"Marca do Atirador\",\n        \"Sobreviventes recebem 25% mais dano por 5 s.\"\n      ]\n    ]\n  ],\n  \"Monge\": [\n    [\n      [\n        \"cura\",\n        \"Palmas Vitais\",\n        \"Cada golpe que acerta cura 2% da vida máxima.\"\n      ],\n      [\n        \"onda\",\n        \"Palma Ondulante\",\n        \"Terceiro golpe lança uma onda de 4 m.\"\n      ],\n      [\n        \"repulsao\",\n        \"Palma Repulsiva\",\n        \"A palma dupla empurra o inimigo.\"\n      ]\n    ],\n    [\n      [\n        \"stun\",\n        \"Palmas Atordoantes\",\n        \"Última palma atordoa por 1 s.\"\n      ]\n    ],\n    [\n      [\n        \"lento\",\n        \"Cratera Opressora\",\n        \"Impacto causa lentidão por 2 s.\"\n      ],\n      [\n        \"stun\",\n        \"Cratera Atordoante\",\n        \"Centro atordoa por 1 s.\"\n      ],\n      [\n        \"escudo\",\n        \"Palma Protetora\",\n        \"Escudo de 15% da vida por 3 s.\"\n      ],\n      [\n        \"repulsao\",\n        \"Cratera Repulsiva\",\n        \"Empurra os inimigos atingidos.\"\n      ]\n    ],\n    [\n      [\n        \"stun\",\n        \"Onda Dourada\",\n        \"Onda inicial atordoa por 1 s.\"\n      ],\n      [\n        \"guarda\",\n        \"Guarda Dourada\",\n        \"70% de redução de dano enquanto dourado.\"\n      ],\n      [\n        \"abate\",\n        \"Forma Incessante\",\n        \"Cada abate prolonga a forma em 1 s, até 5 s.\"\n      ]\n    ]\n  ],\n  \"Guerreiro\": [\n    [\n      [\n        \"repulsao\",\n        \"Espada Repulsiva\",\n        \"O último golpe empurra.\"\n      ],\n      [\n        \"lento\",\n        \"Corte Opressor\",\n        \"O último golpe deixa lento por 2 s.\"\n      ],\n      [\n        \"onda\",\n        \"Espada Sísmica\",\n        \"Último golpe cria uma onda de 4 m.\"\n      ]\n    ],\n    [\n      [\n        \"defesa\",\n        \"Fortaleza\",\n        \"Reduz em 40% o dano recebido enquanto provoca.\"\n      ],\n      [\n        \"reflexo\",\n        \"Escudo Espelhado\",\n        \"Reflete 20% do dano recebido.\"\n      ],\n      [\n        \"cura\",\n        \"Desafio Vital\",\n        \"Cura 2% da vida máxima por alvo provocado.\"\n      ]\n    ],\n    [\n      [\n        \"stun\",\n        \"Investida Atordoante\",\n        \"Atordoa durante a investida e no final.\"\n      ],\n      [\n        \"pancada\",\n        \"Investida de Escudo\",\n        \"Pancada de área no final, de 2,5 m.\"\n      ],\n      [\n        \"repulsao\",\n        \"Investida Repulsiva\",\n        \"Empurra inimigos no impacto final.\"\n      ]\n    ],\n    [\n      [\n        \"puxa\",\n        \"Vórtice de Aço\",\n        \"Atrai inimigos próximos.\"\n      ],\n      [\n        \"stun\",\n        \"Redemoinho Demolidor\",\n        \"Golpe final empurra e atordoa.\"\n      ],\n      [\n        \"cura\",\n        \"Redemoinho Vital\",\n        \"Cada golpe que acerta cura 1,5% da vida.\"\n      ]\n    ]\n  ],\n  \"Arqueira\": [\n    [\n      [\n        \"perfura\",\n        \"Flecha Perfurante\",\n        \"Atravessa até três alvos (60% nos seguintes).\"\n      ],\n      [\n        \"carga\",\n        \"Flecha Carregada\",\n        \"Cada terceira flecha causa dano dobrado e alcança 9 m.\"\n      ]\n    ],\n    [\n      [\n        \"lento\",\n        \"Recuo Opressor\",\n        \"A flecha empurra e deixa lento.\"\n      ],\n      [\n        \"armadilha\",\n        \"Recuo com Armadilha\",\n        \"Deixa armadilha que imobiliza por 1,5 s.\"\n      ],\n      [\n        \"crit\",\n        \"Recuo Preciso\",\n        \"Próxima flecha sai instantânea e crítica.\"\n      ]\n    ],\n    [\n      [\n        \"perfura\",\n        \"Leque Perfurante\",\n        \"Flechas atravessam dois inimigos adicionais.\"\n      ],\n      [\n        \"sangra\",\n        \"Leque Dilacerante\",\n        \"Aplica dano periódico por 4 s.\"\n      ]\n    ],\n    [\n      [\n        \"lento\",\n        \"Chuva Opressora\",\n        \"Flechas deixam lento por 1,5 s.\"\n      ],\n      [\n        \"segunda\",\n        \"Chuva Dupla\",\n        \"Segunda onda causa metade do dano e imobiliza por 1 s.\"\n      ]\n    ]\n  ],\n  \"Druida\": [\n    [\n      [\n        \"veneno\",\n        \"Espinho Tóxico\",\n        \"Envenena por 4 s.\"\n      ],\n      [\n        \"estilhaco\",\n        \"Espinho Estilhaçado\",\n        \"Dispara até três espinhos extras com 50% de dano.\"\n      ]\n    ],\n    [\n      [\n        \"drena\",\n        \"Raízes Vampíricas\",\n        \"Raízes causam dano periódico e curam por inimigo.\"\n      ],\n      [\n        \"dano\",\n        \"Raízes Espinhosas\",\n        \"Raízes causam dano periódico.\"\n      ]\n    ],\n    [\n      [\n        \"regen\",\n        \"Cura Renovadora\",\n        \"Adiciona regeneração por 5 s.\"\n      ],\n      [\n        \"limpa\",\n        \"Cura Purificadora\",\n        \"Remove sangramento, infecção e veneno.\"\n      ],\n      [\n        \"escudo\",\n        \"Cura Protetora\",\n        \"Escudo de 10% da vida por 5 s.\"\n      ]\n    ],\n    [\n      [\n        \"cura\",\n        \"Floresta Restauradora\",\n        \"Cura 25% da vida do druida e da dupla.\"\n      ],\n      [\n        \"zona\",\n        \"Floresta Persistente\",\n        \"Espinhos ficam 4 s causando dano e lentidão.\"\n      ],\n      [\n        \"raiz\",\n        \"Ira Enraizante\",\n        \"Imobiliza inimigos atingidos.\"\n      ]\n    ]\n  ],\n  \"Ninja\": [\n    [\n      [\n        \"sangra\",\n        \"Adagas Dilacerantes\",\n        \"Corte em X aplica dano periódico por 4 s.\"\n      ],\n      [\n        \"costas\",\n        \"Adagas das Sombras\",\n        \"Último golpe surge atrás do alvo e é crítico.\"\n      ]\n    ],\n    [\n      [\n        \"corte\",\n        \"Passo Cortante\",\n        \"Corte em X no fim da corrida.\"\n      ],\n      [\n        \"abate\",\n        \"Passo Implacável\",\n        \"Abate com a corrida restaura a recarga.\"\n      ],\n      [\n        \"ecos\",\n        \"Passo das Sombras\",\n        \"Duas sombras repetem a corrida com 40% de dano.\"\n      ]\n    ],\n    [\n      [\n        \"veneno\",\n        \"Lâminas Tóxicas\",\n        \"Aplica veneno independentemente do elemento da arma.\"\n      ],\n      [\n        \"vel\",\n        \"Lâminas Velozes\",\n        \"+20% de velocidade de ataque e movimento.\"\n      ]\n    ],\n    [\n      [\n        \"stun\",\n        \"Sombras Atordoantes\",\n        \"Sobreviventes ficam atordoados por 1,5 s.\"\n      ],\n      [\n        \"abate\",\n        \"Sombras Implacáveis\",\n        \"Abates devolvem 3 s de recarga.\"\n      ],\n      [\n        \"sumir\",\n        \"Sombras Furtivas\",\n        \"Inimigos perdem o Ninja de vista por 2 s.\"\n      ]\n    ]\n  ]\n};\ndefs.Mago[1]=LIVROS_FOGO.filter(x=>x.id!=='base').map(x=>[x.id,x.nome,x.desc]);\nexport const LIVROS=Object.freeze(Object.fromEntries(Object.entries(defs).map(([h,skills])=>[h,Object.freeze(skills.map(options=>Object.freeze(options.map(([id,nome,desc])=>Object.freeze({id,nome,desc})))))])));\nexport const listaLivros=(h,i)=>LIVROS[h]?.[i]||[];\nexport const livroValido=(h,i,id)=>listaLivros(h,i).some(x=>x.id===id)?id:'base';\nexport const livroAtivo=(selecoes,h,i,permitido)=>permitido?livroValido(h,i,selecoes?.[h]?.[i]):'base';\nexport const recargaNumerica=(h,n,cd)=>h==='Mago'?cd:cd*(1-Math.max(0,Math.min(3,Number(n)||0))*.03);\nexport const reducaoProvocacao=(id)=>id==='defesa'?.4:0;\n");
let m=fs.readFileSync('src/combate/melhorias.js','utf8');
const textos={"Cowboy":[["Seis balas, sem tiro na cabeça garantido."],["Salto mortal de até 4,3 m, esquiva no ar.","Alcance aumenta para 5,5 m."],["Dinamite: dano em área.","+25% de dano."],["Até 4 alvos levam um tiro na cabeça.","Até 6 alvos.",null,"Até 8 alvos."]],"Monge":[["Combo de três golpes, sem cura ou efeito especial."],["Rajada de 10 palmas em cone.","15 palmas.","Cone maior e alcance de 2,2 para 3,2 m."],["Salta até 6,5 m e bate no chão, causando dano em área.","+25% de dano e área maior."],["8 s dourado: +60% de dano e maior velocidade, sem redução de dano.","Duração de 12 s.","Dano em dobro e maior velocidade."]],"Guerreiro":[["Combo de três golpes.","Golpe final: 40 de dano.","Golpe final: 50 de dano."],["Provoca até 6 m por 4 s. Sem redução de dano.","Provoca até 9 m por 6 s."],["Investida de 6 m: causa dano, sem controle adicional.",null,"Alcance de 8 m e +25% de dano."],["Duas voltas: 4 golpes de 30.","Três voltas: 6 golpes.","Movimento normal durante o giro."]],"Arqueira":[["Flecha de potência 38 até 6,5 m.","+25% de dano."],["Flecha forte (55) e salto para trás."],["Leque de 3 flechas.","5 flechas em 50 graus.","7 flechas em 70 graus."],["24 flechas caem num círculo de 4,5 m.","36 flechas.","Raio aumenta para 6 m."]],"Druida":[["Espinho que acerta um alvo: 34.","+25% de dano."],["Raízes: 20 de dano e imobilização por 1,5 s em 2 m.","Raio aumenta para 3 m.","Imobilização aumenta para 3 s."],["Cura 20% da vida na hora, inclusive da dupla.","Cura 35%."],["Dois anéis de espinhos: 70 de dano.","Três anéis até 5,5 m."]],"Ninja":[["Combo de três golpes de adagas.","+25% de dano."],["Corrida até 7 m: 45 de dano no caminho."],["Encanta as lâminas por 10 s: +15% de dano. Veneno depende da arma.","+25% de dano."],["Marca até 3 monstros e uma sombra ataca cada um.","Até 6 monstros."]]};
for(const [h,skills] of Object.entries(textos)){
 const rows=skills.map(row=>Array.from({length:4},(_,i)=>i===0?row[0]:((row[i]||'')+(row[i]?' ':'')+'-3% da recarga base (acumulativo).')));
 const rx=new RegExp('  '+h+': \\[([\\s\\S]*?)\\n  \\],');assert.ok(rx.test(m),'[livros] descrições '+h);m=m.replace(rx,()=> '  '+h+': '+JSON.stringify(rows,null,2).replace(/\\n/g,'\\n')+',');
}
fs.writeFileSync('src/combate/melhorias.js',m);
fs.appendFileSync('src/ui/melhorias.css',"\n.rp-livro-skill{display:grid;gap:5px;margin-top:8px;padding:7px;border:1px solid #a38757;border-radius:6px;background:#231c15;color:#f4dfb1}.rp-livro-skill label{display:grid;gap:5px}.rp-livro-skill small{display:block;color:#c6bca6;font-size:11px;line-height:1.3}.rp-livro-skill select{width:100%;min-width:0;padding:6px;color:#ffe8b0;background:#1b211e;border:1px solid #a38757;border-radius:4px;font:12px system-ui}\n");
fs.writeFileSync('scripts/test-livros.mjs',"import test from 'node:test';\nimport assert from 'node:assert/strict';\nimport {LIVROS,listaLivros,livroAtivo,livroValido,recargaNumerica,reducaoProvocacao} from '../src/combate/livros.js';\nimport {MELHORIAS} from '../src/combate/melhorias.js';\nimport {readFileSync} from 'node:fs';\ntest('sete classes e 28 habilidades; um livro válido por habilidade',()=>{assert.equal(Object.keys(LIVROS).length,7);for(const [h,skills] of Object.entries(LIVROS)){assert.equal(skills.length,4);for(let i=0;i<4;i++){assert.ok(skills[i].length);assert.equal(new Set(skills[i].map(x=>x.id)).size,skills[i].length);assert.equal(livroAtivo({},h,i,true),'base');assert.equal(livroAtivo({[h]:{[i]:skills[i][0].id}},h,i,false),'base');assert.equal(livroValido(h,i,'invalido'),'base');assert.equal(MELHORIAS[h][i].length,4)}}});\ntest('provocação base não reduz dano, Fortaleza reduz 40%',()=>{assert.equal(reducaoProvocacao('base'),0);assert.equal(reducaoProvocacao('reflexo'),0);assert.equal(reducaoProvocacao('defesa'),.4)});\ntest('pontos numéricos reduzem recarga sem conceder livro',()=>{assert.equal(recargaNumerica('Monge',0,100),100);assert.equal(recargaNumerica('Monge',3,100),91);assert.equal(recargaNumerica('Mago',3,100),100);assert.equal(livroAtivo({Monge:{0:'cura'}},'Monge',0,false),'base')});\ntest('efeitos principais dependem do livro, não de pontos',()=>{const s=readFileSync('src/main.js','utf8');for(const k of [\"rpTemLivro('Monge',0,'cura')\",\"rpTemLivro('Monge',1,'stun')\",\"rpTemLivro('Guerreiro',1,'defesa')\",\"rpTemLivro('Guerreiro',2,'stun')\",\"rpTemLivro('Druida',2,'escudo')\",\"rpTemLivro('Ninja',2,'veneno')\",\"rpTemLivro('Cowboy',2,'stun')\",\"rpTemLivro('Arqueira',1,'armadilha')\"])assert.ok(s.includes(k),k);assert.ok(!s.includes('mel(1) >= 2 ? POSTURA_DEF : .75'));});\n");
console.log('[livros] '+rules.length+' efeitos revisados; 28 habilidades, 7 classes');

/* Pontos estritamente numéricos: dano e defesa, sem alcance, recarga, duração, contagem ou novos efeitos. */
{
 let s=fs.readFileSync('src/main.js','utf8');
 const changes=[
  [
    "function rpRecargaMago(n,i,cd) { return n==='Mago' && mel(i,n)>=3 ? cd*(i===1?.85:.9) : cd; }",
    "function rpRecargaMago(n,i,cd) { return cd; }"
  ],
  [
    "rpLivros.recargaNumerica(n,mel(i,n),rpRecargaMago(n,i,h.cd))",
    "h.cd"
  ],
  [
    "rpLivros.recargaNumerica(n,mel(0,n),rpRecargaMago(n,0,h.cd))",
    "h.cd"
  ],
  [
    "8.5+(mel(0,'Mago')>=2?1.5:0)",
    "8.5"
  ],
  [
    "(mel(2) >= 2 ? 2 : 1.5)",
    "(1+rpDanoPct('Mago',2,.5))"
  ],
  [
    "giga ? 210 : meteoro ? 70 : Math.round(42 * (mq >= 1 ? 1.25 : 1))",
    "giga ? rpDanoPonto('Mago',3,210) : meteoro ? rpDanoPonto('Mago',3,70) : rpDanoPonto('Mago',0,42)"
  ],
  [
    "Mg.buffDur = mel(2) >= 1 ? BUFF_DUR : BUFF_DUR / 2",
    "Mg.buffDur = BUFF_DUR / 2"
  ],
  [
    "(mel(2) >= 2 ? 'Fogo dobrado por ' : 'Fogo +50% por ')",
    "('Fogo +'+Math.round(rpDanoPct('Mago',2,.5)*100)+'% por ')"
  ],
  [
    "mel(2) >= 2 ? 'Fogo ×2' : 'Fogo +50%'",
    "'Fogo +'+Math.round(rpDanoPct('Mago',2,.5)*100)+'%'"
  ],
  [
    "raioR = mr >= 2 ? 7.15 : 5.5",
    "raioR = 5.5"
  ],
  [
    "const nm = mr >= 1 ? 18 : 12;",
    "const nm = 12;"
  ],
  [
    "rpAcerto('Fire',e,10,false,false,'#ffb36a',true)",
    "rpAcerto('Fire',e,rpDanoPonto('Mago',2,10),false,false,'#ffb36a',true)"
  ],
  [
    "melZona(alvo, raioR, 3, 9)",
    "melZona(alvo,raioR,3,rpDanoPonto('Mago',3,9))"
  ],
  [
    "melZona(p,1.9,3,8)",
    "melZona(p,1.9,3,rpDanoPonto('Mago',0,8))"
  ],
  [
    "rpAcerto('Fire',e,30,false,false,'#ff9a3a')",
    "rpAcerto('Fire',e,rpDanoPonto('Mago',1,30),false,false,'#ff9a3a')"
  ],
  [
    "rpAcerto('Fire',e,w.solida?8:6,false,false,'#ff9a3a',true)",
    "rpAcerto('Fire',e,rpDanoPonto('Mago',1,w.solida?8:6),false,false,'#ff9a3a',true)"
  ],
  [
    "const melOuroMult = () => mel(3, 'Monge') >= 2 ? 2 : 1.6;",
    "const melOuroMult=()=>1+rpDanoPct('Monge',3,.6);"
  ],
  [
    "melCuraGolpe(golpeMonge(ev.range_m,45,24,0))",
    "melCuraGolpe(golpeMonge(ev.range_m,45,rpDanoPonto('Monge',0,24),0))"
  ],
  [
    "golpeMonge(ev.range_m,62,38,rpTemLivro",
    "golpeMonge(ev.range_m,62,rpDanoPonto('Monge',0,38),rpTemLivro"
  ],
  [
    "e.dano(19 * (ouro ? melOuroMult() : 1)",
    "e.dano(rpDanoPonto('Monge',0,19) * (ouro ? melOuroMult() : 1)"
  ],
  [
    "if (mel(1) < 1 && k % 3 === 2 && k !== ev.hits_s.length - 1)",
    "if (k % 3 === 2 && k !== ev.hits_s.length - 1)"
  ],
  [
    "golpeMonge(ev.range_m + (mel(1) >= 2 ? 1 : 0), mel(1) >= 2 ? 70 : 52, 9, 0,",
    "golpeMonge(ev.range_m,52,rpDanoPonto('Monge',1,9),0,"
  ],
  [
    "rs = (ouro ? 3.3 : 2.8) + (me >= 1 ? .6 : 0)",
    "rs = 2.8"
  ],
  [
    "Math.round((50 - 18 * d / rs) * (me >= 1 ? 1.25 : 1))",
    "rpDanoPonto('Monge',2,50-18*d/rs)"
  ],
  [
    "melEscudo(.15,3)",
    "melEscudo(rpDanoPct('Monge',2,.15),3)"
  ],
  [
    "Mo.douradoDur = mel(3) >= 1 ? DOURADO_DUR : 8",
    "Mo.douradoDur = 8"
  ],
  [
    "e.dano(40, false, true, '#ffd36a')",
    "e.dano(rpDanoPonto('Monge',3,40),false,true,'#ffd36a')"
  ],
  [
    "Math.round(n*.3)",
    "Math.round(n*(1-rpDefesaPonto('Monge',3,.7)))"
  ],
  [
    "monge && Mo.dourado > T ? (mel(3) >= 2 ? 1.45 : 1.3)",
    "monge && Mo.dourado > T ? (rpTemLivro('Monge',3,'vel')?1.3:1)"
  ],
  [
    "alc = alcance + (ouro ? .5 : 0)",
    "alc = alcance"
  ],
  [
    "'Monge' && (Mo.ocupado > T || !!Mo.salto || ouroAtivo())",
    "'Monge' && (Mo.ocupado > T || !!Mo.salto || ouroAtivo())"
  ],
  [
    "golpeCone(ev.range_m, 62, 26, .8)",
    "golpeCone(ev.range_m,62,rpDanoPonto('Guerreiro',0,26),0)"
  ],
  [
    "mq >= 2 ? 50 : mq >= 1 ? 40 : 30",
    "rpDanoPonto('Guerreiro',0,30)"
  ],
  [
    "e.dano(25, false, false, '#fff0c8')",
    "e.dano(rpDanoPonto('Guerreiro',0,25),false,false,'#fff0c8')"
  ],
  [
    "pd = mw >= 1 ? PROVOCA_DUR : 4, pr = mw >= 1 ? ev.range_m : 6",
    "pd = 4, pr = 6"
  ],
  [
    "Math.round(n*.6)",
    "Math.round(n*(1-rpDefesaPonto('Guerreiro',1,.4)))"
  ],
  [
    "Math.round(n * .2)",
    "rpDanoPonto('Guerreiro',1,n*.2)"
  ],
  [
    "' · 40% menos dano'",
    "' · '+Math.round(rpDefesaPonto('Guerreiro',1,.4)*100)+'% menos dano'"
  ],
  [
    "ev.max_m + (mel(2) >= 2 ? 2 : 0)",
    "ev.max_m"
  ],
  [
    "rpAcerto('Impact',e,mel(2) >= 2 ? 44 : 35)",
    "rpAcerto('Impact',e,rpDanoPonto('Guerreiro',2,35))"
  ],
  [
    "rpAcerto('Impact',e,pancada?45:20)",
    "rpAcerto('Impact',e,rpDanoPonto('Guerreiro',2,pancada?45:20))"
  ],
  [
    "if (mr < 1 && k % 3 === 2) return;",
    "if (k % 3 === 2) return;"
  ],
  [
    "e.dano(30, false, false, '#e8f0ff')",
    "e.dano(rpDanoPonto('Guerreiro',3,30),false,false,'#e8f0ff')"
  ],
  [
    "(guer && Gu.giro) ? (mel(3) >= 2 ? 1 : .55)",
    "(guer && Gu.giro) ? .55"
  ],
  [
    "alvo.dano(cabeca ? 90 : 26, cabeca)",
    "alvo.dano(rpDanoPonto('Cowboy',0,cabeca?90:26),cabeca)"
  ],
  [
    "Math.round((cabeca ? 90 : 26) * .5)",
    "rpDanoPonto('Cowboy',0,(cabeca?90:26)*.5)"
  ],
  [
    "mel(1) >= 1 ? 5.5 : ALCANCE.Cowboy.habilidades[1]",
    "ALCANCE.Cowboy.habilidades[1]"
  ],
  [
    "e.dano(26, false); FX.impacto(fim",
    "e.dano(rpDanoPonto('Cowboy',1,26),false); FX.impacto(fim"
  ],
  [
    "Math.round((100 - 40 * dd / 3.2) * (d.m >= 1 ? 1.25 : 1))",
    "rpDanoPonto('Cowboy',2,100-40*dd/3.2)"
  ],
  [
    "Math.round(40 - 14 * dq / 2)",
    "rpDanoPonto('Cowboy',2,40-14*dq/2)"
  ],
  [
    "[4, 6, 6, 8][mel(3)]",
    "4"
  ],
  [
    "alvo.dano(160, true);",
    "alvo.dano(rpDanoPonto('Cowboy',3,160),true);"
  ],
  [
    "Math.round(38 * (mq >= 1 ? 1.25 : 1) * (carga ? 2 : 1))",
    "rpDanoPonto('Arqueira',0,38*(carga?2:1))"
  ],
  [
    "{dano:55, alcance:ALCANCE.Arqueira.habilidades[1]",
    "{dano:rpDanoPonto('Arqueira',1,55), alcance:ALCANCE.Arqueira.habilidades[1]"
  ],
  [
    "nk = me >= 2 ? 3 : me >= 1 ? 2 : 1, passoL = nk === 3 ? 70 / 6 : ev.fan_deg / 4",
    "nk = 1, passoL = ev.fan_deg / 4"
  ],
  [
    "{dano:30, alcance:ALCANCE.Arqueira.habilidades[2]",
    "{dano:rpDanoPonto('Arqueira',2,30), alcance:ALCANCE.Arqueira.habilidades[2]"
  ],
  [
    "rc = mr >= 2 ? 6 : 4.5",
    "rc = 4.5"
  ],
  [
    "const nf = mr >= 1 ? 36 : 24",
    "const nf = 24"
  ],
  [
    "en.dano(e.op?.dano || 22, false, false, '#ffe08a', true)",
    "en.dano(rpDanoPonto('Arqueira',3,e.op?.dano||22),false,false,'#ffe08a',true)"
  ],
  [
    "Math.round(34 * (mq >= 1 ? 1.25 : 1))",
    "rpDanoPonto('Druida',0,34)"
  ],
  [
    "e.envenenar(8,4); if(rpTemLivro('Druida'",
    "e.envenenar(rpDanoPonto('Druida',0,8),4); if(rpTemLivro('Druida'"
  ],
  [
    "Math.round(f.op.dano * .5)",
    "Math.round(f.op.dano*.5)"
  ],
  [
    "rz = mw >= 1 ? 3 : 2, tz = mw >= 2 ? 3 : 1.5",
    "rz = 2, tz = 1.5"
  ],
  [
    "raizesVisual(alvo, rz, mw >= 1 ? 16 : 10, tz)",
    "raizesVisual(alvo,rz,10,tz)"
  ],
  [
    "e.dano(20, false, false, '#b8ff9a'); e.atordoar(tz);",
    "e.dano(rpDanoPonto('Druida',1,20),false,false,'#b8ff9a');if(rpTemLivro('Druida',1,'raiz'))e.atordoar(tz);"
  ],
  [
    "melZona(alvo,rz,tz,4,",
    "melZona(alvo,rz,tz,rpDanoPonto('Druida',1,4),"
  ],
  [
    "fr = me >= 1 ? .35 : .2",
    "fr = .2"
  ],
  [
    "melEscudo(.1,5)",
    "melEscudo(rpDanoPct('Druida',2,.1),5)"
  ],
  [
    "tr = mr >= 2 ? 2.5 : 1.5, aneis = mr >= 1 ? [[2, 10], [3.75, 16], [5.5, 22]] : [[2, 10], [3.75, 16]]",
    "tr = 1.5, aneis = [[2,10],[3.75,16]]"
  ],
  [
    "4, 10, {tipo:'Nature', cor:'#b8ff9a', lento:1",
    "4, rpDanoPonto('Druida',3,10), {tipo:'Nature', cor:'#b8ff9a', lento:1"
  ],
  [
    "e.dano(70, false, false, '#b8ff9a')",
    "e.dano(rpDanoPonto('Druida',3,70),false,false,'#b8ff9a')"
  ],
  [
    "kq = mq >= 1 ? 1.25 : 1",
    "kq = rpDanoPct('Ninja',0,1)"
  ],
  [
    "Nj.veneno>T&&!semTranco?(mel(2)>=1?1.25:1.15):1",
    "Nj.veneno>T&&!semTranco?1+rpDanoPct('Ninja',2,.15):1"
  ],
  [
    "e.dano(Math.round(DASH_DANO * .4)",
    "e.dano(rpDanoPonto('Ninja',1,DASH_DANO*.4)"
  ],
  [
    "e.dano(DASH_DANO, false, false, ven ?",
    "e.dano(rpDanoPonto('Ninja',1,DASH_DANO),false,false,ven ?"
  ],
  [
    "nS = mel(3) >= 1 ? SOMBRA_N : 3",
    "nS = 3"
  ],
  [
    "e.dano(SOMBRA_DANO, true, false, s.veneno ?",
    "e.dano(rpDanoPonto('Ninja',3,SOMBRA_DANO),true,false,s.veneno ?"
  ]
];
 const misses=[];
 for(const [a,b] of changes){if(a===b)continue;if(!s.includes(a)){misses.push(a);continue;}s=s.split(a).join(b);}
 // Clear extra displacement and crowd control which is not part of base skill identity.
 s=s.replace("e.empurrar(H.pos.clone().addScaledVector(new THREE.Vector3(f.z, 0, -f.x), cr > 0 ? -1 : 1), 2.2);","if(rpTemLivro('Ninja',1,'repulsao'))e.empurrar(H.pos.clone().addScaledVector(new THREE.Vector3(f.z,0,-f.x),cr>0?-1:1),2.2);");
 s=s.replace("e.empurrar(p, 1.2);\n        if (melCaiu(e))","if(rpTemLivro('Ninja',3,'repulsao'))e.empurrar(p,1.2);\n        if (melCaiu(e))");
 s=s.replace("Math.round(20 * kq), .4","Math.round(20*kq),0");
 s=s.replace("ouro ? 1.25 : 1","ouro && rpTemLivro('Monge',3,'vel') ? 1.25 : 1");
 s=s.replace("vel = ouroAtivo() ? 1.2 : 1","vel = ouroAtivo() && rpTemLivro('Monge',3,'vel') ? 1.2 : 1");
 s=s.replace("if (n) mensagem(\`${n} ${n > 1 ? 'monstros presos' : 'monstro preso'} nas raízes\`, 1.2);","if(n)mensagem(n+' alvo(s) atingido(s)'+(rpTemLivro('Druida',1,'raiz')?' e presos':''),1.2);");
 // Formulae are pure and never unlock a mechanic.
 s=s.replace("const rpTemLivro=(h,i,id)=>heroi?.nome===h&&rpLivroSelecionado(h,i)===id;","const rpTemLivro=(h,i,id)=>heroi?.nome===h&&rpLivroSelecionado(h,i)===id;\nconst rpDanoPct=(h,i,v)=>rpLivros.potencia(v,mel(i,h));\nconst rpDanoPonto=(h,i,v)=>Math.round(rpDanoPct(h,i,v));\nconst rpDefesaPonto=(h,i,v)=>rpLivros.defesa(v,mel(i,h));");
 fs.writeFileSync('src/main.js',s);
 let fire=fs.readFileSync('src/combate/mago-fogo.js','utf8');
 fire=fire.replace("dur:3.5+(n>=1?.7:0),len:(3.2+(n>=2?.8:0))","dur:3.5,len:(3.2)").replace("recarga:12*(n>=3?.85:1)","recarga:12");
 fs.writeFileSync('src/combate/mago-fogo.js',fire);
 let l=fs.readFileSync('src/combate/livros.js','utf8');
 l=l.replace(/export const recargaNumerica[^\n]+\n/,"export const potencia=(base,n)=>base*(1+.1*Math.max(0,Math.min(3,Number(n)||0)));\nexport const defesa=(base,n)=>base>0?Math.min(.85,base+.02*Math.max(0,Math.min(3,Number(n)||0))):0;\nexport const recargaNumerica=(h,n,cd)=>cd;\n");
 l=l.replace("defs.Mago[1]=", "defs.Monge[3].push(['vel','Corpo Veloz','Aumenta a velocidade enquanto dourado.']);\ndefs.Druida[1].push(['raiz','Raízes Aprisionadoras','Imobiliza por 1,5 s.']);\ndefs.Ninja[1].push(['repulsao','Passo Repulsivo','Empurra inimigos no trajeto.']);\ndefs.Ninja[3].push(['repulsao','Sombras Repulsivas','Empurra inimigos atingidos.']);\ndefs.Mago[1]=");
 fs.writeFileSync('src/combate/livros.js',l);
 let m=fs.readFileSync('src/combate/melhorias.js','utf8');
 const bases={
 Mago:['Bola de fogo de alvo único, alcance de 8,5 m.','Barreira de Fogo de 3,2 m por 3,5 s. Bloqueia caminhada, sem dano base.','Três orbes por 30 s: +50% de dano de fogo.','12 meteoros em um raio de 5,5 m.'],
 Monge:['Combo de três palmas. Sem cura ou controle.','Rajada de palmas, sem stun.','Salto e golpe no chão, dano em área.','Forma dourada por 8 s: +60% de dano. Sem redução de dano ou velocidade adicional.'],
 Guerreiro:['Combo de três golpes de espada.','Provoca inimigos em 6 m por 4 s, sem redução de dano.','Investida de 6 m, causa dano.','Gira a espada, com quatro golpes em área.'],
 Cowboy:['Seis balas; sem tiro na cabeça garantido.','Salto mortal de 4,3 m.','Dinamite causa dano em área.','Olho morto atinge até quatro alvos.'],
 Arqueira:['Flecha de potência 38 até 6,5 m.','Flecha forte e salto para trás.','Leque de três flechas.','24 flechas em um raio de 4,5 m.'],
 Druida:['Espinho que causa 34 de dano.','Raízes causam dano em 2 m; imobilização depende de livro.','Cura 20% da vida, inclusive da dupla.','Dois anéis de espinhos, causando dano.'],
 Ninja:['Combo de três ataques de adaga.','Avanço de até 7 m, dano no trajeto.','Lâminas encantadas por 10 s: +15% de dano.','Até três sombras atacam os inimigos.']
 };
 const attrs={Mago:['d','l','d','d'],Monge:['d','d','s','g'],Guerreiro:['d','f','d','d'],Cowboy:['d','l','d','d'],Arqueira:['d','d','d','d'],Druida:['d','d','e','d'],Ninja:['d','d','d','d']};
 const msgs={d:'+10% de dano base da habilidade por ponto.',l:'+10% de dano por ponto se o livro equipado causar dano; sem livro, não há dano para melhorar.',s:'+10% de dano e de valor do escudo (se equipado) por ponto.',g:'+10% de dano por ponto; +2 pontos percentuais de redução se o livro Guarda Dourada estiver equipado.',f:'+2 pontos percentuais de redução com Fortaleza ou +10% de dano refletido com Escudo Espelhado, por ponto.',e:'+10% de valor do escudo por ponto, somente com Cura Protetora. A cura base não muda.'};
 const rows=Object.fromEntries(Object.entries(bases).map(([h,arr])=>[h,arr.map((v,i)=>[v,...[1,2,3].map(()=>msgs[attrs[h][i]])])]));
 m=m.replace(/export const MELHORIAS = Object.freeze\(\{[\s\S]*?\n\}\);/,"export const MELHORIAS = Object.freeze("+JSON.stringify(rows,null,2)+");");
 fs.writeFileSync('src/combate/melhorias.js',m);
 let t=fs.readFileSync('scripts/test-livros.mjs','utf8').replace("recargaNumerica,reducaoProvocacao","recargaNumerica,reducaoProvocacao,potencia,defesa").replace("pontos numéricos reduzem recarga sem conceder livro","pontos aumentam somente dano/defesa sem conceder livro").replace("assert.equal(recargaNumerica('Monge',3,100),91)","assert.equal(recargaNumerica('Monge',3,100),100);assert.equal(potencia(100,3),130);assert.ok(Math.abs(defesa(.4,3)-.46)<1e-9);assert.equal(defesa(0,3),0)");
 fs.writeFileSync('scripts/test-livros.mjs',t);
 let mt=fs.readFileSync('scripts/test-mago-fogo.mjs','utf8');
 // Previous test expected duration/size/cooldown scaling; after revision those must stay constant.
 mt=mt.replace("const a=statsParede(3);assert.ok(a.dur>3.5&&a.len>3.2&&a.recarga<12)","assert.deepEqual(statsParede(3),statsParede(0))");
 fs.writeFileSync('scripts/test-mago-fogo.mjs',mt);
 console.log('[pontos] '+(changes.length-misses.length)+' trechos ajustados; revisar âncoras ausentes: '+JSON.stringify(misses));
}
