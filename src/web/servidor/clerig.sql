-- Libera a Clériga (clerig) no mundo online.
-- Também passa a repassar o gesto F, que o servidor descartava em todas as classes.
-- Já aplicado em produção em 17/12/2026 (migração libera_clerig_e_gesto_f). Não altera contas, personagens nem itens.
begin;

alter table rp_pixel_private.players drop constraint players_class_id_check;
alter table rp_pixel_private.players add constraint players_class_id_check
  check (class_id = any (array['glad','cent','arch','hammer','lance','pal','sam','mage','pyro','viking','dwarf','clerig']));

do $migra$
declare
  alvo oid; fonte text; antes text;
  trocas text[][] := array[
    ['not in (''glad'',''cent'',''arch'',''dwarf'',''viking'',''pyro'',''mage'',''sam'')',
     'not in (''glad'',''cent'',''arch'',''dwarf'',''viking'',''pyro'',''mage'',''sam'',''clerig'')'],
    ['payload->''gesture''->>''k'' in (''a'',''q'',''e'',''r'')',
     'payload->''gesture''->>''k'' in (''a'',''q'',''e'',''r'',''f'')'],
    ['when ''pyro'' then 3 when ''lance'' then 2',
     'when ''pyro'' then 3 when ''clerig'' then 3 when ''lance'' then 2']];
begin
  select p.oid into strict alvo from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'rp_pixel_private' and p.proname = 'world_command';
  fonte := pg_get_functiondef(alvo);
  for i in 1 .. array_length(trocas, 1) loop
    antes := fonte;
    if (length(fonte) - length(replace(fonte, trocas[i][1], ''))) / length(trocas[i][1]) <> 1 then
      raise exception 'Trecho % não encontrado uma única vez. Nada foi alterado.', i;
    end if;
    fonte := replace(fonte, trocas[i][1], trocas[i][2]);
  end loop;
  execute fonte;
end
$migra$;

commit;
