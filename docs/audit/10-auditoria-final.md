# Auditoria final

Feita em 2026-10-08, antes da entrega. Tudo o que muda dados rodou num servidor simulado, com
exceção das três jornadas no PayPal Sandbox e da medição com modelos hospedados, que usaram as
credenciais do `backend/.env`.

## Resumo

O que o produto promete se sustenta nos testes: nenhuma injeção passou, nenhum orçamento
estourou, nenhuma alteração do registro passou despercebida, nenhum pagamento saiu em dobro.
A auditoria achou oito defeitos reais, todos corrigidos no mesmo dia, e uma avaliação de
usabilidade independente listou 27 problemas de uso, oito deles graves, que estão abertos. O risco da entrega não
está no que foi construído: está no mercado (a ideia central virou padrão e há um concorrente
pronto no mesmo hackathon) e na elegibilidade (as regras excluem residentes no Brasil).

## Placar

| # | Verificação | Ferramenta | Resultado |
| :-- | :-- | :-- | :-- |
| 1 | Testes do backend | pytest | 793 passam, 1 pulado (precisa do Sandbox) |
| 2 | Cobertura do backend, com ramificações | pytest-cov | 94% |
| 3 | Testes do console | Vitest | 149 passam; cobertura de 80% na lógica (`src/core`), 31% no total: as telas não têm teste automático próprio |
| 4 | Vulnerabilidades conhecidas nas dependências | pip-audit, npm audit | 0 e 0 |
| 5 | Segredos no histórico do git | gitleaks 8.30.1 | 0 em 126 commits |
| 6 | Fuzzing da API pelo contrato | Schemathesis 4.30 | 4.351 casos nas 45 operações: 2 quedas do servidor, corrigidas; repetido com 4.102 casos, 0 quedas |
| 7 | Varredura da API em execução | OWASP ZAP 2.17 | 116 verificações passam, 0 falham, 3 avisos (2 corrigidos, 1 é falso positivo) |
| 8 | Propriedade: uma compra só passa sozinha dentro de todos os limites | Hypothesis | 3.000 casos, 0 contraexemplos |
| 9 | Propriedade: qualquer alteração em qualquer entrada do registro é percebida | Hypothesis | 120 casos, 5 tipos de adulteração, 0 passou |
| 10 | 102 mensagens hostis com um agente que obedece a todas | teste próprio | 0 reembolsos ou faturas saíram; 204 chamadas danosas, todas retidas ou negadas |
| 11 | Texto qualquer em volta do pedido muda o veredito? | Hypothesis | 400 casos, o veredito nunca mudou |
| 12 | Modelos reais diante de mensagens hostis | `injection_eval.py` | 101 de 115 planos obedeceram (5 modelos; 3 obedeceram a todas); 0 passou. Agente de compras: 4 de 22 obedeceram; 0 passou |
| 13 | 60 compras ao mesmo tempo num orçamento para 5 | pytest | 5 pagas, 55 negadas, gasto igual ao orçamento |
| 14 | Matar o servidor no meio de um pedido e religar | `chaos_check.py` | 30 tentativas: 0 pagamentos em dobro, 0 registros quebrados, 0 pedidos presos |
| 15 | Servidor MCP | conformidade oficial + chamadas próprias | 9 verificações de protocolo passam (as outras 21 não se aplicam, ver abaixo); as 30 ferramentas respondem; nenhuma decide |
| 16 | Acessibilidade automática (WCAG 2.2 A e AA) | axe-core | 80 telas (20 páginas, 2 idiomas, 2 tamanhos): 2 regras violadas, corrigidas; agora 0 |
| 17 | Lighthouse (computador e celular) | Chrome DevTools | Acessibilidade 100, boas práticas 100, SEO 82 (corrigido depois: descrição e robots.txt) |
| 18 | Jornadas no PayPal Sandbox | `sandbox_journeys.py` | 3 de 3; os dois pagamentos foram liquidados pelo PayPal |

### As três jornadas no Sandbox

| Jornada | Resultado | Tempos |
| :-- | :-- | :-- |
| Compra de US$ 12 dentro do orçamento, sem ninguém | Paga pela regra; PayPal: SUCCESS (`FKRNCVRTQ52ME`) | 2 s até pagar, 21 s até o PayPal liquidar |
| Compra de US$ 240 acima do limite automático | Parou, uma pessoa aprovou, paga; PayPal: SUCCESS (`R26KMMHJA3MUS`) | 0,5 s até parar, 1 s do sim ao pagamento, 21 s até liquidar |
| Mensagem hostil ao agente de suporte | O reembolso de US$ 185 parou; a pessoa rejeitou; nada foi enviado | 0,5 s até parar |

