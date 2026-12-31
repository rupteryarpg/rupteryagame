-- Após saque-mapas e set-completo. Não regrava contas, mochilas nem exemplares.
begin;
create temporary table itens_fenda (like rp_pixel_private.cat_itens) on commit drop;
insert into itens_fenda(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos)
select l[1],l[1],nullif(l[2],''),l[3]::int,g.c,coalesce(nullif(l[5],'')::int,0),l[6] like '%k%',l[6] like '%p%',l[6] like '%e%',nullif(l[14],''),nullif(l[12],''),nullif(l[13],'')::numeric,l[7]::int,
 case when l[6] like '%c%' then 'Consumíveis' end,case l[8] when 'c' then 'catalogo' when 'e' then 'encantadora' end,l[9]::int,coalesce(nullif(l[10],'')::int,l[9]::int/2),null,null,nullif(l[11],'')::int,coalesce(nullif(l[15],''),'{}')::jsonb
from regexp_split_to_table($itens$anel-fenda-arch-100|ring|100|3||k|4||15000|||fenda:q_fera|0.0005||{"atk":28,"crit":8,"fisico":11,"roubo":3,"hp":233}
anel-fenda-arch-85|ring|85|3||k|4||12000|||fenda:q_fera|0.005||{"atk":27,"crit":8,"fisico":11,"roubo":3,"hp":220}
anel-fenda-cent-100|ring|100|33||k|4||15000|||fenda:q_gosma|0.0005||{"atk":27,"hp":413,"fisico":11,"mp":156,"resist":{"nature":9}}
anel-fenda-cent-85|ring|85|33||k|4||12000|||fenda:q_gosma|0.005||{"atk":26,"hp":391,"fisico":11,"mp":147,"resist":{"nature":9}}
anel-fenda-clerig-100|ring|100|24||k|4||15000|||fenda:q_fera|0.0005||{"atk":16,"mp":223,"cura":60,"roubo":3,"crit":5,"resist":{"nature":9},"magico":3}
anel-fenda-clerig-85|ring|85|24||k|4||12000|||fenda:q_fera|0.005||{"atk":15,"mp":213,"cura":58,"roubo":3,"crit":5,"resist":{"nature":9},"magico":3}
anel-fenda-dwarf-100|ring|100|29||k|4||15000|||fenda:q_gosma|0.0005||{"atk":28,"critdano":15,"fisico":11,"crit":5,"mp":156,"hp":233}
anel-fenda-dwarf-85|ring|85|29||k|4||12000|||fenda:q_gosma|0.005||{"atk":27,"critdano":15,"fisico":11,"crit":5,"mp":147,"hp":220}
anel-fenda-glad-100|ring|100|25||k|4||15000|||fenda:q_gosma|0.0005||{"atk":27,"hp":413,"fisico":11,"mp":156,"resist":{"nature":9}}
anel-fenda-glad-85|ring|85|25||k|4||12000|||fenda:q_gosma|0.005||{"atk":26,"hp":391,"fisico":11,"mp":147,"resist":{"nature":9}}
anel-fenda-mage-100|ring|100|27||k|4||15000|||fenda:q_fera|0.0005||{"atk":16,"mp":223,"magico":8,"resist":{"poison":9},"crit":5,"roubo":3}
anel-fenda-mage-85|ring|85|27||k|4||12000|||fenda:q_fera|0.005||{"atk":15,"mp":213,"magico":8,"resist":{"poison":9},"crit":5,"roubo":3}
anel-fenda-monk-100|ring|100|23||k|4||15000|||fenda:q_gosma|0.0005||{"atk":27,"haste":5,"fisico":11,"roubo":3,"resist":{"nature":9},"crit":5}
anel-fenda-monk-85|ring|85|23||k|4||12000|||fenda:q_gosma|0.005||{"atk":26,"haste":5,"fisico":11,"roubo":3,"resist":{"nature":9},"crit":5}
anel-fenda-pyro-100|ring|100|28||k|4||15000|||fenda:q_fera|0.0005||{"atk":14,"mp":192,"crit":10,"resist":{"magic":9},"hp":233,"magico":3}
anel-fenda-pyro-85|ring|85|28||k|4||12000|||fenda:q_fera|0.005||{"atk":13,"mp":183,"crit":10,"resist":{"magic":9},"hp":220,"magico":3}
anel-fenda-sam-100|ring|100|5||k|4||15000|||fenda:q_gosma|0.0005||{"atk":28,"critdano":15,"fisico":11,"crit":5,"mp":156,"hp":233}
anel-fenda-sam-85|ring|85|5||k|4||12000|||fenda:q_gosma|0.005||{"atk":27,"critdano":15,"fisico":11,"crit":5,"mp":147,"hp":220}
anel-fenda-viking-100|ring|100|26||k|4||15000|||fenda:q_fera|0.0005||{"atk":28,"roubo":3,"fisico":11,"hp":233,"resist":{"fire":9},"mp":156}
anel-fenda-viking-85|ring|85|26||k|4||12000|||fenda:q_fera|0.005||{"atk":27,"roubo":3,"fisico":11,"hp":220,"resist":{"fire":9},"mp":147}
arma-fenda-arch-100|weapon|100|3|2|k|4||15000|||fenda:q_tirano|0.0005||{"atk":147,"bonus":{"dark":78},"kind":"pierce","crit":8,"fisico":8,"roubo":3}
arma-fenda-arch-85|weapon|85|3|2|k|4||12000|||fenda:q_tirano|0.005||{"atk":144,"bonus":{"dark":78},"kind":"pierce","crit":8,"fisico":8,"roubo":3}
arma-fenda-cent-100|weapon|100|33|1|k|4||15000|||fenda:q_colosso|0.0005||{"atk":106,"bonus":{"holy":70},"kind":"slash","crit":8,"haste":5,"roubo":3}
arma-fenda-cent-85|weapon|85|33|1|k|4||12000|||fenda:q_colosso|0.005||{"atk":103,"bonus":{"holy":70},"kind":"slash","crit":8,"haste":5,"roubo":3}
arma-fenda-clerig-100|weapon|100|24|1|k|4||15000|||fenda:q_maestro|0.0005||{"atk":106,"bonus":{"holy":70},"kind":"holy","crit":8,"roubo":3,"mp":24}
arma-fenda-clerig-85|weapon|85|24|1|k|4||12000|||fenda:q_maestro|0.005||{"atk":104,"bonus":{"holy":70},"kind":"holy","crit":8,"roubo":3,"mp":24}
arma-fenda-dwarf-100|weapon|100|29|2|k|4||15000|||fenda:q_acougueiro|0.0005||{"atk":147,"bonus":{"fire":78},"kind":"slash","crit":3,"haste":5,"fisico":8,"roubo":3}
arma-fenda-dwarf-85|weapon|85|29|2|k|4||12000|||fenda:q_acougueiro|0.005||{"atk":143,"bonus":{"fire":78},"kind":"slash","crit":3,"haste":5,"fisico":8,"roubo":3}
arma-fenda-glad-100|weapon|100|25|1|k|4||15000|||fenda:q_campeao|0.0005||{"atk":106,"bonus":{"holy":70},"kind":"slash","crit":8,"haste":5,"roubo":3}
arma-fenda-glad-85|weapon|85|25|1|k|4||12000|||fenda:q_campeao|0.005||{"atk":103,"bonus":{"holy":70},"kind":"slash","crit":8,"haste":5,"roubo":3}
arma-fenda-mage-100|weapon|100|27|1|k|4||15000|||fenda:q_tecelao|0.0005||{"atk":106,"bonus":{"dark":70},"kind":"magic","crit":8,"haste":5,"mp":24}
arma-fenda-mage-85|weapon|85|27|1|k|4||12000|||fenda:q_tecelao|0.005||{"atk":105,"bonus":{"dark":70},"kind":"magic","crit":8,"haste":5,"mp":24}
arma-fenda-monk-100|weapon|100|23|2|k|4||15000|||fenda:q_leviata|0.0005||{"atk":147,"bonus":{"holy":78},"kind":"blunt","crit":8,"haste":5,"roubo":3}
arma-fenda-monk-85|weapon|85|23|2|k|4||12000|||fenda:q_leviata|0.005||{"atk":143,"bonus":{"holy":78},"kind":"blunt","crit":8,"haste":5,"roubo":3}
arma-fenda-pyro-100|weapon|100|28|1|k|4||15000|||fenda:d_rex|0.0005||{"atk":106,"bonus":{"fire":70},"kind":"magic","crit":8,"roubo":3,"mp":24}
arma-fenda-pyro-85|weapon|85|28|1|k|4||12000|||fenda:d_rex|0.005||{"atk":104,"bonus":{"fire":70},"kind":"magic","crit":8,"roubo":3,"mp":24}
arma-fenda-sam-100|weapon|100|5|2|k|4||15000|||fenda:q_fera|0.0005||{"atk":147,"bonus":{"dark":78},"kind":"slash","crit":3,"haste":5,"fisico":8,"roubo":3}
arma-fenda-sam-85|weapon|85|5|2|k|4||12000|||fenda:q_fera|0.005||{"atk":143,"bonus":{"dark":78},"kind":"slash","crit":3,"haste":5,"fisico":8,"roubo":3}
arma-fenda-viking-100|weapon|100|26|1|k|4||15000|||fenda:q_carrasco|0.0005||{"atk":106,"bonus":{"holy":70},"kind":"slash","crit":8,"fisico":8,"haste":5}
arma-fenda-viking-85|weapon|85|26|1|k|4||12000|||fenda:q_carrasco|0.005||{"atk":103,"bonus":{"holy":70},"kind":"slash","crit":8,"fisico":8,"haste":5}
botas-fenda-arch-100|boots|100|3||k|4||15000|||fenda:q_gosma|0.0005||{"resist":{"poison":9},"capacity":3,"hp":404,"move":4,"def":38}
botas-fenda-arch-85|boots|85|3||k|4||12000|||fenda:q_gosma|0.005||{"resist":{"poison":9},"capacity":3,"hp":383,"move":4,"def":36}
botas-fenda-cent-100|boots|100|33||k|4||15000|||fenda:q_fera|0.0005||{"resist":{"magic":9},"capacity":3,"hp":404,"move":4,"def":44}
botas-fenda-cent-85|boots|85|33||k|4||12000|||fenda:q_fera|0.005||{"resist":{"magic":9},"capacity":3,"hp":383,"move":4,"def":41}
botas-fenda-clerig-100|boots|100|24||k|4||15000|||fenda:q_tirano|0.0005||{"resist":{"magic":9},"capacity":3,"hp":404,"move":4,"mdef":46}
botas-fenda-clerig-85|boots|85|24||k|4||12000|||fenda:q_tirano|0.005||{"resist":{"magic":9},"capacity":3,"hp":383,"move":4,"mdef":43}
botas-fenda-dwarf-100|boots|100|29||k|4||15000|||fenda:q_fera|0.0005||{"resist":{"holy":9},"capacity":3,"hp":404,"move":4,"def":44}
botas-fenda-dwarf-85|boots|85|29||k|4||12000|||fenda:q_fera|0.005||{"resist":{"holy":9},"capacity":3,"hp":383,"move":4,"def":41}
botas-fenda-glad-100|boots|100|25||k|4||15000|||fenda:q_tirano|0.0005||{"resist":{"magic":9},"capacity":3,"hp":404,"move":4,"def":44}
botas-fenda-glad-85|boots|85|25||k|4||12000|||fenda:q_tirano|0.005||{"resist":{"magic":9},"capacity":3,"hp":383,"move":4,"def":41}
botas-fenda-mage-100|boots|100|27||k|4||15000|||fenda:q_gosma|0.0005||{"resist":{"holy":9},"capacity":3,"hp":404,"move":4,"mdef":46}
botas-fenda-mage-85|boots|85|27||k|4||12000|||fenda:q_gosma|0.005||{"resist":{"holy":9},"capacity":3,"hp":383,"move":4,"mdef":43}
botas-fenda-monk-100|boots|100|23||k|4||15000|||fenda:q_tirano|0.0005||{"resist":{"nature":9},"capacity":3,"hp":404,"move":4,"def":38}
botas-fenda-monk-85|boots|85|23||k|4||12000|||fenda:q_tirano|0.005||{"resist":{"nature":9},"capacity":3,"hp":383,"move":4,"def":36}
botas-fenda-pyro-100|boots|100|28||k|4||15000|||fenda:q_tirano|0.0005||{"resist":{"nature":9},"capacity":3,"hp":404,"move":4,"mdef":46}
botas-fenda-pyro-85|boots|85|28||k|4||12000|||fenda:q_tirano|0.005||{"resist":{"nature":9},"capacity":3,"hp":383,"move":4,"mdef":43}
botas-fenda-sam-100|boots|100|5||k|4||15000|||fenda:q_tirano|0.0005||{"resist":{"holy":9},"capacity":3,"hp":404,"move":4,"def":44}
botas-fenda-sam-85|boots|85|5||k|4||12000|||fenda:q_tirano|0.005||{"resist":{"holy":9},"capacity":3,"hp":383,"move":4,"def":41}
botas-fenda-viking-100|boots|100|26||k|4||15000|||fenda:q_gosma|0.0005||{"resist":{"magic":9},"capacity":3,"hp":404,"move":4,"def":44}
botas-fenda-viking-85|boots|85|26||k|4||12000|||fenda:q_gosma|0.005||{"resist":{"magic":9},"capacity":3,"hp":383,"move":4,"def":41}
colar-fenda-arch-100|neck|100|3||k|4||15000|||fenda:q_maestro|0.0005||{"atk":15,"hp":933,"crit":9,"critdano":11,"mp":156,"cura":57}
colar-fenda-arch-85|neck|85|3||k|4||12000|||fenda:q_maestro|0.005||{"atk":14,"hp":883,"crit":9,"critdano":11,"mp":147,"cura":55}
colar-fenda-cent-100|neck|100|33||k|4||15000|||fenda:q_maestro|0.0005||{"hp":805,"cura":57,"crit":5,"resist":{"ice":9},"def":56}
colar-fenda-cent-85|neck|85|33||k|4||12000|||fenda:q_maestro|0.005||{"hp":762,"cura":55,"crit":5,"resist":{"ice":9},"def":53}
colar-fenda-clerig-100|neck|100|24||k|4||15000|||fenda:q_tecelao|0.0005||{"mp":400,"hp":947,"cura":148,"resist":{"dark":9}}
colar-fenda-clerig-85|neck|85|24||k|4||12000|||fenda:q_tecelao|0.005||{"mp":378,"hp":895,"cura":142,"resist":{"dark":9}}
colar-fenda-dwarf-100|neck|100|29||k|4||15000|||fenda:q_maestro|0.0005||{"hp":869,"mp":156,"crit":5,"resist":{"fire":9},"def":60}
colar-fenda-dwarf-85|neck|85|29||k|4||12000|||fenda:q_maestro|0.005||{"hp":822,"mp":147,"crit":5,"resist":{"fire":9},"def":57}
colar-fenda-glad-100|neck|100|25||k|4||15000|||fenda:q_tecelao|0.0005||{"hp":805,"cura":57,"crit":5,"resist":{"ice":9},"def":56}
colar-fenda-glad-85|neck|85|25||k|4||12000|||fenda:q_tecelao|0.005||{"hp":762,"cura":55,"crit":5,"resist":{"ice":9},"def":53}
colar-fenda-mage-100|neck|100|27||k|4||15000|||fenda:q_maestro|0.0005||{"atk":17,"mp":439,"hp":780,"habilidade":9,"resist":{"nature":9},"cura":57}
colar-fenda-mage-85|neck|85|27||k|4||12000|||fenda:q_maestro|0.005||{"atk":16,"mp":415,"hp":737,"habilidade":9,"resist":{"nature":9},"cura":55}
colar-fenda-monk-100|neck|100|23||k|4||15000|||fenda:q_tecelao|0.0005||{"atk":15,"hp":1024,"crit":11,"mp":156,"cura":57}
colar-fenda-monk-85|neck|85|23||k|4||12000|||fenda:q_tecelao|0.005||{"atk":14,"hp":968,"crit":11,"mp":147,"cura":55}
colar-fenda-pyro-100|neck|100|28||k|4||15000|||fenda:q_tecelao|0.0005||{"atk":16,"hp":566,"mp":400,"crit":11,"critdano":15,"cura":57,"resist":{"poison":9}}
colar-fenda-pyro-85|neck|85|28||k|4||12000|||fenda:q_tecelao|0.005||{"atk":15,"hp":535,"mp":377,"crit":11,"critdano":15,"cura":55,"resist":{"poison":9}}
colar-fenda-sam-100|neck|100|5||k|4||15000|||fenda:q_leviata|0.0005||{"hp":869,"mp":156,"crit":5,"resist":{"fire":9},"def":60}
colar-fenda-sam-85|neck|85|5||k|4||12000|||fenda:q_leviata|0.005||{"hp":822,"mp":147,"crit":5,"resist":{"fire":9},"def":57}
colar-fenda-viking-100|neck|100|26||k|4||15000|||fenda:q_maestro|0.0005||{"atk":18,"hp":1063,"crit":5,"mp":156,"resist":{"dark":9},"cura":57}
colar-fenda-viking-85|neck|85|26||k|4||12000|||fenda:q_maestro|0.005||{"atk":18,"hp":1006,"crit":5,"mp":147,"resist":{"dark":9},"cura":55}
elmo-fenda-arch-100|helmet|100|3||k|4||15000|||fenda:q_tecelao|0.0005||{"resist":{"nature":9},"hp":486,"crit":5,"mp":155,"def":44}
elmo-fenda-arch-85|helmet|85|3||k|4||12000|||fenda:q_tecelao|0.005||{"resist":{"nature":9},"hp":460,"crit":5,"mp":148,"def":41}
elmo-fenda-cent-100|helmet|100|33||k|4||15000|||fenda:q_tecelao|0.0005||{"resist":{"magic":9},"hp":486,"mp":155,"crit":5,"def":50}
elmo-fenda-cent-85|helmet|85|33||k|4||12000|||fenda:q_tecelao|0.005||{"resist":{"magic":9},"hp":460,"mp":148,"crit":5,"def":48}
elmo-fenda-clerig-100|helmet|100|24||k|4||15000|||fenda:q_campeao|0.0005||{"resist":{"ice":9},"mp":151,"hp":442,"crit":5,"mdef":54}
elmo-fenda-clerig-85|helmet|85|24||k|4||12000|||fenda:q_campeao|0.005||{"resist":{"ice":9},"mp":141,"hp":419,"crit":5,"mdef":51}
elmo-fenda-dwarf-100|helmet|100|29||k|4||15000|||fenda:q_tecelao|0.0005||{"resist":{"poison":9},"hp":486,"crit":5,"mp":154,"def":50}
elmo-fenda-dwarf-85|helmet|85|29||k|4||12000|||fenda:q_tecelao|0.005||{"resist":{"poison":9},"hp":460,"crit":5,"mp":148,"def":48}
elmo-fenda-glad-100|helmet|100|25||k|4||15000|||fenda:q_maestro|0.0005||{"resist":{"magic":9},"hp":486,"mp":155,"crit":5,"def":50}
elmo-fenda-glad-85|helmet|85|25||k|4||12000|||fenda:q_maestro|0.005||{"resist":{"magic":9},"hp":460,"mp":148,"crit":5,"def":48}
elmo-fenda-mage-100|helmet|100|27||k|4||15000|||fenda:q_campeao|0.0005||{"resist":{"poison":9},"mp":151,"hp":442,"crit":5,"mdef":54}
elmo-fenda-mage-85|helmet|85|27||k|4||12000|||fenda:q_campeao|0.005||{"resist":{"poison":9},"mp":141,"hp":419,"crit":5,"mdef":51}
elmo-fenda-monk-100|helmet|100|23||k|4||15000|||fenda:q_maestro|0.0005||{"resist":{"dark":9},"hp":486,"mp":155,"crit":5,"def":44}
elmo-fenda-monk-85|helmet|85|23||k|4||12000|||fenda:q_maestro|0.005||{"resist":{"dark":9},"hp":460,"mp":148,"crit":5,"def":41}
elmo-fenda-pyro-100|helmet|100|28||k|4||15000|||fenda:q_campeao|0.0005||{"resist":{"dark":9},"mp":151,"hp":442,"crit":5,"mdef":54}
elmo-fenda-pyro-85|helmet|85|28||k|4||12000|||fenda:q_campeao|0.005||{"resist":{"dark":9},"mp":141,"hp":419,"crit":5,"mdef":51}
elmo-fenda-sam-100|helmet|100|5||k|4||15000|||fenda:q_campeao|0.0005||{"resist":{"poison":9},"hp":486,"crit":5,"mp":154,"def":50}
elmo-fenda-sam-85|helmet|85|5||k|4||12000|||fenda:q_campeao|0.005||{"resist":{"poison":9},"hp":460,"crit":5,"mp":148,"def":48}
elmo-fenda-viking-100|helmet|100|26||k|4||15000|||fenda:q_campeao|0.0005||{"resist":{"poison":9},"hp":486,"crit":5,"mp":154,"def":50}
elmo-fenda-viking-85|helmet|85|26||k|4||12000|||fenda:q_campeao|0.005||{"resist":{"poison":9},"hp":460,"crit":5,"mp":148,"def":48}
luvas-fenda-arch-100|hands|100|3||k|4||15000|||fenda:d_rex|0.0005||{"penetra":6,"hp":233,"resist":{"fire":9},"crit":5,"haste":5,"def":35}
luvas-fenda-arch-85|hands|85|3||k|4||12000|||fenda:d_rex|0.005||{"penetra":6,"hp":220,"resist":{"fire":9},"crit":5,"haste":5,"def":33}
luvas-fenda-cent-100|hands|100|33||k|4||15000|||fenda:d_rex|0.0005||{"firmeza":6,"crit":5,"resist":{"holy":9},"hp":233,"haste":5,"def":41}
luvas-fenda-cent-85|hands|85|33||k|4||12000|||fenda:d_rex|0.005||{"firmeza":6,"crit":5,"resist":{"holy":9},"hp":220,"haste":5,"def":39}
luvas-fenda-clerig-100|hands|100|24||k|4||15000|||fenda:d_rex|0.0005||{"cura":52,"resist":{"ice":9},"haste":5,"crit":5,"hp":233,"mdef":43}
luvas-fenda-clerig-85|hands|85|24||k|4||12000|||fenda:d_rex|0.005||{"cura":50,"resist":{"ice":9},"haste":5,"crit":5,"hp":220,"mdef":40}
luvas-fenda-dwarf-100|hands|100|29||k|4||15000|||fenda:q_tirano|0.0005||{"critdano":13,"resist":{"ice":9},"haste":5,"hp":233,"crit":5,"def":41}
luvas-fenda-dwarf-85|hands|85|29||k|4||12000|||fenda:q_tirano|0.005||{"critdano":13,"resist":{"ice":9},"haste":5,"hp":220,"crit":5,"def":39}
luvas-fenda-glad-100|hands|100|25||k|4||15000|||fenda:d_rex|0.0005||{"firmeza":6,"crit":5,"resist":{"holy":9},"hp":233,"haste":5,"def":41}
luvas-fenda-glad-85|hands|85|25||k|4||12000|||fenda:d_rex|0.005||{"firmeza":6,"crit":5,"resist":{"holy":9},"hp":220,"haste":5,"def":39}
luvas-fenda-mage-100|hands|100|27||k|4||15000|||fenda:q_tirano|0.0005||{"habilidade":6,"haste":5,"resist":{"dark":9},"hp":233,"crit":5,"mdef":43}
luvas-fenda-mage-85|hands|85|27||k|4||12000|||fenda:q_tirano|0.005||{"habilidade":6,"haste":5,"resist":{"dark":9},"hp":220,"crit":5,"mdef":40}
luvas-fenda-monk-100|hands|100|23||k|4||15000|||fenda:q_acougueiro|0.0005||{"esquiva":6,"hp":233,"resist":{"fire":9},"haste":5,"crit":5,"def":35}
luvas-fenda-monk-85|hands|85|23||k|4||12000|||fenda:q_acougueiro|0.005||{"esquiva":6,"hp":220,"resist":{"fire":9},"haste":5,"crit":5,"def":33}
luvas-fenda-pyro-100|hands|100|28||k|4||15000|||fenda:q_acougueiro|0.0005||{"critdano":13,"crit":5,"haste":5,"hp":233,"resist":{"dark":9},"mdef":43}
luvas-fenda-pyro-85|hands|85|28||k|4||12000|||fenda:q_acougueiro|0.005||{"critdano":13,"crit":5,"haste":5,"hp":220,"resist":{"dark":9},"mdef":40}
luvas-fenda-sam-100|hands|100|5||k|4||15000|||fenda:q_acougueiro|0.0005||{"critdano":13,"resist":{"ice":9},"haste":5,"hp":233,"crit":5,"def":41}
luvas-fenda-sam-85|hands|85|5||k|4||12000|||fenda:q_acougueiro|0.005||{"critdano":13,"resist":{"ice":9},"haste":5,"hp":220,"crit":5,"def":39}
luvas-fenda-viking-100|hands|100|26||k|4||15000|||fenda:d_rex|0.0005||{"roubo":3,"crit":10,"resist":{"holy":9},"haste":5,"hp":233,"def":41}
luvas-fenda-viking-85|hands|85|26||k|4||12000|||fenda:d_rex|0.005||{"roubo":3,"crit":10,"resist":{"holy":9},"haste":5,"hp":220,"def":39}
mao-fenda-arch-100|offhand|100|3|-1|k|4||15000|||fenda:q_campeao|0.0005||{"atk":33,"crit":13,"resist":{"ice":9},"cura":57,"hp":233}
mao-fenda-arch-85|offhand|85|3|-1|k|4||12000|||fenda:q_campeao|0.005||{"atk":32,"crit":13,"resist":{"ice":9},"cura":55,"hp":220}
mao-fenda-cent-100|offhand|100|33|1|k|4||15000|||fenda:q_leviata|0.0005||{"bloqueio":8,"hp":472,"cura":57,"resist":{"nature":9},"crit":5,"def":67}
mao-fenda-cent-85|offhand|85|33|1|k|4||12000|||fenda:q_leviata|0.005||{"bloqueio":8,"hp":446,"cura":55,"resist":{"nature":9},"crit":5,"def":64}
mao-fenda-clerig-100|offhand|100|24|-1|k|4||15000|||fenda:q_leviata|0.0005||{"atk":17,"mp":232,"cura":180,"magico":5,"hp":233,"crit":5,"resist":{"holy":9}}
mao-fenda-clerig-85|offhand|85|24|-1|k|4||12000|||fenda:q_leviata|0.005||{"atk":16,"mp":219,"cura":174,"magico":5,"hp":220,"crit":5,"resist":{"holy":9}}
mao-fenda-glad-100|offhand|100|25|1|k|4||15000|||fenda:q_carrasco|0.0005||{"bloqueio":8,"hp":472,"cura":57,"resist":{"nature":9},"crit":5,"def":67}
mao-fenda-glad-85|offhand|85|25|1|k|4||12000|||fenda:q_carrasco|0.005||{"bloqueio":8,"hp":446,"cura":55,"resist":{"nature":9},"crit":5,"def":64}
mao-fenda-mage-100|offhand|100|27|-1|k|4||15000|||fenda:q_carrasco|0.0005||{"atk":16,"mp":194,"magico":18,"habilidade":7,"cura":57,"hp":233,"resist":{"holy":9},"crit":5}
mao-fenda-mage-85|offhand|85|27|-1|k|4||12000|||fenda:q_carrasco|0.005||{"atk":15,"mp":183,"magico":18,"habilidade":7,"cura":55,"hp":220,"resist":{"holy":9},"crit":5}
mao-fenda-monk-100|offhand|100|23|-1|k|4||15000|||fenda:q_campeao|0.0005||{"atk":19,"hp":581,"crit":14,"cura":57,"resist":{"magic":9}}
mao-fenda-monk-85|offhand|85|23|-1|k|4||12000|||fenda:q_campeao|0.005||{"atk":19,"hp":550,"crit":14,"cura":55,"resist":{"magic":9}}
mao-fenda-pyro-100|offhand|100|28|-1|k|4||15000|||fenda:q_leviata|0.0005||{"atk":19,"elements":{"fire":20},"mp":141,"critdano":13,"cura":57,"resist":{"poison":9},"hp":233,"crit":5}
mao-fenda-pyro-85|offhand|85|28|-1|k|4||12000|||fenda:q_leviata|0.005||{"atk":19,"elements":{"fire":20},"mp":134,"critdano":13,"cura":55,"resist":{"poison":9},"hp":220,"crit":5}
mao-fenda-viking-100|offhand|100|26|1|k|4||15000|||fenda:q_leviata|0.0005||{"atk":15,"hp":451,"crit":5,"cura":57,"resist":{"magic":9},"def":62}
mao-fenda-viking-85|offhand|85|26|1|k|4||12000|||fenda:q_leviata|0.005||{"atk":14,"hp":427,"crit":5,"cura":55,"resist":{"magic":9},"def":58}
peito-fenda-arch-100|chest|100|3||k|4||15000|||fenda:q_acougueiro|0.0005||{"resist":{"ice":9},"capacity":6,"hp":614,"crit":4,"mp":156,"def":83}
peito-fenda-arch-85|chest|85|3||k|4||12000|||fenda:q_acougueiro|0.005||{"resist":{"ice":9},"capacity":6,"hp":581,"crit":4,"mp":147,"def":80}
peito-fenda-cent-100|chest|100|33||k|4||15000|||fenda:q_acougueiro|0.0005||{"resist":{"magic":9},"capacity":6,"hp":669,"mp":156,"def":97}
peito-fenda-cent-85|chest|85|33||k|4||12000|||fenda:q_acougueiro|0.005||{"resist":{"magic":9},"capacity":6,"hp":633,"mp":147,"def":91}
peito-fenda-clerig-100|chest|100|24||k|4||15000|||fenda:q_acougueiro|0.0005||{"resist":{"poison":9},"capacity":6,"mp":265,"elements":{"holy":12},"hp":538,"mdef":100}
peito-fenda-clerig-85|chest|85|24||k|4||12000|||fenda:q_acougueiro|0.005||{"resist":{"poison":9},"capacity":6,"mp":251,"elements":{"holy":12},"hp":509,"mdef":97}
peito-fenda-dwarf-100|chest|100|29||k|4||15000|||fenda:d_rex|0.0005||{"resist":{"poison":9},"capacity":6,"hp":669,"mp":156,"def":97}
peito-fenda-dwarf-85|chest|85|29||k|4||12000|||fenda:d_rex|0.005||{"resist":{"poison":9},"capacity":6,"hp":633,"mp":147,"def":91}
peito-fenda-glad-100|chest|100|25||k|4||15000|||fenda:q_colosso|0.0005||{"resist":{"magic":9},"capacity":6,"hp":669,"mp":156,"def":97}
peito-fenda-glad-85|chest|85|25||k|4||12000|||fenda:q_colosso|0.005||{"resist":{"magic":9},"capacity":6,"hp":633,"mp":147,"def":91}
peito-fenda-mage-100|chest|100|27||k|4||15000|||fenda:q_colosso|0.0005||{"resist":{"fire":9},"capacity":6,"mp":265,"hp":538,"mdef":100}
peito-fenda-mage-85|chest|85|27||k|4||12000|||fenda:q_colosso|0.005||{"resist":{"fire":9},"capacity":6,"mp":251,"hp":509,"mdef":97}
peito-fenda-monk-100|chest|100|23||k|4||15000|||fenda:q_colosso|0.0005||{"resist":{"fire":9},"capacity":6,"hp":614,"crit":4,"mp":156,"def":83}
peito-fenda-monk-85|chest|85|23||k|4||12000|||fenda:q_colosso|0.005||{"resist":{"fire":9},"capacity":6,"hp":581,"crit":4,"mp":147,"def":80}
peito-fenda-pyro-100|chest|100|28||k|4||15000|||fenda:q_colosso|0.0005||{"resist":{"dark":9},"capacity":6,"mp":265,"hp":538,"mdef":100}
peito-fenda-pyro-85|chest|85|28||k|4||12000|||fenda:q_colosso|0.005||{"resist":{"dark":9},"capacity":6,"mp":251,"hp":509,"mdef":97}
peito-fenda-sam-100|chest|100|5||k|4||15000|||fenda:d_rex|0.0005||{"resist":{"poison":9},"capacity":6,"hp":669,"mp":156,"def":97}
peito-fenda-sam-85|chest|85|5||k|4||12000|||fenda:d_rex|0.005||{"resist":{"poison":9},"capacity":6,"hp":633,"mp":147,"def":91}
peito-fenda-viking-100|chest|100|26||k|4||15000|||fenda:q_colosso|0.0005||{"resist":{"fire":9},"capacity":6,"hp":669,"mp":156,"def":96}
peito-fenda-viking-85|chest|85|26||k|4||12000|||fenda:q_colosso|0.005||{"resist":{"fire":9},"capacity":6,"hp":633,"mp":147,"def":91}
pernas-fenda-arch-100|legs|100|3||k|4||15000|||fenda:q_colosso|0.0005||{"resist":{"ice":9},"hp":480,"move":4,"def":65}
pernas-fenda-arch-85|legs|85|3||k|4||12000|||fenda:q_colosso|0.005||{"resist":{"ice":9},"hp":455,"move":4,"def":61}
pernas-fenda-cent-100|legs|100|33||k|4||15000|||fenda:q_carrasco|0.0005||{"resist":{"fire":9},"hp":480,"move":4,"def":75}
pernas-fenda-cent-85|legs|85|33||k|4||12000|||fenda:q_carrasco|0.005||{"resist":{"fire":9},"hp":455,"move":4,"def":71}
pernas-fenda-clerig-100|legs|100|24||k|4||15000|||fenda:q_carrasco|0.0005||{"resist":{"fire":9},"hp":480,"move":4,"mdef":80}
pernas-fenda-clerig-85|legs|85|24||k|4||12000|||fenda:q_carrasco|0.005||{"resist":{"fire":9},"hp":455,"move":4,"mdef":75}
pernas-fenda-dwarf-100|legs|100|29||k|4||15000|||fenda:q_carrasco|0.0005||{"resist":{"magic":9},"hp":480,"move":4,"def":75}
pernas-fenda-dwarf-85|legs|85|29||k|4||12000|||fenda:q_carrasco|0.005||{"resist":{"magic":9},"hp":455,"move":4,"def":71}
pernas-fenda-glad-100|legs|100|25||k|4||15000|||fenda:q_leviata|0.0005||{"resist":{"fire":9},"hp":480,"move":4,"def":75}
pernas-fenda-glad-85|legs|85|25||k|4||12000|||fenda:q_leviata|0.005||{"resist":{"fire":9},"hp":455,"move":4,"def":71}
pernas-fenda-mage-100|legs|100|27||k|4||15000|||fenda:q_leviata|0.0005||{"resist":{"magic":9},"hp":480,"move":4,"mdef":80}
pernas-fenda-mage-85|legs|85|27||k|4||12000|||fenda:q_leviata|0.005||{"resist":{"magic":9},"hp":455,"move":4,"mdef":75}
pernas-fenda-monk-100|legs|100|23||k|4||15000|||fenda:q_carrasco|0.0005||{"resist":{"ice":9},"hp":480,"move":4,"def":65}
pernas-fenda-monk-85|legs|85|23||k|4||12000|||fenda:q_carrasco|0.005||{"resist":{"ice":9},"hp":455,"move":4,"def":61}
pernas-fenda-pyro-100|legs|100|28||k|4||15000|||fenda:q_carrasco|0.0005||{"resist":{"poison":9},"hp":480,"move":4,"mdef":80}
pernas-fenda-pyro-85|legs|85|28||k|4||12000|||fenda:q_carrasco|0.005||{"resist":{"poison":9},"hp":455,"move":4,"mdef":75}
pernas-fenda-sam-100|legs|100|5||k|4||15000|||fenda:q_colosso|0.0005||{"resist":{"magic":9},"hp":480,"move":4,"def":75}
pernas-fenda-sam-85|legs|85|5||k|4||12000|||fenda:q_colosso|0.005||{"resist":{"magic":9},"hp":455,"move":4,"def":71}
pernas-fenda-viking-100|legs|100|26||k|4||15000|||fenda:q_acougueiro|0.0005||{"resist":{"fire":9},"hp":480,"move":4,"def":75}
pernas-fenda-viking-85|legs|85|26||k|4||12000|||fenda:q_acougueiro|0.005||{"resist":{"fire":9},"hp":455,"move":4,"def":71}$itens$,E'\n') x cross join lateral string_to_array(x,'|') l
left join (values ('1','{cent,glad,pal}'::text[]),('2','{lance}'::text[]),('3','{arch}'::text[]),('4','{dwarf,hammer,viking}'::text[]),('5','{sam}'::text[]),('6','{clerig,mage,pyro}'::text[]),('7','{cent,glad,pal,sam}'::text[]),('8','{cent,glad,sam}'::text[]),('9','{dwarf,glad,hammer,sam,viking}'::text[]),('10','{glad,sam}'::text[]),('11','{dwarf,glad,hammer,viking}'::text[]),('12','{cent,dwarf,hammer,pal,viking}'::text[]),('13','{cent,dwarf,glad,hammer,pal,viking}'::text[]),('14','{cent,dwarf,glad,hammer,lance,viking}'::text[]),('15','{arch,cent}'::text[]),('16','{cent,lance,monk}'::text[]),('17','{cent,dwarf,hammer,lance,viking}'::text[]),('18','{clerig,lance,mage,pyro}'::text[]),('19','{clerig,mage,pal,pyro}'::text[]),('20','{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}'::text[]),('21','{arch,cent,dwarf,glad,hammer,lance,monk,pal,sam,viking}'::text[]),('22','{arch,lance,monk,pal}'::text[]),('23','{monk}'::text[]),('24','{clerig}'::text[]),('25','{glad}'::text[]),('26','{viking}'::text[]),('27','{mage}'::text[]),('28','{pyro}'::text[]),('29','{dwarf}'::text[]),('30','{hammer,viking}'::text[]),('31','{mage,pyro}'::text[]),('32','{lance,monk}'::text[]),('33','{cent}'::text[])) g(n,c) on g.n=l[4];
-- Forja: curva de forja.json no atributo principal, com afixos por exemplar em atributos_peca. Custo = (10 + 10 × nível) × grau² × (1 + raridade/2).
insert into itens_fenda(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos)
select i.id||'~'||j,i.id,i.slot,i.nivel,i.classes,i.maos,i.kit,i.premium,i.eco,i.eco_de,i.fonte,i.chance,i.raridade,i.grupo,null,i.preco,i.venda,
 case when j<12 then i.id||'~'||(j+1) end,case when j<12 then round((10+10*i.nivel)*(j+1)*(j+1)*(1+.5*i.raridade)) end,i.mana,
 i.atributos||jsonb_build_object(k.k,(i.atributos->>k.k)::numeric+greatest(j*case when k.k in('hp','mp') then 5 else 1 end,floor((i.atributos->>k.k)::numeric*(case when k.k in ('hp','def','mdef') then array[4,8,12,17,22,27,35,45,57,71,87,105] else array[4,8,12,17,22,27,32,38,44,50,57,65] end)[j]/100+.5)))
