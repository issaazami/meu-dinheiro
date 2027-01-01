// Login, ajustes e (no app Android) lembrete e gastos vindos do banco (Open Finance).
(() => {
  const A = window.Android, $ = i => document.getElementById(i);
  const ic = (n, c = '') => `<svg class="ic${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`, ir = ic('dir', ' ir'), X = `<button class="rd" data-x aria-label="Fechar">${ic('fecha')}</button>`;
  document.head.insertAdjacentHTML('beforeend', `<style>
  dialog{border:0;border-radius:30px 30px 0 0;background:var(--card);color:var(--ink);width:100%;max-width:520px;margin:auto auto 0;padding:24px 20px calc(24px + env(safe-area-inset-bottom,0px));max-height:90dvh;overflow:auto;overscroll-behavior:contain}dialog[open]{animation:sobe .4s cubic-bezier(.2,.9,.2,1)}dialog::backdrop{background:#06231a99}@keyframes sobe{from{transform:translateY(60%);opacity:0}}
  @media(min-width:640px){dialog{margin:auto;border-radius:30px;padding:28px;max-width:460px}@keyframes sobe{from{transform:translateY(24px);opacity:0}}}
  dialog h2{margin:0 0 8px;font-size:26px;line-height:1.1}dialog form,dialog .p{display:grid;gap:12px;margin-top:14px}dialog button.s{background:var(--ink);color:var(--on)}
  dialog [hidden]{display:none!important}dialog h3{margin:22px 0 8px;font-size:15px;font-weight:600;opacity:.75}.cab{display:flex;justify-content:space-between;align-items:center;gap:12px}.cab h2{margin:0}dialog .lst{display:grid;gap:2px;border-radius:20px;overflow:hidden}#a-and{display:contents}dialog .lst>:not(#a-and),dialog #a-and>*{background:var(--soft);border-radius:6px;min-height:58px;padding:8px 16px;width:100%;display:flex;align-items:center;gap:14px;text-align:left;font-size:16px;font-weight:600}.lst .ir{margin-left:auto;opacity:.6}.lst label{justify-content:space-between}dialog .lst label :is(input,select){width:auto;flex:none;max-width:50%;background:none;text-align:right;padding:8px 0;font-weight:400}
  #s-est{display:flex;align-items:center;gap:14px;margin:18px 0}#s-est>span{flex:none;width:60px;height:60px;border-radius:50%;display:grid;place-items:center;background:var(--g);color:var(--card)}#s-est .ic{width:28px;height:28px}#s-est[data-s=alerta]>span{background:var(--hot)}#s-est[data-s=indo]>span{background:var(--y);color:#3a2800}#a-st{font-weight:800;font-size:19px;line-height:1.2}
  .ach{border-top:1px solid var(--track);padding:12px 0}.ach p{font-size:15px;margin-bottom:8px;overflow-wrap:anywhere}.ach div{display:grid;grid-template-columns:repeat(auto-fit,minmax(74px,1fr));gap:6px}.ach button{padding:8px 4px;font-size:14px}</style>`);
  document.body.insertAdjacentHTML('beforeend', `
  <dialog id="dl1"><h2>MoneYA</h2><p>Use a mesma conta no site e no celular.</p><form id="lf"><label>E-mail<input id="l-e" type="email" autocomplete="username" required></label><label>Senha<input id="l-s" type="password" autocomplete="current-password" minlength="8" required></label><button class="s">Entrar</button><button type="button" id="l-c">Criar conta</button><p id="l-m" role="status"></p></form></dialog>
  <dialog id="dl2" data-fecha aria-labelledby="t-aj"><div class="cab"><h2 id="t-aj">Ajustes</h2>${X}</div>
    <h3>Seu app</h3><div class="lst"><button id="a-eu">${ic('pincel')}Nome, foto e cores${ir}</button><label>Como o app fala<select id="a-voz"><option value="ela">Diva debochada 💅</option><option value="leve">Leve e engraçado</option></select></label><label>Nome da renda extra<input id="a-exn" maxlength="24" placeholder="Renda extra"></label><div id="a-and" hidden><label>Lembrete todo dia às<input id="a-h" type="time"></label></div></div>
    <h3>Seus dados</h3><div class="lst"><button id="a-sy">${ic('sinc')}Sincronização e bancos${ir}</button><button id="a-i">${ic('sobe')}Importar dados</button><button id="a-x">${ic('baixa')}Exportar cópia</button></div><input id="a-f" type="file" accept=".json,application/json,text/plain" hidden><p id="a-im" role="status" style="margin-top:10px"></p>
    <h3 id="a-em"></h3><div class="lst"><button id="a-s">${ic('sai')}<span>Sair da conta</span></button></div></dialog>
  <dialog id="dl11" data-fecha aria-labelledby="t-si"><div class="cab"><h2 id="t-si">Sincronização</h2>${X}</div>
    <div id="s-est"><span>${ic('sinc', ' gira')}</span><div><p id="a-st" role="status"></p><p id="s-qd"></p></div></div>
    <button class="s" id="s-ja" style="width:100%">Sincronizar agora</button><p id="a-dica" role="status" style="margin-top:12px;font-weight:600"></p>
    <div id="s-bk"><h3>Bancos</h3><div class="lst"><button id="a-b">${ic('banco')}Conectar meus bancos${ir}</button><button id="a-d">${ic('banco')}<span>Desconectar bancos</span></button></div></div></dialog>`);
  document.body.insertAdjacentHTML('beforeend', `
  <dialog id="dl3"><h2>Conectar meus bancos</h2><p>É só uma vez. Você autoriza no app do banco, e a senha dele nunca passa por aqui.</p>
    <a id="b-l" href="https://passport.pluggy.ai" target="_blank" rel="noopener" style="display:block;margin-top:14px;padding:12px;border-radius:14px;background:var(--ink);color:var(--on);text-align:center;font-weight:600;text-decoration:none">1. Abrir o Passport</a>
    <p style="margin-top:12px">2. Lá, conecta os bancos, abre <b>Acesso via API</b> e copia os códigos pra cá:</p>
    <form id="bf" autocomplete="off"><label>Client ID<input id="b-i" required autocomplete="off" autocapitalize="off" spellcheck="false"></label><label>Client Secret<input id="b-s" type="password" required autocomplete="new-password"></label><label>itemId de cada banco, separados por vírgula<input id="b-t" required autocomplete="off" autocapitalize="off" spellcheck="false"></label><button class="s">3. Conectar</button><button type="button" id="b-f">Fechar</button><p id="b-m" role="status"></p></form></dialog>`);
  // Painéis com data-fecha fecham no X ou tocando fora. Login e primeiros passos, não.
  document.addEventListener('click', e => { const x = e.target.closest('[data-x]'), d = x ? x.closest('dialog') : e.target.matches?.('dialog[data-fecha]') && e.target; if (!d) return; const r = d.getBoundingClientRect(); if (x || e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) d.close() });
  $('pia').insertAdjacentHTML('afterend', '<div class="card" id="achei" hidden><b>Achei no banco</b><p>Escolhe a categoria ou ignora.</p><div id="achl"></div></div>');

  // Particular ou conjunta
  document.head.insertAdjacentHTML('beforeend', '<style>#mod{display:grid;grid-template-columns:1fr 1fr;gap:4px;background:var(--track);border-radius:16px;padding:4px;margin:0 auto 18px;max-width:330px}#mod button{background:none;min-height:44px;font-size:15px}#mod [aria-pressed=true]{background:var(--ink);color:var(--on)}#cod{font-size:26px;font-weight:800;letter-spacing:.06em;text-align:center;user-select:all}</style>');
  $('hoje').firstElementChild.insertAdjacentHTML('afterbegin', `<div id="mod" role="group" aria-label="Qual conta"><button data-e="p" aria-pressed="${!MD.esp()}">Particular</button><button data-e="c" aria-pressed="${!!MD.esp()}">Conjunta</button></div>`);
  document.body.insertAdjacentHTML('beforeend', `
  <dialog id="dl5"><h2>Deseja abrir uma conta conjunta?</h2><p>É um espaço separado, pras contas que vocês dividem. O seu particular continua só seu.</p>
    <form id="ja"><label>Nome da conta<input id="j-n" maxlength="30" placeholder="Nossa casa" required></label><button class="s">Abrir conta conjunta</button></form>
    <form id="je"><label>Recebi um convite<input id="j-c" maxlength="16" placeholder="Código" autocapitalize="characters" autocomplete="off" required></label><button>Entrar com o código</button></form>
    <p id="j-m" role="status" style="margin-top:12px"></p><button id="j-f" style="width:100%;margin-top:8px">Agora não</button></dialog>
  <dialog id="dl6"><h2 id="k-t"></h2><p id="k-g"></p><div class="p"><button class="s" id="k-c">Convidar alguém</button><p id="cod" hidden></p><p id="k-m" role="status"></p><button id="k-s">Sair da conta conjunta</button><button id="k-f">Fechar</button></div></dialog>`);
  const meuNome = () => (MD.nomeParticular() || MD.email().split('@')[0] || 'Eu').slice(0, 20);
  const semRede = x => /fetch/i.test(x.message) ? 'Sem conexão. Tenta de novo.' : x.message + (/[.!]$/.test(x.message) ? '' : '.');
  $('mod').onclick = async e => {
    const b = e.target.closest('button'); if (!b || !MD.logada() || (b.dataset.e === 'c') === !!MD.esp()) return;
    if (b.dataset.e === 'p') return MD.trocar(null);
    try { const g = await MD.grupo(); if (g) return MD.trocar(g); $('j-m').textContent = '' } catch (x) { $('j-m').textContent = /404/.test(x.message) ? 'A conta conjunta ainda não foi criada no Supabase.' : semRede(x) }
    $('dl5').showModal();
  };
  const entra = async (nome, corpo) => { $('j-m').textContent = 'Só um segundo…'; try { await MD.rpc(nome, corpo); MD.trocar(await MD.grupo()) } catch (x) { $('j-m').textContent = semRede(x) } };
  $('ja').onsubmit = e => { e.preventDefault(); entra('abrir_conjunta', { nome_conta: $('j-n').value.trim(), meu_nome: meuNome() }) };
  $('je').onsubmit = e => { e.preventDefault(); entra('entrar_conjunta', { codigo_convite: $('j-c').value, meu_nome: meuNome() }) };
  $('j-f').onclick = () => $('dl5').close(); $('k-f').onclick = () => $('dl6').close();
  $('k-c').onclick = async () => { $('k-m').textContent = 'Gerando…'; try { const c = await MD.rpc('convidar_conjunta'); $('cod').hidden = false; $('cod').textContent = c.slice(0, 5) + '-' + c.slice(5); let t = 'Manda esse código pra pessoa. Vale 24 horas e só uma vez.'; try { await navigator.clipboard.writeText($('cod').textContent); t = 'Copiado! ' + t } catch {} $('k-m').textContent = t } catch (x) { $('k-m').textContent = semRede(x) } };
  $('k-s').onclick = async e => { const b = e.target; if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = MD.membros().length < 2 ? 'Só tem você. Apagar tudo dela?' : 'Sair mesmo?'; setTimeout(() => { delete b.dataset.ok; b.textContent = 'Sair da conta conjunta' }, 5000); return } try { const id = MD.esp().id; await MD.sync(); await MD.rpc('sair_conjunta'); await MD.trocar(null); MD.esquece(id) } catch (x) { $('k-m').textContent = semRede(x) } };
  const membros = () => { $('k-t').textContent = MD.esp().nome; $('k-g').textContent = 'Nesta conta: ' + MD.membros().map(m => m.nome).join(', ') + '.' };
  if (MD.esp()) $('mod').insertAdjacentHTML('afterend', '<button id="gen" style="width:100%;margin:-8px 0 16px;background:none">Pessoas e convite</button>'), $('gen').onclick = () => { membros(); $('cod').hidden = true; $('k-m').textContent = ''; $('dl6').showModal() };

  // Aparência: cor e avatar ficam na conta; claro/escuro e tela inicial, no aparelho.
  const TEMAS = { verde: ['Verde', '#8df2ab'], rosa: ['Rosa', 350, .12], lilas: ['Lilás', 305, .12], azul: ['Azul', 245, .12], laranja: ['Laranja', 55, .12], cinza: ['Grafite', 260, .008] };
  const ok = (l, c, h) => `oklch(${l} ${c} ${h})`;
  const regra = (k, h, c) => {
    const a = `html[data-tema=${k}]`, f = (v, l, x, d, y) => `${a} body[data-v=${v}]{--bg:light-dark(${ok(l, c * x, h)},${ok(d, c * y, h)})}`;
    return `${a}{--ink:light-dark(${ok(.3, c * .7, h)},${ok(.96, c * .25, h)});--on:light-dark(#fff,${ok(.2, c * .35, h)});--card:light-dark(#fff,${ok(.3, c * .45, h)});--track:color-mix(in srgb,var(--ink) 13%,transparent);--g:light-dark(${ok(.58, Math.max(c * 1.35, .01), h)},${ok(.8, c * 1.1, h)})}` + f('hoje', .87, .85, .2, .35) + f('ano', .95, .3, .18, .3) + f('metas', .91, .6, .21, .4) + f('dividas', .89, .7, .2, .38) + f('caixa', .93, .45, .19, .33);
  };
  // Cor em hexadecimal para matiz e intensidade (OKLCH)
  const hc = x => { const [R, G, B] = [1, 3, 5].map(i => { const v = parseInt(x.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }), l = Math.cbrt(.4122214708 * R + .5363325363 * G + .0514459929 * B), m = Math.cbrt(.2119034982 * R + .6806995451 * G + .1073969566 * B), n = Math.cbrt(.0883024619 * R + .2817188376 * G + .6299787005 * B), a = 1.9779984951 * l - 2.428592205 * m + .4505937099 * n, b = .0259040371 * l + .7827717662 * m - .808675766 * n; return [+((Math.atan2(b, a) * 180 / Math.PI + 360) % 360).toFixed(1), +Math.min(.14, Math.max(.006, Math.hypot(a, b))).toFixed(3)] };
  const HEX = /^#[0-9a-f]{6}$/i, livre = document.createElement('style'); document.head.append(livre);
  document.body.insertAdjacentHTML('beforeend', '<div id="fdo" hidden style="position:fixed;inset:0;z-index:-1;background-size:cover;background-position:center"></div>');
  document.head.insertAdjacentHTML('beforeend', '<style>' + Object.entries(TEMAS).slice(1).map(([k, [, h, c]]) => regra(k, h, c)).join('') + '#p-c1,#p-c2{padding:4px;height:48px;cursor:pointer}#cores,#avs{display:grid;grid-template-columns:repeat(6,1fr);gap:8px}#cores button{aspect-ratio:1;padding:0;min-height:0;border:3px solid transparent}#avs button{aspect-ratio:1;padding:0;min-height:0;font-size:24px}#cores [aria-pressed=true],#avs [aria-pressed=true]{outline:3px solid var(--ink);outline-offset:2px}</style>');
  const modo = m => { if (m === 'light' || m === 'dark') document.documentElement.dataset.theme = m; else delete document.documentElement.dataset.theme };
  modo(localStorage.getItem('md.modo'));
  const FOTO = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;
  const letra = c => ([...(c.nome || 'M').trim()][0] || 'M').toUpperCase();
  MD.cara = c => {
    const meu = c.tema === 'livre' && HEX.test(c.cor || ''), d2 = HEX.test(c.cor2 || '') ? c.cor2 : '';
    livre.textContent = (meu ? regra('livre', ...hc(c.cor)) : '') + (d2 ? (([h, k]) => `html:root{--g:light-dark(${ok(.58, k, h)},${ok(.8, k, h)})!important}`)(hc(d2)) : '');
    document.documentElement.dataset.tema = meu ? 'livre' : TEMAS[c.tema] ? c.tema : MD.esp() ? 'azul' : 'verde';
    const a = c.avatar || letra(c), b = $('ava'); if (b.dataset.a === a) return; b.dataset.a = a;
    if (FOTO.test(a)) { const i = document.createElement('img'); i.alt = ''; i.src = a; b.replaceChildren(i) } else b.textContent = [...a].slice(0, 4).join('');
  };
  const fundo = () => { const f = MD.lista('fundo')[0], e = $('fdo'); e.hidden = !(f && FOTO.test(f.img)); if (e.hidden) return; const v = `color-mix(in srgb,var(--bg) ${Math.min(95, Math.max(40, +f.veu || 75))}%,transparent)`; e.style.backgroundImage = `linear-gradient(${v},${v}),url("${f.img}")` };
  MD.cara(MD.lista('config')[0] || {}); MD.db.collection('fundo').onSnapshot(fundo);
  document.body.insertAdjacentHTML('beforeend', `
  <dialog id="dl7" data-fecha aria-labelledby="t-je"><div class="cab"><h2 id="t-je">Do seu jeito</h2>${X}</div><div class="p"><label>Nome<input id="p-n" maxlength="30"></label>
    <b>Avatar</b><div id="avs"></div><button id="p-f">Usar uma foto</button><input id="p-a" type="file" accept="image/*" hidden>
    <b>Cor</b><div id="cores"></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label>Minha cor<input id="p-c1" type="color"></label><label>Cor de destaque<input id="p-c2" type="color"></label></div>
    <b>Fundo</b><button id="p-g">Colocar uma foto de fundo</button><input id="p-b" type="file" accept="image/*" hidden><div id="p-vb" class="p" style="margin:0" hidden><label>Mais foto ou mais cor<input id="p-v" type="range" min="40" max="95" step="5"></label><button id="p-x">Tirar a foto de fundo</button></div>
    <label>Aparência<select id="p-m"><option value="">Igual ao celular</option><option value="light">Clara</option><option value="dark">Escura</option></select></label>
    <label>Abrir o app em<select id="p-i"><option value="hoje">Hoje</option><option value="caixa">Caixa</option><option value="ano">Ano</option><option value="dividas">Dívidas</option><option value="metas">Metas</option></select></label>
    <p id="p-e" role="status"></p><button class="s" id="p-ok">Pronto</button></div></dialog>`);
  const conf = () => MD.lista('config')[0] || {}, muda = o => MD.vazio() || MD.db.doc('config/main').update(o).then(pinta);
  const pinta = () => { const c = conf(), t = document.documentElement.dataset.tema; $('p-c1').value = HEX.test(c.cor || '') ? c.cor : '#8df2ab'; $('p-c2').value = HEX.test(c.cor2 || '') ? c.cor2 : '#149a52';
    $('cores').innerHTML = Object.entries(TEMAS).map(([k, v]) => `<button data-t="${k}" aria-label="${v[0]}" aria-pressed="${k === t}" style="background:${typeof v[1] === 'string' ? v[1] : ok(.78, Math.max(v[2] * 1.1, .01), v[1])}"></button>`).join('');
    $('avs').innerHTML = ['', '👑', '😎', '🔥', '🦋', '🌵', '🐱', '🐶', '👽', '🎮', '📷', '💎'].map(a => `<button data-a="${a}" aria-label="${a || 'Primeira letra do nome'}" aria-pressed="${a === (c.avatar || '')}">${a || '<b></b>'}</button>`).join(''); $('avs').querySelector('b').textContent = letra(c) };
  $('marca').onclick = () => { if (MD.vazio()) return; $('p-n').value = conf().nome || ''; $('p-m').value = localStorage.getItem('md.modo') || ''; $('p-i').value = localStorage.getItem('md.inicio') || 'hoje'; $('p-e').textContent = MD.esp() ? 'Nome, avatar e cor valem pra todo mundo desta conta.' : ''; pinta(); $('dl7').showModal() };
  $('p-ok').onclick = () => $('dl7').close();
  $('p-c1').onchange = e => muda({ tema: 'livre', cor: e.target.value }); $('p-c2').onchange = e => muda({ cor2: e.target.value });
  $('p-g').onclick = () => $('p-b').click();
  const fd = () => { const f = MD.lista('fundo')[0]; $('p-vb').hidden = !f; $('p-g').textContent = f ? 'Trocar a foto de fundo' : 'Colocar uma foto de fundo'; if (f) { $('p-v').value = f.veu || 75; pv() } }, pv = () => $('p-v').style.setProperty('--p', ($('p-v').value - 40) / 55 * 100 + '%');
  $('marca').addEventListener('click', fd);
  $('p-v').oninput = e => { pv(); const f = MD.lista('fundo')[0], v = `color-mix(in srgb,var(--bg) ${e.target.value}%,transparent)`; if (f && FOTO.test(f.img)) $('fdo').style.backgroundImage = `linear-gradient(${v},${v}),url("${f.img}")` };
  $('p-v').onchange = e => MD.db.doc('fundo/main').update({ veu: +e.target.value });
  $('p-x').onclick = async () => { await MD.db.doc('fundo/main').delete(); fd() };
  // Reduz a foto antes de guardar
  const reduz = async (f, corte, lado, q) => { const u = URL.createObjectURL(f); try { const i = new Image(); i.src = u; await i.decode(); const w = i.naturalWidth, h = i.naturalHeight, l = Math.min(w, h), k = corte ? 1 : Math.min(1, lado / Math.max(w, h)), c = document.createElement('canvas'); c.width = corte ? lado : Math.round(w * k); c.height = corte ? lado : Math.round(h * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); corte ? x.drawImage(i, (w - l) / 2, (h - l) / 2, l, l, 0, 0, lado, lado) : x.drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q) } finally { URL.revokeObjectURL(u) } };
  const recebe = (id, faz, bom) => $(id).onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { await faz(f); $('p-e').textContent = bom } catch { $('p-e').textContent = 'Não consegui usar essa imagem. Tenta uma JPG ou PNG.' } };
  recebe('p-b', async f => { let i = await reduz(f, false, 1100, .7); if (i.length > 4e5) i = await reduz(f, false, 900, .5); await MD.db.doc('fundo/main').set({ img: i, veu: 75 }); fd() }, 'Fundo trocado!');
  $('p-n').onchange = e => e.target.value.trim() && muda({ nome: e.target.value.trim() });
  $('cores').onclick = e => { const b = e.target.closest('button'); if (b) muda({ tema: b.dataset.t, cor2: '' }) };
  $('avs').onclick = e => { const b = e.target.closest('button'); if (b) muda({ avatar: b.dataset.a }) };
  $('p-m').onchange = e => { localStorage.setItem('md.modo', e.target.value); modo(e.target.value) };
  $('p-i').onchange = e => localStorage.setItem('md.inicio', e.target.value);
  $('p-f').onclick = () => $('p-a').click();
  recebe('p-a', async f => muda({ avatar: await reduz(f, true, 160, .82) }), 'Foto trocada!');

  const erro = e => /invalid login/i.test(e.message) ? 'E-mail ou senha não conferem.' : /not confirmed/i.test(e.message) ? 'Falta confirmar o e-mail. Olha sua caixa de entrada.' : /already registered/i.test(e.message) ? 'Essa conta já existe. Toca em Entrar.' : /signups? not allowed/i.test(e.message) ? 'Criação de conta está desligada no Supabase.' : /fetch/i.test(e.message) ? 'Sem conexão com o banco.' : e.message;
  const vai = async f => { $('l-m').textContent = 'Conectando…'; try { const j = await f($('l-e').value.trim(), $('l-s').value); if (!j.access_token) { $('l-m').textContent = 'Conta criada. Confirma no e-mail e depois toca em Entrar.'; return } location.reload() } catch (e) { $('l-m').textContent = erro(e) } };
  $('lf').onsubmit = e => { e.preventDefault(); vai(MD.entrar) };
  $('l-c').onclick = () => $('lf').reportValidity() && vai(MD.criar);
  $('dl1').addEventListener('cancel', e => e.preventDefault());

  const cf = () => MD.lista('config')[0] || {}, mostra = id => $(id).open || $(id).showModal();
  const abre = () => { $('a-em').textContent = MD.email(); $('a-voz').value = cf().voz || 'ela'; $('a-exn').value = cf().extraNome || ''; if (A) { $('a-and').hidden = false; $('a-h').value = A.lembrete(); } mostra('dl2') };
  const abreSinc = () => { pintaE(); mostraD(); mostra('dl11') };
  [['a-voz', 'voz'], ['a-exn', 'extraNome']].forEach(([i, k]) => $(i).onchange = e => MD.vazio() || MD.db.doc('config/main').update({ [k]: e.target.value.trim() }));
  $('eng').onclick = () => { $('a-im').textContent = ''; abre() }; $('sinc').onclick = () => { $('a-dica').textContent = ''; abreSinc() };
  $('a-eu').onclick = () => { $('dl2').close(); $('marca').click() }; $('a-sy').onclick = () => { $('dl2').close(); $('sinc').click() };
  // O app confere a nuvem a cada 20 segundos: só mostra que está sincronizando quando demora ou quando a pessoa pediu.
  let quando = 0, tE = 0; const preso = () => MD.cofre?.estado() === 'trancado';
  const pintaE = () => {
    const t = MD.estado(), s = t === 'Sincronizado' ? 'ok' : /^(Sincronizando|Aguardando)$/.test(t) ? 'indo' : 'alerta';
    $('sinc').dataset.s = $('s-est').dataset.s = s; $('a-st').textContent = s === 'ok' ? 'Tudo sincronizado' : s === 'indo' ? 'Sincronizando…' : t + '.';
    $('s-qd').textContent = quando ? 'Última vez às ' + new Date(quando).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '';
    $('sinc').setAttribute('aria-label', 'Sincronização: ' + $('a-st').textContent); $('s-ja').textContent = !MD.logada() ? 'Entrar de novo' : preso() ? 'Abrir o cofre' : 'Sincronizar agora';
  };
  MD.ouve(t => { clearTimeout(tE); if (t === 'Sincronizado') quando = Date.now(); if (t === 'Sincronizando') tE = setTimeout(pintaE, 700); else pintaE() });
  if (MD.estado() === 'Sincronizado') quando = Date.now();
  $('s-ja').onclick = async () => { if (!MD.logada()) { $('dl11').close(); return mostra('dl1') } if (preso()) { $('dl11').close(); return $('a-c').click() } const b = $('s-ja'); b.disabled = true; $('a-dica').textContent = ''; try { const s = MD.sync(); pintaE(); await s; if (!MD.esp() && MD.tem('banco/main')) await confere(true) } finally { b.disabled = false; pintaE() } };
  $('a-i').onclick = () => $('a-f').click();
  // Importar: mostra o que vai mudar antes de gravar.
  document.body.insertAdjacentHTML('beforeend', '<dialog id="dl8"><h2>Importar dados</h2><p id="q-d" style="font-weight:600"></p><p id="q-t" style="margin-top:8px"></p><p id="q-r" class="hot" style="margin-top:8px"></p><div class="p"><button class="s" id="q-n">Só pôr o que falta</button><button id="q-s">Trocar também o que está diferente</button><button id="q-c">Cancelar</button></div></dialog>');
  const quantos = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  let texto = '';
  const importa = async trocar => { try { const n = MD.importar(texto, { trocar, misturar: true }); $('dl8').close(); abre(); $('a-im').textContent = quantos(n, 'item importado', 'itens importados') + '. Enviando…'; await MD.sync(); location.reload() } catch (x) { $('q-r').textContent = x.message + '.' } };
  $('a-f').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      texto = await f.text(); const r = MD.le(texto), onde = MD.esp() ? `conta conjunta ${MD.esp().nome}` : 'sua conta particular';
      $('q-d').textContent = `Vai entrar na ${onde}.`;
      $('q-t').textContent = `${quantos(r.novos.length, 'item novo', 'itens novos')}, contando os que você apagou aqui. ${quantos(r.outros.length, 'item está diferente', 'itens estão diferentes')} do que você tem.` + (r.ruins.length ? ` ${quantos(r.ruins.length, 'item incompleto fica', 'itens incompletos ficam')} de fora.` : '');
      $('q-r').textContent = r.mistura ? (MD.esp() ? 'Cuidado: esse arquivo é de uma conta particular. Quem está na conjunta vai ver tudo.' : 'Cuidado: esse arquivo é de uma conta conjunta.') : '';
      $('q-n').hidden = !r.novos.length; $('q-s').hidden = !r.outros.length; if (!r.novos.length && !r.outros.length) $('q-t').textContent = 'Você já tem tudo que está nesse arquivo.';
      $('dl8').showModal();
    } catch (x) { $('a-im').textContent = x instanceof SyntaxError ? 'Não consegui ler esse arquivo.' : x.message }
  };
  $('q-n').onclick = () => importa(false); $('q-s').onclick = () => importa(true); $('q-c').onclick = () => $('dl8').close();

  // O mesmo campo mudou em dois aparelhos: a pessoa escolhe.
  $('pia').insertAdjacentHTML('afterend', '<div class="card" id="cfl" hidden><b>Mudou em dois aparelhos</b><p>Qual fica?</p><div id="cfll"></div></div>');
  const CAMPO = { salario: 'Salário', reserva: 'Guardado hoje', avulsos: 'Lanche, mercado e Pix', cartao: 'Outras compras no cartão', ubers: 'Ubers por semana', uberValor: 'Valor do Uber', ensaios: 'Renda extra por mês', extraValor: 'Valor da renda extra', extraNome: 'Nome da renda extra', nome: 'Nome', voz: 'Como o app fala', tema: 'Cor', cor: 'Minha cor', cor2: 'Cor de destaque', avatar: 'Avatar', img: 'Foto de fundo', veu: 'Força do fundo', valor: 'Valor', fecha: 'Dia em que fecha', vence: 'Dia em que vence', dia: 'Dia da cobrança', cart: 'Cartão da conta', fim: 'Último mês', ini: 'Primeiro mês', mes: 'Mês', data: 'Data', desc: 'Descrição', cat: 'Categoria' };
  const mostraV = (k, v) => v == null || v === '' ? 'vazio' : k === 'cart' ? MD.nomeCartao(v) : /^data:/.test(v) ? 'foto' : typeof v === 'number' && !/^(ubers|ensaios|veu|fecha|vence|dia)$/.test(k) ? R(v) : String(v).slice(0, 40);
  const conflitos = () => { const l = MD.conflitos(); $('cfl').hidden = !l.length; $('cfll').replaceChildren(...l.map(c => {
    const d = document.createElement('div'), p = document.createElement('p'), g = document.createElement('div'); d.className = 'ach'; p.textContent = (c.p === 'config/main' || !c.nome ? '' : c.nome + ': ') + (CAMPO[c.k] || c.k);
    [['Deste aparelho', c.aqui, true], ['Do outro', c.la, false]].forEach(([t, v, daqui]) => { const b = document.createElement('button'); b.textContent = `${t}: ${mostraV(c.k, v)}`; b.onclick = () => { MD.escolhe(c.p, c.k, daqui); conflitos() }; g.append(b) });
    d.append(p, g); return d })) };
  addEventListener('conflitos', conflitos); setTimeout(conflitos);
  $('a-x').onclick = () => { if (A) return A.exportar(MD.exportar()); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([MD.exportar()], { type: 'application/json' })); a.download = `moneya-${MD.esp() ? 'conjunta' : 'particular'}-${loc(Date.now())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) };
  $('a-s').onclick = e => { const b = $('a-s').lastElementChild; if (b.dataset.ok) return MD.sair(); b.dataset.ok = 1; b.textContent = MD.pendentes() ? 'Tem gasto não enviado. Sair mesmo?' : 'Sair mesmo?'; setTimeout(() => { delete b.dataset.ok; b.textContent = 'Sair da conta' }, 4000) };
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
      const o = await MD.banco({ desde: MD.lista('banco')[0].desde }); vindos = o.gastos; const n = achados();
      if (mostra) $('a-dica').textContent = (n ? n + ' gasto' + (n > 1 ? 's' : '') + ' pra confirmar na tela Hoje.' : 'Nada novo. O banco atualiza uma vez por dia.') + (o.parcial ? ' Tinha gasto demais pra trazer tudo, então confere no app do banco se falta algum.' : '') + (o.falhas.length ? ' Uma conexão não respondeu, pode precisar autorizar de novo no Pluggy.' : '');
    } catch (e) { if (mostra) $('a-dica').textContent = /fetch/i.test(e.message) ? 'Sem conexão, ou a função banco ainda não existe no Supabase.' : e.message } finally { buscando = false }
  };
  $('a-b').onclick = () => { $('dl11').close(); $('b-m').textContent = ''; $('dl3').showModal() };
  const mostraD = () => { const tem = MD.tem('banco/main'); $('a-d').hidden = !tem; $('a-b').hidden = tem; $('s-bk').hidden = !!MD.esp() };
  $('a-d').onclick = async e => { const b = $('a-d').lastElementChild; if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Desconectar mesmo?'; setTimeout(() => { delete b.dataset.ok; b.textContent = 'Desconectar bancos' }, 4000); return } try { await MD.banco({ acao: 'desligar' }); await MD.db.doc('banco/main').delete(); vindos = []; achados(); mostraD(); $('a-dica').textContent = 'Bancos desconectados. Os gastos já lançados continuam.' } catch (x) { $('a-dica').textContent = x.message } };
  $('b-f').onclick = () => $('dl3').close();
  $('bf').onsubmit = async e => { e.preventDefault(); $('b-m').textContent = 'Conferindo com o Pluggy…'; try { const o = await MD.banco({ acao: 'conectar', clientId: $('b-i').value, clientSecret: $('b-s').value, itens: $('b-t').value }); await MD.db.doc('banco/main').set({ desde: loc(Date.now()) }); e.target.reset(); $('b-m').textContent = `Conectado a ${o.bancos} banco${o.bancos > 1 ? 's' : ''}! Os gastos de hoje em diante vão aparecer na tela Hoje.`; confere(false) } catch (x) { $('b-m').textContent = /fetch/i.test(x.message) ? 'Sem conexão, ou a função banco ainda não existe no Supabase.' : x.message + '.' } };
  let vez = 0; const auto = () => { if (!MD.esp() && MD.logada() && MD.tem('banco/main') && Date.now() - vez > 36e5) { vez = Date.now(); confere(false) } };
  addEventListener('focus', auto); document.addEventListener('visibilitychange', () => document.hidden || auto()); setTimeout(auto, 2500);

  // Primeira vez: cada pessoa monta o próprio app.
  document.body.insertAdjacentHTML('beforeend', `
  <dialog id="dl4"><form id="cf" novalidate>
    <div data-p><h2>Bora começar</h2><label>Como te chamo?<input id="n-nome" maxlength="20" autocomplete="given-name"></label><label>Como o app fala com você?<select id="n-voz"><option value="leve">Leve e engraçado</option><option value="ela">Diva debochada 💅</option></select></label></div>
    <div data-p hidden><h2>O que entra?</h2><label>Quanto cai na conta por mês (R$)<input id="n-sal" inputmode="decimal"></label><label>Quanto você tem guardado<input id="n-res" inputmode="decimal" placeholder="0"></label><label>Tem renda extra? De quê<input id="n-exn" maxlength="24" placeholder="Pode deixar vazio"></label><label>Quanto ganha por vez<input id="n-exv" inputmode="decimal" placeholder="0"></label></div>
    <div data-p hidden><h2>Contas de todo mês</h2><p>Aluguel, luz, internet, telefone…</p><div id="n-c"></div><button type="button" data-mais="c">Mais uma conta</button></div>
    <div data-p hidden><h2>Parcelas e empréstimos</h2><p>Valor por mês e o último mês. Não sabe quando acaba? Deixa sem data.</p><div id="n-p"></div><button type="button" data-mais="p">Mais uma parcela</button></div>
    <div data-p hidden><h2>Seu dia a dia</h2><p id="n-sobra"></p><label>Quanto pode gastar por semana com lanche, mercado e Pix<input id="n-sem" inputmode="decimal"></label><label>Quantos Ubers por semana<input id="n-ub" type="number" min="0" max="30" value="0"></label><label>Quanto custa cada um<input id="n-ubv" inputmode="decimal" value="15"></label></div>
    <p id="n-m" role="status" class="hot"></p><button class="s" id="n-ok">Continuar</button><button type="button" id="n-v" hidden>Voltar</button><button type="button" id="n-i">Já tenho um arquivo pra importar</button></form></dialog>`);
  document.head.insertAdjacentHTML('beforeend', '<style>#dl4 [data-p]:not([hidden]){display:grid;gap:12px}#dl4 .li{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:8px;margin-bottom:10px}#dl4 .li [type=month]{grid-column:1/-1}</style>');
  const num = s => { s = String(s).replace(/[^\d,.]/g, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); return parseFloat(s) || 0 };
  const comeca = () => {
    if (MD.esp()) { $('n-nome').value = MD.esp().nome; $('n-nome').parentElement.firstChild.textContent = 'Nome desta conta'; $('n-sal').parentElement.firstChild.textContent = 'Quanto vocês põem nela por mês (R$)'; $('n-res').parentElement.firstChild.textContent = 'Quanto já tem guardado nela' }
    const ps = [...document.querySelectorAll('#dl4 [data-p]')]; let p = 0;
    const linha = t => $('n-' + t).insertAdjacentHTML('beforeend', `<div class="li"><input aria-label="Nome" placeholder="${t === 'c' ? 'Internet' : 'Geladeira'}" maxlength="50"><input aria-label="Valor" inputmode="decimal" placeholder="R$">${t === 'p' ? '<input type="month" aria-label="Último mês">' : ''}</div>`);
    const linhas = t => [...$('n-' + t).children].map(d => [...d.querySelectorAll('input')].map(i => i.value.trim())).filter(l => l[0] && num(l[1]) > 0);
    const soma = t => linhas(t).reduce((a, l) => a + num(l[1]), 0);
    linha('c'); linha('c'); linha('p');
    const mostra = () => { ps.forEach((d, i) => d.hidden = i !== p); $('n-v').hidden = !p; $('n-i').hidden = !!p; $('n-ok').textContent = p === 4 ? 'Pronto' : 'Continuar'; $('n-m').textContent = '';
      if (p === 4) { const l = num($('n-sal').value) - soma('c') - soma('p'), s = Math.max(0, Math.round(l * .6 / 4.33 / 5) * 5); $('n-sobra').textContent = l > 0 ? `Depois das contas, ficam ${R(l)} por mês. Eu começaria com ${R(s)} por semana e guardaria o resto.` : `As contas já passam do que entra em ${R(-l)}. Começa com um valor bem baixo.`; if (!$('n-sem').value) $('n-sem').value = s } };
    document.querySelectorAll('#dl4 [data-mais]').forEach(b => b.onclick = () => linha(b.dataset.mais));
    $('n-v').onclick = () => { p--; mostra() }; $('n-i').onclick = () => { $('dl4').close(); abre(); $('a-f').click() };
    $('dl4').addEventListener('cancel', e => e.preventDefault());
    $('cf').onsubmit = async e => {
      e.preventDefault(); if (p === 0 && !$('n-nome').value.trim()) return $('n-m').textContent = 'Me diz seu nome.'; if (p === 1 && !num($('n-sal').value)) return $('n-m').textContent = 'Preciso saber quanto entra por mês.';
      if (p < 4) { p++; return mostra() }
      const k = Date.now().toString(36), w = MD.db;
      const mesHoje = loc(Date.now()).slice(0, 7); await w.doc('saldos/' + mesHoje).set({ valor: num($('n-res').value) });
      for (const [i, l] of linhas('c').entries()) await w.doc(`itens/c${k}${i}`).set({ nome: l[0], tipo: 'c', valor: num(l[1]) });
      for (const [i, l] of linhas('p').entries()) await w.doc(`itens/p${k}${i}`).set({ nome: l[0], tipo: 'p', valor: num(l[1]), ...(l[2] ? { fim: l[2] } : {}) });
      await w.doc('config/main').set({ nome: $('n-nome').value.trim(), voz: $('n-voz').value, salario: num($('n-sal').value), reserva: num($('n-res').value), avulsos: Math.round(num($('n-sem').value) * 4.33), cartao: 0, ubers: Math.min(30, +$('n-ub').value || 0), uberValor: num($('n-ubv').value), ensaios: 0, extraNome: $('n-exn').value.trim(), extraValor: num($('n-exv').value) });
      $('dl4').close();
    };
    mostra(); $('dl4').showModal();
  };

  const pb = MD.problema();
  if (pb) { $('l-m').textContent = pb; $('dl1').showModal() } else if (!MD.logada()) $('dl1').showModal();
  else MD.sync().then(async () => { if (MD.cofre.estado() === 'trancado') return; if (MD.esp() && MD.veio()) { try { const g = await MD.grupo(); if (g?.id !== MD.esp().id) { MD.esquece(MD.esp().id); return MD.trocar(g) } window.dispatchEvent(new Event('membros')) } catch {} }
    await MD.migra(); if (!MD.vazio()) return; if (MD.veio()) comeca(); else { abreSinc(); $('a-dica').textContent = 'Não consegui buscar seus dados. Confere a internet.' } });
  if (!A && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
