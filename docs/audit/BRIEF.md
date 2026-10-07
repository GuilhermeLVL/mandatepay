# Brief: auditoria crítica e reforma da experiência do MandatePay

Este arquivo é a instrução completa da tarefa. Ele fica no repositório para ser relido.

## 0. Se você está retomando

1. Leia `docs/audit/PROGRESSO.md` e continue em "Próxima ação".
2. Branch `ux-overhaul`. Nunca `push`. O `main` não se toca.
3. O que substitui remove. Na dúvida entre acrescentar e tirar, tire.
4. Sem paradas, salvo os quatro casos da seção 3.
5. Use só o seu par de servidores (8001 e 5501), em modo simulado. O par em 8000 e 5500 é meu.
6. Texto novo ou alterado: três idiomas, conferidos na tela.

Releia as seções 2, 3 e 4 ao começar cada fase e cada mudança, e não só quando notar que o contexto foi resumido.

## 1. Situação

Você está no repositório `mandatepay`. O `CLAUDE.md` e o `README.md` da raiz explicam o produto e as regras do código.

Em uma frase: um console web que fica entre agentes de IA e uma conta PayPal. O agente propõe um pagamento ou uma chamada ao PayPal, regras fixas respondem ALLOW, REVIEW ou DENY, e o que cai em REVIEW espera uma pessoa decidir. Backend em FastAPI e LangGraph. Frontend em React 19, TypeScript, Vite e Tailwind v4, em inglês, português e espanhol.

Sou o dono e desenvolvo sozinho. Não sou designer. O frontend foi escrito em cerca de 27 horas, entre 5 e 6 de outubro de 2026: 32 commits em `frontend/src` e `design/`. Nesse intervalo o modelo de navegação mudou cinco vezes, a paleta e a fonte foram trocadas uma vez e o sistema tipográfico outra. O layout "guiado" que escolhi entre os protótipos de `design/` entrou às 18h52 (`59cc52c`) e às 22h11 (`4cabc3e`) a tela de abertura já era outra: uma caixa de entrada com barra lateral.

O que sinto quando uso. Trate cada item como hipótese a confirmar ou derrubar com evidência:

1. O visual parece a mistura de vários designs sobrepostos, com elementos estranhos, e o conjunto causa estranhamento e desconforto.
2. O propósito do app e para quem ele serve não ficaram claros nem para mim.
3. O fluxo do começo ao fim não é intuitivo e, em alguns pontos, é contraintuitivo.
4. Há funções malfeitas ou feitas pela metade.

Minha explicação para o item 1 é que cada reforma deixou restos da anterior. Isso também é hipótese, não fato a ilustrar.

## 2. O que eu quero

Três entregas, nesta ordem:

1. **Diagnóstico.** O que está errado e por quê: causas, e não uma lista de sintomas, com evidência que eu consiga conferir.
2. **Solução especificada.** A direção decidida e escrita como mudanças no OpenSpec.
3. **Solução implementada** e conferida no navegador.

O teste final: uma pessoa que nunca viu o app abre o endereço, entende o que é e para quem serve, completa a tarefa principal sem ajuda e tem a sensação de ter usado um produto só.

O maior risco desta tarefa é ela virar mais uma camada por cima das outras. Cinco regras decorrem disso e valem até o fim:

- **O que substitui remove.** Tudo o que uma mudança torna desnecessário (componente, classe, texto, tradução, rota) sai dentro da mesma mudança do OpenSpec, antes de ela ser fechada.
- **Na dúvida, tire.** Vale para o que é duplicado, incompleto ou sobra de layout anterior. Função que funciona, mas fica fora da tarefa principal, segue o nível de corte que eu escolher na Fase 1.
- **Tela inteira ou tela intocada.** Uma tela nunca fica metade no sistema novo.
- **Uma fonte de decisão visual.** A partir da Fase 4 é o `DESIGN.md`. As skills de design servem para conferir uma tela contra ele, não para propor estilo. Recomendação que traga fonte, cor, raio, sombra, curva ou padrão que não esteja lá é recusada e anotada. Foi aplicando o gosto de uma fonte por vez que este console virou mistura.
- **Sem compatibilidade com o passado.** O app não tem usuários nem links externos. Rota removida some sem apelido, e o mapa de endereços antigos em `route.ts` sai junto.

Se não couber tudo, proteja nesta ordem: (1) o diagnóstico e as decisões, escritos; (2) a mudança de cortes, fechada; (3) a jornada principal coerente, funcionando do começo ao fim e conferida no navegador. Prefiro duas mudanças fechadas e duas propostas pendentes a quatro abertas. Se as Fases 0 a 5 estiverem consumindo a sessão, encurte a auditoria, não a implementação. Critério de aceitação não cumprido vira "pendente, com motivo" no relatório. Não é razão para afrouxar a verificação.

Seja crítico. Não suavize nem equilibre crítica com elogio por educação. Registre também o que funciona bem, para que a reforma não destrua.

## 3. Decisões que já tomei