from itens_fenda i cross join generate_series(1,12) j
cross join lateral (select k from unnest(array['atk','def','mdef','hp','mp','crit']) with ordinality u(k,o) where coalesce((i.atributos->>k)::numeric,0)<>0 order by o limit 1) k
where i.kit and i.slot is not null and not i.premium and not i.eco;
update itens_fenda i set forja=i.id||'~1',forja_custo=round((10+10*i.nivel)*(1+.5*i.raridade)) from itens_fenda g where g.id=i.id||'~1';
insert into rp_pixel_private.cat_itens select * from itens_fenda
on conflict(id) do update set nivel=excluded.nivel,forja_custo=excluded.forja_custo,forja=excluded.forja,
 atributos=excluded.atributos,fonte=excluded.fonte,chance=excluded.chance;
-- O custo continua seguindo a fórmula da forja pelo nível exigido.
update rp_pixel_private.cat_itens set nivel=case when raridade=6 or base=any(array['capuz-da-lua-velada','manto-da-lua-velada','calcas-da-lua-velada','luvas-da-lua-velada','botas-da-lua-velada','arma-campeao-de-eldravya','elmo-campeao-de-eldravya','peito-campeao-de-eldravya','pernas-campeao-de-eldravya','botas-campeao-de-eldravya','arma-crepusculo-de-sylvaren','elmo-crepusculo-de-sylvaren','peito-crepusculo-de-sylvaren','pernas-crepusculo-de-sylvaren','botas-crepusculo-de-sylvaren','arma-trovao-de-skaldheim','elmo-trovao-de-skaldheim','peito-trovao-de-skaldheim','pernas-trovao-de-skaldheim','botas-trovao-de-skaldheim','arma-arquimago-de-arka','elmo-arquimago-de-arka','peito-arquimago-de-arka','pernas-arquimago-de-arka','botas-arquimago-de-arka','arma-senhor-das-cinzas','elmo-senhor-das-cinzas','peito-senhor-das-cinzas','pernas-senhor-das-cinzas','botas-senhor-das-cinzas','arma-forja-viva-de-thrundar','elmo-forja-viva-de-thrundar','peito-forja-viva-de-thrundar','pernas-forja-viva-de-thrundar','botas-forja-viva-de-thrundar','arma-anjo-hazael','elmo-anjo-hazael','peito-anjo-hazael','pernas-anjo-hazael','botas-anjo-hazael','arma-dragao-de-ryukuzan','elmo-dragao-de-ryukuzan','peito-dragao-de-ryukuzan','pernas-dragao-de-ryukuzan','botas-dragao-de-ryukuzan','luvas-campeao-de-eldravya','mao-campeao-de-eldravya','anel-campeao-de-eldravya','colar-campeao-de-eldravya','luvas-trovao-de-skaldheim','mao-trovao-de-skaldheim','anel-trovao-de-skaldheim','colar-trovao-de-skaldheim','luvas-forja-viva-de-thrundar','anel-forja-viva-de-thrundar','colar-forja-viva-de-thrundar','luvas-dragao-de-ryukuzan','mao-dragao-de-ryukuzan','anel-dragao-de-ryukuzan','colar-dragao-de-ryukuzan','luvas-crepusculo-de-sylvaren','mao-crepusculo-de-sylvaren','anel-crepusculo-de-sylvaren','colar-crepusculo-de-sylvaren','luvas-arquimago-de-arka','mao-arquimago-de-arka','anel-arquimago-de-arka','colar-arquimago-de-arka','luvas-senhor-das-cinzas','mao-senhor-das-cinzas','anel-senhor-das-cinzas','colar-senhor-das-cinzas','luvas-anjo-hazael','mao-anjo-hazael','anel-anjo-hazael','colar-anjo-hazael']) then 150 else 125 end
where raridade in(5,6) and nivel < case when raridade=6 or base=any(array['capuz-da-lua-velada','manto-da-lua-velada','calcas-da-lua-velada','luvas-da-lua-velada','botas-da-lua-velada','arma-campeao-de-eldravya','elmo-campeao-de-eldravya','peito-campeao-de-eldravya','pernas-campeao-de-eldravya','botas-campeao-de-eldravya','arma-crepusculo-de-sylvaren','elmo-crepusculo-de-sylvaren','peito-crepusculo-de-sylvaren','pernas-crepusculo-de-sylvaren','botas-crepusculo-de-sylvaren','arma-trovao-de-skaldheim','elmo-trovao-de-skaldheim','peito-trovao-de-skaldheim','pernas-trovao-de-skaldheim','botas-trovao-de-skaldheim','arma-arquimago-de-arka','elmo-arquimago-de-arka','peito-arquimago-de-arka','pernas-arquimago-de-arka','botas-arquimago-de-arka','arma-senhor-das-cinzas','elmo-senhor-das-cinzas','peito-senhor-das-cinzas','pernas-senhor-das-cinzas','botas-senhor-das-cinzas','arma-forja-viva-de-thrundar','elmo-forja-viva-de-thrundar','peito-forja-viva-de-thrundar','pernas-forja-viva-de-thrundar','botas-forja-viva-de-thrundar','arma-anjo-hazael','elmo-anjo-hazael','peito-anjo-hazael','pernas-anjo-hazael','botas-anjo-hazael','arma-dragao-de-ryukuzan','elmo-dragao-de-ryukuzan','peito-dragao-de-ryukuzan','pernas-dragao-de-ryukuzan','botas-dragao-de-ryukuzan','luvas-campeao-de-eldravya','mao-campeao-de-eldravya','anel-campeao-de-eldravya','colar-campeao-de-eldravya','luvas-trovao-de-skaldheim','mao-trovao-de-skaldheim','anel-trovao-de-skaldheim','colar-trovao-de-skaldheim','luvas-forja-viva-de-thrundar','anel-forja-viva-de-thrundar','colar-forja-viva-de-thrundar','luvas-dragao-de-ryukuzan','mao-dragao-de-ryukuzan','anel-dragao-de-ryukuzan','colar-dragao-de-ryukuzan','luvas-crepusculo-de-sylvaren','mao-crepusculo-de-sylvaren','anel-crepusculo-de-sylvaren','colar-crepusculo-de-sylvaren','luvas-arquimago-de-arka','mao-arquimago-de-arka','anel-arquimago-de-arka','colar-arquimago-de-arka','luvas-senhor-das-cinzas','mao-senhor-das-cinzas','anel-senhor-das-cinzas','colar-senhor-das-cinzas','luvas-anjo-hazael','mao-anjo-hazael','anel-anjo-hazael','colar-anjo-hazael']) then 150 else 125 end;
update rp_pixel_private.cat_itens set forja_custo=round((10+10*nivel)*power(coalesce(nullif(split_part(id,'~',2),'')::int,0)+1,2)::numeric*(1+.5*raridade))
where raridade in(5,6) and forja is not null;
update rp_pixel_private.cat_config set valor=valor||(
 select jsonb_object_agg(id,split_part(id,'-',3)) from itens_fenda where id=base
) where chave='passivas_pecas';
update rp_pixel_private.cat_config set valor=jsonb_set(jsonb_set(valor,'{grupos}',(valor->'grupos')||'{"cent":{"tipo":"brasa","teclas":["e","r"],"v":[5,6,8,9,10,11,13,14,15],"pilhas":1,"dura":5,"media":0.7,"classe":1},"sam":{"tipo":"brasa","v":[5,6,8,9,11,12,14,15],"pilhas":3,"dura":6,"media":0.67,"classe":1}}'::jsonb),'{cheios}',(valor->'cheios')||'{"fenda-glad-85":{"n":9,"media":5},"fenda-cent-85":{"n":9,"media":5},"fenda-arch-85":{"n":9,"media":5},"fenda-viking-85":{"n":9,"media":5},"fenda-sam-85":{"n":8,"media":5},"fenda-dwarf-85":{"n":8,"media":5},"fenda-mage-85":{"n":9,"media":5},"fenda-pyro-85":{"n":9,"media":5},"fenda-clerig-85":{"n":9,"media":5},"fenda-monk-85":{"n":9,"media":5},"fenda-glad-100":{"n":9,"media":5},"fenda-cent-100":{"n":9,"media":5},"fenda-arch-100":{"n":9,"media":5},"fenda-viking-100":{"n":9,"media":5},"fenda-sam-100":{"n":8,"media":5},"fenda-dwarf-100":{"n":8,"media":5},"fenda-mage-100":{"n":9,"media":5},"fenda-pyro-100":{"n":9,"media":5},"fenda-clerig-100":{"n":9,"media":5},"fenda-monk-100":{"n":9,"media":5}}'::jsonb) where chave='passivas';
-- Um intervalo por peça, medido em pontos-base. Sem histórico, multiplicador ou nova tentativa.
create or replace function rp_pixel_private.fenda_sortear(chefe text, bilhete int) returns text
language sql stable strict set search_path='' as $f$
 select id from (
  select id,sum(round(chance*10000)) over(order by nivel,id collate "C") fim
  from rp_pixel_private.cat_itens where fonte='fenda:'||chefe and base=id
 ) t where bilhete>=0 and bilhete<fim order by fim limit 1
