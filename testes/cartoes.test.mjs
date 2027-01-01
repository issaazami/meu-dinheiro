import { test, after } from 'node:test'; import assert from 'node:assert/strict';
import { servidor, aparelho, fechar, CONFIG, guardado } from './ambiente.mjs';
after(fechar);
// Cartões, nomes e valores inventados.
const AZUL = { nome: 'Azul', fecha: 20, vence: 27 }, ROXO = { nome: 'Roxo', fecha: 3, vence: 10 };
const abre = async (docs, agora = '2027-01-13T12:00:00-03:00', hash = '#dividas') => { const srv = servidor({ 'config/main': CONFIG, ...docs }), a = await aparelho(srv, { agora }); const p = await a.aba(hash); return Object.assign(p, { ap: a, srv }) };
const calc = (p, c, d) => p.evaluate(([c, d]) => { const f = MD.cartoes.fatura(c, new Date(...d)), t = x => [x.getFullYear(), x.getMonth() + 1, x.getDate()].join('-'); return [t(f.fecha), t(f.vence), f.prazo] }, [c, d]);
const avisos = p => p.locator('#cah li').allTextContents();

test('fatura: antes, no dia e depois do fechamento; virada de mês, de ano e fevereiro', async () => {
  const p = await abre({});
  assert.deepEqual(await calc(p, AZUL, [2027, 0, 19]), ['2027-1-20', '2027-1-27', 8]);
  assert.deepEqual(await calc(p, AZUL, [2027, 0, 20]), ['2027-1-20', '2027-1-27', 7]); // no dia, conta o pior caso
  assert.deepEqual(await calc(p, AZUL, [2027, 0, 21]), ['2027-2-20', '2027-2-27', 37]);
  assert.deepEqual(await calc(p, { fecha: 25, vence: 5 }, [2027, 11, 26]), ['2028-1-25', '2028-2-5', 41]);
  assert.deepEqual(await calc(p, { fecha: 31, vence: 10 }, [2027, 1, 10]), ['2027-2-28', '2027-3-10', 28]);
  assert.deepEqual(await p.evaluate(() => [20, 27, 28, 31].map(fecha => MD.cartoes.melhorDia({ fecha }))), [21, 28, 1, 1]);
});
test('hoje: aponta o cartão com mais prazo e avisa fechamento, vencimento e cobrança', async () => {
  const d = { 'cartoes/a': AZUL, 'cartoes/r': ROXO, 'itens/s': { nome: 'Streaming', tipo: 'c', valor: 30, dia: 19, cart: 'a' }, 'itens/v': { nome: 'Antiga', tipo: 'c', valor: 9, dia: 19, cart: 'a', fim: '2026-12' } };
  const t = await avisos(await abre(d, '2027-01-18T12:00:00-03:00', '#hoje'));
  assert.equal(t.length, 3); assert.match(t[0], /melhor é o Roxo.*10 de fevereiro.*23 dias/); assert.match(t[1], /Azul fecha em 2 dias.*21 de janeiro.*27 de fevereiro/); assert.match(t[2], /Streaming cobra amanhã/);
  assert.match((await avisos(await abre({ 'cartoes/a': AZUL }, '2027-01-26T12:00:00-03:00', '#hoje'))).join(), /Azul vence amanhã/);
  assert.equal(await (await abre({}, undefined, '#hoje')).locator('#cah').isHidden(), true);
});
test('cadastro: cartão, assinatura nova e conta que já existia, sem contar duas vezes', async () => {
  const p = await abre({ 'itens/n': { nome: 'Internet', tipo: 'c', valor: 100 } });
  await p.click('#cartoes summary >> nth=0'); await p.fill('#ct-n', 'Azul'); await p.fill('#ct-f', '20'); await p.fill('#ct-v', '20'); await p.click('#ctf button');
  assert.match(await p.textContent('#ct-m'), /mesmo dia/); await p.fill('#ct-v', '27'); await p.click('#ctf button'); await p.waitForSelector('#ctl li');
  await p.click('#cartoes summary >> nth=1'); await p.fill('#as-n', 'IA'); await p.fill('#as-v', '50,50'); await p.fill('#as-q', '18'); await p.click('#asf button'); await p.waitForSelector('#asl li');
  assert.match(await p.textContent('#asl li'), /27 de janeiro.*9 dias.*Melhor dia: 21.*28 dias a mais/);
  await p.selectOption('#as-i', 'n'); await p.fill('#as-q', '21'); await p.click('#asf button'); await p.waitForFunction(() => document.querySelectorAll('#asl li').length === 2);
  assert.match(await p.locator('#asl li', { hasText: 'Internet' }).textContent(), /dia bom/);
  await p.evaluate(() => MD.sync()); assert.equal(Object.keys(p.srv.t.docs.u1).filter(k => k.startsWith('itens/')).length, 2); assert.equal(p.srv.doc('itens/n').dia, 21); assert.equal(p.srv.doc('itens/n').valor, 100);
  await p.locator('[data-as][data-k=dia]').first().fill('40'); await p.locator('[data-as][data-k=dia]').first().press('Tab'); assert.match(await p.textContent('#as-m'), /1 a 31/);
  await p.click('[data-tira=n]'); await p.waitForFunction(() => document.querySelectorAll('#asl li').length === 1); assert.ok(await p.evaluate(() => MD.tem('itens/n')));
  await p.goto('https://app.test/#ano'); assert.equal(await guardado(p, 0), Math.round(1000 + 3000 - 433 - 150.5)); assert.deepEqual(p.ap.erros, []);
});
test('apagar o cartão mantém a conta e pede outro; nome com HTML vira texto; exporta e importa', async () => {
  const p = await abre({ 'cartoes/a': { ...AZUL, nome: '<img src=x onerror=window.x=1>' }, 'itens/s': { nome: 'Streaming', tipo: 'c', valor: 30, dia: 5, cart: 'a' } });
  assert.equal(await p.locator('#cartoes img').count(), 0); assert.deepEqual(Object.keys((await p.evaluate(() => MD.le(MD.exportar()))).bons).filter(k => k.startsWith('cartoes')), ['cartoes/a']);
  await p.evaluate(() => MD.db.doc('cartoes/a').delete()); await p.waitForFunction(() => /Escolhe um cartão/.test(document.querySelector('#asl').textContent)); assert.deepEqual(p.ap.erros, []);
});