- **Público: ainda não sei.** Você me ajuda a decidir na Fase 1, em uma única rodada de perguntas.
- **Sem paradas depois dessa rodada.** Vá do diagnóstico à implementação sem pedir aprovação. Eu reviso no final.
- **Pode cortar e fundir**, até o nível que eu responder na Fase 1.
- **Cortar é tirar da interface**: componente, rota, função em `api.ts`, tipos e traduções. O backend, o `mandatepay_guard` e o servidor MCP não perdem endpoint nem ferramenta. O que ficar sem tela entra numa lista "sem interface" no relatório final.
- **"Um conceito, um nome" vale para o texto que a pessoa lê**, nos três idiomas. Nomes no código, na API e no banco ficam como estão. Texto que o backend escreve e a tela mostra (rótulos dos exemplos, motivos das regras) faz parte da interface e pode mudar, com os testes ajustados. A lógica de decisão (`policy/`, `graph/`, `payments/`) só muda se um achado funcional exigir.
- **Capacidades protegidas.** As sete cenas de `docs/roteiro-video.md` e os passos para avaliadores em `docs/devpost-draft.md` são o que a demonstração precisa mostrar. Você pode mover, fundir, renomear e redesenhar cada uma, mas não remover a capacidade, a menos que a minha resposta na Fase 1 libere. Se o diagnóstico disser que uma delas deveria sair, não remova: ponha em "depende de decisão minha".
- **Dá para desfazer.** Cada corte de tela ou função é um commit só de remoção, separado da reescrita que o acompanha. `04-decisoes.md` registra o hash e o comando que traz os arquivos de volta. Cada mudança fechada ganha uma tag local (`ux/1-cuts`, `ux/2-main-journey`), para eu poder parar em qualquer uma.
- **Profundidade equilibrada.** Uma sessão. Subagentes só onde um olhar sem contexto é a medida (seção 5). Não use o Workflow tool: o custo e a quantidade de subagentes fogem do combinado.

Estas decisões têm precedência sobre o processo das skills. Várias param para entrevistar ou pedir aprovação: `superpowers:brainstorming`, `/impeccable init`, `/impeccable shape`, `interview-me`, `mattpocock-skills:grilling`. Aproveite o método, responda às perguntas delas com o que está neste brief e com o que você apurar, e siga. Outras paradas embutidas, a ignorar: `/impeccable critique` termina perguntando o que melhorar (não espere resposta); o script do impeccable pode avisar `UPDATE_AVAILABLE` (não atualize); `break-ui` e `emil-design-eng` só se apresentam quando chamadas sem alvo (chame sempre com a tela ou o componente); `/opsx:propose` e `/opsx:archive` pedem confirmação em alguns ramos (confirme você).

Só pare para falar comigo em quatro casos: a rodada de perguntas da Fase 1; mudanças não commitadas no repositório que não sejam o preparo desta tarefa; uma ação irreversível fora do combinado (segredos, `push`, apagar dados fora do repo); um bloqueio que você não consegue contornar.

## 4. Limites e ambiente

**Git.** Trabalhe no branch `ux-overhaul`, criado a partir de `main`. Se ele já existir, continue nele. Mensagens como nos commits recentes: assunto de uma linha em inglês, sem prefixo `feat:` ou `fix:`, e um parágrafo curto dizendo o que mudou para quem usa. Nunca faça `push`, não publique nada e não mexa no `main`: ele é a referência de "antes". Os arquivos não commitados que você encontra ao começar são o preparo desta tarefa: `docs/audit/`, `openspec/`, `.claude/commands/` e `.claude/skills/`. Faça deles o primeiro commit do branch. `.claude/settings.local.json`, se existir, fica fora do git.

**Segredos.** Não leia nem edite `backend/.env`. A ferramenta Read não é barrada por nenhum hook, então isso depende de você. `backend/data/` nunca vai para o git.

**Ambiente da auditoria: um par de servidores só seu, sem chaves.** Nesta máquina pode haver um MandatePay rodando em 8000 e 5500. Ele é meu, está ligado ao PayPal Sandbox e a modelos hospedados e guarda meu histórico de testes. Não use, não reinicie e não encerre esse par. O `backend/.env` vence variáveis de ambiente, então o modo simulado só existe quando o backend sobe de uma pasta sem `.env`. A partir da raiz do repositório:

```bash
DATA_DIR=backend/data/audit CORS_ORIGINS='["http://127.0.0.1:5501","http://localhost:5501"]' CONSOLE_URL='http://127.0.0.1:5501/#console' GEMINI_API_KEY= LANGCHAIN_TRACING_V2=false uv run --project backend uvicorn app.main:app --app-dir backend --port 8001
```

```bash
cd frontend && PORT=5501 API_TARGET=http://127.0.0.1:8001 npm run dev -- --host 127.0.0.1
```

Os dois comandos foram testados nesta máquina em 6 de outubro de 2026 e sobem em modo simulado. Antes de qualquer jornada, confira que `http://127.0.0.1:8001/health` responde `"gateway":"mock"` e que a faixa do topo do console diz "Simulated". Se responder `paypal`, pare e me avise. Toda a auditoria usa `http://127.0.0.1:5501`. Nesse modo o servidor informa o Ollama local como modelo "configurado" mesmo que ele não esteja rodando: se o texto livre de "My own test" falhar por isso, é um achado sobre o que a tela promete, não um defeito do seu ambiente. O que só existe com Sandbox ou com um modelo configurado entra no inventário como "exige configuração", não como quebrado, e vai para a lista do que depende de mim. "Start over" (em Rules) apaga tarefas, regras, grupos e clientes e recria os dados iniciais. No seu par isso é o jeito certo de voltar ao estado limpo.

