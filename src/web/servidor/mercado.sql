-- Mercado entre jogadores: tabela de anúncios e cinco operações (listar, anunciar, comprar, cancelar, receber), só na vila.
-- Anunciar custa 2% do preço; quem vende recebe o ouro ao pedir `mercado_receber`. Vendido ou cancelado, o anúncio fica como histórico.
-- Se algum trecho não bater, nada é aplicado. Rodar de novo não muda nada.
-- Mercado entre jogadores: cada linha é um anúncio. Vendido ou cancelado, a linha fica como histórico.
create table if not exists rp_pixel_private.mercado(id bigint generated always as identity primary key,
  vendedor uuid not null references auth.users(id) on delete cascade, nome text not null, item text not null,
  preco bigint not null check(preco between 1 and 100000000), criado timestamptz not null default now(),
  vendido timestamptz, comprador uuid, recebido boolean not null default false,
  marca text, marca_dados jsonb); -- marca de Poeira Estelar da peça: sai da carteira de quem vende e entra na de quem compra
create index if not exists mercado_ativos on rp_pixel_private.mercado(item,preco) where vendido is null;
alter table rp_pixel_private.mercado enable row level security;
revoke all on rp_pixel_private.mercado from public,anon,authenticated,service_role;
do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('mercado_listar' in src)=0 then
  antes:=src;src:=replace(src,$a$falhou boolean:=false; material text;$a$,$b$falhou boolean:=false; material text; oferta rp_pixel_private.mercado%rowtype;$b$);
  if src=antes then raise exception 'mercado: declaração mudou'; end if;
  antes:=src;src:=replace(src,$a$'encantar','abencoar') and not na_vila$a$,$b$'encantar','abencoar','mercado_listar','mercado_anunciar','mercado_comprar','mercado_cancelar','mercado_receber') and not na_vila$b$);
  if src=antes then raise exception 'mercado: lista da vila mudou'; end if;
  antes:=src;src:=replace(src,$a$  elsif op='encantar' then$a$,$b$  elsif op in('mercado_listar','mercado_anunciar','mercado_comprar','mercado_cancelar','mercado_receber') then
    -- Mercado entre jogadores (só na vila). Anunciar custa 2% do preço, pago na hora e sem devolução. Quem vende recebe o ouro em `mercado_receber`.
    if op='mercado_anunciar' then
      x:=b->'bolsa'->n; select * into i from rp_pixel_private.cat_itens where id=x->>0;
      total:=floor((payload->>'preco')::numeric); golpe:=greatest(1,ceil(coalesce(total,0)*.02));
      if n is null or n<0 or i.id is null or i.id is distinct from payload->>'item' then erro:='mudou';
      elsif total is null or total<1 or total>100000000 then erro:='preco_invalido';
      elsif (select count(*) from rp_pixel_private.mercado o where o.vendedor=me and o.vendido is null)>=20 then erro:='limite_de_anuncios';
      elsif (c->>'gold')::bigint<golpe then erro:='sem_ouro';
      else
        b:=jsonb_set(b,'{bolsa}',(b->'bolsa')-n);c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-golpe);
        -- a marca de Poeira acompanha a peça: sai da carteira deste herói e fica guardada no anúncio
        insert into rp_pixel_private.mercado(vendedor,nome,item,preco,marca,marca_dados) values(me,left(coalesce(nullif(conta.data->>'nick',''),'Aventureiro'),24),i.id,total::bigint,
          x->>1,(select w.marks->(x->>1) from rp_pixel_private.star_wallets w where w.owner_id=me and w.hero=ch));
        if x->>1 is not null then
          update rp_pixel_private.star_wallets w set marks=w.marks-(x->>1),active_tag=nullif(w.active_tag,x->>1),revision=w.revision+1 where w.owner_id=me and w.hero=ch and w.marks ? (x->>1);
        end if;
        detalhe:=jsonb_build_object('anunciou',i.id,'preco',total,'taxa',golpe);
      end if;
    elsif op='mercado_comprar' then
      select * into oferta from rp_pixel_private.mercado o where o.id=(payload->>'id')::bigint and o.vendido is null for update;
      if oferta.id is null then erro:='oferta_acabou';
      elsif oferta.vendedor=me then erro:='oferta_propria';
      elsif (c->>'gold')::bigint<oferta.preco then erro:='sem_ouro';
      elsif jsonb_array_length(b->'bolsa')>=(f->>'espacos')::int then erro:='cheia';
      else
        b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||jsonb_build_array(jsonb_build_array(oferta.item,case when oferta.marca_dados is not null then oferta.marca end)));
        if oferta.marca_dados is not null then
          insert into rp_pixel_private.star_wallets(owner_id,hero,marks,revision) values(me,ch,jsonb_build_object(oferta.marca,oferta.marca_dados),1)
            on conflict (owner_id,hero) do update set marks=rp_pixel_private.star_wallets.marks||excluded.marks,revision=rp_pixel_private.star_wallets.revision+1;
        end if;
        c:=c||jsonb_build_object('gold',(c->>'gold')::bigint-oferta.preco);
        update rp_pixel_private.mercado o set vendido=clock_timestamp(),comprador=me where o.id=oferta.id;
        detalhe:=jsonb_build_object('comprou',oferta.item,'preco',oferta.preco,'oferta',oferta.id);
      end if;
    elsif op='mercado_cancelar' then
      -- Cancelar devolve o item; a linha fica no histórico, marcada como retirada pelo próprio vendedor.
      select * into oferta from rp_pixel_private.mercado o where o.id=(payload->>'id')::bigint and o.vendedor=me and o.vendido is null for update;
      if oferta.id is null then erro:='oferta_acabou';
      elsif jsonb_array_length(b->'bolsa')>=(f->>'espacos')::int then erro:='cheia';
      else
        b:=jsonb_set(b,'{bolsa}',(b->'bolsa')||jsonb_build_array(jsonb_build_array(oferta.item,case when oferta.marca_dados is not null then oferta.marca end)));
        if oferta.marca_dados is not null then
          insert into rp_pixel_private.star_wallets(owner_id,hero,marks,revision) values(me,ch,jsonb_build_object(oferta.marca,oferta.marca_dados),1)
            on conflict (owner_id,hero) do update set marks=rp_pixel_private.star_wallets.marks||excluded.marks,revision=rp_pixel_private.star_wallets.revision+1;
        end if;
        update rp_pixel_private.mercado o set vendido=clock_timestamp(),comprador=me,recebido=true where o.id=oferta.id;
        detalhe:=jsonb_build_object('cancelou',oferta.item,'oferta',oferta.id);
      end if;
    elsif op='mercado_receber' then
      select coalesce(sum(o.preco),0) into total from rp_pixel_private.mercado o where o.vendedor=me and o.vendido is not null and not o.recebido;
      if total<=0 then erro:='nada_a_receber'; else
        update rp_pixel_private.mercado o set recebido=true where o.vendedor=me and o.vendido is not null and not o.recebido;
        c:=c||jsonb_build_object('gold',least(1000000000,(c->>'gold')::bigint+total::bigint));detalhe:=jsonb_build_object('recebeu',total);
      end if;
    end if;
    if erro is null then
      detalhe:=coalesce(detalhe,'{}')||jsonb_build_object(
        'ofertas',(select coalesce(jsonb_agg(jsonb_build_array(o.id,o.item,o.preco,o.nome,o.vendedor=me,o.marca_dados->>'choice') order by o.item,o.preco,o.id),'[]')
          from (select * from rp_pixel_private.mercado q where q.vendido is null order by q.criado desc limit 300) o),
        'receber',(select coalesce(sum(o.preco),0) from rp_pixel_private.mercado o where o.vendedor=me and o.vendido is not null and not o.recebido));
    end if;
  elsif op='encantar' then$b$);
  if src=antes then raise exception 'mercado: trecho mudou'; end if;
  execute src;
 end if;
end $migration$;
