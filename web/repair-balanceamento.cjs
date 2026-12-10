
const fs=require('node:fs');
const patch='patch-balanceamento.cjs';let p=fs.readFileSync(patch,'utf8');
const original="function once(a,b,label){if(s.split(a).length!==2)throw Error(label+': ancora nao unica '+a.slice(0,140));s=s.replace(a,()=>b)}";
const replacement=String.raw`function once(a,b,label){
 let ini=0,fim=s.length;
 function escopo(inicio){
  ini=s.indexOf(inicio);if(ini<0)throw Error('Escopo ausente '+inicio+' '+label);
  fim=s.indexOf('\nfunction ',ini+1);if(fim<0)fim=s.length;
 }
 function entrada(inicio,extra){escopo(inicio);a=inicio;b=a+'\n'+extra;}
 if(label==='limpeza especial'){
   escopo('class Esq {');
   a='  update(dtReal) {';b=b.slice(0,b.lastIndexOf('\n    const dt = dtReal * lento,'));
 }
 if(label==='interrupcao por atordoamento'){
   escopo('class Esq {');a='  atordoar(seg) {';b=a+'\n    rpLimparEspecial(this);';
 }
 if(label==='clock efeitos e metrica')escopo('function atualizar(dt) {');
 if(label==='dano efetivo'||label==='maquina de estados especial'||label==='morte sem premios da invocacao')escopo('class Esq {');
 if(label==='stun bloqueia habilidade')entrada('function usar(i) {','  if(!heroi||!H.vivo||(H.rpAtordoadoAte||0)>T)return;');
 if(label==='stun bloqueia basico')entrada('function iniciarBasico(alvo) {','  if((H.rpAtordoadoAte||0)>T)return false;');
 if(label==='limpeza revive')entrada('function reviver() {','  if(!H.vivo){H.rpFeridas={};H.rpAtordoadoAte=0;}');
 if(label==='stun bloqueia movimento'){escopo('function atualizar(dt) {');a='const preso = ';b=a+'(H.rpAtordoadoAte||0)>T || ';}
 if(label==='esquiva do idle'){
   escopo('function pensarAuto() {');a='  const fixo = ';b="  const especial=rpDesvioEspecial(vivos);if(especial)return especial;\n"+a;
 }
 if(label==='XP real')entrada('function ganharXP(x, onde) {',"  if(onde)rpMed('xp',x);");
 if(label==='dano recebido'||label==='mortes')escopo('function ferir(');
 if(label==='ouro real')escopo('function soltarLoot(');
 if(label==='vendas')escopo('function vender(');
 if(label==='reparos')escopo('function repararItemSelecionado() {');
 if(label==='consumo real de potions')escopo('function usarDe(i) {');
 if(ini<0||fim<ini)throw Error('escopo invalido '+label);
 let parte=s.slice(ini,fim);
 if(parte.split(a).length!==2){
   if(label==='clock efeitos e metrica'){
      const m=parte.match(/^[ \t]*T\s*\+=\s*dt\s*;/m);
      if(m){a=m[0];b=a+"\n  rpAtualizarFeridas();if(H.vivo)rpMed('tempo',Math.min(.25,dt));";}
   }
   if(label==='mortes'){
      const m=parte.match(/if\s*\(H\.vida\s*<=\s*0\)\s*\{/);
      if(m){a=m[0];b=a+" rpMed('mortes',1);H.rpFeridas={};H.rpAtordoadoAte=0;";}
   }
   if(label==='vendas'){
      const m=parte.match(/SAVE\.ouro\s*\+=\s*v\s*;/);
      if(m){a=m[0];b="rpMed('vendas',v);"+a;}
   }
   if(label==='reparos'){
      const m=parte.match(/SAVE\.ouro\s*-=\s*custo\s*;/);
      if(m){a=m[0];b="rpMed('reparos',custo);"+a;}
   }
   if(label==='consumo real de potions'){
      const m=parte.match(/if\s*\(\s*--s\.n\s*<=\s*0\s*\)\s*SAVE\.mochila\[i\]\s*=\s*null\s*;/);
      if(m){a=m[0];b="if(s.id==='pocao_vida'||s.id==='pocao_mana'){rpMed(s.id==='pocao_vida'?'poVida':'poMana',1);rpMed('custoPocoes',preco(s.id)*2);}\n  "+a;}
   }
   if(label==='dano efetivo'){
     const m=parte.match(/this\.vida\s*-=\s*n\s*;/);
     if(m){a=m[0];b="rpMed('dano',Math.min(Math.max(0,this.vida),n));"+a;}
   }
 }
 if(parte.split(a).length!==2){
   const linhas=s.split('\n').filter(l=>l.includes(a.split('\n')[0].trim())).slice(0,8);
   console.log('REPAIR ANCHOR '+label+' '+JSON.stringify(linhas));
   console.log('REPAIR SCOPE '+label+' '+parte.slice(0,900).replace(/\n/g,' '));
   throw Error(label+': ancora nao unica '+a.slice(0,140));
 }
 s=s.slice(0,ini)+parte.replace(a,()=>b)+s.slice(fim);
 console.log('BALANCE OK '+label);
}`;
if(!p.includes(original))throw Error('versao inesperada do patch');
p=p.replace(original,()=>replacement);
fs.writeFileSync(patch,p);
const rt='rp-monstros-runtime.txt';let t=fs.readFileSync(rt,'utf8');
t=t.replace("FX.circulo(p,1,'necro',1,.8,1,'profano')","FX.circulo(p,1,'arcano',1,.8,1)");
t=t.replace("FX.onda(p,a.raio*1.5,'terra',.35);poeiraEm(p,12,.6);","FX.onda(p,a.raio*1.5,'raiva',.35);poeiraEm(p,12);");
fs.writeFileSync(rt,t);
console.log('REPAIR: integracao por escopo, queimadura e atordoamento preservados.');