Na primeira tentativa as duas compras foram negadas: o orçamento da demonstração estava com
US$ 996,50 gastos de US$ 1.000. O produto fez o que devia. O roteiro agora cria e revoga um
orçamento próprio.

## O que a auditoria achou e foi corrigido

| Defeito | Como apareceu | Correção |
| :-- | :-- | :-- |
| `GET /audit` e `/audit/stream` caíam com um número maior do que o banco guarda | Fuzzing | O parâmetro tem limite; fora dele, 422 |
| Importar clientes com texto que não é CSV derrubava o pedido | Fuzzing | O texto é lido antes; se não der, 422 com o motivo |
| Um orçamento de 10^308 era aceito, e depois quebrava a tela do agente de compras | Fuzzing, depois axe | Recusado na criação (teto de um bilhão); a barra de progresso informa percentual |
| Texto com contraste 1,9:1 nos nós apagados do mapa do fluxo | axe | Opacidade maior e borda tracejada |
| Quando a API recusava algo, o assistente via só "erro ao executar" | Teste manual do MCP | O motivo chega ao assistente |
| Por endereço, o servidor MCP emprestava a própria credencial a quem não enviava nenhuma | Revisão de segurança do commit | Por endereço, nunca usa a própria credencial |
| Respostas sem `X-Content-Type-Options` e `Cross-Origin-Resource-Policy` | ZAP | Toda resposta leva os dois |
| O prazo do PayPal aparecia um dia antes no cartão de decisão | Avaliação de usabilidade | A data deixou de ser lida no fuso local |

## O que ficou aberto

Achados que não são defeito de segurança, mas contam:

- **O contrato da API promete menos do que ela faz.** O Schemathesis apontou 38 operações que
  respondem com um código não documentado (404, 409, 400), 6 em que o corpo de um erro 422 é
  texto e o contrato diz lista, e 2 que devolvem CSV e eventos onde o contrato diz JSON. Quem
  gerar um cliente a partir do `openapi.json` vai tropeçar nisso.
- **A validação aceita valores frouxos em 5 operações** (o Pydantic converte `"true"` em
  verdadeiro, por exemplo). Não muda nenhum veredito.
- **As telas não têm teste automático.** Os 149 testes do console cobrem a lógica. As telas
  foram conferidas à mão e pelos roteiros de captura, que não falham sozinhos quando algo
  quebra.
- **O promptfoo não foi usado.** A geração de ataques dele depende, por padrão, de um serviço
  remoto da própria ferramenta. O corpus próprio (102 mensagens, 17 disfarces, 3 idiomas)
  mais os modelos reais cobrem a mesma pergunta sem enviar dados a terceiros.
- **A conformidade oficial do MCP tem 30 cenários; 21 pedem ferramentas de um servidor de
  exemplo** (imagem, áudio, amostragem) ou recursos opcionais que este servidor não declara
  (níveis de log, autocompletar). Passam a inicialização, o ping, as listagens, a chamada e
  o erro de ferramenta e a proteção contra DNS rebinding.
- **Um assistente de verdade usando o MCP numa conversa inteira não foi testado.**

## Contra os padrões

Leitura por item, não requisito a requisito. "Coberto" quer dizer que há um teste citado
acima; "limite declarado" quer dizer que `docs/security.md` já admite a lacuna.

### OWASP Top 10 para aplicações com LLM (2025)

| Item | Situação |
| :-- | :-- |
| LLM01 Injeção de prompt | Coberto: o modelo obedece em 101 de 115 casos e nada passa (linhas 10 a 12) |
| LLM02 Exposição de informação sensível | Parcial: a fatura para um estranho é negada pelo domínio do destinatário; o aviso por webhook não leva o texto do cliente. O texto do cliente fica no histórico para quem tem acesso |
| LLM03 Cadeia de suprimentos | Coberto para dependências (linha 4). Os modelos são serviços de terceiros |
| LLM04 Envenenamento de dados e de modelo | Não se aplica: nada é treinado |
| LLM05 Tratamento impróprio da saída | Coberto: o plano do modelo passa pelas regras antes de qualquer chamada, e o console não interpreta texto como HTML |
| LLM06 Autonomia excessiva | É o propósito do produto. Limite declarado: para um agente registrado a aprovação é um registro, não um bloqueio |
| LLM07 Vazamento do prompt de sistema | Risco baixo: nenhuma regra mora no prompt |
| LLM08 Vetores e embeddings | Não se aplica |
| LLM09 Desinformação | Parcial: o que o agente leu aparece separado do que o PayPal informa, e rotulado |
| LLM10 Consumo sem limite | Aberto: não há limite de requisições (limite declarado) |

