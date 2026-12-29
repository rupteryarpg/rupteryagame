-- Volta de farm-offline.sql: sair do jogo volta a parar a caçada. A estamina e o que cada um marcou ficam guardados na tabela `offline`; o que já foi pago não muda.
-- Antes de desfazer-vip.sql. O site novo continua funcionando: sem os números do servidor, o farm offline some da tela.
do $migration$
declare src text; v text[];
begin
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  if position('farm-offline.sql' in src)>0 then
    foreach v slice 1 in array array[
      [$b$    res:=rp_pixel_private.world_command('join',payload);
    perform rp_pixel_private.offline_pagar(me,t); -- farm-offline.sql$b$,$a$    res:=rp_pixel_private.world_command('join',payload);$a$],
      [$b$  passou:=extract(epoch from t-comb.quando);
  if op='sync' and passou>=60 and st ? 'off' then -- farm-offline.sql
    if rp_pixel_private.offline_pagar(me,t) is not null then
      select * into conta from rp_pixel_private.world_accounts where user_id=me;c:=conta.data->'characters'->ch;c0:=c;
      select * into comb from rp_pixel_private.combate where user_id=me;st:=comb.estado;f:=rp_pixel_private.fazer_ficha(me,ch,c);passou:=0;payload:=payload||'{"stellar":true}';
    end if;
  end if;$b$,$a$  passou:=extract(epoch from t-comb.quando);$a$],
      [$b$        golpe:=floor(greatest(1,round(dano))*mob.maxhp/total+random()::numeric);
        if golpe>0 and a.copia>0 and mob.i<20000 then st:=rp_pixel_private.offline_soma(st,'n',mob.kind,least(golpe,coalesce(mob.hp,mob.maxhp))::numeric/mob.maxhp); end if; -- farm-offline.sql$b$,$a$        golpe:=floor(greatest(1,round(dano))*mob.maxhp/total+random()::numeric);$a$],
      [$b$    st:=st-'eco'; if vivo is not null then st:=st||jsonb_build_object('eco',vivo); end if;
    st:=rp_pixel_private.offline_ritmo(st,area,a.copia,passou,agora,payload->>'morto'='true'); -- farm-offline.sql$b$,$a$    st:=st-'eco'; if vivo is not null then st:=st||jsonb_build_object('eco',vivo); end if;$a$],
      [$b$    if payload->>'stellar'='true' then res:=res||jsonb_build_object('offline',rp_pixel_private.offline_ver(me,ch)); end if; -- farm-offline.sql
    if poeira>0 or acabou or payload->>'stellar'='true' then$b$,$a$    if poeira>0 or acabou or payload->>'stellar'='true' then$a$],
      [$b$  if op='offline' then return rp_pixel_private.offline_command(me,ch,st,c,payload); end if; -- farm-offline.sql
  if op='sala' then
$b$,$a$  if op='sala' then
$a$],
      [$b$      b:=jsonb_set(b,'{bolsa}',(b->'bolsa')-n);detalhe:=jsonb_build_object('item',i.id);
      if i.id like 'pocao-de-%' then st:=rp_pixel_private.offline_soma(st,'p',i.id,1); end if; -- farm-offline.sql
      if i.mana>0 then$b$,$a$      b:=jsonb_set(b,'{bolsa}',(b->'bolsa')-n);detalhe:=jsonb_build_object('item',i.id);
      if i.mana>0 then$a$],
      [$b$  elsif op='pocao' then
    if (c->>'pots')::int<1 then erro:='sem_pocao'; else st:=rp_pixel_private.offline_soma(st,'p','pots',1) /* farm-offline.sql */;c:=$b$,$a$  elsif op='pocao' then
    if (c->>'pots')::int<1 then erro:='sem_pocao'; else c:=$a$]] loop
      if array_length(string_to_array(src,v[1]),1) is distinct from 2 then raise exception 'desfazer farm-offline: trecho mudou: %',left(v[1],70); end if;
      src:=replace(src,v[1],v[2]);
    end loop;
    execute src;
  end if;
end $migration$;
update rp_pixel_private.combate set estado=estado-'off' where estado ? 'off';
drop function if exists rp_pixel_private.offline_command(uuid,text,jsonb,jsonb,jsonb),rp_pixel_private.offline_ver(uuid,text),rp_pixel_private.offline_pagar(uuid,timestamptz),rp_pixel_private.offline_medida(jsonb,numeric),
  rp_pixel_private.offline_soma(jsonb,text,text,numeric),rp_pixel_private.offline_ritmo(jsonb,int,int,numeric,numeric,boolean),rp_pixel_private.offline_estamina(uuid,timestamptz),rp_pixel_private.offline_sorte(numeric,numeric);
delete from rp_pixel_private.cat_config where chave='offline';
