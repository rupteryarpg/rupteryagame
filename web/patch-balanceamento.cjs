
const fs=require('node:fs'),f='src/main.js';let s=fs.readFileSync(f,'utf8');
function once(a,b,label){if(s.split(a).length!==2)throw Error(label+': ancora nao unica '+a.slice(0,140));s=s.replace(a,()=>b)}
function rx(re,fn,label){let n=0;s=s.replace(re,(...a)=>{n++;return fn(...a)});if(n!==1)throw Error(label+': '+n)}
function edit(p,fn){const t=fs.readFileSync(p,'utf8'),n=fn(t);if(n===t)throw Error('Sem alteracao '+p);fs.writeFileSync(p,n)}
s="import {ESPECIAIS,podeEspecial,dentroArea,iniciarFerida,passoFerida,criarMedidor,recompensavel} from './combate/balanceamento.js';\nimport './combate/balanceamento.css';\nconst rpMedidor=criarMedidor();\n"+s;
// Include the skeleton model when loading the catacombs, without adding a new natural spawn.
rx(/const kitsDe = id => \[\.\.\.MAPAS\[id\]\.kits,.*?\.\.\.MAPAS\[id\]\.inimigos\];/,a=>a.replace('...MAPAS[id].inimigos]','...MAPAS[id].inimigos,...(id==="catacumba"?["Esqueleto"]:[])]'),'modelo do invocado');
once("  morrer() {\n    if(this.morto)return;\n    this.morto = true;","  morrer() {\n    if(this.morto)return;\n    rpLimparEspecial(this);\n    if(!recompensavel(this)){this.morto=true;this.tm=0;this.anim.tocar('Die',.08);this.barra.remove();return;}\n    rpMed('abates',1);\n    this.morto = true;","morte sem premios da invocacao");
once("  update(dtReal) {\n    const dt = dtReal * lento,","  update(dtReal) {\n    if(this.rpInvocador&&(this.rpInvocador.morto||this.rpInvocador.sumir||T>=this.rpExpira)){rpLimparEspecial(this);this.barra.remove();return true;}\n    if(this.morto||this.sumir||this.retornando||this.atordoadoAte>T)rpLimparEspecial(this);\n    const dt = dtReal * lento,","limpeza especial");
once("    if (this.at) {\n      const a = this.at, ult =","    if(!this.boneco&&rpPassoEspecial(this,alvo,d)){this.g.rotation.y=this.rot;resolver(this.g.position,I.raio);return false;}\n    if (this.at) {\n      const a = this.at, ult =","maquina de estados especial");
once("    if (this.T.bruto) seg *= .6;","    rpLimparEspecial(this);\n    if (this.T.bruto) seg *= .6;","interrupcao por atordoamento");
once("function limparEsqueletos() {","function limparEsqueletos() {\n  H.rpFeridas={};H.rpAtordoadoAte=0;for(const e of esqs)rpLimparEspecial(e);","limpeza mapa");
once("function reviver() {\n  if (H.vivo) return;","function reviver() {\n  if (H.vivo) return;\n  H.rpFeridas={};H.rpAtordoadoAte=0;","limpeza revive");
once("function usar(i) {\n  if (!heroi || !H.vivo) return;","function usar(i) {\n  if (!heroi || !H.vivo || (H.rpAtordoadoAte||0)>T) return;","stun bloqueia habilidade");
once("function iniciarBasico(alvo) {","function iniciarBasico(alvo) {\n  if((H.rpAtordoadoAte||0)>T)return false;","stun bloqueia basico");
once("const preso = (cow && C.acao > T)","const preso = (H.rpAtordoadoAte||0)>T || (cow && C.acao > T)","stun bloqueia movimento");
once("  T += dt;\n","  T += dt;\n  rpAtualizarFeridas();if(H.vivo)rpMed('tempo',Math.min(.25,dt));\n","clock efeitos e metrica");
once("  pocaoAuto(vivos.length > 0);\n  const fixo","  pocaoAuto(vivos.length > 0);\n  const especial=rpDesvioEspecial(vivos);if(especial)return especial;\n  const fixo","esquiva do idle");
once("function ganharXP(x, onde) {","function ganharXP(x, onde) {\n  if(onde)rpMed('xp',x);","XP real");
once("this.vida -= n;","rpMed('dano',Math.min(Math.max(0,this.vida),n));this.vida -= n;","dano efetivo");
once("H.vida = Math.max(0, H.vida - n);","rpMed('recebido',Math.min(H.vida,n));H.vida = Math.max(0, H.vida - n);","dano recebido");
once("if (H.vida <= 0) { perderXPNaMorte();","if (H.vida <= 0) { rpMed('mortes',1);H.rpFeridas={};H.rpAtordoadoAte=0;perderXPNaMorte();","mortes");
once("SAVE.ouro += Math.floor(ouro) + (Math.random() < ouro % 1 ? 1 : 0);","const ganho=Math.floor(ouro)+(Math.random()<ouro%1?1:0);SAVE.ouro+=ganho;rpMed('ouro',ganho);","ouro real");
once("const v = preco(id) * n;\n  SAVE.ouro += v;","const v = preco(id) * n;\n  rpMed('vendas',v);SAVE.ouro += v;","vendas");
once("SAVE.ouro -= custo; SAVE.durabilidade[id] = 100;","rpMed('reparos',custo);SAVE.ouro -= custo; SAVE.durabilidade[id] = 100;","reparos");
once("if (--s.n <= 0) SAVE.mochila[i] = null;\n  salvar(); marcarInv(); return true;","if(s.id==='pocao_vida'||s.id==='pocao_mana'){rpMed(s.id==='pocao_vida'?'poVida':'poMana',1);rpMed('custoPocoes',preco(s.id)*2);}\n  if (--s.n <= 0) SAVE.mochila[i] = null;\n  salvar(); marcarInv(); return true;","consumo real de potions");
once("bestiario:()=>renderBestiario(SAVE.stats.tipos,ic,afinidadesMonstro)","bestiario:()=>renderBestiario(SAVE.stats.tipos,ic,afinidadesMonstro),metricas:rpRenderMedidor","aba metricas");
once("$('#abas').addEventListener('click', e => {","{const b=document.createElement('button');b.type='button';b.dataset.aba='metricas';b.setAttribute('role','tab');b.textContent='Desempenho';$('#abas').appendChild(b);}\n$('#invCorpo').addEventListener('click',e=>{if(e.target.id==='rpResetMedidor'){rpMedidor.limpar();renderInv();}});\n$('#abas').addEventListener('click', e => {","tab desempenho");
once("function acertarHeroi(alvo, e, n = e.danoAtaque ?? e.T.dano) {",fs.readFileSync('rp-monstros-runtime.txt','utf8')+"\nfunction acertarHeroi(alvo, e, n = e.danoAtaque ?? e.T.dano) {","runtime");
fs.writeFileSync(f,s);
edit('src/combate/atributos.js',t=>{
 const ajustes={Mago:.72,Cowboy:.72,Monge:.84,Guerreiro:.95,Arqueira:.72,Druida:.70,Ninja:.70};
 for(const [classe,valor] of Object.entries(ajustes)){
  const re=new RegExp('(\\b'+classe+':\\s*\\{[^}]*?coefBasico:)\\s*[\\d.]+');
  if(!re.test(t))throw Error('coef ausente '+classe);t=t.replace(re,(_,a)=>a+valor);
 }
 return t;
});
edit('src/combate/tipos-dano.js',t=>{
 t="import {desafioNivel} from './balanceamento.js';\n"+t;
 const re=/export function fatorDesafio\([^)]*\)\s*\{[\s\S]*?\}/;
 if(!re.test(t))throw Error('fatorDesafio ausente');
 return t.replace(re,"export function fatorDesafio(atacante,alvo){return desafioNivel(atacante,alvo);}");
});
edit('src/bestiario-ui.js',t=>{
 t="import {ESPECIAIS} from './combate/balanceamento.js';\n"+t;
 return t.replace("e.desc+'</p>'","e.desc+'</p><p>Especial: <b>'+ESPECIAIS[e.tipo].nome+'</b></p>'");
});
console.log('BALANCEAMENTO: 7 habilidades de monstros; metricas Manual/Idle; ajustes basicos; invocacoes sem XP/loot; lab solo.');