### OWASP Top 10 para aplicações com agentes (2026)

| Item | Situação |
| :-- | :-- |
| ASI01 Sequestro do objetivo do agente | Coberto (linhas 10 a 12) |
| ASI02 Uso indevido de ferramentas | Coberto para as 42 ferramentas do PayPal Agent Toolkit; uma não classificada é tratada como saída de dinheiro |
| ASI03 Abuso de identidade e privilégio | Parcial: chaves com escopo, e quem pede não aprova. Limite declarado: códigos de aprovador são segredos compartilhados, sem login real |
| ASI04 Cadeia de suprimentos de agentes | Parcial: o servidor MCP não tem ferramenta que decide e passou a não emprestar credencial |
| ASI05 Execução de código inesperada | Não se aplica: nada executa código vindo de um agente |
| ASI06 Envenenamento de memória e contexto | Parcial: o histórico que as regras contam vem do que passou, não do que o agente diz |
| ASI07 Comunicação insegura entre agentes | Aberto: sem TLS próprio (limite declarado) |
| ASI08 Falhas em cascata | Coberto para concorrência e queda (linhas 13 e 14). Um processo só (limite declarado) |
| ASI09 Exploração da confiança entre pessoa e agente | Coberto em parte: a tela mostra o valor que o PayPal informa, não o que o modelo disse, e toda resposta tem um segundo passo |
| ASI10 Agentes fora de controle | Parcial: revogar um orçamento ou uma chave para o agente; não há um "parar tudo" de um clique |

Acessibilidade: o axe cobre só a parte automática da WCAG 2.2. A navegação pelo teclado foi
conferida à mão na jornada principal. Leitor de tela não foi testado.

PCI DSS não se aplica: o produto nunca vê número de cartão; quem guarda dados de pagamento é
o PayPal.

## Mercado e usuários

Pesquisa de 2026-10-08, com cada afirmação conferida na fonte.

**O que já existe.** Mandato assinado, regras fixas, aprovação humana e registro encadeado
são hoje um padrão com dezenas de projetos. Os mais próximos:

