// Guarda tudo no aparelho e sincroniza com o Supabase. Funciona sem internet.
(() => {
  const G = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } };
  const S = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const INI = '1970-01-01T00:00:00Z', C = window.MD_CFG || {}, url = (C.url || '').trim().replace(/\/+$/, ''), key = (C.key || '').trim();
  const esp = G('md.esp', null), K = esp ? 'md.g.' + esp.id + '.' : 'md.', T = esp ? 'docs_grupo' : 'docs', DONO = esp ? 'grupo_id' : 'user_id'; // particular ou conjunta
  let ses = G('md.ses', null), D = G(K + 'docs', {}), out = G(K + 'out', {}), cur = G(K + 'cur', INI), n = Date.now(), rodando = null, outraVez = false, estado = 'Aguardando', veio = false;
  const subs = new Set(), ouvintes = new Set();
  const grava = () => { S(K + 'docs', D); S(K + 'out', out); S(K + 'cur', cur) };
  const diz = t => { estado = t; ouvintes.forEach(f => f(t)) };
  const chaveSecreta = () => { if (key.startsWith('sb_secret_')) return true; try { return JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).role === 'service_role' } catch { return false } };
  const problema = () => !url || !key ? 'Falta preencher o arquivo config.js.' : !/^https:\/\//.test(url) ? 'O endereço no config.js precisa começar com https://' : chaveSecreta() ? 'Essa é a chave secreta. Troque pela chave pública no config.js.' : '';

  async function auth(caminho, corpo) {
    const r = await fetch(url + '/auth/v1/' + caminho, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.msg || j.error_description || j.message || 'Erro ' + r.status); e.status = r.status; throw e }
    if (j.access_token) { ses = { a: j.access_token, r: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000, uid: j.user?.id || ses?.uid, email: j.user?.email || ses?.email }; S('md.ses', ses) }
    return j;
  }
  async function token() {
    if (ses.exp - Date.now() < 60000) {
      try { await auth('token?grant_type=refresh_token', { refresh_token: ses.r }) }
      catch (e) { if (e.status >= 400 && e.status < 500 && e.status !== 429) { ses.vencida = true; S('md.ses', ses) } throw e }
    }
    return ses.a;
  }
  async function rest(q, o = {}) {
    const t = await token(), r = await fetch(url + '/rest/v1/' + q, { ...o, headers: { apikey: key, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', ...o.headers } });
    if (!r.ok) throw new Error('Banco respondeu ' + r.status);
    return r.status === 204 || o.method === 'POST' ? null : r.json();
  }
  const avisa = ps => { const l = [...ps]; subs.forEach(s => l.some(s.bate) && s.manda()) };

  async function rodada() {
    const ps = Object.keys(out);
    if (ps.length) {
      const v = { ...out };
      await rest(`${T}?on_conflict=${DONO},path`, { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(ps.map(p => ({ [DONO]: esp ? esp.id : ses.uid, path: p, data: D[p] ?? null, apagado: !D[p] }))) });
      ps.forEach(p => { if (out[p] === v[p]) delete out[p] }); grava();
    }
    const desde = cur === INI ? INI : new Date(Date.parse(cur) - 120000).toISOString(), mud = new Set();
    for (let i = 0; ; i += 1000) {
      const l = await rest(`${T}?select=path,data,apagado,updated_at&updated_at=gt.${encodeURIComponent(desde)}&order=updated_at.asc,path.asc&limit=1000&offset=${i}`);
      for (const x of l) {
        if (x.updated_at > cur || cur === INI) cur = x.updated_at;
        if (out[x.path]) continue; // o que ainda não subiu daqui vale mais
        const a = JSON.stringify(D[x.path]), b = x.apagado ? undefined : JSON.stringify(x.data);
        if (a !== b) { if (x.apagado) delete D[x.path]; else D[x.path] = x.data; mud.add(x.path) }
      }
      if (l.length < 1000) break;
    }
    grava(); if (mud.size) avisa(mud);
  }
  function sync() {
    if (!ses || ses.vencida || problema()) return Promise.resolve();
    if (rodando) { outraVez = true; return rodando }
    diz('Sincronizando');
    rodando = rodada().then(() => { veio = true; diz('Sincronizado') }).catch(e => diz(ses?.vencida ? 'Entre de novo' : Object.keys(out).length ? 'Salvo no aparelho. Envio quando a internet voltar.' : 'Sem conexão')).finally(() => { rodando = null; if (outraVez) { outraVez = false; sync() } });
    return rodando;
  }
  const poe = (p, v) => { if (esp && v && p.startsWith('lanc/') && !v.por) v.por = ses.uid; if (v === undefined) delete D[p]; else D[p] = v; out[p] = ++n; grava(); avisa([p]); sync() };
  const copia = v => JSON.parse(JSON.stringify(v));
  const foto = p => ({ id: p.split('/').pop(), exists: p in D, data: () => p in D ? copia(D[p]) : undefined });
  const assina = (bate, faz, cb) => { const s = { bate, manda: () => cb(faz()) }; subs.add(s); queueMicrotask(s.manda); return () => subs.delete(s) };
  const db = {
    doc: p => ({
      get: async () => foto(p), onSnapshot: cb => assina(x => x === p, () => foto(p), cb),
      set: async v => poe(p, copia(v)), delete: async () => poe(p, undefined),
      update: async v => { if (!(p in D)) throw new Error('não existe'); poe(p, { ...D[p], ...copia(v) }) }
    }),
    collection: c => {
      const dentro = p => p.startsWith(c + '/') && !p.slice(c.length + 1).includes('/');
      return { onSnapshot: cb => assina(dentro, () => ({ docs: Object.keys(D).filter(dentro).sort().map(foto) }), cb) };
    }
  };
  window.claude = { use: async nome => nome === 'db' ? db : null };
  window.MD = {
    db, sync, problema, estado: () => estado, veio: () => veio, ouve: f => ouvintes.add(f), logada: () => !!ses && !ses.vencida, email: () => ses?.email || '', vazio: () => !D['config/main'], pendentes: () => Object.keys(out).length,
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
    exportar: () => JSON.stringify(D, null, 1),
    importar: t => {
      const j = JSON.parse(t), ok = Object.entries(j).filter(([p, v]) => /^(config|itens|lanc|pend|ign|banco|metas|fundo)\/[\w-]{1,60}$/.test(p) && v && typeof v === 'object' && !Array.isArray(v));
      if (!ok.length || !j['config/main']) throw new Error('Esse arquivo não é do Meu dinheiro.');
      ok.forEach(([p, v]) => { D[p] = v; out[p] = ++n }); grava(); return ok.length;
    },
    esp: () => esp, uid: () => ses?.uid, membros: () => G('md.membros', []), quem: id => G('md.membros', []).find(m => m.user_id === id)?.nome || 'Alguém',
    grupo: async () => { const l = await rest('membros?select=user_id,grupo_id,nome,grupos(nome)&order=nome'); S('md.membros', l); return l.length ? { id: l[0].grupo_id, nome: l[0].grupos?.nome || 'Conjunta' } : null },
    rpc: async (nome, corpo = {}) => {
      const r = await fetch(url + '/rest/v1/rpc/' + nome, { method: 'POST', headers: { apikey: key, Authorization: 'Bearer ' + await token(), 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
      const t = await r.text(); let j = null; try { j = JSON.parse(t) } catch {}
      if (!r.ok) throw new Error(r.status === 404 ? 'A conta conjunta ainda não foi criada no Supabase.' : j?.message || 'O banco respondeu ' + r.status); return j;
    },
    trocar: async g => { if (Object.keys(out).length) await sync(); if (g) S('md.esp', g); else localStorage.removeItem('md.esp'); location.reload() },
    esquece: id => ['docs', 'out', 'cur'].forEach(k => localStorage.removeItem('md.g.' + id + '.' + k)),
    sair: () => { Object.keys(localStorage).filter(k => k.startsWith('md.')).forEach(k => localStorage.removeItem(k)); location.reload() }
  };
  addEventListener('online', sync); addEventListener('focus', sync);
  document.addEventListener('visibilitychange', () => document.hidden || sync());
  setInterval(() => document.hidden || sync(), 20000); sync();
})();
