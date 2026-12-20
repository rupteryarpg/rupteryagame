-- Drop das jóias mais raro e por nível.
--  1. Só caem de monstro do nível `nivelMin` (50) para cima, nas hunts e nos Ecos.
--  2. Chance por abate = `chancePor100` ÷ 100: Pequena 5%, Média 2% e Grande 0,5% a cada 100 abates (× bônus da hunt PvP).
--  3. A Grande só cai de Elite (qualquer cor) ou de Eco (`grandeSoEliteEco`). A Perfeita continua só pela fusão.
-- Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.
insert into rp_pixel_private.cat_config(chave,valor) values('joias',$cfg${"versao":3,"resMax":75,"slotsAtaque":["weapon","offhand"],"slotsDefesa":["helmet","chest","legs","hands","boots","ring","ring2","neck"],"slotsPorRaridade":[[70,20,7,3],[70,20,7,3],[70,20,7,3],[50,30,14,6],[35,35,20,10],[20,35,30,15]],"chancePor100":[5,2,0.5],"nivelMin":50,"grandeSoEliteEco":true,"tiers":["Pequena","Média","Grande","Perfeita"],"raridadeTier":[1,2,3,4],"venda":[100,400,1500,6000],"encaixar":[500,2000,8000,32000],"remover":[750,3000,12000,48000],"fusao":4,"fundir":[0,0,0],"tipos":{"fisico":{"nome":"Poder Físico","lado":"ataque","efeito":"fisico","valores":[2,3.5,5,7],"cor":"#d8c9a8"},"impacto":{"nome":"Impacto","lado":"ataque","efeito":"impacto","valores":[2,3.5,5,7],"cor":"#c98f4a"},"fogo":{"nome":"Fogo","lado":"ataque","efeito":"elemento","el":"fire","valores":[2,3.5,5,7],"cor":"#ff6a2a"},"gelo":{"nome":"Gelo","lado":"ataque","efeito":"elemento","el":"ice","valores":[2,3.5,5,7],"cor":"#7fd6ff"},"sagrado":{"nome":"Sagrado","lado":"ataque","efeito":"elemento","el":"holy","valores":[2,3.5,5,7],"cor":"#ffe27a"},"sombrio":{"nome":"Sombrio","lado":"ataque","efeito":"elemento","el":"dark","valores":[2,3.5,5,7],"cor":"#a46bff"},"critico":{"nome":"Crítico","lado":"ataque","efeito":"critico","valores":[1,2,3,7],"cor":"#ff4d6d"},"velocidade":{"nome":"Velocidade","lado":"ataque","efeito":"velocidade","valores":[2,3,5,7],"cor":"#7dffb0"},"roubo":{"nome":"Roubo de Vida","lado":"ataque","efeito":"roubo","valores":[1,1.5,2,7],"cor":"#c3132f"},"res-fisica":{"nome":"Resistência Física","lado":"defesa","efeito":"resist","el":"physical","valores":[2,3.5,5,7],"cor":"#b9b2a4"},"res-fogo":{"nome":"Resistência ao Fogo","lado":"defesa","efeito":"resist","el":"fire","valores":[2,3.5,5,7],"cor":"#ff8a4a"},"res-gelo":{"nome":"Resistência ao Gelo","lado":"defesa","efeito":"resist","el":"ice","valores":[2,3.5,5,7],"cor":"#9ee4ff"},"res-sagrado":{"nome":"Resistência Sagrada","lado":"defesa","efeito":"resist","el":"holy","valores":[2,3.5,5,7],"cor":"#fff0a8"},"res-sombrio":{"nome":"Resistência Sombria","lado":"defesa","efeito":"resist","el":"dark","valores":[2,3.5,5,7],"cor":"#8a5ad8"},"res-veneno":{"nome":"Resistência ao Veneno","lado":"defesa","efeito":"resist","el":"poison","valores":[2,3.5,5,7],"cor":"#8be04a"},"res-natureza":{"nome":"Resistência à Natureza","lado":"defesa","efeito":"resist","el":"nature","valores":[2,3.5,5,7],"cor":"#4fc77a"}},"regioes":{"ceus":["res-sombrio","res-fogo","sagrado","gelo"],"descida":["res-sagrado","res-gelo","sombrio","fogo"],"ruinas":["res-veneno","res-natureza","fogo"],"bosque":["res-fisica","fisico","impacto"]},"areas":{"ceu":"ceus","harpias":"ceus","coroa":"ceus","estige":"descida","muralhas":"descida","hades":"descida","atrio":"ruinas","estatuas":"ruinas","templo":"ruinas","labirinto":"ruinas","bosque":"bosque","esgotos":"bosque"},"universal":["critico","velocidade","roubo"],"universalAte":2}$cfg$::jsonb)
  on conflict(chave) do update set valor=excluded.valor;

