-- Desfaz quests-ganhos.sql: as quests voltam a pagar só peças, materiais e pets, com as funções de premios.sql palavra por palavra. Quem já recebeu XP, ouro
-- e poções fica com eles, e a coluna `premio` guarda quem recebeu: se quests-ganhos.sql entrar de novo, ninguém recebe duas vezes.
-- Rode antes de desfazer-premios.sql. Volte junto o deploy anterior.
begin;
do $migracao$
declare src text:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure); v text[];
begin
  if position('quest_resto(' in src)=0 then return; end if;
  foreach v slice 1 in array array[[$t$        if c->'gold' is distinct from c0->'gold' then st:=rp_pixel_private.fechar_caca(st,me,ch,(c0->>'gold')::bigint); end if; -- quests-ganhos.sql
        perform rp_pixel_private.anotar(me,ch,'quest',(c0->>'gold')::bigint,(c->>'gold')::bigint,premio);
$t$,$t$        perform rp_pixel_private.anotar(me,ch,'quest',(c->>'gold')::bigint,(c->>'gold')::bigint,premio);
$t$],
   [$t$        f:=rp_pixel_private.fazer_ficha(me,ch,c);if (premio->>'niveis')::int>0 then st:=st||jsonb_build_object('mp',f->'mp'); end if;
        update rp_pixel_private.combate set ficha=f,ficha_ate=(f->>'ate')::timestamptz,estado=st where user_id=me;
        res:=res||jsonb_build_object('premio',premio,'rev',conta.rev,'heroi',c,'ficha',f)||case when (premio->>'niveis')::int>0 then jsonb_build_object('mp',st->'mp') else '{}' end;
$t$,$t$        f:=rp_pixel_private.fazer_ficha(me,ch,c);update rp_pixel_private.combate set ficha=f,ficha_ate=(f->>'ate')::timestamptz where user_id=me;
        res:=res||jsonb_build_object('premio',premio,'rev',conta.rev,'heroi',c,'ficha',f);
$t$],
   [$t$res||jsonb_build_object('receber',rp_pixel_private.quest_a_receber(me,ch),'resto',rp_pixel_private.quest_resto(me,ch)) else res end;$t$,$t$res||jsonb_build_object('receber',rp_pixel_private.quest_a_receber(me,ch)) else res end;$t$]] loop
    if array_length(string_to_array(src,v[1]),1) is distinct from 2 then raise exception 'desfazer-quests-ganhos: jogo_command mudou: %',v[1]; end if;
    src:=replace(src,v[1],v[2]);
  end loop;
  execute src;
end $migracao$;
drop function if exists rp_pixel_private.quest_resto(uuid,text);
-- Quests que este herói terminou e ainda não pagaram.
create or replace function rp_pixel_private.quest_a_receber(me uuid,ch text) returns jsonb language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(w.quest order by w.quest),'[]') from rp_pixel_private.quests w join rp_pixel_private.cat_config g on g.chave='premios' and g.valor->'quests' ? w.quest
    where w.user_id=me and w.heroi=ch and w.feita is not null and w.premio is null
$$;

-- Paga uma quest terminada: tudo ou nada. Quem chama grava o personagem que volta.
create or replace function rp_pixel_private.quest_premio(inout c jsonb,me uuid,ch text,p_quest text,p_espaco int,out premio jsonb) language plpgsql set search_path='' as $$
declare w rp_pixel_private.quests%rowtype; cfg jsonb; ids text[]; q text; itens jsonb:='[]'; no_depot jsonb:='[]'; pet text; antes jsonb:=c;
begin
  select * into w from rp_pixel_private.quests x where x.user_id=me and x.heroi=ch and x.quest=p_quest for update;
  select g.valor->'quests'->p_quest into cfg from rp_pixel_private.cat_config g where g.chave='premios';
  if w.quest is null or w.feita is null or cfg is null then premio:='{"erro":"nao_agora"}';return; end if;
  if w.premio is not null then premio:='{"erro":"ja_recebeu"}';return; end if;
  ids:=array(select t.id from jsonb_array_elements_text(coalesce(cfg->'itens','[]')) with ordinality e(v,o) join rp_pixel_private.cat_itens t on t.id=e.v where t.classes is null or ch=any(t.classes) order by e.o)
    ||array(select e.v->>0 from jsonb_array_elements(coalesce(cfg->'leva','[]')) with ordinality e(v,o) cross join lateral generate_series(1,(e.v->>1)::int) order by e.o);
  begin
    foreach q in array ids loop
      if not rp_pixel_private.cheia(c->'bag',q,p_espaco) then c:=rp_pixel_private.guardar(c,q);itens:=itens||to_jsonb(q);
      elsif rp_pixel_private.sobra_no_depot(q) then no_depot:=no_depot||to_jsonb(q);
      else raise exception 'sem_lugar' using errcode='P0R01'; end if;
    end loop;
  exception when sqlstate 'P0R01' then c:=antes;premio:='{"erro":"sem_lugar"}';return; -- o que já tinha ido para o depot volta junto
  end;
  select e.v into pet from jsonb_array_elements_text(coalesce(cfg->'pets','[]')) e(v) join rp_pixel_private.cat_config g on g.chave='pets' and g.valor->'pets' ? e.v
    where not coalesce(c->'pets'->'tem','[]') ? e.v order by random() limit 1;
  if pet is not null then c:=c||jsonb_build_object('pets',jsonb_build_object('tem',coalesce(c->'pets'->'tem','[]')||to_jsonb(pet),'ativo',coalesce(c->'pets'->>'ativo',pet))); end if;
  premio:=jsonb_build_object('quest',p_quest,'itens',itens,'depot',no_depot)||case when pet is null then '{}' else jsonb_build_object('pet',pet) end;
  update rp_pixel_private.quests x set premio=quest_premio.premio where x.user_id=me and x.heroi=ch and x.quest=p_quest;
end $$;
update rp_pixel_private.cat_config set valor=valor-'ganhos' where chave='premios';
commit;
