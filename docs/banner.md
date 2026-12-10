# Banner GPT (Questão 2)

[← Voltar ao README](../README.md)

`apps/banner/src/banner-gpt.js` é um único arquivo JavaScript, sem dependências nem build. Cada [release](qualidade.md#release) traz também a versão minificada, `banner-gpt.min.js`. Basta colar numa página:

```html
<script src="banner-gpt.js"></script>
```

ou colar o conteúdo do arquivo dentro de uma tag `<script>`, no `<head>` ou no `<body>`. Se ele rodar antes de o `body` existir, cria o banner no `DOMContentLoaded`. O script faz tudo sozinho:

1. **Carrega a GPT:** injeta `https://securepubads.g.doubleclick.net/tag/js/gpt.js` com `async`. Se a página já tem esse script, não injeta de novo, e uma fila `googletag.cmd` que já exista é reaproveitada.
2. **Cria o contêiner:** um `<aside aria-label="Publicidade">` no fim do `body`, com o div onde a GPT desenha o anúncio. O `aside` marca a região como conteúdo complementar, e leitores de tela anunciam o que ela é.
3. **Aplica o CSS:** uma tag `<style>` com o posicionamento flutuante (abaixo).
4. **Define e exibe o slot:** dentro de `googletag.cmd.push`, cria o SizeMapping, define o slot `/8804/teste/qa1`, chama `enableServices()` e `display()`.
5. **Agenda o refresh:** a cada 30 segundos, `googletag.pubads().refresh([slot])`.

Além do que o PDF pede, o script se protege de situações comuns numa página real:

| Situação                                                 | Comportamento                                                                                                                                                                                                                                                                                                     |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| a GPT não tem anúncio para entregar (no-fill)            | o contêiner recebe `hidden` e some; volta a aparecer no próximo refresh que trouxer anúncio                                                                                                                                                                                                                       |
| a janela cruza os 768px (girar o celular, redimensionar) | refresh na hora, para o formato trocar sem esperar até 30s. A contagem de 30s recomeça a partir daí                                                                                                                                                                                                               |
| o script é colado duas vezes                             | a segunda execução não faz nada: um só `gpt.js`, um só banner, um só timer                                                                                                                                                                                                                                        |
| o `gpt.js` não carrega (bloqueador de anúncios, rede)    | nenhum timer é criado; o contêiner vazio não ocupa espaço                                                                                                                                                                                                                                                         |
| `?banner_debug=1` na URL                                 | registra no console, com o prefixo `[banner-gpt]`: carregamento, slot exibido, anúncio entregue ou vazio, cada refresh e o motivo, e falhas                                                                                                                                                                       |
| páginas SPA (React, Vue...)                              | `window.bannerGptQa1.destroy()` remove o contêiner e o CSS, para o refresh e destrói o slot (`googletag.destroySlots`). É o que a Home usa ao sair da página. Essa função é só para tirar o banner da página. O refresh continua sendo sempre `refresh([slot])`, sem destruir nem recriar a tag, como o PDF exige |

| Viewport          | Tamanho (SizeMapping) | Posição (CSS)                                            |
| ----------------- | --------------------- | -------------------------------------------------------- |
| a partir de 768px | 728x90                | `position: fixed; bottom: 0`, centralizado na horizontal |
| abaixo de 768px   | 300x250               | `position: fixed; right: 20px; bottom: 20px`             |

**Decisões:**

| Ponto                  | Decisão                                                                                                                                                                                                                                                         |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Refresh                | `pubads().refresh([slot])`, como exige o PDF: só o slot do banner, sem `location.reload`, sem `clear()` e sem recriar a tag. O `setInterval` só começa depois que a GPT carrega e o slot é exibido. Se o `gpt.js` não carregar, nenhum timer fica rodando à toa |
| Tamanho do contêiner   | não tem largura nem altura fixas: assume o tamanho do anúncio. Uma caixa fixa de 728x90 invisível, enquanto o anúncio não chega, ficaria por cima da página e bloquearia cliques nos links embaixo dela                                                         |
| Breakpoint             | o mesmo 768px no SizeMapping e na media query do CSS, para o formato e a posição trocarem juntos                                                                                                                                                                |
| Centralizar no desktop | `left: 50%` + `translateX(-50%)`, como na ilustração do PDF                                                                                                                                                                                                     |
| `z-index: 9999`        | alto o bastante para flutuar sobre o conteúdo comum, sem usar o valor máximo, que deixaria o anúncio por cima até de modais críticos da página que o recebe                                                                                                     |
| Nomes                  | `id` e constantes com o prefixo `banner-gpt-qa1`, para não colidir com o HTML da página                                                                                                                                                                         |
| JavaScript puro        | `(() => { ... })()` não vaza variáveis para a página. Sintaxe ES2015+, suportada pelos navegadores atuais                                                                                                                                                       |

**Conferência com a GPT real (Playwright, Chromium):** uma página HTML simples só com o `<script>`:

- em 1366×777, a GPT entregou o criativo de teste 728x90, centralizado e com `bottom: 0`;
- em 375×812, entregou o 300x250, a 20px da direita e 20px de baixo;
- em 67 segundos, cada tamanho fez 3 pedidos de anúncio: o inicial e dois refreshes, com 29,9s e 30,0s de intervalo;
- com o `<script>` no `<head>`, os dois formatos também foram entregues;
- ao redimensionar a janela de 1366px para 600px, veio um refresh imediato com o 300x250, a 20px da direita e de baixo;
- com `?banner_debug=1`, o console registrou carregamento, exibição, anúncio entregue, o refresh de 30s e o refresh da troca de breakpoint.

**Testes:** com Vitest + jsdom, um `googletag` falso e relógio simulado. O teste lê o arquivo e executa o conteúdo, como acontece quando ele é colado numa página.

## Onde ver o banner

| Onde                      | Como                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home do app               | `npm run dev` e http://localhost:5173. A Home busca o `banner-gpt.js` e executa o conteúdo na própria página, como se ele tivesse sido colado numa tag `<script>`. Cada visita à Home guarda o banner que ela mesma criou e só remove esse banner; por isso as montagens repetidas do `StrictMode` não removem o banner errado. Ela mostra um painel com o formato entregue, o número de refreshes e a contagem para o próximo, e remove o banner ao sair (`destroy()`). Diminuir a janela abaixo de 768px troca o formato na hora. Se nenhum anúncio preenchido chegar em 10s, um aviso explica que bloqueadores de anúncio e a proteção contra rastreamento do navegador costumam bloquear a GPT. Sem esse aviso, o painel ficaria parado em "carregando…" sem explicação |
| Demonstração em HTML puro | http://localhost:5173/banner-demo/ (com `npm run dev`) ou http://localhost:5174 (com `npm run dev:banner`). É `apps/banner/demo/index.html`: uma página simples com o mesmo painel e só um `<script src="banner-gpt.js">`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

O `npm run dev:banner` usa um servidor de poucas linhas em Node puro (`apps/banner/scripts/serve-demo.mjs`), sem dependências. No app web, um plugin do Vite (`vite.config.ts`) serve a mesma demonstração em `/banner-demo/` e a copia para o build.

**Bloqueadores de anúncio:** se o banner não aparecer, verifique se há um bloqueador (uBlock, AdBlock, Brave Shields) ou a proteção contra rastreamento no modo estrito. Eles bloqueiam o `gpt.js` ou os pedidos a `securepubads.g.doubleclick.net/gampad/ads`. Desative o bloqueador para `localhost` ou use uma janela anônima sem extensões.

**Por que a Home não usa prévias em iframe:** a primeira ideia era mostrar o desktop e o mobile lado a lado, cada um num iframe com a largura da tela correspondente. Testando com a GPT real, a escolha de tamanho do SizeMapping dentro de iframes não segue a largura do iframe: às vezes segue a janela de fora, às vezes o tamanho visível do iframe. O iframe de 375px recebeu o 728x90, mesmo sendo de outra origem e com `sandbox`. Prévias assim mostrariam o formato errado. Por isso a Home roda o banner direto na página, onde a GPT mede a janela real, e a troca de formato é vista redimensionando a janela.
