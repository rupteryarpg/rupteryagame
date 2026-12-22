-- Depois de joias.sql e lotes.sql. A sessão, o herói, a trava da conta e a revisão
-- são os mesmos de equipar. Não cria uma RPC pública nem concede permissões.
do $migration$
declare
  src text:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
  ponto text:=$ancora$  elsif op='dev_nivel' then$ancora$;
  bloco text:=$item$  elsif op='dev_item' then
    -- Apenas na mochila do herói da sessão. O cliente não escolhe o destinatário.
    if encode(sha256(convert_to(me::text,'UTF8')),'hex') not in ('5c33d93426a070b14293d00b2475142da758e54f5dc69c53f603bfb2c70cd7d7','51c7230e42e839556c553b91dc32ed91a1605d490dcc4c0613680c47c6930c93') then
      erro:='sem_permissao';
    elsif payload->>'class_id' is distinct from ch or
          payload-array['lease','class_id','item','quantas']::text[]<>'{}'::jsonb then erro:='mudou';
    elsif jsonb_typeof(payload->'quantas') is distinct from 'number' or
          (payload->>'quantas') !~ '^([1-9][0-9]?|100)$' then erro:='quantidade_invalida';
    else
      n:=(payload->>'quantas')::int;
      select * into i from rp_pixel_private.cat_itens t
        where t.id=payload->>'item' and t.id=t.base and t.kit and not t.premium;
      if not found then erro:='item_invalido';
      elsif rp_pixel_private.ocupa(rp_pixel_private.ids(b->'bolsa')||to_jsonb(array_fill(i.id,array[n])))>coalesce((f->>'espacos')::int,0) then
        erro:='cheia';
      else
        c:=rp_pixel_private.fechar_bolsa(c,b);
        for unidade_dev in 1..n loop
          c:=rp_pixel_private.guardar(c,i.id);
        end loop;
        b:=rp_pixel_private.abrir_bolsa(c,ch,(c->>'level')::int);
        detalhe:=jsonb_build_object('item',i.id,'quantas',n);
      end if;
    end if;
$item$;
begin
  if strpos(src,bloco)>0 then return; end if;
  if strpos(src,$x$op='dev_item'$x$)>0 or array_length(string_to_array(src,ponto),1)<>2
     or to_regprocedure('rp_pixel_private.guardar(jsonb,text)') is null then
    raise exception 'Confirme a versão de jogo_command e a migração de joias antes de instalar dev_item';
  end if;
  execute replace(src,ponto,bloco||ponto);
end $migration$;
