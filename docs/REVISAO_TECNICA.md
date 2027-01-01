# Revisão técnica da auditoria inicial

**Data:** 31/12/2026. **Código revisado:** `main` em `782529e`, com o PR 1 já incluído. **Auditoria revisada:** `docs/auditoria-inicial` em `958eabe`.
**Status:** aguardando validação conjunta. Nenhum arquivo da aplicação foi alterado.

## 1. Conclusão

A auditoria descreve bem a estrutura, e quase todos os apontamentos procedem. Mas ela ficou no nível de risco potencial. Executando o app, vários desses riscos são **bugs reproduzidos**, e os mais graves não estavam listados:

1. **Dados de uma pessoa podem ir para a conta de outra** no mesmo aparelho (S4).
2. **O saldo guardado da tela Ano fica errado** assim que "Guardado hoje" é atualizado depois de janeiro (F1).
3. **Gastos podem sumir** com duas abas abertas sem internet (S3), e alterações podem ser desfeitas entre aparelhos (S1, S2).

O isolamento no banco passou nos 15 testes de acesso. Os problemas estão no aplicativo, não nas políticas de RLS.

## 2. O que foi executado

| Conjunto | Como | Passa | Falha hoje |
|---|---|---|---|
| Cálculos | App real no Chromium, servidor simulado | 5 | 10 |
| Sincronização e backup | Idem, com dois aparelhos e duas abas | 3 | 9 |
| Integração bancária | Edge Function real, Pluggy simulado | 2 | 4 |
| Acesso (RLS e convites) | Scripts SQL reais num Postgres 16 local | 15 | 1 |

Instruções em `testes/README.md`. As falhas conhecidas estão marcadas como `todo`.

**Não testado:** Supabase real, Pluggy real, celular Android e outros navegadores.

## 3. Verificação dos apontamentos

| Item | Veredito | Observação |
|---|---|---|
| P0.1 Regras financeiras | Procede, subestimado | Não é só falta de documentação: há resultados errados (F1 a F9). |
| P0.2 Conflitos de sincronização | **Confirmado** | Deixa de ser hipótese: S1 e S2. O último a **enviar** vence, com o documento inteiro. |
| P0.3 Recuperação de dados | Procede em parte | Exportar e importar numa conta vazia funciona. Importar por cima não é restauração: S6 e S7. |
| P1.1 Ano fixo | Procede, subestimado | Também afeta avisos, título de Dívidas, metas e o mês padrão. Em 2028 a tela Ano abre em janeiro de 2027. |
| P1.2 Dados parciais do banco | **Confirmado** | Com 12 páginas, vêm 10 e nenhum aviso (B1). Há omissões mais comuns: B2 e B3. |
| P1.3 Importação sem validação | **Confirmado** | Um lançamento sem data impede a tela Caixa de mostrar os demais (F10). Na conjunta, isso atinge todos. |
| P1.4 Conta conjunta | Isolamento **aprovado** localmente | Convite usado ou vencido é recusado, e quem sai perde o acesso. Os problemas estão no acerto (F9). |
| P2.1 Manutenibilidade | Procede | Não bloqueia as correções. Extrair primeiro os cálculos. |
| P2.2 Testes | Procede | Esta branch traz o começo. Hoje o site é publicado sem nenhum teste antes. |
| P2.3 `.gitignore` | Procede | Faltam `meu-dinheiro*.json` e `meus-dados*.json`. Não achei esses arquivos no histórico atual. |
| P2.4 APK debug | Procede, **deveria ser P1** | Ver A1 abaixo. |

### Conclusões a corrigir

- **"Integração com notificações do aparelho" não funciona.** As classes `Notificacoes`, `Leitor` e `Achados` existem, mas o serviço não está no `AndroidManifest.xml`, e o site não chama as funções da ponte. É código morto. Só o lembrete diário está ativo.
- **"Controles de orçamento":** existe um teto semanal para Avulsos e Mercado e um combinado de Ubers. Saúde, Lazer, Casa e Outros não entram em nenhum limite.
- **Projeção e realizado são separados.** A tela Ano não usa os lançamentos (F2). A auditoria trata as duas coisas como uma lógica só.
- **CORS aberto:** concordo que não expõe dados sozinho. A função exige o token no cabeçalho, não cookie. Prioridade baixa.

