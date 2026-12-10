# Teste Técnico — AdTags

Solução do teste técnico para a vaga de Desenvolvedor, composta por duas questões:

| Questão | Descrição | Stack |
|---|---|---|
| **01** | Página de Contas (layout das imagens 1 a 5) + backend de registro | React + Express + SQLite |
| **02** | Banner flutuante via Google Publisher Tag (`/8804/teste/qa1`) com refresh de 30s | JavaScript puro (arquivo único) |

> 🚧 Projeto em construção. Este README é atualizado a cada Pull Request.

## Sumário

- [Como rodar](#como-rodar)
- [Estrutura do repositório](#estrutura-do-repositório)
- [Processo de desenvolvimento](#processo-de-desenvolvimento)
- [Histórico de entregas](#histórico-de-entregas)

## Como rodar

### Pré-requisitos

| Ferramenta | Versão | Observação |
|---|---|---|
| Node.js | **22 ou superior** | versão fixada em `.nvmrc` — com nvm, basta `nvm use` |
| npm | 10 ou superior | já vem com o Node 22 |

O `.npmrc` ativa `engine-strict`: se a versão do Node for anterior à 22, o `npm install` para logo no início com uma mensagem clara, em vez de falhar depois com um erro obscuro.

_Os comandos de instalação e execução serão adicionados conforme os apps forem criados._

## Estrutura do repositório

Monorepo com **npm workspaces**: um único `npm install` na raiz instala as dependências de todos os projetos, e os scripts de qualidade (lint, testes, build) rodam a partir da raiz.

```
.
├── apps/
│   ├── web/       → Questão 1: front-end React (em breve)
│   ├── api/       → Questão 1: API Express + SQLite (em breve)
│   └── banner/    → Questão 2: script do banner GPT (em breve)
└── packages/
    └── shared/    → schemas de validação compartilhados entre front e API (em breve)
```

**Por que monorepo?** As duas questões são entregues em um único repositório. Assim, a instalação, a padronização de código e o pipeline de CI ficam centralizados em um lugar só, e quem avalia precisa clonar apenas um projeto.

### Padronização de ambiente

- **`.editorconfig`**: indentação de 2 espaços, UTF-8 e quebra de linha final, em qualquer editor.
- **`.gitattributes`**: força finais de linha `LF` no repositório. Sem isso, ao clonar no Windows os arquivos podem vir com `CRLF`, o que quebraria a checagem de formatação no CI (que roda também em Windows).

## Processo de desenvolvimento

O trabalho foi quebrado em pequenas tasks, cada uma entregue em um Pull Request próprio:

- **Commits** (em inglês): `TASK-NN | tipo: descrição` — tipos: `feat`, `fix`, `chore`, `docs`, `style`, `refactor`, `test`, `ci`.
- **Branches**: `task-NN/slug`.
- **Pull Requests**: título no mesmo padrão do commit; descrição em português explicando o que foi feito, por quê e como testar.
- **Merge**: via merge commit, preservando a evolução de cada task no histórico.
- Todo PR atualiza este README.

## Histórico de entregas

| Task | Descrição |
|---|---|
| TASK-00 | Commit inicial: `.gitignore` e esqueleto do README |
| TASK-01 | Monorepo com npm workspaces, Node 22 como versão mínima, `.editorconfig` e `.gitattributes` |
