-- Espólio próprio de cada monstro (estilo Tibia): comum 30%, incomum 2–8% e um raro de 1 em 300 por hunt.
--  1. tabela cat_espolio (monstro, item, chance), fechada como as outras tabelas do catálogo;
--  2. premiar deixa de sortear um material qualquer e passa a sortear a lista do monstro; com a mochila cheia o espólio vira ouro;
--  3. itens novos de espólio e o Ovo de Azgarath (antes Ovo Dracônico) com o valor novo.
-- Se a função não tiver o trecho esperado, nada é aplicado. Rodar de novo não muda nada.
create table if not exists rp_pixel_private.cat_espolio(criatura text not null, item text not null, chance numeric not null, primary key(criatura,item));
alter table rp_pixel_private.cat_espolio enable row level security;
revoke all on rp_pixel_private.cat_espolio from public,anon,authenticated,service_role;
do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,int,int,int,boolean,text,int)'::regprocedure);
 if position('cat_espolio' in src)=0 then
  antes:=src;src:=replace(src,$a$    achado:=null;
    if abates%5=0 then achado:='ferro-ritual';
    elsif random()<least(1,.11*taxa) then
      select t.id into achado from rp_pixel_private.cat_itens t where t.kit and not t.eco and t.slot is null and t.base=t.id and t.nivel<=limite and t.raridade<=case when m.chefe then 5 else 2 end order by random() limit 1;
    end if;
$a$,$b$    achado:=null;
    if abates%5=0 then achado:='ferro-ritual'; end if;
    -- Espólio próprio do monstro: cada item da lista dele tem a sua chance. Com a mochila cheia, vira ouro pelo preço de venda.
    for i in select t.* from rp_pixel_private.cat_espolio e join rp_pixel_private.cat_itens t on t.id=e.item where e.criatura=premiar.criatura and random()<least(1,e.chance*taxa) loop
      if jsonb_array_length(c->'bag')>=espaco then ouro:=least(1000000000,ouro+i.venda);troca:=troca+i.venda;perdidos:=perdidos||to_jsonb(i.id);
      else c:=jsonb_set(c,'{bag}',(c->'bag')||to_jsonb(i.id));itens:=itens||to_jsonb(i.id); end if;
    end loop;
$b$);
  if src=antes then raise exception 'espólio: premiar mudou'; end if;
  execute src;
 end if;
 insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos)
 select id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos from jsonb_populate_recordset(null::rp_pixel_private.cat_itens,$j$[
{"id":"anel-de-morvane","eco":false,"kit":true,"base":"anel-de-morvane","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":1200,"venda":600,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":3,"atributos":{},"forja_custo":null},
{"id":"chifre-de-demonio","eco":false,"kit":true,"base":"chifre-de-demonio","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":300,"venda":150,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":0,"atributos":{},"forja_custo":null},
{"id":"chifre-de-satiro","eco":false,"kit":true,"base":"chifre-de-satiro","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":50,"venda":25,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":0,"atributos":{},"forja_custo":null},
{"id":"chifre-do-eclipse","eco":false,"kit":true,"base":"chifre-do-eclipse","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":140,"venda":70,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":0,"atributos":{},"forja_custo":null},
{"id":"cranio-de-nerethis","eco":false,"kit":true,"base":"cranio-de-nerethis","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":90,"venda":45,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":0,"atributos":{},"forja_custo":null},
{"id":"crina-de-centauro","eco":false,"kit":true,"base":"crina-de-centauro","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":160,"venda":80,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":0,"atributos":{},"forja_custo":null},
{"id":"dente-de-ratazana","eco":false,"kit":true,"base":"dente-de-ratazana","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":50,"venda":25,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":1,"atributos":{},"forja_custo":null},
{"id":"enxofre-de-vorgath","eco":false,"kit":true,"base":"enxofre-de-vorgath","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":280,"venda":140,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":0,"atributos":{},"forja_custo":null},
{"id":"escama-de-dragao","eco":false,"kit":true,"base":"escama-de-dragao","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":260,"venda":130,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":0,"atributos":{},"forja_custo":null},
{"id":"escama-de-gorgona","eco":false,"kit":true,"base":"escama-de-gorgona","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":220,"venda":110,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":0,"atributos":{},"forja_custo":null},
{"id":"ferradura-celeste","eco":false,"kit":true,"base":"ferradura-celeste","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":20000,"venda":10000,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":4,"atributos":{},"forja_custo":null},
{"id":"flauta-do-satiro","eco":false,"kit":true,"base":"flauta-do-satiro","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":6000,"venda":3000,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":4,"atributos":{},"forja_custo":null},
{"id":"gosma-de-ossyr","eco":false,"kit":true,"base":"gosma-de-ossyr","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":24,"venda":12,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":0,"atributos":{},"forja_custo":null},
{"id":"idolo-de-sylvaren","eco":false,"kit":true,"base":"idolo-de-sylvaren","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":1000,"venda":500,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":3,"atributos":{},"forja_custo":null},
{"id":"insignia-de-vigilmar","eco":false,"kit":true,"base":"insignia-de-vigilmar","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":1800,"venda":900,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":3,"atributos":{},"forja_custo":null},
{"id":"lasca-de-gargula","eco":false,"kit":true,"base":"lasca-de-gargula","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":180,"venda":90,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":0,"atributos":{},"forja_custo":null},
{"id":"lasca-de-golem","eco":false,"kit":true,"base":"lasca-de-golem","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":120,"venda":60,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":0,"atributos":{},"forja_custo":null},
{"id":"nucleo-de-ossyr","eco":false,"kit":true,"base":"nucleo-de-ossyr","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":3000,"venda":1500,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":3,"atributos":{},"forja_custo":null},
{"id":"olho-do-ciclope","eco":false,"kit":true,"base":"olho-do-ciclope","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":36000,"venda":18000,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":5,"atributos":{},"forja_custo":null},
{"id":"olho-sepulcral","eco":false,"kit":true,"base":"olho-sepulcral","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":12000,"venda":6000,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":4,"atributos":{},"forja_custo":null},
{"id":"osso-de-nerethis","eco":false,"kit":true,"base":"osso-de-nerethis","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":70,"venda":35,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":0,"atributos":{},"forja_custo":null},
{"id":"ovo-draconico","eco":false,"kit":true,"base":"ovo-draconico","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":60000,"venda":30000,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":5,"atributos":{},"forja_custo":null},
{"id":"pena-de-harpia","eco":false,"kit":true,"base":"pena-de-harpia","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":30,"venda":15,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":0,"atributos":{},"forja_custo":null},
{"id":"rabo-de-ratazana","eco":false,"kit":true,"base":"rabo-de-ratazana","loja":null,"mana":null,"maos":0,"slot":null,"fonte":null,"forja":null,"grupo":null,"nivel":1,"preco":6,"venda":3,"chance":null,"eco_de":null,"classes":["arch","cent","clerig","dwarf","glad","hammer","lance","mage","pal","pyro","sam","viking"],"premium":false,"raridade":0,"atributos":{},"forja_custo":null}
]$j$::jsonb)
 on conflict (id) do update set base=excluded.base,slot=excluded.slot,nivel=excluded.nivel,classes=excluded.classes,maos=excluded.maos,kit=excluded.kit,premium=excluded.premium,eco=excluded.eco,eco_de=excluded.eco_de,fonte=excluded.fonte,chance=excluded.chance,raridade=excluded.raridade,grupo=excluded.grupo,loja=excluded.loja,preco=excluded.preco,venda=excluded.venda,forja=excluded.forja,forja_custo=excluded.forja_custo,mana=excluded.mana,atributos=excluded.atributos;
 delete from rp_pixel_private.cat_espolio;
 insert into rp_pixel_private.cat_espolio(criatura,item,chance) values
  ('blood','barra-de-ouro',0.025),
  ('blood','chifre-de-demonio',0.3),
  ('blood','pluma-de-fenix',0.01),
  ('fly','barra-de-ouro',0.02),
  ('fly','enxofre-de-vorgath',0.3),
  ('hammer','barra-de-cobre',0.04),
  ('hammer','insignia-de-vigilmar',0.00333),
  ('hammer','rolo-de-couro',0.3),
  ('kob','barra-de-cobre',0.04),
  ('kob','dente-de-kobold',0.3),
  ('kob','idolo-de-sylvaren',0.00333),
  ('lance','rolo-de-couro',0.3),
  ('liz','couro-de-lagarto',0.3),
  ('liz','escama-rubra',0.04),
  ('pal','barra-de-cobre',0.04),
  ('pal','rolo-de-couro',0.3),
  ('tiny','barra-de-ouro',0.02),
  ('tiny','chifre-de-demonio',0.3),
  ('w_centaur','crina-de-centauro',0.3),
  ('w_centaur','ferradura-celeste',0.00333),
  ('w_centaur','minerio-celeste',0.04),
  ('w_cerberus','barra-de-ouro',0.02),
  ('w_cerberus','chifre-de-demonio',0.3),
  ('w_cyclops','lasca-de-gargula',0.3),
  ('w_cyclops','olho-do-ciclope',0.00333),
  ('w_cyclops','safira-da-mare',0.02),
  ('w_drake','escama-de-dragao',0.3),
  ('w_drake','ovo-draconico',0.0025),
  ('w_drake','rocha-de-brasa',0.04),
  ('w_gargoyle','lasca-de-gargula',0.3),
  ('w_gargoyle','rubi-de-sangue',0.02),
  ('w_golem','lasca-de-golem',0.3),
  ('w_golem','minerio-celeste',0.04),
  ('w_gorgon1','escama-de-gorgona',0.3),
  ('w_gorgon1','esmeralda-real',0.02),
  ('w_harpy','pena-de-harpia',0.3),
  ('w_harpy','pena-de-pavao',0.04),
  ('w_imp','barra-de-ouro',0.02),
  ('w_imp','enxofre-de-vorgath',0.3),
  ('w_orc','barra-de-prata',0.04),
  ('w_orc','osso-de-nerethis',0.3),
  ('w_rat','rabo-de-ratazana',0.3),
  ('w_rat_gigante','anel-de-morvane',0.00333),
  ('w_rat_gigante','dente-de-ratazana',0.08),
  ('w_rat_gigante','rabo-de-ratazana',0.3),
  ('w_satyr','chifre-de-satiro',0.3),
  ('w_satyr','perola-da-enseada',0.04),
  ('w_satyr2','chifre-do-eclipse',0.3),
  ('w_satyr2','minerio-celeste',0.04),
  ('w_satyr3','chifre-de-satiro',0.3),
  ('w_satyr3','flauta-do-satiro',0.00333),
  ('w_satyr3','perola-da-enseada',0.04),
  ('w_skeleton','barra-de-prata',0.04),
  ('w_skeleton','osso-de-nerethis',0.3),
  ('w_skull','barra-de-prata',0.04),
  ('w_skull','cranio-de-nerethis',0.3),
  ('w_slime','gosma-de-ossyr',0.3),
  ('w_slime_azul','gosma-de-ossyr',0.3),
  ('w_slime_azul','nucleo-de-ossyr',0.00333),
  ('w_slime_azul','perola-da-enseada',0.04),
  ('w_watcher','barra-de-prata',0.04),
  ('w_watcher','olho-sepulcral',0.00333),
  ('w_watcher','seda-da-penumbra',0.3),
  ('w_witch','cristais-do-norte',0.02),
  ('w_witch','seda-da-penumbra',0.3);
end $migration$;
