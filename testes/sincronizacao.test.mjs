import { test, after } from 'node:test'; import assert from 'node:assert/strict';
import { servidor, aparelho, fechar, CONFIG, sync, grava, muda } from './ambiente.mjs';
after(fechar);
const L = (valor, desc = '') => ({ data: '2027-01-13', tipo: 's', cat: 'Avulsos', valor, desc });
const base = () => servidor({ 'config/main': CONFIG });

test('lançamentos diferentes, feitos sem internet em dois aparelhos, chegam aos dois', async () => {
  const s = base(), A = await aparelho(s), B = await aparelho(s), a = await A.aba(), b = await B.aba();
  A.rede = B.rede = false; await grava(a, 'lanc/a', L(1)); await grava(b, 'lanc/b', L(2)); A.rede = B.rede = true;
  await sync(a); await sync(b); await sync(a);
  for (const p of [a, b]) assert.equal(await p.evaluate(() => MD.lista('lanc').length), 2);
});
test('lançamento sem internet sobrevive a fechar o app', async () => {
  const s = base(), A = await aparelho(s), a = await A.aba(); A.rede = false; await grava(a, 'lanc/a', L(1)); await a.close(); A.rede = true;
  await sync(await A.aba()); assert.equal(s.doc('lanc/a').valor, 1);
});
test('exportar e importar numa conta vazia recupera tudo', async () => {
  const A = await aparelho(servidor({ 'config/main': CONFIG, 'lanc/a': L(7), 'metas/m': { nome: 'x', valor: 1, mes: '2027-05' } })), j = await (await A.aba()).evaluate(() => MD.exportar());
  const s = servidor(), b = await (await aparelho(s)).aba(); await b.evaluate(t => MD.importar(t), j); await sync(b);
  assert.deepEqual(JSON.parse(await b.evaluate(() => MD.exportar())), JSON.parse(j)); assert.equal(s.doc('lanc/a').valor, 7);
});

test('S1 salário mudado num aparelho não se perde quando o outro muda a cor', async () => {
  const s = base(), A = await aparelho(s), B = await aparelho(s), a = await A.aba(), b = await B.aba();
  B.rede = false; await muda(b, 'config/main', { tema: 'rosa' }); await muda(a, 'config/main', { salario: 5000 }); await sync(a); B.rede = true; await sync(b);
  assert.equal(s.doc('config/main').salario, 5000);
});
test('S2 item apagado num aparelho não volta por edição antiga do outro', async () => {
  const s = servidor({ 'config/main': CONFIG, 'itens/x': { nome: 'TV', tipo: 'p', valor: 100 } }), A = await aparelho(s), B = await aparelho(s), a = await A.aba(), b = await B.aba();
  B.rede = false; await muda(b, 'itens/x', { valor: 90 }); await a.evaluate(() => MD.db.doc('itens/x').delete()); await sync(a); B.rede = true; await sync(b);
  assert.equal(s.doc('itens/x'), undefined);
});
test('S3 duas abas sem internet: nenhum gasto se perde ao fechar', async () => {
  const s = base(), A = await aparelho(s), a = await A.aba(), b = await A.aba(); A.rede = false;
  await grava(a, 'lanc/a', L(1)); await grava(b, 'lanc/b', L(2)); await a.close(); await b.close(); A.rede = true; await sync(await A.aba());
  assert.ok(s.doc('lanc/b')); assert.ok(s.doc('lanc/a'), 'o gasto da primeira aba sumiu');
});
test('S4 sessão vencida e login de outra pessoa: os dados da primeira não vão pra conta da segunda', async () => {
  const s = base(), A = await aparelho(s); let a = await A.aba(); A.rede = false; await grava(a, 'lanc/segredo', L(99)); A.rede = true;
  await a.evaluate(() => { const x = JSON.parse(localStorage.getItem('md.ses')); x.vencida = true; localStorage.setItem('md.ses', JSON.stringify(x)) }); await a.reload();
  await a.fill('#l-e', 'u2@x.test'); await a.fill('#l-s', 'senha-teste'); await a.locator('#lf button.s').click(); await a.waitForTimeout(600);
  assert.equal(s.doc('lanc/segredo', 'u2'), undefined, 'o gasto da u1 foi gravado na conta da u2'); assert.equal(await a.evaluate(() => MD.lista('lanc').length), 0);
  // O pendente da primeira espera ela voltar.
  await a.evaluate(() => { const x = JSON.parse(localStorage.getItem('md.ses')); x.vencida = true; localStorage.setItem('md.ses', JSON.stringify(x)) }); await a.reload();
  await a.fill('#l-e', 'u1@x.test'); await a.fill('#l-s', 'senha-teste'); await a.locator('#lf button.s').click(); await a.waitForTimeout(600);
  assert.equal(s.doc('lanc/segredo').valor, 99); assert.equal(s.doc('lanc/segredo', 'u2'), undefined);
});
test('S5 aba parada enquanto a outra renova a sessão duas vezes não desloga a pessoa', async () => {
  const s = base(), A = await aparelho(s), a = await A.aba(), b = await A.aba();
  for (const d of ['2099-01-01T00:00:00Z', '2099-01-01T02:00:00Z']) { await a.clock.setFixedTime(new Date(d)); await sync(a) }
  await b.clock.setFixedTime(new Date('2099-01-01T02:05:00Z')); await sync(b);
  assert.ok(!JSON.parse(await a.evaluate(() => localStorage.getItem('md.ses'))).vencida, 'a sessão boa foi marcada como vencida');
});
test('S6 importar backup antigo não desfaz o que é mais novo na nuvem', async () => {
  const s = base(), a = await (await aparelho(s)).aba(), j = await a.evaluate(() => MD.exportar()); await muda(a, 'config/main', { salario: 5000 }); await sync(a);
  await a.evaluate(t => MD.importar(t), j); await sync(a); assert.equal(s.doc('config/main').salario, 5000);
  await a.evaluate(t => MD.importar(t, { trocar: true }), j); await sync(a); assert.equal(s.doc('config/main').salario, 3000, 'trocar, quando a pessoa pede, troca');
});
test('S7 backup do particular não entra na conta conjunta sem aviso', async () => {
  const s = base(); s.membros = [{ user_id: 'u1', grupo_id: 'g1', nome: 'Ana', grupos: { nome: 'Casa' } }]; s.põe('docs_grupo', 'g1', { 'config/main': CONFIG });
  const a = await (await aparelho(s, { esp: { id: 'g1', nome: 'Casa' } })).aba();
  await a.evaluate(t => { try { MD.importar(t) } catch {} }, JSON.stringify({ 'config/main': CONFIG, 'lanc/particular': L(50, 'Terapia') })); await sync(a);
  assert.equal(s.doc('lanc/particular', 'g1', 'docs_grupo'), undefined);
});
test('S8 sair avisa de gasto pendente na outra conta', async () => {
  const s = base(), A = await aparelho(s), a = await A.aba();
  await a.evaluate(() => localStorage.setItem('md.g.g1.out', JSON.stringify({ 'lanc/z': 1 }))); await a.reload(); await a.waitForTimeout(150);
  assert.ok(await a.evaluate(() => MD.pendentes()) > 0);
});
test('S9 recusa do servidor não aparece como falta de internet', async () => {
  const s = base(), a = await (await aparelho(s)).aba(), o = s.atende; s.atende = r => r.method() === 'POST' ? [403, {}] : o(r);
  await grava(a, 'lanc/a', L(1)); await sync(a); await a.waitForTimeout(200); assert.doesNotMatch(await a.evaluate(() => MD.estado()), /internet voltar/);
});

