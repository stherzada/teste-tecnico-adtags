# Teste Técnico — AdTags

[![CI](https://github.com/stherzada/teste-tecnico-adtags/actions/workflows/ci.yml/badge.svg)](https://github.com/stherzada/teste-tecnico-adtags/actions/workflows/ci.yml)

Solução do teste técnico para a vaga de Desenvolvedor:

| Questão | Descrição                                                                        | Stack                           |
| ------- | -------------------------------------------------------------------------------- | ------------------------------- |
| **01**  | Página de Contas (layout das imagens 1 a 5) + backend de registro                | React + Express + SQLite        |
| **02**  | Banner flutuante via Google Publisher Tag (`/8804/teste/qa1`) com refresh de 30s | JavaScript puro (arquivo único) |

**Para avaliar:** [como rodar](#como-rodar) · [roteiro de avaliação](#roteiro-de-avaliação) · [requisitos do PDF](#requisitos-do-pdf) · [arquivos do último release](https://github.com/stherzada/teste-tecnico-adtags/releases/latest)

## Sumário

- [Como rodar](#como-rodar)
- [Requisitos do PDF](#requisitos-do-pdf)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Questão 1: página de Contas](#questão-1-página-de-contas)
- [Questão 2: banner GPT](#questão-2-banner-gpt)
- [Qualidade e entrega](#qualidade-e-entrega)
- [Processo e histórico](#processo-e-histórico)

## Como rodar

Pré-requisitos: **Node.js 22.13 ou superior** (versão fixada em `.nvmrc`) e npm 10 ou superior. Com uma versão anterior do Node, o `npm install` para no início com uma mensagem clara.

```bash
nvm install       # opcional, para quem usa nvm: instala e ativa a versão do .nvmrc
npm install       # instala tudo e cria os arquivos .env
npm run dev       # sobe a API (3333) e o front-end (5173) juntos
```

Acesse **http://localhost:5173**. Os arquivos `.env` são criados pelo `npm install` a partir dos `.env.example` e validados quando a API sobe ([detalhes](docs/ambiente.md#configuração-env)).

**Trocou a versão do Node depois de instalar?** Rode `npm rebuild better-sqlite3`. O binário do SQLite é específico de cada versão principal do Node, e sem isso a API acusa `was compiled against a different Node.js version`.

### Roteiro de avaliação

Com `npm run dev` rodando:

1. **Contas (imagens 1 e 2):** abra http://localhost:5173/contas e use o "⋮" de um card para ver o menu.
2. **Criar, editar e excluir (imagens 3, 5 e 4):** "Adicionar conta", "Editar" e "Excluir". Recarregue a página ou reinicie a API: as mudanças continuam lá, gravadas no SQLite. Para voltar às 4 contas iniciais, `npm run db:reset`.
3. **Banner (Questão 2):** abra a Home (http://localhost:5173). O 728x90 aparece colado embaixo, e o painel conta os refreshes a cada 30s. Diminua a janela para menos de 768px para ver o 300x250 no canto inferior direito. Se nenhum anúncio aparecer, desative o bloqueador de anúncios ou use uma janela anônima.
4. **Banner fora do app:** cole `apps/banner/src/banner-gpt.js` em qualquer página HTML, ou rode `npm run dev:banner` e abra http://localhost:5174.
5. **Testes:** `npm test` roda os 198 testes do monorepo.

### Scripts

| Script                                                      | O que faz                                                                 |
| ----------------------------------------------------------- | ------------------------------------------------------------------------- |
| `npm run dev`                                               | sobe a API e o front-end juntos                                           |
| `npm run dev:banner`                                        | serve só a demonstração do banner em http://localhost:5174                |
| `npm run db:reset`                                          | recria o banco com as 4 contas de exemplo (funciona com a API rodando)    |
| `npm test`                                                  | roda os testes de todos os workspaces                                     |
| `npm run build`                                             | build de produção de todos os workspaces, inclusive o `banner-gpt.min.js` |
| `npm run lint`, `npm run typecheck`, `npm run format:check` | as mesmas checagens do CI                                                 |

## Requisitos do PDF

**Questão 1: página de Contas + backend**

| Exigência                                                    | Como foi atendida                                                                                                                                                                                                                                      |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Layout das imagens 1 a 5                                     | [tela de Contas e menu do card](docs/front-end.md#tela-de-contas), [modal de criar e editar](docs/front-end.md#modal-de-conta-criar-e-editar) e [modal de exclusão](docs/front-end.md#exclusão-de-conta), conferidos contra as imagens por screenshots |
| Componentes de `components/`                                 | `Header`, `Footer`, `Button`, `CardAccount`, `CreateAccountModal`, `ModalDelete` e `Icons`, importados primeiro sem alteração ([componentes fornecidos](docs/componentes.md#componentes-e-assets-fornecidos))                                          |
| Imagens e ícones de `public/`                                | logo e ícones servidos de `apps/web/public/`, idênticos byte a byte aos enviados                                                                                                                                                                       |
| Registrar alterações e criações de componentes, com o motivo | [alterações nos componentes](docs/componentes.md#alterações-nos-componentes), com o motivo e o PR de cada uma, e [componentes e módulos criados](docs/componentes.md#componentes-e-módulos-criados)                                                    |
| Backend com listagem, criação, edição e exclusão             | API Express com `GET`, `POST`, `PUT` e `DELETE` em `/api/accounts` ([endpoints](docs/api.md#endpoints))                                                                                                                                                |
| Banco obrigatoriamente em SQLite                             | `better-sqlite3`, com migrations e as 4 contas das imagens na criação ([banco de dados](docs/api.md#banco-de-dados-sqlite))                                                                                                                            |
| Repositório no GitHub, rodando localmente, sem deploy        | `npm install` e `npm run dev` ([como rodar](#como-rodar)); o CI repete a instalação limpa em Ubuntu e Windows                                                                                                                                          |

**Questão 2: banner GPT** (detalhes em [Banner GPT](docs/banner.md#banner-gpt-questão-2))

| Exigência                                                                   | Como foi atendida                                                                                                                       |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Um único arquivo `.js`, que desenha o banner ao ser colado em qualquer HTML | `apps/banner/src/banner-gpt.js`, sem dependências; funciona no `<head>` ou no `<body>`                                                  |
| Carregar a GPT de `https://securepubads.g.doubleclick.net/tag/js/gpt.js`    | o script injeta o `gpt.js` com `async` e usa a fila `googletag.cmd`                                                                     |
| Criar o contêiner e aplicar o CSS flutuante                                 | cria um `<aside>` com o div do slot e uma tag `<style>`                                                                                 |
| AdUnit `/8804/teste/qa1`                                                    | `defineSlot('/8804/teste/qa1', [[728, 90], [300, 250]], ...)`                                                                           |
| Desktop: 728x90, fixo, `bottom: 0`                                          | `position: fixed; bottom: 0`, centralizado como na ilustração                                                                           |
| Mobile: 300x250, fixo, `right: 20px; bottom: 20px`                          | `position: fixed; right: 20px; bottom: 20px`                                                                                            |
| SizeMapping alternando os formatos                                          | `addSize([768, 0], [728, 90])` e `addSize([0, 0], [300, 250])`                                                                          |
| Refresh obrigatório a cada 30s com `googletag.pubads().refresh(...)`        | `setInterval` de 30000ms com `refresh([slot])` dentro de `googletag.cmd.push`; conferido com a GPT real: pedidos a cada 30s             |
| Sem `location.reload` e sem destruir ou recriar a tag para atualizar        | o refresh não recarrega a página, não chama `clear()` e não recria o slot; um teste garante um único `defineSlot` após vários refreshes |

## Estrutura do repositório

Monorepo com **npm workspaces**: um único `npm install` instala tudo, e as checagens rodam a partir da raiz.

```
.
├── apps/
│   ├── web/       → Questão 1: front-end React + Vite
│   ├── api/       → Questão 1: API Express + SQLite
│   └── banner/    → Questão 2: script do banner GPT
├── packages/
│   └── shared/    → schema da conta e formato de erro, usados pelo front e pela API
└── docs/          → detalhes técnicos e decisões de cada parte
```

As regras da conta (campos obrigatórios, limites e mensagens) ficam num lugar só, em `packages/shared`, e valem igual no formulário e na API. Detalhes da estrutura em [docs/ambiente.md](docs/ambiente.md).

## Questão 1: página de Contas

### Front-end

React 18 + TypeScript + Vite, com react-query para os dados e react-hook-form no formulário. React 18 porque os componentes fornecidos foram escritos para ele.

- **Tela de Contas (imagens 1 e 2):** lista vinda da API, com os estados que as imagens não mostram: carregando, lista vazia e erro com "Tentar novamente". O menu "⋮" fecha ao clicar fora, com Esc e depois de escolher uma ação.
- **Criar e editar (imagens 3 e 5):** validação com as mesmas regras e mensagens da API. O modal só fecha depois de salvar; se o nome já existe, o erro aparece no campo, sem perder o que foi digitado.
- **Excluir (imagem 4):** confirmação com o nome da conta. Durante a exclusão, o modal mostra "Excluindo…" e não fecha; se der erro, ele aparece no próprio modal.
- **Aviso de sucesso:** criar, editar e excluir terminam com um toast que some em 6 segundos.
- **Fidelidade ao layout:** as cores foram extraídas das próprias imagens, e as telas foram comparadas com elas por screenshots e ficaram a até 5px do layout.
- **Responsivo e acessível:** funciona de 320px a 1920px; tudo funciona pelo teclado, os modais prendem e devolvem o foco, e os avisos são anunciados por leitores de tela.

Detalhes e decisões em [docs/front-end.md](docs/front-end.md).

### API

Express 5 + SQLite (`better-sqlite3`). O banco é criado na primeira execução, em `apps/api/data/accounts.db`, já com as 4 contas das imagens.

| Método   | Rota                | Sucesso                                    | Erros               |
| -------- | ------------------- | ------------------------------------------ | ------------------- |
| `GET`    | `/api/accounts`     | `200` lista de contas, na ordem de criação | —                   |
| `POST`   | `/api/accounts`     | `201` conta criada                         | `400`, `409`        |
| `PUT`    | `/api/accounts/:id` | `200` conta atualizada                     | `400`, `404`, `409` |
| `DELETE` | `/api/accounts/:id` | `204` sem corpo                            | `404`               |
| `GET`    | `/api/health`       | `200 { "status": "ok" }`                   | —                   |

- Todo erro tem o mesmo formato, `{ "error": { "code", "message", "fields" } }`, e o front trata pelo `code`.
- O nome é único sem diferenciar maiúsculas nem acentos ("AdOps" e "adops" são o mesmo nome), garantido pelo próprio banco.
- A API se recusa a subir com o `.env` inválido e diz o que está errado; no Ctrl+C, termina as requisições em andamento e fecha o banco.

Detalhes e decisões em [docs/api.md](docs/api.md).

### Componentes fornecidos

Os componentes e as imagens enviados foram importados primeiro **sem nenhuma alteração** ([TASK-03](https://github.com/stherzada/teste-tecnico-adtags/pull/3)). Assim, cada alteração aparece depois como um diff próprio, comparável com o original.

**Alterações nos componentes:**

| Componente                                  | O que mudou e por quê                                                                                                                                                                    | PR                                                                                                                                         |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| todos                                       | formatação com Prettier em 37 de 40 arquivos, comprovadamente sem mudar comportamento (AST e CSS compilado idênticos); marcação de executável removida dos arquivos                      | [TASK-05](https://github.com/stherzada/teste-tecnico-adtags/pull/5)                                                                        |
| `CardAccount`, `CreateAccountModal`         | imports diretos em vez do índice `components/index.ts`, que quebrava o build ao reexportar componentes que dependem de arquivos não enviados                                             | [TASK-06](https://github.com/stherzada/teste-tecnico-adtags/pull/6)                                                                        |
| `CreateAccountModal`, `ModalDelete`         | o "X" de fechar virou `<button>`: o `<span>` original não recebia foco nem funcionava pelo teclado                                                                                       | [TASK-06](https://github.com/stherzada/teste-tecnico-adtags/pull/6)                                                                        |
| `CardAccount`                               | "⋮", "Editar" e "Excluir" viraram botões acessíveis pelo teclado; clicar num item deixou de disparar também o clique do "⋮"                                                              | [TASK-06](https://github.com/stherzada/teste-tecnico-adtags/pull/6)                                                                        |
| `Header`                                    | abas "Contas" e "Templates" e o "Sair" reativados como na imagem 1, com a aba ativa sublinhada e ícone de saída próprio (sem adicionar o Material UI); medidas conferidas com as imagens | [TASK-12](https://github.com/stherzada/teste-tecnico-adtags/pull/12), [TASK-13](https://github.com/stherzada/teste-tecnico-adtags/pull/13) |
| `Footer`                                    | o ano do aviso passou de 2027 fixo para o ano atual                                                                                                                                      | [TASK-12](https://github.com/stherzada/teste-tecnico-adtags/pull/12)                                                                       |
| `Icons`                                     | novo ícone `IcLogout` para o "Sair"                                                                                                                                                      | [TASK-12](https://github.com/stherzada/teste-tecnico-adtags/pull/12)                                                                       |
| `CardAccount`                               | nomes longos terminam em reticências em vez de invadir os cards vizinhos; o menu ficou como na imagem 2; o link "Acessar" diz o nome da conta para leitores de tela                      | [TASK-13](https://github.com/stherzada/teste-tecnico-adtags/pull/13)                                                                       |
| `Header`, `Footer`, `CardAccount` (estilos) | layout responsivo: header em duas linhas no celular e card com a largura da coluna                                                                                                       | [TASK-20](https://github.com/stherzada/teste-tecnico-adtags/pull/14)                                                                       |
| `CreateAccountModal`                        | validação com o schema compartilhado; o modal só fecha depois de salvar (antes fechava na hora e perdia o que foi digitado se o nome já existisse); Enter envia; textos das imagens      | [TASK-14](https://github.com/stherzada/teste-tecnico-adtags/pull/15)                                                                       |
| `ModalDelete`                               | espera a exclusão terminar, mostra "Excluindo…" e o erro, se houver; nome da conta em negrito como na imagem 4; foco inicial em "Voltar", a opção segura                                 | [TASK-15](https://github.com/stherzada/teste-tecnico-adtags/pull/16)                                                                       |

**Componentes e módulos criados:** o componente `Toast`; as páginas `AccountsPage` e `HomePage` e o `AppLayout`; o hook `useDialog`, usado pelos dois modais; e o `utils/toastify.ts`, que os componentes fornecidos já importavam mas não veio no material.

**Componentes não usados** pela página (`CardProject`, `Tabs`, `Pagination`...) continuam no repositório sem alteração de código, só com a formatação do Prettier. Os que não passam no lint ou no typecheck, a maioria por depender de arquivos não enviados, ficam fora dessas checagens.

A lista completa, com cada detalhe e o motivo, está em [docs/componentes.md](docs/componentes.md).

## Questão 2: banner GPT

`apps/banner/src/banner-gpt.js` é um único arquivo, sem dependências. Basta colar numa página:

```html
<script src="banner-gpt.js"></script>
```

O script carrega a GPT, cria o contêiner e o CSS, define o slot `/8804/teste/qa1` com SizeMapping e faz o refresh com `googletag.pubads().refresh([slot])` a cada 30 segundos.

| Tela              | Formato | Posição                                      |
| ----------------- | ------- | -------------------------------------------- |
| a partir de 768px | 728x90  | `position: fixed; bottom: 0`, centralizado   |
| abaixo de 768px   | 300x250 | `position: fixed; right: 20px; bottom: 20px` |

Além do que o PDF pede, o script:

- esconde o contêiner quando não há anúncio para entregar;
- troca de formato na hora ao girar o celular ou redimensionar a janela;
- não duplica nada se for colado duas vezes;
- mostra logs no console com `?banner_debug=1` na URL;
- oferece `window.bannerGptQa1.destroy()` para remover o banner em aplicações de página única. Ela nunca é usada para atualizar o anúncio.

**Onde ver:** na Home do app (http://localhost:5173), com um painel que mostra o formato entregue e conta os refreshes, ou numa página HTML pura em http://localhost:5173/banner-demo/.

**Conferido com a GPT real** (Chromium): 728x90 colado embaixo em 1366px, 300x250 a 20px da direita e de baixo em 375px, e pedidos de anúncio a cada 30s, sem recarregar a página.

> **Bloqueadores de anúncio** (uBlock, AdBlock, Brave) impedem a GPT de carregar. Se o banner não aparecer, desative o bloqueador para `localhost` ou use uma janela anônima. A Home avisa quando isso acontece.

Detalhes e decisões em [docs/banner.md](docs/banner.md).

## Qualidade e entrega

- **Padronização:** ESLint (com regras de acessibilidade), Prettier e commits no padrão `TASK-NN | tipo: descrição`, checados antes de cada commit.
- **CI (GitHub Actions):** em todo PR, roda formatação, lint, typecheck, testes e build no Ubuntu e no Windows, com Node 22.13 e 24. A `main` só aceita merge por PR com o CI verde.
- **Release:** uma tag `v*.*.*` roda o CI e publica no GitHub o `banner-gpt.js`, o `banner-gpt.min.js`, o build do front (`web-dist.zip`) e os hashes SHA-256.
- **Testes (Vitest):**

| Workspace         | Testes | O que cobrem                                                                                             |
| ----------------- | ------ | -------------------------------------------------------------------------------------------------------- |
| `apps/web`        | 85     | telas, modais, menu, toast e Home, com a API simulada (MSW) e foco em teclado e leitor de tela           |
| `apps/api`        | 64     | CRUD completo, banco, `.env` e o servidor real subindo e encerrando                                      |
| `apps/banner`     | 26     | carregamento, posição, SizeMapping e refresh de 30s, com a GPT simulada; também rodam contra o `.min.js` |
| `packages/shared` | 23     | regras da conta e formato de erro                                                                        |

Detalhes em [docs/qualidade.md](docs/qualidade.md).

## Processo e histórico

O trabalho foi dividido em tasks pequenas, cada uma entregue num Pull Request com título no padrão dos commits, descrição em português e o README atualizado. Os merges usam merge commit, para preservar a evolução de cada task no histórico.

Cada task tem um card no [board do Notion](https://app.notion.com/p/4328545b81d081368b11ea7288c17e2b), com escopo, branch e link do PR. No GitHub, o mesmo histórico está nos [Pull Requests mergeados](https://github.com/stherzada/teste-tecnico-adtags/pulls?q=is%3Apr+is%3Amerged).
