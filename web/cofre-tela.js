// Telas do cofre: ligar, abrir em outro aparelho e trocar a senha.
(() => {
  const $ = i => document.getElementById(i);
  document.head.insertAdjacentHTML('beforeend', '<style>#dl9 [hidden]{display:none}</style>');
  document.body.insertAdjacentHTML('beforeend', `
  <dialog id="dl9"><h2 id="o-t"></h2>
    <form id="o1"><p>Seus dados são embaralhados antes de sair daqui. Na nuvem, só abre com a sua senha do cofre.</p>
      <p id="o-av"><b>Antes:</b> atualize o MoneYA em todos os seus aparelhos e guarde uma cópia. A versão antiga não abre o cofre.</p><button type="button" id="o-x">Exportar cópia</button>
      <label>Senha do cofre, diferente da senha da conta<input id="o-s" type="password" autocomplete="new-password" minlength="12" required></label><label>Repete a senha<input id="o-s2" type="password" autocomplete="new-password" required></label>
      <p>Use 12 letras ou mais. Uma frase funciona bem.</p><button class="s">Continuar</button></form>
    <form id="o2" hidden><p>Anote este código reserva fora do celular. Ele abre o cofre se você esquecer a senha.</p><p id="o-c" class="n" style="white-space:normal;overflow-wrap:anywhere;font-size:20px;font-weight:800;text-align:center;user-select:all"></p>
      <p><b>Se perder a senha, o código e todos os aparelhos já abertos, ninguém recupera os dados.</b></p>
      <label>Escreve aqui os 4 últimos caracteres do código<input id="o-f" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="4" required></label><button class="s" id="o-ok"></button></form>
    <p id="o-m" role="status" style="margin-top:12px"></p><button id="o-n" style="width:100%;margin-top:8px">Agora não</button></dialog>
  <dialog id="dl10"><h2>Abrir o cofre</h2><p>Seus dados estão protegidos. Digite a senha do cofre ou o código reserva.</p>
    <form id="u1"><label>Senha do cofre ou código reserva<input id="u-s" type="password" autocomplete="off" required></label><button class="s">Abrir</button><button type="button" id="u-n">Agora não</button><p id="u-m" role="status"></p></form></dialog>`);
  $('a-x').insertAdjacentHTML('beforebegin', '<button id="a-c"></button>');
  // No app Android: pede a digital ou a senha do celular pra abrir.
  const A = window.Android;
  if (A?.trava) {
    $('a-and').insertAdjacentHTML('beforeend', '<label>Pedir a digital ou a senha do celular ao abrir<select id="a-tr"><option value="nao">Não</option><option value="sim">Sim</option></select></label>');
    $('eng').addEventListener('click', () => { const t = A.trava(); $('a-tr').value = t === 'sim' ? 'sim' : 'nao'; $('a-tr').disabled = t === 'sem'; $('a-tr').title = t === 'sem' ? 'Primeiro ligue o bloqueio de tela do celular' : '' });
    $('a-tr').onchange = e => A.definirTrava(e.target.value === 'sim');
  }
  const botao = () => { const e = MD.cofre.estado(); $('a-c').hidden = !!MD.esp() || MD.vazio() && e !== 'trancado'; $('a-c').textContent = e === 'nao' ? 'Ligar o cofre 🔒' : e === 'aberto' ? 'Cofre ligado 🔒 Trocar a senha' : 'Abrir o cofre 🔒' };
  const erro = e => /fetch/i.test(e.message) ? 'Sem conexão. Tenta de novo.' : e.message + (/[.!]$/.test(e.message) ? '' : '.');
  let pronto = null, ocupado = false, dispensou = false;
  // Uma ação por vez, com aviso do que está acontecendo.
  const faz = async (onde, aviso, f) => { if (ocupado) return; ocupado = true; $(onde).textContent = aviso; try { await f() } catch (e) { $(onde).textContent = erro(e) } finally { ocupado = false; botao() } };
  const limpa = () => { pronto = null; $('o1').reset(); $('o2').reset(); $('o-c').textContent = '' };
  const pedeSenha = () => { $('u-m').textContent = ''; $('u1').reset(); $('dl2').close(); $('dl10').open || $('dl10').showModal() };
  const novaSenha = () => { const tem = MD.cofre.estado() === 'aberto'; limpa(); $('o1').hidden = false; $('o2').hidden = true; $('o-t').textContent = tem ? 'Trocar a senha do cofre' : 'Ligar o cofre'; $('o-av').hidden = $('o-x').hidden = tem; $('o-ok').textContent = tem ? 'Trocar a senha' : 'Ligar o cofre'; $('o-m').textContent = ''; $('o-n').textContent = 'Agora não'; $('dl2').close(); $('dl9').showModal() };
  $('a-c').onclick = () => MD.cofre.estado() === 'trancado' ? pedeSenha() : novaSenha();
  $('eng').addEventListener('click', botao); $('o-x').onclick = () => $('a-x').click();
  $('o-n').onclick = () => ocupado || $('dl9').close(); $('dl9').addEventListener('cancel', e => ocupado && e.preventDefault()); $('dl9').addEventListener('close', limpa);
  $('o1').onsubmit = e => { e.preventDefault(); const s = $('o-s').value;
    if (s.trim().length < 12) return $('o-m').textContent = 'Usa pelo menos 12 caracteres.'; if (s !== $('o-s2').value) return $('o-m').textContent = 'As duas senhas não estão iguais.';
    faz('o-m', 'Preparando…', async () => { pronto = await MD.cofre.prepara(s); $('o-c').textContent = pronto.codigo; $('o1').hidden = true; $('o2').hidden = false; $('o-m').textContent = '' }) };
  $('o2').onsubmit = e => { e.preventDefault(); if (!pronto) return; if ($('o-f').value.trim().toUpperCase() !== pronto.codigo.slice(-4)) return $('o-m').textContent = 'Não bateu. Confere o código que você anotou.';
    const troca = MD.cofre.estado() === 'aberto';
    faz('o-m', troca ? 'Trocando…' : 'Protegendo seus dados…', async () => { await (troca ? MD.cofre.troca(pronto) : MD.cofre.liga(pronto)); const n = MD.pendentes(); limpa(); $('o2').hidden = true; $('o-n').textContent = 'Fechar'; $('o-m').textContent = troca ? 'Senha trocada. O código antigo não vale mais.' : n ? 'Cofre ligado. Ainda estou enviando os dados protegidos, pode deixar o app aberto.' : 'Pronto! Seus dados na nuvem estão no cofre. 🔒' }) };
  $('u-n').onclick = () => { dispensou = true; $('dl10').close() };
  $('dl10').addEventListener('cancel', () => dispensou = true);
  $('u1').onsubmit = e => { e.preventDefault(); faz('u-m', 'Abrindo…', async () => { if (await MD.cofre.abre($('u-s').value)) return location.reload(); $('u-m').textContent = 'Não abriu. Confere a senha ou o código.' }) };
  const trancado = () => { if (MD.cofre.estado() === 'trancado' && !dispensou && !document.querySelector('dialog[open]')) pedeSenha() };
  addEventListener('cofre', trancado); setTimeout(trancado); botao();
})();
