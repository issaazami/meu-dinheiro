# Auditoria inicial — MoneYA

**Status:** análise estática preliminar do repositório.  
**Branch analisada:** `main`.  
**Branch desta documentação:** `docs/auditoria-inicial`.  
**Escopo:** leitura dos arquivos-fonte e configurações disponíveis no GitHub. Não foram executados testes automatizados, testes manuais completos, análise dinâmica do Supabase nem validação de todos os fluxos no dispositivo.

## 1. Resumo executivo

O MoneYA já possui uma base funcional além de uma página demonstrativa. O repositório contém aplicação web, autenticação, sincronização offline/online com Supabase, suporte a conta conjunta, importação/exportação de dados, integração de leitura de transações via Pluggy/Open Finance, PWA e um invólucro Android em WebView.

A arquitetura é relativamente enxuta e reutiliza a mesma aplicação web no Android. O principal ponto de atenção é a concentração de grande parte da lógica de interface e regras financeiras em arquivos JavaScript extensos, sem uma suíte de testes visível no repositório.

A prioridade recomendada antes de ampliar o produto é validar os cálculos, a sincronização entre dispositivos, a recuperação de dados e a segurança dos fluxos de conta individual/conjunta.

## 2. Estrutura e tecnologias identificadas

| Área | Evidência no repositório | Observação |
|---|---|---|
| Web | `web/index.html`, `extra.js` | HTML, CSS e JavaScript sem framework/build de frontend identificado. |
| Sincronização | `web/sync.js` | Camada própria que expõe uma interface semelhante a documentos/coleções. |
| Configuração | `web/config.js` | URL do Supabase e chave pública de cliente. |
| Backend | `supabase/banco.sql` | Tabela JSONB com políticas de Row Level Security. |
| Conta conjunta | `supabase/conjunta.sql` | Grupos, membros, convites e políticas RLS. |
| Integração bancária | `supabase/functions/banco/index.ts` | Edge Function em TypeScript/Deno que consulta Pluggy. |
| Android | `android/app/` | Aplicativo nativo com WebView que carrega os assets da pasta web. |
| Publicação | `.github/workflows/` | GitHub Actions para Pages e geração/publicação de APKs. |
| PWA | `web/manifest.webmanifest`, `web/sw.js` | Manifesto e service worker para cache/offline. |

Não foi encontrado `package.json` nem configuração de testes de frontend na árvore analisada. Isso não prova que não existam testes fora do repositório, mas não há uma suíte automatizada evidente nesta versão.

## 3. Funcionalidades identificadas no código

### Implementadas no código (não validadas integralmente em execução)

- Cinco áreas principais: Hoje, Caixa, Ano, Dívidas e Metas.
- Registro rápido de despesas por categorias predefinidas.
- Registro de entradas e saídas com data, categoria, valor e descrição.
- Visões mensais e anuais com gráficos e controles de orçamento.
- Cadastro de compromissos, parcelas, empréstimos e metas.
- Configuração de salário, reserva, despesas recorrentes e parâmetros de planejamento.
- Login, criação de conta e sessão pelo Supabase Auth.
- Armazenamento local e fila de sincronização para uso offline.
- Importação e exportação de dados JSON.
- Perfil visual com nome, avatar, cores, tema e imagem de fundo.
- Conta conjunta com convite de uso único e prazo de validade.
- Leitura de transações via Pluggy por uma Edge Function.
- PWA com service worker.
- Aplicativo Android com lembrete diário e recursos de integração com notificações do aparelho.

### Não identificadas nesta leitura

- Testes automatizados de regras financeiras.
- Testes de integração da sincronização.
- Testes automatizados de segurança/RLS.
- Pipeline explícito de lint, análise estática ou testes para o frontend.
- Documentação técnica detalhada das regras de cálculo.

## 4. Pontos de atenção e riscos

### P0 — Validar antes de ampliar funcionalidades

**P0.1 — Regras financeiras concentradas e pouco documentadas**

A lógica de projeção anual, saldo, orçamento e metas está concentrada no JavaScript de `web/index.html`. É necessário transformar as fórmulas em regras documentadas e cobri-las com cenários de teste. Não alterar essas fórmulas sem validar casos de entrada, saída, mês sem renda extra, compromissos recorrentes, reserva e metas.

**P0.2 — Conflitos de sincronização**

`web/sync.js` usa armazenamento local, fila de alterações e atualização por `updated_at`. A leitura estática não evidencia controle de versão ou resolução explícita de conflitos quando dois dispositivos alteram o mesmo registro antes de sincronizar. Há risco potencial de uma atualização sobrescrever outra. Reproduzir esse cenário em ambiente de teste antes de decidir a correção.

**P0.3 — Recuperação e proteção dos dados**

Os dados locais são mantidos em `localStorage` e a exportação gera JSON. É necessário validar recuperação após logout, troca de dispositivo, falha de rede e importação. O backup exportado contém informações financeiras e deve ser tratado como dado privado; nunca deve ser enviado ao repositório público.

### P1 — Prioridade alta

**P1.1 — Ano fixo no código**

