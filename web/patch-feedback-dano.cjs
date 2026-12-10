
const fs=require('node:fs'),f='src/main.js';let s=fs.readFileSync(f,'utf8');
function once(a,b,label){if(s.split(a).length!==2)throw Error(label+': ponto nao unico '+a.slice(0,100));s=s.replace(a,()=>b);}
function replace(re,cb,label){let count=0;s=s.replace(re,(...args)=>{count++;return cb(...args)});if(count!==1)throw Error(label+': '+count);}
s="import {separarDano,lerDanoVisual,CORES_BONUS,NOMES_TIPO,dadosTooltip} from './combate/feedback-dano.js';\n"+s;
once("function rpArmaduraDano(n,arm,nivel,e){return danoTipado(n,arm,nivel,e.nivel??1,heroi.nome,rpTipoAtual(),e.tipo);}","function rpArmaduraDano(n,arm,nivel,e){return separarDano(n,arm,nivel,e.nivel??1,heroi.nome,rpTipoAtual(),e.tipo);}","dano dividido em normal e bonus");
replace(/if \(!bruto\) \{ n = rpArmaduraDano\(n, this\.armadura \|\| 0, atributos\.nivel,this\); registrarCombate\(\); \}/,()=> "let rpDetalhe=bruto?lerDanoVisual(ataque?.rpVisual,n):null; if (!bruto) { rpDetalhe=rpArmaduraDano(n,this.armadura||0,atributos.nivel,this); n=rpDetalhe.total; registrarCombate(); }","calculo final unico");
replace(/this\.vida -= n; if\(!bruto\)\{const tipo=rpTipoAtual\(\);if\(!cabeca\)cor=COR_DANO\[tipo\]\|\|cor;if\(tipo==='Fire'&&rpTipo==='Fire'&&!semTranco&&typeof origem!=='undefined'&&origem==='habilidade'\)rpQueimar\(this,n\);\}/,()=> "this.vida -= n; if(!bruto){const tipo=rpTipoAtual();if(tipo==='Fire'&&rpTipo==='Fire'&&!semTranco&&(ataque?.origem||'habilidade')==='habilidade')rpQueimar(this,n);}","queima usa origem real, cor do dano normal independente");
replace(/if \(!mudo \|\| this\.vida <= 0\) pop\(cabeca \? n \+ '!' : String\(n\), this\.g\.position, cor \|\| \(cabeca \? '#ffcf4a' : fogo2 \? '#ff9a3a' : '#fff4d6'\), cabeca \|\| fogo2\);/,()=> "if (!mudo || this.vida <= 0) rpPopDano(n,this.g.position,cabeca,fogo2,cor,rpDetalhe);","numeros flutuantes");
replace(/ONLINE\.dano\.push\(\[this\.id, n, \(cabeca \? 1 : 0\) \| \(fogo2 \? 2 : 0\) \| \(mudo \? 4 : 0\) \| \(semTranco \? 8 : 0\), cor \|\| ''\]\);/,()=> "ONLINE.dano.push([this.id,n,(cabeca?1:0)|(fogo2?2:0)|(mudo?4:0)|(semTranco?8:0),cor||'',rpDetalhe?[rpDetalhe.base,rpDetalhe.bonus,rpDetalhe.tipo]:null]);","sincronizar bonus sem aplicar dano outra vez");
replace(/for \(const \[id, n, f, cor\] of m\.l \|\| \[\]\) achar\(id\)\?\.dano\(n, !!\(f & 1\), !!\(f & 2\), cor \|\| undefined, !!\(f & 4\), true, !!\(f & 8\)\);/,()=> "for (const [id,n,f,cor,visual] of m.l||[]) achar(id)?.dano(n,!!(f&1),!!(f&2),cor||undefined,!!(f&4),true,!!(f&8),{rpVisual:visual});","replay dos numeros no anfitriao");
const popCode="function rpPopDano(n,p,critico,forte,cor,d){\n"+
"  if(semTela||document.hidden)return;\n"+
"  if(!d){pop(critico?n+'!':String(n),p,cor||(critico?'#ffcf4a':forte?'#ff9a3a':'#fff4d6'),critico||forte);return;}\n"+
"  const el=document.createElement('span');el.className='rp-damage-pair';if(critico||forte)el.style.fontSize='25px';\n"+
"  const normal=document.createElement('b');normal.style.color=critico?'#ffdf77':'#fff5dc';normal.textContent=String(d.base)+(critico?'!':'');el.appendChild(normal);\n"+
"  const elemental=document.createElement('b');elemental.className='rp-damage-bonus';elemental.style.color=CORES_BONUS[d.tipo];elemental.style.textShadow='0 1px 2px #000,0 0 5px #000,0 0 7px '+CORES_BONUS[d.tipo];\n"+
"  if(d.bonus!==0)elemental.append(document.createTextNode((d.bonus>0?'+':'\\u2212')+Math.abs(d.bonus)));\n"+
"  const label=document.createElement('b');label.className='rp-damage-label';label.textContent=d.tipo;elemental.appendChild(label);el.appendChild(elemental);\n"+
"  popEl.appendChild(el);pops.push({el,p:p.clone().add(new THREE.Vector3(0,1.9,0)),t:0});\n"+
"}\n";
once("let msgT = 0;",popCode+"let msgT = 0;","renderizador de dano");
const tooltip=[
"let rpTipTarget=null,rpTipEl=null,rpTipLast=0;",
"function rpSkillTarget(node){return node?.closest?.('#habs .hab[data-i]')||null;}",
"function rpSkillTipHide(){if(rpTipTarget&&rpTipTarget.getAttribute('aria-describedby')==='rpSkillTooltip')rpTipTarget.removeAttribute('aria-describedby');rpTipTarget=null;if(rpTipEl)rpTipEl.hidden=true;}",
"function rpSkillTipShow(b){if(!b||!heroi)return;rpTipTarget=b;rpTipLast=0;b.removeAttribute('title');b.setAttribute('aria-describedby','rpSkillTooltip');rpSkillTipUpdate(true);}",
"function rpSkillTipUpdate(force=false){",
"  if(!rpTipTarget)return;if(!rpTipTarget.isConnected||!heroi||document.hidden||rpTipTarget.dataset.h!==heroi.nome||rpTipTarget.getClientRects().length===0){rpSkillTipHide();return;}",
"  const now=performance.now();if(!force&&now-rpTipLast<180)return;rpTipLast=now;",
"  const n=heroi.nome,i=Number(rpTipTarget.dataset.i),h=HAB[n]?.[i];if(!h){rpSkillTipHide();return;}",
"  const tipo=TIPOS_HABILIDADES[n]?.[i]||(n==='Mago'&&i===2?'Fire':n==='Ninja'&&i===2?'Poison':null);",
"  const desc=n==='Cowboy'&&i===0?'Dispara uma bala. A sexta bala acerta a cabeça.':DESC[n][i];",
"  const dados=dadosTooltip({nome:h.nome,tecla:h.tecla,descricao:desc,tipo,custo:CUSTO[n][i],recarga:h.cd*(1-EST.recarga/100),alcance:ALCANCE[n].habilidades[i],nivel:DESBLOQUEIO[i],liberada:liberada(i,n),restante:Math.max(0,pronto[n][i]-T)});",
"  if(!rpTipEl){rpTipEl=document.createElement('aside');rpTipEl.id='rpSkillTooltip';rpTipEl.setAttribute('role','tooltip');document.body.appendChild(rpTipEl);}",
"  const add=(parent,tag,cls,txt)=>{const e=document.createElement(tag);e.className=cls;e.textContent=txt;parent.appendChild(e);return e;};",
"  rpTipEl.replaceChildren();const title=add(rpTipEl,'div','rp-tip-title','');add(title,'span','rp-tip-key',dados.tecla);add(title,'span','',dados.nome);",
"  const type=add(rpTipEl,'div','rp-tip-type',tipo?tipo+' · '+dados.nomeTipo:dados.nomeTipo);type.style.color=dados.cor;",
"  add(rpTipEl,'p','rp-tip-desc',dados.descricao);",
"  const stats=add(rpTipEl,'div','rp-tip-stats','');for(const [k,v] of [['Mana',dados.custo],['Recarga',dados.recarga],['Alcance',dados.alcance],['Nível',String(DESBLOQUEIO[i])]]){const box=add(stats,'div','rp-tip-stat',k);add(box,'b','',v);}",
"  if(!liberada(i,n))add(rpTipEl,'div','rp-tip-lock',dados.nivel);if(dados.restante)add(rpTipEl,'div','rp-tip-remaining',dados.restante);",
"  rpTipEl.hidden=false;const r=rpTipTarget.getBoundingClientRect(),w=rpTipEl.offsetWidth,ht=rpTipEl.offsetHeight;let left=Math.min(innerWidth-w-10,Math.max(10,r.left+r.width/2-w/2)),top=r.top-ht-10;if(top<10)top=Math.min(innerHeight-ht-10,r.bottom+10);rpTipEl.style.left=Math.max(10,left)+'px';rpTipEl.style.top=Math.max(10,top)+'px';",
"}",
"document.addEventListener('pointerover',e=>{if(e.pointerType==='touch')return;const b=rpSkillTarget(e.target);if(b&&b!==rpTipTarget)rpSkillTipShow(b);});",
"document.addEventListener('pointerout',e=>{const b=rpSkillTarget(e.target);if(b===rpTipTarget&&rpSkillTarget(e.relatedTarget)!==b)rpSkillTipHide();});",
"document.addEventListener('focusin',e=>{const b=rpSkillTarget(e.target);if(b)rpSkillTipShow(b);});",
"document.addEventListener('focusout',e=>{if(rpSkillTarget(e.target)===rpTipTarget)rpSkillTipHide();});",
"document.addEventListener('visibilitychange',()=>{if(document.hidden)rpSkillTipHide();});window.addEventListener('blur',rpSkillTipHide);",
"window.addEventListener('resize',()=>rpSkillTipUpdate(true));",
"function hudHabs() { rpSkillTipUpdate();"
].join('\n');
once("function hudHabs() {",tooltip,"tooltip das 28 habilidades");
replace(/el\.title = HAB\[n\]\[i\]\.nome[^;\n]*;(?: if\(TIPOS_HABILIDADES\[n\]\?\.\[i\]\) el\.title\+=' · '\+TIPOS_HABILIDADES\[n\]\[i\];)?/,()=> "el.removeAttribute('title');","evitar tooltip nativo duplicado");
fs.writeFileSync(f,s);fs.appendFileSync('src/estilo.css',fs.readFileSync('src/combate/feedback-dano.css','utf8'));
console.log('FEEDBACK: tooltip 28 magias; cores separadas; dano total unico; pacote de dupla compativel');
