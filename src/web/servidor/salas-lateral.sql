-- Salas de chefe na visão de lado (23/12/2026): a arena passa de 19 para 40 colunas (12 a 51).
-- O servidor guarda onde cada um da party e o chefe estão só para mostrar aos outros, e cortava tudo entre as colunas 23 e 41.
-- Dano, vida e prêmio não mudam. A versão antiga do jogo manda posições que cabem na faixa nova: pode rodar antes ou depois de publicar.
-- Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-salas-lateral.sql.
do $migration$
declare src text; par text[];
begin
 src:=pg_get_functiondef('rp_pixel_private.boss_room_command(text,jsonb)'::regprocedure);
 if position('least(1664,' in src)=0 then
  foreach par slice 1 in array array[
   [$t$x=greatest(752,least(1328,(payload->>'x')::int))$t$,$t$x=greatest(384,least(1664,(payload->>'x')::int))$t$],
   [$t$(q->>0)::int between 752 and 1328$t$,$t$(q->>0)::int between 384 and 1664$t$]
  ] loop
   if (length(src)-length(replace(src,par[1],'')))/length(par[1])<>1 then raise exception 'salas-lateral: boss_room_command mudou (%)',left(par[1],50); end if;
   src:=replace(src,par[1],par[2]);
  end loop;
  execute src;
 end if;
end $migration$;
