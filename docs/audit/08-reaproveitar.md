# Conceito: agentes sem reinventar a roda

Protótipo clicável: `design/v3/agentes.html` (Agentes, Novo agente, Ligar).

## A posição que decorre da pesquisa

O MandatePay não deve ser um construtor de agentes. Quem faz isso bem já existe, é gratuito e muda rápido. O nosso lugar é o ponto de controle entre o agente e o PayPal, e o trabalho é **encaixar nesse ponto qualquer agente feito com as ferramentas padrão**, com o menor atrito possível.

Para o usuário isso vira três coisas:

1. **Agentes prontos**, montados sobre os exemplos oficiais de cada fornecedor, já com a guarda ligada e um pacote de regras.
2. **Uma linha** para ligar um agente que ele já tem, em qualquer framework.
3. **Formatos abertos** para tudo o que ele cria aqui (agentes, regras, autorizações), para que nada fique preso ao MandatePay.

## O que já temos e vale mais do que parece

`mandatepay_guard.protect(toolkit.get_paypal_api(), ...)` intercepta o ponto único por onde passam todos os adaptadores do PayPal Agent Toolkit em Python (`docs/guard.md`). Ou seja: LangChain, OpenAI Agents SDK, CrewAI e os outros adaptadores Python do toolkit já estão cobertos por uma linha. O que falta é o resto do mundo: TypeScript, Claude Agent SDK e quem usa o PayPal por MCP sem escrever código.

## O que reaproveitar, por necessidade

A coluna "Licença" traz o que a pesquisa confirmou. Onde está "confirmar", é o que eu sei de memória e precisa ser conferido no repositório antes de adotar.

### Construir e rodar o agente

| Necessidade | Reaproveitar | Licença | Como encaixa | O que ajustar |
| :-- | :-- | :-- | :-- | :-- |
| Laço do agente, subagentes, permissões | **Claude Agent SDK** (Python e TypeScript) | confirmar | O gancho `PreToolUse` é o lugar exato da guarda: roda antes de cada ferramenta e pode permitir, negar ou pedir uma pessoa | Escrever o adaptador `mandatepay.claude.guard()` |
| Outros frameworks | **OpenAI Agents SDK**, **LangGraph**, **Vercel AI SDK**, **CrewAI** | abertos; confirmar cada um | O PayPal Agent Toolkit já tem adaptador para todos | Em Python já funciona; falta a versão TypeScript da guarda |
| Ferramentas do PayPal | **PayPal Agent Toolkit** e o **MCP hospedado do PayPal** (`mcp.paypal.com`, `mcp.sandbox.paypal.com`) | toolkit aberto | Continuar usando; não reimplementar nenhuma chamada | Acompanhar as ferramentas novas (assinaturas, rastreio) |
| Pausar e retomar com uma pessoa | **`interrupt()` do LangGraph**, que o backend já usa | MIT; confirmar | Um pedido parado vira um interrupt no agente do usuário | Devolver a decisão no formato que o LangGraph espera |
| Exemplos de agente | **anthropic-quickstarts** (agente de atendimento), **exemplos do AP2** (agente de compras), exemplos do toolkit do PayPal | confirmar; AP2 é Apache 2.0 | São a base dos "agentes prontos" | Ligar a guarda, trocar dados de exemplo, juntar o pacote de regras |

### Descrever o agente e ensinar o assistente

| Necessidade | Reaproveitar | Como encaixa |
| :-- | :-- | :-- |
| Empacotar o que um agente sabe fazer | **Agent Skills** (`SKILL.md`), padrão aberto desde dezembro de 2025 e adotado por Claude, Cursor, Copilot, Codex, Gemini CLI e outros | Cada agente pronto traz as suas skills. O usuário edita um arquivo de texto, não um formato nosso |
| Criar skills com qualidade | **skill-creator**, do repositório `anthropics/skills` | É a ferramenta que os usuários usam para escrever as próprias skills; não criamos editor |
| Fazer o assistente operar o MandatePay | Uma **skill do MandatePay** distribuída como plugin | Ensina qualquer assistente compatível a criar regras, simular pedidos e instalar modelos pelo nosso MCP |
| Ligar assistentes | **MCP com OAuth 2.1**, que a especificação de março de 2026 fixou para servidores remotos | É o "Ligar assistente" do conceito de chaves |

### Sem código: o gateway

O PayPal publica um servidor MCP hospedado. Se o MandatePay expuser **o mesmo conjunto de ferramentas num endereço seu**, repassando ao PayPal só o que as regras deixarem, qualquer cliente MCP fica protegido trocando uma URL. Não exige SDK, framework nem código do usuário. É o caminho de menor atrito e o que mais amplia quem pode usar o produto.

### Autorização e pagamento

| Necessidade | Reaproveitar | Licença | Como encaixa |
| :-- | :-- | :-- | :-- |
| Formato do orçamento assinado | **AP2** (Google, com PayPal entre os parceiros): mandatos de intenção, carrinho e pagamento como credenciais verificáveis | Apache 2.0 | O nosso "mandate" é a mesma ideia com formato próprio. Emitir e aceitar o formato do AP2 torna o orçamento válido fora do MandatePay |
| Checkout por agente | **ACP** (OpenAI e Stripe) | Apache 2.0 | Só se formos além do PayPal; por ora, acompanhar |

### Regras

