-- Volta de dev-poeira.sql: sai a operação `dev_poeira`. A Poeira já colocada fica no herói. Rodar de novo não muda nada.
do $migration$
declare
  src text:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  bloco text:=$b$  elsif op='dev_poeira' then -- dev-poeira.sql
    if not rp_pixel_private.conta_dev(me) then erro:='sem_permissao';
    elsif jsonb_typeof(payload->'quantas') is distinct from 'number' or (payload->>'quantas') !~ '^([1-9][0-9]{0,4}|100000)$' then erro:='quantidade_invalida';
    else
      n:=(payload->>'quantas')::int;
      insert into rp_pixel_private.star_wallets(owner_id,hero,dust,revision) values(me,ch,n,1)
        on conflict(owner_id,hero) do update set dust=star_wallets.dust+n,revision=star_wallets.revision+1 returning * into carteira;
      detalhe:=jsonb_build_object('quantas',n,'saldo',carteira.dust);
      res:=jsonb_build_object('stellar',jsonb_build_object('dust',carteira.dust,'marks',coalesce(carteira.marks,'{}'),'tag',carteira.active_tag,
        'start',coalesce(floor(extract(epoch from carteira.activated)*1000),0),'now',floor(extract(epoch from t)*1000),'revision',carteira.revision,'earned',n,
        'contado',floor(extract(epoch from carteira.contado)*1000),'imbuimento',(select valor from rp_pixel_private.cat_config where chave='imbuimento')));
    end if;
$b$;
begin
  if strpos(src,$x$op='dev_poeira'$x$)=0 then return; end if;
  if array_length(string_to_array(src,bloco),1) is distinct from 2 then raise exception 'desfazer dev-poeira: o trecho mudou'; end if;
  execute replace(src,bloco,'');
end $migration$;
