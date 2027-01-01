// Cofre: criptografa os dados antes de saírem do aparelho. O servidor só recebe texto embaralhado.
// Uma chave aleatória protege os dados. Ela fica na nuvem embrulhada duas vezes: pela senha do cofre e pelo código reserva.
window.Cofre = (() => {
  const S = crypto.subtle, E = new TextEncoder(), VOLTAS = 600000, LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const p64 = b => { const u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s) };
  const d64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), sorteia = n => crypto.getRandomValues(new Uint8Array(n));
  const cifra = async (k, onde, bytes) => { const iv = sorteia(12); return { iv: p64(iv), ct: p64(await S.encrypt({ name: 'AES-GCM', iv, additionalData: E.encode(onde) }, k, bytes)) } };
  const decifra = (k, onde, x) => S.decrypt({ name: 'AES-GCM', iv: d64(x.iv), additionalData: E.encode(onde) }, k, d64(x.ct));
  const deriva = async (segredo, sal, voltas) => S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: voltas }, await S.importKey('raw', E.encode(segredo), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const limpaSenha = s => String(s).normalize('NFKC').trim(), limpaCodigo = s => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const embrulha = async (bytes, segredo, onde) => { const sal = sorteia(16); return { sal: p64(sal), voltas: VOLTAS, ...await cifra(await deriva(segredo, sal, VOLTAS), onde, bytes) } };
  const desembrulha = async (x, segredo, onde) => { try { return p64(await decifra(await deriva(segredo, d64(x.sal), x.voltas), onde, x)) } catch { return null } };
  let guardada = {}; // evita importar a mesma chave a cada linha
  const importa = k64 => guardada.k64 === k64 ? guardada.k : (guardada = { k64, k: S.importKey('raw', d64(k64), 'AES-GCM', false, ['encrypt', 'decrypt']) }).k;
  const eu = {
    /** Cria o registro que vai pra nuvem. Sem `chave`, sorteia uma nova. Só devolve depois de conferir que a senha e o código abrem. */
    cria: async (senha, uid, chave = p64(sorteia(32))) => {
      const cru = Array.from(sorteia(28), b => LETRAS[b % 32]).join(''), bytes = d64(chave);
      const reg = { v: 1, s: await embrulha(bytes, limpaSenha(senha), uid + '|senha'), r: await embrulha(bytes, cru, uid + '|codigo') };
      if (await desembrulha(reg.s, limpaSenha(senha), uid + '|senha') !== chave || await desembrulha(reg.r, cru, uid + '|codigo') !== chave) throw new Error('Não consegui conferir o cofre. Nada foi mudado.');
      return { chave, reg, codigo: cru.match(/.{4}/g).join('-') };
    },
    /** Aceita a senha ou o código reserva. Devolve a chave, ou null se não abrir. */
    abre: async (reg, segredo, uid) => await desembrulha(reg.s, limpaSenha(segredo), uid + '|senha') ?? await desembrulha(reg.r, limpaCodigo(segredo), uid + '|codigo'),
    fechado: d => !!d && d._c === 1,
    /** O dono e o caminho entram na conta: uma linha copiada pra outro lugar não abre. */
    fecha: async (chave, uid, path, d) => ({ _c: 1, ...await cifra(await importa(chave), uid + '|' + path, E.encode(JSON.stringify(d))) }),
    le: async (chave, uid, path, x) => JSON.parse(new TextDecoder().decode(await decifra(await importa(chave), uid + '|' + path, x)))
  };
  return eu;
})();
