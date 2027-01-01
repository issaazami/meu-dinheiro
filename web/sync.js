// Guarda tudo no aparelho e sincroniza com o Supabase. Funciona sem internet.
(() => {
  const G = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } };
  let saindo = false; // depois de sair, uma sincronização no meio do caminho não pode gravar os dados de volta
  const S = (k, v) => saindo || localStorage.setItem(k, JSON.stringify(v));
  const INI = '1970-01-01T00:00:00Z', C = window.MD_CFG || {}, url = (C.url || '').trim().replace(/\/+$/, ''), key = (C.key || '').trim();
  let ses = G('md.ses', null);
  // Tudo fica separado por pessoa e, dentro dela, por conta. Um login nunca enxerga os dados de outro.
  const dono = ses?.uid || '', U = 'md.u.' + dono + '.', VAZIO = () => ({ docs: {}, out: {}, ver: {}, conf: {}, cur: INI });
  const minhas = () => Object.keys(localStorage).filter(k => k.startsWith(U) && /\.(p|g\.[\w-]+)$/.test(k));
  // Versões antigas guardavam sem separar por pessoa. Leva pro lugar novo sem perder o que está pendente.
  if (dono) {
    for (const k of ['esp', 'membros']) { const v = localStorage.getItem('md.' + k); if (v) { localStorage.setItem(U + k, v); localStorage.removeItem('md.' + k) } }
    const velhas = new Set(Object.keys(localStorage).map(k => /^(md\.(?:g\.[\w-]+\.)?)(?:docs|out|cur)$/.exec(k)?.[1]).filter(Boolean));
    for (const v of velhas) {
      const nova = U + (v === 'md.' ? 'p' : v.slice(3, -1)), st = G(nova, null) || VAZIO(), docs = G(v + 'docs', {}), out = G(v + 'out', {});
      for (const p in docs) if (!(p in st.docs) && !st.ver[p]) st.docs[p] = docs[p];
      for (const p in out) if (!st.out[p]) { st.out[p] = { n: 'v', b: null, velho: 1 }; if (p in docs) st.docs[p] = docs[p]; else delete st.docs[p] }
      st.cur = INI; ['docs', 'out', 'cur'].forEach(k => localStorage.removeItem(v + k)); S(nova, st);
    }
  }
  const esp = G(U + 'esp', null), K = U + (esp ? 'g.' + esp.id : 'p'), T = esp ? 'docs_grupo' : 'docs', DONO = esp ? 'grupo_id' : 'user_id'; // particular ou conjunta
  // docs: os dados. out: o que falta enviar, com a versão de antes da edição (b). ver: versão no servidor. conf: valores daqui que bateram com outro aparelho.
  let D, out, ver, conf, cur, rodando = null, outraVez = false, estado = 'Aguardando', veio = false;
  const le = () => { const s = { ...VAZIO(), ...G(K, {}) }; D = s.docs; out = s.out; ver = s.ver; conf = s.conf; cur = s.cur }; le();
  // Cofre (só na particular). U+'cofre': registro público com a chave embrulhada. U+'chave': a chave aberta, só neste aparelho.
  const COFRE = 'cofre/main', registro = () => esp ? null : G(U + 'cofre', null), chave = () => esp ? null : G(U + 'chave', null);
  const exigeChave = () => { if (registro() && !chave()) throw Object.assign(new Error('Cofre trancado'), { trancado: true }) };
  let fechados = 0; // linhas que a chave daqui não abriu
  const subs = new Set(), ouvintes = new Set();
  // Uma gravação só: ou salva tudo, ou nada muda.
  const grava = () => { try { S(K, { docs: D, out, ver, conf, cur }) } catch (e) { le(); throw Object.assign(new Error('Sem espaço no aparelho'), { cheio: true, causa: e }) } };
  const novo = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const ordem = v => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, ordem(v[k])])) : Array.isArray(v) ? v.map(ordem) : v;
  const igual = (a, b) => JSON.stringify(ordem(a)) === JSON.stringify(ordem(b));
  const trava = (nome, f) => navigator.locks ? navigator.locks.request(nome, f) : f();
  const diz = t => { estado = t; ouvintes.forEach(f => f(t)) };
  const chaveSecreta = () => { if (key.startsWith('sb_secret_')) return true; try { return JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role' } catch { return false } };
  const problema = () => !url || !key ? 'Falta preencher o arquivo config.js.' : !/^https:\/\//.test(url) ? 'O endereço no config.js precisa começar com https://' : chaveSecreta() ? 'Essa é a chave secreta. Troque pela chave pública no config.js.' : '';

  // Entrou outra pessoa: tira do aparelho quem não tem nada pendente. O pendente espera a dona voltar.
  const limpaOutros = () => {
    const ks = Object.keys(localStorage).filter(k => k.startsWith('md.u.') && !k.startsWith('md.u.' + ses.uid + '.')), de = k => k.split('.')[2];
    const espera = new Set(ks.filter(k => Object.keys(G(k, {})?.out || {}).length).map(de)); ks.filter(k => !espera.has(de(k))).forEach(k => localStorage.removeItem(k));
  };
  async function auth(caminho, corpo) {
    const r = await fetch(url + '/auth/v1/' + caminho, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.msg || j.error_description || j.message || 'Erro ' + r.status); e.status = r.status; throw e }
    if (j.access_token) { ses = { a: j.access_token, r: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000, uid: j.user?.id || ses?.uid, email: j.user?.email || ses?.email }; S('md.ses', ses); if (ses.uid !== dono) limpaOutros() }
    return j;
  }
  const vence = () => ses.exp - Date.now() < 60000;
  const rele = () => { const s = G('md.ses', null); if (s?.uid === dono) ses = s };
  async function token() {
    if (vence()) await trava('md-ses', async () => {
      rele(); if (!vence() || ses.vencida) return; // outra aba já renovou
      const usado = ses.r;
      try { await auth('token?grant_type=refresh_token', { refresh_token: usado }) }
      catch (e) {
        rele(); if (ses.r !== usado && !vence()) return;
        if (e.status >= 400 && e.status < 500 && e.status !== 429) { ses.vencida = true; S('md.ses', ses) }
        throw e;
      }
    });
    return ses.a;
  }
  async function rest(q, o = {}) {
    const t = await token(), r = await fetch(url + '/rest/v1/' + q, { ...o, headers: { apikey: key, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', ...o.headers } });
    if (!r.ok) throw Object.assign(new Error('Banco respondeu ' + r.status), { status: r.status });
    const x = await r.text(); return x ? JSON.parse(x) : null;
  }
  const avisa = ps => { const l = [...ps]; subs.forEach(s => { if (l.some(s.bate)) try { s.manda() } catch (e) { console.error(e) } }); window.dispatchEvent(new Event('conflitos')) };

  // Recebe uma linha do servidor e junta com o que foi mudado aqui. Devolve true se algo mudou na tela.
  function junta(x) {
    const p = x.path, o = out[p], R = x.apagado ? undefined : x.data, L = D[p];
    if (ver[p] === x.updated_at) return false;
    ver[p] = x.updated_at;
    if (!o) { if (igual(L, R)) return false; if (R === undefined) { delete D[p]; delete conf[p] } else D[p] = R; return true }
    if (L === undefined) { if (R === undefined) delete out[p]; return false } // apagar vence editar
    if (R === undefined) { if (o.b || o.velho) { delete out[p]; delete D[p]; delete conf[p]; return true } return false }
    const B = o.b || {}, m = {};
    for (const k of new Set([...Object.keys(R), ...Object.keys(L)])) {
      const l = L[k], r = R[k];
      let v = l;
      if (!igual(l, r)) { if (!igual(l, B[k]) && !igual(r, B[k])) { (conf[p] ??= {})[k] = l ?? null; v = r } else if (igual(l, B[k])) v = r }
      if (v !== undefined) m[k] = v;
    }
    if (igual(m, R)) delete out[p]; else out[p] = { n: novo(), b: R };
    D[p] = m; return !igual(m, L);
  }
  async function recebe() {
    exigeChave();
    const desde = cur === INI ? INI : new Date(Date.parse(cur) - 120000).toISOString(), mud = new Set();
    for (let i = 0; ; i += 1000) {
      const l = await rest(`${T}?select=path,data,apagado,updated_at&updated_at=gt.${encodeURIComponent(desde)}&order=updated_at.asc,path.asc&limit=1000&offset=${i}`);
      if (!esp) {
        let reg = l.find(x => x.path === COFRE)?.data;
        if (!reg && !registro() && l.some(x => Cofre.fechado(x.data))) reg = (await rest(`${T}?select=path,data&path=eq.${encodeURIComponent(COFRE)}`))[0]?.data;
        if (reg) S(U + 'cofre', reg);
        exigeChave(); // sem a chave, não aplica nem envia nada
      }
      const k = chave(), claras = new Set();
      await Promise.all(l.map(async x => {
        if (x.apagado || !x.data || x.path === COFRE) return;
        if (!Cofre.fechado(x.data)) { if (k) claras.add(x.path); return }
        try { x.data = await Cofre.le(k, dono, x.path, x.data) } catch { x.ilegivel = true }
      }));
      le(); if (i === 0 && desde === INI) fechados = 0;
      for (const x of l) {
        if (x.updated_at > cur || cur === INI) cur = x.updated_at;
        if (x.path === COFRE) continue;
        if (x.ilegivel) { fechados++; continue }
        if (junta(x)) mud.add(x.path);
        // Ainda está aberta na nuvem: reenvia criptografada. É assim que os dados antigos entram no cofre, uma linha por vez.
        if (claras.has(x.path) && x.path in D && !out[x.path]) out[x.path] = { n: novo(), b: copia(x.data) };
      }
      grava(); if (l.length < 1000) break;
    }
    if (mud.size) avisa(mud);
  }
  // Só grava no servidor se ninguém mudou a linha desde a última leitura. Se mudou, fica pendente pra juntar na próxima volta.
  async function envia() {
    le(); exigeChave(); const k = chave();
    const quem = esp ? esp.id : dono, fila = Object.keys(out).map(p => ({ p, n: out[p].n, d: D[p] ?? null, v: ver[p] }));
    let erro = null;
    await Promise.all(fila.map(async f => { f.e = k && f.d !== null ? await Cofre.fecha(k, dono, f.p, f.d) : f.d })); // f.e é o que sai do aparelho
    const linha = f => ({ [DONO]: quem, path: f.p, data: f.e, apagado: f.d === null });
    const feito = (fs, l) => {
      le();
      for (const x of l || []) { const f = fs.find(f => f.p === x.path), o = out[x.path]; ver[x.path] = x.updated_at; if (o) { if (o.n === f.n) delete out[x.path]; else { o.b = f.d; delete o.velho } } }
      for (const f of fs) if (!f.v && !(l || []).some(x => x.path === f.p)) cur = INI; // existe lá e não sabíamos
      grava();
    };
    const tenta = async (fs, faz) => { try { feito(fs, await faz()) } catch (e) { if (!(e.status >= 400 && e.status < 500) || e.status === 401) throw e; erro = e; return false } return true };
    const insere = fs => rest(`${T}?on_conflict=${DONO},path&select=path,updated_at`, { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify(fs.map(linha)) });
    const novos = fila.filter(f => !f.v), velhos = fila.filter(f => f.v);
    for (let i = 0; i < novos.length; i += 200) { const g = novos.slice(i, i + 200); if (!await tenta(g, () => insere(g)) && g.length > 1) for (const f of g) await tenta([f], () => insere([f])) }
    for (let i = 0; i < velhos.length; i += 6) await Promise.all(velhos.slice(i, i + 6).map(f => tenta([f], () => rest(`${T}?${DONO}=eq.${quem}&path=eq.${encodeURIComponent(f.p)}&updated_at=eq.${encodeURIComponent(f.v)}&select=path,updated_at`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ data: f.e, apagado: f.d === null }) }))));
    if (erro) throw erro;
  }
  const rodada = () => trava('md-sync-' + K, async () => { for (let i = 0; i < 4; i++) { await recebe(); veio = true; if (!Object.keys(out).length) return; await envia(); if (!Object.keys(out).length) return } });
  const falhou = e => { const tem = Object.keys(out).length; return ses?.vencida ? 'Entre de novo' : e.trancado ? 'Falta abrir o cofre' : e.cheio ? 'Sem espaço no aparelho. Tira a foto de fundo e tenta de novo' : e.status ? `O servidor recusou (erro ${e.status})` + (tem ? '. O que falta enviar continua salvo aqui' : '') : tem ? 'Salvo no aparelho. Envio quando a internet voltar' : 'Sem conexão' };
  function sync() {
    if (!ses || ses.vencida || ses.uid !== dono || problema()) return Promise.resolve();
    if (rodando) { outraVez = true; return rodando }
    diz('Sincronizando');
    rodando = rodada().then(() => diz(Object.keys(out).length ? 'Ainda falta enviar. Tento de novo já já' : fechados ? 'Sincronizado, mas tem dado que este aparelho não conseguiu abrir' : 'Sincronizado')).catch(e => { diz(falhou(e)); if (e.trancado) window.dispatchEvent(new Event('cofre')) }).finally(() => { rodando = null; if (outraVez) { outraVez = false; sync() } });
    return rodando;
  }
  const marca = (p, v) => {
    if (esp && v && p.startsWith('lanc/') && !v.por) v.por = ses.uid;
    const b = D[p] ?? null; out[p] = { ...(out[p] || { b }), n: novo() };
    if (v === undefined) { delete D[p]; delete conf[p] } else { D[p] = v; for (const k in conf[p]) if (!igual(v[k], b?.[k])) delete conf[p][k] }
  };
  const poe = (p, v) => { le(); marca(p, v); grava(); avisa([p]); sync() };
  const copia = v => JSON.parse(JSON.stringify(v));
  const foto = p => ({ id: p.split('/').pop(), exists: p in D, data: () => p in D ? copia(D[p]) : undefined });
  const assina = (bate, faz, cb) => { const s = { bate, manda: () => cb(faz()) }; subs.add(s); queueMicrotask(s.manda); return () => subs.delete(s) };
  const db = {
    doc: p => ({
      get: async () => foto(p), onSnapshot: cb => assina(x => x === p, () => foto(p), cb),
      set: async v => poe(p, copia(v)), delete: async () => poe(p, undefined),
      update: async v => { le(); if (!(p in D)) throw new Error('não existe'); poe(p, { ...D[p], ...copia(v) }) }
    }),
    collection: c => {
      const dentro = p => p.startsWith(c + '/') && !p.slice(c.length + 1).includes('/');
      return { onSnapshot: cb => assina(dentro, () => ({ docs: Object.keys(D).filter(dentro).sort().map(foto) }), cb) };
    }
  };
  const pede = (q, o) => rest(`${T}?${q}`, o), travado = f => trava('md-sync-' + K, f);
  const cofre = {
    /** 'nao' (desligado), 'trancado' (falta a senha neste aparelho) ou 'aberto'. */
    estado: () => !registro() ? 'nao' : chave() ? 'aberto' : 'trancado',
    /** Prepara sem gravar nada: a pessoa anota o código antes de `liga`. */
    prepara: async senha => {
      if (esp) throw new Error('O cofre é só da conta particular');
      let ok = true; await rodada().catch(() => { ok = false });
      if (registro() && !chave()) throw new Error('O cofre já foi ligado em outro aparelho');
      if (!ok || Object.keys(out).length) throw new Error('Preciso sincronizar tudo antes. Confere a internet e tenta de novo');
      return Cofre.cria(senha, dono, chave() || undefined);
    },
    liga: async c => {
      await travado(async () => {
        const l = await pede('on_conflict=user_id,path&select=path', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify([{ user_id: dono, path: COFRE, data: c.reg, apagado: false }]) });
        le(); cur = INI; grava(); // relê tudo pra achar o que ainda está aberto na nuvem
        if (!l.length) return; // outro aparelho ligou antes: vale o cofre de lá
        S(U + 'cofre', c.reg); S(U + 'chave', c.chave);
      });
      await sync(); await sync(); if (chave() !== c.chave) throw new Error('O cofre já foi ligado em outro aparelho. Usa a senha de lá');
    },
    /** A chave dos dados continua a mesma, só muda quem a abre. */
    troca: async c => {
      if (!chave() || c.chave !== chave()) throw new Error('Abre o cofre primeiro');
      const l = await pede(`user_id=eq.${dono}&path=eq.${encodeURIComponent(COFRE)}&select=path`, { method: 'PATCH', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ data: c.reg, apagado: false }) });
      if (!l.length) throw new Error('A nuvem não aceitou a troca. Continua valendo a senha antiga'); S(U + 'cofre', c.reg);
    },
    abre: async segredo => { // busca o registro de novo: a senha pode ter mudado em outro aparelho
      const reg = (await pede(`select=path,data&path=eq.${encodeURIComponent(COFRE)}`))[0]?.data || registro(), k = reg && await Cofre.abre(reg, segredo, dono);
      if (!k) return false; S(U + 'cofre', reg); S(U + 'chave', k); await sync(); return true;
    }
  };
  window.claude = { use: async nome => nome === 'db' ? db : null };
  window.MD = {
    db, sync, problema, cofre, estado: () => estado, veio: () => veio, ouve: f => ouvintes.add(f), logada: () => !!ses && !ses.vencida, email: () => ses?.email || '', vazio: () => !D['config/main'], pendentes: () => minhas().reduce((a, k) => a + Object.keys(G(k, {}).out || {}).length, 0),
    nomeParticular: () => G(U + 'p', {}).docs?.['config/main']?.nome || '',
    entrar: (email, password) => auth('token?grant_type=password', { email, password }), criar: (email, password) => auth('signup', { email, password }),
    tem: p => p in D, lista: c => Object.keys(D).filter(p => p.startsWith(c + '/')).map(p => D[p]),
    banco: async corpo => {
      const r = await fetch(url + '/functions/v1/banco', { method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + await token(), 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
      if (r.status === 404) throw new Error('A ligação com o banco ainda não foi criada no Supabase.');
      const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || 'O Supabase respondeu ' + r.status); return j;
    },
    // Metas antigas ficavam dentro da configuração.
    migra: async () => {
      const c = D['config/main']; if (!c?.cnhMes || !veio) return;
      const { cnh, cnhMes, sp, spMes, ...resto } = c;
      if (!('metas/cnh' in D)) await db.doc('metas/cnh').set({ nome: 'CNH', valor: cnh || 0, mes: cnhMes });
      if (spMes && !('metas/sp' in D)) await db.doc('metas/sp').set({ nome: 'São Paulo', valor: sp || 0, mes: spMes });
      await db.doc('config/main').set({ extraNome: 'Ensaios pagos', extraValor: 240, uberValor: 20, voz: 'ela', ...resto });
    },
    exportar: () => JSON.stringify({ _moneya: { conta: esp ? 'conjunta' : 'particular', nome: esp?.nome || '' }, ...D }, null, 1),
    // Confere o arquivo sem gravar nada.
    le: t => {
      const j = JSON.parse(t); if (!j || typeof j !== 'object' || !j['config/main']) throw new Error('Esse arquivo não é do MoneYA.');
      const conta = j._moneya?.conta || 'particular', bons = {}, ruins = []; le();
      for (const [p, v] of Object.entries(j)) {
        if (p === '_moneya' || (esp && /^(banco|ign)\//.test(p))) continue;
        if (/^(config|itens|lanc|pend|ign|banco|metas|fundo|saldos|cartoes)\/[\w-]{1,60}$/.test(p) && MD.certo(p, v)) bons[p] = v; else ruins.push(p);
      }
      if (!bons['config/main']) throw new Error('Os números principais desse arquivo estão incompletos.');
      const ps = Object.keys(bons);
      return { bons, ruins, conta, mistura: (conta === 'conjunta') !== !!esp, novos: ps.filter(p => !(p in D)), outros: ps.filter(p => p in D && !igual(D[p], bons[p])) };
    },
    // Por padrão só põe o que falta. `trocar` também troca o que está diferente. `misturar` confirma arquivo de outro tipo de conta.
    importar: (t, { trocar = false, misturar = false } = {}) => {
      const r = MD.le(t); if (r.mistura && !misturar) throw new Error('Esse arquivo é da conta ' + r.conta + '.');
      const ps = trocar ? [...r.novos, ...r.outros] : r.novos; ps.forEach(p => marca(p, r.bons[p])); grava(); avisa(ps); return ps.length;
    },
    certo: (p, v) => {
      if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
      const c = p.split('/')[0], n = x => typeof x === 'number' && isFinite(x), mes = x => /^\d{4}-(0[1-9]|1[0-2])$/.test(x);
      if (c === 'lanc') return n(v.valor) && (v.tipo === 'e' || v.tipo === 's') && typeof v.cat === 'string' && /^\d{4}-\d\d-\d\d$/.test(v.data) && !isNaN(Date.parse(v.data));
      if (c === 'itens') return n(v.valor) && typeof v.nome === 'string' && ['e', 'p', 'c', 'd'].includes(v.tipo) && (!v.ini || mes(v.ini)) && (!v.fim || mes(v.fim));
      if (c === 'metas') return n(v.valor) && typeof v.nome === 'string' && mes(v.mes);
      if (c === 'cartoes') return typeof v.nome === 'string' && [v.fecha, v.vence].every(d => Number.isInteger(d) && d >= 1 && d <= 31);
      if (c === 'saldos') return n(v.valor) && mes(p.split('/')[1]);
      if (c === 'config') return ['salario', 'reserva', 'avulsos', 'cartao', 'ubers'].every(k => n(v[k])) && ['uberValor', 'extraValor', 'ensaios', 'uberJan'].every(k => v[k] == null || n(v[k]));
      return true;
    },
    // O mesmo campo mudou em dois aparelhos: vale o que está na nuvem até a pessoa escolher.
    conflitos: () => Object.entries(conf).flatMap(([p, c]) => p in D ? Object.keys(c).map(k => ({ p, k, aqui: c[k], la: D[p][k], nome: D[p].nome || D[p].desc || '' })) : []),
    escolhe: (p, k, daqui) => {
      le(); if (!conf[p] || !(k in conf[p])) return; const v = conf[p][k]; delete conf[p][k]; if (!Object.keys(conf[p]).length) delete conf[p];
      if (daqui && D[p]) { const d = copia(D[p]); if (v === null) delete d[k]; else d[k] = v; marca(p, d) }
      grava(); avisa([p]); sync();
    },
    esp: () => esp, uid: () => ses?.uid, membros: () => G(U + 'membros', []), quem: id => G(U + 'membros', []).find(m => m.user_id === id)?.nome || 'Alguém',
    grupo: async () => { const l = await rest('membros?select=user_id,grupo_id,nome,grupos(nome)&order=nome'); S(U + 'membros', l); return l.length ? { id: l[0].grupo_id, nome: l[0].grupos?.nome || 'Conjunta' } : null },
    rpc: async (nome, corpo = {}) => {
      const r = await fetch(url + '/rest/v1/rpc/' + nome, { method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + await token(), 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
      const t = await r.text(); let j = null; try { j = JSON.parse(t) } catch {}
      if (!r.ok) throw new Error(r.status === 404 ? 'A conta conjunta ainda não foi criada no Supabase.' : j?.message || 'O banco respondeu ' + r.status); return j;
    },
    trocar: async g => { if (Object.keys(out).length) await sync(); if (g) S(U + 'esp', g); else localStorage.removeItem(U + 'esp'); location.reload() },
    esquece: id => localStorage.removeItem(U + 'g.' + id),
    sair: async () => {
      // Encerra a sessão também no servidor, se der.
      try { await Promise.race([fetch(url + '/auth/v1/logout?scope=local', { method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + ses.a } }), new Promise(r => setTimeout(r, 2000))]) } catch {}
      saindo = true; Object.keys(localStorage).filter(k => k.startsWith(U) || k === 'md.ses').forEach(k => localStorage.removeItem(k)); location.reload();
    }
  };
  // Outra aba mudou alguma coisa.
  addEventListener('storage', e => {
    if (e.key === 'md.ses' || e.key === null) { const s = G('md.ses', null); if ((s?.uid || '') !== dono) { saindo = true; return location.reload() } ses = s }
    if (e.key === K) { const a = Object.keys(D); le(); avisa(new Set([...a, ...Object.keys(D)])) }
  });
  addEventListener('online', sync); addEventListener('focus', sync);
  document.addEventListener('visibilitychange', () => document.hidden || sync());
  setInterval(() => document.hidden || sync(), 20000); sync();
})();
