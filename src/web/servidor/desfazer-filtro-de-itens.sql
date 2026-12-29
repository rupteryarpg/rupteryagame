-- Volta de filtro-de-itens.sql: todo herói pega tudo outra vez, VIP ou não. O site novo continua funcionando: a janela do filtro avisa que não deu.
-- As listas ficam guardadas em rp_pixel_private.filtros, para o caso de o filtro voltar. Para apagar também: drop table rp_pixel_private.filtros;
begin;
do $migration$
declare src text; v text[]; alvo record;
begin
  for alvo in select * from (values
    ('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)',array[
      [$b$ deixa text[]:='{}'; deixados jsonb:='[]'; /* filtro-de-itens */$b$,''],
      [$b$
  if modo='caca' and not m.chefe then deixa:=rp_pixel_private.filtro_deixa(auth.uid(),heroi); end if; -- filtro-de-itens.sql$b$,''],
      [$b$      if i.id=any(deixa) then deixados:=deixados||to_jsonb(i.id);continue; end if; -- filtro-de-itens.sql
$b$,''],
      [$b$      if achado=any(deixa) then deixados:=deixados||to_jsonb(achado);continue; end if; -- filtro-de-itens.sql
$b$,''],
      [$b$      if found and achado=any(deixa) then deixados:=deixados||to_jsonb(achado); -- filtro-de-itens.sql
      elsif found$b$,$a$      if found$a$],
      [$b$    if joia=any(deixa) then deixados:=deixados||to_jsonb(joia);joia:=null; end if; -- filtro-de-itens.sql
$b$,''],
      [$b$'partes',partes)||case when deixados='[]' then '{}' else jsonb_build_object('deixados',deixados) end;$b$,$a$'partes',partes);$a$]]),
    ('rp_pixel_private.jogo_command(text,jsonb)',array[
      [$b$  if op='filtro' then return rp_pixel_private.filtro_mexe(me,ch,payload); end if; -- filtro-de-itens.sql
$b$,''],
      [$b$      delete from rp_pixel_private.filtros q where q.user_id=me and q.heroi=ch; -- filtro-de-itens.sql
$b$,'']]),
    ('rp_pixel_private.quest_contar(uuid,text,jsonb)',array[
      [$b$||coalesce(p->'deixados','[]') /* filtro-de-itens */$b$,'']]),
    ('rp_pixel_private.excluir_personagem(uuid,text)',array[
      [$b$  delete from rp_pixel_private.filtros where user_id=me and heroi=ch; -- filtro-de-itens.sql
$b$,'']])) t(nome,trocas) loop
    src:=pg_get_functiondef(alvo.nome::regprocedure);
    if position('filtro-de-itens' in src)=0 then continue; end if;
    foreach v slice 1 in array alvo.trocas loop
      if array_length(string_to_array(src,v[1]),1) is distinct from 2 then raise exception 'desfazer filtro-de-itens: % mudou: %',alvo.nome,left(v[1],80); end if;
      src:=replace(src,v[1],v[2]);
    end loop;
    execute src;
  end loop;
end $migration$;
drop function if exists rp_pixel_private.filtro_mexe(uuid,text,jsonb),rp_pixel_private.filtro_deixa(uuid,text),rp_pixel_private.filtro_pode(text[]),rp_pixel_private.filtro_vip(uuid);
commit;
