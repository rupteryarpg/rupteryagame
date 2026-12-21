-- Relatos do alpha: erros que o jogo pega sozinho no navegador e bugs que o jogador descreve no botão "Bug".
-- Só quem está logado envia. Cada conta manda até 20 relatos a cada 10 minutos; o mesmo erro repetido nesse tempo
-- não é gravado de novo. Ninguém lê pelo navegador: o dono consulta no Supabase (tabela rp_pixel_private.relatos).
-- Rodar de novo não muda nada.
create table if not exists rp_pixel_private.relatos(
  id bigint generated always as identity primary key,
  user_id uuid not null, heroi text, tipo text not null check(tipo in('erro','bug')),
  texto text not null, pilha text, versao text, pagina text, navegador text, onde jsonb not null default '{}',
  criado timestamptz not null default now(), visto boolean not null default false);
create index if not exists relatos_conta on rp_pixel_private.relatos(user_id,criado desc);
create index if not exists relatos_novos on rp_pixel_private.relatos(criado desc) where not visto;
alter table rp_pixel_private.relatos enable row level security;
revoke all on rp_pixel_private.relatos from public,anon,authenticated;

create or replace function public.rp_relato(op text,payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path to '' as $$
declare me uuid:=auth.uid(); v_tipo text:=op; v_texto text:=left(btrim(coalesce(payload->>'texto','')),1000);
begin
  if me is null then raise exception 'authentication_required'; end if;
  if v_tipo not in('erro','bug') or v_texto='' then return '{"erro":"invalido"}'; end if;
  if (select count(*) from rp_pixel_private.relatos r where r.user_id=me and r.criado>now()-interval '10 minutes')>=20 then
    return '{"erro":"limite"}'; end if;
  if v_tipo='erro' and exists(select from rp_pixel_private.relatos r where r.user_id=me and r.tipo='erro' and r.texto=v_texto
      and r.criado>now()-interval '10 minutes') then return '{"ok":true,"repetido":true}'; end if;
  insert into rp_pixel_private.relatos(user_id,heroi,tipo,texto,pilha,versao,pagina,navegador,onde)
  values(me,(select w.active from rp_pixel_private.world_accounts w where w.user_id=me),v_tipo,v_texto,
    left(payload->>'pilha',4000),left(payload->>'versao',40),left(payload->>'pagina',200),left(payload->>'navegador',300),
    case when jsonb_typeof(payload->'onde')='object' and length((payload->'onde')::text)<=1000 then payload->'onde' else '{}' end);
  return '{"ok":true}';
end $$;
revoke all on function public.rp_relato(text,jsonb) from public,anon;
grant execute on function public.rp_relato(text,jsonb) to authenticated;
