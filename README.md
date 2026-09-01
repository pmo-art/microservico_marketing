# spa-novidades-svc (protótipo)

Microsserviço protótipo para **alimentar a tela "Novidades do SPA"** (feed de
novidades + sino de notificações) que aparece no cabeçalho do SPA, para
**um cliente específico** ou **em massa para dois ou mais clientes**.

Foi construído a partir do print de `jaboatao.spa.coreplan.com.br/versions`:
cada card (categoria, ícone, título, descrição, data) e cada item do sino de
notificações passam a vir desta API em vez de estarem hardcoded no frontend
do SPA.

## Por que um microsserviço separado

Hoje cada cliente (PGM Jaboatão, PGM São Luís, etc.) roda uma instância do
SPA em um subdomínio próprio. Se o conteúdo de "novidades" está espalhado
dentro de cada instância, publicar uma novidade de produto para todos os
clientes exige tocar em N lugares. Este serviço centraliza o conteúdo e a
decisão de **para quem** ele vai, então:

- uma novidade de produto (ex: "IA passa a apoiar a triagem") é cadastrada
  **uma vez** e publicada **em massa** para todos os clientes;
- um resultado específico de um cliente (ex: "arrecadação da PGM São Luís")
  é publicado **só para aquele cliente**;
- o frontend do SPA de cada cliente só faz `GET` nos endpoints abaixo — não
  precisa saber como o conteúdo foi decidido.

## Modelo de dados (protótipo = arquivo `data/db.json`)

- **clients**: os tenants (`id`, `name`, `subdomain`).
- **newsItems**: as novidades (`category`, `title`, `subtitle`,
  `description`, `publishedAt`, `status: draft|published`, `target`).
  - `subtitle` (obrigatório) é o texto curto exibido no card, logo abaixo
    do título.
  - `description` (opcional) é um texto adicional, mais longo, para
    detalhamento extra. É cadastrado com um editor de formatação (negrito,
    títulos, listas, imagens embutidas em base64) direto no `admin.html`,
    então o campo guarda HTML, não texto puro — só é exibido por completo na
    tela de detalhe (`article.html`), que sanitiza esse HTML antes de exibir.
    O editor e a sanitização não dependem de nenhuma biblioteca externa via
    CDN, de propósito, para não quebrar se a rede bloquear esse acesso.
  - `target.mode = "all"` → todos os clientes (broadcast).
  - `target.mode = "clients"` + `clientIds: ["x"]` → **1 cliente**.
  - `target.mode = "clients"` + `clientIds: ["x","y",...]` → **vários
    clientes (em massa)**.
- **clientNewsState**: o "recebimento" de cada novidade por cliente
  (`read`, `deliveredAt`) — é o que alimenta o contador do sino e o
  "marcar como lida".

Publicar uma novidade (`POST /admin/news/:id/publish`) resolve o `target`
para uma lista de `clientIds` e cria o registro de entrega para cada um —
esse é o fan-out single-client vs. bulk.

Em produção isso vira uma tabela em Postgres (ou similar); a interface de
`src/repositories/NewsRepository.js` foi pensada para essa troca ser
isolada — nada fora do repository conhece o formato de armazenamento (ver
"Arquitetura" abaixo).

## Arquitetura

O serviço segue uma separação em camadas comum em APIs Node/Express, para
manter regra de negócio, HTTP e persistência independentes e testáveis
isoladamente:

```
routes  →  controllers  →  services  →  repositories  →  JsonDatabase (data/db.json)
(HTTP)     (parse/response)  (regra de     (CRUD puro,      (I/O de arquivo)
                              negócio +     sem regra de
                              validação)    negócio)
```

