"use strict";

/**
 * Middleware de log de acesso: uma linha por requisição, com método, path,
 * status de resposta e tempo total. Extraído em módulo próprio (em vez de
 * inline em app.js) para poder ser testado isoladamente, sem precisar subir
 * o app inteiro nem fazer requisições HTTP reais.
 */
function requestLogger() {
  return (req, res, next) => {
    const startedAt = Date.now();
    res.on("finish", () => {
      console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - startedAt}ms)`);
    });
    next();
  };
}

module.exports = requestLogger;
