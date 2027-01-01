// Busca os gastos no Open Finance (Pluggy) e devolve só pra dona.
// As chaves ficam na tabela banco_acesso, que só esta função consegue ler.
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const API = "https://api.pluggy.ai";
const env = (n: string) => (Deno.env.get(n) || "").trim();
const diz = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const FORA = /pagamento (de |da |recebido)?\s*(de |da )?fatura|pagamento recebido|fatura do cart|aplica[çc][ãa]o|resgate|\brdb\b|\bcdb\b|cofrinho|caixinha|dinheiro guardado|empr[ée]stimo|valor adicionado/i;

type Acesso = { client_id: string; client_secret: string; itens: string[] };
const UUID = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const chave = () => { const v = env("SUPABASE_SERVICE_ROLE_KEY"); if (v) return v; try { return JSON.parse(env("SUPABASE_SECRET_KEYS")).default } catch { return "" } };
// O Client Secret fica criptografado na tabela. A chave sai da chave secreta do projeto, que não fica no banco.
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b))), un64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const cofre = async () => crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", new TextEncoder().encode("moneya-banco|" + chave())), "AES-GCM", false, ["encrypt", "decrypt"]);
const fecha = async (uid: string, t: string) => { const iv = crypto.getRandomValues(new Uint8Array(12)); return `v1.${b64(iv)}.${b64(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: new TextEncoder().encode(uid) }, await cofre(), new TextEncoder().encode(t)))}` };
const abre = async (uid: string, t: string) => { const [, iv, ct] = t.split("."); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: un64(iv), additionalData: new TextEncoder().encode(uid) }, await cofre(), un64(ct))) };
async function tabela(q: string, o: RequestInit = {}) {
  const k = chave(), h: Record<string, string> = { apikey: k, "Content-Type": "application/json", ...(o.headers as Record<string, string>) };
  if (k.startsWith("eyJ")) h.Authorization = "Bearer " + k;
  const r = await fetch(env("SUPABASE_URL") + "/rest/v1/banco_acesso" + q, { ...o, headers: h });
  if (!r.ok) throw new Error("tabela banco_acesso respondeu " + r.status);
  return o.method ? null : r.json();
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return diz(405, { erro: "Use POST" });
  try {
    const quem = await fetch(env("SUPABASE_URL") + "/auth/v1/user", { headers: { Authorization: req.headers.get("Authorization") || "", apikey: req.headers.get("apikey") || "" } });
    const u = quem.ok ? await quem.json() : null;
    if (!u?.id) return diz(403, { erro: "Entre de novo na sua conta" });
    const corpo = await req.json().catch(() => ({}));

    if (corpo.acao === "desligar") { await tabela("?user_id=eq." + u.id, { method: "DELETE" }); return diz(200, { ok: true }) }
    let acesso: Acesso;
    if (corpo.acao === "conectar") {
      acesso = { client_id: String(corpo.clientId || "").trim(), client_secret: String(corpo.clientSecret || "").trim(), itens: [...new Set(String(corpo.itens || "").split(/[\s,;]+/).filter(Boolean))] as string[] };
      if (!UUID.test(acesso.client_id) || acesso.client_secret.length < 10 || acesso.client_secret.length > 200) return diz(400, { erro: "Confere o Client ID e o Client Secret" });
      if (!acesso.itens.length || acesso.itens.length > 10 || !acesso.itens.every((x) => UUID.test(x))) return diz(400, { erro: "Confere os itemIds, um por banco" });
    } else {
      acesso = (await tabela("?select=client_id,client_secret,itens&user_id=eq." + u.id))[0];
      if (!acesso) return diz(400, { erro: "O banco ainda não foi conectado" });
      if (acesso.client_secret.startsWith("v1.")) {
        try { acesso.client_secret = await abre(u.id, acesso.client_secret) } catch { return diz(400, { erro: "Desconecta e conecta o banco de novo" }) }
      } else await tabela("?user_id=eq." + u.id, { method: "PATCH", body: JSON.stringify({ client_secret: await fecha(u.id, acesso.client_secret) }) }); // salvo antes da criptografia
    }

    const limite = Date.now() - 31 * 864e5, pedido = /^\d{4}-\d\d-\d\d$/.test(corpo.desde) ? Date.parse(corpo.desde + "T00:00:00-03:00") : limite;
    const desde = new Date(Math.max(limite, pedido || limite)).toISOString();

    const a = await fetch(API + "/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clientId: acesso.client_id, clientSecret: acesso.client_secret }) });
    if (!a.ok) return diz(502, { erro: "O Pluggy recusou as credenciais" });
    const h = { "X-API-KEY": (await a.json()).apiKey };

    if (corpo.acao === "conectar") {
      const bancos: string[] = [];
      for (const item of acesso.itens) {
        const c = await fetch(`${API}/accounts?itemId=${encodeURIComponent(item)}`, { headers: h });
        const n = c.ok ? ((await c.json()).results || []).length : 0;
        if (!n) return diz(400, { erro: "Não achei contas no itemId que começa com " + item.slice(0, 6) });
        bancos.push(item);
      }
      await tabela("?on_conflict=user_id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ user_id: u.id, ...acesso, client_secret: await fecha(u.id, acesso.client_secret) }) });
      return diz(200, { ok: true, bancos: bancos.length });
    }

    const gastos: unknown[] = [], falhas: string[] = []; let parcial = false;
    for (const item of acesso.itens) {
      const c = await fetch(`${API}/accounts?itemId=${encodeURIComponent(item)}`, { headers: h });
      const contas = c.ok ? (await c.json()).results || [] : [];
      if (!contas.length) { falhas.push(item.slice(0, 4)); continue }
      for (const conta of contas) {
        const cartao = conta.type === "CREDIT";
        let q: string | null = `?accountId=${encodeURIComponent(conta.id)}&dateFrom=${encodeURIComponent(desde)}`;
        for (let p = 0; q && p < 10; p++) {
          const r: Response = await fetch(`${API}/v2/transactions${q}`, { headers: h });
          if (!r.ok) { falhas.push(item.slice(0, 4)); break }
          const j = await r.json();
          for (const t of j.results || []) {
            const texto = String(t.description || t.descriptionRaw || "").replace(/\s+/g, " ").slice(0, 120), quando = Date.parse(t.date);
            const pg = t.paymentData, de = pg?.payer?.documentNumber?.value, pra = pg?.receiver?.documentNumber?.value;
            if (t.type !== "DEBIT" || !(quando <= Date.now()) || FORA.test(texto)) continue;
            if (de && pra && de === pra) continue; // entre contas da mesma pessoa
            if ((t.creditCardMetadata?.installmentNumber || 1) > 1) continue; // parcela antiga
            gastos.push({ id: t.id, valor: Math.abs(t.amountInAccountCurrency ?? t.amount), texto, app: (conta.marketingName || conta.name || "Banco").slice(0, 40) + (cartao ? " (cartão)" : ""), quando });
          }
          q = j.next || null;
        }
        if (q && !falhas.includes(item.slice(0, 4))) parcial = true; // parou no limite de páginas
      }
    }
    return diz(200, { gastos, falhas, parcial });
  } catch (e) {
    console.error(e instanceof Error ? e.message : "erro");
    return diz(500, { erro: "Não consegui falar com o banco agora" });
  }
});
