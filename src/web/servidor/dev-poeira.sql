-- Menu DEV: pôr Poeira Estelar (pedido do dono, 30/12/2026: "preciso que no dev tenha como eu colocar poeira estelar na minha conta").
-- Operação `dev_poeira` de rp_jogo: soma `quantas` (inteiro de 1 a 100.000) ao saldo do herói em uso. A Poeira é guardada por herói (star_wallets), e o
-- pedido não escolhe conta nem herói. Só as contas de conta_dev; as outras recebem sem_permissao. Não mexe em ouro, item, XP nem nas inscrições das peças.
-- A resposta leva o saldo novo em `stellar`, como no imbuimento: a tela muda sem recarregar.
-- Depois de bigorna.sql e vip.sql. Se o trecho não bater, nada é aplicado. Rodar de novo não muda nada. Volta: desfazer-dev-poeira.sql. Teste: teste/dev-poeira.cjs.
do $migration$
declare
  src text:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  ponto text:=$a$  elsif op='recomecar' then$a$;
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
  if strpos(src,bloco)>0 then return; end if;
  if strpos(src,$x$op='dev_poeira'$x$)>0 or array_length(string_to_array(src,ponto),1) is distinct from 2
     or to_regprocedure('rp_pixel_private.conta_dev(uuid)') is null then raise exception 'dev-poeira: o trecho do menu DEV mudou'; end if;
  execute replace(src,ponto,bloco||ponto);
end $migration$;
