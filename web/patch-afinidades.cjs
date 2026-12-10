
const fs=require('node:fs');
function edit(path,run){const s=fs.readFileSync(path,'utf8');const t=run(s);if(t===s)throw Error('Sem alteracao '+path);fs.writeFileSync(path,t);}
function once(s,a,b,label){if(s.split(a).length!==2)throw Error(label+': ancora nao unica '+a.slice(0,100));return s.replace(a,()=>b);}
edit('src/combate/tipos-dano.js',s=>{
 const rows=[
 "export const AFINIDADE_MONSTROS=Object.freeze({",
 " Esqueleto:Object.freeze({Holy:.40,Impact:.25,Slash:-.15,Pierce:-.20,Poison:-.80}),",
 " Goblin:Object.freeze({Poison:.30,Slash:.15}),",
 " GoblinFacas:Object.freeze({Ice:.25,Poison:.25,Slash:.10}),",
 " GoblinBruto:Object.freeze({Pierce:.15,Impact:.20,Slash:-.20}),",
 " Zumbi:Object.freeze({Holy:.35,Fire:.25,Poison:-.60,Nature:-.20}),",
 " Carnical:Object.freeze({Holy:.40,Ice:.20,Poison:-.70,Nature:-.15}),",
 " Necromante:Object.freeze({Holy:.50,Pierce:.15,Ice:-.25,Poison:-.50})",
 "});",
 "export function afinidade(tipo,especie){",
 " if(Object.hasOwn(AFINIDADE_MONSTROS,especie))return AFINIDADE_MONSTROS[especie][tipo]??0;",
 " if(['Undead','Nature','Humanoid','Armored'].includes(especie))return AFINIDADE[tipo]?.[especie]??0;",
 " return 0;",
 "}",
 "export function afinidadesMonstro(especie){return Object.entries(AFINIDADE_MONSTROS[especie]||{}).filter(([,v])=>v!==0);}"
 ].join('\n');
 s=once(s,"export function afinidade(tipo,especie){return AFINIDADE[tipo]?.[FAMILIA[especie]||especie]||0}",rows,'afinidade explicita por especie');
 return once(s,"Poison:'#9de34c'","Poison:'#ba68ff'",'poison roxo');
});
edit('src/combate/feedback-dano.js',s=>once(s,"Poison:'#87f63e'","Poison:'#ba68ff'",'cor do bonus'));
edit('src/main.js',s=>{
 s=once(s,"TIPOS_HABILIDADES,afinidade,penetracao","TIPOS_HABILIDADES,afinidade,afinidadesMonstro,penetracao",'importar tabela individual');
 s=once(s,"if(!d){pop(critico?n+'!':String(n),p,cor||(critico?'#ffcf4a':forte?'#ff9a3a':'#fff4d6'),critico||forte);return;}","if(!d||d.bonus===0){pop(critico?n+'!':String(n),p,d?(critico?'#ffdf77':'#fff5dc'):(cor||(critico?'#ffcf4a':forte?'#ff9a3a':'#fff4d6')),critico||forte);return;}",'neutro mostra apenas dano normal');
 // Keep the optional, signed bonus on the same line, never a type label for a neutral hit.
 // Reuse the panel if an earlier patch created it.
 const targetUI=[
 "  let rpAfinidades=document.getElementById('rpAfinidadesAlvo');",
 "  if(e){",
 "    if(!rpAfinidades){rpAfinidades=document.createElement('div');rpAfinidades.id='rpAfinidadesAlvo';document.getElementById('alvoInfo').appendChild(rpAfinidades);}",
 "    const tipoAtual=e.tipo;",
 "    if(rpAfinidades.dataset.tipo!==tipoAtual){",
 "      rpAfinidades.dataset.tipo=tipoAtual;rpAfinidades.replaceChildren();",
 "      const familia=document.createElement('div');familia.className='rp-familia';familia.textContent=({Undead:'Morto-vivo',Humanoid:'Humanoide',Armored:'Blindado',Nature:'Natureza'})[FAMILIA[tipoAtual]]||'Criatura';rpAfinidades.appendChild(familia);",
 "      const lista=afinidadesMonstro(tipoAtual);",
 "      for(const [titulo,sign] of [['Fraquezas',1],['Resistências',-1]]){",
 "        const valores=lista.filter(([,v])=>Math.sign(v)===sign);if(!valores.length)continue;",
 "        const linha=document.createElement('div');linha.className='rp-aff-line';",
 "        const rot=document.createElement('span');rot.className='rp-aff-label';rot.textContent=titulo+': ';linha.appendChild(rot);",
 "        for(const [tipo,v] of valores){const chip=document.createElement('span');chip.className='rp-aff-chip';chip.style.color=CORES_BONUS[tipo];chip.textContent=tipo+' '+(v>0?'+':'−')+Math.round(Math.abs(v)*100)+'%';chip.title=NOMES_TIPO[tipo]+(v>0?' · Dano adicional':' · Dano reduzido');linha.appendChild(chip);}",
 "        rpAfinidades.appendChild(linha);",
 "      }",
 "      if(!lista.length){const n=document.createElement('span');n.className='rp-aff-label';n.textContent='Neutro a todos os tipos';rpAfinidades.appendChild(n);}",
 "    }",
 "  }",
 ].join('\n');
 s=once(s,"  ALVO.sel = e;","  ALVO.sel = e;\n"+targetUI,'mostrar afinidades do alvo real');
 return s;
});
fs.appendFileSync('src/estilo.css',[
'',
'#rpAfinidadesAlvo{margin-top:6px;border-top:1px solid #8f7b4f55;padding-top:5px;font:700 11px/1.35 "Alegreya Sans",sans-serif;white-space:normal}',
'#rpAfinidadesAlvo .rp-familia{color:#c9b992;text-transform:uppercase;letter-spacing:.05em;font-size:10px;margin-bottom:2px}',
'#rpAfinidadesAlvo .rp-aff-line{display:flex;flex-wrap:wrap;align-items:baseline;gap:3px 5px;margin-top:3px}',
'#rpAfinidadesAlvo .rp-aff-label{font-weight:600;color:#b3a891}',
'#rpAfinidadesAlvo .rp-aff-chip{font-weight:800;white-space:nowrap;text-shadow:0 1px 2px #000}',
''
].join('\n'));
console.log('AFINIDADES: sete especies, neutro sem segundo numero, poison roxo, painel do alvo.');