**Código.** As regras do `CLAUDE.md` continuam valendo. Mantenha a stack (React 19, Tailwind v4, lucide-react). Não adicione biblioteca de componentes nem dependência, de runtime ou de teste: lógica vai para módulos `.ts` puros, com teste, e a interface é conferida no navegador. Não enfraqueça nem apague teste para passar. Teste só sai junto com o código que ele cobre, e o relatório lista cada um que saiu.

**Idiomas.** Não há chaves de tradução: o texto em inglês no componente é a chave, e `pt-BR.ts` e `es.ts` trazem a tradução (`exact`) e padrões para texto com valores (`patterns`). Mudar um texto em inglês exige mudar a entrada nos dois arquivos. O teste cobre menos do que parece: só texto solto entre tags, nos `.tsx` do primeiro nível de `frontend/src`. Texto em atributo (`aria-label`, `title`, `placeholder`), em expressão, em `.ts` (`lib.ts`, `guide.ts`) ou em subpasta cai para o inglês sem aviso. Por isso: confira cada tela alterada em português e em espanhol no navegador, e se criar subpastas ajuste o teste no mesmo commit. Parte das entradas vem do backend (`backend/app/catalog.py`, motivos em `backend/mandatepay_guard/policy.py`): antes de apagar uma entrada como órfã, procure a frase em `frontend/src` inteiro e em `backend/`.

**Busca como prova.** O hook `rtk` reescreve comandos do Bash, corta saídas longas (o `git log` para em 50 linhas, o `git diff` vem resumido) e pode fazer um `grep` devolver zero quando há resultado. Toda busca usada como prova (órfãos, contagens, "não sobrou referência") usa a ferramenta Grep ou `rtk proxy <comando>`, e vem com um controle positivo: a mesma busca com um termo que você sabe que existe.

**Máquina.**

- A memória livre costuma ser pouca. Um navegador por vez. O MCP do Playwright, o MCP do Chrome DevTools e o uxaudit abrem navegadores separados, cada um com o próprio armazenamento local.
- O hook `pretool_guard.py` pede confirmação para exclusão recursiva (`rm -r`, `git rm -r`, `Remove-Item -Recurse`) e para `git reset --hard`, `git clean -f`, `git checkout -- <arquivo>`, `git branch -D` e `git push`. Para não parar, apague por lista de arquivos (`git rm a b c`) e desfaça com `git restore` ou `git revert`. Ele nega leitura de `.env*` por comando, `curl ... | python` e conteúdo que pareça chave. Nesses casos mude a abordagem, não o hook.
- O caminho do repositório tem espaço e acento e fica dentro do OneDrive. Use caminhos relativos à raiz e aspas no resto. Se um comando falhar com "arquivo em uso" ou `index.lock`, espere alguns segundos e repita.
- Não instale ferramentas, plugins nem MCPs. Os MCPs do Figma, context7, Sentry e GitHub estão sem autenticação.

**Navegador e capturas.** Na Fase 0, escolha um dos dois MCPs de navegador (o que abrir a página sem erro; o do Chrome DevTools tem console, rede, Lighthouse e emulação) e use só ele até o fim. Capturas sempre em 1440×900 e 390×844, a partir do mesmo estado: dados zerados com "Start over", armazenamento local limpo (é ele que decide se a visita é a primeira), idioma escolhido no seletor da página. Nome: `<momento>-<tela>-<largura>-<idioma>.png`. Mantenha `docs/audit/evidence/index.html`, uma página simples com as capturas em grade, antes e depois na mesma linha. É por ela que eu vou conferir.

**Onde gravar.** Tudo em `docs/audit/`. Nada solto na raiz. No `.gitignore`: `.agents/`, `.impeccable/` e `docs/audit/evidence/*.png` (as páginas HTML e os relatórios entram no git, as imagens não). Relatórios para mim em português do Brasil, linguagem direta. Código, commits, artefatos do OpenSpec, `PRODUCT.md` e `DESIGN.md` em inglês.

## 5. Ferramentas instaladas

| Para | Use | Observação |
| :-- | :-- | :-- |
| Jornadas (B) e testes de primeira impressão | subagentes com o navegador | um por vez; protocolo na Fase 1 e na Fase 2 |
| Avaliação heurística por tela (A, E, F) | `/impeccable critique <alvo>` | no máximo três alvos: a jornada guiada, a caixa de entrada com a decisão, Rules com Setup |
| Qualidade técnica do frontend (H) | `/impeccable audit frontend/src` | só documenta. Lighthouse (`mcp__chrome-devtools__lighthouse_audit`) para acessibilidade; ignore a nota de desempenho no servidor de desenvolvimento |
| Segunda opinião independente | `/uxaudit:uxaudit --url http://127.0.0.1:5501 --yes` | uma rodada, na Fase 2 |
| Texto (F) | `design:ux-copy` | roteiro de avaliação: recebe texto ou captura e devolve relatório |
| Dados extremos (A, G) | `break-ui <componente>` | aponte para o cartão de decisão. O que ela gravar no projeto sai antes de fechar a mudança |
| Console e rede (C) | skill `browser-testing-with-devtools` | |
| Especificação | OpenSpec: `/opsx:propose`, `/opsx:apply`, `/opsx:archive` | única casa de specs e planos |
| Implementação | `frontend-ui-engineering`, `superpowers:test-driven-development` | |
| Verificação | `superpowers:verification-before-completion`, agente `reviewer`, skill embutida `code-review` | |

