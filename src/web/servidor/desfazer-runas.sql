-- Tira as runas do Caderno: jogo_command e fazer_ficha voltam palavra por palavra ao que eram. Rode antes de desfazer-caderno.sql.
-- As runas compradas ficam guardadas na conta (ninguém mais as lê): se runas.sql entrar de novo, elas voltam com ele.
begin;
delete from rp_pixel_private.caderno where criatura='_credito'; -- não é monstro: pontos cobertos quando a conta mudou; se runas.sql voltar, ele refaz
do $migracao$
declare src text; k int; pares text[][]; f text; alvo record;
begin
  for alvo in select * from (values
    ('rp_pixel_private.fazer_ficha(uuid,text,jsonb)',array[[$a$select rp_pixel_private.runa_ficha(rp_pixel_private.caderno_ficha(rp_pixel_private.passiva_ficha(rp_pixel_private.pet_ficha(rp_pixel_private.ficha_v2(conta,heroi,c),c),c),conta,heroi),c)$a$,$b$select rp_pixel_private.caderno_ficha(rp_pixel_private.passiva_ficha(rp_pixel_private.pet_ficha(rp_pixel_private.ficha_v2(conta,heroi,c),c),c),conta,heroi)$b$]]),
    ('rp_pixel_private.jogo_command(text,jsonb)',array[[$a$  missoes jsonb; cad jsonb; /* caderno */ runou jsonb:='[]'; /* runas */ pend record;$a$,$b$  missoes jsonb; cad jsonb; /* caderno */ pend record;$b$],
      [$a$        if aceito>0 and f ? 'runas' then /* runas */
          select r.st,r.extra,r.qual into st,verd,k from rp_pixel_private.runa_golpe(st,f,m,vale,agora) r;
          if verd>0 then dano:=dano+verd;runou:=runou||jsonb_build_array(jsonb_build_array(mob.i,k,verd,mob.generation)); elsif dano<=0 then continue; end if;
        end if;
        -- A vida no banco usa as unidades do mapa. A fração vira sorteio, então a média fica exata.
        golpe:=floor($a$,$b$        -- A vida no banco usa as unidades do mapa. A fração vira sorteio, então a média fica exata.
        golpe:=floor($b$],
      [$a$        if f ? 'runas' then select r.st,r.extra,r.qual into st,verd,k from rp_pixel_private.runa_golpe(st,f,m,1,agora) r;
          if verd>0 then dano:=dano+verd;runou:=runou||jsonb_build_array(jsonb_build_array('eco',k,verd)); end if; end if; /* runas */
        vivo:=vivo||jsonb_build_object('hp',greatest(0,round((vivo->>'hp')::numeric-greatest(1,round(dano)))));$a$,$b$        vivo:=vivo||jsonb_build_object('hp',greatest(0,round((vivo->>'hp')::numeric-greatest(1,round(dano)))));$b$],
      [$a$||rp_pixel_private.dungeon_estado(me,ch,area,t)||case when runou='[]' then '{}' else jsonb_build_object('runas',runou) end||case when cad is null$a$,$b$||rp_pixel_private.dungeon_estado(me,ch,area,t)||case when cad is null$b$],
      [$a$'mp',st->'mp','rev',conta.rev)||case when runou='[]' then '{}' else jsonb_build_object('runas',runou) end||case when cad is null$a$,$b$'mp',st->'mp','rev',conta.rev)||case when cad is null$b$],
      [$a$  elsif op='runa' then select r.c,r.erro,r.detalhe into c,erro,detalhe from rp_pixel_private.runa_mexe(me,ch,c,payload) r;
  elsif op in('pet_chamar','pet_guardar') then
    k:=nullif(payload->>'pet','');$a$,$b$  elsif op in('pet_chamar','pet_guardar') then
    k:=nullif(payload->>'pet','');$b$],
      [$a$'encantar_escolher','pet_adotar','pet_chamar','pet_guardar','runa') then
    f:=$a$,$b$'encantar_escolher','pet_adotar','pet_chamar','pet_guardar') then
    f:=$b$]])) v(nome,trocas) loop
    f:=alvo.nome; src:=pg_get_functiondef(f::regprocedure); pares:=alvo.trocas;
    if f like '%jogo_command%' then pares:=pares||case when position('/* imune leva zero */' in src)>0 then array[[$a$        if f ? 'runas' then select r.st,r.extra,r.qual into st,verd,k from rp_pixel_private.runa_golpe(st,f,m,1,agora) r;
          if verd>0 then total:=total+verd;runou:=runou||jsonb_build_array(jsonb_build_array('sala',k,verd)); end if; end if; /* runas */
        dano:=dano+case when total>0 then greatest(1,round(total)) else 0 end;
      end if;
      if jsonb_typeof(payload->'pecas')='array' then$a$,$b$        dano:=dano+case when total>0 then greatest(1,round(total)) else 0 end;
      end if;
      if jsonb_typeof(payload->'pecas')='array' then$b$],
      [$a$        if aceito>0 and dano<=0 then /* imune leva zero */
          if not f ? 'runas' then continue; end if;
          select r.st,r.extra,r.qual into st,verd,k from rp_pixel_private.runa_golpe(st,f,m,vale,agora) r; if verd<=0 then continue; end if; /* runas */
          dano:=verd;aceito:=-1;runou:=runou||jsonb_build_array(jsonb_build_array(mob.i,k,verd,mob.generation)); end if;
$a$,$b$        if aceito>0 and dano<=0 then continue; end if; /* imune leva zero */
$b$],
      [$a$        if dano<=0 then /* imune leva zero */
          if f ? 'runas' then select r.st,r.extra,r.qual into st,verd,k from rp_pixel_private.runa_golpe(st,f,m,1,agora) r; /* runas */
            if verd>0 then runou:=runou||jsonb_build_array(jsonb_build_array('eco',k,verd));vivo:=vivo||jsonb_build_object('hp',greatest(0,round((vivo->>'hp')::numeric-verd))); end if; end if;
          continue; end if;
$a$,$b$        if dano<=0 then continue; end if; /* imune leva zero */
$b$]]
      else array[[$a$        if f ? 'runas' then select r.st,r.extra,r.qual into st,verd,k from rp_pixel_private.runa_golpe(st,f,m,1,agora) r;
          if verd>0 then total:=total+verd;runou:=runou||jsonb_build_array(jsonb_build_array('sala',k,verd)); end if; end if; /* runas */
        dano:=dano+greatest(1,round(total));
      end if;
      if jsonb_typeof(payload->'pecas')='array' then$a$,$b$        dano:=dano+greatest(1,round(total));
      end if;
      if jsonb_typeof(payload->'pecas')='array' then$b$]] end; end if;
    if position('runa_' in src)=0 then continue; end if;
    for k in 1..array_length(pares,1) loop
      if (length(src)-length(replace(src,pares[k][1],'')))<>length(pares[k][1]) then raise exception 'desfazer runas: o trecho % de % mudou',k,f; end if;
      src:=replace(src,pares[k][1],pares[k][2]);
    end loop;
    execute src;
  end loop;
end $migracao$;
update rp_pixel_private.combate set ficha_ate='-infinity' where ficha ? 'runas'; -- a ficha é refeita no próximo pedido
drop function if exists rp_pixel_private.runa_golpe(jsonb,jsonb,rp_pixel_private.cat_criaturas,numeric,numeric),rp_pixel_private.runa_ficha(jsonb,jsonb),rp_pixel_private.runa_mexe(uuid,text,jsonb,jsonb),rp_pixel_private.runa_gasto(jsonb,jsonb),rp_pixel_private.caderno_pontos(uuid,text);
delete from rp_pixel_private.cat_config where chave='runas';
commit;
