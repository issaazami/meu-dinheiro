-- Guarda as chaves do Open Finance. Nem o site nem o app conseguem ler, só a função.
create table if not exists public.banco_acesso (
  user_id uuid primary key references auth.users (id) on delete cascade,
  client_id text not null,
  client_secret text not null,
  itens text[] not null
);
alter table public.banco_acesso enable row level security;
revoke all on public.banco_acesso from anon, authenticated;
grant select, insert, update, delete on public.banco_acesso to service_role;
