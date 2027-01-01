// Botões do topo: sincronização e Ajustes, com painéis que abrem e fecham em qualquer tela.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { servidor, aparelho, fechar, CONFIG, muda } from './ambiente.mjs';
after(fechar);
const TELAS = ['hoje', 'caixa', 'ano', 'dividas', 'metas'];

test('sincronização e Ajustes abrem de qualquer tela e fecham no X ou tocando fora', async () => {
  const ap = await aparelho(servidor({ 'config/main': CONFIG }));
  for (const t of TELAS) {
    const p = await ap.aba('#' + t); await p.setViewportSize({ width: 360, height: 740 });
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), t + ' cabe em 360px');
    await p.evaluate(h => { location.hash = h }, TELAS[(TELAS.indexOf(t) + 1) % 5]); await p.waitForTimeout(100); assert.equal(await p.evaluate(() => scrollY), 0, 'o topo aparece ao trocar de tela');
    await p.click('#sinc'); assert.match(await p.textContent('#a-st'), /Tudo sincronizado/); await p.click('#dl11 [data-x]'); assert.ok(await p.locator('#dl11').isHidden());
    await p.click('#eng'); assert.ok(await p.locator('#dl2').isVisible()); await p.mouse.click(180, 8); assert.ok(await p.locator('#dl2').isHidden());
    await p.close();
  }
  assert.deepEqual(ap.erros, []);
});
test('sem internet o botão avisa, e sincronizar agora envia o que faltou', async () => {
  const s = servidor({ 'config/main': CONFIG }), ap = await aparelho(s), p = await ap.aba();
  ap.rede = false; await muda(p, 'config/main', { salario: 3100 }); await p.waitForSelector('#sinc[data-s=alerta]');
  await p.click('#sinc'); assert.match(await p.textContent('#a-st'), /Salvo no aparelho/);
  ap.rede = true; await p.click('#s-ja'); await p.waitForSelector('#sinc[data-s=ok]'); assert.equal(s.doc('config/main').salario, 3100); assert.deepEqual(ap.erros, []);
});
test('Ajustes leva pra personalização e pra sincronização', async () => {
  const ap = await aparelho(servidor({ 'config/main': CONFIG })), p = await ap.aba();
  await p.click('#eng'); await p.click('#a-eu'); assert.ok(await p.locator('#dl7').isVisible()); await p.click('#dl7 [data-x]');
  await p.click('#eng'); await p.click('#a-sy'); assert.ok(await p.locator('#dl11').isVisible()); assert.ok(await p.locator('#a-b').isVisible()); assert.ok(await p.locator('#a-d').isHidden());
  await p.click('#a-b'); assert.ok(await p.locator('#dl3').isVisible()); assert.deepEqual(ap.erros, []);
});
