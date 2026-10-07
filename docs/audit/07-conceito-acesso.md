# Conceito: chaves e acesso

Protótipo clicável: `design/v3/acesso.html` (Chaves, Nova chave, Chave criada, Ligar assistente).

## Como é hoje

- Não existe chave de API. Qualquer um que alcance o servidor chama qualquer endpoint.
- O que existe são **códigos pessoais**, opcionais, configurados no servidor: um código por pessoa, enviado como `Authorization: Bearer <código>`. Servem para saber quem aprovou. Não têm permissões, validade nem registro de uso.
- O servidor MCP roda na máquina de quem usa e fala com a API usando o código de uma pessoa, lido de uma variável de ambiente. Quem liga o assistente ganha tudo o que aquela pessoa pode.
- Apagar os dados de demonstração pede um cabeçalho de confirmação (`X-Confirm`), que é uma trava contra acidente, não contra intenção.

Para um produto que promete segurar o dinheiro, é o ponto mais fraco: o agente que pede e a pessoa que aprova podem usar a mesma credencial.

## O que quem faz bem faz

- **Stripe.** Chaves restritas: por recurso, sem acesso, leitura ou escrita. Prefixo que diz o ambiente (`sk_test_`, `sk_live_`), segredo mostrado uma vez, rotação com prazo de convivência entre a chave velha e a nova, registro de uso por chave.
- **GitHub.** Tokens de escopo fino com validade obrigatória, limitados a repositórios escolhidos, e a tela diz em palavras o que o token pode.
- **MCP remoto.** O padrão atual é o cliente abrir o login do serviço no navegador (OAuth), e a pessoa escolher o que concede. Não há segredo para copiar para um arquivo de configuração.
- **Em comum.** Menor privilégio como padrão, modelos prontos por caso de uso, e a verificação de que funcionou logo depois de criar.

## O conceito

**Quatro portas de entrada, pelo caso de uso.** A tela não começa por "criar chave", começa pelo que a pessoa quer fazer: ligar um agente, ligar um assistente, aplicar regras pelo git, só olhar. Cada uma já vem com as permissões certas.

**Permissões por recurso, ler e escrever.**

| Recurso | Ler | Escrever |
| :-- | :-- | :-- |
| Pedidos | Os que a chave enviou, ou todos | Enviar um pedido |
| Decisões | Ver quem decidiu | Aprovar e rejeitar |
| Regras | Ver | Criar e mudar em observar; ativar é à parte |
| Listas e pessoas | Ver | Mudar grupos, clientes, listas |
| Histórico e recibos | Ver e exportar | Não existe |
| Chaves | Ver | Criar e revogar |

**Limites por chave.** Em nome de qual agente ela fala, em qual ambiente vale, valor máximo por pedido, validade, de onde pode chamar e ritmo. O valor máximo é uma segunda cerca: uma chave vazada de um agente não consegue pedir mais que aquilo, qualquer que seja a regra.

**Três travas que nenhuma configuração desliga.**

1. **Quem pede não aprova.** Uma chave que envia pedidos não pode ter permissão de decidir.
2. **Ativar regra pede uma pessoa.** Chave e assistente criam e mudam regras em observar. Ativar acontece na tela, por alguém com login.
3. **Uma chave, um ambiente.** O prefixo diz qual: `mp_test_` ou `mp_live_`.

**A tela diz em palavras.** Ao lado da tabela de permissões, duas listas: "esta chave pode" e "não pode". É o que a pessoa lê antes de criar.

**A chave aparece uma vez.** Na tela seguinte: o segredo com o botão de copiar, o trecho pronto em curl, Python, Node e `.env`, e um "funcionou?" que fica esperando a primeira chamada e confirma quando ela chega. Dá para mandar um pedido de teste dali mesmo.

**Assistente entra com login.** Para Claude, Cursor e outros clientes MCP, o caminho principal é uma linha de comando ou uma URL, e o consentimento no navegador. A pessoa escolhe o que o assistente pode, e "aprovar em meu nome" vem desligado. Quem usa um cliente sem OAuth cria uma chave comum.

**Tudo fica no registro.** Criar, mudar, usar pela primeira vez, renovar e revogar uma chave entram no mesmo registro encadeado dos pedidos. Cada pedido e cada mudança de regra carregam qual chave ou qual assistente os fez. Chave parada há 90 dias é avisada e depois desligada.

## O que isso exige no backend

| Peça | Observação |
| :-- | :-- |
| Tabela de chaves | Guardar só o hash do segredo, o prefixo e os quatro últimos caracteres |
| Verificação em cada chamada | Uma dependência do FastAPI que resolve a chave, confere escopo e limites e devolve quem está chamando |
| Escopos nos endpoints | Cada rota declara o recurso e se é leitura ou escrita |
| Identidade no registro | O evento de auditoria ganha "por qual credencial" |
| Endpoints de chaves | Criar, listar, renovar, revogar |
| MCP por HTTP com OAuth | Hoje o servidor MCP é local e usa um código pessoal; passar a remoto é a parte maior |
| Limite de ritmo e de valor por chave | Antes do motor de regras |

Os códigos pessoais de hoje viram o login das pessoas; não precisam ser jogados fora.

## Ordem sugerida

1. Chaves com escopo e validade, verificação em toda rota, tela de chaves e a tela "chave criada" com os trechos prontos. Resolve agentes, CI e leitura.
2. Limites por chave (valor, ritmo, origem) e a credencial no registro de auditoria.
3. MCP remoto com login.

## Decisões que são suas

- **"Quem pede não aprova" sem exceção.** Recomendo que seja fixo. A alternativa é permitir numa conta de teste.
- **Validade obrigatória.** Recomendo 90 dias como padrão e um ano como máximo. Chave sem validade é a que vaza três anos depois.
- **Assistente pode aprovar?** Recomendo permitir, desligado por padrão e com a decisão marcada como do assistente. Proibir de vez é mais seguro e tira um uso real: aprovar pelo chat.
