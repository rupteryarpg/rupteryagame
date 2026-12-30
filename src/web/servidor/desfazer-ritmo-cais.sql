-- Reverte o ajuste de afinidade das 20 hunts (níveis 55–100) e vida do Guarda do Cais.
-- Só muda os elementos declarados em hunts.json com o valor esperado. Mantém imunidades
-- de grupo, resistências, outras áreas, recompensas e itens. Pode ser repetido.
begin;
with fracas(id,el) as (values
    ('cs_cao','holy'),('cs_cao','fire'),
    ('cs_viuva','holy'),('cs_viuva','magic'),
    ('cs_guarda','holy'),('cs_guarda','nature'),
    ('fs_mastim','slash'),
    ('fs_besteiro','pierce'),
    ('fs_golem','blunt'),
    ('pd_pera','fire'),('pd_pera','slash'),
    ('pd_flor','fire'),('pd_flor','pierce'),
    ('pd_tronco','fire'),('pd_tronco','blunt'),
    ('sl_tesoura','blunt'),('sl_tesoura','nature'),
    ('sl_camarao','blunt'),('sl_camarao','ice'),
    ('sl_ermitao','blunt'),('sl_ermitao','magic'),
    ('mo_traca','fire'),('mo_traca','pierce'),
    ('mo_broca','fire'),('mo_broca','blunt'),
    ('mo_abade','fire'),('mo_abade','dark'),
    ('cv_faqueira','poison'),('cv_faqueira','pierce'),
    ('cv_atirador','poison'),('cv_atirador','ice'),
    ('cv_porteiro','poison'),('cv_porteiro','blunt'),
    ('ge_bode','fire'),('ge_bode','slash'),
    ('ge_foca','fire'),('ge_foca','pierce'),
    ('ge_urso','fire'),('ge_urso','blunt'),
    ('pi_brasinha','ice'),('pi_brasinha','blunt'),
    ('pi_chamine','ice'),('pi_chamine','pierce'),
    ('pi_carvoeiro','ice'),('pi_carvoeiro','magic'),
    ('te_bailarina','slash'),('te_bailarina','fire'),
    ('te_ponto','slash'),('te_ponto','magic'),
    ('te_rei','slash'),('te_rei','fire'),
    ('jo_cervo','holy'),('jo_cervo','blunt'),
    ('jo_coruja','holy'),('jo_coruja','blunt'),
    ('jo_coveiro','holy'),('jo_coveiro','fire'),
    ('es_picotador','ice'),('es_picotador','magic'),
    ('es_maquinista','ice'),('es_maquinista','holy'),
    ('es_passageira','ice'),('es_passageira','nature'),
    ('ba_ariete','blunt'),
    ('ba_garca','blunt'),('ba_garca','slash'),
    ('ba_carcereiro','blunt'),('ba_carcereiro','pierce'),
    ('en_vespa','dark'),('en_vespa','pierce'),
    ('en_louva','dark'),('en_louva','pierce'),
    ('en_escaravelho','dark'),('en_escaravelho','blunt'),
    ('mg_salamandra','ice'),('mg_salamandra','fire'),
    ('mg_ra','ice'),('mg_ra','pierce'),
    ('mg_sapo','ice'),('mg_sapo','slash'),
    ('ar_cao','slash'),('ar_cao','fire'),
    ('ar_escriba','slash'),('ar_escriba','holy'),
    ('ar_atlas','slash'),('ar_atlas','poison'),
    ('re_moreia','nature'),('re_moreia','poison'),
    ('re_raia','nature'),('re_raia','blunt'),
    ('re_peixe','nature'),('re_peixe','dark'),
    ('in_querubim','dark'),('in_querubim','ice'),
    ('in_serafim','dark'),('in_serafim','blunt'),
    ('in_penitente','dark'),('in_penitente','blunt'),
    ('po_chacal','holy'),('po_chacal','pierce'),
    ('po_olho','holy'),('po_olho','magic'),
    ('po_brutamontes','holy'),('po_brutamontes','ice'),
    ('os_raptor','blunt'),('os_raptor','fire'),
    ('os_mamute','blunt'),('os_mamute','holy'),
    ('os_tatu','blunt'),('os_tatu','nature'),
    ('bz_bolsa','magic'),('bz_bolsa','slash'),
    ('bz_tapete','magic'),('bz_tapete','fire'),
    ('bz_balanca','magic'),('bz_balanca','blunt')
), trocas as (
  select m.id,jsonb_object_agg(f.el,-50) novos
  from fracas f join rp_pixel_private.cat_criaturas m on m.id=f.id
  where m.resist->>f.el='-15' group by m.id
)
update rp_pixel_private.cat_criaturas m set resist=m.resist||t.novos
from trocas t where m.id=t.id;

update rp_pixel_private.cat_criaturas set unidades=1549, vida=1936
where id='cs_guarda' and unidades=859 and vida=1074;
-- Inclui as cópias privadas. Mantém a fração da vida e não ressuscita mortos.
update rp_pixel_private.olimpo_spawns s set maxhp=1549,
 hp=case when hp is null then null when hp<=0 then 0
         else least(1549,greatest(1,round(hp::numeric*1549/maxhp)::int)) end
where kind='cs_guarda' and maxhp=859
 and exists(select 1 from rp_pixel_private.cat_criaturas where id='cs_guarda' and unidades=1549 and vida=1936);

-- Retira só o trecho instalado. Mantém as demais mudanças da função.
do $mig$
declare
  src text:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  inicio text:=E'\n        -- inicio ritmo-cais';
  fim text:='        -- fim ritmo-cais';
  de int:=position(inicio in src);
  ate int:=position(fim in src);
begin
  if de=0 and ate=0 then return; end if;
  if de=0 or ate<=de then raise exception 'ritmo-cais: trecho incompleto'; end if;
  execute substr(src,1,de-1)||substr(src,ate+length(fim));
end $mig$;
commit;
