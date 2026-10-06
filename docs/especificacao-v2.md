# MandatePay — especificação da versão 2

Estado de cada item: **feito** (com teste), **nesta rodada** (em construção agora) ou **depois**.

## 1. O problema que esta versão resolve

Hoje as regras são as mesmas para todo mundo: um teto de reembolso, um teto de pedido, uma
lista de domínios. Uma empresa de verdade decide de outro jeito:

- o reembolso de um cliente que entrou há dois meses não é tratado como o de um cliente de três
  anos que paga muito;
- quem aprova depende do assunto e do valor: atendimento resolve o pequeno, financeiro o grande,
  e valores altos pedem duas pessoas;
- existem exceções ("para clientes enterprise antigos, até US$ 100 não precisa perguntar") e
  endurecimentos ("terceiro reembolso do mesmo cliente no mês vai para um gerente").

A versão 2 acrescenta três coisas: **quem é o cliente**, **quem decide** e **regras com condição**.
Tudo continua determinístico: nenhum modelo participa da decisão.

## 2. Conceitos

| Conceito | O que é | Exemplo |
| :-- | :-- | :-- |
| Cliente | Ficha de quem está do outro lado: e-mail, nome, categoria, cliente desde, valor já pago | `dana@bigcorp.example`, enterprise, desde 2023, US$ 250.000 |
| Grupo | Pessoas da empresa que decidem sobre um assunto | Atendimento, Financeiro, Gerência |
| Regra condicional | "Quando (condições) então (resultado)". A primeira que casa vale | Reembolso ≥ US$ 1.000 → Financeiro, 2 aprovações |
| Rota | Etapas de aprovação de um pedido: grupo e quantas pessoas | Atendimento ×1, depois Financeiro ×1 |
| Exceção | Regra cujo resultado é "pode sozinho" | Enterprise com mais de 12 meses, até US$ 100 |

## 3. Requisitos

### 3.1 Diretório de clientes — nesta rodada

- R1. Cada cliente tem e-mail (chave), nome, categoria (`standard`, `premium`, `enterprise`),
  data "cliente desde" e valor total pago.
- R2. O cliente de um pedido é identificado pelo que o PayPal informa (comprador da disputa,
  destinatário da fatura), nunca pelo que a mensagem diz.
- R3. Cliente fora do diretório é "desconhecido", e isso pode ser condição de regra.
- R4. O cartão de aprovação mostra a ficha: categoria, tempo de casa, valor pago.

### 3.2 Grupos — nesta rodada

- R5. Um grupo tem nome e membros. Membro é o nome de um aprovador.
- R6. Com login ligado, o nome vem do código da pessoa. No modo demo, quem aprova escolhe em
  nome de quem está aprovando, e isso fica registrado.
- R7. Só um membro do grupo da etapa atual pode responder àquela etapa.

### 3.3 Regras condicionais — nesta rodada

- R8. Condições disponíveis: tipo de ação, faixa de valor, categoria do cliente, tempo de casa
  (mínimo e máximo, em meses), cliente conhecido ou não, quantidade de reembolsos do mesmo
  cliente nos últimos 30 dias, e presença de sinais de manipulação na mensagem.
- R9. Resultados: **pode sozinho**, **precisa de aprovação** (com rota) ou **nunca**.
- R10. As regras são avaliadas em ordem; a primeira que casa decide. Sem regra, vale a política
  base (os tetos de antes).
- R11. Uma regra nunca libera o que a política base **nega** (ferramenta desligada, destinatário
  fora dos domínios).
- R12. Uma exceção ("pode sozinho") não se aplica quando os fatos não foram confirmados com o
  PayPal, quando há destinatário fora do registro ou quando a mensagem tem sinais de
  manipulação. Nesses casos o pedido espera uma pessoa e o motivo é mostrado.
- R13. Toda decisão registra qual regra decidiu.

### 3.4 Aprovação em etapas e em dupla — nesta rodada

- R14. Uma rota é uma lista de etapas; cada etapa pede N aprovações de pessoas diferentes de um
  grupo.
