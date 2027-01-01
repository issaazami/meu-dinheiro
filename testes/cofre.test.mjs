import { test, after } from 'node:test'; import assert from 'node:assert/strict'; import { readFile } from 'node:fs/promises';
import { servidor, aparelho, fechar, CONFIG, sync, grava, muda } from './ambiente.mjs';
after(fechar);
const L = (valor, desc = '') => ({ data: '2027-01-13', tipo: 's', cat: 'Avulsos', valor, desc }), SENHA = 'frase de teste comprida';
const DADOS = { 'config/main': CONFIG, 'lanc/a': L(7, 'Terapia'), 'lanc/b': L(8, 'Açaí ✨'), 'metas/m': { nome: 'Viagem', valor: 1, mes: '2027-05' } };
const liga = (p, s = SENHA) => p.evaluate(async s => { const c = await MD.cofre.prepara(s); await MD.cofre.liga(c); return c.codigo }, s);
const nuvem = s => JSON.stringify(s.t.docs.u1), docs = p => p.evaluate(() => { const { _moneya, ...d } = JSON.parse(MD.exportar()); return d });
const abertas = s => Object.entries(s.t.docs.u1).filter(([p, x]) => p !== 'cofre/main' && !x.apagado && !x.data._c).map(([p]) => p);

test('ligar o cofre criptografa tudo que já estava na nuvem, sem perder nada', async () => {
  const s = servidor(DADOS), a = await (await aparelho(s)).aba(); await liga(a);
  assert.deepEqual(abertas(s), []); assert.doesNotMatch(nuvem(s), /Terapia|Viagem|salario|valor/); assert.deepEqual(await docs(a), DADOS);
  await grava(a, 'lanc/c', L(9, 'Segredo')); await muda(a, 'lanc/a', { valor: 70 }); await sync(a); assert.deepEqual(abertas(s), []); assert.doesNotMatch(nuvem(s), /Segredo/); await a.waitForFunction(() => MD.estado() === 'Sincronizado', null, { timeout: 3000 });
});
test('aparelho novo só abre com a senha ou o código, e vê tudo', async () => {
  const s = servidor(DADOS), cod = await liga(await (await aparelho(s)).aba());
  for (const segredo of [SENHA, cod, cod.toLowerCase().replaceAll('-', ' ')]) {
    const b = await (await aparelho(s)).aba(); assert.equal(await b.evaluate(() => MD.cofre.estado()), 'trancado'); assert.deepEqual(await docs(b), {}); assert.ok(await b.locator('#dl10').isVisible());
    assert.equal(await b.evaluate(() => MD.cofre.abre('senha errada qualquer')), false); assert.deepEqual(await docs(b), {});
    await b.fill('#u-s', segredo); await Promise.all([b.waitForEvent('load'), b.locator('#u1 .s').click()]); await b.waitForFunction(() => window.MD?.cofre.estado() === 'aberto' && MD.veio()); assert.deepEqual(await docs(b), DADOS);
  }
});
test('aparelho que estava sem internet não manda nada aberto e não perde o gasto', async () => {
  const s = servidor(DADOS), a = await (await aparelho(s)).aba(), B = await aparelho(s), b = await B.aba(); B.rede = false; await grava(b, 'lanc/novo', L(5, 'Escondido')); await liga(a); B.rede = true;
  await sync(b); assert.doesNotMatch(nuvem(s), /Escondido/); assert.equal(await b.evaluate(() => MD.estado()), 'Falta abrir o cofre'); assert.ok(await b.evaluate(() => MD.tem('lanc/novo')));
  assert.ok(await b.evaluate(s => MD.cofre.abre(s), SENHA)); await sync(b); await sync(a); assert.deepEqual(abertas(s), []); assert.deepEqual((await docs(a))['lanc/novo'], L(5, 'Escondido'));
});
test('internet cai no meio da migração: continua depois e nada se perde', async () => {
  const muitos = Object.fromEntries(Array.from({ length: 40 }, (_, i) => ['lanc/x' + i, L(i + 1, 'Compra')])), s = servidor({ ...DADOS, ...muitos }), A = await aparelho(s), a = await A.aba(), o = s.atende; let n = 0;
  s.atende = r => { if (r.method() === 'PATCH' && ++n === 10) A.rede = false; return o(r) };
  await liga(a); assert.ok(abertas(s).length > 0, 'a queda precisa acontecer no meio'); await a.close(); s.atende = o; A.rede = true;
  const b = await A.aba(); await sync(b); assert.deepEqual(abertas(s), []); assert.deepEqual(await docs(b), { ...DADOS, ...muitos });
});
test('dois aparelhos ligam o cofre ao mesmo tempo: vale um só e os dois leem tudo', async () => {
  const s = servidor(DADOS), a = await (await aparelho(s)).aba(), b = await (await aparelho(s)).aba(), p = x => x.evaluate(async s => { window.c = await MD.cofre.prepara(s) }, SENHA); await p(a); await p(b);
  await a.evaluate(() => MD.cofre.liga(c)); await assert.rejects(b.evaluate(() => MD.cofre.liga(c)), /outro aparelho/);
  assert.ok(await b.evaluate(s => MD.cofre.abre(s), SENHA)); await grava(b, 'lanc/z', L(3)); await sync(b); await sync(a); assert.equal((await docs(a))['lanc/z'].valor, 3);
});
test('trocar a senha invalida a antiga e o código antigo', async () => {
  const s = servidor(DADOS), a = await (await aparelho(s)).aba(), velho = await liga(a), novo = await a.evaluate(async () => { const c = await MD.cofre.prepara('outra frase bem grande'); await MD.cofre.troca(c); return c.codigo }), b = await (await aparelho(s)).aba();
  for (const x of [SENHA, velho]) assert.equal(await b.evaluate(s => MD.cofre.abre(s), x), false);
  assert.ok(await b.evaluate(s => MD.cofre.abre(s), novo)); assert.deepEqual(await docs(b), DADOS);
});
test('linha trocada de lugar na nuvem não é aceita, e as outras continuam', async () => {
  const s = servidor(DADOS); await liga(await (await aparelho(s)).aba()); s.põe('docs', 'u1', { 'lanc/a': s.t.docs.u1['lanc/b'].data });
  const b = await (await aparelho(s)).aba(); await b.evaluate(s => MD.cofre.abre(s), SENHA); assert.equal(await b.evaluate(() => MD.tem('lanc/a')), false); assert.equal(await b.evaluate(() => MD.tem('lanc/b')), true); assert.match(await b.evaluate(() => MD.estado()), /não conseguiu abrir/);
});
test('apagar funciona com o cofre, e sair leva a chave embora', async () => {
  const s = servidor(DADOS), a = await (await aparelho(s)).aba(); await liga(a); await a.evaluate(() => MD.db.doc('lanc/a').delete()); await sync(a); assert.ok(s.t.docs.u1['lanc/a'].apagado);
  await a.evaluate(() => MD.sair()).catch(() => {}); await a.waitForTimeout(400); assert.deepEqual(await a.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('md.u.'))), []);
});
test('sair no meio de uma sincronização não deixa dados no aparelho', async () => {
  const s = servidor(DADOS), a = await (await aparelho(s)).aba(), o = s.atende; await liga(a);
  s.atende = async r => { if (r.url().includes('updated_at=gt')) await new Promise(f => setTimeout(f, 150)); return o(r) };
  const k = await a.evaluate(async () => { MD.sync(); const p = MD.sair(); await p; await new Promise(f => setTimeout(f, 40)); return Object.keys(localStorage).filter(k => k.startsWith('md.u.')) }).catch(() => []);
  await a.waitForTimeout(500); assert.deepEqual(k, []); assert.deepEqual(await a.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('md.u.'))), []);
});
test('pela tela: exige confirmar o código antes de ligar', async () => {
  const s = servidor(DADOS), A = await aparelho(s), a = await A.aba(); await a.setViewportSize({ width: 390, height: 844 }); await a.click('#eng'); await a.click('#a-c');
  if (process.env.FOTOS) await a.screenshot({ path: process.env.FOTOS + '/ligar.png' });
  await a.fill('#o-s', SENHA); await a.fill('#o-s2', SENHA); await a.locator('#o1 .s').click(); await a.waitForSelector('#o2:not([hidden])'); const cod = await a.textContent('#o-c'); assert.ok(await a.locator('#o1').isHidden());
  if (process.env.FOTOS) await a.screenshot({ path: process.env.FOTOS + '/codigo.png' });
  await a.fill('#o-f', '0000'); await a.locator('#o-ok').click(); assert.ok(!s.doc('cofre/main')); await a.fill('#o-f', cod.slice(-4)); await a.locator('#o-ok').click(); await a.waitForFunction(() => /Pronto/.test(document.getElementById('o-m').textContent)); assert.deepEqual(abertas(s), []); assert.deepEqual(A.erros, []);
});
test('a página só conversa com o Supabase do config.js e não roda código de fora', async () => {
  const url = /url: '([^']+)'/.exec(await readFile(new URL('../web/config.js', import.meta.url), 'utf8'))[1], html = await readFile(new URL('../web/index.html', import.meta.url), 'utf8');
  assert.ok(html.includes(`connect-src 'self' ${url};`)); const a = await (await aparelho(servidor(DADOS))).aba();
  assert.equal(await a.evaluate(() => fetch('https://fora.test/').then(() => 1, () => 0)), 0);
  assert.equal(await a.evaluate(() => { const s = document.createElement('script'); s.textContent = 'window.invadiu=1'; document.body.append(s); return window.invadiu || 0 }), 0);
});
