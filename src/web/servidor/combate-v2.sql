-- Combate v2: papéis das classes, tipos de dano e Poder com os itens. Mesmas contas de rpg-system.js e poder.js.
--  1. Ficha (fazer_ficha passa por combate_ficha):
--     - Papel da classe muda o crescimento por nível (ataque, defesa, def. mágica, vida, mana):
--       tanque (Knight, Anão, Centurião) 2,2 / 0,6 / 0,5 / 14 / 8; dano físico (Viking, Monge, Samurai, Arqueiro) 3,4 / 0,25 / 0,25 / 10 / 9;
--       dano mágico (Arcanista, Pyromancer) 3,6 / 0,15 / 0,8 / 8 / 15; suporte (Clériga) 2,6 / 0,25 / 0,8 / 10 / 15. Antes todos 3 / 0,25 / 0,8 / 10 / 12.
--     - Arcanista bate com mágico, Pyromancer com fogo e Clériga com sagrado, qualquer que seja o cajado.
--       As outras classes batem com o tipo físico da arma (ou o da classe, se a arma não for física).
--     - Dano físico ganha +5% de crítico. Dano mágico ignora 25% da defesa mágica do alvo ('pen').
--       Tanque recebe 15% menos dano e suporte cura 20% mais: os dois valem no jogo, onde o dano dos monstros e a cura acontecem.
--     - Afixos dos itens: físico e roubo de vida somam aos das jóias; a resistência dos itens vai para 'resist_itens' (Poder).
--  2. forca: a defesa mágica do monstro cai pela penetração ('pen') do herói.
--  3. poder: o dano extra de elemento das armas conta como ataque; a resistência dos itens conta como a das jóias.
--  4. PvP (world_command): o dano sai do papel. Tanque 13, dano físico 18, dano mágico 19, suporte 13; o alvo tira
--     4 (tanque), 2 (suporte), 1 (dano físico) ou 0 (dano mágico). Antes era uma tabela por classe, com ids antigos.
-- Depois deste arquivo, aplique servidor/afixos.sql (linhas a mais nos itens pela raridade).
-- Preserva as funções instaladas e troca só os trechos abaixo. Se um trecho não for encontrado, nada é aplicado. Rodar de novo não muda nada.

create or replace function rp_pixel_private.papel_de(heroi text) returns text
language sql immutable set search_path to '' as $$
  select case when heroi in('glad','dwarf','cent','pal') then 'tanque' when heroi in('mage','pyro') then 'magico'
    when heroi='clerig' then 'suporte' else 'fisico' end
$$;

create or replace function rp_pixel_private.combate_ficha(f jsonb,heroi text,c jsonb) returns jsonb
language plpgsql stable set search_path to '' as $$
declare n int:=greatest(0,coalesce((c->>'level')::int,1)-1); papel text:=rp_pixel_private.papel_de(heroi);
  el text:=case heroi when 'mage' then 'magic' when 'pyro' then 'fire' when 'clerig' then 'holy' end;
  g numeric[]; tipo text; fis numeric; rou numeric; res numeric;
begin
  if f is null then return f; end if;
  g:=case papel when 'tanque' then array[2.2,.6,.5,14,8] when 'magico' then array[3.6,.15,.8,8,15]
    when 'suporte' then array[2.6,.25,.8,10,15] else array[3.4,.25,.25,10,9] end;
  select h.tipo into tipo from rp_pixel_private.cat_herois h where h.id=heroi;
  select coalesce(sum((a->>'fisico')::numeric),0),coalesce(sum((a->>'roubo')::numeric),0),
    coalesce(sum((select sum(v::numeric) from jsonb_each_text(case when jsonb_typeof(a->'resist')='object' then a->'resist' else '{}' end) x(k,v))),0)
    into fis,rou,res
  from (select i.atributos a from jsonb_each_text(case when jsonb_typeof(c->'equipment')='object' then c->'equipment' else '{}' end) q
    join rp_pixel_private.cat_itens i on i.id=q.value) z;
  return f||jsonb_build_object(
    'atk',(f->>'atk')::numeric-3*n+floor(g[1]*n),
    'def',(f->>'def')::numeric-floor(.25*n)+floor(g[2]*n),
    'mdef',(f->>'mdef')::numeric-floor(.8*n)+floor(g[3]*n),
    'hp',(f->>'hp')::numeric-10*n+round(g[4]*n),
    'mp',(f->>'mp')::numeric-12*n+round(g[5]*n),
    'kind',case when el is not null then el when f->>'kind' in('slash','pierce','blunt','physical') then f->>'kind' else coalesce(tipo,f->>'kind') end,
    'crit',least(100,coalesce((f->>'crit')::numeric,0)+case papel when 'fisico' then 5 else 0 end),
    'fisico',coalesce((f->>'fisico')::numeric,0)+fis,
    'roubo',coalesce((f->>'roubo')::numeric,0)+rou,
    'resist_itens',res,
    'pen',case papel when 'magico' then 25 else 0 end,
    'papel',papel);
