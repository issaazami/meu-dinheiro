# Regras financeiras e de sincronização — propostas

**Status geral:** todas as regras abaixo estão em **proposta** e aguardam aprovação integral da Giu.  
**Base:** `docs/REVISAO_TECNICA.md`, seção 6.  
**Escopo:** definição de comportamento do produto. Os valores dos exemplos são fictícios e não representam dados reais.

> Nenhuma regra deste documento está totalmente aprovada para implementação. A definição de “Guardado hoje” na Regra 1 foi confirmada pela Giu; os detalhes restantes ainda precisam de validação.

## Regra 1 — Referência de “Guardado hoje”

**Status: proposta — significado confirmado pela Giu; cálculo da projeção ainda pendente**

“Guardado hoje” representa o saldo real informado pelo usuário na data em que o valor foi registrado. O sistema deve armazenar o valor e sua data de referência. A projeção deve partir desse saldo e considerar somente as movimentações posteriores à data de referência, sem somar novamente períodos já contemplados no saldo.

O saldo informado não representa quanto foi guardado durante o mês nem uma meta para o fim do mês: representa quanto existe de fato naquela data.

**Exemplos**

1. Em 01/06/2027, a pessoa informa “Guardado hoje” de R$ 10.000. A projeção indica uma sobra mensal de R$ 2.000. **Resultado esperado:** junho parte de R$ 10.000 e dezembro projeta R$ 22.000, considerando sete acréscimos de R$ 2.000, de junho a dezembro.
2. Em 15/06/2027, a pessoa informa R$ 8.000. O sistema não deve recalcular janeiro a maio usando esse valor. **Resultado esperado:** os meses anteriores permanecem históricos; a projeção parte dos R$ 8.000 na data de 15/06 e considera apenas os movimentos posteriores. A forma de calcular a sobra de junho (proporcional aos dias restantes ou por período mensal) ainda depende de decisão.

## Regra 2 — Mês encerrado: planejado ou realizado

**Status: proposta**

Meses encerrados devem apresentar o resultado realizado, calculado a partir dos lançamentos efetivos. O planejamento deve permanecer disponível para comparação, mas não substituir o resultado real. No mês atual, o sistema deve separar o realizado até a data atual da projeção para o restante do mês. Meses futuros continuam sendo projeções baseadas no planejamento.

**Exemplos**

1. Em abril, o planejamento previa R$ 3.000 de renda e R$ 2.000 de despesas. Os lançamentos efetivos registraram R$ 3.100 de renda e R$ 2.300 de despesas. **Resultado esperado:** abril apresenta resultado realizado de R$ 800, e pode mostrar ao lado a previsão original de R$ 1.000.
2. Em 10/07, foram registrados R$ 900 em despesas, e o planejamento prevê mais R$ 1.100 até o fim do mês. **Resultado esperado:** o sistema mostra R$ 900 como realizado até a data e R$ 2.000 como projeção mensal, sem apresentar os R$ 1.100 futuros como despesa já realizada.

## Regra 3 — Cartão de crédito e pagamento da fatura

**Status: proposta**

A despesa do cartão deve ser contabilizada na data da compra, e não novamente na data do pagamento da fatura. O pagamento da fatura deve ser registrado como liquidação de uma obrigação, sem gerar uma segunda despesa no orçamento ou no fluxo de gastos. Estornos devem reduzir o valor da compra correspondente. Compras parceladas devem seguir a regra específica da Regra 4.

**Exemplos**

1. Uma compra de R$ 300 no cartão é realizada em 05/03 e a fatura é paga em 10/04. **Resultado esperado:** R$ 300 entram nos gastos de março; o pagamento em abril não adiciona outros R$ 300 aos gastos de abril.
2. Uma compra de R$ 250 é realizada em maio e recebe um estorno integral de R$ 250 em junho. **Resultado esperado:** maio registra a compra de R$ 250 e junho registra o crédito de estorno de R$ 250, com vínculo à compra original; o total líquido da compra fica zerado. O estorno não deve ser classificado como renda comum.

## Regra 4 — Compras parceladas importadas do banco

**Status: proposta**

Cada parcela deve ser contabilizada no mês em que vence, com referência à compra original e à quantidade total de parcelas. A importação não deve descartar parcelas posteriores à primeira nem registrar o valor total da compra como despesa adicional às parcelas. Quando o banco fornecer dados incompletos, o sistema deve sinalizar a limitação em vez de inventar datas ou valores.

**Exemplos**

