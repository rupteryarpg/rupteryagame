-- 1. Menu DEV: operação `dev_nivel`, que põe o herói ativo em um nível de teste (1, 10, 50, 100, 150 ou 200). Só a conta do dono é aceita.
-- 2. Arqueiro: alcance do ataque básico cai de 7 para 3 SQM.
-- Se o trecho não bater, nada é aplicado. Rodar de novo não muda nada.
do $migration$
declare src text; antes text;
begin
 src:=pg_get_functiondef('rp_pixel_private.jogo_command(text,jsonb)'::regprocedure);
 if position('dev_nivel' in src)=0 then
  antes:=src;src:=replace(src,$a$  elsif op='recomecar' then$a$,$b$  elsif op='dev_nivel' then
    -- Menu DEV: põe o herói ativo em um nível de teste. Só a conta do dono (comparada pelo SHA-256 do id, como no dev-menu.js).
    grau:=(payload->>'nivel')::int;
    if encode(sha256(convert_to(me::text,'UTF8')),'hex')<>'5c33d93426a070b14293d00b2475142da758e54f5dc69c53f603bfb2c70cd7d7' then erro:='sem_permissao';
    elsif grau is null or grau not in(1,10,50,100,150,200) then erro:='nivel_invalido';
    else c:=c||jsonb_build_object('level',grau,'xp',0);f:=rp_pixel_private.fazer_ficha(me,ch,c);st:=st||jsonb_build_object('mp',f->'mp');detalhe:=jsonb_build_object('nivel',grau);
    end if;
  elsif op='recomecar' then$b$);
  if src=antes then raise exception 'dev: trecho mudou'; end if;
  execute src;
 end if;
 update rp_pixel_private.cat_herois set alcance=3 where id='arch';
end $migration$;