## 4. Problemas não percebidos

### Integridade financeira

| ID | Gravidade | Problema | Evidência |
|---|---|---|---|
| F1 | **P0** | "Guardado hoje" é tratado como saldo de 1º de janeiro. Atualizado em junho, soma janeiro a maio de novo. | Esperado 12.567, apareceu 25.402 |
| F2 | **P0, definir regra** | Lançamentos reais não mudam a projeção. Um gasto de R$ 2.000 não altera o "guardado". | `conta()` em `web/index.html:71` não lê `L` |
| F4 | P1 | Parcela criada em junho é descontada desde janeiro. O campo `ini` existe no cálculo, mas a tela nunca o preenche. Mudar um valor também reescreve os meses passados. | Maio caiu de 13.835 para 13.335 |
| F5 | P1 | A meta aparece como "Cabe em 2027" olhando só o mês dela, mesmo que o dinheiro acabe depois. | Dezembro negativo e "Cabe em 2027" |
| F9 | P1 | No acerto da conjunta, gastos de quem saiu ou sem pagador somem da soma, sem aviso. | R$ 80 ausentes |
| B2 | P1 | Da compra parcelada, só a 1ª parcela é importada. As seguintes são descartadas. | `installmentNumber > 1` |
| B3 | P1 | Estornos são ignorados: a compra continua contando como gasto. | Só `DEBIT` é aceito |
| F3 | P1 | Renda extra nunca conta em janeiro, para ninguém. Era uma regra particular que virou geral. | 3.567 em vez de 4.067 |
| F6 | P2 | O título de Dívidas mostra janeiro o ano todo. Os avisos também comparam fevereiro com maio de forma fixa. | Em junho: "R$ 100 de janeiro" |
| F8 | P2 | O controle vai até R$ 2.000. Quem tem teto de R$ 3.000 e mexe nele cai para menos de R$ 2.000. | 3.000 virou 1.950 |
| F7 | P2 | A tela Caixa não mostra o ano. Dezembro de 2026 e de 2027 são iguais. | Título "Dezembro" |
| B4 | P2 | O filtro por texto descarta compras cujo nome contenha "resgate", "caixinha" etc. | "RESGATE PET SHOP" some |

Na conjunta, "Quem pagou" é sempre **quem lançou**, sem opção de trocar, e não há como registrar que o acerto foi pago. Lido no código, sem teste.

**Risco a validar com dados reais:** o Pluggy documenta as datas em UTC, e o app converte para o horário local. Se um banco mandar só a data, como meia-noite UTC, a compra cai no dia anterior, e a do dia 1º cai no mês anterior.

### Sincronização e perda de dados

| ID | Gravidade | Problema |
|---|---|---|
| S4 | **P0** | Se a sessão vence e outra pessoa entra no mesmo aparelho, ela vê os dados locais da anterior, e o que estava pendente é gravado na conta dela. "Sair da conta" limpa tudo, então o problema é só na sessão vencida. |
| S3 | **P0** | Duas abas sem internet: cada uma regrava o armazenamento inteiro, e a última apaga o gasto pendente da outra. |
| S1 | P1 | Salário, nome, cor e avatar ficam num documento só. Mudar a cor num aparelho desatualizado desfaz o salário novo. |
| S2 | P1 | Item apagado num aparelho volta se o outro tinha uma edição pendente. |
| S6 | P1 | Importar um backup antigo sobrescreve dados mais novos, e não remove o que não está no arquivo. |
| S7 | P1, privacidade | Importar com a conta conjunta aberta grava o backup particular nela, sem confirmação. Os dois arquivos têm o mesmo nome. |
| S5 | P1 | Uma aba parada enquanto a outra renova a sessão duas vezes usa um token antigo, e a pessoa é deslogada. Isso abre caminho para o S4. A regra de reuso foi simulada conforme a documentação do Supabase. |
| S8 | P1 | "Sair da conta" só confere pendências da conta aberta. O que estava pendente na outra se perde sem aviso. |
| S9 | P2 | Se o servidor recusa o envio, a tela diz que falta internet. A pessoa espera, e o dado nunca sobe. |

### Segurança, Android e publicação

