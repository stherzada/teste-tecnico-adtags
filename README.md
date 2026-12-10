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
- [Stack do front-end](#stack-do-front-end-appsweb)
- [Componentes e assets fornecidos](#componentes-e-assets-fornecidos)
- [Processo de desenvolvimento](#processo-de-desenvolvimento)
- [Histórico de entregas](#histórico-de-entregas)

## Como rodar

### Pré-requisitos

| Ferramenta | Versão                | Observação                                      |
| ---------- | --------------------- | ----------------------------------------------- |
| Node.js    | **22.13 ou superior** | exigência do Vite 8 · versão fixada em `.nvmrc` |
| npm        | 10 ou superior        | já vem com o Node 22                            |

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

| Script              | O que faz                                                           |
| ------------------- | ------------------------------------------------------------------- |
| `npm run dev:web`   | sobe o front-end com Vite em modo desenvolvimento                   |
| `npm run build`     | gera o build de produção de todos os workspaces                     |
| `npm run typecheck` | checagem de tipos TypeScript (modo `strict`) em todos os workspaces |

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

_Nenhuma até o momento. Cada alteração será listada aqui com o arquivo, o que mudou, o motivo e o PR correspondente._

## Processo de desenvolvimento

O trabalho foi quebrado em pequenas tasks, cada uma entregue em um Pull Request próprio:

- **Commits** (em inglês): `TASK-NN | tipo: descrição` — tipos: `feat`, `fix`, `chore`, `docs`, `style`, `refactor`, `test`, `ci`.
- **Branches**: `task-NN/slug`.
- **Pull Requests**: título no mesmo padrão do commit; descrição em português explicando o que foi feito, por quê e como testar.
- **Merge**: via merge commit, preservando a evolução de cada task no histórico.
- Todo PR atualiza este README.

## Histórico de entregas

| Task    | Descrição                                                                                                               |
| ------- | ----------------------------------------------------------------------------------------------------------------------- |
| TASK-00 | Commit inicial: `.gitignore` e esqueleto do README                                                                      |
| TASK-01 | Monorepo com npm workspaces, Node 22 como versão mínima, `.editorconfig` e `.gitattributes`                             |
| TASK-02 | Front-end base: Vite 8 + React 18 + TypeScript strict, dependências dos componentes e política de scripts de instalação |
| TASK-03 | Importação dos componentes e assets fornecidos, sem alterações                                                          |
