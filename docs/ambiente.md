# Ambiente, configuração e estrutura

[← Voltar ao README](../README.md)

## Configuração (`.env`)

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

## Estrutura do front-end (`apps/web/src`)

```
src/
├── main.tsx         → ponto de entrada: fonte, estilos globais e <App />
├── app/             → App (providers e rotas), AppLayout e configuração do react-query
├── pages/           → páginas ligadas às rotas (HomePage e AccountsPage) e seus testes
├── features/
│   ├── accounts/    → chamadas e hooks de dados das contas (react-query) e o hook do menu do card
│   └── banner/      → carregar o banner na Home e ler os eventos da GPT para o painel
├── components/      → componentes fornecidos (alterados quando necessário) + Toast
├── hooks/           → hooks reutilizáveis entre componentes (useDialog)
├── services/        → cliente HTTP (http.ts, ApiError)
├── utils/           → toastify (callToastify)
├── styles/          → global.scss com reset e tokens
├── types/           → tipos globais que os componentes fornecidos esperam
└── test/            → infraestrutura de testes: setup, MSW, renderWithProviders e um googletag falso
```

`components/`, `hooks/`, `services/` e `utils/` seguem as pastas que os componentes fornecidos já importam (`../../hooks/useGlobal`, `../../services/repository`, `../../utils/toastify`). Assim, um componente novo do material encontra o que procura no mesmo lugar. `app/` concentra o que é montado uma vez só, e `features/` agrupa o que é específico de um domínio, para a próxima tela (Templates, por exemplo) ganhar a sua pasta sem espalhar arquivos.

## Pacote compartilhado (`packages/shared`)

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

## Padronização de ambiente

- **`.editorconfig`**: indentação de 2 espaços, UTF-8 e quebra de linha final, em qualquer editor.
- **`.gitattributes`**: força finais de linha `LF` no repositório. Sem isso, ao clonar no Windows os arquivos podem vir com `CRLF`, o que quebraria a checagem de formatação no CI (que roda também em Windows).

## Por que Node 22.13?

O piso é o **maior mínimo exigido pelas dependências** do projeto: hoje, o Vite 8 pede 22.12 e o `eslint-visitor-keys` (usado pelo `typescript-eslint`) pede 22.13. Como o `engine-strict` está ligado, o piso declarado precisa ser compatível com **todas** as dependências; caso contrário, o `npm install` seria recusado mesmo numa versão "suportada".

## Política de scripts de instalação

O npm 11 bloqueia por padrão scripts de instalação de dependências (proteção contra ataques na cadeia de suprimentos). A lista do que é permitido fica explícita em `allowScripts`, no `package.json` raiz. O npm 10 (que vem com o Node 22) ignora essa lista e roda todos os scripts; por isso, os negados abaixo também foram verificados como inofensivos quando executados, e o CI no Node 22.13.0 instala com o npm 10.

| Pacote            | Decisão      | Motivo                                                                                                                                                                                                                                             |
| ----------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@parcel/watcher` | negado       | dependência opcional do `sass`, usada apenas em modo _watch_ da CLI; o Vite não depende dela e há binários pré-compilados                                                                                                                          |
| `esbuild`         | negado       | usado pelo `tsx` e pela minificação do banner; o script só confere e otimiza o binário, que já vem como pacote opcional por plataforma. Verificado: o `tsx` e o build do banner funcionam normalmente sem ele                                      |
| `better-sqlite3`  | **aprovado** | o script (`prebuild-install`) baixa o binário pronto para a plataforma e a versão do Node; só compila C++ se o download falhar. Sem ele, o pacote não funciona. Veja [por que a versão 12](api.md#por-que-better-sqlite3-12-e-não-13)              |
| `msw`             | negado       | o script só copia o _service worker_ do MSW para a pasta pública quando o `package.json` pede (`msw.workerDirectory`). Aqui, o MSW roda só nos testes, em Node, sem _service worker_; verificado que, sem essa configuração, o script não faz nada |
