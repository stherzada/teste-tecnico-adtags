# Teste Técnico — AdTags

[![CI](https://github.com/stherzada/teste-tecnico-adtags/actions/workflows/ci.yml/badge.svg)](https://github.com/stherzada/teste-tecnico-adtags/actions/workflows/ci.yml)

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
- [Integração contínua (CI)](#integração-contínua-ci)
- [Release](#release)
- [Testes](#testes)
- [API](#api-appsapi)
- [Stack do front-end](#stack-do-front-end-appsweb)
- [Layout e navegação](#layout-e-navegação)
- [Tela de Contas](#tela-de-contas)
- [Modal de conta (criar e editar)](#modal-de-conta-criar-e-editar)
- [Exclusão de conta](#exclusão-de-conta)
- [Toast de confirmação](#toast-de-confirmação)
- [Componentes e assets fornecidos](#componentes-e-assets-fornecidos)
- [Banner GPT (Questão 2)](#banner-gpt-questão-2)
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
npm install       # instala tudo e cria os arquivos .env
npm run dev       # sobe a API (3333) e o front-end (5173) juntos
```

Acesse **http://localhost:5173**. Para conferir se a API está no ar: http://localhost:5173/api/health → `{"status":"ok"}`.

**Banner (Questão 2):** o script fica em `apps/banner/src/banner-gpt.js` e funciona colado em qualquer HTML. Com `npm run dev`, a **Home** (http://localhost:5173) roda o banner de verdade, com um painel do refresh, e http://localhost:5173/banner-demo/ mostra o banner numa página HTML pura. Para ver só o banner, sem a API e o front, use `npm run dev:banner` (http://localhost:5174). Veja [Banner GPT](#banner-gpt-questão-2).

### Configuração (`.env`)

Os arquivos `.env` são **obrigatórios**, mas **não exigem nenhum passo manual**: o `npm install` cria cada um a partir do `.env.example` do app, se ainda não existir (script `postinstall`, em `scripts/setup-env.mjs`). Quem quiser mudar algo edita o `.env`; ele não é versionado.

| Arquivo         | Variável           | Padrão do exemplo       | Uso                                                                                                                          |
| --------------- | ------------------ | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `apps/api/.env` | `PORT`             | `3333`                  | porta da API                                                                                                                 |
| `apps/api/.env` | `NODE_ENV`         | `development`           | `development`, `production` ou `test`                                                                                        |
| `apps/api/.env` | `DATABASE_PATH`    | `data/accounts.db`      | arquivo do SQLite, relativo a `apps/api` (independe da pasta de onde o comando é rodado); `:memory:` usa um banco em memória |
| `apps/web/.env` | `API_PROXY_TARGET` | `http://localhost:3333` | para onde o Vite encaminha as chamadas `/api` em desenvolvimento                                                             |

**Validação na inicialização (fail-fast):** a API valida o `.env` com **zod** antes de subir e **não tem valores padrão no código**: se algo faltar ou estiver errado, ela encerra na hora, listando todos os problemas:

```
❌ Configuração inválida em apps/api/.env:
  • PORT: esperado um número (recebido "abc")
```

Quando falta alguma variável, a mensagem aponta o `.env.example`. Isso cobre quem já tinha um `.env` de uma versão anterior: o `npm install` só cria o arquivo quando ele não existe, então variáveis novas (como o `DATABASE_PATH`) precisam ser copiadas do exemplo.

O front-end faz o mesmo com o `API_PROXY_TARGET` ao rodar `npm run dev`. Em modo de desenvolvimento, a API reinicia sozinha quando o código **ou o `.env`** muda, então basta corrigir o arquivo e salvar.

### Scripts disponíveis (raiz)

| Script                 | O que faz                                                                                |
| ---------------------- | ---------------------------------------------------------------------------------------- |
| `npm run dev`          | sobe a API e o front-end juntos (`concurrently`, logs prefixados com `[api]` e `[web]`)  |
| `npm run dev:api`      | sobe só a API, reiniciando quando o código ou o `.env` muda                              |
| `npm run dev:web`      | sobe o front-end com Vite em modo desenvolvimento                                        |
| `npm run dev:banner`   | serve só a demonstração do banner em http://localhost:5174 (Node puro, sem dependências) |
| `npm run db:reset`     | recria o banco com as 4 contas de exemplo (funciona com a API rodando)                   |
| `npm run build`        | gera o build de produção de todos os workspaces, inclusive o `banner-gpt.min.js`         |
| `npm run typecheck`    | checagem de tipos TypeScript (modo `strict`) em todos os workspaces                      |
| `npm test`             | roda os testes (Vitest) de todos os workspaces                                           |
| `npm run lint`         | ESLint em todo o monorepo (`lint:fix` corrige o que for automático)                      |
| `npm run format`       | formata o código com Prettier (`format:check` apenas verifica)                           |
| `npm run lint:commits` | valida as mensagens dos commits da branch atual contra o padrão do projeto               |

## Estrutura do repositório

Monorepo com **npm workspaces**: um único `npm install` na raiz instala as dependências de todos os projetos, e os scripts de qualidade (lint, testes, build) rodam a partir da raiz.

```
.
├── apps/
│   ├── web/       → Questão 1: front-end React + Vite
│   ├── api/       → Questão 1: API Express + SQLite
│   └── banner/    → Questão 2: script do banner GPT
└── packages/
    └── shared/    → schema da conta e formato de erro, compartilhados entre front e API
```

**Por que monorepo?** As duas questões são entregues em um único repositório. Assim, a instalação, a padronização de código e o pipeline de CI ficam centralizados em um lugar só, e quem avalia precisa clonar apenas um projeto.

### Estrutura do front-end (`apps/web/src`)

```
src/
├── main.tsx         → ponto de entrada: fonte, estilos globais e <App />
├── app/             → App (providers e rotas), AppLayout e configuração do react-query
├── pages/           → páginas ligadas às rotas (AccountsPage) e seus testes
├── features/
│   ├── accounts/    → chamadas e hooks de dados das contas (react-query) e o hook do menu do card
│   └── banner/      → carregar o banner na Home e ler os eventos da GPT para o painel
├── components/      → componentes fornecidos (alterados quando necessário) + Toast
├── hooks/           → hooks reutilizáveis entre componentes (useDialog)
├── services/        → cliente HTTP (http.ts, ApiError)
├── utils/           → toastify (callToastify)
├── styles/          → global.scss com reset e tokens
├── types/           → tipos globais que os componentes fornecidos esperam
└── test/            → infraestrutura de testes: setup, MSW e renderWithProviders
```

`components/`, `hooks/`, `services/` e `utils/` seguem as pastas que os componentes fornecidos já importam (`../../hooks/useGlobal`, `../../services/repository`, `../../utils/toastify`). Assim, um componente novo do material encontra o que procura no mesmo lugar. `app/` concentra o que é montado uma vez só, e `features/` agrupa o que é específico de um domínio, para a próxima tela (Templates, por exemplo) ganhar a sua pasta sem espalhar arquivos.

### Pacote compartilhado (`packages/shared`)

As regras da conta são definidas **uma vez** e usadas pela API (validação das requisições) e pelo front (validação do formulário). Assim, os dois lados não podem divergir: o limite de 50 caracteres do nome ou a mensagem "Informe o nome da conta." existem num único lugar.

| Export                                                                    | Uso                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `accountInputSchema`                                                      | schema zod de criação e edição: nome e descrição obrigatórios, sem espaços nas pontas, até 50 e 40 caracteres; campos desconhecidos são descartados                                                                 |
| `accountMessages`, `ACCOUNT_*_MAX_LENGTH`                                 | mensagens e limites, para o front exibir o mesmo texto que a API devolveria                                                                                                                                         |
| `Account`, `AccountInput`, `AccountFormValues`                            | tipos da conta (resposta da API), dos dados validados e dos valores do formulário                                                                                                                                   |
| `apiErrorBodySchema`, `API_ERROR_CODES`, `ApiErrorBody`, `isApiErrorBody` | formato de erro da API como schema zod, com a lista fechada de códigos; o tipo vem do schema, e o `isApiErrorBody` valida a resposta inteira (código conhecido e `fields` com textos), para o front confiar no tipo |
| `toFieldErrors`                                                           | converte um erro do zod em `{ campo: mensagem }`, o formato de `fields` nas respostas `VALIDATION_ERROR`                                                                                                            |

**Sem etapa de build no dia a dia.** O `package.json` do pacote usa uma _export condition_:

```json
"exports": {
  ".": {
    "development": "./src/index.ts",
    "types": "./dist/index.d.ts",
    "default": "./dist/index.js"
  }
}
```

| Situação                            | Resolve para                      | Como                                                                                                                                 |
| ----------------------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run dev`, testes e typecheck   | o código-fonte TypeScript         | o Vite usa a condição `development` por padrão; a API roda com `node --conditions=development`; o TypeScript, com `customConditions` |
| `npm run build` e a API em produção | o JavaScript compilado em `dist/` | os workspaces estão declarados com `packages/*` antes de `apps/*`, então o `npm run build` compila o `shared` primeiro               |

Assim, editar o `shared` reflete na hora em quem o usa, e o `node dist/server.js` de produção não depende de executar TypeScript.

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

As regras entraram **antes** de serem obrigatórias, de propósito: os componentes fornecidos não passavam nelas (53 problemas de lint e 37 arquivos fora do padrão de formatação), e torná-las obrigatórias de imediato bloquearia os próprios PRs que as corrigiram:

1. **TASK-04**: regras definidas.
2. **TASK-05**: formatação dos componentes fornecidos.
3. **TASK-06**: correções de lint e tipos nos componentes.
4. **TASK-07**: regras **obrigatórias**, localmente (hooks de git) e no GitHub (CI bloqueando o merge).

### Hooks de git (Husky)

Instalados automaticamente pelo `npm install` (script `prepare`):

| Hook         | O que roda                                                                             | Efeito                                                                                     |
| ------------ | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `pre-commit` | **lint-staged**: `eslint --fix` e `prettier --write` **apenas nos arquivos do commit** | o código entra formatado e sem erros de lint; rápido, porque não analisa o projeto inteiro |
| `commit-msg` | **commitlint**                                                                         | mensagem fora do padrão `TASK-NN \| tipo: descrição` é recusada antes de virar commit      |

## Integração contínua (CI)

Workflow em `.github/workflows/ci.yml`, executado em todo Pull Request e em todo push na `main`:

| Job                                                 | O que verifica                                                                                                            |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **Qualidade**                                       | formatação, lint, typecheck e padrão de **todos os commits do PR**                                                        |
| **Testes e build**                                  | `npm ci`, testes e build em uma matriz de **4 combinações**: Ubuntu e Windows × Node 22.13.0 (o piso declarado) e Node 24 |
| **CI ok**                                           | agrega os resultados; é o único check exigido pela proteção da `main`                                                     |
| **Título do PR** (workflow próprio, `pr-title.yml`) | o título segue o padrão de commits, já que vira a mensagem do merge commit                                                |

**Por que Windows?** Quem avalia pode rodar o projeto no Windows. A matriz já se pagou na primeira execução: os testes passavam no Linux e **falhavam no Windows** (veja [Testes](#testes)).

**Por que testar no Node 22.13.0 exato?** É o piso declarado em `engines`. Se alguma dependência nova exigir uma versão maior, o `npm ci` com `engine-strict` falha no CI, e não na máquina de quem avalia.

**Execuções concorrentes:** num PR, um push novo cancela a execução anterior, que ficou obsoleta. Na `main`, cada commit tem seu próprio grupo de concorrência, então **nenhuma execução é cancelada**, mesmo com merges em sequência, e todo commit da `main` fica com o resultado do CI. Todos os jobs têm `timeout-minutes`, para que um job travado não rode até o limite padrão de 6 horas.

**Reaproveitado no release:** o `ci.yml` também aceita `workflow_call`, e o workflow de release o chama inteiro antes de publicar. O grupo de concorrência inclui o nome do workflow que chamou, para que o CI do release nunca cancele, nem seja cancelado pelo CI do push na `main` do mesmo commit.

**Por que o título tem um workflow separado?** Para revalidar o título quando ele é editado, é preciso escutar o evento `edited`, que o GitHub dispara também quando só a **descrição** muda. No CI principal, isso rodaria a matriz inteira a cada ajuste de texto e cancelaria execuções em andamento. Separado, é uma checagem de segundos.

**Por que um job agregador ("CI ok")?** Com matriz, cada combinação vira um check separado. Exigir todos na proteção da branch obrigaria a reconfigurá-la a cada mudança na matriz; exigir só o agregador mantém a regra estável.

### Proteção da `main`

- merge só com os checks **CI ok** e **Título do PR** verdes;
- sem push direto: toda mudança entra por Pull Request;
- vale também para administradores.

## Release

Workflow em `.github/workflows/release.yml`. Publicar uma versão é criar e enviar uma tag na `main`:

```bash
git tag v1.0.0
git push origin v1.0.0
```

| Job           | O que faz                                                                                                                                                                     |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **CI**        | roda o `ci.yml` inteiro: qualidade e a matriz de testes e build                                                                                                               |
| **Empacotar** | `npm run build`, testa o banner minificado com a mesma suíte do original e monta os arquivos do release                                                                       |
| **Publicar**  | só depois dos dois anteriores: confere que a tag aponta para um commit da `main` e cria o GitHub Release com notas geradas a partir dos PRs mergeados desde a versão anterior |

Arquivos anexados ao release:

| Arquivo             | Conteúdo                                                                                                                                                          |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `banner-gpt.js`     | o banner da Questão 2, legível, exatamente como está no repositório                                                                                               |
| `banner-gpt.min.js` | o mesmo arquivo minificado com esbuild (cerca de 2,5 KB contra 4,6 KB), para uso em produção                                                                      |
| `web-dist.zip`      | o build estático do front, com a demonstração do banner em `banner-demo/`. Precisa de um servidor que encaminhe `/api` para a API, como o `vite preview` faz aqui |
| `SHA256SUMS.txt`    | os hashes SHA-256 dos três arquivos, para conferir o download                                                                                                     |

**Por que testar o arquivo minificado?** A minificação renomeia variáveis e reescreve expressões. Rodar os 26 testes contra o `.min.js` garante que o arquivo publicado se comporta igual ao original. Ele também foi conferido com a GPT real no Chromium: 728x90 colado embaixo em 1366px, 300x250 a 20px da direita e de baixo em 375px, e refresh aos 30s.

**Por que conferir que a tag está na `main`?** Uma tag pode apontar para qualquer commit, inclusive de um branch que nunca passou por revisão. Só publica o que entrou na `main` por PR.

**Testado antes da primeira tag:** em PRs que mudam o banner ou o próprio `release.yml`, o workflow roda só o job **Empacotar**, sem publicar nada, e guarda os arquivos como artefato da execução.

## Testes

Testes com **Vitest** em todo o monorepo: no front, **Testing Library** + **jsdom**, com a API simulada pelo **MSW** na camada de rede; na API, **supertest** (`apps/api/test/`); no pacote compartilhado, testes unitários (`packages/shared/test/`). No front, cada teste fica ao lado do arquivo que testa (`Header.tsx` e `Header.test.tsx` na mesma pasta), e `src/test/` guarda só a infraestrutura: setup, servidor MSW e `renderWithProviders`. Nas pastas dos componentes fornecidos, o único arquivo novo é o `*.test.tsx`; as alterações no código deles estão em [Alterações nos componentes](#alterações-nos-componentes).

O **MSW** (Mock Service Worker) intercepta os `fetch` do front durante os testes e responde no lugar da API. Assim, os testes passam pelo mesmo código de rede da aplicação, sem servidor rodando, e conseguem simular situações difíceis de provocar na API real, como erro 500, 404 ou resposta lenta. Ele é só dependência de desenvolvimento e não entra no build.

| Arquivo                                                    | O que garante                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/web/src/components/CardAccount/CardAccount.test.tsx` | ícone decorativo e link "Acessar conta {nome}"; nome acessível e `aria-expanded` do botão "⋮"; acionamento por teclado (Tab + Enter); `aria-controls` só com o menu aberto; "Editar" e "Excluir" chamam seus handlers **sem** disparar o botão "⋮" (a mudança de comportamento da TASK-06)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `apps/web/src/components/ModalDelete/ModalDelete.test.tsx` | `alertdialog` com a pergunta como descrição e o nome em destaque; ícone decorativo; erro com "Confirmar" reabilitado; pergunta com o nome da conta; fechamento pelo botão "Fechar"; confirmação; overlay oculto das tecnologias assistivas                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `apps/api/test/app.test.ts`                                | `/api/health`, ausência do `X-Powered-By`, 404 e JSON malformado no formato de erro padrão                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `apps/web/src/components/{Header,Footer}/*.test.tsx`       | Header (navegação nomeada, aba ativa com `aria-current`, `alt` do logo, ícone decorativo) e Footer (ano atual)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `apps/web/src/pages/HomePage.test.tsx`                     | Home: link para a demonstração em nova aba; `banner-gpt.js` executado na página; banner removido ao sair; nada executado se a página for deixada antes de o arquivo chegar; no `StrictMode`, só o banner da montagem ativa sobrevive; um banner que já estava na página não é removido; painel com formato, refreshes e contagem, só do slot do banner; aviso de bloqueador quando nenhum anúncio preenchido chega em 10s, inclusive se a GPT só responde vazio; listeners da GPT removidos ao sair                                                                                                                                                                                                                                                                                                                                     |
| `apps/web/src/app/AppRoutes.test.tsx`                      | rotas: Home em `/` com a aba ativa; redirecionamento para Contas, landmarks, link para pular ao conteúdo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `apps/web/src/pages/AccountsPage.test.tsx`                 | lista vinda da API na ordem recebida, aviso de carregamento, lista vazia, erro com a mensagem da API e "Tentar novamente" que recarrega, servidor fora do ar; menu: um aberto por vez, fecha ao clicar de novo, ao clicar fora, com Esc (devolvendo o foco ao "⋮") e após "Editar" ou "Excluir". Cada regra do menu foi conferida desligando-a no código e vendo o teste falhar                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `apps/web/src/services/http.test.ts`                       | cliente HTTP: cabeçalhos JSON, 204 sem corpo, erro da API vira `ApiError` com código e campos, respostas inesperadas e falha de rede viram a mensagem de conexão, cancelamento repassado sem virar erro                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `apps/web/src/pages/AccountFormModal.test.tsx`             | diálogo modal com foco no nome e página `inert`; textos, dicas e obrigatoriedade; validação ao enviar e ao sair do campo; criação com `trim`, aviso e foco devolvido; envio duplicado bloqueado; nome repetido apontado no campo sem perder o que foi digitado; alerta em falha de rede; edição com dados atuais e foco no "⋮"; conta removida (404); Esc, "X" e "Voltar"; Tab preso no modal; abertura no `StrictMode` sem erro falso. Cinco regras foram conferidas desligando-as no código e vendo um teste falhar                                                                                                                                                                                                                                                                                                                   |
| `apps/web/src/components/Toast/Toast.test.tsx`             | região de aviso fora do `#root` mesmo vazia; mensagem do `callToastify` que some após 6s; aviso novo reiniciando a contagem; status de sucesso e erro                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `apps/web/src/pages/AccountDelete.test.tsx`                | `alertdialog` com foco em "Voltar" e página `inert`; modal travado durante a exclusão; exclusão com card removido, aviso e foco no card seguinte, no anterior (último da lista) ou em "Adicionar conta" (única conta); confirmação repetida bloqueada; erro mantém modal e card; 404 tratado como já excluída; cancelar com Esc, "X" e "Voltar" devolvendo o foco. Cinco regras foram conferidas desligando-as no código e vendo um teste falhar                                                                                                                                                                                                                                                                                                                                                                                        |
| `apps/api/test/accounts.test.ts`                           | CRUD completo: listagem na ordem, criação (201, `Location`, espaços removidos, campos do cliente ignorados), 400 por campo, 409 sem diferenciar maiúsculas e com acentos, edição com data de alteração, 404 para ids inexistentes ou inválidos, exclusão (204), id não reaproveitado e nome liberado após excluir. Toda resposta de erro é conferida contra o `isApiErrorBody` do pacote compartilhado                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `apps/api/test/env.test.ts`                                | conversão e validação do `.env`, mensagens com o valor recebido, todas as variáveis ausentes listadas de uma vez                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `apps/api/test/database.test.ts`                           | migrations, seed na ordem do layout, reabertura sem duplicar, regras da tabela (nome único sem diferenciar maiúsculas, inclusive com acentos e em formas Unicode diferentes; limites de tamanho), **migration 2 sobre um banco da versão 1 com dados** (ids, datas e sequência de ids preservados), unicidade com duas conexões no mesmo arquivo e `db:reset` com outra conexão aberta                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `apps/api/test/shutdown.test.ts`                           | encerramento: a requisição em andamento termina antes de o banco fechar; requisição travada não impede a saída                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `packages/shared/test/account.test.ts`                     | schema da conta: obrigatórios (ausente, vazio, só espaços, tipo errado), limites contando acentos como um caractere, remoção de espaços e de campos desconhecidos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `packages/shared/test/api-error.test.ts`                   | conversão de erros do zod em `{ campo: mensagem }` e reconhecimento do formato de erro da API                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `apps/banner/test/banner-gpt.test.ts`                      | carregamento: `gpt.js` assíncrono injetado uma vez, fila `googletag.cmd` criada ou preservada, script no `<head>` esperando o `body`; contêiner `<aside aria-label="Publicidade">` e CSS fixo nos dois formatos; SizeMapping 728x90 (≥ 768px) e 300x250 e adunit `/8804/teste/qa1`; `refresh([slot])` a cada 30s sem recriar a tag, agendado só depois que a GPT carrega; banner oculto sem anúncio e só para o próprio slot; refresh na hora ao cruzar 768px, com a contagem reiniciada; script colado duas vezes; logs só com `?banner_debug=1`, inclusive da falha do `gpt.js`; `destroy()` removendo tudo, parando o refresh e permitindo montar de novo. Catorze regras foram conferidas desligando-as no código e vendo um teste falhar. Com `BANNER_FILE=dist/banner-gpt.min.js`, a mesma suíte roda contra o arquivo minificado |
| `apps/api/test/server.test.ts`                             | **processo real**: encerra com código 1 com `.env` inválido e com porta ocupada; com configuração válida, sobe e responde; o próprio script `dev` sobe a API e, no Ctrl+C, **fecha o banco**; o script `db:reset` recria o banco                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

**Imports de `public/` nos testes:** os componentes importam imagens por caminho absoluto (`import iconCard from '/ic-card.png'`). No app, o Vite transforma isso na URL `/ic-card.png`; no Vitest do **Windows**, o caminho virava `file:///ic-card.png`, inválido sem letra de unidade, e as suítes nem carregavam. Um plugin no `vite.config.ts`, ativo **somente em modo de teste**, resolve esses imports para a mesma URL que o Vite gera no app, sem alterar os componentes. Um teste confere que a imagem do card recebe `src="/ic-card.png"`.

## API (`apps/api`)

| Tecnologia     | Versão        | Por quê                                                                                                                                     |
| -------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Express        | 5             | exigência da vaga; a v5 trata erros de handlers `async` nativamente                                                                         |
| zod            | 4             | validação do `.env` e, via `packages/shared`, dos dados de conta, com as mesmas regras do front                                             |
| tsx            | 4             | executa TypeScript diretamente em desenvolvimento, sem etapa de build                                                                       |
| better-sqlite3 | 12            | SQLite (exigência do teste) com API síncrona; binário pronto baixado na instalação. [Por que não a 13](#por-que-better-sqlite3-12-e-não-13) |
| TypeScript     | 5.9, `strict` | build para `dist/` com `npm run build`, executado com `node dist/server.js`                                                                 |

**Organização:** `src/app.ts` monta a aplicação (sem abrir porta) e recebe o banco, o que permite testá-la com **supertest** e um banco `:memory:` por teste; `src/server.ts` carrega e valida o `.env`, abre o banco e abre a porta; `src/db/` concentra conexão, migrations e seed; `src/accounts/` tem o repositório (só SQL, devolvendo a conta no formato da API) e as rotas (validação e códigos HTTP).

**Modo desenvolvimento:** `node --watch --env-file=.env --import tsx src/server.ts`. O **watch nativo do Node** reinicia a API quando o código **ou o `.env`** muda; o `tsx` entra só como carregador de TypeScript. Duas alternativas foram descartadas:

- `tsx watch` ignora arquivos que começam com ponto, então corrigir o `.env` não reiniciava a API;
- `--watch-path` funciona no Linux na prática, mas a documentação do Node 22 o declara suportado apenas em macOS e Windows. Não vale depender de algo que a documentação oficial diz não existir.

O script `dev` é executado nos testes (`server.test.ts`), portanto roda no CI em Ubuntu e Windows, com Node 22.13.0 e 24.

**Porta ocupada:** no Express 5, o callback do `app.listen` também é chamado quando a porta não pode ser aberta (recebendo o erro). A API trata esse caso e encerra com uma mensagem clara (`a porta 3333 já está em uso...`), em vez de anunciar que está no ar e sair em silêncio.

### Banco de dados (SQLite)

O banco fica em `apps/api/data/accounts.db` (fora do git). Ele é criado na primeira vez que a API sobe, já com as 4 contas da imagem do layout (Time UX, AdOps, TechOps e Time Dev).

Esquema atual (após as migrations):

```sql
CREATE TABLE accounts (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 50),
  name_key    TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL CHECK (length(description) BETWEEN 1 AND 40),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
```

| Decisão                                                          | Motivo                                                                                                                                                                                                                                                                                                                                                                        |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Regras também no banco (`UNIQUE`, `CHECK`)                       | a validação da API (schema do `packages/shared`, aplicado na TASK-11) dá as mensagens amigáveis; o banco garante a integridade mesmo se algo escapar dela                                                                                                                                                                                                                     |
| Nome único pela coluna `name_key`                                | guarda o nome normalizado (`normalize('NFC')` + `toLocaleLowerCase('pt-BR')`) com `UNIQUE`. Assim "AdOps" e "adops", ou "Ação" e "AÇÃO", são o mesmo nome, e quem garante isso é o **próprio banco**, de forma atômica: mesmo dois processos gravando ao mesmo tempo no arquivo não criam duplicatas. O `COLLATE NOCASE` do SQLite não serviria, porque só cobre A–Z          |
| `AUTOINCREMENT`                                                  | um id excluído nunca é reaproveitado: uma conta nova não "herda" o id de uma excluída                                                                                                                                                                                                                                                                                         |
| Migrations versionadas com `PRAGMA user_version`                 | lista ordenada em `src/db/migrations.ts`, aplicada numa transação ao abrir o banco. Cada item é SQL ou, quando precisa de lógica, uma função (a migration 2 recria a tabela para incluir a `name_key`, preenchendo-a e preservando ids, datas e a sequência de ids). Sem tabela de controle nem dependência extra; um banco mais novo que a API é recusado com mensagem clara |
| Seed **só na criação do banco**                                  | se quem avalia excluir todas as contas e reiniciar a API, elas não voltam sozinhas. Para recomeçar: `npm run db:reset`                                                                                                                                                                                                                                                        |
| `db:reset` recria as tabelas **dentro do arquivo**, sem apagá-lo | funciona com a API rodando: apagar o arquivo falharia no Windows (arquivo em uso) e, no Linux, a API continuaria usando o arquivo antigo                                                                                                                                                                                                                                      |
| Modo WAL                                                         | leituras não bloqueiam escritas; é o modo recomendado pelo `better-sqlite3`                                                                                                                                                                                                                                                                                                   |

#### Por que `better-sqlite3` 12 e não 13?

A versão 13 foi a primeira escolha, por trazer os binários dentro do pacote, sem script de instalação. Ela caiu por dois problemas, encontrados ao testar no piso do projeto:

| Problema                                                                                                                                                                                                                                                                     | Consequência                                                                                                                                                     |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| O binário da 13 usa Node-API 10, que só existe a partir do Node 22.14. O `engines` do pacote declara `>=22`, mas no 22.13 `new Database()` derruba o processo com _segmentation fault_, sem mensagem ([issue #1514](https://github.com/WiseLibs/better-sqlite3/issues/1514)) | exigiria subir o piso do projeto                                                                                                                                 |
| Mesmo sem script declarado, o npm infere `node-gyp rebuild` porque o pacote publica o `binding.gyp`. O npm 11 permite negar isso no `allowScripts`, mas o **npm 10, que vem com o Node 22, ignora o `allowScripts`**                                                         | o `npm install` compilava C++ na máquina de quem instala; no Windows sem Visual Studio, **a instalação falhava** (pego pelo CI, na combinação Windows + Node 22) |

A versão 12 funciona desde o Node 20, e o script dela baixa um binário pronto (há binários para Node 22 e 24 em Linux, macOS e Windows, x64 e arm64). Esse fluxo foi verificado com Node 22.13.0 + npm 10 e Node 24 + npm 11. O npm avisa que o `prebuild-install` não é mais mantido; o aviso é só informativo.

**Trocou a versão do Node?** O binário baixado é específico de cada versão principal do Node. Ao trocar, por exemplo, do 22 para o 24, rode `npm rebuild better-sqlite3` (ou apague a `node_modules` e rode `npm install`). Sem isso, a API acusa `was compiled against a different Node.js version`.

**Encerramento limpo:** no Ctrl+C a API fecha o banco antes de sair. Isso exigiu um cuidado: no modo watch, a API recebe o sinal **duas vezes** (do terminal e do watcher do Node), e, com o banco dentro de `apps/api` (o caso do `data/`), o segundo chega enquanto o banco está fechando. Isso se reproduz sempre; com o banco fora de `apps/api`, nunca. Com `process.once`, o primeiro sinal removia o listener, o Node voltava ao comportamento padrão e o segundo matava o processo no meio do fechamento, deixando os arquivos `-wal`/`-shm` para trás. O encerramento agora usa `process.on` com uma trava contra execução dupla. Há um teste que reproduz o cenário real e falha com a versão antiga.

O encerramento também **espera as requisições em andamento** (`src/shutdown.ts`): para de aceitar conexões, deixa as respostas em curso terminarem e só então fecha o banco e sai. Fechar o banco antes cortaria uma requisição que ainda o estivesse usando. Duas salvaguardas completam isso:

- conexões _keep-alive_ que ficam ociosas durante o encerramento são liberadas, para o Ctrl+C não esperar o navegador soltá-las;
- uma requisição travada não segura o encerramento: após 5 segundos, as conexões restantes são fechadas.

### Endpoints

| Método   | Rota                | Corpo                   | Sucesso                                    | Erros               |
| -------- | ------------------- | ----------------------- | ------------------------------------------ | ------------------- |
| `GET`    | `/api/health`       | —                       | `200 { "status": "ok" }`                   | —                   |
| `GET`    | `/api/accounts`     | —                       | `200` lista de contas, na ordem de criação | —                   |
| `POST`   | `/api/accounts`     | `{ name, description }` | `201` conta criada + cabeçalho `Location`  | `400`, `409`        |
| `PUT`    | `/api/accounts/:id` | `{ name, description }` | `200` conta atualizada                     | `400`, `404`, `409` |
| `DELETE` | `/api/accounts/:id` | —                       | `204` sem corpo                            | `404`               |

Uma conta na resposta:

```json
{
  "id": 5,
  "name": "Financeiro",
  "description": "Contas do financeiro",
  "createdAt": "2026-12-10T15:53:40.798Z",
  "updatedAt": "2026-12-10T15:53:40.798Z"
}
```

| Decisão                                                             | Motivo                                                                                                                                                    |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Validação com o `accountInputSchema` do `packages/shared`           | é o mesmo schema do formulário: as regras e as mensagens não divergem entre front e API                                                                   |
| `PUT` substitui nome e descrição juntos                             | é o que o modal de edição envia; não há edição parcial no layout                                                                                          |
| Campos desconhecidos são ignorados                                  | o cliente não define `id` nem datas: quem cria é a API                                                                                                    |
| `id` que não é inteiro positivo responde `404`                      | `/api/accounts/abc` não identifica nenhuma conta, assim como `/api/accounts/99`                                                                           |
| Nome repetido comparado **com acentos**, sem diferenciar maiúsculas | garantido pela coluna `name_key` do banco (veja "Banco de dados"); a API traduz a violação do `UNIQUE` para `409`, sem consultar os nomes antes de gravar |
| `409` devolve `fields.name`                                         | o front mostra o erro no próprio campo nome, como os erros de validação                                                                                   |
| Sem paginação nem `GET /:id`                                        | o layout lista todas as contas numa tela, e editar usa os dados já carregados na lista                                                                    |

Exemplo, pelo proxy do front (com `npm run dev` rodando):

```bash
curl -X POST localhost:5173/api/accounts \
  -H 'Content-Type: application/json' \
  -d '{"name":"Financeiro","description":"Contas do financeiro"}'
```

### Formato de erro

Todas as respostas de erro seguem o mesmo formato, para o front-end tratar pelo `code`, sem depender do texto. Nos erros de campo, `fields` traz a mensagem de cada campo:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Verifique os campos destacados.",
    "fields": { "name": "Informe o nome da conta." }
  }
}
```

| Situação                      | Status | `code`                                            |
| ----------------------------- | ------ | ------------------------------------------------- |
| dados de conta inválidos      | 400    | `VALIDATION_ERROR` (com `fields`)                 |
| corpo com JSON malformado     | 400    | `INVALID_JSON`                                    |
| conta inexistente             | 404    | `NOT_FOUND`                                       |
| rota inexistente              | 404    | `NOT_FOUND`                                       |
| nome já usado por outra conta | 409    | `NAME_TAKEN` (com `fields.name`)                  |
| erro inesperado               | 500    | `INTERNAL_ERROR` (detalhes só no log do servidor) |

### Sem CORS

Em desenvolvimento, o front chama `/api/...` no próprio endereço (`localhost:5173`) e o **proxy do Vite** encaminha para a API. Para o navegador, front e API estão na mesma origem, então não há configuração de CORS para manter.

## Stack do front-end (`apps/web`)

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

> Na TASK-12, a escala foi estimada em 1440px, a partir das larguras das imagens. Na TASK-13, as medidas do card fornecido mostraram que 1366px é a escala que bate com **todos** os componentes, e os ajustes de medida feitos no Header foram refeitos nela.

**Fonte:** o desenho das letras nas imagens (o "t" com corte inclinado, por exemplo) parece ser da tipografia própria do UOL, que não é distribuída livremente. Foi usada a **Inter**, de desenho próximo e licença aberta (OFL). Ela é servida junto com o app (`@fontsource-variable/inter`), sem depender de CDN externo, e o navegador baixa só os caracteres usados (o subconjunto latin, que inclui "ç" e "ã").

**Conferência visual:** o resultado foi comparado com as imagens por screenshots tirados com o Playwright (Chromium) em 1366×777, reduzidos à escala das imagens. O início do logo e de cada aba do header ficou a até 1px do layout. Esse processo foi usado durante o desenvolvimento e não faz parte dos testes automatizados.

### Política de scripts de instalação

O npm 11 bloqueia por padrão scripts de instalação de dependências (proteção contra ataques na cadeia de suprimentos). A lista do que é permitido fica explícita em `allowScripts`, no `package.json` raiz. O npm 10 (que vem com o Node 22) ignora essa lista e roda todos os scripts; por isso, os negados abaixo também foram verificados como inofensivos quando executados, e o CI no Node 22.13.0 instala com o npm 10.

| Pacote            | Decisão      | Motivo                                                                                                                                                                                                                                             |
| ----------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@parcel/watcher` | negado       | dependência opcional do `sass`, usada apenas em modo _watch_ da CLI; o Vite não depende dela e há binários pré-compilados                                                                                                                          |
| `esbuild`         | negado       | usado pelo `tsx` e pela minificação do banner; o script só confere e otimiza o binário, que já vem como pacote opcional por plataforma. Verificado: o `tsx` e o build do banner funcionam normalmente sem ele                                      |
| `better-sqlite3`  | **aprovado** | o script (`prebuild-install`) baixa o binário pronto para a plataforma e a versão do Node; só compila C++ se o download falhar. Sem ele, o pacote não funciona. Veja [por que a versão 12](#por-que-better-sqlite3-12-e-não-13)                    |
| `msw`             | negado       | o script só copia o _service worker_ do MSW para a pasta pública quando o `package.json` pede (`msw.workerDirectory`). Aqui, o MSW roda só nos testes, em Node, sem _service worker_; verificado que, sem essa configuração, o script não faz nada |

## Layout e navegação

`app/App.tsx` define as rotas, e `app/AppLayout.tsx` monta a estrutura comum a todas as páginas: Header, conteúdo principal (`<main>`) e Footer. O Footer fica sempre no fim da tela, mesmo com pouco conteúdo.

| Rota                                          | Destino                                                       |
| --------------------------------------------- | ------------------------------------------------------------- |
| `/`                                           | Home: o [banner GPT](#banner-gpt-questão-2) rodando na página |
| `/contas`                                     | tela de Contas                                                |
| qualquer outra (`/templates`, `/contas/1`...) | redireciona para `/contas`                                    |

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

**Responsividade (TASK-20):** as imagens mostram só desktop; o resto foi adaptado sem mudar o desktop.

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

| Arquivo(s)                                       | O que mudou                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Motivo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | PR               |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| 37 dos 40 arquivos (`.tsx`, `.ts` e `.scss`)     | formatação automática com Prettier: aspas, `;`, indentação e quebras de linha                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | padronizar com o restante do código e isolar a mudança de forma num PR próprio, para que os diffs das alterações reais fiquem limpos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | TASK-05          |
| todos os 55 arquivos (`components/` e `public/`) | permissão de arquivo: removida a marcação de executável (`100755` → `100644`), sem nenhuma linha de conteúdo alterada                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | a marcação não vem do material enviado: a pasta do Windows, lida pelo WSL, expõe todo arquivo como executável, e a cópia da TASK-03 herdou isso. Código-fonte e imagens não devem ser executáveis                                                                                                                                                                                                                                                                                                                                                                                                                   | TASK-05          |
| `CardAccount.tsx`, `CreateAccountModal.tsx`      | imports de `Icons` e `Button` trocados do índice (`from '../'`) para os arquivos diretos (`'../Icons/Icons'`, `'../Button/button'`)                                                                                                                                                                                                                                                                                                                                                                                                                                                              | o índice `components/index.ts` reexporta **todos** os componentes, inclusive os que dependem de módulos não enviados. Usar o card pelo índice fazia o build falhar com 10 imports não resolvidos (verificado)                                                                                                                                                                                                                                                                                                                                                                                                       | TASK-06          |
| `CreateAccountModal.tsx` + `.scss`               | o "X" de fechar passou de `<span onClick>` para `<button type="button" aria-label="Fechar">`, com reset de estilo do botão                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | acessibilidade: um `<span>` não recebe foco nem responde a teclado. O `aria-label` anterior (`"close-button"`) era um identificador técnico em inglês, não um rótulo para leitor de tela                                                                                                                                                                                                                                                                                                                                                                                                                            | TASK-06          |
| `ModalDelete.tsx` + `.scss`                      | o "X" de fechar passou de `<span onClick>` para `<button>`; o fundo escuro (overlay) clicável recebeu `aria-hidden="true"`                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | mesmo motivo do item anterior. O overlay é um atalho visual de mouse, com equivalente acessível no botão "X", e por isso fica oculto para tecnologias assistivas                                                                                                                                                                                                                                                                                                                                                                                                                                                    | TASK-06          |
| `CardAccount.tsx` + `.scss`                      | o "⋮" passou de `<div onClick>` para `<button>` com `aria-label`, `aria-expanded` e `aria-controls` (este só com o menu aberto, quando a lista existe no DOM); os itens "Editar" e "Excluir" passaram de `<p onClick>` para `<button>`                                                                                                                                                                                                                                                                                                                                                           | acessibilidade: o menu não era alcançável por teclado. Segue o padrão _disclosure_ (botão que mostra ou esconde uma lista de ações)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | TASK-06          |
| `Header.tsx` + `.scss`                           | links "Contas" e "Templates" (que estavam comentados) reativados, com `NavLink` e uma linha na aba ativa; links dentro de `<nav aria-label="Principal">`; "Sair" reativado como link, com ícone SVG próprio no lugar do `LogoutRoundedIcon` do Material UI (que estava comentado); `alt` do logo trocado de "logomarca UOL adTags" para "UOL AdTags, página inicial"; contorno de foco branco; ajustes de medida (veja o motivo)                                                                                                                                                                 | reproduzir a imagem 1, que mostra as três abas, a aba ativa sublinhada e o "Sair". O ícone próprio evita adicionar o Material UI só por um ícone. O `alt` de uma imagem dentro de link deve dizer o destino. Medidas conferidas contra as imagens: o `max-height` do logo passou de 28px para 30px, o tamanho natural do PNG que aparece no layout; a largura fixa de 107px por item deu lugar a 32px de espaçamento interno, porque os textos têm larguras diferentes e a linha da aba ativa acompanha o texto; e o recuo da lista passou de 72px para 62px, compensando a Inter, mais larga que a fonte do layout | TASK-12, TASK-13 |
| `Footer.tsx`                                     | o ano final do aviso passou de fixo (`2027`) para o ano atual                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | o componente dizia "1996-2027" e a imagem, "1996-2024". O ano atual é o correto para um aviso de direitos e não fica desatualizado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | TASK-12          |
| `Icons.tsx`                                      | novo ícone `IcLogout` (SVG próprio, `aria-hidden`, cor herdada via `currentColor`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | não havia ícone de saída entre os fornecidos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | TASK-12          |
| `CardAccount.tsx` + `.scss`                      | nome e descrição em uma linha, com reticências e o texto completo no `title`; ícone e botão "⋮" sem encolher (`flex-shrink: 0`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | o card tem altura fixa: um nome de 50 caracteres, o máximo permitido, passava por cima dos cards vizinhos (verificado no navegador)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | TASK-13          |
| `CardAccount.tsx`                                | `alt` do ícone do card trocado de "Ícone do card" para `""`; link "Acessar" com `aria-label` "Acessar conta {nome}"                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | o ícone é decorativo e era lido em cada card sem informar nada. Sem o rótulo, o leitor de tela anunciava quatro links "Acessar" iguais; o texto visível continua no início do nome acessível                                                                                                                                                                                                                                                                                                                                                                                                                        | TASK-13          |
| `CardAccount/styles.module.scss`                 | itens do menu alinhados à esquerda e ocupando toda a largura (a divisória vai de borda a borda); fundo circular `--grey-200` no "⋮" aberto ou com o mouse em cima; espaço de 4px entre "Acessar" e a seta                                                                                                                                                                                                                                                                                                                                                                                        | reproduzir a imagem 2. O espaço já existia no JSX (`Acessar {ícone}`), mas o `display: flex` do link o descartava                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | TASK-13          |
| `Header/styles.module.scss` (responsivo)         | padding lateral via `--page-padding-x`; abaixo de 768px, grade em duas linhas (logo e "Sair"; abas ocupando a largura toda)                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | no celular, logo, três abas e "Sair" não cabem numa linha                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | TASK-20          |
| `Footer/styles.module.scss`                      | `height: 70px` passou a `min-height`; padding lateral e texto centralizado                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | no celular, o aviso quebra em duas linhas e precisava de respiro lateral                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | TASK-20          |
| `CardAccount/styles.module.scss` (responsivo)    | largura `371px` passou a `100%` da coluna; abaixo de 1024px, o menu abre alinhado à direita                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | a coluna da grade define a largura (371px em 1366px, como no layout); com 371px fixos, o card não cabia em telas de 375px, e o menu saía da tela                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | TASK-20          |
| `CreateAccountModal.tsx`                         | validação com o schema compartilhado (`zodResolver`, modo `onTouched`); envio com `mutateAsync`, fechando **só após o sucesso**; erros da API levados aos campos (`setError`) ou a um alerta; botão desabilitado durante o envio; `<form>` envolvendo também o rodapé, com `noValidate` e envio por `onSubmit`; campos com asterisco, `aria-required`, `aria-invalid` e `aria-describedby`; `role="dialog"`, `aria-modal` e `aria-labelledby`; foco, Tab, Esc e `inert` via `useDialog`; nova prop `returnFocus`; textos iguais aos das imagens                                                  | no original, o modal fechava logo após o `mutate`, sem esperar a resposta: um nome repetido fechava o modal e perdia o que foi digitado. O botão de envio ficava fora do `<form>`, então o Enter não enviava. Não havia validação nem semântica de diálogo                                                                                                                                                                                                                                                                                                                                                          | TASK-14          |
| `CreateAccountModal/styles.module.scss`          | overlay `position: fixed` (antes `absolute`) com `z-index`; largura `min(497px, 100% - 32px)` e altura pelo conteúdo, com rolagem interna (antes `height: 394px` fixa); estilos de erro, do asterisco e do alerta; seletor `&:placeholder` corrigido para `&::placeholder`; espaçamentos ajustados às imagens 3 e 5                                                                                                                                                                                                                                                                              | com `absolute`, o overlay não cobria a tela se a página estivesse rolada. A altura fixa cortaria as mensagens de erro e não cabia no celular                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | TASK-14          |
| `ModalDelete.tsx`                                | confirmação assíncrona: aguarda o `handleDelete`, mostra "Excluindo…" com o botão desabilitado e, se falhar, um alerta com a mensagem, reabilitando "Confirmar"; nome da conta em `<span>` com aspas curvas (o SCSS já previa `span { font-weight: 700 }`); `role="alertdialog"`, `aria-modal`, `aria-labelledby` e `aria-describedby`; foco inicial em "Voltar" e `useDialog`; nova prop `returnFocus`; não fecha durante a exclusão ("Voltar" e "X" desabilitados, Esc e fundo ignorados, foco no diálogo com `aria-busy`); ícone com `alt=""`; "Confirmar" com `minWidth` no lugar de `width` | o original chamava `handleDelete` sem esperar o resultado, sem retorno de progresso nem de erro. Fechar no meio da exclusão esconderia um eventual erro. A imagem 4 mostra o nome em negrito e com aspas curvas. O ícone é decorativo: o título já diz "Excluir". Com `width` fixo, "Excluindo…" não caberia no botão                                                                                                                                                                                                                                                                                               | TASK-15          |
| `ModalDelete/styles.module.scss`                 | altura pelo conteúdo, com mínimo de 243px (antes `height: 100%` com `max-height: 243px`); divisórias de borda a borda com `left`/`right` (antes `width: 472px` fixo); padding de 16px em volta do modal; estilo do alerta de erro; margem do cabeçalho de 10px para 4px                                                                                                                                                                                                                                                                                                                          | a altura máxima cortaria o alerta de erro, e a largura fixa das divisórias passava da borda no celular. A margem do cabeçalho alinha o título à imagem 4                                                                                                                                                                                                                                                                                                                                                                                                                                                            | TASK-15          |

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

## Banner GPT (Questão 2)

`apps/banner/src/banner-gpt.js` é um único arquivo JavaScript, sem dependências nem build. Cada [release](#release) traz também a versão minificada, `banner-gpt.min.js`. Basta colar numa página:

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
- com o `<script>` no `<head>`, os dois formatos também foram entregues.

- ao redimensionar a janela de 1366px para 600px, veio um refresh imediato com o 300x250, a 20px da direita e de baixo;
- com `?banner_debug=1`, o console registrou carregamento, exibição, anúncio entregue, o refresh de 30s e o refresh da troca de breakpoint.

**Testes:** com Vitest + jsdom, um `googletag` falso e relógio simulado. O teste lê o arquivo e executa o conteúdo, como acontece quando ele é colado numa página.

### Onde ver o banner

| Onde                      | Como                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home do app               | `npm run dev` e http://localhost:5173. A Home busca o `banner-gpt.js` e executa o conteúdo na própria página, como se ele tivesse sido colado numa tag `<script>`. Cada visita à Home guarda o banner que ela mesma criou e só remove esse banner; por isso as montagens repetidas do `StrictMode` não removem o banner errado. Ela mostra um painel com o formato entregue, o número de refreshes e a contagem para o próximo, e remove o banner ao sair (`destroy()`). Diminuir a janela abaixo de 768px troca o formato na hora. Se nenhum anúncio preenchido chegar em 10s, um aviso explica que bloqueadores de anúncio e a proteção contra rastreamento do navegador costumam bloquear a GPT. Sem esse aviso, o painel ficaria parado em "carregando…" sem explicação |
| Demonstração em HTML puro | http://localhost:5173/banner-demo/ (com `npm run dev`) ou http://localhost:5174 (com `npm run dev:banner`). É `apps/banner/demo/index.html`: uma página simples com o mesmo painel e só um `<script src="banner-gpt.js">`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

O `npm run dev:banner` usa um servidor de poucas linhas em Node puro (`apps/banner/scripts/serve-demo.mjs`), sem dependências. No app web, um plugin do Vite (`vite.config.ts`) serve a mesma demonstração em `/banner-demo/` e a copia para o build.

**Bloqueadores de anúncio:** se o banner não aparecer, verifique se há um bloqueador (uBlock, AdBlock, Brave Shields) ou a proteção contra rastreamento no modo estrito. Eles bloqueiam o `gpt.js` ou os pedidos a `securepubads.g.doubleclick.net/gampad/ads`. Desative o bloqueador para `localhost` ou use uma janela anônima sem extensões.

**Por que a Home não usa prévias em iframe:** a primeira ideia era mostrar o desktop e o mobile lado a lado, cada um num iframe com a largura da tela correspondente. Testando com a GPT real, a escolha de tamanho do SizeMapping dentro de iframes não segue a largura do iframe: às vezes segue a janela de fora, às vezes o tamanho visível do iframe. O iframe de 375px recebeu o 728x90, mesmo sendo de outra origem e com `sandbox`. Prévias assim mostrariam o formato errado. Por isso a Home roda o banner direto na página, onde a GPT mede a janela real, e a troca de formato é vista redimensionando a janela.

## Processo de desenvolvimento

O trabalho foi quebrado em pequenas tasks, cada uma entregue em um Pull Request próprio:

- **Commits** (em inglês): `TASK-NN | tipo: descrição` — tipos: `feat`, `fix`, `chore`, `docs`, `style`, `refactor`, `test`, `ci`.
- **Branches**: `task-NN/slug`.
- **Pull Requests**: título no mesmo padrão do commit; descrição em português explicando o que foi feito, por quê e como testar.
- **Merge**: via merge commit, preservando a evolução de cada task no histórico.
- Todo PR atualiza este README.

## Histórico de entregas

| Task    | Descrição                                                                                                                                                                                                                                                                                                                                                         |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TASK-00 | Commit inicial: `.gitignore` e esqueleto do README                                                                                                                                                                                                                                                                                                                |
| TASK-01 | Monorepo com npm workspaces, Node 22 como versão mínima, `.editorconfig` e `.gitattributes`                                                                                                                                                                                                                                                                       |
| TASK-02 | Front-end base: Vite 8 + React 18 + TypeScript strict, dependências dos componentes e política de scripts de instalação                                                                                                                                                                                                                                           |
| TASK-03 | Importação dos componentes e assets fornecidos, sem alterações                                                                                                                                                                                                                                                                                                    |
| TASK-04 | Padronização de código: ESLint, Prettier, commitlint e template de PR; Node 22.13 como piso                                                                                                                                                                                                                                                                       |
| TASK-05 | Formatação dos componentes fornecidos com Prettier, com equivalência comprovada (AST e CSS compilado)                                                                                                                                                                                                                                                             |
| TASK-06 | Componentes fornecidos passando em lint e typecheck: imports diretos, tipos globais, acessibilidade e isolamento dos componentes não usados                                                                                                                                                                                                                       |
| TASK-07 | CI no GitHub Actions (Ubuntu e Windows × Node 22.13 e 24), hooks de git, Vitest com os primeiros testes e proteção da `main`                                                                                                                                                                                                                                      |
| TASK-08 | API Express com `.env` obrigatório validado (fail-fast), criação automática do `.env`, proxy do Vite e `npm run dev` subindo tudo                                                                                                                                                                                                                                 |
| TASK-09 | SQLite com `better-sqlite3`: migrations versionadas, seed das 4 contas na criação, `npm run db:reset` e encerramento limpo do banco                                                                                                                                                                                                                               |
| TASK-10 | Pacote `packages/shared`: schema zod da conta, mensagens, tipos e formato de erro da API, consumidos do código-fonte em dev e do build em produção                                                                                                                                                                                                                |
| TASK-11 | Endpoints do CRUD de contas (`GET`, `POST`, `PUT`, `DELETE`), validados com o schema compartilhado; nome único garantido pelo banco (coluna `name_key`, migration 2), inclusive com acentos                                                                                                                                                                       |
| TASK-12 | Tokens de estilo extraídos das imagens, fonte Inter, layout com rotas, Header (abas, aba ativa, Sair) e Footer reativados e conferidos contra o layout por screenshots, link para pular ao conteúdo                                                                                                                                                               |
| TASK-13 | Tela de Contas: lista da API com estados de carregamento, vazio e erro; menu do card que fecha com clique fora, Esc e após a ação; textos longos no card; escala do layout corrigida para 1366px; conferência visual com o Playwright                                                                                                                             |
| TASK-20 | Layout responsivo: padding por faixa de largura, header em duas linhas no celular, grade fluida idêntica ao layout em 1366px, menu do card sempre na tela                                                                                                                                                                                                         |
| TASK-14 | Modal de criar e editar conta: validação com o schema compartilhado, erros da API nos campos, foco preso e devolvido, página `inert`, textos das imagens; grade em 1 coluna abaixo de 768px (apontado pelo Codex na TASK-20)                                                                                                                                      |
| TASK-15 | Exclusão de conta: `alertdialog` com foco na opção segura, confirmação assíncrona com erro no modal, 404 tratado como já excluída, foco levado ao card vizinho após excluir, modal travado enquanto exclui, toast de confirmação com o `callToastify` que os componentes fornecidos já usam; front reorganizado em `app/`, `services/` e testes ao lado do código |
| TASK-16 | Banner GPT num único `.js`: carrega a GPT, cria contêiner e CSS flutuante, SizeMapping 728x90 / 300x250 no breakpoint de 768px, refresh de 30s com `refresh([slot])`; testes com `googletag` falso e conferência com a GPT real                                                                                                                                   |
| TASK-17 | Banner robusto (no-fill, refresh ao cruzar 768px, colado duas vezes, logs com `?banner_debug=1`, `destroy()` para SPAs), demonstração em HTML puro com `npm run dev:banner` e Home rodando o banner com painel do refresh                                                                                                                                         |
| TASK-18 | Release por tag `v*.*.*`: reaproveita o CI inteiro, minifica o banner com esbuild e testa o `.min.js` com a mesma suíte, publica `banner-gpt.js`, `banner-gpt.min.js`, `web-dist.zip` e `SHA256SUMS.txt` com notas automáticas, só para tags da `main`                                                                                                            |
