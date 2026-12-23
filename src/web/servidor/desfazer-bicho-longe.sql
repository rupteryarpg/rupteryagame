-- Volta de bicho-longe.sql: a resposta do sync traz de novo só quem nasceu a até 32 casas do herói.
-- Não mexe em contas, personagens, itens nem monstros. Rodar de novo não muda nada.
do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  if position('Quem nasceu perto, quem está perto agora' in src)>0 then
    antes:=src;src:=replace(src,$b$    from rp_pixel_private.olimpo_spawns where hy/64=floor(a.y/2048) and (
     -- Quem nasceu perto, quem está perto agora e quem veio nas posições deste pedido (traz a morte de quem estava longe de casa).
     abs(hx*32+16-a.x)<1024 and abs(hy*32+16-a.y)<860
     or seen>t-interval '1.6 seconds' and abs(x-a.x)<1024 and abs(y-a.y)<860
     or i in (select (q.value->>0)::int from jsonb_array_elements(coalesce(payload->'poses','[]'::jsonb)) q limit 70));$b$,$a$    from rp_pixel_private.olimpo_spawns where hy/64=floor(a.y/2048) and abs(hx*32+16-a.x)<1024 and abs(hy*32+16-a.y)<860;$a$);
    if src=antes then raise exception 'desfazer-bicho-longe: trecho da resposta mudou'; end if;
    execute src;
  end if;
end $migration$;
