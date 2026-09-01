"use strict";

const config = require("./config");
const createApp = require("./app");
const { BUILD } = require("./version");
const { run: seed } = require("./lib/seed");

/**
 * Sobe o servidor HTTP. Extraído em função (em vez de código solto no top
 * level do módulo) para que os testes possam chamá-la com um `dbPath`/`port`
 * isolados e obter de volta o server do Node, sem duplicar toda a lógica de
 * bootstrap (auto-seed, logs de start) nem tocar em `data/db.json` ou na
 * porta real do serviço.
 */
function start(overrides = {}) {
  const dbPath = overrides.dbPath || config.dbPath;
  const port = overrides.port !== undefined ? overrides.port : config.port;
  const silent = overrides.silent || false;

  const app = createApp({ dbPath, silent });

  // Em hospedagens gratuitas (Render, Railway free tier etc.) o disco costuma
  // ser efêmero: a cada novo deploy ou "acordar" depois de dormir por
  // inatividade, o arquivo data/db.json volta a não existir. Sem isto, quem
  // acessar a demonstração depois disso veria a tela vazia ("nenhuma novidade
  // cadastrada"). Rodar o seed automaticamente quando a base está vazia
  // garante que a demonstração sempre tenha o conteúdo de exemplo pronto,
  // sem exigir que alguém entre e rode `npm run seed` manualmente de novo.
  if (app.locals.newsService.listClients().length === 0) {
    if (!silent) console.log("Base de dados vazia — populando com o cenário de demonstração (seed)...");
    seed(dbPath);
  }

  return app.listen(port, () => {
    if (silent) return;
    // Neste ponto a base nunca está vazia: ou já tinha clientes, ou acabou
    // de ser populada pelo auto-seed acima — por isso não há um fallback
    // para "nenhum cliente cadastrado" aqui.
    const clients = app.locals.newsService.listClients().map((c) => c.id);
    console.log(`spa-novidades-svc rodando em http://localhost:${port} (env: ${config.nodeEnv})`);
    console.log(`Versão do código: ${BUILD}  <-- confira se bate com a última entrega recebida`);
    console.log(`Clientes cadastrados: ${clients.join(", ")}`);
    console.log(`Painel admin:  http://localhost:${port}/admin.html`);
    console.log(`Preview tela:  http://localhost:${port}/preview.html?client=jaboatao`);
  });
}

/* istanbul ignore if -- só roda quando `node src/server.js` é o processo
   principal; sob testes, este módulo é sempre `require`d por outro módulo
   (o test runner), então este branch nunca deve mesmo executar aqui. */
if (require.main === module) {
  start();
}

module.exports = { start };
