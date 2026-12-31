-- Prévia. Aplicar após farm-offline, recompra-offline e pets. Uma resolução por ausência.
begin;
-- Dano e composição de cada ataque extraídos de MOB_TYPES e monsterTypes.
insert into rp_pixel_private.cat_config(chave,valor) values ('risco_offline',
$dados${"ativo":true,"base":0.105,"mobs":{"w_rat":[9,{"pierce":100}],"w_rat_gigante":[21,{"pierce":70,"poison":30}],"w_slime":[29,{"blunt":40,"poison":60}],"w_slime_azul":[46,{"blunt":40,"ice":60}],"liz":[33,{"pierce":75,"poison":25}],"kob":[46,{"slash":100}],"fly":[362,{"fire":100}],"tiny":[330,{"blunt":60,"fire":40}],"blood":[390,{"slash":60,"fire":40}],"inf_condenado":[291,{"blunt":70,"fire":30}],"inf_diabrete":[319,{"fire":100}],"inf_cranio":[330,{"fire":100}],"inf_olho":[347,{"fire":100}],"inf_ardente":[362,{"blunt":40,"fire":60}],"inf_anciao":[390,{"fire":100}],"pg_mosca":[265,{"pierce":60,"poison":40}],"pg_inchado":[282,{"poison":100}],"pg_varejeira":[304,{"pierce":55,"poison":45}],"pg_putrido":[325,{"poison":100}],"inf_cabeca":[398,{"fire":100}],"inf_retorcido":[407,{"slash":55,"fire":45}],"inf_vela":[416,{"fire":100}],"inf_azul":[424,{"slash":30,"fire":70}],"inf_cranio_azul":[433,{"fire":100}],"inf_arvore":[443,{"fire":100}],"inf_mina":[452,{"blunt":30,"fire":70}],"inf_krampus":[465,{"fire":100}],"inf_caldeirao":[480,{"fire":100}],"lance":[76,{"pierce":100}],"hammer":[102,{"blunt":100}],"pal":[89,{"slash":100}],"w_orc":[110,{"blunt":60,"dark":40}],"w_witch":[132,{"poison":60,"dark":40}],"w_wolf":[50,{"slash":100}],"w_harpy":[41,{"pierce":60,"magic":40}],"w_skeleton":[84,{"slash":60,"dark":40}],"w_skull":[102,{"poison":70,"dark":30}],"w_watcher":[119,{"dark":100}],"w_mimic":[56,{"pierce":100}],"w_eye":[63,{"dark":100}],"w_gargoyle":[205,{"blunt":70,"poison":30}],"w_satyr":[59,{"pierce":60,"holy":40}],"w_centaur":[192,{"pierce":65,"ice":35}],"w_cyclops":[274,{"blunt":80,"poison":20}],"w_drake":[291,{"fire":100}],"w_imp":[319,{"fire":100}],"w_satyr1":[59,{"pierce":100}],"w_satyr2":[166,{"pierce":50,"ice":50}],"w_satyr3":[76,{"magic":60,"holy":40}],"w_golem":[140,{"blunt":75,"ice":25}],"w_cerberus":[347,{"pierce":50,"fire":50}],"w_gorgon1":[239,{"poison":100}],"w_gorgon2":[274,{"dark":100}],"w_gorgon3":[274,{"slash":100}],"w_harpy_tempestade":[213,{"pierce":60,"magic":40}],"w_satyr_ventos":[222,{"pierce":50,"ice":50}],"w_centaur_celeste":[231,{"pierce":65,"ice":35}],"w_gryphon_nuvens":[239,{"pierce":100}],"w_harpy_dourada":[248,{"pierce":60,"magic":40}],"w_gargoyle_solar":[261,{"blunt":70,"poison":30}],"w_gryphon_aurora":[274,{"pierce":100}],"w_gryphon_solar":[287,{"pierce":100}],"w_satyr_atrio":[110,{"pierce":60,"holy":40}],"w_centaur_patio":[41,{"pierce":65,"ice":35}],"w_cyclops_patio":[48,{"blunt":80,"poison":20}],"w_minotaur_patio":[52,{"blunt":100}],"w_centaur_templo":[56,{"pierce":65,"ice":35}],"w_cyclops_templo":[63,{"blunt":80,"poison":20}],"w_minotaur_templo":[67,{"blunt":100}],"w_centaur_labirinto":[69,{"pierce":65,"ice":35}],"w_cyclops_labirinto":[74,{"blunt":80,"poison":20}],"w_minotaur_labirinto":[78,{"blunt":100}],"w_asterio":[82,{"blunt":100}],"w_skeleton_cripta":[29,{"slash":60,"dark":40}],"w_skull_cripta":[33,{"poison":70,"dark":30}],"w_rider_cripta":[41,{"dark":100}],"w_eye_fenda":[20,{"dark":100}],"w_satyr_fenda":[50,{"pierce":60,"holy":40}],"w_cyclops_fenda":[52,{"blunt":80,"poison":20}],"w_satyr3_fenda":[61,{"blunt":65,"magic":35}],"w_mimic_fenda":[63,{"pierce":100}],"w_orc_fenda":[82,{"blunt":60,"dark":40}],"w_centaur_fenda":[84,{"pierce":65,"ice":35}],"w_skeleton_fenda":[93,{"slash":60,"dark":40}],"w_gorgon1_fenda":[95,{"poison":100}],"w_wolf_fenda":[104,{"slash":100}],"w_harpy_fenda":[106,{"pierce":60,"magic":40}],"w_rat_fenda":[16,{"pierce":70,"poison":30}],"w_ratazana_fenda":[28,{"pierce":70,"poison":30}],"w_slime_fenda":[28,{"blunt":40,"poison":60}],"w_raptor_fenda":[39,{"slash":100}],"w_dilo_fenda":[41,{"pierce":50,"poison":50}],"d_raptor":[72,{"slash":100}],"d_dilo":[72,{"poison":100}],"d_trik":[72,{"blunt":100}],"cp_sino":[72,{"pierce":70,"dark":30}],"cp_pavio":[72,{"fire":75,"dark":25}],"cp_gargula":[72,{"blunt":70,"poison":30}],"ea_pinca":[72,{"slash":70,"blunt":30}],"ea_draco":[72,{"ice":65,"pierce":35}],"ea_cofre":[72,{"pierce":65,"dark":35}],"nx_errante":[72,{"slash":100}],"nx_veloz":[72,{"slash":65,"pierce":35}],"nx_cuspidor":[72,{"poison":100}],"cs_cao":[88,{"pierce":100}],"cs_viuva":[132,{"dark":100}],"cs_guarda":[140,{"blunt":100}],"fs_mastim":[88,{"pierce":100}],"fs_besteiro":[132,{"pierce":100}],"fs_golem":[140,{"blunt":100}],"pd_pera":[102,{"pierce":100}],"pd_flor":[142,{"nature":100}],"pd_tronco":[151,{"blunt":100}],"sl_tesoura":[95,{"slash":100}],"sl_camarao":[142,{"pierce":100}],"sl_ermitao":[151,{"blunt":100}],"mo_traca":[118,{"dark":100}],"mo_broca":[138,{"pierce":100}],"mo_abade":[162,{"holy":100}],"cv_faqueira":[103,{"slash":100}],"cv_atirador":[153,{"pierce":100}],"cv_porteiro":[162,{"blunt":100}],"ge_bode":[111,{"blunt":100}],"ge_foca":[164,{"ice":100}],"ge_urso":[173,{"slash":100}],"pi_brasinha":[111,{"fire":100}],"pi_chamine":[164,{"fire":100}],"pi_carvoeiro":[173,{"blunt":100}],"te_bailarina":[118,{"pierce":100}],"te_ponto":[175,{"pierce":100}],"te_rei":[183,{"blunt":100}],"jo_cervo":[118,{"pierce":100}],"jo_coruja":[175,{"dark":100}],"jo_coveiro":[183,{"slash":100}],"es_picotador":[143,{"slash":100}],"es_maquinista":[167,{"fire":100}],"es_passageira":[194,{"dark":100}],"ba_ariete":[125,{"blunt":100}],"ba_garca":[185,{"pierce":100}],"ba_carcereiro":[194,{"slash":100}],"en_vespa":[133,{"poison":100}],"en_louva":[196,{"holy":100}],"en_escaravelho":[205,{"blunt":100}],"mg_salamandra":[133,{"nature":100}],"mg_ra":[196,{"poison":100}],"mg_sapo":[205,{"blunt":100}],"ar_cao":[141,{"slash":100}],"ar_escriba":[207,{"magic":100}],"ar_atlas":[213,{"blunt":100}],"re_moreia":[141,{"pierce":100}],"re_raia":[207,{"ice":100}],"re_peixe":[213,{"magic":100}],"in_querubim":[148,{"fire":100}],"in_serafim":[218,{"holy":100}],"in_penitente":[222,{"blunt":100}],"po_chacal":[148,{"dark":100}],"po_olho":[218,{"dark":100}],"po_brutamontes":[222,{"fire":100}],"os_raptor":[153,{"slash":100}],"os_mamute":[198,{"pierce":100}],"os_tatu":[222,{"blunt":100}],"bz_bolsa":[153,{"pierce":100}],"bz_tapete":[220,{"poison":100}],"bz_balanca":[222,{"blunt":100}]}}$dados$::jsonb) on conflict(chave) do nothing;