Apoio, só se sobrar lacuna: `design:accessibility-review`, `design:design-critique`, `design-system-ops:token-compliance`, `emil-design-eng`.

O que você precisa saber sobre elas nesta máquina:

- **impeccable.** O script de preparo fica em `$HOME/.claude/skills/impeccable/scripts/context.mjs` (o caminho relativo citado no SKILL.md não existe neste repo). `critique` manda rodar duas avaliações em paralelo, cada uma com a própria aba: aqui rode uma depois da outra. Guarda o resultado em `.impeccable/critique/`.
- **uxaudit.** Experimental, de 30 a 60 minutos, dispara os próprios subagentes e abre até quatro navegadores contra o mesmo backend. Serve de segunda opinião, não de régua. Antes de aceitar um achado de jornada dele, veja se não é efeito de uma jornada ter mexido no estado da outra e reproduza à mão. Ele não testa se as funções funcionam e roda só em inglês e em desktop. No Windows, defina antes do passo 1 `WORKSPACE="$(cygpath -m "$PWD")/.agents/uxaudit/mandatepay"`: o playbook cola o caminho do Git Bash dentro de `python3 -c` e o Python não o entende. Se ele não achar os próprios arquivos: `UXAUDIT_DIR="$HOME/.claude/plugins/cache/gotalab-uxaudit/uxaudit/0.1.0/skills/uxaudit"` e `NODE_PATH="$HOME/.claude/plugins/data/uxaudit-gotalab-uxaudit/node_modules"`. Limite: 60 minutos e duas tentativas de conserto. Se não rodar ou a máquina não aguentar, registre e siga sem ele.
- **OpenSpec** 1.4.1 já foi inicializado aqui (`openspec/changes`, `openspec/specs`, cinco comandos e cinco skills; não há `openspec/config.yaml`, o que é esperado). Se `openspec/` não existir, rode `openspec init --tools claude`. Se os comandos `/opsx:*` não aparecerem, a CLI faz o mesmo: `openspec new change <nome>`, `openspec instructions <artefato> --change <nome>`, `openspec status --change <nome>`, `openspec validate <nome> --strict --no-interactive`, `openspec archive <nome> -y` (sem `-y` ele fica esperando resposta no terminal). Não crie `docs/superpowers/`, `plans/` nem `.specify/`.
- **`reviewer`** espera um plano e um arquivo de evidência que este repositório não tem. Passe a ele a pasta da mudança no OpenSpec como plano, o intervalo de commits, a saída dos testes e os caminhos das capturas, e diga que essa é a evidência. Peça que leia o diff com `rtk proxy git diff`. "REPAIR_REQUIRED" você trata e segue. "Aprovação humana necessária" vai para o relatório final e não é parada.
- **Não use:** o agente `verifier` (não tem navegador e grava `evidence/` e `artifacts/` na raiz), `playwright-cli` (binário ausente), `review-animations` (só o usuário pode chamar), `code-review:code-review` (exige PR no GitHub; este repo não tem remoto).

## 6. Método

### Fase 0. Preparar e testar o que pode travar depois

Depois da rodada de perguntas eu não estou mais olhando. Tudo o que pode travar precisa falhar agora.

- Branch, commit do preparo, `.gitignore`.
- Suba o seu par de servidores e confira o modo simulado.
- Pré-voo: o navegador abre a página e salva uma captura; um subagente lê uma imagem e responde; `openspec list` funciona; o primeiro passo do uxaudit resolve os caminhos. Se os comandos estiverem pedindo confirmação a cada chamada, isso entra na rodada de perguntas, com a lista do que liberar.
- Em segundo plano, a linha de base: `cd backend && uv run pytest -q`; `cd frontend && npm test`, `npm run lint`, `npm run build`. O README fala em 195 e 30 testes e está desatualizado: registre o que você medir. Se já vier algo falhando, registre e siga. O critério passa a ser "não piorou".
- **Placar de variedade.** Meça e grave em `docs/audit/evidence/contagens.md`, com o comando de cada contagem para repetir igual depois: rotas; itens de menu; arquivos `.tsx`; linhas em `frontend/src`; entradas de tradução; `<button>`, `<input>`, `<select>` e `<textarea>` fora de `ui.tsx`; tamanhos de letra distintos; raios distintos; sombras distintas; durações distintas; valores arbitrários do Tailwind (`[...]`); classes próprias em `index.css`.
- Crie `docs/audit/PROGRESSO.md` (seção 8).

### Fase 1. Primeira impressão, propósito e a única rodada de perguntas

Chegue às perguntas o mais cedo que der, porque eu fico esperando na frente da tela. Não economize no `01-produto.md` nem na galeria: é deles que eu respondo.

1. **Teste da primeira impressão**, igual aqui e na Fase 7.
   - Antes de rodar, escreva o gabarito em `01-produto.md`: cinco fatos que um estranho deveria conseguir dizer (o que é, para quem, o que a pessoa faz aqui, o que acontece quando ela aprova, se o dinheiro é de verdade).
   - Capture a página inicial e a primeira tela do console, em inglês e em português. Copie para uma pasta fora do repositório com nomes neutros (`a.png`, `b.png`).
   - Dois subagentes independentes, um por idioma, de um tipo que não recebe o `CLAUDE.md` (Explore), com a ordem de abrir só aqueles arquivos, sem ler mais nada nem rodar comando. Peça: uma frase sobre o que é e para quem; o que acontece se eu clicar no botão principal; o que cada item do menu deve conter; a lista literal das palavras da tela que supõem conhecimento prévio. Peça também que diga se recebeu alguma descrição do projeto além da mensagem. Se recebeu, o teste não vale e você registra isso.
   - Nota: fatos do gabarito ditos sem ajuda, de 0 a 5, e número de termos apontados como jargão. Guarde o texto exato do pedido em `docs/audit/evidence/primeira-impressao-pedido.md` e a resposta literal.
