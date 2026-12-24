// Lista os textos do jogo que chegam à tela, a partir do código montado (dist-teste/completo.html). Junta as somas de texto ('Nv. '+n+' · '+x),
// abre os dois lados de condição, corta em ' · ' e troca número por #. O que vem de variável vira {0}, {1}…
// Uso, em src/web, depois do build: node ferramentas/idiomas.cjs [completo.html] → o que ainda não está em idiomas/*.json.
// Escreva a linha traduzida num .tsv e rode ferramentas/idiomas-novo.py. Precisa do acorn (npm i --no-save acorn, ou NODE_PATH com ele).
let acorn;try{acorn=require('acorn')}catch{acorn=require('/opt/node-tools/node_modules/acorn')}
const fs=require('fs'),W=require('path').join(__dirname,'../');
const html=fs.readFileSync(process.argv.slice(2).find(a=>!a.startsWith('--'))||W+'dist-teste/completo.html','utf8').replace(/<script data-src="idioma\.js">[\s\S]*?<\/script>/,'');const S=new Map();
const LETRA=/[A-Za-zÀ-ÿ]/;
const renum=t=>{let k=0;const m={};return t.replace(/\{(\d+)\}/g,(_,n)=>'{'+(m[n]??=k++)+'}')};
const limpa=t=>renum(t.replace(/\s+/g,' ').replace(/\d[\d.,]*\d|\d/g,(v,i,s)=>s[i-1]==='{'&&s[i+v.length]==='}'?v:'#').trim());
const poe=(t,o)=>{for(let s of t.split(/ · |\n/)){s=limpa(s);if(!LETRA.test(s.replace(/\{\d+\}/g,'')))continue;if(!S.has(s))S.set(s,new Set());S.get(s).add(o)}};
const bom=t=>{const s=t.replace(/\{\d+\}/g,'').trim();
 if(s.length<2||s.length>900||/^(#|\.|\/|https?:|data:|a\/|--|@|url\(|M\d|M-)/.test(s)||/[{};]/.test(s)&&/:/.test(s)||/=>|===|\bvar\(|rgba?\(|px\b.*px\b|^\w+\(/.test(s))return false;
 if(/[À-ÿ]/.test(s))return true;
 if(/ /.test(s))return !/^[a-z0-9_.:#\-\[\]=>~*(),'"%/]+( [a-z0-9_.:#\-\[\]=>~*(),'"%/+]+)*$/.test(s)||/^[a-z]{2,}( [a-z,]{1,})+[.:]?$/.test(s)&&/\b(de|do|da|e|o|a|os|as|com|para|em|por|no|na|um|uma|seu|sua|mais|sem|que)\b/.test(s);
 return /^[A-Z][a-z]{2,}[:.!?]?$/.test(s)||/^[A-ZÇ]{3,}!?$/.test(s)};
// Código da placa de vídeo (entrada-viva.js) não é texto.
const guarda=(t,o)=>{if(/\b(void main|gl_FragColor|precision \w+ float|uniform |vec[234]\()/.test(t))return;if(/<\/?\w+[^>]*>?/.test(t)&&/</.test(t)){for(const s of t.replace(/<style[\s\S]*?<\/style>/g,'').split(/<[^>]*>/))if(LETRA.test(s)&&!/=\"|^[\w-]+=/.test(s)&&(bom(s)||/[a-z]{3}/i.test(s)&&!/[{}<>=;]/.test(s.replace(/\{\d+\}/g,''))))poe(s,o);for(const a of t.matchAll(/(?:title|aria-label|placeholder|alt)="([^"]+)"/g))poe(a[1],o)}else if(bom(t))poe(t,o)};
let conta=0;const combina=(A,B)=>{const o=[];for(const a of A)for(const b of B){o.push(a+b);if(o.length>=6)return o}return o};
const formas=x=>{switch(x.type){case 'Literal':return typeof x.value==='string'?[x.value]:['{'+(conta++)+'}'];
 case 'TemplateLiteral':return x.quasis.reduce((A,q,i)=>combina(combina(A,[q.value.cooked]),i<x.expressions.length?formas(x.expressions[i]):['']),['']);
 case 'BinaryExpression':if(x.operator==='+')return combina(formas(x.left),formas(x.right));break;
 case 'ConditionalExpression':{const a=formas(x.consequent),b=formas(x.alternate);if([...a,...b].some(t=>LETRA.test(t.replace(/\{\d+\}/g,''))||t===''))return [...new Set([...a,...b])].slice(0,6);break}
 case 'LogicalExpression':{const b=formas(x.right);if(b.some(t=>LETRA.test(t.replace(/\{\d+\}/g,''))))return ['{'+(conta++)+'}',...b].slice(0,4);break}}
 return ['{'+(conta++)+'}']};
const FORA_CHAVE=new Set(['id','slot','kind','sheet','icon','className','type','key','src','role','class','cls','fonte','source','setId','font','color','cor','baseId','starBase']);
for(const m of html.matchAll(/<script ([^>]*)>([\s\S]*?)<\/script>/g)){if(/text\/plain|application/.test(m[1]))continue;const nome=(/data-src="([^"]+)/.exec(m[1])?.[1]||'jogo').replace('.js','');
 const ast=acorn.parse(m[2],{ecmaVersion:'latest'});
 const anda=(x,pai,chave)=>{if(!x||typeof x!=='object')return;if(Array.isArray(x)){for(const y of x)anda(y,pai,chave);return}
  const txt=x.type==='Literal'&&typeof x.value==='string'||x.type==='TemplateLiteral'||x.type==='BinaryExpression'&&x.operator==='+';
  if(txt){const pula=chave==='key'||pai?.type==='MemberExpression'||pai?.type==='SwitchCase'||pai?.type==='BinaryExpression'&&/^([!=]==?|in)$/.test(pai.operator)||pai?.type==='Property'&&FORA_CHAVE.has(pai.key.name||pai.key.value)||pai?.type==='CallExpression'&&chave==='arguments'&&['querySelector','querySelectorAll','closest','matches','getElementById','addEventListener','setProperty','getContext','getItem','setItem','Error','warn','error','removeEventListener','$','createElement','doing','includes','assert','toggle','contains'].includes(pai.callee.property?.name||pai.callee.name);
   if(!pula){conta=0;for(const t of formas(x))guarda(t,nome)}
   if(x.type!=='Literal'){const dentro=y=>{if(!y||typeof y!=='object')return;if(Array.isArray(y))return y.forEach(dentro);if(['Literal','TemplateElement'].includes(y.type))return;if(y.type==='BinaryExpression'&&y.operator==='+'||y.type==='TemplateLiteral'||y.type==='ConditionalExpression'&&formas(y).some(t=>LETRA.test(t.replace(/\{\d+\}/g,'')))){for(const k in y)if(typeof y[k]==='object')dentro(y[k]);return}anda(y,x,'dentro')};for(const k of ['left','right','expressions'])dentro(x[k])}
   return}
  for(const k in x)if(k!=='type'&&k!=='start'&&k!=='end')anda(x[k],x,k)};anda(ast.body)}
const casca=html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g,'');for(const t of casca.split(/<[^>]*>/))if(LETRA.test(t))poe(t.replace(/&\w+;/g,' '),'html');for(const a of casca.matchAll(/(?:title|aria-label|placeholder|alt)="([^"]+)"/g))poe(a[1],'html');
const dev=new Set();const dv=fs.readFileSync(W+'dev-menu.js','utf8');
let o=[...S].map(([t,s])=>[t,[...s].join(',')]).filter(([t])=>!(dv.includes(t.split(/#|\{\d+\}/).sort((a,b)=>b.length-a.length)[0].trim())&&!html.replace(dv,'').split(t.split(/#|\{\d+\}/).sort((a,b)=>b.length-a.length)[0].trim())[2]));
// Só o que falta: compara com um dicionário (os quatro têm as mesmas chaves; test-idiomas.cjs confere).
const D=JSON.parse(fs.readFileSync(W+'idiomas/en.json','utf8')),baixo=new Set(Object.keys(D).map(k=>k.toLowerCase())),nucleo=t=>t.toLowerCase().replace(/\/[a-z]+$/,'').replace(/^[^\p{L}{]+|[^\p{L}}]+$/gu,'');
const nuc=new Set([...baixo].map(nucleo)),falta=o.filter(([t])=>!baixo.has(t.toLowerCase())&&!nuc.has(nucleo(t)));
const ruido=new Set(fs.existsSync(W+'idiomas/ignora.txt')?fs.readFileSync(W+'idiomas/ignora.txt','utf8').split('\n'):[]);
if(process.argv.includes('--ignora')){fs.appendFileSync(W+'idiomas/ignora.txt',falta.filter(([t])=>!ruido.has(t)).map(([t])=>t+'\n').join(''));console.log('anotados')}
else{const n=falta.filter(([t])=>!ruido.has(t));for(const [t,s] of n)console.log(t+'\t'+s);console.error(n.length+' textos sem tradução de '+o.length)}
