-- Equipamento obrigatório nas hunts: a defesa e parte da vida saem do nível e vão para os itens.
-- 1. Catálogo: elmo, armadura, calça e botas ganham vida pelo nível da peça (armadura 1,6×, calça 1,3×, elmo 1,1×,
--    botas 0,9×, arredondado; os graus de forja também; os Ecos ganham um quarto da vida da peça original).
-- 2. fazer_ficha: o nível dá +0,25 de defesa (antes 1) e +10 de vida (antes 15). Os monstros 10% mais fortes ficam no jogo.
-- Os dois passos andam juntos e só uma vez (a marca é a ficha nova). Não altera contas, personagens nem itens de ninguém.
do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.fazer_ficha(uuid,text,jsonb)'::regprocedure);
 if position('h.def+floor(.25*n)' in src)=0 then
  update rp_pixel_private.cat_itens i set atributos=i.atributos||jsonb_build_object('hp',coalesce((i.atributos->>'hp')::numeric,0)+
    round(case i.slot when 'chest' then 1.6 when 'legs' then 1.3 when 'helmet' then 1.1 else .9 end*i.nivel))
  where i.kit and i.slot in('chest','legs','helmet','boots') and i.eco_de is null and not i.eco;
  update rp_pixel_private.cat_itens e set atributos=e.atributos||jsonb_build_object('hp',coalesce((e.atributos->>'hp')::numeric,0)+
    round(case o.slot when 'chest' then 1.6 when 'legs' then 1.3 when 'helmet' then 1.1 else .9 end*o.nivel)/4)
  from rp_pixel_private.cat_itens o where o.id=e.eco_de and e.kit and e.slot in('chest','legs','helmet','boots');
  antes:=src;
  src:=replace(src,$a$'def',h.def+n+coalesce(s.def,0)$a$,$b$'def',h.def+floor(.25*n)+coalesce(s.def,0)$b$);
  src:=replace(src,$a$'hp',h.hp+15*n+coalesce(s.hp,0)$a$,$b$'hp',h.hp+10*n+coalesce(s.hp,0)$b$);
  if src=antes or position('h.hp+10*n' in src)=0 then raise exception 'vida: fazer_ficha mudou'; end if;
  execute src;
 end if;
end $migration$;
