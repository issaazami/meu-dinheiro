// Cartões: em que fatura cada cobrança cai, qual o melhor dia e os avisos da tela Hoje.
// Cartão: cartoes/<id> = { nome, fecha, vence }. Assinatura: uma conta do mês (itens, tipo "c") com { dia, cart }.
(() => {
  const $ = i => document.getElementById(i), db = MD.db, DIA = 864e5;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const R = v => 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const num = s => { s = String(s).replace(/[^\d,.]/g, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); return parseFloat(s) };
  const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const ext = d => `${d.getDate()} de ${MES[d.getMonth()]}`, dias = n => n === 1 ? '1 dia' : n + ' dias', quando = n => n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `em ${n} dias`;
  const hoje = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()) };
  const dist = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / DIA);
  // Dia 31 num mês curto vira o último dia dele.
  const noMes = (a, m, d) => new Date(a, m, Math.min(d, new Date(a, m + 1, 0).getDate()));
  const proximo = (d, de) => { const x = noMes(de.getFullYear(), de.getMonth(), d); return x >= de ? x : noMes(de.getFullYear(), de.getMonth() + 1, d) };
  const vencimento = (c, f) => { const v = noMes(f.getFullYear(), f.getMonth(), c.vence); return v > f ? v : noMes(f.getFullYear(), f.getMonth() + 1, c.vence) };
  // No próprio dia do fechamento, cada banco faz de um jeito. Aqui vale o pior caso: entra na fatura que está fechando.
  const fatura = (c, d) => { const fecha = proximo(c.fecha, d), vence = vencimento(c, fecha); return { fecha, vence, prazo: dist(d, vence) } };
  // O dia seguinte ao fechamento. Do 28 em diante usa o dia 1, que existe em todo mês.
  const melhorDia = c => c.fecha >= 28 ? 1 : c.fecha + 1;
  const diaOk = v => { const n = Number(v); return Number.isInteger(n) && n >= 1 && n <= 31 ? n : 0 };

  /** Como está uma assinatura na próxima cobrança, e o que dá pra melhorar. */
  const analisa = (x, cs, de) => {
    const c = cs.find(k => k.id === x.cart); if (!c || !diaOk(x.dia)) return null;
    const cobra = proximo(x.dia, de), f = fatura(c, cobra), md = melhorDia(c), ganho = fatura(c, proximo(md, cobra)).prazo - f.prazo;
    const outro = cs.filter(k => k !== c).map(k => ({ c: k, prazo: fatura(k, cobra).prazo })).sort((a, b) => b.prazo - a.prazo)[0];
    return { c, cobra, ...f, melhor: md, ganho, noFechamento: +cobra === +f.fecha, outro: outro && outro.prazo - f.prazo >= 7 ? outro : null };
  };
  const avisos = (cs, as, de) => {
    if (!cs.length) return [];
    const r = cs.map(c => ({ c, ...fatura(c, de) })).sort((a, b) => b.prazo - a.prazo), b = r[0], A = [];
    A.push(r.length > 1 && b.prazo > r[1].prazo ? `Hoje o melhor é o ${b.c.nome}: você paga só em ${ext(b.vence)}, daqui a ${dias(b.prazo)}.` : `Comprando hoje no ${b.c.nome}, você paga em ${ext(b.vence)}, daqui a ${dias(b.prazo)}.`);
    for (const { c, fecha } of r) {
      const n = dist(de, fecha);
      if (n <= 3) { const d = proximo(melhorDia(c), fecha); A.push(`${c.nome} fecha ${quando(n)}. Se der pra esperar, compra a partir do dia ${ext(d)} e paga só em ${ext(fatura(c, d).vence)}.`) }
    }
    for (const c of cs) { const n = dist(de, proximo(c.vence, de)); if (n <= 3) A.push(`A fatura do ${c.nome} vence ${quando(n)}. Se já pagou, ignora.`) }
    for (const x of as) { const a = analisa(x, cs, de), n = a && dist(de, a.cobra); if (a && n <= 1) A.push(`${x.nome} cobra ${quando(n)}: ${R(x.valor)} no ${a.c.nome}.`) }
    return A;
  };
  MD.cartoes = { fatura, melhorDia, analisa, avisos };
  MD.nomeCartao = id => CS.find(c => c.id === id)?.nome || 'outro cartão';

  document.head.insertAdjacentHTML('beforeend', `<style>#ctl,#asl{display:grid;gap:10px;margin:6px 0 14px}#ctl>li,#asl>li{border-top:1px solid var(--track);padding-top:10px}#ctl p,#asl p{font-size:16px}#ctl .g2,#asl .g2{margin-top:10px}#cah li{padding:8px 0;border-top:1px solid var(--track)}#cah li:first-child{border:0}#cah ul{margin-top:4px}.dica{font-size:15px;margin-bottom:12px}#cartoes h2{font-size:24px;margin:28px 0 0}</style>`);
  $('avt').closest('.card').insertAdjacentHTML('beforebegin', '<div class="card" id="cah" hidden><b>Cartão de hoje</b><ul></ul></div>');
  const nDia = (id, n) => `<label>${n}<input id="${id}" type="number" inputmode="numeric" min="1" max="31" required></label>`;
  $('dividas').insertAdjacentHTML('beforeend', `<div id="cartoes"><h2>Cartões e assinaturas</h2>
    <details class="card" data-o="cartoes"><summary>Meus cartões</summary><p class="dica">As duas datas estão no app do banco. Lá o fechamento às vezes muda um dia ou outro, então confere de vez em quando.</p><ul id="ctl"></ul>
      <form id="ctf" class="g2"><label style="grid-column:1/-1">Cartão<input id="ct-n" required maxlength="30" placeholder="Nome do cartão"></label>${nDia('ct-f', 'Fecha dia')}${nDia('ct-v', 'Vence dia')}<button>Adicionar cartão</button><p id="ct-m" role="status" style="grid-column:1/-1"></p></form></details>
    <details class="card" data-o="assinaturas"><summary>Streaming, IAs e contas no cartão</summary><p class="dica" id="as-d"></p><ul id="asl"></ul>
      <form id="asf" class="g2"><label style="grid-column:1/-1">Qual conta<select id="as-i"></select></label><label data-novo>Nome<input id="as-n" maxlength="50" placeholder="Streaming"></label><label data-novo>Valor por mês<input id="as-v" inputmode="decimal"></label>${nDia('as-q', 'Cobra dia')}<label>Cartão<select id="as-c" required></select></label><button>Adicionar</button><p id="as-m" role="status" style="grid-column:1/-1"></p></form></details></div>`);

  let CS = [], IT = [], velho = false;
  const ordena = l => l.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const contas = () => IT.filter(x => x.tipo === 'c'), linha = t => `<p>${t}</p>`;
  const opcoes = (l, v) => l.map(c => `<option value="${esc(c.id)}" ${c.id === v ? 'selected' : ''}>${esc(c.nome)}</option>`).join('');
  // Contas que já acabaram ficam de fora dos avisos.
  const ativas = () => { const d = hoje(), m = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); return ordena(contas().filter(x => x.dia && (!x.fim || x.fim >= m) && (!x.ini || x.ini <= m))) };
  const texto = a => {
    if (!a) return linha('Escolhe um cartão pra eu calcular.');
    const t = [`Próxima cobrança em ${ext(a.cobra)}, e você paga em <b>${ext(a.vence)}</b>: ${dias(a.prazo)} de prazo.`];
    if (a.noFechamento) t.push(`Cai bem no dia do fechamento, e aí depende do banco. O dia ${a.melhor} é garantido.`);
    else t.push(a.ganho >= 7 ? `Melhor dia: <b>${a.melhor}</b>. São ${dias(a.ganho)} a mais pra pagar.` : 'Já está num dia bom. 👏');
    if (a.outro) t.push(`Sem mudar o dia: no ${esc(a.outro.c.nome)}, seriam ${dias(a.outro.prazo)}.`);
    return t.map(linha).join('');
  };
  const novo = () => { const n = !$('as-i').value; document.querySelectorAll('#asf [data-novo]').forEach(l => { l.hidden = !n; l.style.display = n ? '' : 'none'; l.querySelector('input').required = n }) };
  const desenha = () => {
    const A = avisos(CS, ativas(), hoje()); $('cah').hidden = !A.length; $('cah').querySelector('ul').innerHTML = A.map(t => `<li>${esc(t)}</li>`).join('');
    const foco = document.activeElement; if ($('cartoes').contains(foco) && foco.matches('#ctl input,#asl input,#asl select,#asf select')) { velho = true; return } velho = false;
    $('ctl').innerHTML = CS.map(c => { const id = esc(c.id), f = fatura(c, hoje()); return `<li><b>${esc(c.nome)}</b><p>Melhor dia pra cobrar: <b>${melhorDia(c)}</b>. Comprando hoje, você paga em ${ext(f.vence)}.</p><div class="g2"><label>Fecha dia<input id="cf-${id}" data-ct="${id}" data-k="fecha" type="number" inputmode="numeric" min="1" max="31" value="${+c.fecha}"></label><label>Vence dia<input id="cv-${id}" data-ct="${id}" data-k="vence" type="number" inputmode="numeric" min="1" max="31" value="${+c.vence}"></label><button data-del="cartoes/${id}" aria-label="Apagar ${esc(c.nome)}">Apagar</button></div></li>` }).join('');
    $('asl').innerHTML = ativas().map(x => { const id = esc(x.id), a = analisa(x, CS, hoje()); return `<li><div class="row"><b>${esc(x.nome)}</b><b class="n">${R(x.valor)}</b></div>${texto(a)}<div class="g2"><label>Cobra dia<input id="ad-${id}" data-as="${id}" data-k="dia" type="number" inputmode="numeric" min="1" max="31" value="${+x.dia}"></label><label>Cartão<select id="ac-${id}" data-as="${id}" data-k="cart">${a ? '' : '<option value="">Escolhe</option>'}${opcoes(CS, x.cart)}</select></label><button data-tira="${id}" aria-label="Tirar ${esc(x.nome)} do cartão">Tirar do cartão</button></div></li>` }).join('');
    $('as-d').textContent = CS.length ? 'Mudar o dia dá mais prazo, não desconto. Em muito serviço, só dá pra mudar cancelando e assinando de novo. Pelo Google Play, o valor pode ser reservado no cartão até 5 dias antes da renovação.' : 'Primeiro cadastra um cartão ali em cima.'; $('asf').hidden = !CS.length; $('asf').style.display = CS.length ? '' : 'none';
    const i = $('as-i').value, c = $('as-c').value, soltas = ordena(contas().filter(x => !x.dia));
    $('as-i').innerHTML = '<option value="">Assinatura nova</option>' + opcoes(soltas, i); $('as-c').innerHTML = opcoes(CS, c); novo();
  };
  const salva = (p, m) => p.then(() => true, () => { $(m).textContent = 'Não salvou. Tenta de novo.'; return false });
  const ruim = 'O dia precisa ser de 1 a 31.', iguais = 'O fechamento e o vencimento não podem ser no mesmo dia.';

  $('ctf').noValidate = $('asf').noValidate = true;
  $('ctf').onsubmit = async e => {
    e.preventDefault(); const nome = $('ct-n').value.trim(), fecha = diaOk($('ct-f').value), vence = diaOk($('ct-v').value);
    const er = !nome ? 'Qual é o nome do cartão?' : !fecha || !vence ? ruim : fecha === vence ? iguais : ''; $('ct-m').textContent = er; if (er) return;
    if (await salva(db.doc('cartoes/k' + Date.now().toString(36)).set({ nome, fecha, vence }), 'ct-m')) { $('ctf').reset(); $('ct-m').textContent = `${nome} salvo.` }
  };
  $('asf').onsubmit = async e => {
    e.preventDefault(); const id = $('as-i').value, nome = $('as-n').value.trim(), valor = num($('as-v').value), dia = diaOk($('as-q').value), cartao = $('as-c').value;
    const er = !id && !nome ? 'Qual é o nome da conta?' : !id && !(valor > 0) ? 'Quanto ela custa por mês?' : !dia ? ruim : !cartao ? 'Escolhe o cartão.' : ''; $('as-m').textContent = er; if (er) return;
    const ok = await salva(id ? db.doc('itens/' + id).update({ dia, cart: cartao }) : db.doc('itens/a' + Date.now().toString(36)).set({ nome, tipo: 'c', valor, dia, cart: cartao }), 'as-m');
    if (ok) { $('asf').reset(); $('as-m').textContent = id ? 'Pronto, já calculei.' : `${nome} entrou também nas contas do mês. Se já estava em “Outras compras no cartão”, na tela Ano, diminui lá.`; desenha() }
  };
  $('as-i').onchange = novo;
  $('ctl').onchange = e => {
    const { ct, k } = e.target.dataset, c = CS.find(x => x.id === ct); if (!c) return; const v = diaOk(e.target.value), er = !v ? ruim : v === c[k === 'fecha' ? 'vence' : 'fecha'] ? iguais : '';
    $('ct-m').textContent = er; if (er) { e.target.value = c[k]; return } salva(db.doc('cartoes/' + ct).update({ [k]: v }), 'ct-m');
  };
  $('asl').onchange = e => {
    const { as, k } = e.target.dataset, x = IT.find(i => i.id === as); if (!x) return; const v = k === 'dia' ? diaOk(e.target.value) : e.target.value;
    $('as-m').textContent = v ? '' : k === 'dia' ? ruim : 'Escolhe o cartão.'; if (!v) { if (k === 'dia') e.target.value = x.dia; return } salva(db.doc('itens/' + as).update({ [k]: v }), 'as-m');
  };
  $('asl').onclick = e => { const b = e.target.closest('[data-tira]'); if (b) salva(db.doc('itens/' + b.dataset.tira).update({ dia: null, cart: null }), 'as-m').then(ok => ok && ($('as-m').textContent = 'Tirei do cartão. Ela continua em Contas.')) };
  $('cartoes').addEventListener('focusout', () => setTimeout(() => velho && desenha()));
  document.addEventListener('visibilitychange', () => document.hidden || desenha());

  const le = (c, f) => db.collection(c).onSnapshot(s => { f(s.docs.map(d => ({ ...d.data(), id: d.id })).filter(x => MD.certo(c + '/' + x.id, x))); desenha() });
  le('cartoes', l => CS = ordena(l)); le('itens', l => IT = l);
})();
