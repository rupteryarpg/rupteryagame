// Gera ajuste-sets-e-hunts.sql e a volta (27/12/2026): só os números que mudam no banco que já está no ar, numa migração pequena e sem apagar nada.
// Uso, depois de `npm run catalogo` e dos outros geradores: node servidor/gerar-ajuste.cjs [commit de antes=e8fcb45]
'use strict'
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process'),ler=f=>fs.readFileSync(path.join(__dirname,f),'utf8'),P='rp_pixel_private.'
const antes=f=>execFileSync('git',['show',(process.argv[2]||'e8fcb45')+':./'+f],{cwd:__dirname,encoding:'utf8',maxBuffer:1e8})
const MONSTROS=Object.keys(JSON.parse(ler('../hunts.json')).monstros),passivas=s=>s.match(/set valor='(\{.*\})' where chave='passivas'/)[1],calib=s=>JSON.parse(s.match(/values\('calibragem','(\{.*\})'\)/)[1])
const criaturas=s=>{const i=s.indexOf('insert into '+P+'cat_criaturas(');return s.slice(i,s.indexOf(';\n',i)).split(/,?\n/).filter(l=>MONSTROS.some(id=>l.startsWith(`('${id}',`))).map(l=>{const [,id,xp,ouro,un,vida]=l.match(/^\('(\w+)',\d+,(\d+),(\d+),\w+,(\d+),(\d+),/);return `('${id}',${xp},${ouro},${un},${vida})`})}
const NIVEL=['folgaAbaixo','abaixo'],C=calib(ler('hunts-party.sql'))
// Imune leva zero: antes, o golpe que chegava ao servidor valendo 0 ainda tirava o mínimo de 1 e podia abrir sangramento. Troca só estes trechos da função instalada.
const S=`if random()*100<coalesce((f->>'sangra')::numeric,0) then st:=rp_pixel_private.sangrar_poe(st,'sala'`,ZERO=[
 ["        if aceito>0 then select r.st,dano*r.mult into st,dano","        if aceito>0 and dano<=0 then continue; end if; /* imune leva zero */\n        if aceito>0 then select r.st,dano*r.mult into st,dano"],
 ["        select r.st,dano*r.mult into st,dano from rp_pixel_private.passiva_golpe(st,f,'eco'","        if dano<=0 then continue; end if; /* imune leva zero */\n        select r.st,dano*r.mult into st,dano from rp_pixel_private.passiva_golpe(st,f,'eco'"],
 [S,S.replace('if random','if total>0 and random')],
 ['dano:=dano+greatest(1,round(total));','dano:=dano+case when total>0 then greatest(1,round(total)) else 0 end;'],
 ['jsonb_build_object(g->>0,greatest(1,round(total)))','jsonb_build_object(g->>0,case when total>0 then greatest(1,round(total)) else 0 end)']]
const trechos=(L,ja)=>`do $zero$
declare src text:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure); v text[];
begin
 if position('/* imune leva zero */' in src)${ja}0 then return; end if;
 foreach v slice 1 in array array[${L.map(([a,b])=>`[$t$${a}$t$,$t$${b}$t$]`).join(',\n  ')}] loop
  if (length(src)-length(replace(src,v[1],'')))/length(v[1])<>1 then raise exception 'imune leva zero: jogo_command mudou: %',v[1]; end if;
  src:=replace(src,v[1],v[2]);
 end loop;
 execute src;
end $zero$;`
const monta=(fonte,titulo,cal,zero)=>`${titulo}
begin;
-- 1. Passiva dos itens: a tabela inteira (passivas.json).
update ${P}cat_config set valor='${passivas(fonte('set-completo.sql'))}' where chave='passivas';
-- 2. Os nove monstros do Cais, da Fundição e do Pomar (hunts.json): XP e vida. O dano deles é do jogo de cada um.
update ${P}cat_criaturas c set xp=v.xp,ouro=v.ouro,unidades=v.un,vida=v.vida from (values ${criaturas(fonte('catalogo.sql')).join(',')}) v(id,xp,ouro,un,vida) where c.id=v.id;
update ${P}olimpo_spawns s set maxhp=c.unidades,hp=least(s.hp,c.unidades) from ${P}cat_criaturas c where c.id=s.kind and s.kind in(${MONSTROS.map(x=>`'${x}'`).join(',')});
-- 3. calibragem: o golpe do monstro bem abaixo do herói pesa menos (nivel.abaixo) e quanto vale a imunidade de grupo. O resto do que está calibrado fica.
${cal}
${zero}
-- As fichas em uso são refeitas no próximo pedido de cada jogador.
update ${P}combate set ficha_ate=now() where ficha_ate is null or ficha_ate>now();
commit;
`
const novo=Object.fromEntries(NIVEL.map(k=>[k,C.nivel[k]]))
fs.writeFileSync(path.join(__dirname,'ajuste-sets-e-hunts.sql'),monta(ler,`-- Sets com até 15% de dano e hunts do 55 ao 67 na força do nível delas (27/12/2026). Pedido do dono: "25% de bonus de dano é mt coisa, deve dar ali no seu
-- auge 15% [...] também devemos ajustar as novas hunts do pomar, cais e fundição, elas estão mais fortes do que para o level que ela deveria ser".
-- Gerado por servidor/gerar-ajuste.cjs. Não edite à mão. Roda depois de set-completo.sql, hunts-novas.sql e hunts-party.sql. Nenhuma conta ou item muda.
-- Rodar de novo não muda nada. Volta: desfazer-ajuste-sets-e-hunts.sql.`,`update ${P}cat_config set valor=jsonb_set(valor||'{"imunidade":${C.imunidade}}','{nivel}',(valor->'nivel')||'${JSON.stringify(novo)}') where chave='calibragem';`,'-- 4. Imune leva zero: o mínimo de 1 de dano não vale para o golpe de um tipo a que o monstro é imune (regra do dono: "Imunidade 0%").\n'+trechos(ZERO,'>')))
fs.writeFileSync(path.join(__dirname,'desfazer-ajuste-sets-e-hunts.sql'),monta(antes,'-- Volta de ajuste-sets-e-hunts.sql: a tabela de passivas, os nove monstros e a calibragem de antes. Gerado por servidor/gerar-ajuste.cjs.',`update ${P}cat_config set valor=(valor-'imunidade')||jsonb_build_object('nivel',(valor->'nivel')-'folgaAbaixo'-'abaixo') where chave='calibragem';`,'-- 4. O texto de antes de jogo_command.\n'+trechos(ZERO.map(([a,b])=>[b,a]).reverse(),'=')))
// A escolha do dono: imunidade de grupo (Cais: físico; Fundição: magia) vira resistência, no servidor e na tela, sem publicar o site.
const H=JSON.parse(ler('../hunts.json')),T={fisico:['slash','pierce','blunt','physical'],magia:['magic','fire','ice','holy','dark','nature','poison']},grupos=g=>Object.entries(H.monstros).filter(([,m])=>m.imune.includes(g)).map(([id])=>`'${id}'`).join(',')
const troca=v=>['fisico','magia'].map(g=>`update ${P}cat_criaturas set resist=resist||'${JSON.stringify(Object.fromEntries(T[g].map(t=>[t,v])))}' where id in(${grupos(g)});`).join('\n')+`\nupdate ${P}cat_config set valor=valor||'{"imunidade":${v}}' where chave='calibragem';`
fs.writeFileSync(path.join(__dirname,'imunidade-vira-resistencia.sql'),`-- Cais (golpe físico) e Fundição (magia): a imunidade de grupo vira resistência, ${100-H.regra.resistencia}% do golpe passa. NÃO USAR: o dono decidiu em 27/12/2026 que imune é imune ("ONDE TEM IMUNIDADE É IMUNE E ACABOU").
-- Gerado por servidor/gerar-ajuste.cjs. Roda depois de ajuste-sets-e-hunts.sql. O jogo pega ao entrar de novo.
-- Volta (imunes outra vez):
${troca(H.regra.imunidade).split('\n').map(l=>'--   '+l).join('\n')}
begin;
${troca(H.regra.resistencia)}
commit;
`)
console.log('ajuste-sets-e-hunts.sql, a volta e imunidade-vira-resistencia.sql prontos')