-- Jóia de um abate: `nivel` do monstro, `especial` = Elite ou Eco. Sorteia o tamanho pela chance; o tipo, entre os da região e os de qualquer hunt.
create or replace function rp_pixel_private.joia_sorteio(area_chave text,taxa numeric,nivel int,especial boolean) returns text
language plpgsql volatile set search_path to '' as $$
declare cfg jsonb; r numeric:=random()*100; c1 numeric; c2 numeric; c3 numeric; tier int; grupo text[];
begin
  select valor into cfg from rp_pixel_private.cat_config where chave='joias';
  if cfg is null or coalesce(nivel,0)<coalesce((cfg->>'nivelMin')::int,0) then return null; end if;
  c1:=(cfg->'chancePor100'->>0)::numeric/100*taxa; c2:=(cfg->'chancePor100'->>1)::numeric/100*taxa;
  c3:=case when especial or not coalesce((cfg->>'grandeSoEliteEco')::boolean,false) then (cfg->'chancePor100'->>2)::numeric/100*taxa else 0 end;
  tier:=case when r<c3 then 3 when r<c3+c2 then 2 when r<c3+c2+c1 then 1 end;
  if tier is null then return null; end if;
  grupo:=array(select jsonb_array_elements_text(coalesce(cfg->'regioes'->(cfg->'areas'->>area_chave),'[]')))
    ||case when tier<=(cfg->>'universalAte')::int then array(select jsonb_array_elements_text(cfg->'universal')) else '{}'::text[] end;
  if cardinality(grupo)=0 then return null; end if;
  return 'joia-'||grupo[1+floor(random()*cardinality(grupo))::int]||'-'||tier;
end $$;
revoke all on function rp_pixel_private.joia_sorteio(text,numeric,int,boolean) from public,anon,authenticated;

do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.premiar(jsonb,jsonb,text,jsonb,text,integer,integer,integer,boolean,text,integer)'::regprocedure);
 if position('joia_sorteio(z.chave,taxa,' in src)=0 then
  antes:=src;src:=replace(src,$a$  if modo='caca' and z.id is not null then
    joia:=rp_pixel_private.joia_sorteio(z.chave,taxa);$a$,$b$  if modo in('caca','eco') then
    joia:=rp_pixel_private.joia_sorteio(z.chave,taxa,case when modo='eco' then greatest(m.nivel,coalesce(nivel_eco,0)) else m.nivel end,modo='eco' or grau>0);$b$);
  if src=antes then raise exception 'joias-drop: sorteio de premiar mudou'; end if;
  antes:=src;src:=replace(src,$a$-- Jóias: só nas hunts. III 0,5%, II 1%, I 2% por abate (× bônus da hunt PvP); o tipo vem da região (cat_config 'joias').$a$,$b$-- Jóias: monstro do nível 50 para cima, nas hunts e nos Ecos; chance a cada 100 abates em cat_config 'joias'. Grande só de Elite ou Eco.$b$);
  if src=antes then raise exception 'joias-drop: comentário de premiar mudou'; end if;
  execute src;
 end if;
end $migration$;
