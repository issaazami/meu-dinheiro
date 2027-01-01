// Abre o app de verdade num Chromium, com um Supabase de mentira em memória.
// Nenhum teste toca no Supabase real. Todos os valores são inventados.
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
const WEB = new URL('../web/', import.meta.url);
export const CONFIG = { nome: 'Teste', voz: 'leve', salario: 3000, reserva: 1000, avulsos: 433, cartao: 0, ubers: 0, uberValor: 20, ensaios: 0, extraValor: 0 };
let navegador;
export const fechar = () => navegador?.close();

/** Banco em memória: PATCH só grava se a versão conferir, e a inserção ignora repetidos, como no PostgREST. */
export function servidor(inicial = {}) {
  const t = { docs: {}, docs_grupo: {} }; let hora = Date.now(), validos = { r0: 'u1' }, n = 0;
  const s = {
    t, membros: [],
    põe(tab, dono, docs) { for (const [p, d] of Object.entries(docs)) (t[tab][dono] ??= {})[p] = { data: d, apagado: d == null, updated_at: new Date(hora += 5).toISOString() } },
    doc: (p, dono = 'u1', tab = 'docs') => { const x = t[tab][dono]?.[p]; return x && !x.apagado ? x.data : undefined },
    atende(req) {
      const u = new URL(req.url()), c = u.pathname, j = () => JSON.parse(req.postData() || '{}');
      if (c === '/auth/v1/token') {
        const b = j();
        if (u.searchParams.get('grant_type') === 'password') { const uid = b.email.split('@')[0], r = 'r' + ++n; validos[r] = uid; return [200, { access_token: 'a.' + uid, refresh_token: r, expires_in: 3600, user: { id: uid, email: b.email } }] }
        const uid = validos[b.refresh_token];
        if (!uid) return [400, { msg: 'Invalid Refresh Token' }];
        // Como no Supabase: o token anterior ao atual ainda é aceito, os mais velhos não.
        if (b.refresh_token !== s.atual && s.atual) return [200, { access_token: 'a.' + uid, refresh_token: s.atual, expires_in: 3600, user: { id: uid, email: uid + '@x.test' } }];
        const r = 'r' + ++n; validos = { [b.refresh_token]: uid, [r]: uid }; s.atual = r;
        return [200, { access_token: 'a.' + uid, refresh_token: r, expires_in: 3600, user: { id: uid, email: uid + '@x.test' } }];
      }
      const uid = (req.headers().authorization || '').replace('Bearer a.', '');
      if (c === '/rest/v1/membros') return [200, s.membros];
      const tab = c.replace('/rest/v1/', ''); if (!t[tab]) return [404, {}];
      const volta = (dono, p) => ({ path: p, updated_at: t[tab][dono][p].updated_at });
      if (req.method() === 'POST') { const l = []; for (const x of j()) { const q = x.user_id || x.grupo_id; if (t[tab][q]?.[x.path]) continue; s.põe(tab, q, { [x.path]: x.apagado ? null : x.data }); l.push(volta(q, x.path)) } return [201, l] }
      if (req.method() === 'PATCH') {
        const f = k => u.searchParams.get(k)?.slice(3), q = f('user_id') || f('grupo_id'), p = f('path'), x = t[tab][q]?.[p];
        if (!x || (f('updated_at') && x.updated_at !== f('updated_at'))) return [200, []];
        const b = j(); s.põe(tab, q, { [p]: b.apagado ? null : b.data }); return [200, [volta(q, p)]];
      }
      const so = u.searchParams.get('path')?.slice(3), d = u.searchParams.get('updated_at')?.slice(3) || '', dono = tab === 'docs' ? uid : 'g1';
      return [200, Object.entries(t[tab][dono] || {}).filter(([p, x]) => x.updated_at > d && (!so || p === so)).map(([path, x]) => ({ path, ...x })).sort((a, b) => a.updated_at < b.updated_at ? -1 : 1)];
    }
  };
  s.põe('docs', 'u1', inicial); return s;
}

/** Um aparelho com armazenamento próprio. `aparelho.rede = false` simula falta de internet. */
export async function aparelho(srv, { agora = '2027-01-13T12:00:00-03:00', ses = { a: 'a.u1', r: 'r0', exp: 4e12, uid: 'u1', email: 'u1@x.test' }, esp = null } = {}) {
  navegador ??= await chromium.launch();
  const ctx = await navegador.newContext({ serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }), ap = { ctx, rede: true, erros: [] };
  await ctx.route('**/*', async r => {
    const u = new URL(r.request().url());
    if (u.host === 'app.test') {
      if (u.pathname === '/config.js') return r.fulfill({ contentType: 'text/javascript', body: "window.MD_CFG={url:'https://banco.test',key:'sb_publishable_teste'}" });
      if (u.pathname === '/vazia') return r.fulfill({ contentType: 'text/html', body: '' });
      const f = u.pathname === '/' ? 'index.html' : u.pathname.slice(1), tipo = f.endsWith('.js') ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : 'application/json';
      return readFile(new URL(f, WEB)).then(body => r.fulfill({ contentType: tipo, body: f === 'index.html' ? String(body).replace(/https:\/\/\w+\.supabase\.co/, 'https://banco.test') : body }), () => r.fulfill({ status: 404 }));
    }
    if (u.host !== 'banco.test' || !ap.rede) return r.abort();
    const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 200, headers: h });
    const [status, corpo] = await srv.atende(r.request());
    return r.fulfill({ status, headers: h, contentType: 'application/json', body: corpo === null ? '' : JSON.stringify(corpo) });
  });
  const p0 = await ctx.newPage(); await p0.goto('https://app.test/vazia');
  await p0.evaluate(([s, e]) => { if (s) localStorage.setItem('md.ses', JSON.stringify(s)); if (e) localStorage.setItem('md.esp', JSON.stringify(e)) }, [ses, esp]); await p0.close();
  ap.aba = async (hash = '') => {
    const p = await ctx.newPage(); p.on('pageerror', e => ap.erros.push(e.message)); await p.clock.setFixedTime(new Date(agora));
    await p.goto('https://app.test/' + hash); await p.evaluate(() => MD.sync()); await p.waitForTimeout(150); return p;
  };
  return ap;
}
export const sync = p => p.evaluate(async () => { await MD.sync(); await MD.sync() });
export const grava = (p, path, v) => p.evaluate(([a, b]) => MD.db.doc(a).set(b), [path, v]);
export const muda = (p, path, v) => p.evaluate(([a, b]) => MD.db.doc(a).update(b), [path, v]);
/** "R$ 1.234" da tela vira 1234. */
export const reais = t => { const m = /(−)?R\$\s?([\d.]+)/.exec(t); return m ? (m[1] ? -1 : 1) * +m[2].replace(/\./g, '') : NaN };
/** Saldo guardado que a tela Ano mostra no fim do mês i (0 = janeiro). */
export const guardado = async (p, i) => { await p.locator('#cols button').nth(i).click({ force: true }); return reais((await p.locator('#as').textContent())) };
