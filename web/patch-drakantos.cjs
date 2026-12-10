// Drakantos-like combat preview, isolated from GitHub and production.
const fs=require('node:fs');const p='src/main.js';let s=fs.readFileSync(p,'utf8');
function fix(n,r,v){let k=0;s=s.replace(r,()=>{k++;return v});if(k!==1)throw Error(n+': expected 1 match, got '+k);console.log('[Drakantos Preview] '+n+' OK');}
fix('short basic windup',/preparo = Math\.max\(\.07,\s*b\.preparo \* intervalo\)/,"preparo = Math.min(n === 'Arqueira' || n === 'Cowboy' ? .30 : n === 'Mago' || n === 'Druida' ? .36 : .33, Math.max(.07, b.preparo * intervalo))");
fix('manual movement overrides AUTO',/function ordemMover\(p, marca = true\)\s*\{\s*cancelarBasico\(\);/,"function ordemMover(p, marca = true) { if (marca && AUTO.on) alternarAuto(false); cancelarBasico();");
fix('manual attack overrides AUTO',/function ordemAtacar\(e, marca = true\)\s*\{\s*if \(!podeAtacar\(e\)\) return;/,"function ordemAtacar(e, marca = true) { if (!podeAtacar(e)) return; if (marca && AUTO.on) alternarAuto(false);");
fix('attack-move overrides AUTO',/function ordemAtacarMover\(p\)\s*\{\s*let m = null,/,"function ordemAtacarMover(p) { if (AUTO.on) alternarAuto(false); let m = null,");
fix('stop disables AUTO',/function pararTudo\(\)\s*\{\s*limparOrdem\(\);\s*cancelarBasico\(\);\s*CURSOR\.dir = false;\s*\}/,"function pararTudo() { if (AUTO.on) alternarAuto(false); limparOrdem(); cancelarBasico(); CURSOR.dir = false; }");
fix('no unwanted idle basic attack',/if \(!ORDEM\.tipo\)\s*\{\s*if \(AA\.fase !== 'preparo'\) ataqueBasico\(\);\s*return null;\s*\}/,"if (!ORDEM.tipo) { if (AUTO.on && AA.fase !== 'preparo') ataqueBasico(); return null; }");
fix('enemy melee reach matches warning',/else if \(alvo && d < I\.alcance \+ \.5/,"else if (alvo && d <= I.alcance + .35");
fix('enemy melee angle matches warning',/I\.leque \* Math\.PI \/ 360 \+ \.2/,"I.leque * Math.PI / 360");
fix('enemy facing locks early',/a\.t < a\.golpes\[0\] \* \.55/,"a.t < a.golpes[0] * .30");
if(!s.includes("AUTO.on && AA.fase !== 'preparo'")||!s.includes("d <= I.alcance + .35"))throw Error('Preview final verification failed');
fs.writeFileSync(p,s);console.log('[Drakantos Preview] All nine adjustments applied');