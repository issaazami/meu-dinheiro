-- Testa o isolamento (RLS) num Postgres local e vazio. NUNCA rode no Supabase real.
\set ON_ERROR_STOP 1
\set QUIET 1
create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated, service_role; grant execute on function auth.uid() to public;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role; -- padrão do Supabase
\ir ../supabase/banco.sql
\ir ../supabase/banco-acesso.sql
\ir ../supabase/conjunta.sql
insert into auth.users select ('00000000-0000-0000-0000-00000000000' || n)::uuid from generate_series(1, 4) n;
create temp table r (nome text, ok boolean); grant all on r to public;
create function pg_temp.como(n int) returns void language sql as $$ select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000' || n, false) $$;
create function pg_temp.falha(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when others then return true; end $$;
create temp table v (k text primary key, x text); grant all on v to public;
set role authenticated;
select pg_temp.como(1) \g /dev/null
insert into docs (path, data) values ('lanc/a', '{"valor":1}');
insert into v values ('g', abrir_conjunta('Casa', 'Ana')::text), ('c1', convidar_conjunta());
insert into docs_grupo (grupo_id, path, data) select x::uuid, 'lanc/g', '{}' from v where k = 'g';
select pg_temp.como(2) \g /dev/null
insert into r select 'outra pessoa não lê docs particulares', count(*) = 0 from docs;
insert into r select 'não grava em nome de outra pessoa', pg_temp.falha($$insert into docs (user_id, path) values ('00000000-0000-0000-0000-000000000001', 'x')$$);
insert into r select 'quem é de fora não lê a conjunta', (select count(*) from docs_grupo) + (select count(*) from membros) + (select count(*) from grupos) = 0;
insert into r select 'quem é de fora não grava na conjunta', pg_temp.falha(format('insert into docs_grupo (grupo_id, path) values (%L, %L)', (select x from v where k = 'g'), 'y'));
insert into r select 'não entra direto na tabela membros', pg_temp.falha(format('insert into membros values (auth.uid(), %L, %L)', (select x from v where k = 'g'), 'Bia'));
insert into r select 'não lê convites', pg_temp.falha('select * from privado.convites');
insert into r select 'não lê credenciais do banco', pg_temp.falha('select * from banco_acesso');
insert into r select 'código errado é recusado', pg_temp.falha($$select entrar_conjunta('0000000000', 'Bia')$$);
select entrar_conjunta((select lower(x) from v where k = 'c1'), 'Bia') \g /dev/null
insert into r select 'com convite, lê a conjunta', count(*) = 1 from docs_grupo;
insert into r select 'com convite, segue sem ler o particular', count(*) = 0 from docs;
select pg_temp.como(3) \g /dev/null
insert into r select 'convite usado não vale de novo', pg_temp.falha(format('select entrar_conjunta(%L, %L)', (select x from v where k = 'c1'), 'Caio'));
select pg_temp.como(1) \g /dev/null
insert into v values ('c2', convidar_conjunta());
reset role; update privado.convites set expira = now() - interval '1 minute'; set role authenticated;
select pg_temp.como(3) \g /dev/null
insert into r select 'convite vencido não vale', pg_temp.falha(format('select entrar_conjunta(%L, %L)', (select x from v where k = 'c2'), 'Caio'));
select pg_temp.como(2) \g /dev/null
select sair_conjunta() \g /dev/null
insert into r select 'quem saiu não lê mais', count(*) = 0 from docs_grupo;
insert into r select 'quem saiu não grava mais', pg_temp.falha(format('insert into docs_grupo (grupo_id, path) values (%L, %L)', (select x from v where k = 'g'), 'z'));
set role anon;
insert into r select 'sem login não lê nada', pg_temp.falha('select * from docs') and pg_temp.falha('select * from docs_grupo') and pg_temp.falha($$select abrir_conjunta('a', 'b')$$);
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-000000000001';
insert into r select 'A1 [pendente] excluir o usuário não deixa grupo órfão com dados', not exists (select 1 from grupos g where not exists (select 1 from membros m where m.grupo_id = g.id));
\pset format unaligned
\pset tuples_only on
select case when ok then 'ok      ' else 'NÃO OK  ' end || nome from r;
