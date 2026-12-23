-- Mapas antigos, vistos de cima, fora do banco (23/12/2026). Eles já saíram do jogo; aqui saem as vagas de monstro que só eles usavam
-- e o cadastro dessas áreas vira andar vago. Aplique depois de visao-lateral-mapas.sql.
-- Ficam as vagas dos mapas de lado (10000 a 10099 e 15000 a 16099) e as das dungeons (20000 em diante).
-- Nada de conta, personagem, item ou ranking é alterado. As versões do jogo na visão de lado não usam o que sai daqui.
-- O que sai fica guardado em copia_mapas_antigos. Se a conferência falhar, nada é aplicado. Rodar de novo não muda nada.
-- Volta: desfazer-sem-mapas-antigos.sql.
do $migration$
declare n int; fora int[]:=array[1,7,8,9,10,13,18,20];
begin
 select count(*) into n from rp_pixel_private.olimpo_spawns where i between 10000 and 10099 or i between 15000 and 16099;
 if n<>467 then raise exception 'sem-mapas-antigos: esperava 467 vagas nos mapas de lado, há % (aplique visao-lateral-mapas.sql antes)',n; end if;
 if exists(select from rp_pixel_private.olimpo_spawns where (i between 10000 and 10099 or i between 15000 and 16099) and hy/64=any(fora)) then
  raise exception 'sem-mapas-antigos: há monstro de mapa de lado em andar que ficaria vago'; end if;
 create table if not exists rp_pixel_private.copia_mapas_antigos(tipo text, id int, linha jsonb not null, quando timestamptz not null default clock_timestamp(), primary key(tipo,id));
 alter table rp_pixel_private.copia_mapas_antigos enable row level security;
 revoke all on rp_pixel_private.copia_mapas_antigos from public,anon,authenticated;
 insert into rp_pixel_private.copia_mapas_antigos(tipo,id,linha)
  select 'vaga',s.i,to_jsonb(s) from rp_pixel_private.olimpo_spawns s where s.i<20000 and not(s.i between 10000 and 10099 or s.i between 15000 and 16099)
  union all select 'area',a.id,to_jsonb(a) from rp_pixel_private.cat_areas a where a.id=any(fora) and a.chave not like 'vago%'
  on conflict do nothing;
 delete from rp_pixel_private.olimpo_spawns s using rp_pixel_private.copia_mapas_antigos c where c.tipo='vaga' and c.id=s.i;
 update rp_pixel_private.cat_areas a set chave='vago'||a.id,nivel=1,caca=false where a.id=any(fora) and a.chave not like 'vago%';
 select count(*) into n from rp_pixel_private.olimpo_spawns where i<20000;
 if n<>467 then raise exception 'sem-mapas-antigos: sobraram % vagas, esperava 467',n; end if;
end $migration$;
