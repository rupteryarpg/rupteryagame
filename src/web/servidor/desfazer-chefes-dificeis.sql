-- Volta de chefes-dificeis.sql: vida ×7 nas salas, Eco com a vida de antes e as mecânicas nos tempos e na dor de 24/12/2026.
-- Não mexe em contas, itens nem prêmios. Se um trecho não bater, nada é aplicado. Rodar de novo não muda nada.
do $migration$
declare src text; par text[];
begin
  src:=pg_get_functiondef('rp_pixel_private.chefe_regras()'::regprocedure);
  foreach par slice 1 in array array[
   [$a${"versao":2,"ligado":true,"primeira":8,"espera":13,"esperaFuria":8,"tonto":3.5,"vulneravel":30,"centro":[1040,784],
 "w_gryphon":{"k":"ovos","seg":14,"n":3,"forca":3,"harpia":7,"max":6},
 "w_rider":{"k":"almas","mais":2,"passo":75,"longe":480,"fila":1200,"toque":110,"cura":4,"dor":15},
 "w_minotaur":{"k":"touro","seg":4.6,"segue":3.6,"folego":1.6,"vezes":3,"dor":[70,45]},
 "w_medusa":{"k":"gorgona","seg":5,"por":3,"alcance":54,"dor":55,"pedra":2.5},
 "w_dragon":{"k":"meteoro","seg":5.5,"rx":88,"ry":66,"dor":[16,70]},
 "w_demon":{"k":"pilares","seg":8.5,"segura":3,"alcance":30,"cura":5,"dor":65}}$a$,
    $a${"versao":1,"ligado":true,"primeira":14,"espera":30,"esperaFuria":22,"tonto":5,"vulneravel":30,"centro":[1040,784],
 "w_gryphon":{"k":"ovos","seg":15,"n":3,"forca":3,"harpia":7,"max":6},
 "w_rider":{"k":"almas","mais":2,"passo":52,"longe":480,"toque":110,"cura":3,"dor":6},
 "w_minotaur":{"k":"touro","seg":6,"vezes":3,"dor":[55,35]},
 "w_medusa":{"k":"gorgona","seg":7.5,"por":3,"alcance":54,"dor":35,"pedra":2.5},
 "w_dragon":{"k":"meteoro","seg":9,"rx":88,"ry":66,"dor":[12,50]},
 "w_demon":{"k":"pilares","seg":13,"segura":3,"alcance":30,"cura":4,"dor":50}}$a$]] loop
    if position(par[2] in src)>0 then continue; end if;
    if array_length(string_to_array(src,par[1]),1)<>2 then raise exception 'desfazer-chefes-dificeis: chefe_regras mudou (%)',left(par[1],50); end if;
    src:=replace(src,par[1],par[2]);
  end loop;
  execute src;
  src:=pg_get_functiondef('rp_pixel_private.chefe_mec(rp_pixel_private.boss_rooms,uuid,jsonb,integer,timestamp with time zone)'::regprocedure);
  foreach par slice 1 in array array[
   [$a$((z-1)/2)*coalesce((b->>'fila')::int,1700)+$a$,
    $a$((z-1)/2)*1700+$a$],
   [$a$'t0',ms,'fim',ms+round(coalesce((b->>'segue')::numeric,4.8)*1000))$a$,
    $a$'t0',ms,'fim',ms+4800)$a$],
   [$a$jsonb_build_object('pausa',ms+round(coalesce((b->>'folego')::numeric,2.3)*1000))$a$,
    $a$jsonb_build_object('pausa',ms+2300)$a$]] loop
    if position(par[2] in src)>0 then continue; end if;
    if array_length(string_to_array(src,par[1]),1)<>2 then raise exception 'desfazer-chefes-dificeis: chefe_mec mudou (%)',left(par[1],50); end if;
    src:=replace(src,par[1],par[2]);
  end loop;
  execute src;
  src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  foreach par slice 1 in array array[
   [$a$total:=round((42*n+m.unidades*.6)*coalesce((select (s.valor->'eco'->>'vida')::numeric from rp_pixel_private.cat_config s where s.chave='salas'),1));$a$,
    $a$total:=round(42*n+m.unidades*.6);$a$]] loop
    if position(par[2] in src)>0 then continue; end if;
    if array_length(string_to_array(src,par[1]),1)<>2 then raise exception 'desfazer-chefes-dificeis: jogo_command mudou (%)',left(par[1],50); end if;
    src:=replace(src,par[1],par[2]);
  end loop;
  execute src;
  update rp_pixel_private.cat_config set valor=(valor-'forca'-'eco')||'{"vidaX":7}'::jsonb where chave='salas';
end $migration$;
