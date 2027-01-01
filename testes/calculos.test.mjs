import { test, after } from 'node:test'; import assert from 'node:assert/strict';
import { servidor, aparelho, fechar, CONFIG, guardado, reais } from './ambiente.mjs';
after(fechar);
const abre = async (docs, o = {}, hash = '#ano') => { const a = await aparelho(servidor({ 'config/main': { ...CONFIG, ...o.cfg }, ...docs }), o); return Object.assign(await a.aba(hash), { ap: a }) };
const txt = (p, s) => p.locator(s).textContent();

test('projeção: 1000 + 12 × (3000 − 500 − 433) = 25804 em dezembro', async () => {
  const p = await abre({ 'itens/a': { nome: 'Aluguel', tipo: 'c', valor: 500 } });
  assert.equal(await guardado(p, 0), 3067); assert.equal(await guardado(p, 11), 25804);
});
test('parcela com fim em março conta em 3 meses; meta sai uma vez só', async () => {
  const p = await abre({ 'itens/a': { nome: 'Geladeira', tipo: 'p', valor: 100, fim: '2027-03' }, 'metas/m': { nome: 'Viagem', valor: 1000, mes: '2027-02' } });
  assert.equal(await guardado(p, 11), 1000 + 12 * 2567 - 300 - 1000);
});
test('teto da semana: 100 menos 30 de lanche = 70; semana passada não conta', async () => {
  const p = await abre({ 'lanc/a': { data: '2027-01-12', tipo: 's', cat: 'Avulsos', valor: 30, desc: '' }, 'lanc/b': { data: '2027-01-10', tipo: 's', cat: 'Avulsos', valor: 50, desc: '' } }, {}, '#hoje');
  assert.equal(reais(await txt(p, '#falta')), 70);
});
test('valores digitados: 1.234,56 / 1234,56 / 12,5 / 1.500', async () => {
  const p = await abre({}, {}, '#hoje');
  for (const [d, v] of [['1.234,56', 1234.56], ['1234,56', 1234.56], ['12,5', 12.5], ['1.500', 1500]]) {
    await p.fill('#q-v', d); await p.locator('#chips button').first().click(); await p.waitForTimeout(20);
    assert.ok(await p.evaluate(v => MD.lista('lanc').some(l => l.valor === v), v), d);
  }
});

