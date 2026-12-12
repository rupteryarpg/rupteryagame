// Ficha do monstro mais limpa: ícones no lugar dos nomes em inglês (Holy, Slash, Pierce...) e dos textos longos
// ("Fraco", "Resistente", "Ataque físico · Armadura · Resist. mágica"). Roda depois de patch-afinidades,
// patch-mod-menu-v2 e patch-elementos-arma, que montam essa ficha.
const fs = require('node:fs');
function edit(path, run) { const s = fs.readFileSync(path, 'utf8'); const t = run(s); if (t === s) throw Error('Sem alteracao ' + path); fs.writeFileSync(path, t); }
function once(s, a, b, label) { if (s.split(a).length !== 2) throw Error(label + ': ancora nao unica ou ausente: ' + a.slice(0, 90)); return s.replace(a, () => b); }

edit('src/main.js', s => {
  if (s.includes("from './ui/icones-tipos.js'")) return s + '\n';
  s = once(s, "import { criarMovimento as rpCriarMovimento } from './ui/movimento.js';",
    "import { criarMovimento as rpCriarMovimento } from './ui/movimento.js';\nimport { iconeTipo as rpIconeTipo, nomeTipo as rpNomeTipo, corTipo as rpCorTipo } from './ui/icones-tipos.js';",
    'importar icones');
  // linha de ataque e defesas: ícone + número, com a explicação ao passar o mouse
  s = once(s,
    "if(tipoAtual!=='Jogador'){const c=document.createElement('div');c.className='rp-aff-label';c.textContent='Ataque '+(canalMonstro(tipoAtual)==='Magic'?'mágico':'físico')+' · Armadura '+Math.round(defesaMonstro(tipoAtual,e.armadura,'Physical'))+' · Resist. mágica '+Math.round(defesaMonstro(tipoAtual,e.armadura,'Magic'));rpAfinidades.appendChild(c);}",
    "if(tipoAtual!=='Jogador'){const c=document.createElement('div');c.className='rp-aff-stats';const mag=canalMonstro(tipoAtual)==='Magic';"
    + "const arm=Math.round(defesaMonstro(tipoAtual,e.armadura,'Physical')),res=Math.round(defesaMonstro(tipoAtual,e.armadura,'Magic'));"
    + "const st=(ic,txt,dica)=>{const sp=document.createElement('span');sp.className='rp-aff-stat';sp.title=dica;sp.setAttribute('aria-label',dica);sp.innerHTML=rpIconeTipo(ic)+'<b>'+txt+'</b>';c.appendChild(sp);};"
    + "st(mag?'Magic':'Physical',mag?'Mágico':'Físico','Ataca com dano '+(mag?'mágico':'físico'));"
    + "st('Armadura',arm,'Armadura '+arm+': reduz o dano físico que ele recebe');"
    + "st('ResMagica',res,'Resistência mágica '+res+': reduz o dano mágico que ele recebe');"
    + "c.prepend(familia);rpAfinidades.appendChild(c);}",
    'linha de ataque e defesas');
  s = once(s, "rot.className='rp-aff-label';rot.textContent=titulo+': ';",
    "rot.className='rp-aff-label '+(sign>0?'fraco':'resiste');rot.textContent=sign>0?'Fraco':'Resiste';rot.title=sign>0?'Fraco a estes tipos: leva mais dano':'Resiste a estes tipos: leva menos dano';",
    'rotulo fraco e resiste');
  s = once(s,
    "chip.style.color=CORES_BONUS[tipo];chip.textContent=tipo+' · '+(v>0?'Fraco':'Resistente');chip.title=NOMES_TIPO[tipo]+(v>0?' · Dano adicional':' · Dano reduzido');",
    "chip.classList.add(v>0?'fraco':'resiste');chip.style.color=rpCorTipo(tipo);chip.innerHTML=rpIconeTipo(tipo);chip.title=rpNomeTipo(tipo)+(v>0?': fraco, leva mais dano':': resiste, leva menos dano');chip.setAttribute('role','img');chip.setAttribute('aria-label',chip.title);",
    'chips com icone');
  return s;
});

edit('src/bestiario-ui.js', s => {
  s = once(s, "import {ESPECIAIS} from './combate/balanceamento.js';",
    "import {ESPECIAIS} from './combate/balanceamento.js';\nimport {iconeTipo as rpIconeTipo,nomeTipo as rpNomeTipo,corTipo as rpCorTipo} from './ui/icones-tipos.js';",
    'bestiario importar icones');
  return once(s,
    "function marcas(af){return (af||[]).map(([t,v])=>'<span class=\"rp-livro-marca '+(v>0?'fraco':'forte')+'\">'+(v>0?'Fraco a ':'Resiste a ')+t+' · '+(v>0?'Fraco':'Resistente')+'</span>').join('')}",
    "function marcas(af){return (af||[]).map(([t,v])=>'<span class=\"rp-livro-marca '+(v>0?'fraco':'forte')+'\" title=\"'+rpNomeTipo(t)+(v>0?': fraco, leva mais dano':': resiste, leva menos dano')+'\"><i style=\"color:'+rpCorTipo(t)+'\">'+rpIconeTipo(t)+'</i>'+(v>0?'Fraco a ':'Resiste a ')+rpNomeTipo(t)+'</span>').join('')}",
    'bestiario marcas com icone');
});

