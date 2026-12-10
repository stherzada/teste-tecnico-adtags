# API (`apps/api`)

[← Voltar ao README](../README.md)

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

## Banco de dados (SQLite)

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
| Regras também no banco (`UNIQUE`, `CHECK`)                       | a validação da API (schema do `packages/shared`, aplicado na [TASK-11](https://github.com/stherzada/teste-tecnico-adtags/pull/11)) dá as mensagens amigáveis; o banco garante a integridade mesmo se algo escapar dela                                                                                                                                                        |
| Nome único pela coluna `name_key`                                | guarda o nome normalizado (`normalize('NFC')` + `toLocaleLowerCase('pt-BR')`) com `UNIQUE`. Assim "AdOps" e "adops", ou "Ação" e "AÇÃO", são o mesmo nome, e quem garante isso é o **próprio banco**, de forma atômica: mesmo dois processos gravando ao mesmo tempo no arquivo não criam duplicatas. O `COLLATE NOCASE` do SQLite não serviria, porque só cobre A–Z          |
| `AUTOINCREMENT`                                                  | um id excluído nunca é reaproveitado: uma conta nova não "herda" o id de uma excluída                                                                                                                                                                                                                                                                                         |
| Migrations versionadas com `PRAGMA user_version`                 | lista ordenada em `src/db/migrations.ts`, aplicada numa transação ao abrir o banco. Cada item é SQL ou, quando precisa de lógica, uma função (a migration 2 recria a tabela para incluir a `name_key`, preenchendo-a e preservando ids, datas e a sequência de ids). Sem tabela de controle nem dependência extra; um banco mais novo que a API é recusado com mensagem clara |
| Seed **só na criação do banco**                                  | se quem avalia excluir todas as contas e reiniciar a API, elas não voltam sozinhas. Para recomeçar: `npm run db:reset`                                                                                                                                                                                                                                                        |
| `db:reset` recria as tabelas **dentro do arquivo**, sem apagá-lo | funciona com a API rodando: apagar o arquivo falharia no Windows (arquivo em uso) e, no Linux, a API continuaria usando o arquivo antigo                                                                                                                                                                                                                                      |
| Modo WAL                                                         | leituras não bloqueiam escritas; é o modo recomendado pelo `better-sqlite3`                                                                                                                                                                                                                                                                                                   |

### Por que `better-sqlite3` 12 e não 13?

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

## Endpoints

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

## Formato de erro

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

## Sem CORS

Em desenvolvimento, o front chama `/api/...` no próprio endereço (`localhost:5173`) e o **proxy do Vite** encaminha para a API. Para o navegador, front e API estão na mesma origem, então não há configuração de CORS para manter.
