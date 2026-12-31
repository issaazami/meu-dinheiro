# Regras financeiras e de sincronização — propostas

**Status geral:** regras registradas conforme as decisões da Giu; os pontos ainda pendentes estão listados ao final.  
**Base:** `docs/REVISAO_TECNICA.md`, seção 6.  
**Escopo:** definição de comportamento do produto. Os valores dos exemplos são fictícios e não representam dados reais.

> As Regras 1, 2, 4, 5 e 6 refletem as decisões já informadas pela Giu. A Regra 3 e os pontos listados ao final ainda precisam de definição.

## Regra 1 — Guardado hoje

**Status: definição confirmada pela Giu**

“Guardado hoje” representa o saldo real informado pelo usuário. Sempre que um novo valor for informado, o sistema deve atualizar o saldo e usar o valor mais recente como ponto de partida para as próximas projeções. A atualização não deve alterar os períodos anteriores.

**Exemplos**

1. Em 15/06/2027, a pessoa informa que possui R$ 8.000. **Resultado esperado:** as próximas projeções partem desse saldo; os períodos anteriores permanecem inalterados.
2. Em 20/06/2027, a pessoa atualiza o saldo para R$ 8.500. **Resultado esperado:** as próximas projeções passam a partir de R$ 8.500; os períodos anteriores permanecem inalterados.

## Regra 2 — Período encerrado: planejado ou realizado

**Status: definição confirmada pela Giu**

Nos períodos que já aconteceram, o sistema deve recalcular os valores considerando somente o que efetivamente ocorreu e foi registrado. Os períodos futuros não devem ser alterados por esse recálculo. Quando houver diferença relevante em relação ao planejamento, o sistema deve apresentar uma observação ao usuário.

**Exemplos**

1. O planejamento de abril previa R$ 2.000 em despesas, mas os lançamentos realizados somaram R$ 2.300. **Resultado esperado:** abril é recalculado com base nos R$ 2.300 realizados, e o sistema apresenta uma observação sobre a diferença em relação ao previsto.
2. Uma despesa planejada não aconteceu. **Resultado esperado:** o período encerrado considera apenas o que realmente aconteceu; os períodos futuros permanecem como estavam.

## Regra 3 — Cartão de crédito e pagamento da fatura

**Status: parcialmente definida — falta detalhar estornos**

A despesa do cartão deve ser contabilizada uma única vez, sem duplicidade no pagamento da fatura. O pagamento da fatura deve ser registrado como liquidação de uma obrigação, sem gerar uma segunda despesa. Compras parceladas devem seguir a Regra 4: cada parcela é considerada no período correspondente. Compras não parceladas são consideradas na data da compra. Estornos devem reduzir o valor da compra correspondente e não podem ser classificados como renda comum.

**Exemplos**

1. Uma compra de R$ 300 no cartão é realizada em 05/03 e a fatura é paga em 10/04. **Resultado esperado:** R$ 300 entram nos gastos de março; o pagamento em abril não adiciona outros R$ 300 aos gastos de abril.
2. Uma compra de R$ 250 é realizada em maio e recebe um estorno integral de R$ 250 em junho. **Resultado esperado:** maio registra a compra de R$ 250 e junho registra o crédito de estorno de R$ 250, com vínculo à compra original; o total líquido da compra fica zerado. O estorno não deve ser classificado como renda comum.

## Regra 4 — Compras parceladas importadas do banco

**Status: definição confirmada pela Giu — importação automática**

A integração bancária deve identificar automaticamente compras parceladas e importar suas parcelas para o MoneYA, vinculadas à compra original e identificadas pela sequência (por exemplo, 1/6, 2/6). Cada parcela deve ser considerada no mês correspondente, sem lançar novamente o valor total da compra como uma despesa adicional. Se o banco fornecer dados incompletos, o sistema deve importar somente o que for possível identificar e sinalizar que a sequência está incompleta, sem inventar parcelas, datas ou valores. As parcelas importadas devem ficar disponíveis no controle de parcelas e dívidas, além de serem consideradas nos respectivos períodos do planejamento financeiro.