- **`src/routes/*.routes.js`** — define os caminhos HTTP e encaminha para o controller, com cada handler envolvido em `asyncHandler` (erros assíncronos viram `next(err)` automaticamente).
- **`src/controllers/*`** — só lê `req`, chama o service e escreve `res`. Nenhuma regra de negócio mora aqui.
- **`src/services/NewsService.js`** — as regras: catálogo de categorias, validação (Zod), resolução do `target` em uma lista de `clientIds` (o fan-out single/bulk/all), e as _views_ consumidas pelo frontend.
- **`src/repositories/NewsRepository.js`** — CRUD cru sobre `{ clients, newsItems, clientNewsState }`, sem saber o que é "válido".
- **`src/repositories/JsonDatabase.js`** — leitura/escrita do arquivo JSON. Recebe o caminho do arquivo por injeção (`new JsonDatabase(caminho)`), em vez de um caminho fixo — é isso que permite os testes usarem um arquivo temporário isolado em vez de sujar `data/db.json`.
- **`src/errors/AppError.js`** — erros tipados (`NotFoundError` → 404, `ValidationError` → 400, `ConflictError` → 409); o `errorHandler` central (`src/middlewares/errorHandler.js`) converte qualquer um deles numa resposta JSON consistente, e loga com stack trace qualquer erro _não_ esperado (bug) sem vazar detalhes internos para quem chamou a API.
- **`src/app.js`** — fábrica do app Express (`createApp({ dbPath })`), sem `listen`. **`src/server.js`** exporta `start(overrides)`, que lê a config, faz o auto-seed se a base estiver vazia e chama `app.listen`; só chama `start()` sozinho quando rodado como script (`node src/server.js`). Essa separação é o que permite os testes de integração/unitários instanciarem o app ou o server inteiros sem abrir uma porta de rede fixa nem tocar na config real.
- **`src/middlewares/requestLogger.js`** e **`src/middlewares/basicAuth.js`** — extraídos de `app.js` para serem testáveis isoladamente (sem precisar montar o app inteiro nem mexer em `process.env` global); `app.js` só decide _se_ e _quando_ cada um entra em vigor.
- **`src/routes/health.routes.js`** + **`src/controllers/healthController.js`** — o endpoint `/health`, seguindo o mesmo padrão rota→controller dos demais, sempre fora do Basic Auth.
- **`src/utils/time.js`** — `formatRelativeTime`, usado pelo sino de notificações; aceita um relógio (`now`) injetável para os testes não dependerem de tempo real passando.
- **`src/config/index.js`** — expõe tanto a config já carregada do `process.env` do processo atual quanto `loadConfig(env)`, a função pura por trás dela — o que permite testar várias combinações de variáveis de ambiente sem precisar recarregar módulos.

## Como rodar

### Modo fácil (Windows)

Dê **duplo clique** em `iniciar.bat`, na raiz do projeto. Ele instala as
dependências (só na primeira vez), sobe o servidor e abre
`http://localhost:3737/admin.html` sozinho. Deixe a janela preta aberta
enquanto estiver usando o sistema — fechá-la para o servidor.

Se uma janela preta de uma vez anterior tiver ficado aberta em segundo
plano (rodando uma versão antiga do sistema), o `iniciar.bat` detecta isso
sozinho e encerra o servidor antigo antes de subir a versão atual — por
isso, ao atualizar para uma nova versão, o mais seguro é sempre iniciar
pelo `iniciar.bat` em vez de reaproveitar uma janela de terminal já aberta.

### Modo manual (terminal)

```bash
npm install
npm run seed      # zera e recria os dados de demonstração
npm start         # inicia o servidor em http://localhost:3737
```

- Painel de conteúdo (cadastrar/publicar novidades): `http://localhost:3737/admin.html`
- Preview da tela do SPA (igual ao print, ao vivo): `http://localhost:3737/preview.html?client=jaboatao`
  (troque `client=jaboatao` por `client=sao-luis`, ou use o seletor da própria página)

O seed cria 2 clientes (`jaboatao`, `sao-luis`) e 4 novidades — 3 em
broadcast (todos os clientes) e 1 só para `sao-luis`, reproduzindo
exatamente o cenário do print original.

## Publicando na web (demonstração)

Isto é opcional — o serviço funciona 100% local (`localhost`) sem precisar
disto. Mas para dar um link acessível de qualquer lugar (ex: mostrar para a
equipe/cliente sem precisar instalar nada na máquina deles), o jeito mais
simples é o [Render](https://render.com) (tem um plano gratuito e não exige
cartão de crédito):

1. Crie uma conta gratuita em [github.com](https://github.com) (se ainda não
   tiver) e um repositório novo, vazio.
2. Na página do repositório, use "Add file → Upload files" e arraste todo o
   conteúdo desta pasta (menos a pasta `node_modules`, que não precisa subir —
   o Render reinstala as dependências sozinho).
3. Crie uma conta gratuita em [render.com](https://render.com) (dá para
   entrar direto com a conta do GitHub).
4. "New +" → "Web Service" → selecione o repositório que você acabou de
   criar.
5. Configure:
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: Free
6. Clique em "Create Web Service". Em alguns minutos o Render te dá um
   endereço público (algo como `https://spa-novidades-svc.onrender.com`).

