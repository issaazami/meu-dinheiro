# Roadmap inicial — MoneYA

Este roadmap é uma proposta inicial derivada da visão de produto e da auditoria estática. A ordem pode mudar depois dos testes funcionais.

## Fase 0 — Confiabilidade e diagnóstico

- [ ] Validar fórmulas de saldo, orçamento, projeção anual e metas.
- [ ] Criar cenários de teste para entradas, saídas, recorrências e parcelas.
- [ ] Testar sincronização offline/online e conflitos entre dispositivos.
- [ ] Validar isolamento de dados individuais e conjuntos.
- [ ] Validar backup, importação e restauração.
- [ ] Conferir configuração efetiva de RLS no Supabase.
- [ ] Revisar paginação e filtros da integração Pluggy.

**Critério de saída:** cálculos e persistência compreendidos, com riscos prioritários reproduzidos ou descartados.

## Fase 1 — Fundação do controle financeiro

- [ ] Tornar períodos e relatórios independentes de um ano fixo.
- [ ] Revisar contas/carteiras e transferências entre contas.
- [ ] Formalizar categorias e subcategorias.
- [ ] Melhorar edição, exclusão e pesquisa de movimentações.
- [ ] Formalizar recorrências e parcelamentos.
- [ ] Melhorar backup e recuperação de dados.
- [ ] Criar testes automatizados das regras principais.

## Fase 2 — Planejamento financeiro

- [ ] Orçamento mensal geral.
- [ ] Limites por categoria.
- [ ] Planejado versus realizado.
- [ ] Calendário de compromissos e recebimentos.
- [ ] Previsão de saldo com base em lançamentos cadastrados.
- [ ] Melhorias no acompanhamento de dívidas e metas.

## Fase 3 — Inteligência financeira

- [ ] Comparativos entre períodos.
- [ ] Identificação de despesas recorrentes.
- [ ] Indicadores de comprometimento do orçamento.
- [ ] Análises de tendências por categoria.
- [ ] Alertas configuráveis.
- [ ] Explicação da origem dos cálculos e dos períodos analisados.

## Fase 4 — Experiência e identidade

- [ ] Refinar navegação mobile e desktop.
- [ ] Preservar estética Y2K/cartoon com hierarquia visual limpa.
- [ ] Melhorar acessibilidade e contraste.
- [ ] Criar feedbacks e conquistas sem mensagens culpabilizadoras.
- [ ] Aprimorar temas e personalização.

## Fase 5 — Assistente financeiro

- [ ] Consultas em linguagem natural sobre os dados do usuário.
- [ ] Respostas com período, fonte e memória de cálculo.
- [ ] Simulações com premissas explícitas.
- [ ] Proteções para não inventar dados nem apresentar projeções como garantias.

## Princípios de priorização

1. Integridade dos dados antes de novas funcionalidades.
2. Cálculos verificáveis antes de recomendações inteligentes.
3. Segurança e privacidade por padrão.
4. Compatibilidade entre web e Android.
5. Evolução incremental, com testes e documentação em cada entrega.