2. **Jornada de primeira visita**, feita por um subagente novo, antes de você ler os documentos (protocolo na dimensão B).
3. **Capture todas as telas** nas duas larguras, mais os dois protótipos de `design/` (a pasta é referência, não apague). Monte `docs/audit/evidence/fase1-opcoes.html` com tudo lado a lado.
4. **Intenção declarada.** Leia `README.md`, `docs/spec.md`, `docs/especificacao-v2.md`, `docs/devpost-draft.md`, `docs/roteiro-video.md` e `docs/backlog.md`.
5. **Escreva `docs/audit/01-produto.md`:** o que o produto é, em uma frase; a distância entre o que os documentos dizem e o que a primeira impressão entendeu; dois ou três públicos possíveis, cada um com a tarefa principal, a tela de abertura, a casca (guiada ou console com barra lateral) e o que sairia da interface em cada nível de corte; a sua recomendação. O projeto nasceu mirando o PayPal AI Hackathon e a minha elegibilidade está em aberto (`docs/backlog.md`, `docs/devpost-draft.md`). Pese isso. A decisão é minha.
6. **Rodada de perguntas**, uma chamada só do AskUserQuestion, cada pergunta com opção recomendada. O AskUserQuestion não mostra imagem: diga no texto o caminho da galeria e peça que eu a abra antes de responder.
   - **Pacote.** Duas ou três opções coerentes, cada uma com público, tarefa principal, tela de abertura, casca e o que sai. Público e casca são uma decisão só: quem avalia uma vez pede percurso guiado, quem aprova todo dia pede a caixa de entrada. Inclua o protótipo guiado que eu tinha aprovado olhando.
   - **Até onde cortar.** (a) Só reorganizar e fundir, sem tirar função que funciona. (b) Tirar da interface o que está pela metade ou fora da tarefa principal, mantendo os dois agentes, os três idiomas, o guia e a página inicial. (c) O que a evidência apoiar, inclusive capacidades do roteiro do vídeo.
   - **Gosto**, o que só eu sei: título serifado nos "momentos", sim ou não; mais arejado ou mais denso; um produto que eu acho bem resolvido e um com que não quero parecer. A regra do `index.css` (sem serifa para trabalhar, serifa para os momentos) pode ser uma decisão boa mal aplicada: avalie antes de me propor escolher uma só.
   - Uma quarta pergunta só para o que falhou no pré-voo.
7. **Registre as respostas em `PRODUCT.md`**, na raiz, com as seções que o impeccable espera: Register, Users, Product Purpose, Brand Personality, Anti-references, Design Principles, Accessibility & Inclusion. O que eu não respondi, deduza e marque como suposição. Não rode a entrevista do `/impeccable init`.

Se mais tarde o diagnóstico contrariar a minha resposta, não pare e não troque a minha escolha por conta própria. Siga-a, registre a divergência no topo de `04-decisoes.md` e abra a mensagem final com ela.

### Fase 2. Auditoria

A sessão principal já sabe demais para se perder na tela: leu este brief, o `CLAUDE.md` e os documentos. Onde a medida é "alguém consegue?", quem mede é um subagente novo. Onde a medida é "isto funciona, é coerente, está escrito direito?", é você, no navegador.

O mapa preliminar (`docs/audit/00-preliminary-map.md`) foi levantado só por leitura de código, para escrever este brief. Nada ali foi observado no navegador, e os números de linha são aproximados. Abra-o depois das jornadas. Use como ponto de partida das dimensões C, D e E e reconfira cada item. No diagnóstico, informe o placar: quantos itens confirmados, quantos alterados, quantos derrubados. Todos confirmados é sinal de que você só procurou confirmação.

Cada achado é gravado em `02-achados.md` na hora em que aparece, no formato da seção 7.

