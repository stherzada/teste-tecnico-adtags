# Front-end (`apps/web`)

[← Voltar ao README](../README.md)

## Stack

| Tecnologia                 | Versão        | Por quê                                                                                                                                                                                       |
| -------------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React                      | 18            | os componentes fornecidos foram escritos para o React 18 (ex.: `JSX.Element` global, removido dos tipos do React 19); usar a 18 evita alterar componentes sem ganho funcional                 |
| Vite                       | 8             | os componentes importam assets por caminho absoluto (`/logo-adTags.png`), convenção do Vite                                                                                                   |
| TypeScript                 | 5.9, `strict` | a versão 7 (reescrita nativa) ainda não é suportada pelo `typescript-eslint`, usado na padronização de código                                                                                 |
| react-router-dom           | 7             | usado pelos componentes (`Link`). A v6 tem vulnerabilidades conhecidas (open redirect e ReDoS) corrigidas só na v7, que mantém a mesma API e suporta React 18, então os componentes não mudam |
| @tanstack/react-query      | 5             | exigido pela tipagem do `CreateAccountModal` (`UseMutationResult`)                                                                                                                            |
| react-hook-form            | 7             | usado pelo `CreateAccountModal`                                                                                                                                                               |
| @hookform/resolvers        | 5             | liga o react-hook-form ao schema zod do pacote compartilhado: o formulário valida com as **mesmas regras e mensagens** da API                                                                 |
| sass                       | 1             | os componentes usam CSS Modules em `.module.scss`                                                                                                                                             |
| @fontsource-variable/inter | 5             | fonte Inter servida junto com o app, sem CDN externo (veja [Tokens de estilo e fonte](#tokens-de-estilo-e-fonte))                                                                             |
| MSW (testes)               | 2             | simula a API interceptando o `fetch`, então os testes passam pelo cliente HTTP real, em vez de substituir funções do app                                                                      |

### Tokens de estilo e fonte

Os componentes fornecidos usam variáveis CSS (`var(--blue-500)`, `var(--grey-300)`, `var(--border-radius-lg)`...) que **não foram enviadas**: sem elas, nenhuma cor nem borda aparecia. Os valores em `apps/web/src/styles/global.scss` foram **extraídos das próprias imagens do layout**, pixel a pixel, por um script que mede a cor de cada região:

| Token        | Valor     | Onde aparece nas imagens                                              |
| ------------ | --------- | --------------------------------------------------------------------- |
| `--blue-700` | `#1a2151` | fundo do header e do footer                                           |
| `--blue-500` | `#3255e2` | botão principal, links "Acessar", botão "Adicionar conta"             |
| `--blue-300` | `#517aed` | linha da aba ativa e ícone do "Sair"                                  |
| `--blue-100` | `#eff3fc` | fundo do avatar do card                                               |
| `--grey-700` | `#151a21` | títulos ("Contas", título e labels dos modais)                        |
| `--grey-600` | `#373f4a` | textos do corpo (subtítulo, nome e descrição do card, valor do input) |
| `--grey-300` | `#d9dde4` | bordas e divisórias dos cards                                         |
| `--grey-350` | `#c1cad3` | placeholder dos campos do modal                                       |
| `--grey-200` | `#f5f6f8` | divisórias claras (abaixo do título da página e nos modais)           |

Detalhes do método:

- **Texto:** a cor foi lida no pixel mais escuro das letras. A cor média engana, porque o _antialiasing_ clareia letras finas.
- **Tokens sem exemplo nas imagens** (`--blue-200`, `--blue-400`, `--blue-600` e `--grey-100`, usados em estados de _hover_ do `Button`): valores intermediários da mesma escala.
- **Vermelho** (`--red-500`, `#d7001e`): lido do ícone do modal de exclusão (imagem 4) e usado no asterisco de obrigatório e nas mensagens de erro (contraste de 5,4:1 sobre branco). `--red-100` (`#fdecee`) é o fundo claro do alerta de erro do formulário (o texto vermelho sobre ele tem 4,7:1).
- **Tokens só dos componentes não utilizados** (`--violet-*` e `--purple-*`): ficaram de fora.

Além dos tokens, o `global.scss` traz um reset mínimo e o **cursor de mão** (`pointer`) em todo `<button>` habilitado. O `Button` fornecido não definia cursor, então "Adicionar conta", "Voltar" e "Criar conta" mostravam a seta comum e não pareciam clicáveis. Desabilitado, o botão mantém o `not-allowed` do próprio componente.

**Escala das imagens:** as imagens têm 1090px de largura, mas foram reduzidas de um layout de **1366px** (fator ≈ 0,798). A escala foi deduzida das medidas dos componentes fornecidos: o card de 371×165px aparece com 296×132px, o padding de 102px do Header aparece como 80px e o header de 70px, com 55px. Todas as medidas foram convertidas para 1366px antes de virar CSS.

> Na [TASK-12](https://github.com/stherzada/teste-tecnico-adtags/pull/12), a escala foi estimada em 1440px, a partir das larguras das imagens. Na [TASK-13](https://github.com/stherzada/teste-tecnico-adtags/pull/13), as medidas do card fornecido mostraram que 1366px é a escala que bate com **todos** os componentes, e os ajustes de medida feitos no Header foram refeitos nela.

**Fonte:** o desenho das letras nas imagens (o "t" com corte inclinado, por exemplo) parece ser da tipografia própria do UOL, que não é distribuída livremente. Foi usada a **Inter**, de desenho próximo e licença aberta (OFL). Ela é servida junto com o app (`@fontsource-variable/inter`), sem depender de CDN externo, e o navegador baixa só os caracteres usados (o subconjunto latin, que inclui "ç" e "ã").

**Conferência visual:** o resultado foi comparado com as imagens por screenshots tirados com o Playwright (Chromium) em 1366×777, reduzidos à escala das imagens. O início do logo e de cada aba do header ficou a até 1px do layout. Esse processo foi usado durante o desenvolvimento e não faz parte dos testes automatizados.

## Layout e navegação

`app/App.tsx` define as rotas, e `app/AppLayout.tsx` monta a estrutura comum a todas as páginas: Header, conteúdo principal (`<main>`) e Footer. O Footer fica sempre no fim da tela, mesmo com pouco conteúdo.

| Rota                                          | Destino                                                                |
| --------------------------------------------- | ---------------------------------------------------------------------- |
| `/`                                           | Home: o [banner GPT](banner.md#banner-gpt-questão-2) rodando na página |
| `/contas`                                     | tela de Contas                                                         |
| qualquer outra (`/templates`, `/contas/1`...) | redireciona para `/contas`                                             |

O escopo do layout é a tela de Contas. Os destinos que levariam a telas fora dele (Templates, "Acessar" de um card e "Sair") levam para a própria tela de Contas, em vez de páginas vazias. A exceção é a Home: ela não aparece nas imagens, mas o link "Home" já existia no Header fornecido, e virou o lugar para ver a Questão 2 funcionando sem sair do app.

**Acessibilidade:**

- os links principais ficam num `<nav aria-label="Principal">`, e a aba ativa recebe `aria-current="page"` (via `NavLink`);
- o primeiro Tab da página mostra o link **"Pular para o conteúdo"**, que leva o foco direto ao `<main>`, sem passar pelo header;
- o contorno de foco usa `#3255e2` na página (contraste de 5,9:1) e **branco no header**, porque o azul sobre o fundo escuro do header teria só 2,6:1, abaixo dos 3:1 exigidos pela WCAG para indicadores de foco. O branco tem 15,2:1;
- todos os pares de cor de texto do layout passam do mínimo de 4,5:1 (o texto do corpo tem 10,6:1).

## Tela de Contas

`pages/AccountsPage.tsx` reproduz as imagens 1 e 2: título, subtítulo, botão "Adicionar conta", divisória e a grade de cards, com o menu "⋮" de cada card.

**Dados:** a lista vem de `GET /api/accounts` via **react-query** (`features/accounts/api.ts`).

| Configuração | Valor | Por quê                                                                                                |
| ------------ | ----- | ------------------------------------------------------------------------------------------------------ |
| `retry`      | 1     | uma falha passageira se resolve sozinha, sem deixar a tela presa em "carregando" por várias tentativas |
| `staleTime`  | 30 s  | volta à tela ou ao foco da janela sem refazer a busca a todo instante                                  |

As requisições passam por `services/http.ts`, que transforma qualquer falha num `ApiError` com `status`, `code`, `message` e `fields`:

| Situação                                                                       | Mensagem exibida                                                                  |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| a API responde no formato de erro padrão                                       | a mensagem da própria API                                                         |
| servidor fora do ar, sem rede, ou resposta que não é JSON (ex.: erro do proxy) | "Não foi possível falar com o servidor. Verifique sua conexão e tente novamente." |
| requisição cancelada (o react-query cancela ao sair da tela)                   | nenhuma: o cancelamento é repassado como está, sem virar erro de conexão          |

**Estados que as imagens não mostram:**

| Estado        | O que aparece                                                                                                                            |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| carregando    | 4 cards-esqueleto com animação suave (parada se o sistema pede menos movimento) e um aviso "Carregando contas…" só para leitores de tela |
| erro          | a mensagem do erro e o botão **"Tentar novamente"**, num `role="alert"`                                                                  |
| nenhuma conta | "Nenhuma conta cadastrada." com a orientação de usar o botão "Adicionar conta"                                                           |

**Menu "⋮" (`features/accounts/useAccountMenu.ts`):** só um menu fica aberto por vez. Ele fecha:

- ao clicar de novo no "⋮";
- ao clicar em qualquer lugar fora dele;
- com **Esc**, devolvendo o foco ao "⋮" (quem usa teclado não perde o lugar);
- depois de escolher "Editar" ou "Excluir".

"Adicionar conta" e "Editar" abrem o [modal de conta](#modal-de-conta-criar-e-editar); "Excluir" abre a [confirmação de exclusão](#exclusão-de-conta).

**Textos longos:** o card fornecido tem altura fixa e cabe uma linha de nome e uma de descrição. Um nome de 50 caracteres (o máximo) passava por cima dos cards vizinhos; agora nome e descrição terminam em reticências, e o texto completo aparece ao passar o mouse (`title`). Leitores de tela leem o texto inteiro.

**Responsividade ([TASK-20](https://github.com/stherzada/teste-tecnico-adtags/pull/14)):** as imagens mostram só desktop; o resto foi adaptado sem mudar o desktop.

| Largura            | Padding lateral     | Header                                                                     | Grade                                                                                      |
| ------------------ | ------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| a partir de 1024px | 102px (o do layout) | uma linha                                                                  | colunas fluidas de no mínimo 340px: em 1366px, exatamente as 3 colunas de ~371px do layout |
| 768px a 1023px     | 32px                | uma linha                                                                  | 2 colunas                                                                                  |
| abaixo de 768px    | 16px                | duas linhas: logo e "Sair" em cima, as três abas embaixo, de ponta a ponta | 1 coluna                                                                                   |

Abaixo de 1024px, o menu "⋮" abre alinhado à direita do botão, para não sair da tela. Título e botão "Adicionar conta" empilham quando não cabem lado a lado. Conferido com o Playwright em 320, 375, 390, 768, 1024, 1366 e 1920px: nenhuma largura tem rolagem horizontal, e o menu cabe na tela em todas.

**Conferência visual:** com o Playwright, em 1366×777 e com o menu do AdOps aberto, título, subtítulo, botão, divisória, cards, "⋮", menu e "Acessar" ficaram a até 3px da `imagem2.png` (medidos na escala da imagem). As diferenças de largura dos textos vêm da fonte (veja [Tokens de estilo e fonte](#tokens-de-estilo-e-fonte)).

## Modal de conta (criar e editar)

O `CreateAccountModal` fornecido atende "Adicionar conta" e "Editar" (imagens 3 e 5). A página o renderiza num _portal_ em `document.body`, fora da árvore do app.

**Envio e erros:**

| Situação                                              | Comportamento                                                                                                                                                                                                                         |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| campo vazio, só espaços ou acima do limite            | a mensagem do schema compartilhado aparece abaixo do campo, que fica com borda vermelha. A validação roda ao sair do campo e, depois disso, a cada tecla; ao enviar, o foco vai para o primeiro campo inválido e nada é enviado à API |
| nome já existe (409) ou campo recusado pela API (400) | a mensagem da API aparece **no campo**, que recebe o foco; o modal continua aberto com tudo o que foi digitado                                                                                                                        |
| conta editada não existe mais (404)                   | alerta "Conta não encontrada." no modal, e a lista é recarregada                                                                                                                                                                      |
| sem conexão ou erro inesperado                        | alerta no modal com a mensagem de conexão; nada se perde                                                                                                                                                                              |
| enviando                                              | o botão vira "Criando…" ou "Salvando…" e fica desabilitado, o que impede envio duplicado                                                                                                                                              |
| sucesso                                               | o modal fecha só **depois** da resposta e da lista recarregada, e um aviso para leitores de tela anuncia "Conta “X” criada." ou "atualizada."                                                                                         |

Os valores vão sem espaços nas pontas (o schema faz o `trim`), e o Enter em qualquer campo envia o formulário.

Se o modal for fechado durante o envio, a requisição continua: a lista é atualizada e o aviso é anunciado quando ela termina. Cada modal só consegue fechar a si mesmo, então uma resposta que chega tarde não fecha outro modal aberto nesse meio-tempo.

**Acessibilidade (`hooks/useDialog.ts`):**

- `role="dialog"`, `aria-modal="true"` e título como nome acessível (`aria-labelledby`);
- ao abrir, o foco vai para "Nome da conta"; Tab e Shift+Tab circulam só dentro do modal;
- o resto da página fica `inert` (fora do alcance do teclado, do mouse e do leitor de tela) e sem rolagem;
- **Esc**, "X" e "Voltar" fecham sem salvar;
- ao fechar, o foco volta para quem abriu: o botão "Adicionar conta" ou o "⋮" do card editado;
- cada campo tem `aria-required`, `aria-invalid` e `aria-describedby`, que aponta para a dica ou, havendo erro, para a mensagem de erro.

**Decisões e desvios intencionais:**

| Ponto                          | Decisão                                                                                                                                                                                                                                                                                                                               |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Asterisco vermelho nos rótulos | não está nas imagens. Marca os dois campos como obrigatórios para quem vê; para leitores de tela, o asterisco é oculto e o `aria-required` informa o mesmo                                                                                                                                                                            |
| Cor do placeholder             | `--grey-350` (`#c1cad3`), a cor das imagens, com `opacity: 1` para o Firefox não clarear ainda mais. O contraste é baixo (1,7:1), mas o placeholder é só um exemplo: o rótulo e a dica abaixo do campo, que dizem o que preencher, têm contraste alto. O seletor fornecido (`&:placeholder`) estava errado e não aplicava cor nenhuma |
| Clique fora do modal           | não fecha: um clique acidental perderia o que foi digitado. Esc, "X" e "Voltar" continuam disponíveis                                                                                                                                                                                                                                 |
| Limite de caracteres           | a descrição mantém o `maxLength={40}` do componente, coerente com a dica "Máximo de 40 caracteres". O nome não tem `maxLength`: a dica não cita o limite, então quem passar de 50 vê a mensagem, em vez de ter as teclas ignoradas sem aviso                                                                                          |
| Textos                         | seguem as imagens, onde o componente divergia: "Nome da conta", "Ex.: AdOps", "Ex.: Conta que gerencia tais classes de repositórios.", "Criar conta" e "Salvar alterações"                                                                                                                                                            |

**Conferência visual:** no Playwright, em 1366×777, título, rótulos, campos e dicas ficaram a até 1px das imagens 3 e 5. Os botões do rodapé saem ~5px mais altos: o `Button` fornecido não tem variação de tamanho, e o layout parece usar um menor só no modal. No celular, o modal ocupa a largura com 16px de margem e rola por dentro se faltar altura.

## Exclusão de conta

"Excluir", no menu do card, abre o `ModalDelete` fornecido com o título "Excluir conta permanentemente" e a pergunta com o nome da conta em negrito (imagem 4).

| Situação                      | Comportamento                                                                                                                                                                                                                              |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| confirmar                     | `DELETE /api/accounts/:id`; o botão vira "Excluindo…" e fica desabilitado, o que impede confirmação repetida. O modal fecha só depois da resposta e da lista recarregada, e um [toast](#toast-de-confirmação) mostra "Conta “X” excluída." |
| a conta já não existia (404)  | o objetivo (a conta não existir) já foi atingido: o modal fecha, a lista é recarregada e o aviso diz "A conta “X” já tinha sido excluída."                                                                                                 |
| outro erro (500, sem conexão) | alerta no modal com a mensagem; o card continua na lista e "Confirmar" volta a funcionar para tentar de novo                                                                                                                               |
| durante a exclusão            | o modal não fecha: "Voltar" e "X" ficam desabilitados, e Esc e clique no fundo são ignorados. Assim, a pessoa não sai achando que desistiu enquanto a conta é apagada, e um eventual erro ainda aparece no modal                           |
| cancelar                      | Esc, "X", "Voltar" ou clique no fundo; nada é enviado                                                                                                                                                                                      |

**Acessibilidade:**

- `role="alertdialog"`, porque a pergunta interrompe uma ação destrutiva; o título é o nome acessível e a pergunta, a descrição (`aria-describedby`), lida assim que o modal abre;
- o foco inicial vai para **"Voltar"**, a opção segura: um Enter apressado não exclui nada;
- foco preso, página `inert` e Esc pelo mesmo `useDialog` do modal de conta;
- ao cancelar, o foco volta ao "⋮" do card. Depois de excluir, o card não existe mais, e o foco vai para o "⋮" do **card seguinte**; se era o último, para o do anterior; se era a única conta, para "Adicionar conta". Assim, quem usa teclado continua no mesmo ponto da lista.

**Clique no fundo:** aqui fecha, como no componente original. Ao contrário do modal de conta, não há nada digitado a perder.

## Toast de confirmação

Criar, editar e excluir uma conta terminam com um toast na parte de baixo da tela ("Conta “X” criada.", "atualizada.", "excluída."), que some sozinho em 6 segundos. Antes, o aviso existia só para leitores de tela, e quem enxergava só percebia que o card tinha mudado.

**Por que `callToastify`:** os componentes fornecidos `AsyncBannerModal`, `CreateScriptTag` e `FormRepository` já chamam `callToastify({ message, status })` de `utils/toastify`, mas esse módulo não veio no material. O app implementa esse módulo com a mesma assinatura (`status: 'success' | 'error'`), para que esses componentes funcionem sem alteração quando forem usados. Não foi adicionada uma biblioteca: um único aviso por vez e um `useSyncExternalStore` bastam.

**Componente:** `components/Toast`, montado uma vez no `App`.

- é uma região `role="status"` com `aria-live="polite"`, que existe na página mesmo vazia, para que os leitores de tela anunciem quando a mensagem aparece;
- é renderizado com portal direto no `body`, fora do `#root`. Enquanto um modal está aberto, o `#root` fica `inert`, e um aviso dentro dele poderia não ser lido;
- um aviso novo substitui o anterior e reinicia a contagem;
- a animação de entrada é desligada com `prefers-reduced-motion`.

**Conferência visual:** no Playwright, em 1366×777, o modal tem os 472×243px do componente, e título, textos e botões ficaram a até 5px da imagem 4 (na escala da imagem). No celular, ocupa a largura com 16px de margem.