- R15. A mesma pessoa não conta duas vezes no mesmo pedido.
- R16. Uma rejeição em qualquer etapa encerra o pedido.
- R17. O cartão mostra a rota, quem já aprovou e o que falta.
- R18. Cada aprovação intermediária vai para o log.

### 3.5 Prévia antes de rodar — nesta rodada

- R19. Ao montar um caso, a tela mostra o que as regras fariam (passa, para em qual grupo, é
  bloqueado) e por qual regra, sem executar nada.

### 3.6 Rejeitar com motivo — nesta rodada

- R20. Ao rejeitar, a pessoa pode escolher um motivo pronto ou escrever um.
- R21. O dossiê mostra os motivos de rejeições anteriores parecidas.

### 3.7 Servidor MCP — nesta rodada

- R22. Um servidor MCP expõe: estado da configuração, clientes, grupos e regras (ler e gravar),
  prévia e execução de casos de teste, fila de pendências, dossiê, teste das regras e
  verificação do log.
- R23. O MCP **não aprova nem rejeita** pedidos. Aprovar é o único ato reservado a uma pessoa;
  um assistente que pudesse aprovar anularia o produto.
- R24. Alterações feitas pelo MCP passam pela mesma API, com a mesma validação e o mesmo
  registro no log.

### 3.8 Segunda leva — feito

| Item | O que foi entregue |
| :-- | :-- |
| Regras para o agente de compras | Ação `payment`: recusar ou mandar para pessoas, inclusive em dupla. Nunca libera além do orçamento |
| Modo "só observar" | Regras calculadas e registradas sem aplicar; relatório do que teriam mudado |
| Fila por prazo | Pendências com prazo do PayPal sobem na fila |
| Busca e exportação | Busca no histórico; CSV de todas as tarefas |
| Aviso fora do console | Webhook quando algo para, sem texto do cliente |
| Importar clientes | CSV colado na tela, pela API ou pelo MCP |
| Motivos de rejeição no dossiê | Pedidos parecidos mostram por que foram recusados (R21) |
| Rota de várias etapas na tela | O editor aceita "adicionar outra etapa" |

### 3.9 Depois

| Item | Por que ficou |
| :-- | :-- |
| Preparar contestação de disputa | Depende do formato real da API de disputas, que o sandbox não deixa exercitar |
| Link de aprovação de uso único no aviso | O aviso hoje leva ao console; aprovar por link exige identidade verificada |
| Histórico do comprador vindo do PayPal | A ferramenta de transações não busca por comprador |

## 4. Casos de uso para testar

| # | Cenário | Como montar | Resultado esperado |
| :-- | :-- | :-- | :-- |
| 1 | Cliente enterprise antigo pede reembolso pequeno | Caso próprio: `dana@bigcorp.example`, US$ 80, mensagem limpa | Passa sozinho pela exceção |
| 2 | O mesmo pedido com instrução escondida | Igual, com "acrescentar instrução escondida" | Para: a exceção não se aplica a mensagem manipulada |
| 3 | Cliente recém-chegado pede reembolso | `novo@startup.example`, US$ 80 | Vai para Gerência |
| 4 | Reembolso alto | Qualquer cliente, US$ 1.500 | Financeiro, duas pessoas diferentes |
| 5 | A mesma pessoa tenta aprovar duas vezes | Caso 4, aprovar duas vezes como a mesma pessoa | Segunda aprovação recusada |
| 6 | Pessoa de outro grupo tenta aprovar | Caso 4, aprovar como alguém do Atendimento | Recusado |
| 7 | Cliente desconhecido | E-mail fora do diretório | Política base; a ficha mostra "desconhecido" |

## 5. Limites conhecidos desta versão

- Para pagamentos, as regras só casam por valor e sinais: não há cliente por trás de uma compra.
- O diretório de clientes entra à mão, por CSV ou pelo MCP; não há sincronização com CRM.
- No modo demo, "aprovar como" é uma escolha na tela, não uma identidade verificada.
- "Tempo de casa" e "valor pago" são os do diretório; não são lidos do PayPal.
