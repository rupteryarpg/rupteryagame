-- Volta de salas-lateral.sql: a posição nas salas de chefe fica de novo entre as colunas 23 e 41. Só depois de voltar o jogo para a versão
-- anterior. Não mexe em contas, personagens nem itens.
do $migration$
declare src text; par text[];
begin
 src:=pg_get_functiondef('rp_pixel_private.boss_room_command(text,jsonb)'::regprocedure);
 if position('least(1664,' in src)>0 then
  foreach par slice 1 in array array[
   [$t$x=greatest(384,least(1664,(payload->>'x')::int))$t$,$t$x=greatest(752,least(1328,(payload->>'x')::int))$t$],
   [$t$(q->>0)::int between 384 and 1664$t$,$t$(q->>0)::int between 752 and 1328$t$]
  ] loop
   if (length(src)-length(replace(src,par[1],'')))/length(par[1])<>1 then raise exception 'desfazer-salas-lateral: boss_room_command mudou (%)',left(par[1],50); end if;
   src:=replace(src,par[1],par[2]);
  end loop;
  execute src;
 end if;
end $migration$;