- **A. Decisão e confiança.** É o centro do produto: uma pessoa libera dinheiro com base no que um agente não confiável pediu. Em toda tela onde alguém aprova, rejeita, muda uma regra ou recomeça: dá para saber exatamente o que vai ser executado, com que dinheiro e em que mundo (simulado ou Sandbox)? O que é fato do PayPal e o que é texto que o agente leu? Dá para aprovar sem querer (uma tecla só, clique duplo, foco em outro lugar)? Aprovar custa menos passos que rejeitar? Dá para desfazer? Depois de recarregar, a tela diz a verdade sobre o que foi executado? Texto hostil ou muito longo no cartão de decisão quebra o cartão ou esconde os motivos?
- **B. Jornadas.** De quatro a cinco tarefas reais do público escolhido, do primeiro acesso ao resultado. Um subagente novo por jornada, em série, com o navegador. Ele recebe só o endereço, a tarefa nas palavras de quem usa ("você recebeu este link de um colega; descubra o que é e faça a primeira coisa útil") e a ordem de não abrir nenhum arquivo do repositório. A cada passo escreve, antes de agir: o que espera encontrar e o rótulo exato que está procurando; o que fez; o que apareceu; se bateu. O achado é o descompasso entre o esperado e o encontrado, o clique errado, o retorno e o beco sem saída, contados. Nada de "o usuário poderia hesitar". Limite a registrar: esse subagente recebe o `CLAUDE.md`, que diz o que o produto é. A compreensão do propósito é medida só pelo teste de imagens; as jornadas medem caminho e rótulos.
- **C. Inventário funcional.** Uma tabela com tudo o que a interface oferece e tudo o que o README promete, e o estado de cada item conferido no navegador: funciona, funciona em parte, quebrado, só fachada, inalcançável, duplicado, exige configuração. Olhe o console e a rede em cada tela.
- **D. Arquitetura de informação e vocabulário.** Quantos caminhos levam à mesma coisa; componentes que fazem quase o mesmo; o mesmo conceito com dois nomes e um nome com dois sentidos, nos três idiomas. **Teste dos rótulos**, só texto: dê a um subagente os nomes do menu e seis tarefas ("quero ver por que um pagamento foi barrado") e pergunte aonde iria. Guarde a taxa de acerto.
- **E. Coerência visual.** O placar de variedade da Fase 0 e uma folha com todas as telas lado a lado, na mesma largura. **Teste do produto único:** dois subagentes sem contexto recebem a folha e apontam quais telas parecem de outro produto. Inclua aqui restos de layouts anteriores e o movimento (cada animação tem propósito, são coerentes entre si, respeitam `prefers-reduced-motion`?).
- **F. Comunicação.** Títulos, rótulos, botões, mensagens de erro e ajuda. A pessoa entende o que vai acontecer antes de clicar? O texto explica o produto ou supõe que ela já sabe? O guia de nove tutoriais existe porque as telas não se explicam? Em inglês e em português, e confira se o espanhol acompanha.
- **G. Estados e robustez.** Vazio, carregando, erro, dados longos ou estranhos, backend fora do ar, voltar e avançar do navegador, recarregar no meio de um fluxo.
- **H. Acessibilidade e telas pequenas.** Contraste, foco visível, uso só pelo teclado nos fluxos principais, largura de celular.

As dimensões A, B e C e as capturas de todas as telas são o núcleo. Cada uma das outras é uma passada com uma ferramenta.

**Depois das jornadas**, rode o uxaudit uma vez. Confira as jornadas que o Scout dele escreveu em `project-context.json` logo depois do passo 4 do playbook, antes das capturas, e corrija se não baterem com o público.

**Evidência.** Achado das dimensões A, B, C, F, G e H precisa de observação no navegador: captura, console ou rede. `arquivo:linha` sozinho só vale para D, E e código sem uso. **Verificação independente** para todo P0 e para toda afirmação de estado do inventário ("quebrado", "só fachada", "inalcançável"): um subagente de contexto limpo tenta derrubar, em lotes de até cinco, partindo do estado limpo. O mesmo subagente recebe cinco P2 sorteados e diz se algum deveria ser P1. O que não se reproduz sai da lista ou cai de gravidade.

### Fase 3. Diagnóstico

Agrupe os achados em poucas causas-raiz. Cada causa traz: os achados que explica; os que não explica; a explicação rival que você considerou; o que você observaria se ela estivesse errada. Considere no mínimo estas rivais para a minha história das camadas: o problema é de escopo do produto (dois agentes, e quem aprova, quem escreve regras, quem integra e quem avalia como públicos ao mesmo tempo), não de interface; o app está organizado em torno do próprio mecanismo (Choose, Watch, Decide, Result), não da tarefa de alguém.

Escreva `docs/audit/03-diagnostico.md` para eu ler em dez minutos: o veredito sobre cada uma das minhas quatro hipóteses (confirmada, derrubada ou em parte, com a evidência); as causas em ordem de impacto; os dez problemas mais graves; o placar do mapa preliminar; o que funciona e deve ser preservado.

### Fase 4. Direção

Registre em `docs/audit/04-decisoes.md`. O arquivo abre com uma tabela de cinco colunas: causa-raiz, decisão, mudança do OpenSpec, cenário que a prova no navegador, achados que somem com ela. Achado P0 ou P1 que não cabe em nenhuma linha indica causa faltando: volte ao diagnóstico em vez de consertar avulso. Cada decisão traz o motivo e a alternativa descartada.

- **Jornada principal** do público escolhido, do primeiro acesso ao resultado, em passos numerados, com a pergunta que cada tela precisa responder.
- **Mapa de telas**: o que fica, o que se funde, o que sai. O guia entra aqui: cada tutorial que ficar precisa ser reescrito e ter as capturas refeitas.
- **Glossário**: um nome por conceito, nos três idiomas, e a lista de termos proibidos por idioma.
- **Um sistema de design só**, escrito à mão em `DESIGN.md` como sistema-alvo (o `/impeccable document` descreve o código que existe hoje e só serve no fim, para conferir). A casca e o gosto que eu escolhi na Fase 1, levados ao produto inteiro: uma casca de navegação, uma escala tipográfica, um conjunto de componentes. Isso não quer dizer que toda tela tem o mesmo layout. Escalas fechadas, definidas aqui antes de implementar. Como referência: até seis tamanhos de letra, quatro raios, duas sombras, três durações. Criar um token para cada valor que já existia não conta. Liste os primitivos de `ui.tsx` (hoje faltam campo de formulário, abas, link, tabela e cabeçalho de página) e as exceções permitidas.
- **Funções incompletas**: terminar, se estiver na jornada principal e o que falta couber em uma tarefa; remover da interface nos outros casos. "Esconder" atrás de uma condição não existe: código sem entrada na interface é a camada a mais. Quando o README promete o que a interface não tem, corrija o README e registre a promessa retirada.

