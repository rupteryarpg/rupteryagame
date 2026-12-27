-- Volta de ajuste-sets-e-hunts.sql: a tabela de passivas, os nove monstros e a calibragem de antes. Gerado por servidor/gerar-ajuste.cjs.
begin;
-- 1. Passiva dos itens: a tabela inteira (passivas.json).
update rp_pixel_private.cat_config set valor='{"versao":3,"rank":4,"teto":30,"coringa":"d_rex","grupos":{"gryphon":{"tipo":"cheia","v":[5,8,11,15],"vida":75,"media":0.35},"rider":{"tipo":"fraca","v":[5,8,11,15],"vida":35,"media":0.35},"minotaur":{"tipo":"mesmo","v":[5,8,11,15],"pilhas":5,"dura":6,"media":0.7},"medusa":{"tipo":"racha","v":[5,8,11,15],"dura":4,"volta":8,"media":0.5},"dragon":{"tipo":"brasa","v":[5,8,11,15],"pilhas":3,"dura":6,"media":0.67},"demon":{"tipo":"cura","v":[2,3,4,5],"media":0.9},"rex":{"tipo":"sangra","v":[15],"media":0.6,"troca":{"olho-do-rex-rubro":"rexmago","coracao-do-rex-rubro":"rexmago","presa-do-rex-rubro":"rexmago"}},"rexmago":{"tipo":"fura","v":[15],"media":0.6},"glad":{"tipo":"brasa","teclas":["e","r"],"v":[5,7,10,12,15,17,20,22,25],"pilhas":1,"dura":5,"media":0.7,"classe":1},"viking":{"tipo":"fraca","v":[5,7,10,12,15,17,20,22,25],"vida":60,"media":0.6,"classe":1},"dwarf":{"tipo":"brasa","v":[5,8,11,14,17,20,22,25],"pilhas":3,"dura":6,"media":0.67,"classe":1},"monk":{"tipo":"racha","v":[5,7,10,12,15,17,20,22,25],"dura":5,"volta":8,"media":0.62,"classe":1},"arch":{"tipo":"cheia","v":[5,7,10,12,15,17,20,22,25],"vida":50,"media":0.55,"classe":1},"mage":{"tipo":"brasa","v":[5,7,10,12,15,17,20,22,25],"pilhas":1,"dura":4,"media":0.75,"classe":1},"pyro":{"tipo":"mesmo","v":[5,7,10,12,15,17,20,22,25],"pilhas":5,"dura":6,"media":0.7,"classe":1},"clerig":{"tipo":"brasa","teclas":["e","r","f"],"v":[5,7,10,12,15,17,20,22,25],"pilhas":1,"dura":6,"media":0.7,"classe":1},"kharveth":{"tipo":"brasa","v":[5,7,10,12,15],"pilhas":1,"dura":3,"media":0.6},"vorgath":{"tipo":"fraca","v":[5,7,10,12,15],"vida":35,"media":0.35},"morvane":{"tipo":"cheia","v":[5,7,10,12,15],"vida":75,"media":0.35}},"cheios":{"guarda-real-de-eldravya":{"n":9,"media":3},"campeao-de-eldravya":{"n":9,"media":5},"jarl-de-skaldheim":{"n":9,"media":3},"trovao-de-skaldheim":{"n":9,"media":5},"mestre-ferreiro-de-thrundar":{"n":8,"media":3},"forja-viva-de-thrundar":{"n":8,"media":5},"mestre-de-ryukuzan":{"n":9,"media":3},"dragao-de-ryukuzan":{"n":9,"media":5},"luar-de-sylvaren":{"n":9,"media":3},"crepusculo-de-sylvaren":{"n":9,"media":5},"magistrado-de-arka":{"n":9,"media":3,"fonte":0.5},"arquimago-de-arka":{"n":9,"media":5},"incendiario-de-arka":{"n":9,"media":3,"fura":15},"senhor-das-cinzas":{"n":9,"media":5},"sacerdotisa-de-kadesh-ael":{"n":9,"media":3},"anjo-hazael":{"n":9,"media":5}}}' where chave='passivas';
-- 2. Os nove monstros do Cais, da Fundição e do Pomar (hunts.json): XP e vida. O dano deles é do jogo de cada um.
update rp_pixel_private.cat_criaturas c set xp=v.xp,ouro=v.ouro,unidades=v.un,vida=v.vida from (values ('cs_cao',627,114,1129,1411),('cs_guarda',880,128,1901,2376),('cs_viuva',693,120,1122,1403),('fs_besteiro',693,120,1122,1403),('fs_golem',880,128,1901,2376),('fs_mastim',627,114,1129,1411),('pd_flor',751,130,1216,1520),('pd_pera',682,124,1228,1535),('pd_tronco',949,138,2049,2561)) v(id,xp,ouro,un,vida) where c.id=v.id;
update rp_pixel_private.olimpo_spawns s set maxhp=c.unidades,hp=least(s.hp,c.unidades) from rp_pixel_private.cat_criaturas c where c.id=s.kind and s.kind in('cs_cao','cs_viuva','cs_guarda','fs_mastim','fs_besteiro','fs_golem','pd_pera','pd_flor','pd_tronco');
-- 3. calibragem: o golpe do monstro bem abaixo do herói pesa menos (nivel.abaixo) e quanto vale a imunidade de grupo. O resto do que está calibrado fica.
update rp_pixel_private.cat_config set valor=(valor-'imunidade')||jsonb_build_object('nivel',(valor->'nivel')-'folgaAbaixo'-'abaixo') where chave='calibragem';
-- 4. O texto de antes de jogo_command.
do $zero$
declare src text:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure); v text[];
begin
 if position('/* imune leva zero */' in src)=0 then return; end if;
 foreach v slice 1 in array array[[$t$jsonb_build_object(g->>0,case when total>0 then greatest(1,round(total)) else 0 end)$t$,$t$jsonb_build_object(g->>0,greatest(1,round(total)))$t$],
  [$t$dano:=dano+case when total>0 then greatest(1,round(total)) else 0 end;$t$,$t$dano:=dano+greatest(1,round(total));$t$],
  [$t$if total>0 and random()*100<coalesce((f->>'sangra')::numeric,0) then st:=rp_pixel_private.sangrar_poe(st,'sala'$t$,$t$if random()*100<coalesce((f->>'sangra')::numeric,0) then st:=rp_pixel_private.sangrar_poe(st,'sala'$t$],
  [$t$        if dano<=0 then continue; end if; /* imune leva zero */
        select r.st,dano*r.mult into st,dano from rp_pixel_private.passiva_golpe(st,f,'eco'$t$,$t$        select r.st,dano*r.mult into st,dano from rp_pixel_private.passiva_golpe(st,f,'eco'$t$],
  [$t$        if aceito>0 and dano<=0 then continue; end if; /* imune leva zero */
        if aceito>0 then select r.st,dano*r.mult into st,dano$t$,$t$        if aceito>0 then select r.st,dano*r.mult into st,dano$t$]] loop
  if (length(src)-length(replace(src,v[1],'')))/length(v[1])<>1 then raise exception 'imune leva zero: jogo_command mudou: %',v[1]; end if;
  src:=replace(src,v[1],v[2]);
 end loop;
 execute src;
end $zero$;
-- As fichas em uso são refeitas no próximo pedido de cada jogador.
update rp_pixel_private.combate set ficha_ate=now() where ficha_ate is null or ficha_ate>now();
commit;
