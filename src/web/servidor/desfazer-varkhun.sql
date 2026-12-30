-- Volta de varkhun.sql: tira a GvG contra o Varkhun e o prêmio dela. Nada de conta, personagem, guilda ou item muda; só se perdem os resultados das
-- batalhas e o prêmio que ainda estava valendo. O site de antes não usa nada daqui. Se o site novo ainda estiver no ar, a janela mostra "Não deu certo agora".
do $migration$
declare src text;
begin
  src:=pg_get_functiondef('rp_pixel_private.fazer_ficha(uuid,text,jsonb)'::regprocedure);
  if position('varkhun_ficha' in src)>0 then
    src:=regexp_replace(src,'rp_pixel_private\.varkhun_ficha\((.*),conta\)(\s*\$function\$)','\1\2'); execute src;
  end if;
  src:=pg_get_functiondef('rp_pixel_private.gvg_command(text,jsonb)'::regprocedure);
  if position('varkhun_bonus_ate' in src)>0 then src:=regexp_replace(src,E'\n    dano:=greatest\\(1,round\\(dano\\*case when rp_pixel_private\\.varkhun_bonus_ate[^\n]*-- varkhun','');execute src; end if;
end $migration$;
drop trigger if exists varkhun_saiu_da_guilda on rp_pixel_private.guilda_membros;
update rp_pixel_private.combate c set ficha_ate=now()-interval '1 second' where c.ficha ? 'varkhun';
drop function if exists public.rp_varkhun(text,jsonb),rp_pixel_private.varkhun_command(text,jsonb),rp_pixel_private.varkhun_passo(uuid,jsonb),
  rp_pixel_private.varkhun_resposta(jsonb,rp_pixel_private.varkhun_batalhas,rp_pixel_private.varkhun_equipes,rp_pixel_private.varkhun_lutadores,bigint,jsonb,jsonb,boolean,boolean,int),
  rp_pixel_private.varkhun_senta(jsonb,rp_pixel_private.varkhun_batalhas,uuid,uuid,uuid,text,text,text,timestamptz),rp_pixel_private.varkhun_faxina(timestamptz),
  rp_pixel_private.varkhun_atual(jsonb,uuid,uuid,timestamptz),rp_pixel_private.varkhun_encerrar(uuid,text,timestamptz),rp_pixel_private.varkhun_saiu_da_guilda(),
  rp_pixel_private.varkhun_ficha(jsonb,uuid),rp_pixel_private.varkhun_bonus_ate(uuid),rp_pixel_private.varkhun_ilha(jsonb,int,int),rp_pixel_private.varkhun_ritmo(jsonb,int),
  rp_pixel_private.varkhun_proxima(jsonb,timestamptz),rp_pixel_private.varkhun_perigo(jsonb,int,int,int,int,jsonb),rp_pixel_private.varkhun_ms(timestamptz,timestamptz);
drop table if exists rp_pixel_private.varkhun_bonus,rp_pixel_private.varkhun_selos,rp_pixel_private.varkhun_lutadores,rp_pixel_private.varkhun_equipes,rp_pixel_private.varkhun_batalhas;
delete from rp_pixel_private.cat_config where chave='varkhun';