Ao olhar como outros produtos resolvem a mesma tarefa, aproveite só a ordem dos passos e os nomes das coisas, nunca o visual.

### Fase 5. Especificação no OpenSpec

Subtrair primeiro, depois fatias inteiras. No máximo quatro mudanças:

1. `cut-and-merge`: só remoção. Telas, rotas, componentes, CSS, assets e traduções que o diagnóstico mandou sair, mais o código morto. Nada novo entra aqui.
2. `main-journey`: a jornada principal de ponta a ponta, na casca e no vocabulário escolhidos. Os tokens e os primitivos de `ui.tsx` nascem aqui, à medida que essas telas precisam deles. Cada tela migrada sai sem nenhum controle montado à mão.
3. `remaining-screens`: as telas que sobraram, uma por vez, com o mesmo tratamento.
4. `states-and-access`: estados, teclado, contraste, movimento.

Glossário e texto não são mudanças à parte: cada tela recebe os nomes e o texto finais quando é migrada.

Escreva o `proposal.md` das quatro agora: é o roteiro, e eu consigo ler em dez minutos. Specs, `design.md` e `tasks.md` de cada mudança são escritos quando ela for começar, porque a anterior muda o código em que ela se apoia. Requisitos com cenários verificáveis no navegador. Nenhuma tarefa existe só para "resolver o achado X". A última tarefa de cada mudança é uma varredura de sobras; a remoção em si acontece na tarefa que substitui.

### Fase 6. Implementação

Uma mudança por vez, do começo ao fim, antes de abrir a próxima: aplicar, verificar, arquivar, marcar com a tag. Em cada tarefa:

- lógica nova ou alterada entra com teste antes;
- interface é conferida no navegador, em inglês, português e espanhol, nas duas larguras, com a captura de "depois" na mesma linha da de "antes" na galeria;
- `npm test`, `npm run lint`, `npm run build` e, se o backend mudou, `uv run pytest -q` passam antes do commit;
- documentação que descreve a tela é atualizada na mesma mudança, como tarefa: `README.md`, `frontend/src/guide.ts`, as capturas do guia em `frontend/public/guide/en` e `pt-BR` (1280×800; o espanhol usa as de inglês), `docs/roteiro-video.md` e `docs/devpost-draft.md`, que citam telas e rótulos pelo nome.

Ao fechar cada mudança: meça o placar de variedade de novo. Nenhum número sobe sem uma linha em `04-decisoes.md` dizendo por quê. Peça ao `reviewer` uma revisão independente do diff e trate o que ele apontar. Releia a ordem de proteção da seção 2 e decida se a próxima mudança cabe.

Se o contexto ou o tempo apertarem, feche a mudança em curso (testes passando, arquivada, com tag), atualize o `PROGRESSO.md` e relate o que falta. Uma reforma largada no meio é exatamente a camada a mais que estamos tentando eliminar.

### Fase 7. Verificação final e relatório

O antes e depois vem dos instrumentos que você controla, repetidos com a mesma régua:

- o placar de variedade;
- a jornada principal e a de primeira visita, refeitas por subagente novo: passos, cliques errados, retornos, becos;
- o teste da primeira impressão, o dos rótulos e o do produto único, com os mesmos pedidos da Fase 1 e da Fase 2;
- as sete cenas de `docs/roteiro-video.md`, refeitas em modo simulado como teste de regressão;
- a suíte inteira.

Atualize o `DESIGN.md` para refletir o código final. Escreva `docs/audit/05-relatorio-final.md`. Inclua nele um roteiro de cinco minutos para eu testar com uma pessoa de verdade: nenhum destes testes prova que alguém entende e se sente bem usando, porque um modelo entende jargão que uma pessoa não entende.

## 7. Formato de um achado

| Campo | Conteúdo |
| :-- | :-- |
| ID | Letra da dimensão e número |
| Tela | Nome e endereço |
| A pessoa tentava | A tarefa, em palavras dela |
| O que aconteceu | O que foi observado, sem interpretação |
| Evidência | Captura, `arquivo:linha`, saída do console ou da rede |
| Princípio | Heurística de Nielsen, critério WCAG ou decisão do próprio projeto que foi contrariada |
| Gravidade | P0 a P3 |
| Causa provável | De onde vem |
| Verificado | Como foi reproduzido, ou "não verificado" |

Gravidade:

- **P0** impede a tarefa principal ou engana sobre dinheiro, segurança ou o que foi executado.
- **P1** desvia ou confunde seriamente na jornada principal, faz perder dados ou trabalho em qualquer tela, ou é uma incoerência sistêmica visível na jornada principal.
- **P2** atrito ou incoerência que se percebe.
- **P3** cosmético.

**Achado sistêmico.** Incoerência repetida é um achado só, com a contagem e a lista de ocorrências, e a gravidade é a do efeito somado. Senão a minha primeira queixa some: cada diferença visual sozinha é P3. P2 e P3 podem ser uma linha cada. Captura é obrigatória para P0 e P1.