O array de meses `M` e algumas opções de metas estão fixados em 2027. Isso limita a visão anual e o planejamento a esse ano. A evolução deve tornar o período dinâmico, preservando a compatibilidade com dados existentes.

**P1.2 — Integração bancária pode retornar dados parciais**

A Edge Function limita a consulta a 31 dias e a paginação de transações a até 10 páginas por conta. A resposta não aparenta sinalizar explicitamente quando o limite de páginas é atingido. Também há filtros por texto e tipo de transação que precisam ser validados para evitar omissões ou classificações incorretas.

**P1.3 — Importação JSON**

A importação valida nomes de caminhos e tipos gerais de objetos, mas a leitura estática não mostra validação profunda dos campos e valores de cada entidade. Recomenda-se validar estrutura, datas, valores e identificadores antes de gravar os dados.

**P1.4 — Regras de conta conjunta**

As políticas RLS e funções RPC estão presentes. Ainda precisam de testes de isolamento entre contas, convites expirados/usados, entrada e saída de membros, e sincronização simultânea.

### P2 — Melhorias estruturais

**P2.1 — Manutenibilidade**

A maior parte da aplicação web está em um HTML grande com CSS e JavaScript embutidos. Separar módulos por responsabilidade e documentar as interfaces reduzirá o risco de regressões.

**P2.2 — Cobertura de testes e qualidade**

Adicionar testes para cálculos, sincronização, importação/exportação e políticas de acesso. Incluir verificações automáticas no GitHub Actions.

**P2.3 — Documentação e proteção de backups**

O `.gitignore` cobre `meus-dados.json`, mas a aplicação também exporta `meu-dinheiro.json`. Revisar os padrões de exclusão para evitar que arquivos de backup sejam adicionados acidentalmente ao repositório.

**P2.4 — Publicação Android**

O script usa `assembleDebug` para gerar os APKs publicados. A documentação informa que cada APK pode ter uma assinatura diferente e exigir reinstalação para atualizar. Avaliar um processo de assinatura de release estável e seguro, sem armazenar chaves no código-fonte.

## 5. Segurança — observações preliminares

- A chave presente em `web/config.js` é identificada como chave pública de cliente (`sb_publishable`). Esse tipo de chave pode estar no frontend, desde que as políticas RLS estejam corretas. Não publicar chaves secretas ou service role.
- `supabase/banco.sql` habilita RLS na tabela `docs` e restringe as linhas ao usuário autenticado.
- `supabase/banco-acesso.sql` restringe acesso à tabela de credenciais bancárias à role de serviço.
- A Edge Function valida a sessão do usuário antes de consultar as credenciais correspondentes.
- O código não permite concluir, sozinho, se as configurações reais do projeto Supabase estão iguais aos scripts versionados. Isso precisa ser conferido no painel e por testes de acesso.
- O uso de `localStorage` significa que os dados locais não têm criptografia própria implementada pela aplicação. Avaliar o modelo de ameaça e as medidas adequadas para dados financeiros.
- O CORS da Edge Function permite origem ampla. Como a função exige autenticação, isso não representa por si só acesso anônimo aos dados, mas a política de origem deve ser revisada.

Nenhuma chave privada foi identificada nos arquivos lidos. A chave pública do Supabase não deve ser confundida com uma credencial secreta.

## 6. Limitações desta auditoria

- Não foram executados testes de ponta a ponta.
- Não houve acesso ao painel do Supabase nem inspeção das políticas efetivamente implantadas.
- Não foram testados fluxos em diferentes navegadores ou aparelhos Android.
- Não foi possível confirmar o comportamento real da API Pluggy com contas de teste.
- Os itens classificados como riscos são pontos para validação, não necessariamente bugs reproduzidos.

## 7. Próximos passos recomendados

1. Criar cenários de teste para todas as fórmulas financeiras.
2. Testar sincronização com dois dispositivos e alterações concorrentes.
3. Testar isolamento de dados pessoais e de conta conjunta.
4. Testar exportação, importação e restauração de backup.
5. Revisar a paginação e os filtros da integração bancária.
6. Tornar o ano e os períodos dinâmicos.
7. Adicionar testes automatizados e verificações ao CI.
8. Modularizar a aplicação gradualmente, sem reescrita ampla antes da cobertura de testes.

## 8. Arquivos analisados

- `LEIA-ME.md`
- `README.md`
- `.gitignore`
- `.github/workflows/publicar.yml`
- `.github/workflows/arrumar.yml`
- `web/index.html`
- `web/config.js`
- `web/sync.js`
- `web/extra.js`
- `web/sw.js`
- `web/manifest.webmanifest`
- `supabase/banco.sql`
- `supabase/banco-acesso.sql`
- `supabase/conjunta.sql`
- `supabase/functions/banco/index.ts`
- `android/app/build.gradle`
- `android/app/src/main/AndroidManifest.xml`
- `android/app/src/main/java/app/meudinheiro/MainActivity.java`
- `android/app/src/main/java/app/meudinheiro/Lembrete.java`
- `android/publicar.sh`

Arquivos de imagem e demais recursos estáticos foram identificados na árvore, mas não passaram por auditoria visual detalhada.
