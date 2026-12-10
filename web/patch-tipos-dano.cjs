
const fs=require('node:fs'),f='src/main.js';let s=fs.readFileSync(f,'utf8');
function once(a,b,label){if(s.split(a).length!==2)throw Error(label+': ponto nao unico: '+a.slice(0,100));s=s.replace(a,()=>b);}
function area(a,b,cb){let i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<0)throw Error('area ausente '+a);s=s.slice(0,i)+cb(s.slice(i,j))+s.slice(j);}
function within(fn,expr,tipo){const p=s.indexOf('function '+fn+'(');if(p<0)throw Error('funcao ausente '+fn);const end=s.indexOf('\nfunction ',p+1),e=end<0?s.length:end;let piece=s.slice(p,e);let count=0;piece=piece.replace(expr,(_,obj)=>{count++;return 'rpAcerto('+tipo+','+obj+','});if(!count)throw Error('dano sem tipo '+fn);s=s.slice(0,p)+piece+s.slice(e);}
s="import {TIPO_PRINCIPAL,FAMILIA,AFINIDADE,COR_DANO,TIPOS_HABILIDADES,afinidade,penetracao,fatorDesafio,recompensaAcima,danoTipado,atualizarQueima,extrairTicks} from './combate/tipos-dano.js';\n"+s;
once("const INIMIGOS = {",String.raw`let rpTipo=null;
function rpAcerto(tipo,obj,...args){const antes=rpTipo;rpTipo=tipo;try{return obj.dano(...args);}finally{rpTipo=antes;}}
function rpTipoAtual(){return rpTipo||TIPO_PRINCIPAL[heroi.nome]||'Impact';}
function rpArmaduraDano(n,arm,nivel,e){return danoTipado(n,arm,nivel,e.nivel??1,heroi.nome,rpTipoAtual(),e.tipo);}
function rpQueimar(e,n){const arma=ITENS[SAVE.equip[heroi.nome].arma];if(arma?.passiva==='fogo_verdadeiro'&&!e.morto&&e.vida>0)e.rpQueima=atualizarQueima(e.rpQueima,n,T);}
function rpPassoQueima(e){if(!e.rpQueima)return;if(e.morto||e.quase||e.sumir||e.retornando){e.rpQueima=null;return;}const r=extrairTicks(e.rpQueima,T);e.rpQueima=r.resto;for(const n of r.ticks){if(e.morto||e.quase||e.vida<=0)break;e.dano(n,false,false,COR_DANO.Fire,false,true,true);}}
const INIMIGOS = {`,"motor de tipos");
within('gelo',/\b(e)\.dano\(/g,"'Ice'");
within('explodir',/\b(e)\.dano\(/g,"'Fire'");
within('atualizarDinamites',/\b(e)\.dano\(/g,"'Fire'");
within('atualizarFlechas',/\b(alvo)\.dano\(/g,"f.op.espinho?'Nature':'Pierce'");
within('passoInvestida',/\b(e)\.dano\(/g,"'Impact'");
within('investida',/\b(e)\.dano\(/g,"'Impact'");
within('atualizarTiros',/\b(t\.alvo)\.dano\(/g,"t.tipo==='orbe'?'Fire':t.tipo==='espinho'?'Nature':'Pierce'");
let mitigacao=0;
area('  dano(n,','  empurrar(',body=>{
 const line=body.match(/danoAposArmadura\(([^;\n]+)\)/);
 if(!line)throw Error('mitigacao ausente: '+body.slice(0,650));
 // Replace only the original armor function call; keep the host's already-final damage unchanged.
 body=body.replace(/danoAposArmadura\(([^;\n]+?)\)(?=\s*[;}]|\s*[,])/g,(_,args)=>{mitigacao++;return 'rpArmaduraDano('+args+',this)';});
 if(mitigacao!==1)throw Error('mitigacao nao unica '+mitigacao+' '+line[0]);
 const anchor='this.vida -= n;';
 if(!body.includes(anchor))throw Error('aplicacao de dano ausente');
 body=body.replace(anchor,anchor+" if(!bruto){const tipo=rpTipoAtual();if(!cabeca)cor=COR_DANO[tipo]||cor;if(tipo==='Fire'&&rpTipo==='Fire'&&!semTranco&&typeof origem!=='undefined'&&origem==='habilidade')rpQueimar(this,n);}");
 console.log('TIPOS DANO '+body.slice(0,700).replace(/\n/g,' '));
 return body;
});
once("  update(dtReal) {","  update(dtReal) {\n    rpPassoQueima(this);","processar queimadura mesmo em segundo plano");
s=s.replace(/this\.dano\(this\.venenoDps,\s*false,\s*false,\s*'#b8ff5a',\s*false,\s*false,\s*true/g,"rpAcerto('Poison',this,this.venenoDps,false,false,'#b8ff5a',false,false,true");
once("const recompensa = fatorRecompensa(this.nivel, SAVE.nivel[heroi.nome].lv);","const recompensa = fatorRecompensa(this.nivel, SAVE.nivel[heroi.nome].lv)*recompensaAcima(this.nivel,SAVE.nivel[heroi.nome].lv);","recompensa de encontro muito acima");
once("const ITENS = {","const ITENS = {\n  cajado_fogo_verdadeiro:{nome:'Cajado do Fogo Verdadeiro', tipo:'arma', classe:'Mago', rar:'lendario', ic:'SM_Item_Staff_Ember_01', st:{dano:22,mana:30}, passiva:'fogo_verdadeiro', txt:'Chamas persistentes: magias de fogo queimam por 6 s, 10% do dano causado por segundo. Renova sem acumular.'},","cajado lendario");
const ui=s.match(/el\.title = HAB\[n\]\[i\]\.nome[^;\n]*;/);
if(ui)s=s.replace(ui[0],()=>ui[0]+" if(TIPOS_HABILIDADES[n]?.[i]) el.title+=' · '+TIPOS_HABILIDADES[n][i];");
const alvo=s.match(/if \(\$\('#alvoNome'\)\.textContent !== [^\n]+/);
if(alvo)console.log('UI alvo: '+alvo[0].slice(0,200));
// Existing alvoBox stays; append a race and a short list of strengths/weaknesses to the visible details.
const hud=s.indexOf('function hudAlvo() {');if(hud<0)throw Error('hud alvo ausente');
const hEnd=s.indexOf('\n}',hud);let h=s.slice(hud,hEnd);
const al=h.match(/const e = escolherAlvo\(\)[^;]*;/);
if(al) h=h.replace(al[0],()=>al[0]+String.raw`
  let elTipo=document.getElementById('rpAfinidadesAlvo');if(!elTipo){elTipo=document.createElement('div');elTipo.id='rpAfinidadesAlvo';elTipo.style.cssText='font-size:11px;color:#e1c992;margin-top:3px';document.getElementById('alvoInfo').appendChild(elTipo);}
  if(e){const familia=FAMILIA[e.tipo]||e.tipo;const tipos=Object.keys(AFINIDADE).filter(t=>afinidade(t,e.tipo)!==0).map(t=>t+' '+(afinidade(t,e.tipo)>0?'+':'')+Math.round(afinidade(t,e.tipo)*100)+'%');const text=familia+' · '+tipos.join(' | ');if(elTipo.textContent!==text)elTipo.textContent=text;}`);
s=s.slice(0,hud)+h+s.slice(hEnd);
fs.writeFileSync(f,s);console.log('Tipos de dano, penalidade de desafio e cajado: OK');
