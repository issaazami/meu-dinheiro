# MoneYA

Site e app Android que mostram os mesmos dados. O site e o app usam os arquivos da pasta `web`; os dados ficam no seu Supabase.

## 1. Banco (Supabase)
1. Crie um projeto em supabase.com. Se já tiver projeto da pesquisa, crie **outro**, não misture.
2. Abra **SQL Editor**, cole tudo de `supabase/banco.sql` e clique em **Run**.
3. Em **Project Settings**, na parte de API, copie o endereço do projeto (`https://….supabase.co`) e a **chave pública** (publishable ou anon). Nunca use a `secret` nem a `service_role`.

## 2. GitHub
1. Crie um repositório **público** e envie tudo que está nesta pasta, incluindo `.github`. O código não tem nenhum dado seu.
2. Em **Settings > Pages > Source**, escolha **GitHub Actions**.
3. Abra `web/config.js`, clique no lápis, preencha o endereço e a chave pública e salve (Commit).
4. Espere a aba **Actions** ficar verde. O endereço do site aparece em **Settings > Pages**.

**Nunca envie o `meus-dados.json` pro GitHub.** O repositório é público.

## Mais de uma pessoa
Cada um cria a própria conta e monta o próprio app no primeiro acesso. Ninguém vê os dados do outro.

## Conta conjunta
Rode `supabase/conjunta.sql` no SQL Editor (depois do `banco.sql`). No app, toque em **Conjunta** pra abrir uma ou entrar com um convite.

## 3. Primeiro acesso
1. Abra o site e toque em **Criar conta**. Se chegar um e-mail, confirme (a página que abre depois pode dar erro, tudo bem) e toque em **Entrar**.
2. **Importar dados** e escolha o `meus-dados.json`. Faça isso uma vez só, no site.
3. Quando todo mundo que vai usar já tiver conta, no Supabase, em **Authentication**, desligue a opção de permitir novos cadastros.

## 4. Celular
1. No GitHub, abra **Releases** pelo celular e baixe `moneya-giu.apk` (o da Giu) ou `moneya.apk` (o de todo mundo). O Android vai pedir pra permitir a instalação.
2. Entre com a mesma conta. Não precisa importar de novo.
4. Se o lembrete atrasar, tire o app da economia de bateria.

## Bom saber
- Sem internet, tudo fica salvo no aparelho e sobe depois.
- Cada APK novo sai com outra assinatura: pra atualizar, desinstale o antigo e instale o novo. Os dados voltam quando você entrar. O **site** atualiza sozinho. Pra acabar com isso, veja "Assinatura fixa".

## Segurança
- **Cofre** (Ajustes > Ligar o cofre): os dados da conta particular são criptografados no aparelho antes de subir. Na nuvem ficam ilegíveis, menos o tipo e o número de cada item, a hora em que mudou e seu e-mail. A conta conjunta não usa o cofre.
- Se perder a senha do cofre, o código reserva **e** todos os aparelhos já abertos, ninguém recupera os dados. Com um aparelho aberto, dá pra criar outra senha em Ajustes.
- Atualize o site e o app em todos os aparelhos antes de ligar. A versão antiga não abre o cofre.
- No aparelho, os dados ficam abertos pra funcionar sem internet. Quem protege ali é o bloqueio de tela do celular. No app dá pra pedir a digital ao abrir.
- O arquivo de **Exportar cópia** sai sem criptografia. Guarde num lugar seguro.
- Banco: depois de atualizar, publique de novo a função `supabase/functions/banco/index.ts` no Supabase. Ela passa a guardar o Client Secret do Pluggy criptografado.

## Assinatura fixa (opcional)
1. Num computador com Java: `keytool -genkeypair -keystore moneya.jks -alias moneya -keyalg RSA -keysize 4096 -validity 10000`.
2. Em **Settings > Secrets and variables > Actions**, crie `APK_CHAVE` (o arquivo em base64) e `APK_CHAVE_SENHA`. Nunca envie o arquivo pro repositório, e guarde uma cópia dele.
- Projeto grátis do Supabase pode ser pausado depois de uns dias sem uso. Se parar de sincronizar, reative no painel deles.
