-- Aplicar após saque-unificado.sql. Apenas os pesos dos pets lendários em hunts e no baú de DG.
-- Atualização atômica, repetível e por origem. Nenhuma alteração em contas ou recompensas já pagas.
do $pets$
declare
  original jsonb; cfg jsonb; r record; idx int; caminho text[]; atual jsonb;
begin
  select valor into strict original from rp_pixel_private.cat_config where chave='pets' for update;
  cfg := original;
  for r in select * from (values
      ('fenix','bau',250,13321),
      ('dragao','hades',150000,874650),
      ('dragao','hades2',120000,699720),
      ('quimera','coroa',150000,874650)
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
end $pets$;
