-- Pets da quest do nível 10 (pedido do dono, 24/12/2026): lebre (vida por segundo), mariposa (mana por segundo) e camaleão (dano físico ou
-- mágico, conforme o herói). Vêm só da quest: não caem de nada, não vão ao Mercado e não têm venda. Aplique depois de pets.sql e venda-cadeados.sql.
--  1. Os três entram em cat_config 'pets' (iguais a pets.json) e em cat_itens. Os outros 22 não mudam.
--  2. Nível por pet: `nivel` do pet, se tiver; senão, o geral (20).
--  3. Ficha: `vida` soma em vidaseg; `adapta` soma em 'fisico' ou 'magico', pelo tipo do golpe do herói (f.kind).
--  4. pet_missao_dar(c): sorteia um dos três que o herói ainda não tem (nem na coleção, nem na mochila) e põe na mochila do herói `c`.
--     Quem chama trava e grava a conta. Mochila cheia não perde o pet. Já tem os três: item nulo e nada muda.
-- Rodar de novo não muda nada. Se rodar pets.sql outra vez, rode este depois. Volta: desfazer-pets-missao.sql.
update rp_pixel_private.cat_config set valor=jsonb_set(valor,'{pets}',(valor->'pets')||$cfg${
 "lebre":{"nome":"Lebre de Morvane","rank":0,"voa":0,"nivel":10,"missao":"q010","passiva":"Fôlego novo","ef":{"vida":0.3},"quedas":[]},
 "mariposa":{"nome":"Mariposa de Luar","rank":0,"voa":1,"nivel":10,"missao":"q010","passiva":"Pó de luar","ef":{"mana":0.5},"quedas":[]},
 "camaleao":{"nome":"Camaleão da Ruptura","rank":0,"voa":0,"nivel":10,"missao":"q010","passiva":"Cor do dono","ef":{"adapta":1},"quedas":[]}}$cfg$::jsonb)
 where chave='pets';
insert into rp_pixel_private.cat_itens(id,base,slot,nivel,classes,maos,kit,premium,eco,eco_de,fonte,chance,raridade,grupo,loja,preco,venda,forja,forja_custo,mana,atributos)
select v.id,v.id,null,10,f.classes,0,true,false,false,null,null,null,0,null,null,0,0,null,null,null,'{}'::jsonb
from (select classes from rp_pixel_private.cat_itens where id='pet-gosma') f,(values('pet-lebre'),('pet-mariposa'),('pet-camaleao')) v(id)
on conflict(id) do update set raridade=excluded.raridade,venda=excluded.venda,nivel=excluded.nivel,classes=excluded.classes;

create or replace function rp_pixel_private.pet_ficha(f jsonb,c jsonb) returns jsonb language plpgsql stable set search_path to '' as $$
declare g jsonb; p jsonb; e jsonb; k text:=c->'pets'->>'ativo'; canal text;
begin
  if f is null or k is null or jsonb_typeof(c->'pets'->'tem') is distinct from 'array' or not (c->'pets'->'tem') ? k then return f; end if;
  select valor into g from rp_pixel_private.cat_config where chave='pets';
  p:=g->'pets'->k;e:=p->'ef';
  if e is null or coalesce((c->>'level')::int,1)<coalesce((p->>'nivel')::int,(g->>'nivel')::int) then return f; end if;
  f:=f||jsonb_build_object('pet',e||jsonb_build_object('id',k),
    'crit',least(100,coalesce((f->>'crit')::numeric,0)+coalesce((e->>'crit')::numeric,0)),
    'poder',(f->>'poder')::numeric*(1+coalesce((e->>'dano')::numeric,0)/100),
    'regen',(f->>'regen')::numeric+coalesce((e->>'mana')::numeric,0));
  -- Pets de quest: vida por segundo e o dano que segue o golpe do herói (mago, piromante e clériga batem com magia).
  if e ? 'vida' then f:=f||jsonb_build_object('vidaseg',coalesce((f->>'vidaseg')::numeric,0)+(e->>'vida')::numeric); end if;
  if e ? 'adapta' then
    canal:=case when f->>'kind' in('slash','pierce','blunt','physical') then 'fisico' else 'magico' end;
    f:=f||jsonb_build_object(canal,coalesce((f->>canal)::numeric,0)+(e->>'adapta')::numeric);
  end if;
  return f;
end $$;

create or replace function rp_pixel_private.pet_missao_dar(inout c jsonb,out item text) returns record language plpgsql volatile set search_path to '' as $$
begin
  select 'pet-'||p.key into item from rp_pixel_private.cat_config s cross join lateral jsonb_each(s.valor->'pets') p
   where s.chave='pets' and p.value ? 'missao' and not coalesce(c->'pets'->'tem','[]') ? p.key and not coalesce(c->'bag','[]') ? ('pet-'||p.key)
   order by random() limit 1;
  if item is not null then c:=c||jsonb_build_object('bag',coalesce(c->'bag','[]')||to_jsonb(item)); end if;
end $$;
revoke all on function rp_pixel_private.pet_ficha(jsonb,jsonb),rp_pixel_private.pet_missao_dar(jsonb) from public,anon,authenticated;

do $migration$
declare src text:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure); troca text[][]; k int;
begin
  if position('pet_missao' in src)=0 then
    troca:=array[
     [$a$elsif (c->>'level')::int<coalesce((select (s.valor->>'nivel')::int from rp_pixel_private.cat_config s where s.chave='pets'),20) then erro:='pet_nivel';$a$,
      $b$elsif (c->>'level')::int<coalesce((select coalesce(s.valor->'pets'->k->>'nivel',s.valor->>'nivel')::int from rp_pixel_private.cat_config s where s.chave='pets'),20) then erro:='pet_nivel';$b$],
     [$a$    elsif op in('vender','descartar') and rp_pixel_private.trancado(c,x) then erro:='trancado'; end if;$a$,
      $b$    elsif op='vender' and i.id like 'pet-%' and i.venda=0 then erro:='pet_missao';
    elsif op in('vender','descartar') and rp_pixel_private.trancado(c,x) then erro:='trancado'; end if;$b$],
     [$a$      elsif rp_pixel_private.trancado(c,x) then erro:='trancado';
      elsif total is null$a$,$b$      elsif i.id like 'pet-%' and i.venda=0 then erro:='pet_missao';
      elsif rp_pixel_private.trancado(c,x) then erro:='trancado';
      elsif total is null$b$]];
    for k in 1..array_length(troca,1) loop
      if array_length(string_to_array(src,troca[k][1]),1)<>2 then raise exception 'pets-missao: trecho % de jogo_command mudou',k; end if;
      src:=replace(src,troca[k][1],troca[k][2]);
    end loop;
    execute src;
  end if;
end $migration$;
