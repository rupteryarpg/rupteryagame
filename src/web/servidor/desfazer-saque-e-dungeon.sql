-- Volta de saque-e-dungeon.sql: as hunts e os elites de dungeon soltam Lendário e Mítico de novo, os espaços aposentados voltam a cair e a dungeon volta aos
-- níveis fixos (15, 25, 38, 70 e 180), com entrada para qualquer nível. Rode só depois de voltar o jogo para a versão anterior. O que os jogadores
-- ganharam fica com eles. Quem estiver numa dungeon continua nela, com os monstros no nível antigo. As funções ficam iguais às de antes.
do $migration$
declare src text; nome text; troca text[][]; k int; f regprocedure;
begin
  foreach nome in array array['premiar','dungeon_bau','dungeon_command','dungeon_estado','jogo_command'] loop
    select p.oid::regprocedure into strict f from pg_proc p where p.pronamespace='rp_pixel_private'::regnamespace and p.proname=nome;
    src:=pg_get_functiondef(f);
    if position('saque-e-dungeon' in src)=0 then continue; end if;
    troca:=case nome
     when 'premiar' then array[
      ['troca int:=0; joia text; fora text[]; teto int;','troca int:=0; joia text;'],
      ['  select * into strict m from rp_pixel_private.cat_criaturas where id=criatura;
  if modo=''caca'' and nivel_eco is not null then m:=rp_pixel_private.bicho_no_nivel(m,nivel_eco); end if; -- dungeon: o nível que o herói enfrentou (saque-e-dungeon.sql)
  -- Lendário e Mítico: só chefe de sala e Premier da dungeon. `fora`: espaços que saíram dos equipamentos.
  select array(select jsonb_array_elements_text(s.valor->''fora'')),case when m.chefe or modo=''caca'' and area>=21 and grau=4 then 5 else (s.valor->>''tetoHunt'')::int end
    into strict fora,teto from rp_pixel_private.cat_config s where s.chave=''saque'';
','  select * into strict m from rp_pixel_private.cat_criaturas where id=criatura;
'],
      ['and t.slot<>all(fora) and t.base=t.id and random()<least(1,t.chance*taxa))','and t.slot is not null and t.base=t.id and random()<least(1,t.chance*taxa))'],
      ['where t.fonte=criatura and t.slot<>all(fora) and t.base=t.id and random()<','where t.fonte=criatura and t.base=t.id and random()<'],
      ['and t.fonte is null and t.slot<>all(fora) and not t.premium and t.nivel<=limite
          and t.raridade<=least(teto,case when sorte<.005 then 5 when sorte<.03 then 4 when sorte<.09 then 3 when sorte<.22 then 2 when sorte<.5 then 1 else 0 end)','and t.fonte is null and t.slot is not null and not t.premium and t.nivel<=limite
          and t.raridade<=case when sorte<.005 then 5 when sorte<.03 then 4 when sorte<.09 then 3 when sorte<.22 then 2 when sorte<.5 then 1 else 0 end']]
     when 'dungeon_bau' then array[
      ['t.slot<>''bag'' and t.slot<>all(array(select jsonb_array_elements_text(s.valor->''fora'') from rp_pixel_private.cat_config s where s.chave=''saque'')) /* saque-e-dungeon.sql */ and not t.premium','t.slot is not null and t.slot<>''bag'' and not t.premium']]
     when 'dungeon_command' then array[
      ['    if a.level<(g->>''nivelMin'')::int then return ''{"erro":"nivel"}''; end if; -- saque-e-dungeon.sql
    select m.party_id into grupo','    select m.party_id into grupo'],
      ['dungeon_visitas(user_id,heroi,mapa,janela,corrida,nivel) values(me,ch,area,e.janela,d.corrida,a.level) on conflict do nothing;','dungeon_visitas(user_id,heroi,mapa,janela,corrida) values(me,ch,area,e.janela,d.corrida) on conflict do nothing;'],
      ['''dungeon'',jsonb_build_object(''nv'',(select w.nivel from rp_pixel_private.dungeon_visitas w where w.user_id=me and w.heroi=ch and w.corrida=d.corrida),''v'',d.vaga,','''dungeon'',jsonb_build_object(''v'',d.vaga,'],
      ['''pagar'',coalesce(rp_pixel_private.dungeon_nivel(me,ch,premier),(select c.nivel from','''pagar'',(select c.nivel from'],
      ['where s.i=premier)),''mapa''','where s.i=premier),''mapa''']]
     when 'dungeon_estado' then array[
      ['jsonb_build_object(''nv'',v.nivel /* saque-e-dungeon.sql */,''v'',d.vaga,','jsonb_build_object(''v'',d.vaga,'],
      ['t<e.abre or t>=e.fecha
    or (select pl.level from rp_pixel_private.players pl where pl.user_id=me)<(select (c.valor->>''nivelMin'')::int from rp_pixel_private.cat_config c where c.chave=''dungeons'') then return ''{}''; end if;','t<e.abre or t>=e.fecha then return ''{}''; end if;']]
     else array[
      ['        select * into strict m from rp_pixel_private.cat_criaturas where id=mob.kind;
        if mob.i between 20000 and 21199 then n:=rp_pixel_private.dungeon_nivel(me,ch,mob.i); if n is not null then m:=rp_pixel_private.bicho_no_nivel(m,n); end if; end if; -- saque-e-dungeon.sql
        if not unidade ? (mob.kind||m.nivel) then unidade:=unidade||jsonb_build_object(mob.kind||m.nivel,rp_pixel_private.forca(f,m)); end if;','        select * into strict m from rp_pixel_private.cat_criaturas where id=mob.kind;
        if not unidade ? mob.kind then unidade:=unidade||jsonb_build_object(mob.kind,rp_pixel_private.forca(f,m)); end if;'],
      ['(unidade->>(mob.kind||m.nivel))::numeric','(unidade->>mob.kind)::numeric'],
      ['mob.kind,mob.hy/64,grau,(g->>2)::int,(g->>3)::boolean,''caca'',rp_pixel_private.dungeon_nivel(me,ch,mob.i)) p;','mob.kind,mob.hy/64,grau,(g->>2)::int,(g->>3)::boolean,''caca'',null) p;']] end;
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1) is distinct from 2 then raise exception 'desfazer-saque-e-dungeon: trecho % de % mudou',k,nome; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end loop;
end $migration$;
drop function if exists rp_pixel_private.dungeon_nivel(uuid,text,int),rp_pixel_private.bicho_no_nivel(rp_pixel_private.cat_criaturas,int);
alter table rp_pixel_private.dungeon_visitas drop column if exists nivel;
delete from rp_pixel_private.cat_config where chave='saque';
update rp_pixel_private.cat_config set valor=$cfg${"versao":1,"janelaMin":30,"abertaMin":20,"chance":80,"duracaoMin":30,"vagas":12,"area":21,"indice":20000,"linhas":[1,14,27,40],"lugares":[[0,12,2],[1,18,4],[2,24,1],[3,31,5],[4,37,3],[5,44,1],[6,50,4],[7,57,2],[25,51,15],[26,45,17],[27,39,14],[28,32,18],[29,26,16],[30,19,14],[31,13,17],[32,6,15],[50,12,28],[51,18,30],[52,24,27],[53,31,31],[54,37,29],[55,44,27],[56,50,30],[57,57,28],[75,21,42],[76,33,41],[77,29,43],[78,12,41]],"mapas":{"2":{"tema":"altheon","nome":"Relicário Partido","nivel":38,"especies":[["w_eye","w_centaur_labirinto"],["w_centaur_labirinto","w_cyclops_labirinto"],["w_cyclops_labirinto","w_minotaur_labirinto"],["w_minotaur_labirinto"]],"premier":"w_asterio","vaos":[[10,33,53],[10,30,49]]},"4":{"tema":"nerethis","nome":"Poço dos Afogados","nivel":70,"party":true,"especies":[["w_skeleton","w_skull"],["w_skull","w_watcher"],["w_watcher","w_witch"],["w_witch"]],"premier":"w_golem","vaos":[[10,30,52],[11,31,50]]},"6":{"tema":"vorgath","nome":"Forja do Abismo","nivel":180,"party":true,"especies":[["inf_condenado","inf_diabrete"],["inf_cranio","inf_condenado"],["inf_olho","inf_ardente"],["inf_ardente"]],"premier":"inf_anciao","vaos":[[10,37,52],[10,33,53]]},"11":{"tema":"cursed","nome":"Catacumbas de Morvane","nivel":15,"especies":[["w_skeleton_cripta","w_rat_gigante"],["w_skull_cripta","w_skeleton_cripta"],["w_skeleton_cripta","w_skull_cripta"],["w_skeleton_cripta"]],"premier":"w_rider_cripta","vaos":[[10,28,53],[10,43,54]]},"12":{"tema":"bosque","nome":"Raízes Profundas","nivel":25,"especies":[["kob","liz"],["w_slime_azul","kob"],["w_mimic","w_slime_azul"],["w_mimic"]],"premier":"w_minotaur_templo","vaos":[[10,33,53],[10,30,53]]}}}$cfg$::jsonb where chave='dungeons';
