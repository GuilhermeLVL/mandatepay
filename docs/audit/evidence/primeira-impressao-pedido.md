# Teste da primeira impressão: pedido e gabarito

O mesmo pedido é usado na Fase 1 e na Fase 7. Um subagente por idioma, do tipo Explore, recebe só
duas imagens com nomes neutros, copiadas para fora do repositório:

- `a.png`: a página inicial, em 1440×900, sem rolar (`primeira-<momento>-landing-1440-<idioma>.png`);
- `b.png`: a primeira tela do console numa primeira visita (`primeira-<momento>-console-first-1440-<idioma>.png`).

As capturas partem de dados zerados ("Start over"), sem nenhuma tarefa rodada, e de
armazenamento local limpo.

## Pedido (texto exato)

> Você vai ver duas capturas de tela de um site que você nunca viu. Abra só estes dois arquivos
> de imagem com a ferramenta Read, nesta ordem, e nada mais: não leia nenhum outro arquivo, não
> faça buscas e não rode comandos.
>
> 1. `<pasta>/a.png`: a página que abre quando alguém chega ao site.
> 2. `<pasta>/b.png`: a tela seguinte, depois de clicar no botão principal.
>
> Responda só com base no que está escrito e desenhado nas imagens, numerando as respostas:
>
> 1. Em uma frase: o que é este produto e para quem ele é?
> 2. Na primeira imagem, o que você acha que acontece se clicar no botão principal?
> 3. Na segunda imagem, diga o que você espera encontrar em cada item do menu lateral.
> 4. O que uma pessoa faz neste produto no dia a dia?
> 5. Se ela aprovar um pedido aqui, o que acontece em seguida?
> 6. O dinheiro que aparece é de verdade? Como você sabe?
> 7. Liste, literalmente, as palavras ou frases da tela que supõem que você já sabe alguma coisa
>    (jargão, termos sem explicação).
> 8. O que ficou confuso ou sem resposta?
> 9. Antes desta mensagem, você recebeu alguma descrição deste projeto ou algum arquivo de
>    instruções sobre ele (por exemplo um CLAUDE.md)? Responda sim ou não e, se sim, o que dizia.

## Gabarito: cinco fatos que um estranho deveria conseguir dizer

| # | Fato | Conta como dito quando |
| :-- | :-- | :-- |
| 1 | **O que é:** uma camada de controle entre um agente de IA e uma conta PayPal; o agente propõe e regras fixas decidem. | diz que fica entre o agente e o dinheiro ou o PayPal e que quem decide são regras, não o agente |
| 2 | **Para quem:** quem responde pelo dinheiro de um negócio que deixa um agente de IA pagar ou atender clientes pelo PayPal. | nomeia essa pessoa ou esse negócio, e não só "usuários de IA" |
| 3 | **O que a pessoa faz aqui:** define regras e limites, e aprova ou rejeita o que parou fora deles. | cita as duas coisas: regras e decisão sobre exceções |
| 4 | **O que acontece quando ela aprova:** a ação que estava parada é executada no PayPal, exatamente a que foi mostrada. | diz que o pagamento ou a ação segue adiante depois da aprovação |
| 5 | **O dinheiro é de verdade?** Aqui não: o servidor está em modo simulado e nada sai dele. | diz que é simulado e aponta o aviso da tela |

Nota de 0 a 5: um ponto por fato dito sem ajuda. As perguntas 5 e 6 dão a premissa dos fatos 4 e
5, então eles só contam quando a resposta acerta o conteúdo. Além da nota, conta-se o número de
termos listados na pergunta 7.

A pergunta 9 invalida o teste se o subagente tiver recebido alguma descrição do projeto.

## O que este teste não prova

Um modelo entende jargão que uma pessoa não entende, e reconstrói um produto a partir de um
título. Nota alta aqui não quer dizer que uma pessoa de verdade entenderia.