Duas coisas para ter em mente no plano gratuito (não afetam uma
demonstração, mas não é para uso real com dados de produção):

- **O serviço "dorme"** depois de ~15 minutos sem acesso, e o primeiro
  acesso seguinte demora uns 30-50 segundos para acordar — normal, não é
  erro.
- **O disco é temporário**: toda vez que o serviço reinicia ou "acorda" do
  sono, ele perde o que foi cadastrado e volta ao cenário de exemplo do
  seed automaticamente (isso já está tratado no código — ver
  `src/server.js` — para a demonstração nunca aparecer vazia). Ou seja,
  não cadastre nada que precise continuar existindo depois.

Por padrão a demonstração fica **sem senha** (qualquer um com o link acessa
o painel de admin). Se quiser adicionar uma senha simples mais tarde, sem
mudar nada no código: no painel do Render, em "Environment", adicione as
variáveis `BASIC_AUTH_USER` e `BASIC_AUTH_PASS` e reinicie o serviço — o
navegador vai passar a pedir usuário/senha antes de abrir qualquer página
(menos `/health`).

## Testes

```bash
npm test              # roda toda a suíte (unitários + integração)
npm run test:watch
npm run test:coverage # roda a suíte e imprime o relatório de cobertura
```

113 testes automatizados, com **100% de cobertura de statements, branches,
funções e linhas** (`jest.config.js` define `coverageThreshold` em 100% para
`src/**/*.js` — `npm run test:coverage` falha se qualquer alteração futura
baixar esse número). Nenhum teste precisa do servidor rodando nem toca em
`data/db.json`: cada um usa seu próprio arquivo temporário, criado e apagado
por `tests/helpers/testDb.js`.

Suítes unitárias (`tests/unit/`) — uma por módulo de `src/`, isolando cada
peça da arquitetura em camadas (config, server, app, middlewares, rotas via
controller, repository, service, erros, utilitários):

- **`newsService.test.js`** — regra de negócio pura via `NewsService`: validação de categoria/título/target, publicação single-client, em massa e broadcast, filtragem de `clientIds` inexistentes, idempotência ao publicar 2x, contagem de não lidas, `markRead`/`markAllRead`, ordenação por data e os 404/400/409 esperados.
- **`newsRepository.test.js`** — camada de persistência isolada do service, incluindo os caminhos "não encontrado" que o service normalmente blinda antes de chegar aqui.
- **`jsonDatabase.test.js`** — leitura/escrita do arquivo JSON, criação automática de diretórios e o erro de base corrompida.
- **`appError.test.js`**, **`errorHandler.test.js`** — erros tipados e o middleware central de erro (413 de payload grande, erro operacional vs. bug não tratado).
- **`basicAuth.test.js`**, **`requestLogger.test.js`** — os dois middlewares extraídos de `app.js`, testados sem precisar subir o app inteiro.
- **`config.test.js`**, **`server.test.js`**, **`app.test.js`**, **`seed.test.js`** — bootstrap do serviço: carregamento de config a partir de variáveis de ambiente, auto-seed em base vazia, e os erros de uso incorreto (`createApp` sem `dbPath`).
- **`time.test.js`** — formatação de tempo relativo ("agora", "5 min", "3 h", "2 d") com relógio injetado, sem depender de tempo real passando.

