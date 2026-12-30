-- Após pets-lendarios.sql. Meta de 5% na rota de hunt e uma chance independente de 1 em 40.000 por baú de DG.
-- Atualização atômica, repetível e por origem. Nenhuma alteração em contas ou recompensas já pagas.
do $pets$
declare
  original jsonb; cfg jsonb; r record; idx int; caminho text[]; atual jsonb;
  fn text;
  de constant text := $de$where random()*q.um_em<vezes$de$;
  para constant text := $para$where random()*q.um_em < case when onde='bau' and q.id='fenix' then least(vezes,1) else vezes end$para$;
begin
  select valor into strict original from rp_pixel_private.cat_config where chave='pets' for update;
  cfg := original;
  for r in select * from (values
      ('fenix','bau',2284,40000),
      ('quimera','coroa',874650,3802190),
      ('dragao','hades',874650,3802190),
      ('dragao','hades2',699720,3041752)
    ) as alvos(pet,origem,antes,depois)
  loop
    select ord-1 into strict idx
      from jsonb_array_elements(cfg->'pets'->r.pet->'quedas') with ordinality as q(par,ord)
      where par->>0=r.origem;
    caminho := array['pets',r.pet,'quedas',idx::text,'1'];
    atual := cfg #> caminho;
    if atual is distinct from to_jsonb(r.antes) and atual is distinct from to_jsonb(r.depois) then
      raise exception 'Chance divergente de % em %',r.pet,r.origem;
    end if;
    cfg := jsonb_set(cfg,caminho,to_jsonb(r.depois),false);
  end loop;
  if cfg is distinct from original then
    update rp_pixel_private.cat_config set valor=cfg where chave='pets';
  end if;
  -- Apenas a Fênix do baú ignora os multiplicadores de grau e de pet.
  fn := pg_get_functiondef('rp_pixel_private.pet_sorteio(text,numeric)'::regprocedure);
  if strpos(fn,para)=0 then
    if array_length(string_to_array(fn,de),1) is distinct from 2 then
      raise exception 'Formato inesperado de pet_sorteio';
    end if;
    execute replace(fn,de,para);
  end if;
end $pets$;
