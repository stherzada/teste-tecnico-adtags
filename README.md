# Teste Técnico — AdTags

Solução do teste técnico para a vaga de Desenvolvedor, composta por duas questões:

| Questão | Descrição                                                                        | Stack                           |
| ------- | -------------------------------------------------------------------------------- | ------------------------------- |
| **01**  | Página de Contas (layout das imagens 1 a 5) + backend de registro                | React + Express + SQLite        |
| **02**  | Banner flutuante via Google Publisher Tag (`/8804/teste/qa1`) com refresh de 30s | JavaScript puro (arquivo único) |

> 🚧 Projeto em construção. Este README é atualizado a cada Pull Request.

## Sumário

- [Como rodar](#como-rodar)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Padronização de código](#padronização-de-código)
- [Stack do front-end](#stack-do-front-end-appsweb)
- [Componentes e assets fornecidos](#componentes-e-assets-fornecidos)
- [Processo de desenvolvimento](#processo-de-desenvolvimento)
- [Histórico de entregas](#histórico-de-entregas)

## Como rodar

### Pré-requisitos

| Ferramenta | Versão                | Observação                                                  |
| ---------- | --------------------- | ----------------------------------------------------------- |
| Node.js    | **22.13 ou superior** | piso exigido pelas dependências · versão fixada em `.nvmrc` |
| npm        | 10 ou superior        | já vem com o Node 22                                        |

O `.npmrc` ativa `engine-strict`: se a versão do Node for anterior à 22.13, o `npm install` para logo no início com uma mensagem clara, em vez de falhar depois com um erro obscuro.

### Instalação e execução

Com **nvm**, use `nvm install` (e não `nvm use`): ele lê o `.nvmrc`, instala o Node 22.13 se ainda não estiver na máquina e já o ativa. O `nvm use` só alterna entre versões já instaladas e falharia nesse caso.

```bash
nvm install       # opcional, para quem usa nvm
npm install
npm run dev:web     # front-end em http://localhost:5173
```

_A API e o banner entram nas próximas tasks; o objetivo final é subir tudo com um único `npm run dev`._

### Scripts disponíveis (raiz)

| Script                 | O que faz                                                                  |
| ---------------------- | -------------------------------------------------------------------------- |
| `npm run dev:web`      | sobe o front-end com Vite em modo desenvolvimento                          |
| `npm run build`        | gera o build de produção de todos os workspaces                            |
| `npm run typecheck`    | checagem de tipos TypeScript (modo `strict`) em todos os workspaces        |
| `npm run lint`         | ESLint em todo o monorepo (`lint:fix` corrige o que for automático)        |
| `npm run format`       | formata o código com Prettier (`format:check` apenas verifica)             |
| `npm run lint:commits` | valida as mensagens dos commits da branch atual contra o padrão do projeto |

## Estrutura do repositório

Monorepo com **npm workspaces**: um único `npm install` na raiz instala as dependências de todos os projetos, e os scripts de qualidade (lint, testes, build) rodam a partir da raiz.

```
.
├── apps/
│   ├── web/       → Questão 1: front-end React + Vite
│   ├── api/       → Questão 1: API Express + SQLite (em breve)
│   └── banner/    → Questão 2: script do banner GPT (em breve)
└── packages/
    └── shared/    → schemas de validação compartilhados entre front e API (em breve)
```

**Por que monorepo?** As duas questões são entregues em um único repositório. Assim, a instalação, a padronização de código e o pipeline de CI ficam centralizados em um lugar só, e quem avalia precisa clonar apenas um projeto.

### Padronização de ambiente

- **`.editorconfig`**: indentação de 2 espaços, UTF-8 e quebra de linha final, em qualquer editor.
- **`.gitattributes`**: força finais de linha `LF` no repositório. Sem isso, ao clonar no Windows os arquivos podem vir com `CRLF`, o que quebraria a checagem de formatação no CI (que roda também em Windows).

### Por que Node 22.13?

O piso é o **maior mínimo exigido pelas dependências** do projeto: hoje, o Vite 8 pede 22.12 e o `eslint-visitor-keys` (usado pelo `typescript-eslint`) pede 22.13. Como o `engine-strict` está ligado, o piso declarado precisa ser compatível com **todas** as dependências; caso contrário, o `npm install` seria recusado mesmo numa versão "suportada".

## Padronização de código

| Ferramenta                 | Papel                                                               | Configuração                       |
| -------------------------- | ------------------------------------------------------------------- | ---------------------------------- |
| **ESLint 9** (flat config) | qualidade: bugs prováveis, regras de hooks do React, acessibilidade | `eslint.config.mjs`                |
| **Prettier**               | formatação: aspas simples, 100 colunas, vírgula final               | `.prettierrc.json`                 |
| **commitlint**             | padrão das mensagens de commit                                      | `commitlint.config.mjs`            |
| **Template de PR**         | estrutura da descrição de todo PR                                   | `.github/pull_request_template.md` |

**Regras do ESLint:** `@eslint/js` e `typescript-eslint` (recomendadas) em todo o monorepo; no front, `react-hooks` (regras dos hooks), `react-refresh` (HMR do Vite) e **`jsx-a11y`** (acessibilidade: elementos clicáveis sem suporte a teclado, imagens sem `alt` etc.). O `eslint-config-prettier` entra por último para que o ESLint não brigue com o Prettier: **o ESLint cuida da qualidade, o Prettier da forma**.

O ESLint está na v9, e não na 10, porque o `eslint-plugin-jsx-a11y` ainda não suporta a v10.

### Padrão de commits

```
TASK-NN | tipo: descrição em inglês
```

Tipos aceitos: `feat`, `fix`, `chore`, `docs`, `style`, `refactor`, `test`, `ci`. O commitlint usa um parser próprio para esse formato e rejeita, por exemplo:

| Mensagem                    | Motivo da rejeição                                              |
| --------------------------- | --------------------------------------------------------------- |
| `fix stuff`                 | sem número de task nem tipo                                     |
| `TASK-5 \| feat: x`         | número da task com menos de 2 dígitos                           |
| `TASK-05 \| feature: add x` | tipo fora da lista                                              |
| `#5 \| feat: add x`         | `#` no início é tratado como comentário pelo git e a linha some |

### Das regras definidas às regras obrigatórias

As regras entram **antes** de serem obrigatórias, de propósito. Os componentes fornecidos ainda não passavam nelas (53 problemas de lint e 37 arquivos fora do padrão de formatação, estes resolvidos na TASK-05), e torná-las obrigatórias agora bloquearia os próprios PRs que as corrigem:

1. **TASK-04**: regras definidas (este PR).
2. **TASK-05**: formatação dos componentes fornecidos (só Prettier).
3. **TASK-06**: correções de lint e tipos nos componentes.
4. **TASK-07**: regras passam a ser **obrigatórias**: hooks de git locais (Husky + lint-staged + commitlint) e pipeline de CI bloqueando o merge.

## Stack do front-end (`apps/web`)

| Tecnologia            | Versão        | Por quê                                                                                                                                                                                       |
| --------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| React                 | 18            | os componentes fornecidos foram escritos para o React 18 (ex.: `JSX.Element` global, removido dos tipos do React 19); usar a 18 evita alterar componentes sem ganho funcional                 |
| Vite                  | 8             | os componentes importam assets por caminho absoluto (`/logo-adTags.png`), convenção do Vite                                                                                                   |
| TypeScript            | 5.9, `strict` | a versão 7 (reescrita nativa) ainda não é suportada pelo `typescript-eslint`, usado na padronização de código                                                                                 |
| react-router-dom      | 7             | usado pelos componentes (`Link`). A v6 tem vulnerabilidades conhecidas (open redirect e ReDoS) corrigidas só na v7, que mantém a mesma API e suporta React 18, então os componentes não mudam |
| @tanstack/react-query | 5             | exigido pela tipagem do `CreateAccountModal` (`UseMutationResult`)                                                                                                                            |
| react-hook-form       | 7             | usado pelo `CreateAccountModal`                                                                                                                                                               |
| sass                  | 1             | os componentes usam CSS Modules em `.module.scss`                                                                                                                                             |

### Política de scripts de instalação

O npm 11 bloqueia por padrão scripts de instalação de dependências (proteção contra ataques na cadeia de suprimentos). A lista do que é permitido fica explícita em `allowScripts`, no `package.json` raiz:

| Pacote            | Decisão | Motivo                                                                                                                    |
| ----------------- | ------- | ------------------------------------------------------------------------------------------------------------------------- |
| `@parcel/watcher` | negado  | dependência opcional do `sass`, usada apenas em modo _watch_ da CLI; o Vite não depende dela e há binários pré-compilados |

## Componentes e assets fornecidos

Os componentes (`components/`) e as imagens (`public/`) enviados junto com o teste foram importados **sem nenhuma alteração de conteúdo** em um PR dedicado (TASK-03), antes de qualquer modificação:

| Origem (enviado) | Destino no repositório     |
| ---------------- | -------------------------- |
| `components/`    | `apps/web/src/components/` |
| `public/`        | `apps/web/public/`         |

**Por quê:** o teste exige documentar toda alteração feita nos componentes. Commitando o original primeiro, cada alteração posterior aparece como um diff isolado e auditável contra o que foi entregue.

**Única diferença: final de linha.** 35 arquivos chegaram com quebra de linha do Windows (`CRLF`); a política do repositório (`.gitattributes`) os armazena com `LF`. O conteúdo é idêntico, e para conferir:

```bash
diff -r --strip-trailing-cr <pasta-enviada>/components apps/web/src/components   # sem saída = idênticos
```

As imagens de `public/` são idênticas byte a byte. A pasta `public/layout/` veio vazia e por isso não aparece (o git não versiona pastas vazias).

### Alterações nos componentes

Toda alteração em um componente fornecido é listada aqui, com o motivo e o PR correspondente.

| Arquivo(s)                                       | O que mudou                                                                                                                                                                                                                            | Motivo                                                                                                                                                                                                        | PR      |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| 37 dos 40 arquivos (`.tsx`, `.ts` e `.scss`)     | formatação automática com Prettier: aspas, `;`, indentação e quebras de linha                                                                                                                                                          | padronizar com o restante do código e isolar a mudança de forma num PR próprio, para que os diffs das alterações reais fiquem limpos                                                                          | TASK-05 |
| todos os 55 arquivos (`components/` e `public/`) | permissão de arquivo: removida a marcação de executável (`100755` → `100644`), sem nenhuma linha de conteúdo alterada                                                                                                                  | a marcação não vem do material enviado: a pasta do Windows, lida pelo WSL, expõe todo arquivo como executável, e a cópia da TASK-03 herdou isso. Código-fonte e imagens não devem ser executáveis             | TASK-05 |
| `CardAccount.tsx`, `CreateAccountModal.tsx`      | imports de `Icons` e `Button` trocados do índice (`from '../'`) para os arquivos diretos (`'../Icons/Icons'`, `'../Button/button'`)                                                                                                    | o índice `components/index.ts` reexporta **todos** os componentes, inclusive os que dependem de módulos não enviados. Usar o card pelo índice fazia o build falhar com 10 imports não resolvidos (verificado) | TASK-06 |
| `CreateAccountModal.tsx` + `.scss`               | o "X" de fechar passou de `<span onClick>` para `<button type="button" aria-label="Fechar">`, com reset de estilo do botão                                                                                                             | acessibilidade: um `<span>` não recebe foco nem responde a teclado. O `aria-label` anterior (`"close-button"`) era um identificador técnico em inglês, não um rótulo para leitor de tela                      | TASK-06 |
| `ModalDelete.tsx` + `.scss`                      | o "X" de fechar passou de `<span onClick>` para `<button>`; o fundo escuro (overlay) clicável recebeu `aria-hidden="true"`                                                                                                             | mesmo motivo do item anterior. O overlay é um atalho visual de mouse, com equivalente acessível no botão "X", e por isso fica oculto para tecnologias assistivas                                              | TASK-06 |
| `CardAccount.tsx` + `.scss`                      | o "⋮" passou de `<div onClick>` para `<button>` com `aria-label`, `aria-expanded` e `aria-controls` (este só com o menu aberto, quando a lista existe no DOM); os itens "Editar" e "Excluir" passaram de `<p onClick>` para `<button>` | acessibilidade: o menu não era alcançável por teclado. Segue o padrão _disclosure_ (botão que mostra ou esconde uma lista de ações)                                                                           | TASK-06 |

**Como foi garantido que a formatação não mudou comportamento:** cada arquivo foi comparado antes e depois. Nos `.ts`/`.tsx`, a árvore sintática (AST) gerada pelo TypeScript é idêntica, desconsiderando só parênteses em volta de JSX e espaços que o React ignora. Nos `.scss`, o CSS compilado pelo Sass é idêntico. Resultado: **37/37 equivalentes**. Os outros 3 arquivos (`CardProject.tsx` e os `styles.module.scss` de `ChangeHistory` e `TagInput`) já estavam no padrão e não mudaram.

### Mudança de comportamento no menu do card

No original, os itens "Editar" e "Excluir" ficavam **dentro** do elemento clicável do "⋮". Por isso, um clique em "Editar" disparava também o clique do "⋮" (_event bubbling_), chamando `handleEditAccount` uma segunda vez, um efeito colateral implícito. Como um `<button>` não pode conter outro, os itens agora são irmãos do botão "⋮" e **não disparam mais o clique dele**. Fechar o menu após uma ação passa a ser responsabilidade explícita da página.

### Tipos globais

Os componentes usam tipos globais que não foram enviados. Foram declarados em `apps/web/src/types/provided-components.d.ts` **apenas os usados pelos componentes desta página** (`ICardAccountProps` e `IFormProps`), com o formato deduzido do uso em cada componente.

### Componentes não utilizados

A página de Contas (imagens 1 a 5) usa `Header`, `Footer`, `Button`, `CardAccount`, `CreateAccountModal`, `ModalDelete` e `Icons`. Os demais **continuam no repositório, sem alteração de código**, e foram tratados conforme a situação real de cada um, verificada compilando e rodando o lint arquivo a arquivo:

| Situação                                | Componentes                                                                                                                                                                                                                                                                                                                      | Typecheck      | Lint                                                          |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------- |
| **Dependem de código não enviado**      | `AsyncBannerModal`, `ConfigRepository`, `CreateScriptTag`, `FormRepository`, `ListTags` (módulos `hooks/useGlobal`, `utils/toastify`, `services/*`) · `CardProject`, `ChangeHistory`, `FilterData`, `Tabs` (tipos globais como `ICardProjectProps`, `IChangeHistory`, `IFilterTags`, `ITabProps`) · `index.ts` (reexporta todos) | excluídos      | excluídos                                                     |
| **Compilam, mas têm problemas de lint** | `Pagination` (clique sem suporte a teclado) · `TagInput` (idem, e `setState` síncrono dentro de `useEffect`)                                                                                                                                                                                                                     | ✅ verificados | excluídos (corrigir seria alterar componentes fora do escopo) |
| **Sem problemas**                       | `BreadCrumb`, `ToggleSwitch`                                                                                                                                                                                                                                                                                                     | ✅ verificados | ✅ verificados                                                |

As exclusões ficam em `exclude` no `apps/web/tsconfig.app.json` e em `globalIgnores` no `eslint.config.mjs`. Nada é excluído sem motivo.

**Por que isolar em vez de completar:** recriar `useGlobal`, `toastify` e `services/*` seria escrever código de um domínio fora do escopo (o que existe dentro de uma conta), que poderia ser confundido com parte da solução. Apagar os componentes seria uma alteração sem ganho. Isolados, eles ficam disponíveis como estavam para evoluções futuras.

## Processo de desenvolvimento

O trabalho foi quebrado em pequenas tasks, cada uma entregue em um Pull Request próprio:

- **Commits** (em inglês): `TASK-NN | tipo: descrição` — tipos: `feat`, `fix`, `chore`, `docs`, `style`, `refactor`, `test`, `ci`.
- **Branches**: `task-NN/slug`.
- **Pull Requests**: título no mesmo padrão do commit; descrição em português explicando o que foi feito, por quê e como testar.
- **Merge**: via merge commit, preservando a evolução de cada task no histórico.
- Todo PR atualiza este README.

## Histórico de entregas

| Task    | Descrição                                                                                                                                   |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| TASK-00 | Commit inicial: `.gitignore` e esqueleto do README                                                                                          |
| TASK-01 | Monorepo com npm workspaces, Node 22 como versão mínima, `.editorconfig` e `.gitattributes`                                                 |
| TASK-02 | Front-end base: Vite 8 + React 18 + TypeScript strict, dependências dos componentes e política de scripts de instalação                     |
| TASK-03 | Importação dos componentes e assets fornecidos, sem alterações                                                                              |
| TASK-04 | Padronização de código: ESLint, Prettier, commitlint e template de PR; Node 22.13 como piso                                                 |
| TASK-05 | Formatação dos componentes fornecidos com Prettier, com equivalência comprovada (AST e CSS compilado)                                       |
| TASK-06 | Componentes fornecidos passando em lint e typecheck: imports diretos, tipos globais, acessibilidade e isolamento dos componentes não usados |