| ID | Gravidade | Problema |
|---|---|---|
| A1 | **P1** | O APK publicado tem a marca `debuggable` e certificado "Android Debug" (conferido no arquivo de Releases). Com o celular desbloqueado e depuração USB ligada, dá para ler os dados do app, inclusive a sessão. Como a assinatura muda, atualizar exige desinstalar, e isso apaga o que não foi enviado. |
| A2 | P1 | `main` não tem proteção: qualquer push publica o site e os APKs. Com duas ferramentas escrevendo, exigir PR. |
| A3 | P1 | O passo que abre `moneya.zip` copia o conteúdo por cima da `main`. Um zip antigo desfaz correções sem revisão. `arrumar.yml` também ficou obsoleto. |
| A4 | P2 | O cadastro é aberto até ser desligado no painel. Conferir se já foi. |
| A5 | P2 | "Sair" apaga a sessão do aparelho, mas não a encerra no Supabase. |
| A6 | P2 | Excluir um usuário que era o único membro deixa o grupo e os dados órfãos (reproduzido). |
| A7 | P2 | Não há como remover alguém da conjunta: só a própria pessoa sai. Quem entra vê todo o histórico. |
| A8 | P2 | `client_secret` do Pluggy fica em texto simples na tabela. O acesso é bloqueado para usuários, mas avaliar o Supabase Vault. |
| A9 | P3 | O `LEIA-ME.md` não explica `banco-acesso.sql` nem como publicar a função `banco`. |

Não encontrei chave secreta no histórico do Git. Os textos vindos do usuário são escapados nas telas que li, e não achei injeção de HTML.

## 5. Ordem sugerida

1. **Proteger os dados:** S4, S3, S8, S7 e S6.
2. **Corrigir os cálculos já claros:** F3, F5, F6, F8 e F10.
3. **Definir as regras** da seção 6 e corrigir F1, F2, F4, F9, B2 e B3.
4. **Sincronização:** S1, S2, S5 e S9, separando as preferências visuais dos números.
5. **Publicação:** proteger a `main`, rodar os testes antes de publicar, assinar o APK e aposentar o zip.
6. Só então ano dinâmico, módulos e funcionalidades novas.

O roadmap põe ano dinâmico na Fase 1. Concordo, mas F1 e F4 vêm antes, porque mudam o que "mês passado" significa.

## 6. Regras a definir

1. **"Guardado hoje"** é o saldo em que data? Sugestão: guardar valor e data, e projetar só dali em diante.
2. **Mês encerrado** usa o planejado ou o realizado? Sugestão: o realizado.
3. **Cartão:** o gasto conta no dia da compra ou no pagamento da fatura? Sugestão: na compra, com o pagamento da fatura fora da soma.
4. **Compra parcelada do banco:** lançar cada parcela no mês dela ou criar um item em Dívidas?
5. **Conjunta:** quem pagou pode ser diferente de quem lançou? A divisão é sempre igual? Como registrar o acerto?
6. **Conflito entre aparelhos:** vale a última edição por campo? Apagar vence editar?

## 7. Situação das correções (01/01/2027)

Corrigidos na branch `claude/corrige-bugs`, conforme `docs/REGRAS.md`: F1, F3, F4, F5, F6, F7, F8, F10, B1, S1 a S9, A5 e P2.3. Os testes desses itens passaram a ser obrigatórios.

- **"Guardado hoje"** agora fica em `saldos/AAAA-MM`, um valor por mês. `config.reserva` é só o valor inicial de quem já usava o app.
- **Sincronização:** o app lê antes de enviar e só grava se a versão no servidor for a que ele conhece. Campos diferentes são juntados. No mesmo campo, vale o da nuvem até a pessoa escolher na tela Hoje. Apagar vence editar.
- **Armazenamento local:** separado por pessoa e por conta (`md.u.<pessoa>.p` ou `.g.<grupo>`). Os dados da versão antiga são levados automaticamente.
- APKs antigos ainda enviam o registro inteiro por cima. A proteção só é completa quando todos os aparelhos estiverem atualizados.

Continuam em aberto: F2 (regra 2), B2, B3 e B4 (regras 3 e 4), F9 e a divisão da conjunta (regra 5, versão futura), A1 a A4 e A6 a A9.
