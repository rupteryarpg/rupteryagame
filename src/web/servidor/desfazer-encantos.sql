-- Desfaz encantos.sql: volta as funções e a tabela guardadas em copia_encantos. Publique junto o deploy anterior.
-- A cópia é de antes de ouro-da-conta.sql e depot.sql: aplique os dois de novo logo depois, senão o depot para de atender.
-- Peça encantada no formato novo fica, na regra antiga, com o melhor bônus que ela conhece (ou sem encantamento, se nenhum servir). O
-- encantamento inteiro fica guardado em en_v2 (e a escolha pendente em pe_v2) e volta se encantos.sql for aplicado de novo.
do $desfazer$
declare r record; antigos text[]:=array['crit','haste','fisico','roubo','bonus','hp','mp','cura','resist','move'];
begin
 if not exists(select from rp_pixel_private.copia_encantos) then raise exception 'desfazer-encantos: sem cópia'; end if;
 for r in select * from rp_pixel_private.copia_encantos where nome<>'cat_config' loop execute r.def; end loop;
 update rp_pixel_private.cat_config set valor=(select def::jsonb from rp_pixel_private.copia_encantos where nome='cat_config') where chave='encantamento';
 update rp_pixel_private.world_accounts w set rev=w.rev+1,data=jsonb_set(w.data,'{characters}',(select jsonb_object_agg(h.key,
   case when jsonb_typeof(h.value->'joias')='object' then h.value||jsonb_build_object('joias',(select coalesce(jsonb_object_agg(j.key,
     case when j.value->'en' ? 'l' or j.value->'pe' ? 'l' then (j.value-'en'-'pe')
       ||case when j.value ? 'en' then jsonb_build_object('en_v2',j.value->'en') else '{}' end||case when j.value ? 'pe' then jsonb_build_object('pe_v2',j.value->'pe') else '{}' end
       ||coalesce((select jsonb_build_object('en',l) from jsonb_array_elements(rp_pixel_private.encanto_linhas(j.value->'en')) l where l->>'k'=any(antigos) order by (l->>'r')::int desc limit 1),'{}')
     else j.value end),'{}') from jsonb_each(h.value->'joias') j)) else h.value end) from jsonb_each(w.data->'characters') h))
  where jsonb_typeof(w.data->'characters')='object' and w.data->>'characters' ~ '"(en|pe)": *\{"[lq]"';
 -- As funções novas (encanto_*, sangrar*) ficam sem uso.
 delete from rp_pixel_private.copia_encantos;
end $desfazer$;