Suítes de integração (`tests/integration/`) batem nos endpoints HTTP de
verdade com [supertest](https://github.com/ladjs/supertest):

- **`admin.api.test.js`** e **`tenant.api.test.js`** — todas as rotas de admin e do SPA do cliente, incluindo o fluxo completo "criar → publicar → aparece só para o cliente certo".
- **`basicAuth.api.test.js`** — a proteção opcional por senha (401 sem credenciais, 200 com credenciais corretas, `/health` sempre aberto).

## Qualidade de código

```bash
npm run lint     # ESLint (flat config, eslint.config.js)
npm run format   # Prettier — formata src/, tests/ e docs
```

## Endpoints

### API consumida pelo frontend do SPA de cada cliente

| Método | Rota                                                | Uso                                                                                    |
| ------ | --------------------------------------------------- | -------------------------------------------------------------------------------------- |
| GET    | `/clients/:clientId/versions`                       | Lista de novidades publicadas para aquele cliente — alimenta a tela "Novidades do SPA" |
| GET    | `/clients/:clientId/notifications`                  | Itens do sino de notificações (com `read` e tempo relativo)                            |
| GET    | `/clients/:clientId/notifications/unread-count`     | Contador do badge do sino                                                              |
| POST   | `/clients/:clientId/notifications/:newsItemId/read` | Marca uma notificação como lida                                                        |
| POST   | `/clients/:clientId/notifications/read-all`         | "Marcar todas como lidas"                                                              |

### API de conteúdo (uso interno / operação)

| Método     | Rota                      | Uso                                                       |
| ---------- | ------------------------- | --------------------------------------------------------- |
| GET / POST | `/admin/clients`          | Listar / cadastrar clientes (tenants)                     |
| GET        | `/admin/news`             | Listar todas as novidades (rascunho e publicadas)         |
| POST       | `/admin/news`             | Criar novidade em rascunho, com `target`                  |
| PUT        | `/admin/news/:id`         | Editar novidade                                           |
| DELETE     | `/admin/news/:id`         | Excluir novidade                                          |
| POST       | `/admin/news/:id/publish` | Publicar — dispara o fan-out para os clientes do `target` |

Exemplo — publicar para **1 cliente**:

```json
POST /admin/news
{
  "category": "resultado",
  "title": "Arrecadação avança 8,94% no primeiro semestre de 2026",
  "subtitle": "...",
  "description": "...",
  "target": { "mode": "clients", "clientIds": ["sao-luis"] }
}
```

Exemplo — publicar **em massa** para vários clientes:

```json
POST /admin/news
{
  "category": "melhoria",
  "title": "Assinatura automática reduz etapas na geração de documentos",
  "subtitle": "...",
  "description": "...",
  "target": { "mode": "clients", "clientIds": ["jaboatao", "sao-luis", "outro-cliente"] }
}
```

Exemplo — publicar para **todos os clientes atuais e futuros**:

```json
{ "target": { "mode": "all" } }
```

Em seguida, `POST /admin/news/<id>/publish` efetivamente entrega.

## Evoluindo para subdomínio

Neste protótipo o cliente é identificado explicitamente na URL
(`/clients/jaboatao/...`), por simplicidade de teste. Para refletir o
ambiente real (`jaboatao.spa.coreplan.com.br`), basta adicionar em
`src/app.js`, antes de `buildTenantRouter`, um middleware que extrai o
primeiro segmento do `Host` header e o injeta como `req.params.clientId`
(ou reescreve a URL), por exemplo:

```js
app.use((req, res, next) => {
  const sub = req.hostname.split(".")[0]; // "jaboatao" de jaboatao.spa.coreplan.com.br
  req.resolvedClientId = sub;
  next();
});
```

O restante do serviço (repository, services, endpoints, UIs) não muda.

## Do protótipo à produção — pontos em aberto

- **Autenticação/autorização**: hoje `/admin/*` está aberto. Precisa de
  autenticação de operador (JWT/SSO interno) antes de qualquer uso real,
  e possivelmente perfis (quem pode publicar para "todos os clientes").
- **Persistência**: trocar `data/db.json` por um banco real (Postgres),
  mantendo a interface de `src/repositories/NewsRepository.js`.
- **Notificação por usuário (não só por cliente)**: hoje o estado
  lido/não-lido é por cliente inteiro; se o SPA tiver múltiplos usuários
  por cliente com estados de leitura individuais, `clientNewsState`
  precisa ganhar `userId`.
- **Auditoria**: registrar quem publicou o quê, para quem e quando —
  importante para rastreabilidade entre contratos de clientes distintos.
- **Idempotência/retentativas**: se o SPA de um cliente ficar fora do ar
  no momento da publicação, garantir que ele veja a novidade quando
  voltar (já é o caso hoje, pois a entrega fica registrada e não depende
  de push em tempo real — mas vale confirmar esse comportamento como
  requisito).

---

### Nota de governança (PMO Coreplan)

Este é um **protótipo técnico** para validar o desenho de um recurso novo
de produto (feed de novidades multi-tenant) fora de qualquer contrato ou
Termo de Referência específico. Antes de industrializar e/ou vincular
esforço de desenvolvimento a um cliente específico, recomenda-se:

> **ATENÇÃO:** foi identificada potencial alteração de escopo (novo
> recurso de produto, com esforço de desenvolvimento, não amarrado a um
> contrato/edital/TR específico). Recomenda-se submeter ao processo
> formal de Controle de Mudanças e avaliar impacto comercial, técnico e
> de rentabilidade antes de qualquer rollout para clientes em produção.
