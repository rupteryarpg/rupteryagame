-- Depois de pets-hunts-chefes.sql. Chance base de 1 em 2.500.000 por abate elegível.
-- Apenas as oito origens de hunt dos pets épicos. Preserva chefes e todas as outras raridades.
do $pets$
declare
  cfg jsonb; alvo record; idx int; caminho text[];
begin
  perform set_config('lock_timeout','5s',true);
  select valor into strict cfg from rp_pixel_private.cat_config where chave='pets' for update;
  for alvo in select * from (values
    ('cerbero','hades'),('cerbero','hades2'),('cerbero','estige'),('leao','muralhas'),
    ('touro','templo'),('grifo','coroa'),('pegaso','harpias'),('pegaso','ceu')
  ) as alvos(id,origem)
  loop
    select ord-1 into strict idx from jsonb_array_elements(cfg->'pets'->alvo.id->'quedas') with ordinality t(v,ord)
    where v->>0=alvo.origem;
    caminho:=array['pets',alvo.id,'quedas',idx::text,'1'];
    if (cfg->'pets'->alvo.id->>'rank') is distinct from '3'
      or ((cfg #> caminho) is distinct from '200000'::jsonb and (cfg #> caminho) is distinct from '2500000'::jsonb)
    then raise exception 'Rever taxa de % em %',alvo.id,alvo.origem; end if;
    cfg:=jsonb_set(cfg,caminho,'2500000'::jsonb,false);
  end loop;
  update rp_pixel_private.cat_config set valor=cfg where chave='pets' and valor is distinct from cfg;
end $pets$;
