// Roda a Edge Function de verdade com um Pluggy de mentira. Precisa de Node 22.18+.
import { test } from 'node:test'; import assert from 'node:assert/strict';
let linha = { client_id: 'c', client_secret: 's', itens: ['i1'] }, usado, atende, paginas = 1, trans = [], pedidos = [];
globalThis.Deno = { env: { get: n => ({ SUPABASE_URL: 'https://banco.test', SUPABASE_SERVICE_ROLE_KEY: 'k' })[n] }, serve: f => { atende = f } };
const ok = j => new Response(JSON.stringify(j));
globalThis.fetch = async (u, o = {}) => {
  u = String(u); pedidos.push(u);
  if (u.includes('/auth/v1/user')) return o.headers.Authorization === 'Bearer bom' ? ok({ id: 'u1' }) : new Response('{}', { status: 401 });
  if (u.includes('banco_acesso')) { if (o.method) { Object.assign(linha, JSON.parse(o.body)); return new Response('') } return ok([{ ...linha }]) }
  if (u.endsWith('/auth')) usado = JSON.parse(o.body).clientSecret;
  if (u.endsWith('/auth')) return ok({ apiKey: 'x' });
  if (u.includes('/accounts')) return ok({ results: [{ id: 'conta', type: 'CREDIT', name: 'Cartão' }] });
  const n = +(/pagina=(\d+)/.exec(u)?.[1] || 1); return ok({ results: trans.map(t => ({ ...t, id: t.id + '-' + n })), next: n < paginas ? '?pagina=' + (n + 1) : null });
};
await import('../supabase/functions/banco/index.ts');
const T = o => ({ id: 't', type: 'DEBIT', amount: 10, description: 'Padaria', date: new Date(Date.now() - 864e5).toISOString(), ...o });
const pede = async (auth = 'Bearer bom') => { const r = await atende(new Request('https://f.test', { method: 'POST', headers: { Authorization: auth }, body: '{}' })); return { status: r.status, ...(await r.json()) } };

test('sem sessão válida responde 403 e não chama o Pluggy', async () => { pedidos = []; assert.equal((await pede('Bearer ruim')).status, 403); assert.ok(!pedidos.some(u => u.includes('pluggy'))) });
test('compra comum passa e pagamento de fatura não', async () => { trans = [T(), T({ description: 'Pagamento de fatura' })]; assert.equal((await pede()).gastos.length, 1) });
test('B1 avisa quando para na página 10', async () => { trans = [T()]; paginas = 12; const r = await pede(); paginas = 1; assert.ok(r.gastos.length === 12 || r.falhas.length || r.parcial, `vieram ${r.gastos.length} de 12, sem aviso`) });
test('B2 parcela 2 em diante aparece', { todo: 'regra a definir' }, async () => { trans = [T({ creditCardMetadata: { installmentNumber: 2, totalInstallments: 6 } })]; assert.equal((await pede()).gastos.length, 1) });
test('B3 estorno aparece pra abater o gasto', { todo: 'regra a definir' }, async () => { trans = [T(), T({ type: 'CREDIT', description: 'Estorno Padaria' })]; assert.equal((await pede()).gastos.length, 2) });
test('B4 compra com "resgate" no nome da loja não some calada', { todo: 'filtro por texto é amplo' }, async () => { trans = [T({ description: 'RESGATE PET SHOP' })]; assert.equal((await pede()).gastos.length, 1) });
test('o Client Secret salvo aberto passa a ficar criptografado e continua funcionando', async () => {
  linha.client_secret = 'segredo-do-pluggy'; trans = [T()]; assert.equal((await pede()).status, 200); assert.match(linha.client_secret, /^v1\./); assert.doesNotMatch(linha.client_secret, /pluggy/);
  usado = ''; assert.equal((await pede()).status, 200); assert.equal(usado, 'segredo-do-pluggy');
  linha.client_secret = 'v1.AAAA.AAAA'; const r = await pede(); assert.equal(r.status, 400); assert.match(r.erro, /conecta o banco de novo/);
});