// vida do monstro em cima dele, sempre visível e vermelha; o chefe ganha uma barra grande com nome e nível (no lugar da
// barra do chefe na HUD); o alvo selecionado fica com a barra destacada
edit('src/main.js', s => {
  s = once(s, "tmp.copy(e.g.position); tmp.y += 2.05; tmp.project(camera);",
    "tmp.copy(e.g.position); tmp.y += 2.05 * Math.max(1, e.escala || 1) + (e.chefe ? .35 : 0); tmp.project(camera);", 'altura da barra de vida');
  s = once(s, "const show = e.vida < e.max; e.barra.style.display = show ? 'block' : 'none'; if (!show) continue;",
    "const show = true; e.barra.style.display = 'block';"
    + "if (e.chefe && !e.barra.classList.contains('rp-vida-chefe')) { e.barra.classList.add('rp-vida-chefe'); const nb = document.createElement('b'); nb.textContent = e.chefe.nome + ' · Nv ' + e.nivel; e.barra.appendChild(nb); }"
    + "e.barra.classList.toggle('rp-vida-alvo', e === ALVO.sel);", 'vida sempre em cima do monstro');
  return s;
});

// Analisador: o conteúdo vai para um bloco próprio, para a ficha do alvo morar dentro dele sem ser apagada a cada atualização
edit('src/guilda/guilda.js', s => {
  s = once(s, "const analisador = document.createElement('div'); analisador.id = 'rpGAnalisador'; analisador.hidden = true;",
    "const analisador = document.createElement('div'); analisador.id = 'rpGAnalisador'; analisador.hidden = true;\n  analisador.innerHTML = '<div id=\"rpGAnCorpo\"></div><section id=\"rpGAnAlvo\" aria-label=\"Alvo\"></section>';",
    'analisador com bloco do alvo');
  return once(s, "analisador.innerHTML = `<header>", "(analisador.querySelector('#rpGAnCorpo') || analisador).innerHTML = `<header>", 'analisador desenha no bloco');
});

fs.appendFileSync('src/estilo.css', [
  '',
  '/* ficha do monstro e bestiário: ícones de elementos e tipos de dano (patch-ficha-monstro) */',
  '.rp-ico-tipo{width:1em;height:1em;display:inline-block;vertical-align:-.14em;flex:none;overflow:visible}',
  '#rpAfinidadesAlvo{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;margin-top:6px;padding-top:6px}',
  '#rpAfinidadesAlvo .rp-aff-stats{flex:1 0 100%;display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px}',
  '#rpAfinidadesAlvo .rp-familia{margin:0;padding:1px 6px;font-size:9.5px;line-height:16px;border:1px solid #8f7b4f66;border-radius:3px;background:#0000004d}',
  '#rpAfinidadesAlvo .rp-aff-stat{display:inline-flex;align-items:center;gap:3px;color:#e6d8b6;font-size:11.5px;cursor:help}',
  '#rpAfinidadesAlvo .rp-aff-stat .rp-ico-tipo{font-size:14px;color:#c6ad7e}',
  '#rpAfinidadesAlvo .rp-aff-line{display:inline-flex;align-items:center;gap:4px;margin:0}',
  '#rpAfinidadesAlvo .rp-aff-label.fraco,#rpAfinidadesAlvo .rp-aff-label.resiste{font-size:9.5px;letter-spacing:.06em;text-transform:uppercase;margin-right:1px;cursor:help}',
  '#rpAfinidadesAlvo .rp-aff-label.fraco{color:#a5e07f}#rpAfinidadesAlvo .rp-aff-label.resiste{color:#a8b8cc}',
  '#rpAfinidadesAlvo .rp-aff-chip{position:relative;display:inline-grid;place-items:center;width:22px;height:22px;font-size:13px;border-radius:50%;border:1px solid currentColor;background:radial-gradient(circle at 50% 35%,#33261b,#0f0a07);box-shadow:0 1px 3px #000a;cursor:help}',
  '#rpAfinidadesAlvo .rp-aff-chip::after{position:absolute;right:-3px;bottom:-3px;width:10px;height:10px;border-radius:50%;font:900 7px/10px sans-serif;text-align:center;color:#120c09}',
  '#rpAfinidadesAlvo .rp-aff-chip.fraco::after{content:"▲";background:#a5e07f}',
  '#rpAfinidadesAlvo .rp-aff-chip.resiste::after{content:"▼";background:#a8b8cc}',
  '#pops i{width:46px;height:6px;margin-left:-23px;border:1px solid #000c;border-radius:3px;background:#1a0807d9;box-shadow:0 1px 2px #000a}',
  '#pops i u{background:linear-gradient(#ff7a68,#d42a24 55%,#8e1514)!important;border-radius:2px}',
  '#pops i.rp-vida-alvo{border-color:#ffd37a;box-shadow:0 0 0 1px #000,0 0 6px #ffcf4a99}',
  '#pops i.rp-vida-chefe{width:150px;height:11px;margin-left:-75px;overflow:visible;border:1px solid #e3b85a;box-shadow:0 0 0 1px #000,0 2px 8px #000c}',
  '#pops i.rp-vida-chefe>b{position:absolute;bottom:calc(100% + 3px);left:50%;transform:translateX(-50%);white-space:nowrap;font:700 13px/1 "Cinzel",Georgia,serif;letter-spacing:.04em;color:#ffe3a0;text-shadow:0 1px 2px #000,0 0 6px #000}',
  '.rp-livro-marca{display:inline-flex;align-items:center;gap:3px}.rp-livro-marca i{font-size:12px;line-height:0;filter:drop-shadow(0 0 1px #000a)}',
  '',
].join('\n'));
console.log('[ficha-monstro] icones de elementos e tipos na ficha do alvo e no bestiario');
