"use strict";

const config = require("./config");
const createApp = require("./app");
const { BUILD } = require("./version");
const { run: seed } = require("./lib/seed");

const app = createApp({ dbPath: config.dbPath });

// Em hospedagens gratuitas (Render, Railway free tier etc.) o disco costuma
// ser efêmero: a cada novo deploy ou "acordar" depois de dormir por
// inatividade, o arquivo data/db.json volta a não existir. Sem isto, quem
// acessar a demonstração depois disso veria a tela vazia ("nenhuma novidade
// cadastrada"). Rodar o seed automaticamente quando a base está vazia
// garante que a demonstração sempre tenha o conteúdo de exemplo pronto,
// sem exigir que alguém entre e rode `npm run seed` manualmente de novo.
if (app.locals.newsService.listClients().length === 0) {
  console.log("Base de dados vazia — populando com o cenário de demonstração (seed)...");
  seed(config.dbPath);
}

app.listen(config.port, () => {
  const clients = app.locals.newsService.listClients().map((c) => c.id);
  console.log(`spa-novidades-svc rodando em http://localhost:${config.port} (env: ${config.nodeEnv})`);
  console.log(`Versão do código: ${BUILD}  <-- confira se bate com a última entrega recebida`);
  console.log(`Clientes cadastrados: ${clients.join(", ") || "(nenhum — rode 'npm run seed')"}`);
  console.log(`Painel admin:  http://localhost:${config.port}/admin.html`);
  console.log(`Preview tela:  http://localhost:${config.port}/preview.html?client=jaboatao`);
});
