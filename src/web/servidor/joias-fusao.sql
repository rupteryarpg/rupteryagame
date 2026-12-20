-- Jóias em quatro tamanhos e fusão no Ferreiro.
--  1. Tamanhos: Pequena, Média, Grande (caem nas hunts: 2%, 1%, 0,5%) e Perfeita (+7%, só pela fusão). As jóias de qualquer hunt
--     (Crítico, Velocidade, Roubo de Vida) continuam caindo só até a Média, mas agora chegam à Grande e à Perfeita pela fusão.
--  2. cat_config 'joias' passa a ter o 4º valor de cada tipo, custos da Perfeita, `fusao` (quantas iguais) e `fundir` (ouro por fusão).
--  3. jogo_command: operação `fundir_joia` (vila): C.fusao jóias do mesmo tipo e tamanho viram uma do tamanho seguinte; fica no livro-razão.
-- Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.
insert into rp_pixel_private.cat_config(chave,valor) values('joias',$cfg${"versao":2,"resMax":75,"slotsAtaque":["weapon","offhand"],"slotsDefesa":["helmet","chest","legs","hands","boots","ring","ring2","neck"],"slotsPorRaridade":[[70,20,7,3],[70,20,7,3],[70,20,7,3],[50,30,14,6],[35,35,20,10],[20,35,30,15]],"chance":[2.0,1.0,0.5],"tiers":["Pequena","Média","Grande","Perfeita"],"raridadeTier":[1,2,3,4],"venda":[100,400,1500,6000],"encaixar":[500,2000,8000,32000],"remover":[750,3000,12000,48000],"fusao":4,"fundir":[0,0,0],"tipos":{"fisico":{"nome":"Poder Físico","lado":"ataque","efeito":"fisico","valores":[2,3.5,5,7],"cor":"#d8c9a8"},"impacto":{"nome":"Impacto","lado":"ataque","efeito":"impacto","valores":[2,3.5,5,7],"cor":"#c98f4a"},"fogo":{"nome":"Fogo","lado":"ataque","efeito":"elemento","el":"fire","valores":[2,3.5,5,7],"cor":"#ff6a2a"},"gelo":{"nome":"Gelo","lado":"ataque","efeito":"elemento","el":"ice","valores":[2,3.5,5,7],"cor":"#7fd6ff"},"sagrado":{"nome":"Sagrado","lado":"ataque","efeito":"elemento","el":"holy","valores":[2,3.5,5,7],"cor":"#ffe27a"},"sombrio":{"nome":"Sombrio","lado":"ataque","efeito":"elemento","el":"dark","valores":[2,3.5,5,7],"cor":"#a46bff"},"critico":{"nome":"Crítico","lado":"ataque","efeito":"critico","valores":[1,2,3,7],"cor":"#ff4d6d"},"velocidade":{"nome":"Velocidade","lado":"ataque","efeito":"velocidade","valores":[2,3,5,7],"cor":"#7dffb0"},"roubo":{"nome":"Roubo de Vida","lado":"ataque","efeito":"roubo","valores":[1,1.5,2,7],"cor":"#c3132f"},"res-fisica":{"nome":"Resistência Física","lado":"defesa","efeito":"resist","el":"physical","valores":[2,3.5,5,7],"cor":"#b9b2a4"},"res-fogo":{"nome":"Resistência ao Fogo","lado":"defesa","efeito":"resist","el":"fire","valores":[2,3.5,5,7],"cor":"#ff8a4a"},"res-gelo":{"nome":"Resistência ao Gelo","lado":"defesa","efeito":"resist","el":"ice","valores":[2,3.5,5,7],"cor":"#9ee4ff"},"res-sagrado":{"nome":"Resistência Sagrada","lado":"defesa","efeito":"resist","el":"holy","valores":[2,3.5,5,7],"cor":"#fff0a8"},"res-sombrio":{"nome":"Resistência Sombria","lado":"defesa","efeito":"resist","el":"dark","valores":[2,3.5,5,7],"cor":"#8a5ad8"},"res-veneno":{"nome":"Resistência ao Veneno","lado":"defesa","efeito":"resist","el":"poison","valores":[2,3.5,5,7],"cor":"#8be04a"},"res-natureza":{"nome":"Resistência à Natureza","lado":"defesa","efeito":"resist","el":"nature","valores":[2,3.5,5,7],"cor":"#4fc77a"}},"regioes":{"ceus":["res-sombrio","res-fogo","sagrado","gelo"],"descida":["res-sagrado","res-gelo","sombrio","fogo"],"ruinas":["res-veneno","res-natureza","fogo"],"bosque":["res-fisica","fisico","impacto"]},"areas":{"ceu":"ceus","harpias":"ceus","coroa":"ceus","estige":"descida","muralhas":"descida","hades":"descida","atrio":"ruinas","estatuas":"ruinas","templo":"ruinas","labirinto":"ruinas","bosque":"bosque","esgotos":"bosque"},"universal":["critico","velocidade","roubo"],"universalAte":2}$cfg$::jsonb)
  on conflict(chave) do update set valor=excluded.valor;