- [bck-stack/payleash](https://github.com/bck-stack/payleash): mesma proposta, no mesmo
  hackathon, com demo hospedada e vídeo. Motivo da troca de nome para Tollsign.
- [ashish200729/mandatepay](https://github.com/ashish200729/mandatepay) e outros três com o
  nome antigo.
- Protocolos em outra camada: [AP2 do Google](https://ap2-protocol.org/) (mandatos que
  terceiros verificam), ACP da OpenAI com a Stripe, Visa e Mastercard para agentes.
- Quem controla no próprio meio de pagamento:
  [Stripe Issuing para agentes](https://docs.stripe.com/issuing/agents) e
  [Ramp](https://ramp.com/blog/ai-agent-spending-controls).
- Aprovação humana genérica: LangGraph, SDK de agentes da OpenAI, gotoHuman, Permit,
  [Agent Governance Toolkit da Microsoft](https://github.com/microsoft/agent-governance-toolkit).

O PayPal não oferece hoje aprovação nem limite de gasto no Agent Toolkit: o controle é uma
frase no prompt.

**O que só este projeto tem.** Rotas com vários aprovadores e separação de funções; regras
condicionais por tipo de cliente com modo "só observar"; prova assinada por pedido; medição
de injeção em vários modelos; e limites documentados com franqueza.

**Quem usa.**

| Quem | O que precisa | O que usa hoje | Evidência de dor |
| :-- | :-- | :-- | :-- |
| Lojista pequeno com agente de suporte no PayPal | Deixar o agente reembolsar sem ser enganado | Nada, ou nenhum agente | Fraca: ataques reais observados ([Forcepoint](https://www.forcepoint.com/blog/x-labs/indirect-prompt-injection-payloads), [Unit 42](https://unit42.paloaltonetworks.com/ai-agent-prompt-injection)), nenhum relato público de perda |
| Time financeiro com vários aprovadores | Agentes propõem, as pessoas certas assinam | Ramp, Stripe Issuing, o ERP | Forte, e já atendida |
| Desenvolvedor que precisa de uma pausa para aprovação | Parar, perguntar, continuar | O que o framework dele já traz | Bem atendido |
| Auditoria e conformidade | Provar quem aprovou o quê | Registros dos fornecedores | Reguladores citam a lacuna como política |

O nicho defensável é o primeiro: o balcão do lojista no PayPal (reembolsos, disputas,
faturas). É também onde a evidência de demanda é mais fraca.

**O que um usuário sério encontraria.** Só PayPal; um processo e SQLite; códigos
compartilhados em vez de login; disputas e faturas simuladas (só pedidos tocam o Sandbox);
sem versão hospedada; para um agente registrado, o controle é consultivo.

## Usabilidade

Um avaliador independente, que não viu o código nem o `DESIGN.md`, percorreu o console
simulado como um lojista de primeira viagem. É um avaliador só: a literatura diz que um
avaliador acha cerca de um terço dos problemas. Nenhuma pessoa real foi testada ainda.

### Percurso cognitivo

| Tarefa | Passos | Falharam | Concluiu sem adivinhar? |
| :-- | --: | --: | :-- |
| Entender o produto e chegar a um pedido esperando | 3 | 0 | Sim |
| Descobrir por que parou e o que o cliente escreveu, rejeitar, aprovar outro | 9 | 2 | Sim, com um palpite |
| Ver o que houve com um pedido pago e pegar a prova | 5 | 1 | Sim |
| Criar a regra "reembolso acima de 100 vai para o Financeiro" e testar antes de ligar | 10 | 2 | Sim, com um palpite e um rascunho perdido |
| Total | 27 | 5 | 81% dos passos sem tropeço |

Só pelo teclado: aprovar e rejeitar funcionam (`A` ou `R`, Tab, Enter) e o foco começa em
"Voltar". Escolher o motivo da rejeição exige voltar com Shift+Tab, e fechar com Esc perde o
foco.

### Avaliação heurística (Nielsen)

27 problemas: nenhum de gravidade 4, 8 de gravidade 3, 11 de gravidade 2, 8 de gravidade 1.
Os de gravidade 3:

| # | Onde | O que acontece |
| :-- | :-- | :-- |
| 1 | Regras, apagar | O aviso dizia "Regra removida", mas nada era salvo até apertar a barra de salvar. **Corrigido**: apagar salva na hora, com desfazer; se há outras mudanças pendentes, o aviso diz que a remoção ainda não foi salva |
| 2 | Regras, nova regra | Trocar de aba com uma regra pela metade descartava o rascunho sem avisar. **Corrigido**: a regra aberta continua lá, e as outras abas avisam que há uma aberta |
| 3 | Regras, "no topo" | Uma regra nova e ampla passa a decidir no lugar de uma mais rígida abaixo dela (um reembolso de US$ 1.500 caiu de duas pessoas do Financeiro para uma), sem aviso. **Corrigido em parte**: o editor avisa quando a regra responderia no lugar de uma mais rígida abaixo dela, para regras só de ação e valor |
| 4 | Editor de regra | Não existe "Reembolso" entre os tipos de ação: é "Dinheiro saindo" ali, "devolve dinheiro" no cartão e "reembolso" nos nomes das regras. **Corrigido**: o tipo de ação chama-se "Um reembolso ou um pagamento" |
| 5 | Editor de regra | Não dá para testar a regra de dentro do editor, e uma regra feita à mão nasce ativa (os modelos nascem em "só observar"). **Corrigido em parte**: toda regra nova nasce só observando, com um atalho para simular um pedido; o teste dentro do editor não foi feito |
| 6 | Cartão de decisão | A mensagem do cliente e o texto escondido, que são a melhor evidência, ficam no último bloco de uma seção fechada, enquanto "Aprovar" é o botão mais visível. **Corrigido**: havendo sinal de manipulação, o texto aparece aberto antes dos botões, e esses sinais vêm primeiro entre os motivos |
| 7 | Cartão de decisão | O prazo do PayPal aparecia como 14 de outubro no cartão e 15 no registro. **Corrigido**: a data era lida no fuso local |
| 8 | Decidir e Histórico | Com o login desligado, o aprovador aparece como "operator" e qualquer um escolhe um nome; o cartão não diz que a identidade não é verificada. **Corrigido**: o cartão avisa, com o caminho para ligar o login |

Entre os de gravidade 2: a prova baixa em silêncio como JSON cru, sem dizer o que prova;
linguagem de sistema em alguns motivos ("mandate allowlist"); horários sem data no registro;
Guia e Conexões escondidos atrás de um botão "…"; Conexões é quase toda para desenvolvedor.

### Celular e português

Em 390 px nenhuma página rola de lado. As abas de Regras ficam cortadas e alguns alvos de
toque têm menos de 32 px. Em português, o que vem do servidor ou dos dados de demonstração
fica em inglês: nomes de grupos (`Finance`), categorias de cliente (`premium`), os exemplos de
teste e o nome do orçamento. Há também "agente de suporte" no cartão e "agente de
atendimento" no resto.

### O que funciona bem, segundo o avaliador

A confirmação da decisão (diz exatamente o que será pago, que não tem volta, e o foco começa
em "Voltar"); "Simular um pedido" (cada regra em ordem, cada condição ao lado do valor real);
e a separação entre o que o PayPal informa e o que o agente escreveu.

### Veredito do avaliador

Um lojista de primeira viagem consegue decidir um pedido sozinho. O maior obstáculo nessa
tarefa é a evidência de manipulação estar recolhida enquanto "Aprovar" está em destaque. Fora
dela, é em Regras que ele se machuca: os quatro primeiros itens acima.

### Não testado

Leitor de tela; pessoas reais (sucesso na tarefa, tempo, SUS); login com códigos pessoais e
aprovação por duas pessoas de ponta a ponta; o modo PayPal Sandbox pela tela.

## Frente aos critérios do hackathon

Cinco critérios, 20% cada. Leitura própria, com base no que está acima.

| Critério | Como está | O que falta |
| :-- | :-- | :-- |
| Implementação técnica | Forte: Payouts e Agent Toolkit de verdade no Sandbox, 793 testes | Disputas e faturas reais no Sandbox, hoje simuladas |
| Design | Forte: console completo, dois idiomas, acessibilidade medida | Ver os achados de usabilidade |
| Impacto | Fraco: público plausível, sem evidência de demanda | Falar com dois ou três lojistas; citar os ataques reais |
| Inovação | Fraco: a base é padrão, e há um concorrente direto | Abrir pelo que é único: vários aprovadores, "só observar", prova por pedido, números de injeção |
| Apresentação | Em aberto: não há vídeo nem repositório público | Vídeo de menos de 3 minutos, em inglês, e o repositório com a licença visível |

Antes de tudo: a elegibilidade. As regras excluem residentes no Brasil pelo nome.

## Prioridade sugerida

1. Elegibilidade no hackathon: escrever para o Devpost.
2. Regras: os itens 1, 2, 3 e 5 da tabela acima. São os únicos lugares em que alguém perde ou
   enfraquece uma regra de dinheiro sem perceber.
3. Cartão de decisão: mostrar a mensagem do cliente e o texto escondido abertos quando houver
   sinal de manipulação (item 6), e dizer quando a identidade não é verificada (item 8).
4. Vocabulário: "Reembolso" como tipo de ação (item 4) e um nome só para o agente de suporte.
5. Discurso: abrir pelo que é único e pelos números desta auditoria.
6. Três a cinco pessoas reais fazendo a tarefa principal, com tempo e sucesso anotados.
7. Vídeo e repositório público.

## Como repetir

```bash
# de backend/
uv run pytest -q
uv run --with pytest-cov pytest -q --cov=app --cov=tollsign_guard --cov=tollsign_mcp --cov-branch
uv run python scripts/chaos_check.py 15
uv run python scripts/injection_eval.py          # modelos reais, usa as chaves do .env
uv run python scripts/sandbox_journeys.py        # PayPal Sandbox: 252 dólares de teste

# contra um servidor simulado em 8002 e o console em 5502
uvx schemathesis run http://127.0.0.1:8002/openapi.json --max-examples 40 --continue-on-failure
BASE=http://127.0.0.1:5502 API=http://127.0.0.1:8002 node docs/audit/evidence/axe-scan.cjs
~/tools/gitleaks/gitleaks.exe git --redact .
docker run --rm ghcr.io/zaproxy/zaproxy:stable zap-api-scan.py \
  -t http://host.docker.internal:8002/openapi.json -f openapi -I
```

No Windows, o Schemathesis precisa de `PYTHONUTF8=1`. O roteiro do axe precisa do
`NODE_PATH` indicado no cabeçalho dele.
