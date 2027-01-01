# Testes de diagnóstico

Rodam o código atual sem alterá-lo. Os dados são inventados e nada acessa o Supabase nem o Pluggy reais.

```bash
cd testes
npm install && npx playwright install chromium
npm test
```

Precisa de Node 22.18 ou mais novo. Os testes marcados com `todo` descrevem o comportamento esperado e **falham hoje**: cada um é um problema da `docs/REVISAO_TECNICA.md`. Ao corrigir, tire o `todo`, e o teste passa a proteger a correção.

`acesso.sql` testa as regras de acesso num Postgres 16 **local e vazio** (`psql -U postgres -f testes/acesso.sql`). Ele cria papéis, usuários e tabelas: nunca rode no Supabase real.
