# MoneYA — Contexto compartilhado do projeto

## Objetivo

O MoneYA é um gerenciador financeiro pessoal com possibilidade de uso individual e em conta conjunta. A proposta é reunir controle, planejamento e inteligência financeira em uma experiência simples, acessível e visualmente expressiva.

## Direção de produto definida

- **Escopo:** gerenciador financeiro completo.
- **Identidade visual:** mistura de interface organizada e elementos cartoon/Y2K.
- **Prioridade de evolução:** inteligência financeira baseada em dados confiáveis.
- **Princípios:** clareza, autonomia, facilidade de uso, privacidade e integridade dos dados.
- **Tom:** acolhedor e bem-humorado, sem culpabilizar o usuário por seus gastos.

## Papéis de colaboração

- **Responsável pelo produto:** Giulia (prioridades e validação das entregas).
- **Claude:** implementação e análise técnica do código.
- **ChatGPT:** apoio em análise de produto, requisitos, regras de negócio, revisão crítica e planejamento.
- **GitHub:** fonte compartilhada de código, documentação e histórico.

As ferramentas não compartilham automaticamente o histórico de conversa. As decisões relevantes devem ser registradas neste repositório.

## Arquitetura identificada na auditoria inicial

- Aplicação web em HTML, CSS e JavaScript, concentrada principalmente em `web/index.html`.
- Arquivos auxiliares em `web/config.js`, `web/sync.js`, `web/extra.js` e `web/sw.js`.
- Supabase para autenticação, persistência e funções de backend.
- SQL de estrutura e políticas em `supabase/`.
- Aplicativo Android baseado em WebView, reutilizando os arquivos da pasta `web/`.
- GitHub Actions para publicação do site e geração dos APKs.

## Regras de colaboração

1. Não alterar funcionalidades financeiras sem compreender e registrar as regras atuais.
2. Não publicar segredos, credenciais privadas, backups ou dados pessoais no repositório.
3. Toda alteração deve indicar arquivos afetados, comportamento esperado e testes realizados.
4. Preferir branch e Pull Request para mudanças relevantes.
5. Atualizar a documentação quando uma regra ou comportamento mudar.
6. Distinguir fatos verificados, hipóteses e decisões ainda pendentes.
7. Antes de implementar funcionalidades novas, validar integridade de dados, cálculos e compatibilidade entre web e Android.

## Documentos

- `docs/AUDITORIA_INICIAL.md`: diagnóstico estático inicial.
- `docs/ROADMAP.md`: sequência sugerida de evolução.
- `docs/DECISOES.md`: decisões confirmadas e pontos pendentes.