-- Preserva as ausências que já estavam em andamento quando o risco foi ativado.
update rp_pixel_private.cat_config set valor=valor||jsonb_build_object('desde',extract(epoch from clock_timestamp()))
 where chave='risco_offline' and not (valor ? 'desde');

-- Intensidade de golpes letais por hora. É um modelo de risco, não uma luta quadro a quadro.
create or replace function rp_pixel_private.offline_perigo(f jsonb,lv int,o jsonb,ritmo numeric,imb jsonb)
returns double precision language plpgsql stable set search_path='' as $fn$
declare cfg jsonb; cal jsonb; m record; a jsonb; b jsonb; x numeric; mult numeric; golpe numeric; dano numeric:=0; vida numeric:=0; n numeric:=0;
 parte record; fis boolean; red numeric; hp numeric; atk numeric; exposicao numeric; ataques numeric; fracao numeric; pot numeric;
begin
 select valor into cfg from rp_pixel_private.cat_config where chave='risco_offline';
 select valor->'nivel' into cal from rp_pixel_private.cat_config where chave='calibragem';
 if not coalesce((cfg->>'ativo')::boolean,false) or coalesce((o->>'s')::numeric,0)<=0 then return 0;end if;
 for m in select i.id,i.nivel,i.vida,e.value::numeric qtd,cfg->'mobs'->i.id z from jsonb_each_text(o->'n') e
   join rp_pixel_private.cat_criaturas i on i.id=e.key where not i.chefe and e.value::numeric>0 loop
  mult:=1;a:=null;
  if coalesce((cal->>'ligado')::boolean,false) then
   x:=case when m.nivel>lv then m.nivel-lv-greatest((cal->>'folga')::numeric+greatest(0,floor(((cal->>'novato')::int-lv)/2.0)),floor(lv*(cal->>'folgaPct')::numeric/100))
     else lv-m.nivel-(cal->>'folgaAbaixo')::numeric end;
   if x>0 then
    for b in select value from jsonb_array_elements(cal->(case when m.nivel>lv then 'acima' else 'abaixo' end)) loop
     mult:=(b->>1)::numeric/100;
     if a is not null and x<=(b->>0)::numeric then
      mult:=((a->>1)::numeric+((b->>1)::numeric-(a->>1)::numeric)*(x-(a->>0)::numeric)/((b->>0)::numeric-(a->>0)::numeric))/100;exit;
     end if;a:=b;
    end loop;
   end if;
  end if;
  golpe:=0;
  for parte in select key,value::numeric pct from jsonb_each_text(coalesce(m.z->1,'{"physical":100}')) loop
   fis:=parte.key in('slash','pierce','blunt','physical');
   red:=case when fis then .06*coalesce((imb->>'physical')::int,0) when parte.key in ('dark','death') then .08*coalesce((imb->>'death')::int,0) else .06*coalesce((imb->>'element')::int,0) end;
   golpe:=golpe+coalesce((m.z->>0)::numeric,2*m.nivel)*1.1*mult*parte.pct/(100+greatest(0,(f->>(case when fis then 'def' else 'mdef' end))::numeric))
     *(1-least(75,greatest(-100,coalesce((f->'resist'->>parte.key)::numeric,0)))/100)*(1-red);
  end loop;
  n:=n+m.qtd;dano:=dano+m.qtd*golpe;vida:=vida+m.qtd*m.vida;
 end loop;
 if n<=0 then return 0;end if;
 hp:=greatest(1,(f->>'hp')::numeric)+6*(coalesce((f->>'vidaseg')::numeric,0)+3*coalesce((imb->>'vitality')::int,0));
 atk:=greatest(1,(f->>'atk')::numeric)*coalesce((f->>'poder')::numeric,1)*(1+coalesce((f->>'crit')::numeric,0)/200);
 ataques:=vida/n/atk*coalesce((f->>'ritmo')::numeric,1);
 fracao:=dano/n/hp*(1-least(30,coalesce((f->>'esquiva')::numeric,0))/100)*(1-least(50,coalesce((f->>'bloqueio')::numeric,0))/200);
 select coalesce(sum(value::numeric),0) into pot from jsonb_each_text(o->'p') where key='pots' or key like 'pocao-de-vida%';
 exposicao:=n*3600*ritmo/(o->>'s')::numeric;
 -- 500 abates/h, golpe médio de 4% da vida e 4s por inimigo são as referências da prévia.
 return least(60,(cfg->>'base')::numeric*(exposicao/500)*power(fracao/.04,4)*greatest(.35,least(3,ataques/4))*(1+least(2,pot/n)));