-- As 64 jóias (16 tipos × 4 tamanhos), iguais às de catalogo.sql.
insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos)
select 'joia-'||t.key||'-'||n,'joia-'||t.key||'-'||n,null,1,'{arch,cent,clerig,dwarf,glad,hammer,lance,mage,monk,pal,pyro,sam,viking}',0,true,false,false,null,null,null,
  (c.valor->'raridadeTier'->>(n-1))::int,null,null,0,(c.valor->'venda'->>(n-1))::int,null,null,null,'{}'::jsonb
from rp_pixel_private.cat_config c cross join jsonb_each(c.valor->'tipos') t cross join generate_series(1,jsonb_array_length(c.valor->'tiers')) n
where c.chave='joias'
on conflict(id) do update set nivel=excluded.nivel,classes=excluded.classes,raridade=excluded.raridade,venda=excluded.venda;

-- Soma das jóias encaixadas nas peças vestidas, por tipo (agora com o 4º tamanho).
create or replace function rp_pixel_private.joias_bonus(c jsonb) returns jsonb
language sql stable set search_path to '' as $$
  select coalesce(jsonb_object_agg(tipo,total),'{}') from (
    select j.tipo,sum((cfg.valor->'tipos'->j.tipo->'valores'->>(j.tier-1))::numeric) total
    from jsonb_each_text(case when jsonb_typeof(c->'equipment')='object' then c->'equipment' else '{}' end) q
    cross join lateral jsonb_array_elements_text(coalesce(c->'joias'->(c->'starKeys'->'equipment'->>q.key)->'p','[]')) p(id)
    cross join lateral (select substring(p.id from '^joia-(.+)-[1-4]$') tipo,right(p.id,1)::int tier) j
    cross join rp_pixel_private.cat_config cfg
    where cfg.chave='joias' and cfg.valor->'tipos' ? j.tipo
    group by j.tipo) x
$$;
revoke all on function rp_pixel_private.joias_bonus(jsonb) from public,anon,authenticated;

do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('fundir_joia' in src)=0 then
  antes:=src;src:=replace(src,$a$'encaixar','tirar_joia') and not na_vila$a$,$b$'encaixar','tirar_joia','fundir_joia') and not na_vila$b$);
  if src=antes then raise exception 'fusao: lista da vila mudou'; end if;
  antes:=src;src:=replace(src,$a$k:=substring(material from '^joia-(.+)-[123]$');$a$,$b$k:=substring(material from '^joia-(.+)-[1-4]$');$b$);
  if src=antes then raise exception 'fusao: encaixe mudou'; end if;
  antes:=src;src:=replace(src,$a$  elsif op in('encaixar','tirar_joia') then$a$,$b$  elsif op='fundir_joia' then
    -- Ferreiro (vila): `fusao` jóias iguais (mesmo tipo e tamanho) viram uma do tamanho seguinte. Custo em `fundir`. Livro-razão sempre.
    select valor into g from rp_pixel_private.cat_config where chave='joias';
    material:=payload->>'joia'; k:=substring(material from '^joia-(.+)-[1-4]$'); grau:=case when k is not null then right(material,1)::int end;
    n:=coalesce((g->>'fusao')::int,4);
    if k is null or g->'tipos'->k is null or not exists(select from rp_pixel_private.cat_itens t where t.id=material) then erro:='joia_invalida';
    elsif grau>=jsonb_array_length(g->'tiers') or not exists(select from rp_pixel_private.cat_itens t where t.id='joia-'||k||'-'||(grau+1)) then erro:='joia_maxima';
    elsif (select count(*) from jsonb_array_elements(b->'bolsa') e where e.value->>0=material)<n then erro:='poucas_joias';
    elsif (c->>'gold')::bigint<coalesce((g->'fundir'->>(grau-1))::int,0) then erro:='sem_ouro';
    else
      golpe:=coalesce((g->'fundir'->>(grau-1))::int,0);
      b:=jsonb_set(b,'{bolsa}',(select coalesce(jsonb_agg(v.value order by v.o),'[]') from (select e.value,e.o,row_number() over(partition by e.value->>0=material order by e.o desc) r
        from jsonb_array_elements(b->'bolsa') with ordinality e(value,o)) v where not (v.value->>0=material and v.r<=n)));
      if rp_pixel_private.cheia(rp_pixel_private.ids(b->'bolsa'),'joia-'||k||'-'||(grau+1),(f->>'espacos')::int) then erro:='cheia';
      else
        b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||jsonb_build_array(jsonb_build_array('joia-'||k||'-'||(grau+1),null)));
        detalhe:=jsonb_build_object('joia',material,'quantas',n,'nova','joia-'||k||'-'||(grau+1),'custo',golpe);
        if golpe>0 then c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-golpe);
        else perform rp_pixel_private.anotar(me,ch,op,(c->>'gold')::bigint,(c->>'gold')::bigint,detalhe); end if;
      end if;
    end if;
  elsif op in('encaixar','tirar_joia') then$b$);
  if src=antes then raise exception 'fusao: operações mudaram'; end if;
  execute src;
 end if;
end $migration$;
