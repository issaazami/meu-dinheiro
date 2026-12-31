// Login, ajustes e (no app Android) lembrete e gastos vindos do banco (Open Finance).
(() => {
  const A = window.Android, $ = i => document.getElementById(i);
  document.head.insertAdjacentHTML('beforeend', `<style>
  dialog{border:0;border-radius:24px;background:var(--bg);color:var(--ink);width:min(440px,calc(100vw - 28px));padding:24px;max-height:90vh;overflow:auto}dialog::backdrop{background:#06231acc}
  dialog h2{margin:0 0 8px;font-size:26px;line-height:1.1}dialog form,dialog .p{display:grid;gap:12px;margin-top:14px}dialog button.s{background:var(--ink);color:var(--on)}
  #eng{margin-top:16px;width:100%;background:none;font-size:15px}.ach{border-top:1px solid var(--track);padding:12px 0}.ach p{font-size:15px;margin-bottom:8px;overflow-wrap:anywhere}.ach div{display:grid;grid-template-columns:repeat(auto-fit,minmax(74px,1fr));gap:6px}.ach button{padding:8px 4px;font-size:14px}</style>`);
  document.body.insertAdjacentHTML('beforeend', `
  <dialog id="dl1"><h2>MoneYA</h2><p>Use a mesma conta no site e no celular.</p><form id="lf"><label>E-mail<input id="l-e" type="email" autocomplete="username" required></label><label>Senha<input id="l-s" type="password" autocomplete="current-password" minlength="8" required></label><button class="s">Entrar</button><button type="button" id="l-c">Criar conta</button><p id="l-m" role="status"></p></form></dialog>
  <dialog id="dl2"><h2>Ajustes</h2><p id="a-st" role="status"></p><p id="a-em"></p><p id="a-dica" style="margin-top:10px;font-weight:600"></p><div class="p">
    <div id="a-and" class="p" hidden><label>Lembrete todo dia às<input id="a-h" type="time"></label></div>
    <button id="a-i">Importar dados</button><input id="a-f" type="file" accept=".json,application/json,text/plain" hidden><button id="a-x">Exportar cópia</button><button id="a-s">Sair da conta</button><button class="s" id="a-ok">Fechar</button></div></dialog>`);
  $('hoje').insertAdjacentHTML('beforeend', '<button id="eng">Ajustes e sincronização</button>');
  $('pia').insertAdjacentHTML('afterend', '<div class="card" id="achei" hidden><b>Achei no banco</b><p>Escolhe a categoria ou ignora.</p><div id="achl"></div></div>');

  const erro = e => /invalid login/i.test(e.message) ? 'E-mail ou senha não conferem.' : /not confirmed/i.test(e.message) ? 'Falta confirmar o e-mail. Olha sua caixa de entrada.' : /already registered/i.test(e.message) ? 'Essa conta já existe. Toca em Entrar.' : /signups? not allowed/i.test(e.message) ? 'Criação de conta está desligada no Supabase.' : /fetch/i.test(e.message) ? 'Sem conexão com o banco.' : e.message;
  const vai = async f => { $('l-m').textContent = 'Conectando…'; try { const j = await f($('l-e').value.trim(), $('l-s').value); if (!j.access_token) { $('l-m').textContent = 'Conta criada. Confirma no e-mail e depois toca em Entrar.'; return } await MD.sync(); location.reload() } catch (e) { $('l-m').textContent = erro(e) } };
  $('lf').onsubmit = e => { e.preventDefault(); vai(MD.entrar) };
  $('l-c').onclick = () => $('lf').reportValidity() && vai(MD.criar);
  $('dl1').addEventListener('cancel', e => e.preventDefault());

  const abre = () => { $('a-st').textContent = MD.estado() + '.'; $('a-em').textContent = MD.email(); if (A) { $('a-and').hidden = false; $('a-h').value = A.lembrete(); } $('dl2').open || $('dl2').showModal() };
  $('eng').onclick = abre; $('a-ok').onclick = () => $('dl2').close(); MD.ouve(t => $('a-st').textContent = t + '.');
  $('a-i').onclick = () => $('a-f').click();
  $('a-f').onchange = async e => { try { const n = MD.importar(await e.target.files[0].text()); $('a-st').textContent = n + ' itens importados. Enviando…'; await MD.sync(); location.reload() } catch (x) { $('a-st').textContent = x instanceof SyntaxError ? 'Não consegui ler esse arquivo.' : x.message } };
  $('a-x').onclick = () => { if (A) return A.exportar(MD.exportar()); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([MD.exportar()], { type: 'application/json' })); a.download = 'meu-dinheiro.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) };
  $('a-s').onclick = e => { const b = e.target; if (b.dataset.ok) return MD.sair(); b.dataset.ok = 1; b.textContent = MD.pendentes() ? 'Tem gasto não enviado. Sair mesmo?' : 'Sair mesmo?'; setTimeout(() => { delete b.dataset.ok; b.textContent = 'Sair da conta' }, 4000) };
  if (A) { $('a-h').onchange = e => e.target.value && A.definirLembrete(e.target.value); }

  const loc = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') };
  const R = v => 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dia = d => d.slice(8) + '/' + d.slice(5, 7);
  let vindos = [], buscando = false;
  // Já existe um lançamento manual de mesmo valor nesse dia ou no vizinho?
  const repetido = x => MD.lista('lanc').some(l => l.tipo === 's' && !l.resumo && Math.abs(l.valor - x.valor) < .005 && Math.abs(Date.parse(l.data) - Date.parse(loc(x.quando))) <= 864e5);
  const achados = () => {
    const l = vindos.filter(x => !MD.tem('lanc/b' + x.id) && !MD.tem('ign/' + x.id)).sort((a, b) => b.quando - a.quando); $('achei').hidden = !l.length;
    $('achl').replaceChildren(...l.slice(0, 15).map(x => {
      const d = document.createElement('div'), p = document.createElement('p'), g = document.createElement('div'), rep = repetido(x); d.className = 'ach'; p.textContent = `${R(x.valor)} · ${dia(loc(x.quando))} · ${x.app} · ${x.texto}${rep ? ' · Parece que você já lançou' : ''}`;
      const sug = rep ? 'Ignorar' : /uber|\b99\b|99app/i.test(x.texto) ? 'Uber' : /mercado(?!\s*(pago|livre))|atacad|mateus/i.test(x.texto) ? 'Mercado' : /ifood|lanch|padaria|panific|restaur|delicia/i.test(x.texto) ? 'Lanche' : '';
      [['Avulsos', 'Lanche'], ['Mercado', 'Mercado'], ['Uber', 'Uber'], ['Avulsos', 'Outro'], ['', 'Ignorar']].forEach(([c, n]) => { const b = document.createElement('button'); b.textContent = n; if (n === sug) b.style.cssText = 'background:var(--ink);color:var(--on)'; b.onclick = async () => { if (c) await MD.db.doc('lanc/b' + x.id).set({ data: loc(x.quando), tipo: 's', cat: c, valor: x.valor, desc: n === 'Outro' ? x.texto.slice(0, 60) : n }); else await MD.db.doc('ign/' + x.id).set({ em: loc(Date.now()) }); achados() }; g.append(b) });
      d.append(p, g); return d }));
    return l.length;
  };
  const confere = async mostra => {
    if (buscando) return; buscando = true; if (mostra) $('a-dica').textContent = 'Conferindo o banco…';
    try {
      if (!MD.tem('banco/main')) { const o = await MD.banco({ desde: loc(Date.now()) }); await MD.db.doc('banco/main').set({ desde: loc(Date.now()) }); vindos = o.gastos; if (mostra) $('a-dica').textContent = 'Banco ligado! Daqui pra frente, os gastos aparecem na tela Hoje.' + (o.falhas.length ? ' Uma conexão não respondeu.' : ''); achados(); return }
      const o = await MD.banco({ desde: MD.lista('banco')[0].desde }); vindos = o.gastos; const n = achados();
      if (mostra) $('a-dica').textContent = (n ? n + ' gasto' + (n > 1 ? 's' : '') + ' pra confirmar na tela Hoje.' : 'Nada novo. O banco atualiza uma vez por dia.') + (o.falhas.length ? ' Uma conexão não respondeu, pode precisar autorizar de novo no Pluggy.' : '');
    } catch (e) { if (mostra) $('a-dica').textContent = /fetch/i.test(e.message) ? 'Sem conexão, ou a função banco ainda não existe no Supabase.' : e.message } finally { buscando = false; if ($('a-b')) $('a-b').textContent = MD.tem('banco/main') ? 'Conferir o banco agora' : 'Ligar com o banco' }
  };
  $('a-i').insertAdjacentHTML('beforebegin', '<button id="a-b">' + (MD.tem('banco/main') ? 'Conferir o banco agora' : 'Ligar com o banco') + '</button>');
  $('a-b').onclick = () => confere(true);
  let vez = 0; const auto = () => { if (MD.logada() && MD.tem('banco/main') && Date.now() - vez > 36e5) { vez = Date.now(); confere(false) } };
  addEventListener('focus', auto); document.addEventListener('visibilitychange', () => document.hidden || auto()); setTimeout(auto, 2500);

  const pb = MD.problema();
  if (pb) { $('l-m').textContent = pb; $('dl1').showModal() } else if (!MD.logada()) $('dl1').showModal();
  else MD.sync().then(() => { if (MD.vazio()) { abre(); $('a-dica').textContent = 'Ainda não tem nada aqui. Toca em Importar dados e escolhe o arquivo meus-dados.json.' } });
  if (!A && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
