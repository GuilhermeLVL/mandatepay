# 01. O produto, o público e a decisão que falta

## O que o produto é, em uma frase

Uma camada de controle entre agentes de IA e uma conta PayPal: o agente propõe um pagamento ou
uma ação, regras fixas decidem (passa, para, nunca), e o que para espera uma pessoa aprovar com
os fatos na frente.

## O que os documentos dizem contra o que as telas dizem

| Pergunta | Documentos (`README.md`, `docs/`) | Primeiras duas telas (teste em `evidence/primeira-impressao-antes.md`) |
| :-- | :-- | :-- |
| O que é | Claro e repetido: "Agents propose; fixed rules decide; anything outside the rules stops and waits for a person." | Entendido pelos dois leitores. A frase da página inicial funciona. |
| Para quem | Três públicos ao mesmo tempo: "a person who delegates purchases" (`spec.md`), "the person who approves" (README), "developers: one call in front of the PayPal Agent Toolkit" (README, `devpost-draft.md`), e avaliadores do hackathon (`roteiro-video.md`). | **Nenhuma tela diz.** Um leitor chutou "negócio ou desenvolvedor", o outro "público técnico". |
| Dois agentes | Centrais: agente que compra e agente de atendimento. | Aparecem de passagem no passo 1 de "How it works", "nunca apresentados". |
| PayPal | No título do projeto. | Ausente da página inicial; só aparece na segunda tela. |
| O que acontece ao aprovar | Detalhado (aprovação presa aos fatos, execução única, prova assinada). | "Isso não está escrito em lugar nenhum." |
| É um serviço ou um software que eu rodo | Software que você roda (`uv run`, `npm run dev`). | Confuso: "This server" soa a quem instalou. |
| Aonde o console abre | README diz as duas coisas: "opens on the Inbox" e "opens with a four-step guide". | Abre numa boas-vindas dentro de "Test", não na Inbox, que é o primeiro item do menu. |

Leitura: a ideia do produto chega. O que não chega é **para quem ele é e em que papel a pessoa
está agora** (visitante vendo uma demonstração, dono configurando, ou alguém aprovando de
verdade). O console tenta servir os três de uma vez, e é daí que vêm duas cascas convivendo: a
guiada, de quem vê uma vez, e a de caixa de entrada, de quem trabalha todo dia.

## Três públicos possíveis

Níveis de corte: **(a)** só reorganizar e fundir; **(b)** tirar da interface o que está pela
metade ou fora da tarefa principal, mantendo os dois agentes, os três idiomas, o guia e a página
inicial; **(c)** o que a evidência apoiar.

### 1. Quem aprova (dono ou operador de um negócio que usa agentes)

- **Tarefa principal:** decidir, com segurança, os pedidos que pararam; de vez em quando ajustar uma regra.
- **Tela de abertura:** a caixa de entrada.
- **Casca:** console com barra lateral.
- **O que isso torna central:** o cartão de decisão (o que vai ser executado, com que dinheiro, o que é fato do PayPal e o que é texto que o agente leu), a prova, as regras em linguagem de negócio.
- **O que sairia:** (a) nada; a jornada guiada vira uma seção "Demonstração". (b) o percurso em quatro passos como casca à parte, a página "Audit log" como tela própria (vira aba de Activity), metade do guia. (c) também a página inicial de marketing e os tutoriais de configuração, que são para quem instala.

### 2. Quem avalia uma vez (jurado, investidor, colega que recebeu o link)

- **Tarefa principal:** entender em três minutos o que é e ver uma tentativa de fraude ser barrada.
- **Tela de abertura:** o percurso guiado, começando por um exemplo.
- **Casca:** guiada em tela cheia, como no protótipo `design/versao-b-guiado.html`.
- **O que isso torna central:** a história (página inicial, quatro passos, resultado), os exemplos prontos, o roteiro do vídeo.
- **O que sairia:** (a) nada; a caixa de entrada vira o passo "Decide". (b) a barra lateral de seis seções, a edição de grupos e clientes, "What if", importação de CSV. (c) também Setup e a maior parte de Rules: viram leitura, não edição.

### 3. Quem integra (desenvolvedor que põe o guard na frente do PayPal Agent Toolkit)

- **Tarefa principal:** escrever regras e prová-las contra mensagens hostis antes de ligar um agente.
- **Tela de abertura:** Rules, com o teste das regras ao lado.
- **Casca:** console com barra lateral.
- **O que isso torna central:** o editor de regras, o autoteste ("0 of 6"), Setup, o servidor MCP, a linha `protect(...)`.
- **O que sairia:** (a) nada. (b) a página inicial narrativa e a boas-vindas viram um README dentro do app. (c) a caixa de entrada como tela de abertura e os atalhos de aprovação.

## Recomendação

**Público 1, com o público 2 atendido por uma porta de entrada dentro da mesma casca.**

- O que o produto promete e o que o backend de fato faz bem (aprovação presa aos fatos, rota por grupo, prova assinada) é a ferramenta de quem aprova. É também o que continua fazendo sentido se o hackathon não acontecer.
- Quem avalia precisa ver exatamente essa ferramenta funcionando. Uma demonstração guiada que usa as telas reais (e não uma segunda casca) serve aos dois e elimina a duplicidade.
- O público 3 é atendido por Rules e Setup, que já existem, sem virar a abertura.

Peso contra: a elegibilidade no PayPal AI Hackathon está em aberto (`docs/backlog.md`,
`docs/devpost-draft.md`). Se o único objetivo for o vídeo de três minutos, o público 2 com a casca
guiada é o caminho mais curto, e o protótipo que você aprovou olhando já é essa casca. A decisão é
sua.

## Gabarito do teste da primeira impressão

Está em `evidence/primeira-impressao-pedido.md`, com o pedido exato. Resultado de hoje: 4 de 5 nos
dois idiomas; o fato que ninguém soube dizer é **para quem é**.