end $$;
revoke all on function rp_pixel_private.papel_de(text),rp_pixel_private.combate_ficha(jsonb,text,jsonb) from public,anon,authenticated;

create or replace function rp_pixel_private.poder(f jsonb) returns int language sql immutable set search_path to '' as $$
  select round((
    ((f->>'atk')::numeric+coalesce((select sum(value::numeric) from jsonb_each_text(case when jsonb_typeof(f->'bonus')='object' then f->'bonus' else '{}' end)),0))*8
      *(1+(coalesce((select sum(value::numeric) from jsonb_each_text(case when jsonb_typeof(f->'elementos')='object' then f->'elementos' else '{}' end)),0)
          +coalesce((f->>'fisico')::numeric,0))/100)
      *(1+coalesce((f->'joias'->>'velocidade')::numeric,0)/100)*(1+coalesce((f->>'roubo')::numeric,0)/100)
    +(f->>'def')::numeric*4+(f->>'mdef')::numeric*3+(f->>'hp')::numeric+(f->>'mp')::numeric*.5
    +coalesce((f->>'crit')::numeric,0)*6
    +(coalesce((select sum(value::numeric) from jsonb_each_text(case when jsonb_typeof(f->'resist')='object' then f->'resist' else '{}' end)),0)
      +coalesce((f->>'resist_itens')::numeric,0))*10
  )*coalesce((f->>'poder')::numeric,1))::int
$$;
revoke all on function rp_pixel_private.poder(jsonb) from public,anon,authenticated;

do $migration$
declare src text; antes text;
begin
 -- 1. Ficha: a de hoje vira ficha_v1; fazer_ficha passa pelo papel da classe.
 if to_regprocedure('rp_pixel_private.ficha_v1(uuid,text,jsonb)') is null then
  src:=pg_get_functiondef('rp_pixel_private.ficha_base(uuid,text,jsonb)'::regprocedure);
  if position('h.dano+3*n' in src)=0 or position('h.def+floor(.25*n)' in src)=0 or position('h.mdef+floor(.8*n)' in src)=0
     or position('h.hp+10*n' in src)=0 or position('h.mp+12*n' in src)=0 then
   raise exception 'combate-v2: crescimento por nível de ficha_base mudou';
  end if;
  alter function rp_pixel_private.fazer_ficha(uuid,text,jsonb) rename to ficha_v1;
  execute $f$create or replace function rp_pixel_private.fazer_ficha(conta uuid,heroi text,c jsonb) returns jsonb
   language sql stable set search_path to '' as $b$ select rp_pixel_private.combate_ficha(rp_pixel_private.ficha_v1(conta,heroi,c),heroi,c) $b$$f$;
  revoke all on function rp_pixel_private.fazer_ficha(uuid,text,jsonb),rp_pixel_private.ficha_v1(uuid,text,jsonb) from public,anon,authenticated;
 end if;

 -- 2. Golpe: penetração mágica.
 src:=pg_get_functiondef('rp_pixel_private.forca(jsonb,rp_pixel_private.cat_criaturas)'::regprocedure);
 if position($a$f->>'pen'$a$ in src)=0 then
  antes:=src;src:=replace(src,$a$then m.def else m.mdef end$a$,$b$then m.def else m.mdef*(1-least(90,coalesce((f->>'pen')::numeric,0))/100) end$b$);
  if src=antes then raise exception 'combate-v2: forca mudou'; end if;
  execute src;
 end if;

 -- 4. PvP pelo papel.
 src:=pg_get_functiondef('rp_pixel_private.world_command(text,jsonb)'::regprocedure);
 if position('papel_de(a.class_id)' in src)=0 then
  antes:=src;
  src:=replace(src,$a$dmg:=case a.class_id when 'hammer' then 22 when 'sam' then 18 when 'lance' then 17 when 'arch' then 14 when 'cent' then 12 when 'pal' then 14 else 16 end;$a$,
   $b$dmg:=case rp_pixel_private.papel_de(a.class_id) when 'tanque' then 13 when 'magico' then 19 when 'suporte' then 13 else 18 end;$b$);
  if src=antes then raise exception 'combate-v2: dano do PvP mudou'; end if;
  antes:=src;
  src:=replace(src,$a$dmg:=greatest(1,dmg-case b.class_id when 'cent' then 4 when 'pal' then 3 else 1 end);$a$,
   $b$dmg:=greatest(1,dmg-case rp_pixel_private.papel_de(b.class_id) when 'tanque' then 4 when 'suporte' then 2 when 'magico' then 0 else 1 end);$b$);
  if src=antes then raise exception 'combate-v2: defesa do PvP mudou'; end if;
  execute src;
 end if;
end $migration$;
