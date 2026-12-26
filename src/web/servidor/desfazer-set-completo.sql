-- Volta de set-completo.sql: o conjunto inteiro deixa de ter efeito próprio no servidor; as passivas por peça ficam. Gerado por servidor/gerar-passivas.cjs.
begin;
update rp_pixel_private.cat_config set valor=valor-'cheios' where chave='passivas';
-- De qual passiva é cada peça vestida: a do chefe que a solta (o Eco dele também) ou a do conjunto. Acende com uma peça da raridade `rank` ou melhor.
create or replace function rp_pixel_private.passiva_ficha(f jsonb,c jsonb) returns jsonb language plpgsql stable set search_path to '' as $f$
declare cf jsonb; pe jsonb; r record; v numeric; dano numeric:=0; cura numeric:=0; pas jsonb:='{}'; gol jsonb:='[]'; g jsonb;
begin
  if f is null then return null; end if;
  f:=f-'passivas'-'passiva'-'golpes'-'teto';
  if jsonb_typeof(c->'equipment') is distinct from 'object' or c->'equipment'='{}' then return f; end if;
  select valor into cf from rp_pixel_private.cat_config where chave='passivas';
  select valor into pe from rp_pixel_private.cat_config where chave='passivas_pecas';
  for r in select z.k,count(*)::int n,max(z.raridade) maior from (
      select case when i.fonte ~ '^(w_|eco-|d_)' and cf->'grupos' ? regexp_replace(i.fonte,'^(w_|eco-|d_)','') then regexp_replace(i.fonte,'^(w_|eco-|d_)','') else pe->>i.base end k,i.raridade
      from jsonb_each_text(c->'equipment') q join rp_pixel_private.cat_itens i on i.id=q.value where i.slot is not null) z where z.k is not null group by 1 order by 1 loop
    if r.maior<(cf->>'rank')::int then continue; end if;
    g:=cf->'grupos'->r.k; v:=(g->'v'->>(least(jsonb_array_length(g->'v'),r.n)-1))::numeric; pas:=pas||jsonb_build_object(r.k,v);
    if g->>'tipo'='cura' then cura:=cura+v*(g->>'media')::numeric; else dano:=dano+v*(g->>'media')::numeric; gol:=gol||jsonb_build_array((g-'v'-'media')||jsonb_build_object('k',r.k,'v',v)); end if;
  end loop;
  if pas='{}' then return f; end if;
  return f||jsonb_build_object('passivas',pas,'passiva',round(least((cf->>'teto')::numeric,dano)+cura,2),'teto',cf->'teto','golpes',gol);
end $f$;
do $migration$
declare src text:=pg_get_functiondef('rp_pixel_private.registrar_usos(jsonb,text,jsonb,jsonb,numeric)'::regprocedure); t text[];
begin
  if position('set-completo' in src)>0 then
    foreach t slice 1 in array array[
      [$t$mp numeric; maximo numeric:=(f->>'mp')::numeric; cheio jsonb:=f->'cheio';$t$,$t$mp numeric; maximo numeric:=(f->>'mp')::numeric;$t$],
      [$t$  if cheio is not null and coalesce((select pl.hunt_pvp from rp_pixel_private.players pl where pl.user_id=auth.uid()),false) then cheio:=null; end if; -- set-completo
  mp:=least(maximo,coalesce((st->>'mp')::numeric,maximo)+greatest(0,least(30,passou))*((f->>'regen')::numeric+coalesce((cheio->>'fonte')::numeric,0)));$t$,$t$  mp:=least(maximo,coalesce((st->>'mp')::numeric,maximo)+greatest(0,least(30,passou))*(f->>'regen')::numeric);$t$],
      [$t$when 'f' then .05 else 0 end) else 0 end;
    if cheio->'poupa' is not null then custo:=round(custo*(1-(cheio->>'poupa')::numeric/100)); end if;$t$,$t$when 'f' then .05 else 0 end) else 0 end;$t$]
    ] loop
      if (length(src)-length(replace(src,t[1],'')))<>length(t[1]) then raise exception 'desfazer-set-completo: registrar_usos mudou em %',t[1]; end if;
      src:=replace(src,t[1],t[2]);
    end loop;
    execute src;
  end if;
end $migration$;
update rp_pixel_private.combate set ficha_ate=now();
commit;
