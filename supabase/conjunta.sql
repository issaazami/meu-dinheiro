-- Conta conjunta: um grupo com dados próprios, separados dos particulares.
create schema if not exists privado;
create table if not exists public.grupos (id uuid primary key default gen_random_uuid(), nome text not null check (char_length(nome) between 1 and 30), criado_em timestamptz not null default now());
create table if not exists public.membros (user_id uuid primary key references auth.users (id) on delete cascade, grupo_id uuid not null references public.grupos (id) on delete cascade, nome text not null check (char_length(nome) between 1 and 20));
create index if not exists membros_grupo on public.membros (grupo_id);
create table if not exists privado.convites (codigo text primary key, grupo_id uuid not null references public.grupos (id) on delete cascade, expira timestamptz not null default now() + interval '1 day');
create table if not exists public.docs_grupo (
  grupo_id uuid not null references public.grupos (id) on delete cascade,
  path text not null check (char_length(path) <= 100),
  data jsonb, apagado boolean not null default false,
  updated_at timestamptz not null default clock_timestamp(),
  primary key (grupo_id, path));
create index if not exists docs_grupo_mudou on public.docs_grupo (grupo_id, updated_at);
drop trigger if exists docs_grupo_hora on public.docs_grupo;
create trigger docs_grupo_hora before insert or update on public.docs_grupo for each row execute function public.docs_hora();

create or replace function privado.meu_grupo() returns uuid language sql stable security definer set search_path = '' as $$
  select grupo_id from public.membros where user_id = auth.uid() $$;
revoke all on function privado.meu_grupo() from public;
grant usage on schema privado to authenticated;
grant execute on function privado.meu_grupo() to authenticated;

-- Só quem é do grupo vê e altera.
alter table public.grupos enable row level security;
alter table public.membros enable row level security;
alter table public.docs_grupo enable row level security;
alter table privado.convites enable row level security;
drop policy if exists "do grupo" on public.grupos;
create policy "do grupo" on public.grupos for select to authenticated using (id = (select privado.meu_grupo()));
drop policy if exists "do grupo" on public.membros;
create policy "do grupo" on public.membros for select to authenticated using (grupo_id = (select privado.meu_grupo()));
drop policy if exists "do grupo" on public.docs_grupo;
create policy "do grupo" on public.docs_grupo for all to authenticated using (grupo_id = (select privado.meu_grupo())) with check (grupo_id = (select privado.meu_grupo()));
revoke all on public.grupos, public.membros, public.docs_grupo from anon, authenticated;
revoke all on privado.convites from anon, authenticated;
grant select on public.grupos, public.membros to authenticated;
grant select, insert, update on public.docs_grupo to authenticated;

create or replace function public.abrir_conjunta(nome_conta text, meu_nome text) returns uuid language plpgsql security definer set search_path = '' as $$
declare g uuid;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta'; end if;
  if exists (select 1 from public.membros where user_id = auth.uid()) then raise exception 'Você já está em uma conta conjunta'; end if;
  insert into public.grupos (nome) values (left(trim(nome_conta), 30)) returning id into g;
  insert into public.membros (user_id, grupo_id, nome) values (auth.uid(), g, left(trim(meu_nome), 20));
  return g;
end $$;
create or replace function public.convidar_conjunta() returns text language plpgsql security definer set search_path = '' as $$
declare g uuid; c text;
begin
  select grupo_id into g from public.membros where user_id = auth.uid();
  if g is null then raise exception 'Você não está em uma conta conjunta'; end if;
  delete from privado.convites where grupo_id = g or expira < now();
  c := upper(left(replace(gen_random_uuid()::text, '-', ''), 10));
  insert into privado.convites (codigo, grupo_id) values (c, g);
  return c;
end $$;
create or replace function public.entrar_conjunta(codigo_convite text, meu_nome text) returns uuid language plpgsql security definer set search_path = '' as $$
declare g uuid;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta'; end if;
  if exists (select 1 from public.membros where user_id = auth.uid()) then raise exception 'Você já está em uma conta conjunta'; end if;
  delete from privado.convites where codigo = upper(regexp_replace(codigo_convite, '[^0-9A-Za-z]', '', 'g')) and expira > now() returning grupo_id into g;
  if g is null then raise exception 'Código errado, usado ou vencido'; end if;
  insert into public.membros (user_id, grupo_id, nome) values (auth.uid(), g, left(trim(meu_nome), 20));
  return g;
end $$;
create or replace function public.sair_conjunta() returns void language plpgsql security definer set search_path = '' as $$
declare g uuid;
begin
  delete from public.membros where user_id = auth.uid() returning grupo_id into g;
  delete from public.grupos where id = g and not exists (select 1 from public.membros where grupo_id = g);
end $$;
revoke all on function public.abrir_conjunta(text, text), public.convidar_conjunta(), public.entrar_conjunta(text, text), public.sair_conjunta() from public, anon;
grant execute on function public.abrir_conjunta(text, text), public.convidar_conjunta(), public.entrar_conjunta(text, text), public.sair_conjunta() to authenticated;