Exemplo de formato. O ID `X-00` é de propósito: não é um achado, e as linhas precisam ser reconferidas.

> **X-00** · Activity, `#console/activity/<id>` · Aprovar um pedido que parou · A mesma decisão aparece aqui com outro layout e outro título ("The agent is frozen on this payment") do que na caixa de entrada ("The agent stopped") · `evidence/antes-activity-1440-en.png`, `frontend/src/RunDetail.tsx:298`, `frontend/src/DecisionPanel.tsx:114` · Nielsen 4, consistência e padrões · P1 · cartão de um layout anterior, mantido quando a caixa de entrada entrou · reproduzido com o exemplo "Large purchase needs a human"

Se algo não puder ser verificado, diga. Não declare nada corrigido sem a captura ou a saída do teste que o mostra.

## 8. Arquivos e retomada

```
docs/audit/
  BRIEF.md                este arquivo
  00-preliminary-map.md   levantamento por leitura de código, anterior à auditoria
  PROGRESSO.md
  01-produto.md
  02-achados.md
  03-diagnostico.md
  04-decisoes.md
  05-relatorio-final.md
  evidence/               capturas, index.html, fase1-opcoes.html, contagens.md
PRODUCT.md, DESIGN.md     na raiz, lidos pelo impeccable
openspec/                 mudanças e specs
```

O `PROGRESSO.md` é o que sobrevive a um resumo de contexto. Ele tem sempre:

- fase, mudança e tarefa atuais, e a próxima ação em uma frase;
- a hora em que cada fase começou (`date`);
- os números da linha de base e o placar de variedade;
- os servidores que você iniciou (porta e identificador do processo) e o navegador escolhido;
- as minhas respostas da Fase 1, em duas linhas;
- as mudanças do OpenSpec e o estado de cada uma;
- pendências de fechamento: o que o `break-ui` gravou, repetir os testes da Fase 7, `DESIGN.md`, README, guia, roteiro do vídeo, passe em espanhol, encerrar os seus servidores.

Atualize a cada dimensão da Fase 2 e a cada tarefa concluída.

## 9. O que me entregar no final

Uma mensagem curta, em português, com:

- onde você discordou das minhas respostas da Fase 1, se discordou;
- o veredito sobre as quatro hipóteses, uma linha cada;
- o que mudou, em até dez linhas, e o caminho da galeria de antes e depois;
- o que foi cortado ou fundido, com o commit de cada corte;
- números: achados por gravidade (encontrados, resolvidos, adiados), placar de variedade, jornadas e testes de antes e depois, suíte de antes e depois;
- o que não deu para verificar, o que ficou "sem interface" no backend e o que depende de decisão minha;
- como ver: os dois comandos para subir o app e `git diff main...ux-overhaul --stat`.

O detalhe fica em `docs/audit/05-relatorio-final.md`.

## 10. Critérios de aceitação

**Resultado. Se faltar tempo, são estes:**

- [ ] Um subagente novo, só com o endereço e a tarefa nas palavras de quem usa, completa a jornada principal em inglês e em português, em desktop e em celular, sem erro no console, com menos cliques errados e retornos que na Fase 2. Os números estão no relatório.
- [ ] Primeira impressão e teste dos rótulos: nota igual ou maior que antes, com o mesmo gabarito, e menos termos apontados como jargão.
- [ ] Produto único: na folha com todas as telas finais, nenhuma tela é apontada como "de outro produto" pelos dois subagentes.
- [ ] Menos, não mais: rotas, itens de menu, arquivos `.tsx`, linhas de `frontend/src` e entradas de tradução iguais ou abaixo da linha de base, com `git diff --shortstat main...ux-overhaul -- frontend/src` no relatório. Cada número que subiu tem justificativa.
- [ ] Escalas fechadas do `DESIGN.md` respeitadas: zero valor arbitrário de tamanho de letra, raio, sombra e duração fora de `ui.tsx` e `index.css`.
- [ ] Zero `<input>`, `<select>` e `<textarea>` fora de `ui.tsx`, e `<button>` cru só nas exceções listadas no `DESIGN.md`.
- [ ] A busca pelos termos proibidos do glossário em `frontend/src` (incluindo `i18n/` e `guide.ts`) dá zero, com controle positivo.
- [ ] As capacidades protegidas continuam de pé: as sete cenas do roteiro do vídeo se completam no app final, e o roteiro e o `devpost-draft.md` usam os nomes novos.
- [ ] Nenhum P0 em aberto. P0 só fica adiado se depender de mim, e aparece no começo da mensagem final.

**Processo:**

- [ ] Fora os casos da seção 3, a rodada da Fase 1 foi a única parada.
- [ ] Cada uma das quatro hipóteses tem veredito com evidência em `03-diagnostico.md`.
- [ ] Todo P1 está resolvido ou adiado com motivo escrito.
- [ ] Suíte, lint e build passando, com os números de antes e depois.
- [ ] Mudanças do OpenSpec validadas com `--strict` e arquivadas, ou listadas como pendentes com o motivo.
- [ ] `README.md`, guia do app e `DESIGN.md` descrevem o console como ele ficou.
- [ ] Tudo no branch `ux-overhaul`, nada enviado, `main` intocado, meus servidores intocados, os seus encerrados.
- [ ] `05-relatorio-final.md` escrito, e a mensagem final segue a seção 9.
