// Monta servidor/dungeons-tres.sql: as três dungeons e os 12 monstros do dono, copiados de dungeon.json, quests.json e catalogo.sql.
// Uso: npm run build && npm run catalogo && node servidor/gerar-dungeons-tres.cjs · servidor/teste/dungeons-tres.cjs confere que o arquivo está igual.
'use strict'
const fs=require('node:fs'),path=require('node:path'),ler=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
const D=JSON.parse(ler('../dungeon.json')),Q=require('./gerar-quests.cjs').regras(),P='rp_pixel_private.'
const IDS=[...new Set(Object.values(D.mapas).flatMap(m=>[...m.especies.flat(),m.premier]))].sort()
const bloco=t=>ler('catalogo.sql').split('insert into '+P+t+'(')[1].split(';\n')[0].split('\n')
function linhas(t,chave,resto){
 const l=bloco(t),v=l.slice(1).filter(x=>IDS.some(id=>x.startsWith("('"+id+"',"))).map(x=>'  '+x.replace(/,$/,''))
 return 'insert into '+P+t+'('+l[0]+'\n'+v.join(',\n')+'\n  on conflict('+chave+') do update set '+resto.map(c=>c+'=excluded.'+c).join(',')+';\n'
}
// Só os passos de quest que apontam para uma dungeon.
const passos=Object.entries(Q.lista).flatMap(([id,q])=>q.passos.flatMap((p,n)=>p.t==='dungeon'?[[id,n,p.premier]]:[]))
// O trecho de quest_contar que diz em que mapa a dungeon vale. rupturas-mundos.sql troca outros trechos da mesma função: aqui só este muda.
const ANTES=`d.mapa=(s->>'dungeon')::int and`,DEPOIS=`(d.mapa=(s->>'dungeon')::int or d.mapa in(select m.k::int from ${P}cat_config c,jsonb_each(c.valor->'mapas') m(k,v) where c.chave='dungeons' and m.v->>'premier'=s->>'premier')) /* dungeons-tres */ and`
const conta=(nome,de,para)=>`do $migration$
declare f text:=pg_get_functiondef('${P}quest_contar(uuid,text,jsonb)'::regprocedure);
begin
  if position($t$${para}$t$ in f)>0 then return; end if;
  if array_length(string_to_array(f,$t$${de}$t$),1) is distinct from 2 then raise exception '${nome}: quest_contar mudou'; end if;
  execute replace(f,$t$${de}$t$,$t$${para}$t$);
end $migration$;
`
const montar=()=>`-- As três dungeons do dono no lugar das cinco antigas (pedido dele, 26/12/2026): Campanário Partido (Morvane e Altheon), Enseada dos Afogados
-- (Nerethis) e A Praga de Nox (Bosque e Vorgath), com os 12 monstros dele. Gerado por servidor/gerar-dungeons-tres.cjs. Não edite à mão.
-- Aplique por último, depois de dev-nivel-livre.sql, junto com o site novo: o site antigo não conhece estes monstros. Volta: desfazer-dungeons-tres.sql.
--  1. cat_criaturas e cat_espolio: os 12 novos. O nível daqui é só o da ficha: na dungeon cada herói enfrenta todos no próprio nível, como antes;
--  2. cat_config 'dungeons', só o campo mapas. Horário, chance, vagas, graus, baú, saque e a visita dos sete mundos das rupturas não mudam;
--  3. cat_config 'quests': o Premier que as quests q030 e q040 pedem. O passo já cumprido continua cumprido;
--  4. quest_contar: a dungeon da quest vale em qualquer entrada dela. O Campanário abre em Altheon e em Morvane, com o mesmo chefe.
--     Rode este arquivo outra vez sempre que quests.sql e rupturas-mundos.sql rodarem, porque quests.sql refaz essa função.
-- Nenhuma conta, personagem ou item é alterado, e nenhum item é criado. Rodar de novo não muda nada. As dungeons já abertas ficam com os monstros
-- antigos até fechar (30 min): melhor aplicar sem ninguém dentro (select count(*) from ${P}dungeons where mapa<100 and fecha>now()).
${linhas('cat_criaturas','id',['nivel','xp','ouro','chefe','unidades','vida','def','mdef','resist','eco'])}${linhas('cat_espolio','criatura,item',['chance'])}update ${P}cat_config set valor=valor||$cfg$${JSON.stringify({mapas:D.mapas})}$cfg$::jsonb where chave='dungeons';
${passos.map(([id,n,p])=>`update ${P}cat_config set valor=jsonb_set(valor,'{lista,${id},passos,${n},premier}','"${p}"') where chave='quests';\n`).join('')}${conta('dungeons-tres',ANTES,DEPOIS)}`
if(require.main===module){fs.writeFileSync(path.join(__dirname,'dungeons-tres.sql'),montar());console.log('dungeons-tres.sql:',Object.keys(D.mapas).length,'mapas,',IDS.length,'criaturas, quests',passos.map(p=>p[0]).join(' e '))}
module.exports={montar,IDS,passos,volta:()=>conta('desfazer-dungeons-tres',DEPOIS,ANTES)}
