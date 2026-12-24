-- Monstros repetidos (24/12/2026): a lista de monstros perto do herói era uns 70% de cada resposta, e quase todos iam iguais à vez anterior.
-- Com a lista vai `mk`: 8 letras para quem está nela (os números, em ordem) e 5 para cada monstro. O jogo devolve a última `mk` que recebeu. Se
-- são os mesmos monstros, a resposta traz so:1 e só os que mudaram (e a `mk` nova); se nada mudou, nem lista nem marca. Se entrou ou saiu
-- alguém, vai a lista inteira. O tempo para renascer fica fora da marca (o jogo desconta sozinho). Nada é guardado no banco.
-- Jogo antigo não manda `mk` e recebe tudo como antes; jogo novo com o servidor antigo também funciona. Combina em qualquer ordem.
-- Só mexe em public.rp_jogo, e para se ela não for a de luta-junta.sql. Volta: desfazer-monstros-repetidos.sql.
begin;
do $m$
declare src text:=pg_get_functiondef('public.rp_jogo(text,jsonb)'::regprocedure); de text; para text;
begin
  if position('marca text' in src)>0 then return; end if;
  de:=$a$      return rp_pixel_private.luta_troca(payload,rp_pixel_private.jogo_command(op,payload-array['lances','ouvi','vp']::text[]));$a$;
  para:=$b$      r:=rp_pixel_private.luta_troca(payload,rp_pixel_private.jogo_command(op,payload-array['lances','ouvi','vp','mk']::text[]));
      if op='sync' and payload ? 'mk' and jsonb_typeof(r->'mobs')='array' then
        with l as (select m,o,left(md5(case when (m->>3)::numeric>0 then 'x'||(m->>1) else m::text end),5) h from jsonb_array_elements(r->'mobs') with ordinality a(m,o))
        select left(md5(string_agg(m->>0,',' order by o)),8)||string_agg(h,'' order by o),
          coalesce(jsonb_agg(m order by o) filter (where h is distinct from substr(payload->>'mk',4+5*o::int,5)),'[]') into marca,mudou from l;
        if marca=payload->>'mk' then return (r-'mobs')||'{"so":1}'; end if;
        if left(marca,8)=left(payload->>'mk',8) then return r||jsonb_build_object('so',1,'mk',marca,'mobs',mudou); end if;
        return r||jsonb_build_object('mk',marca);
      end if;
      return r;$b$;
  if position(de in src)=0 or position('declare texto text; codigo text;' in src)=0 then raise exception 'monstros-repetidos: rp_jogo mudou'; end if;
  execute replace(replace(src,de,para),'declare texto text; codigo text;','declare texto text; codigo text; r jsonb; marca text; mudou jsonb;');
end $m$;
commit;
