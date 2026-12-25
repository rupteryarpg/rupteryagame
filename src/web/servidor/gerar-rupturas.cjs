// Monta servidor/rupturas.sql e servidor/desfazer-rupturas.sql: as regras de rupturas.json, o Ovo de T-Rex de pets.json, as criaturas de
// catalogo.sql (rode npm run catalogo antes) e as trocas nas funções que já existem. Uso: node servidor/gerar-rupturas.cjs
// servidor/teste/rupturas.cjs confere que os arquivos estão iguais ao que sai daqui.
'use strict'
const fs=require('node:fs'),path=require('node:path'),aqui=f=>path.join(__dirname,f),G=JSON.parse(fs.readFileSync(aqui('../rupturas.json'),'utf8')),PETS=JSON.parse(fs.readFileSync(aqui('../pets.json'),'utf8'))
const P='rp_pixel_private.',IDS=Object.keys(G.bichos).sort(),PET='trex'
// O servidor não precisa de nome, cena nem aviso.
function regras(){const {nome,tema,cenas,faixas,avisos,golpes,...r}=G;return {...r,hordas:G.hordas.map(({andar,bichos})=>({andar,bichos}))}}
const PULA=JSON.stringify
function linhas(tabela){const cat=fs.readFileSync(aqui('catalogo.sql'),'utf8'),bloco=cat.slice(cat.indexOf('insert into '+P+tabela+'(')).split(';\n')[0].split('\n');return bloco.slice(1).filter(x=>IDS.some(id=>x.startsWith("('"+id+"',"))).map(x=>'  '+x.replace(/,$/,''))}
function catalogo(){
 const L=PETS.pets[PET],colunas=['nivel','xp','ouro','chefe','unidades','vida','def','mdef','resist','eco']
 return `-- Criaturas do vale (as mesmas de catalogo.sql) e o que elas soltam. O nível do catálogo é só ficha: na ruptura vale o de cada herói.
insert into ${P}cat_criaturas(id,${colunas}) values
${linhas('cat_criaturas').join(',\n')}
  on conflict(id) do update set ${colunas.map(c=>c+'=excluded.'+c).join(',')};
insert into ${P}cat_espolio(criatura,item,chance) values
${linhas('cat_espolio').join(',\n')}
  on conflict(criatura,item) do update set chance=excluded.chance;
-- Ovo de T-Rex: o item que vira o pet (igual a pets.json). \`quedas\` diz a chance: 1 em 33,3333 = 3%. \`sangra\`: chance, em %, de cada golpe sangrar.
update ${P}cat_config set valor=jsonb_set(valor,'{pets,${PET}}',$cfg$${PULA(L)}$cfg$::jsonb) where chave='pets';
insert into ${P}cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos)
  select 'pet-${PET}','pet-${PET}',i.slot,i.nivel,i.classes,i.maos,i.kit,i.premium,i.eco,i.eco_de,i.fonte,i.chance,${L.rank},i.grupo,i.loja,i.preco,${PETS.venda[L.rank]},i.forja,i.forja_custo,i.mana,i.atributos from ${P}cat_itens i where i.id='pet-gosma'
  on conflict(id) do update set raridade=excluded.raridade,venda=excluded.venda,nivel=excluded.nivel,classes=excluded.classes;
`}
// [função, trechos]. Cada trecho: [como está, como fica].
// Chefe tem 1,4 vez a vida da ficha, e os outros 1,25, como no resto do jogo (gerar-catalogo.cjs).
const mult=IDS.map(id=>{const b=G.bichos[id];return `('${id}',${+(b.vida*(id===G.chefe[1]?1.4/1.25:1)).toFixed(3)},${b.xp??1},${b.ouro??1})`}).join(',')
const TROCAS={
 jogo_command:[
  ["(select coalesce(jsonb_agg(v||jsonb_build_object('t',","(select coalesce(jsonb_agg(case when payload->'js' ? (v->>'id') then jsonb_strip_nulls(v-'{nick,outfit,class_id,level,team,cargo,guilda,pvp}'::text[]) else v end /* rupturas.sql: quem a tela já conhece vem sem nome e roupa */||jsonb_build_object('t',"],
  ["sangrou jsonb:='[]';\nbegin","sangrou jsonb:='[]'; rup boolean; ajudou int:=0; verd numeric; -- rupturas.sql\nbegin"],
  ["  elsif op in('join','leave','team','hit','respawn','dungeon') or ","  elsif op in('join','leave','team','hit','respawn','dungeon') or op='ruptura' and payload->>'acao' is distinct from 'estado' or "],
  ["        total:=round(m.vida*(array[1,1.6,2.2,3.4,5.5])[grau+1]);\n","        total:=round(m.vida*(array[1,1.6,2.2,3.4,5.5])[grau+1]);\n        rup:=mob.i between 20000 and 21199 and mob.cooldown<86400;if rup then total:=round(total*mob.cooldown/100); end if; -- ruptura: a vida acompanha quantos estão nela\n"],
  ["        if aceito>0 and random()*100<coalesce((f->>'sangra')::numeric,0) then\n","        verd:=rp_pixel_private.pet_sangra(f,m,aceito);\n        if verd>0 then st:=rp_pixel_private.sangrar_poe(st,mob.i::text,mob.generation::text,verd,agora);sangrou:=sangrou||jsonb_build_array(jsonb_build_array(mob.i,0,mob.generation)); end if;\n        if aceito>0 and random()*100<coalesce((f->>'sangra')::numeric,0) then\n"],
  ["        if golpe<=0 then continue; end if;\n        if coalesce(mob.hp,mob.maxhp)>golpe then\n","        if golpe<=0 then continue; end if;\n        if rup and mob.i%100=75 then ajudou:=ajudou+least(golpe,coalesce(mob.hp,mob.maxhp)); end if;\n        if coalesce(mob.hp,mob.maxhp)>golpe then\n"],
  ["            where (pl.user_id=me or pl.user_id in (select","            where not(rup and mob.i%100=75) and (pl.user_id=me or rup or pl.user_id in (select"],
  ["select pl.user_id,pl.class_id,mob.i,mob.generation+1,cardinality(quem),t,","select pl.user_id,pl.class_id,mob.i,mob.generation+1,case when rup then 1 else cardinality(quem) end,t,"],
  ["    -- 2. Presença, posição e criaturas continuam na função original","    if ajudou>0 then update rp_pixel_private.dungeon_visitas w set ajuda=w.ajuda+ajudou from rp_pixel_private.dungeons z where z.vaga=floor(a.y/2048)::int-21 and w.corrida=z.corrida and w.user_id=me and w.heroi=ch; end if;\n    if a.y>=43008 then perform rp_pixel_private.ruptura_tica(floor(a.y/2048)::int-21,t); end if;\n    -- 2. Presença, posição e criaturas continuam na função original"],
  ["        if random()*100<coalesce((f->>'sangra')::numeric,0) then st:=rp_pixel_private.sangrar_poe(st,'eco',","        verd:=rp_pixel_private.pet_sangra(f,m,aceito)*(1+coalesce((f->>'elite')::numeric,0)/100);\n        if verd>0 then st:=rp_pixel_private.sangrar_poe(st,'eco',vivo->>'id',verd,agora);sangrou:=sangrou||'[[\"eco\",0]]'::jsonb; end if;\n        if random()*100<coalesce((f->>'sangra')::numeric,0) then st:=rp_pixel_private.sangrar_poe(st,'eco',"],
  ["        if random()*100<coalesce((f->>'sangra')::numeric,0) then st:=rp_pixel_private.sangrar_poe(st,'sala',","        verd:=rp_pixel_private.pet_sangra(f,m,aceito)*(1+coalesce((f->>'elite')::numeric,0)/100);\n        if verd>0 then st:=rp_pixel_private.sangrar_poe(st,'sala',payload->>'run',verd,agora);sangrou:=sangrou||'[[\"sala\",0]]'::jsonb; end if;\n        if random()*100<coalesce((f->>'sangra')::numeric,0) then st:=rp_pixel_private.sangrar_poe(st,'sala',"],
  ["  if op='dungeon' then\n","  if op='ruptura' then\n    res:=rp_pixel_private.ruptura_command(me,ch,(c->>'level')::int,payload);\n    if res ? 'pagar' then\n      select p.c,p.st,p.premio into c,st,premio from rp_pixel_private.premiar(c,st,ch,f,'d_rex',-1,0,1,false,'sala',(res->>'pagar')::int) p;\n      premios:=jsonb_build_array(premio||jsonb_build_object('i','ruptura'));missoes:=rp_pixel_private.quest_contar(me,ch,premios);st:=rp_pixel_private.somar_ganho(st,c0,c);\n      perform rp_pixel_private.anotar(me,ch,'ruptura',(c0->>'gold')::bigint,(c->>'gold')::bigint,premio);\n      f:=rp_pixel_private.fazer_ficha(me,ch,c);\n      update rp_pixel_private.world_accounts set data=jsonb_set(data,array['characters',ch],c),rev=rev+1,saved_at=t where user_id=me returning * into conta;\n      update rp_pixel_private.combate set ficha=f,ficha_ate=(f->>'ate')::timestamptz,estado=st where user_id=me;\n      res:=(res-'pagar')||jsonb_build_object('premios',premios,'mp',st->'mp','rev',conta.rev,'heroi',conta.data->'characters'->ch,'ficha',f)||case when missoes is null then '{}' else jsonb_build_object('quests',missoes) end;\n    end if;\n    return res;\n  end if;\n  if op='dungeon' then\n"]],
 world_command:[
  ["     abs(hx*32+16-a.x)<1024 and abs(hy*32+16-a.y)<860","     abs(hx*32+16-a.x)<case when kind like 'd\\_%' then 2048 else 1024 end /* rupturas.sql: no vale, o andar inteiro */ and abs(hy*32+16-a.y)<860"],
  ["           and (q.andar is null or not exists(select from rp_pixel_private.olimpo_spawns s where","           and (q.andar is null or rp_pixel_private.ruptura_passa(floor(a.y/2048)::int-21,q.andar) /* rupturas.sql */ and not exists(select from rp_pixel_private.olimpo_spawns s where"],
  ["   if floor(a.y/2048)<>floor(b.y/2048) or rp_pixel_private.olimpo_safe(a.x,a.y)","   if floor(a.y/2048)<>floor(b.y/2048) or a.y>=43008 /* andares reservados: sem PvP */ or rp_pixel_private.olimpo_safe(a.x,a.y)"]],
 premiar:[
  ["  if modo='caca' and nivel_eco is not null then m:=","  if (modo='caca' or criatura='d_rex') /* rupturas.sql */ and nivel_eco is not null then m:="]],
 dungeon_estado:[
  ["return jsonb_build_object('dg',jsonb_build_object('nv',","return jsonb_build_object('dg',rp_pixel_private.ruptura_resumo(d,v) /* rupturas.sql */||jsonb_build_object('nv',"]],
 dungeon_nivel:[
  ["  select w.nivel+(c.valor->'degraus'->>case when p_i%100=75 then 4 else (p_i%100)/25 end)::int\n","  select w.nivel+case when d.evento is null then (c.valor->'degraus'->>case when p_i%100=75 then 4 else (p_i%100)/25 end)::int else 0 end -- rupturas.sql: no nível do herói\n"],
  [" and d.mapa<100"," and (d.mapa<100 or d.evento is not null)"]],
 bicho_no_nivel:[
  ["  return m;\n",`  if m.id like 'd\\_%' then -- rupturas.sql: cada bicho do vale em múltiplos do monstro comum do nível\n    select round(m.vida*q.v),round(m.xp*q.x),round(m.ouro*q.o) into m.vida,m.xp,m.ouro from (values${mult}) q(id,v,x,o) where q.id=m.id;\n  end if;\n  return m;\n`]]
}
function trocas(volta){
 const d='$t$',L=Object.entries(TROCAS).map(([f,l])=>`     when '${f}' then array[\n`+l.map(([a,b])=>'      ['+(volta?[b,a]:[a,b]).map(x=>d+x+d).join(',')+']').join(',\n')+']').join('\n')
 return L+'\n'
}
const entre=(s,m,corpo)=>{const a='-- ['+m+']\n',b='-- [/'+m+']';if(s.split(a).length!==2||s.split(b).length!==2)throw Error('Marca '+m);return s.slice(0,s.indexOf(a)+a.length)+corpo+s.slice(s.indexOf(b))}
function montar(){
 let s=fs.readFileSync(aqui('rupturas.sql'),'utf8');s=s.replace(/values\('rupturas',\$cfg\$[\s\S]*?\$cfg\$/,()=>"values('rupturas',$cfg$"+JSON.stringify(regras())+'$cfg$');s=entre(entre(s,'catalogo',catalogo()),'trocas',trocas(false))
 let v=fs.readFileSync(aqui('desfazer-rupturas.sql'),'utf8');v=entre(v,'trocas',trocas(true))
 return {'rupturas.sql':s,'desfazer-rupturas.sql':v}
}
if(require.main===module){for(const [f,s] of Object.entries(montar()))fs.writeFileSync(aqui(f),s);console.log('rupturas.sql e desfazer-rupturas.sql: '+IDS.length+' criaturas, '+G.hordas.length+' hordas')}
module.exports={montar,regras,G,IDS}
