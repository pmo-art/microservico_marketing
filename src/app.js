"use strict";

const path = require("path");
const express = require("express");
const cors = require("cors");

const JsonDatabase = require("./repositories/JsonDatabase");
const NewsRepository = require("./repositories/NewsRepository");
const NewsService = require("./services/NewsService");
const buildAdminRouter = require("./routes/admin.routes");
const buildTenantRouter = require("./routes/tenant.routes");
const { notFoundHandler, errorHandler } = require("./middlewares/errorHandler");

/**
 * Fábrica do app Express. Recebe o `dbPath` em vez de ler config global,
 * para que os testes possam instanciar o app inteiro apontando para um
 * arquivo de banco temporário e isolado, sem tocar em `data/db.json`.
 */
function createApp({ dbPath, silent = false } = {}) {
  if (!dbPath) throw new Error("createApp requer { dbPath }");

  const db = new JsonDatabase(dbPath);
  const newsRepository = new NewsRepository(db);
  const newsService = new NewsService(newsRepository);

  const app = express();
  app.use(cors());
  // limite maior que o padrão (100kb) porque a descrição agora pode trazer
  // imagens embutidas em base64 vindas do editor de formatação do admin.
  // O admin.html já comprime as imagens antes de enviar, mas isso é uma
  // margem de segurança para quando essa compressão não for possível.
  app.use(express.json({ limit: "25mb" }));

  if (!silent) {
    app.use((req, res, next) => {
      const startedAt = Date.now();
      res.on("finish", () => {
        console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - startedAt}ms)`);
      });
      next();
    });
  }

  // Proteção opcional por senha simples (HTTP Basic Auth) — só entra em
  // vigor se as duas variáveis de ambiente estiverem definidas na
  // hospedagem. Este protótipo foi publicado sem senha de propósito (é uma
  // demonstração temporária, sem dados reais); mas se um dia quiserem
  // restringir o acesso, basta configurar BASIC_AUTH_USER e BASIC_AUTH_PASS
  // no painel da hospedagem e reiniciar — nenhuma mudança de código
  // necessária. /health fica sempre aberto, para checagens automáticas da
  // hospedagem não caírem por causa da senha.
  const { BASIC_AUTH_USER, BASIC_AUTH_PASS } = process.env;
  if (BASIC_AUTH_USER && BASIC_AUTH_PASS) {
    app.use((req, res, next) => {
      if (req.path === "/health") return next();
      const [scheme, encoded] = (req.headers.authorization || "").split(" ");
      if (scheme === "Basic" && encoded) {
        const [user, pass] = Buffer.from(encoded, "base64").toString("utf-8").split(":");
        if (user === BASIC_AUTH_USER && pass === BASIC_AUTH_PASS) return next();
      }
      res.set("WWW-Authenticate", 'Basic realm="SPA Novidades"');
      res.status(401).send("Autenticação necessária.");
    });
  }

  app.get("/health", (req, res) =>
    res.json({
      ok: true,
      service: "spa-novidades-svc",
      uptime: process.uptime(),
      // Ver comentário em src/version.js: serve para confirmar que o
      // servidor respondendo é o código da última entrega, e não um
      // processo antigo esquecido rodando na mesma porta.
      version: require("./version").BUILD,
    })
  );

  app.use("/clients", buildTenantRouter(newsService));
  app.use("/admin", buildAdminRouter(newsService));

  // Painéis estáticos de demonstração (admin.html e preview.html)
  app.use(express.static(path.join(__dirname, "..", "public")));

  app.use(notFoundHandler);
  app.use(errorHandler);

  // Exposto para conveniência de scripts/testes que queiram acessar os
  // objetos internos (ex: o seed script reaproveita `newsService`).
  app.locals.newsService = newsService;
  app.locals.db = db;

  return app;
}

module.exports = createApp;