**Exemplos**

1. Uma compra de R$ 600 em seis parcelas de R$ 100, realizada em março, tem parcelas de março a agosto. **Resultado esperado:** o sistema registra R$ 100 em cada um dos seis meses, totalizando R$ 600, sem lançar mais R$ 600 como uma despesa separada.
2. O banco informa uma compra de R$ 450 em três parcelas de R$ 150, e a importação recebe apenas a parcela 2/3, referente a maio. **Resultado esperado:** a parcela de R$ 150 é registrada em maio com identificação 2/3; o sistema não cria parcelas 1/3 ou 3/3 sem dados suficientes, e sinaliza que a série está incompleta se não conseguir recuperá-las.

## Regra 5 — Conta conjunta: pagador, divisão e acerto

**Status: definição confirmada pela Giu — divisão opcional**

“Quem lançou” e “quem pagou” devem ser informações distintas. O pagador deve ser selecionável entre os membros ativos da conta conjunta. A divisão da despesa deve ser uma opção escolhida pelo usuário no lançamento. O sistema pode oferecer divisão igualitária, por percentuais ou por valores específicos, sem impor uma divisão padrão. O acerto entre membros deve ser registrado como transferência/liquidação, sem criar nova despesa. Despesas sem pagador válido devem permanecer visíveis e ser sinalizadas para correção; nunca podem desaparecer dos cálculos.

**Exemplos**

1. Ana lança uma despesa de mercado de R$ 120 e informa que Bia pagou. As duas escolhem dividir igualmente. **Resultado esperado:** cada pessoa assume R$ 60 e o acerto indica que Ana deve R$ 60 a Bia.
2. Ana lança uma despesa de R$ 90 paga por ela. As duas escolhem uma divisão personalizada: 70% para Ana e 30% para Bia. **Resultado esperado:** Ana assume R$ 63 e Bia R$ 27; o acerto indica que Bia deve R$ 27 a Ana. A divisão é escolhida no lançamento, sem padrão obrigatório.

## Regra 6 — Conflitos de sincronização entre aparelhos

**Status: definição confirmada pela Giu**

Alterações em campos diferentes do mesmo registro devem ser conciliadas sem apagar mudanças independentes. Para alterações concorrentes no mesmo campo, o sistema não deve escolher ou sobrescrever uma versão silenciosamente. Deve preservar as duas versões e apresentar o conflito ao usuário, que escolhe qual informação manter. Exclusões devem gerar um marcador de exclusão (tombstone) e prevalecer sobre edições antigas, impedindo que o registro reapareça. Restaurar um item excluído deve ser uma ação explícita do usuário.

A sincronização deve isolar os dados por conta e contexto (individual ou conjunta). Dados locais ou pendentes de uma conta nunca podem ser enviados para outra após expiração, troca de sessão ou login de outra pessoa. Pendências não sincronizadas devem ser preservadas e apresentadas ao usuário até serem enviadas ou descartadas mediante confirmação. Nenhuma versão envolvida em um conflito pode ser perdida antes da escolha do usuário.

**Exemplos**

1. No aparelho A, o salário de uma configuração é alterado para R$ 5.000. Enquanto isso, no aparelho B, sem conexão, a cor do tema é alterada para rosa. **Resultado esperado:** após a sincronização, salário de R$ 5.000 e tema rosa permanecem salvos; a alteração de um campo não desfaz a alteração independente do outro.
2. No aparelho A, um compromisso é excluído. No aparelho B, que estava offline, existe uma edição antiga desse compromisso. **Resultado esperado:** ao sincronizar, o compromisso continua excluído; a edição antiga não o recria. Para recuperá-lo, o usuário precisa executar uma ação explícita de restauração.

---

## Pontos ainda pendentes

- **Regra 3:** definir o tratamento de estorno parcial e de estorno recebido em mês diferente da compra.
- **Regra 5:** definir como tratar a saída de um membro com acertos em aberto.

Esses pontos não alteram as decisões já registradas, mas precisam ser definidos antes de implementar os respectivos cenários.