1. Uma compra de R$ 600 em seis parcelas de R$ 100, realizada em março, tem parcelas de março a agosto. **Resultado esperado:** o sistema registra R$ 100 em cada um dos seis meses, totalizando R$ 600, sem lançar mais R$ 600 como uma despesa separada.
2. O banco informa uma compra de R$ 450 em três parcelas de R$ 150, e a importação recebe apenas a parcela 2/3, referente a maio. **Resultado esperado:** a parcela de R$ 150 é registrada em maio com identificação 2/3; o sistema não cria parcelas 1/3 ou 3/3 sem dados suficientes, e sinaliza que a série está incompleta se não conseguir recuperá-las.

## Regra 5 — Conta conjunta: pagador, divisão e acerto

**Status: proposta**

“Quem lançou” e “quem pagou” devem ser informações distintas. O pagador deve ser selecionável entre os membros ativos da conta conjunta. Como padrão inicial, as despesas compartilhadas são divididas igualmente entre os membros ativos no momento do lançamento, mas a divisão deve poder ser ajustada por despesa. O acerto entre membros deve ser registrado como transferência/liquidação, sem criar nova despesa. Despesas sem pagador válido devem permanecer visíveis e ser sinalizadas para correção; nunca podem desaparecer dos cálculos.

**Exemplos**

1. Ana lança uma despesa de mercado de R$ 120 e informa que Bia pagou. Há duas pessoas na conta e a divisão é igual. **Resultado esperado:** a despesa é atribuída a Bia como pagadora, cada pessoa assume R$ 60 e o acerto indica que Ana deve R$ 60 a Bia.
2. Ana lança uma despesa de R$ 90 paga por ela, mas a divisão ajustada é Ana 70% e Bia 30%. **Resultado esperado:** Ana assume R$ 63 e Bia R$ 27; o acerto indica que Bia deve R$ 27 a Ana. Quando Bia registra o pagamento do acerto, a obrigação fica liquidada e não surge uma nova despesa de R$ 27.

## Regra 6 — Conflitos de sincronização entre aparelhos

**Status: proposta**

Alterações em campos diferentes do mesmo registro devem ser conciliadas sem apagar mudanças independentes. Para alterações concorrentes no mesmo campo, o sistema deve aplicar uma política determinística e informar quando houver conflito relevante. Como proposta inicial, prevalece a última edição confirmada pelo servidor para o mesmo campo. Exclusões devem gerar um marcador de exclusão (tombstone) e prevalecer sobre edições antigas, impedindo que o registro reapareça. Restaurar um item excluído deve ser uma ação explícita do usuário.

A sincronização deve isolar os dados por conta e contexto (individual ou conjunta). Dados locais ou pendentes de uma conta nunca podem ser enviados para outra após expiração, troca de sessão ou login de outra pessoa. Pendências não sincronizadas devem ser preservadas e apresentadas ao usuário até serem enviadas ou descartadas mediante confirmação.

**Exemplos**

1. No aparelho A, o salário de uma configuração é alterado para R$ 5.000. Enquanto isso, no aparelho B, sem conexão, a cor do tema é alterada para rosa. **Resultado esperado:** após a sincronização, salário de R$ 5.000 e tema rosa permanecem salvos; a alteração de um campo não desfaz a alteração independente do outro.
2. No aparelho A, um compromisso é excluído. No aparelho B, que estava offline, existe uma edição antiga desse compromisso. **Resultado esperado:** ao sincronizar, o compromisso continua excluído; a edição antiga não o recria. Para recuperá-lo, o usuário precisa executar uma ação explícita de restauração.

---

## Decisões ainda necessárias antes da aprovação

- **Regra 1:** confirmar como o mês da data de referência deve ser projetado quando o saldo é informado no meio do mês: proporcional aos dias restantes ou por períodos mensais completos.
- **Regra 2:** confirmar se a projeção do mês atual deve considerar compromissos futuros cadastrados além da média/planejamento.
- **Regra 3:** confirmar como tratar estorno parcial e estorno recebido em mês diferente da compra.
- **Regra 4:** confirmar se parcelas importadas devem aparecer também em Dívidas, ou somente no fluxo mensal de despesas, evitando duplicidade.
- **Regra 5:** confirmar se a divisão igual é o padrão desejado e como tratar a saída de um membro com acertos em aberto.
- **Regra 6:** confirmar a política de desempate quando duas alterações do mesmo campo chegam ao servidor em sequência e se a exclusão deve sempre prevalecer até restauração explícita.

**Próximo passo:** a Giu revisa e aprova, altera ou rejeita cada proposta. Somente depois da aprovação as regras devem ser consideradas especificação válida para implementação.
