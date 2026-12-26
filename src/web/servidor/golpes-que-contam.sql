-- Golpe dado é golpe contado (pedido do dono, 26/12/2026: "alguns casos o inimigo 'imortal' voltou acontecer em party"). Quatro causas no servidor:
--  1. world_command: salto, investida ou empurrão de 4 casas em linha (ou 3 na diagonal) passava do limite de um pedido, e o servidor ficava com o herói
--     no lugar antigo até ele voltar para perto: media dali os golpes e era lá que o aliado via o herói. Agora ele anda até o lugar novo no limite de
--     sempre, em dois ou três pedidos. Longe demais (mais de 12 casas) ou em outro andar continua recusado.
--  2. registrar_usos: quando o servidor demora a responder, o jogo guarda os golpes e manda tudo junto. Só os dos últimos 4 s valiam; agora valem os
--     dos últimos 12 s. A recarga entre um golpe e outro é a mesma: ninguém bate mais depressa.
--  3. jogo_command: o golpe era medido do lugar do pedido anterior. Depois de uma demora, o herói já estava longe dali e tudo o que ele bateu no
--     caminho era recusado. Agora vale o trecho entre o lugar antigo e o novo, se dava para andar isso no tempo que passou (mesmo limite da posição).
--  4. world_command, entrada: quem caiu no PvP e fechou o jogo caído voltava com a vida de PvP zerada, e nenhum golpe dele valia. Entrar de novo, 8 s
--     depois da queda, levanta.
-- Não mexe em contas, itens nem prêmios. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-golpes-que-contam.sql.
-- Quantos pixels faltam do monstro até o trecho que o herói andou desde o último pedido (0: está dentro). a: como o servidor o conhece; px, py: onde ele diz estar.
create or replace function rp_pixel_private.longe_do_golpe(a rp_pixel_private.players,px double precision,py double precision,t timestamptz,mx double precision,my double precision) returns double precision
language sql immutable set search_path to '' as $f$
  select greatest(0,least(a.x,q.x)-mx,mx-greatest(a.x,q.x),least(a.y,q.y)-my,my-greatest(a.y,q.y))
  from (select case when z.ok then px else a.x end x,case when z.ok then py else a.y end y
    from (select floor(py/2048)=floor(a.y/2048) and sqrt(power(px-a.x,2)+power(py-a.y,2))<=200*greatest(.17,least(5,extract(epoch from t-a.updated_at)))+64 ok) z) q
$f$;
revoke all on function rp_pixel_private.longe_do_golpe(rp_pixel_private.players,double precision,double precision,timestamptz,double precision,double precision) from public,anon,authenticated;
do $migration$
declare src text; de text; para text;
begin
  src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
  if position('golpes-que-contam' in src)=0 then
    de:=$t$     ) then xx:=a.x; yy:=a.y; end if;$t$;
    para:=$t$     ) then -- golpes-que-contam.sql: salto curto no mesmo andar alcança aos poucos, no limite de sempre
       if dist<=384 and floor(yy/2048)=floor(a.y/2048) then xx:=a.x+(xx-a.x)*allowed_dist/dist; yy:=a.y+(yy-a.y)*allowed_dist/dist; else xx:=a.x; yy:=a.y; end if;
     end if;$t$;
    if array_length(string_to_array(src,de),1)<>2 then raise exception 'golpes-que-contam: a posição de world_command mudou'; end if;
    src:=replace(src,de,para);
    de:=$t$   update rp_pixel_private.players set updated_at=t-interval '1 day',moving=false,
     team=$t$;
    para:=$t$   update rp_pixel_private.players set updated_at=t-interval '1 day',moving=false,hp=case when hp<=0 and last_hurt<=t-interval '8 seconds' then 100 else hp end,
     team=$t$;
    if array_length(string_to_array(src,de),1)<>2 then raise exception 'golpes-que-contam: a entrada de world_command mudou'; end if;
    execute replace(src,de,para);
  end if;
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('longe_do_golpe' in src)=0 then -- o greatest( da frente fica: desfazer-quests.sql procura por ele
    de:='greatest(abs(a.x-coalesce(mob.x,mob.hx*32+16)),abs(a.y-coalesce(mob.y,mob.hy*32+16)))>32*(case';
    if array_length(string_to_array(src,de),1)<>2 then raise exception 'golpes-que-contam: a distância do golpe mudou em jogo_command'; end if;
    execute replace(src,de,$t$greatest(0,rp_pixel_private.longe_do_golpe(a,(payload->>'x')::double precision,(payload->>'y')::double precision,t,coalesce(mob.x,mob.hx*32+16),coalesce(mob.y,mob.hy*32+16)))>32*(case$t$);
  end if;
  src:=pg_get_functiondef('rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric)'::regprocedure);
  if position('least(12,greatest(0,coalesce((u->>1)' in src)=0 then
    de:='least(4,greatest(0,coalesce((u->>1)';
    if array_length(string_to_array(src,de),1)<>2 then raise exception 'golpes-que-contam: registrar_usos mudou'; end if;
    execute replace(src,de,'least(12,greatest(0,coalesce((u->>1)');
  end if;
end $migration$;
