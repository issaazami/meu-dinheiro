-- Cole tudo no SQL Editor do Supabase e clique em Run.
create table if not exists public.docs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  path text not null check (char_length(path) <= 100),
  data jsonb,
  apagado boolean not null default false,
  updated_at timestamptz not null default clock_timestamp(),
  primary key (user_id, path)
);
create index if not exists docs_mudou on public.docs (user_id, updated_at);

create or replace function public.docs_hora() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := clock_timestamp(); return new; end $$;
drop trigger if exists docs_hora on public.docs;
create trigger docs_hora before insert or update on public.docs for each row execute function public.docs_hora();

-- Cada pessoa só enxerga e altera as próprias linhas.
alter table public.docs enable row level security;
drop policy if exists "só a dona" on public.docs;
create policy "só a dona" on public.docs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.docs from anon;
grant select, insert, update on public.docs to authenticated;