test('mesmo campo mudado em dois aparelhos: nada se perde e a pessoa escolhe', async () => {
  for (const daqui of [true, false]) {
    const s = base(), A = await aparelho(s), B = await aparelho(s), a = await A.aba(), b = await B.aba();
    B.rede = false; await muda(b, 'config/main', { salario: 4000 }); await muda(a, 'config/main', { salario: 5000 }); await sync(a); B.rede = true; await sync(b);
    assert.equal(s.doc('config/main').salario, 5000, 'não sobrescreve calado'); assert.match(await b.textContent('#cfl'), /Salário.*4\.000,00.*5\.000,00/);
    await b.locator('#cfll button').nth(daqui ? 0 : 1).click(); await sync(b); await sync(a);
    assert.equal(s.doc('config/main').salario, daqui ? 4000 : 5000); assert.ok(await b.locator('#cfl').isHidden()); assert.equal(await a.evaluate(() => MD.lista('config')[0].salario), daqui ? 4000 : 5000);
  }
});
test('dados guardados pela versão antiga do app passam pra nova, com o pendente', async () => {
  const s = base(), A = await aparelho(s), L1 = L(33), p = await A.ctx.newPage(); await p.goto('https://app.test/vazia');
  await p.evaluate(([c, l]) => { localStorage.setItem('md.docs', JSON.stringify({ 'config/main': c, 'lanc/velho': l })); localStorage.setItem('md.out', '{"lanc/velho":1}'); localStorage.setItem('md.cur', '"2027-01-01T00:00:00Z"') }, [CONFIG, L1]); await p.close();
  const a = await A.aba(); await sync(a); assert.equal(s.doc('lanc/velho').valor, 33); assert.equal(await a.evaluate(() => MD.pendentes()), 0); assert.equal(await a.evaluate(() => localStorage.getItem('md.docs')), null);
});
test('editar durante o envio não perde a edição', async () => {
  const s = base(), a = await (await aparelho(s)).aba();
  await a.evaluate(async () => { const d = MD.db.doc('lanc/a'); await d.set({ data: '2027-01-13', tipo: 's', cat: 'Uber', valor: 1, desc: '' }); for (let i = 2; i < 30; i++) { await d.update({ valor: i }); await new Promise(r => setTimeout(r, 7)) } });
  await sync(a); await a.waitForTimeout(200); assert.equal(s.doc('lanc/a').valor, 29); assert.equal(await a.evaluate(() => MD.conflitos().length), 0);
});
test('aba aberta mostra o que a outra lançou', async () => {
  const A = await aparelho(base()), a = await A.aba(), b = await A.aba(); A.rede = false; await grava(a, 'lanc/a', L(5)); await b.waitForTimeout(150); assert.equal(await b.evaluate(() => MD.lista('lanc').length), 1);
});