test('F1 "Guardado hoje" atualizado em junho vale de junho em diante e não mexe no que passou', async () => {
  const p = await abre({}, { agora: '2027-06-01T12:00:00-03:00' }), maio = await guardado(p, 4);
  assert.equal(maio, 1000 + 5 * 2567);
  const poe = async v => { await p.locator('details:has(#cfg)').evaluate(d => { d.open = true }); await p.fill('#c-reserva', v); await p.locator('#c-reserva').blur(); await p.waitForTimeout(50) };
  await poe('10000'); assert.equal(await guardado(p, 4), maio); assert.equal(await guardado(p, 5), 10000 + 2567); assert.equal(await guardado(p, 11), 10000 + 7 * 2567);
  await poe('8500'); assert.equal(await guardado(p, 4), maio); assert.equal(await guardado(p, 5), 8500 + 2567);
  assert.equal(await p.inputValue('#c-reserva'), '8.500');
});
test('"Guardado hoje" informado em dezembro de 2026 é o ponto de partida de janeiro', async () => {
  assert.equal(await guardado(await abre({ 'saldos/2026-12': { valor: 4000 } }), 0), 6567);
});
test('quem começou a usar em junho não vê saldo inventado de janeiro a maio', async () => {
  const p = await abre({ 'saldos/2027-06': { valor: 1000 } }, { agora: '2027-06-10T12:00:00-03:00' });
  await p.locator('#cols button').nth(1).click(); assert.match(await txt(p, '#as'), /ainda não tinha informado/); assert.equal(await guardado(p, 5), 3567); assert.deepEqual(p.ap.erros, []);
});
test('F2 gasto real lançado muda a projeção do mês', { todo: 'bug ou regra a definir' }, async () => {
  const x = { 'lanc/a': { data: '2027-01-10', tipo: 's', cat: 'Saúde', valor: 2000, desc: 'Dentista' } };
  assert.notEqual(await guardado(await abre(x), 0), await guardado(await abre({}), 0));
});
test('F3 renda extra também conta em janeiro', async () => {
  const p = await abre({}, { cfg: { ensaios: 1, extraValor: 500 } }); assert.equal(await guardado(p, 0), 1000 + 2567 + 500);
});
test('F4 parcela criada em junho não desconta de janeiro a maio', async () => {
  const p = await abre({}, { agora: '2027-06-10T12:00:00-03:00' }, '#ano'), antes = await guardado(p, 4);
  await p.evaluate(() => { document.getElementById('i-nome').value = 'TV'; document.getElementById('i-tipo').value = 'p'; document.getElementById('i-val').value = '100'; document.getElementById('fi').requestSubmit() });
  await p.waitForTimeout(50); assert.equal(await guardado(p, 4), antes);
});
test('F5 meta que deixa um mês seguinte negativo não aparece como "cabe"', async () => {
  const p = await abre({ 'itens/a': { nome: 'Aluguel', tipo: 'c', valor: 2617 }, 'metas/m': { nome: 'Viagem', valor: 600, mes: '2027-01' } }, {}, '#metas');
  const mett = await txt(p, '#mett'); await p.goto('https://app.test/#ano'); await p.waitForTimeout(50);
  assert.ok(await guardado(p, 11) < 0, 'cenário errado'); assert.doesNotMatch(mett, /^Cabe/);
});
test('uma meta que cabe não é culpada por outra que vem depois', async () => {
  const p = await abre({ 'metas/a': { nome: 'Curso', valor: 500, mes: '2027-02' }, 'metas/b': { nome: 'Carro', valor: 90000, mes: '2027-10' } }, {}, '#metas'); assert.match(await txt(p, '#mett'), /^Cabem 1 de 2/);
});
test('F6 tela Dívidas fala do mês atual, não de janeiro', async () => {
  const p = await abre({ 'itens/a': { nome: 'TV', tipo: 'p', valor: 100, fim: '2027-02' } }, { agora: '2027-06-10T12:00:00-03:00' }, '#dividas');
  assert.doesNotMatch(await txt(p, '#dbt'), /100 de janeiro/);
});
test('F7 Caixa diferencia dezembro de 2026 de dezembro de 2027', async () => {
  const p = await abre({}, { agora: '2026-12-31T12:00:00-03:00' }, '#caixa'); assert.match(await txt(p, '#mt'), /2026/);
});
test('F8 mexer no controle não derruba um teto acima do máximo dele', async () => {
  const p = await abre({}, { cfg: { avulsos: 3000 } }); await p.locator('#s-avulsos').press('ArrowLeft'); await p.waitForTimeout(30);
  assert.ok(await p.evaluate(() => MD.lista('config')[0].avulsos) >= 2900);
});
const membros = [{ user_id: 'u1', grupo_id: 'g1', nome: 'Ana', grupos: { nome: 'Casa' } }, { user_id: 'u2', grupo_id: 'g1', nome: 'Bia', grupos: { nome: 'Casa' } }];
const conjunta = async (docs, ms = membros) => { const s = servidor(); s.membros = ms; s.põe('docs_grupo', 'g1', { 'config/main': CONFIG, ...docs }); const a = await aparelho(s, { esp: { id: 'g1', nome: 'Casa' } }), p = await a.aba('#caixa'); await p.waitForTimeout(150); return p };
const g = (por, valor) => ({ data: '2027-01-10', tipo: 's', cat: 'Mercado', valor, desc: '', por });
test('conjunta: Ana pagou 100 e Bia 0, Bia passa 50', async () => {
  const p = await conjunta({ 'lanc/a': g('u1', 100) }); assert.match(await txt(p, '#qpa'), /Bia passa R\$\s50,00 pra Ana/);
});
test('F9 conjunta: gasto de quem saiu, ou sem pagador, aparece no acerto', { todo: 'bug confirmado' }, async () => {
  const p = await conjunta({ 'lanc/a': g('u1', 100), 'lanc/b': g('u9', 80) }); assert.match(await txt(p, '#qp'), /80,00/);
});
test('F10 um lançamento sem data não derruba a tela Caixa', async () => {
  const p = await abre({ 'lanc/a': { tipo: 's', cat: 'Uber', valor: 10 }, 'lanc/b': { data: '2027-01-12', tipo: 's', cat: 'Mercado', valor: 25, desc: '' } }, {}, '#caixa');
  assert.match(await txt(p, '#cat'), /Mercado/, 'o lançamento bom também sumiu da tela'); assert.match(await txt(p, '#ruim'), /^1 lançamento/); assert.deepEqual(p.ap.erros, []);
});