| Necessidade | Reaproveitar | Licença | Como encaixa |
| :-- | :-- | :-- | :-- |
| Linguagem das condições | **CEL** (Common Expression Language) | Apache 2.0; confirmar | É o que o modo "Código" do editor mostraria. Evita inventar e manter uma linguagem |
| Construtor visual de condições | **react-querybuilder** | MIT; confirmar | É o bloco "Quando" do editor, com "e", "ou" e grupos, e exporta para CEL |
| Permissões de chaves | **Cedar** ou uma tabela simples | Apache 2.0; confirmar | Só vale se as permissões crescerem; para seis recursos, uma tabela resolve |

### Segurança e teste

| Necessidade | Reaproveitar | Como encaixa | Cuidado |
| :-- | :-- | :-- | :-- |
| Detectar mensagem manipulada | **Llama Prompt Guard 2** (classificador pequeno, roda em CPU) ou **LlamaFirewall** | Mais uma fonte de "sinal" para as regras | Hoje nenhuma IA participa da decisão. Um classificador só pode **acrescentar** motivo para parar, nunca liberar. Licença própria da Meta: confirmar |
| Atacar as próprias regras | **promptfoo** (red team) | Amplia o "Teste estas regras", que hoje tem oito mensagens fixas | Rodar contra o modo simulado |

### Infraestrutura de produto

| Necessidade | Reaproveitar | Como encaixa | Cuidado |
| :-- | :-- | :-- | :-- |
| Webhooks | **Standard Webhooks** (especificação e bibliotecas de assinatura, Apache 2.0) | Os eventos `request.stopped` e afins seguem o padrão; o cliente verifica com biblioteca pronta | |
| Chaves de API | **Unkey** (auto-hospedável) ou tabela própria | Emissão, permissões, ritmo e uso por chave | Traz um serviço a mais para operar; confirmar a licença. Para começar, tabela própria com o desenho do conceito de chaves |
| Referência de API | O `openapi.json` que já exportamos, numa ferramenta de documentação | Página de referência navegável e exemplos por linguagem | |

## O que não reaproveitar

- **O motor de decisão.** É o produto. Fica nosso, pequeno, determinístico e testado.
- **Um orquestrador visual de agentes.** Existem vários, e nenhum é o motivo de alguém nos procurar.
- **Hospedar o agente do usuário.** Rodar código e modelo de terceiros muda o risco e o custo. Recomendo não entrar nisso agora.

## Ordem sugerida

1. **Agentes prontos sobre o que já funciona.** Dois ou três repositórios de exemplo em Python, feitos sobre os quickstarts oficiais, com `protect()` e um pacote de regras. Não exige nada novo no backend.
2. **A skill do MandatePay** para assistentes, sobre o MCP que já existe.
3. **Gateway MCP**, que abre o produto para quem não programa. Depende das chaves.
4. **Adaptadores** para Claude Agent SDK e TypeScript.
5. **Formato AP2** no orçamento assinado.
6. **CEL e react-querybuilder**, junto com a abertura das regras.

## Decisões que são suas

- **Dependências novas.** Até aqui a regra do projeto era não acrescentar nenhuma. Reaproveitar significa acrescentar, com critério: licença permissiva, mantenedor ativo, e uma só por necessidade.
- **Classificador de manipulação.** Aceitar um modelo como fonte de sinal mexe na frase "nenhuma IA participa da decisão". Recomendo aceitar só como motivo para parar, e dizer isso com todas as letras.
- **Hospedar agentes.** Recomendo que não.

## Fontes

- [Agent Skills: visão geral e adoção](https://inference.sh/blog/skills-agent-skills-overview) e [repositório anthropics/skills](https://www.beri.net/learning/anthropics-skills-github-repo)
- [Claude Agent SDK: documentação](https://code.claude.com/docs/en/agent-sdk.md)
- [AP2: site do protocolo](https://ap2-protocol.org/index.md) e [explicação](https://eco.com/support/en/articles/15192002-ap2-protocol-explained-google-s-agentic-commerce-standard-2026)
- [ACP: documentação da Stripe](https://docs.stripe.com/agentic-commerce/protocols/acp)
- [PayPal Agent Toolkit e servidor MCP](https://paypal.gitbook.com/agent-toolkit-and-mcp-server) e [página de desenvolvedor](https://developer.paypal.com/limited-release/agent-toolkit/)
- [Stripe Agent Toolkit](https://mcpservers.org/servers/stripe/agent-toolkit)
- [LangChain: pessoa no circuito](https://docs.langchain.com/oss/python/langchain/frontend/human-in-the-loop) e [Agent Inbox](https://docsearch.algolia.com/mcp/docs/repo/langchain-ai/agent-inbox)
- [MCP com OAuth 2.1](https://mcp.directory/blog/oauth-21-for-remote-mcp-servers-streamable-http-explained-2026) e [guia do GitHub](https://github.blog/ai-and-ml/generative-ai/how-to-build-secure-and-scalable-remote-mcp-servers/)
- [Standard Webhooks](https://www.svix.com/blog/standard-webhooks/)
- [Unkey](https://providers.apievangelist.com/providers/unkey/)
- [Llama Prompt Guard 2](https://console.groq.com/docs/model/llama-prompt-guard-2-86m) e [LlamaFirewall](https://arxiv.org/pdf/2505.03574)
- [promptfoo: red team](https://www.promptfoo.dev/docs/guides/llm-redteaming)
