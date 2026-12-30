-- Depois de pets-epicos-hunts.sql. Altera somente a Fênix do baú de DG.
do $fenix$
declare
  cfg jsonb; pos int; caminho text[]; atual jsonb;
begin
  perform set_config('lock_timeout','5s',true);
  select valor into strict cfg from rp_pixel_private.cat_config where chave='pets' for update;
  select ord-1 into strict pos
    from jsonb_array_elements(cfg#>'{pets,fenix,quedas}') with ordinality as t(v,ord)
    where v->>0='bau';
  caminho:=array['pets','fenix','quedas',pos::text,'1'];
  atual:=cfg#>caminho;
  if atual is distinct from to_jsonb(40000) and atual is distinct from to_jsonb(32000) then
    raise exception 'Rever a chance da Fênix no baú';
  end if;
  if atual is distinct from to_jsonb(32000) then
    update rp_pixel_private.cat_config set valor=jsonb_set(cfg,caminho,to_jsonb(32000),false)
      where chave='pets';
  end if;
end $fenix$;
