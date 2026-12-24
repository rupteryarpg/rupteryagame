-- Tira a cópia diária: o agendamento, as funções e as cópias guardadas. Não toca em nada do jogo.
do $cron$
begin
  perform cron.unschedule(jobid) from cron.job where jobname='rupterya-copia-diaria';
exception when others then null;
end $cron$;
drop function if exists rp_pixel_private.devolver_conta(date,uuid);
drop function if exists rp_pixel_private.copia_da_conta(date,uuid);
drop function if exists rp_pixel_private.copiar_dia(boolean);
drop table if exists rp_pixel_private.copia_diaria;
