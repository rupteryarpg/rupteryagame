
const fs=require('node:fs');
function edit(p,fn){const s=fs.readFileSync(p,'utf8');const n=fn(s);if(n===s)throw Error('Sem alteracao '+p);fs.writeFileSync(p,n);}
function once(s,a,b,label){if(s.split(a).length!==2)throw Error(label+': ancora nao unica '+a.slice(0,120));return s.replace(a,()=>b);}
edit('src/combate/equipamento-combate.js',s=>{
 s="import {potenciaArma,aplicarAfinidade} from './elementos-arma.js';\n"+s;
 s=once(s,"it.penetracao=regra[2]||0;","it.penetracao=regra[2]||0;it.potenciaElemental=potenciaArma(it);","potencia de arma antiga");
 s=once(s,"return {canal:arma?.canal||'Physical',elemento,penetracao:","return {canal:arma?.canal||'Physical',elemento,potenciaElemental:potenciaArma(arma),penetracao:","build");
 const a=s.indexOf(" const af=elemento?afinidade(elemento,especie):0;"),b=s.indexOf("\n}",a);
 if(a<0||b<0)throw Error('formula antiga ausente');
 s=s.slice(0,a)+" const af=elemento?afinidade(elemento,especie):0;\n const d=aplicarAfinidade(base,af,potenciaArma(build),build.amplificacao);\n return {...d,tipo:elemento||canal,canal};"+s.slice(b);
 return s;
});
edit('src/combate/tipos-dano.js',s=>{
 s=once(s,"Necromante:Object.freeze({Holy:.50,Pierce:.15,Ice:-.25,Poison:-.50,Necro:-.50})","Necromante:Object.freeze({Holy:.50,Pierce:.15,Ice:-.25,Poison:-.50,Necro:-.50,Fire:-.20})","resistencia Fire");
 s=once(s,"GoblinFacas:Object.freeze({Ice:.25,Poison:.25,Slash:.10,Necro:.20})","GoblinFacas:Object.freeze({Ice:.25,Poison:.25,Slash:.10,Necro:.20,Nature:.15})","fraqueza Nature");
 return s;
});
edit('src/main.js',s=>{
 s="import {prepararArmasElementais} from './combate/elementos-arma.js';\n"+s;
 s=once(s,"prepararItensCombate(ITENS);\nITENS.anel_bencao","prepararItensCombate(ITENS);\nEQUIPAVEIS.push(...prepararArmasElementais(ITENS));\nITENS.anel_bencao","armas novas no catalogo e loot");
 s=once(s,"+(NOMES_TIPO[el]||'Neutro')+'</b>'","+(NOMES_TIPO[el]||'Neutro')+(el?' '+Math.round((it.potenciaElemental||0)*100)+'%':'')+'</b>'","potencia no detalhe de item");
 s=once(s,"'. Elemento da arma.':''","'. Elemento da arma'+(EST.buildDano?.elemento?' ('+Math.round((EST.buildDano.potenciaElemental||0)*100)+'%)':'')+'.':''","tooltip");
 s=once(s,"chip.textContent=tipo+' '+(v>0?'+':'−')+Math.round(Math.abs(v)*100)+'%';","chip.textContent=tipo+' · '+(v>0?'Fraco':'Resistente');","afinidades no alvo sem percentual fixo");
 // Remove stale element override: applied damage uses the equipped weapon or recorded attack attributes.
 s=once(s,"const build=semTranco&&rpTipo==='Poison'?{...b,elemento:'Poison'}:b;","const build=b;","elemento sempre proveniente da arma");
 return s;
});
edit('src/bestiario-ui.js',s=>once(s,"+t+' '+(v>0?'+':'−')+Math.round(Math.abs(v)*100)+'%</span>'","+t+' · '+(v>0?'Fraco':'Resistente')+'</span>'","bestiario fraquezas e resistencias"));
edit('scripts/test-equipamento-combate-v2.mjs',s=>{
 s=once(s,"'Zumbi',b).total,130","'Zumbi',b).total,112","teste novo bonus");
 s=once(s,"elemento:'Poison'}).total,30","elemento:'Poison'}).total,90","teste nova resistencia");return s;
});
console.log('ARMAS ELEMENTAIS: 7 classes, 9 afinidades, 6 tiers; potencia da arma e sinal da fraqueza.');