end $fn$;

create or replace function rp_pixel_private.offline_marcas(me uuid,ch text,c jsonb) returns jsonb language sql stable set search_path='' as $fn$
 select coalesce(jsonb_object_agg(escolha,n),'{}'::jsonb) from (
 select w.marks->e.value->>'choice' escolha,count(*) n from rp_pixel_private.star_wallets w
 cross join lateral jsonb_each_text(c#>'{starKeys,equipment}') e
 join rp_pixel_private.cat_itens i on i.id=c->'equipment'->>e.key
 where w.owner_id=me and w.hero=ch and w.marks->e.value->>'piece'=i.base and w.marks->e.value->>'slot'=i.slot
 and (w.marks->e.value->>'resta')::numeric>0 and w.marks->e.value->>'choice' is not null group by 1) m
$fn$;

-- Primeiro evento de um processo de Poisson. A Fênix pode salvar de novo após a recarga.
create or replace function rp_pixel_private.offline_destino(taxa double precision,limite numeric,pet jsonb)
returns jsonb language plpgsql volatile set search_path='' as $fn$
declare s double precision:=0; volta double precision:=0; salvou int:=0;
begin
 if taxa<=0 or limite<=0 then return '{}';end if;
 loop
  s:=s-ln(1-random())*3600/taxa;
  if s>=limite then return jsonb_build_object('salvou',salvou);end if;
  if coalesce((pet->>'ressuscita')::numeric,0)>0 and s>=volta then
   salvou:=salvou+1;volta:=s+greatest(1,coalesce((pet->>'espera_ressuscita')::numeric,600));
  else return jsonb_build_object('em',greatest(1,ceil(s)),'salvou',salvou);end if;
 end loop;
end $fn$;
revoke all on function rp_pixel_private.offline_perigo(jsonb,int,jsonb,numeric,jsonb),rp_pixel_private.offline_marcas(uuid,text,jsonb),rp_pixel_private.offline_destino(double precision,numeric,jsonb) from public,anon,authenticated;

do $patch$
declare src text:=pg_get_functiondef('rp_pixel_private.offline_pagar(uuid,timestamptz)'::regprocedure); v text[];
begin
 if strpos(src,'offline_destino(')>0 then return;end if;
 foreach v slice 1 in array array[
 [$a$  sai numeric; fora numeric;$a$,$b$  sorte_off jsonb; penalidade jsonb;
  sai numeric; fora numeric;$b$],
 [$a$  -- 2. As poções bebidas:$a$,$b$  -- Os limites de estoque, recompra e estamina já foram aplicados.
  if sai >= (select (k.valor->>'desde')::numeric from rp_pixel_private.cat_config k where k.chave='risco_offline') then
    sorte_off:=rp_pixel_private.offline_destino(rp_pixel_private.offline_perigo(f,lv,o,ritmo,rp_pixel_private.offline_marcas(me,ch,c)),dura,f->'pet');
  end if;
  if sorte_off ? 'em' then dura:=least(dura,(sorte_off->>'em')::numeric);fim:='morte';end if;
  -- 2. As poções bebidas:$b$],
 [$a$  update rp_pixel_private.world_accounts w set data=jsonb_set(w.data,array['characters',ch],c)$a$,$b$  if fim='morte' then
    select d.heroi,d.detalhe into c,penalidade from rp_pixel_private.custo_morte(c) d;
    lv:=(c->>'level')::int;
    -- Morte já paga. A próxima medição usa a mesma janela de morte recente do online.
    update rp_pixel_private.combate set estado=estado||jsonb_build_object('morte',jsonb_build_object('em',sai+dura,'detalhe',penalidade),'vivo_em',extract(epoch from t)),ficha_ate=t where user_id=me;
    resumo:=resumo||jsonb_build_object('morte',penalidade);
  end if;
  resumo:=resumo||jsonb_build_object('salvou',coalesce((sorte_off->>'salvou')::int,0));
  update rp_pixel_private.world_accounts w set data=jsonb_set(w.data,array['characters',ch],c)$b$]
 ] loop
  if array_length(string_to_array(src,v[1]),1) is distinct from 2 then raise exception 'offline_pagar incompatível: %',v[1];end if;
  src:=replace(src,v[1],v[2]);
 end loop;
 execute src;
end $patch$;
commit;