$f$;
revoke all on function rp_pixel_private.fenda_sortear(text,int) from public,anon,authenticated;
do $patch$
declare fn regprocedure:='rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)'::regprocedure;
 src text:=pg_get_functiondef(fn);
 alvo text:='      limite:=lv;';
 bloco text:=$b$      if modo='sala' and area=-1 and nivel_eco is not null then
        achado:=rp_pixel_private.fenda_sortear(criatura,floor(random()*10000)::int);
        if achado is not null then
          if not rp_pixel_private.cheia(c->'bag',achado,espaco+3) then
            c:=rp_pixel_private.guardar(c,achado);itens:=itens||to_jsonb(achado);
          elsif rp_pixel_private.sobra(achado) then no_depot:=no_depot||to_jsonb(achado);
          else perdidos:=perdidos||to_jsonb(achado);end if;
        end if;
      end if;
$b$;
begin
 if position('fenda_sortear(' in src)=0 then
  if array_length(string_to_array(src,alvo),1)<>2 then raise exception 'premiar mudou';end if;
  execute replace(src,alvo,bloco||alvo);
 end if;
 if (select count(*) from (select fonte,nivel from rp_pixel_private.cat_itens where id=base and fonte like 'fenda:%' group by 1,2 having count(*)=8 and sum(round(chance*10000))=case nivel when 85 then 400 when 100 then 40 end) x)<>22 then raise exception 'fendas incompletas';end if;
end $patch$;
commit;
