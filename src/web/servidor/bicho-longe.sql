-- Bicho longe de onde nasceu continua tomando dano (pedido do dono, 23/12/2026).
-- O monstro persegue o herói pelo trecho inteiro, mas a resposta do sync só trazia quem NASCEU a até 32 casas do herói: puxado para mais
-- longe, a vida e a morte dele não chegavam na tela. Agora a resposta traz:
--  1. quem nasceu perto, como antes;
--  2. quem está perto agora, pela posição recebida há menos de 1,6 s (o mesmo prazo de quem controla o monstro);
--  3. quem o jogo mandou nas posições deste pedido (até 70, o limite de sempre). É por aqui que a morte chega: ao morrer, a posição some.
-- Só muda o que a resposta mostra. Dano, alcance do golpe, prêmios, contas e itens ficam iguais.
-- O jogo que manda a posição de quem está perto agora é o de world-online.js → state. As duas partes se completam, em qualquer ordem: a versão
-- antiga do jogo aceita a resposta nova.
-- Se o trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-bicho-longe.sql.
do $migration$
declare src text; antes text;
begin
  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  if position('Quem nasceu perto, quem está perto agora' in src)=0 then
    antes:=src;src:=replace(src,$a$    from rp_pixel_private.olimpo_spawns where hy/64=floor(a.y/2048) and abs(hx*32+16-a.x)<1024 and abs(hy*32+16-a.y)<860;$a$,$b$    from rp_pixel_private.olimpo_spawns where hy/64=floor(a.y/2048) and (
     -- Quem nasceu perto, quem está perto agora e quem veio nas posições deste pedido (traz a morte de quem estava longe de casa).
     abs(hx*32+16-a.x)<1024 and abs(hy*32+16-a.y)<860
     or seen>t-interval '1.6 seconds' and abs(x-a.x)<1024 and abs(y-a.y)<860
     or i in (select (q.value->>0)::int from jsonb_array_elements(coalesce(payload->'poses','[]'::jsonb)) q limit 70));$b$);
    if src=antes then raise exception 'bicho-longe: trecho da resposta mudou'; end if;
    execute src;
  end if;
end $migration$;
