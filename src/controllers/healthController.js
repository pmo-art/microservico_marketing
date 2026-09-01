"use strict";

const { BUILD } = require("../version");

/**
 * Endpoint de diagnóstico, sempre aberto (nunca atrás de Basic Auth) para
 * checagens automáticas da hospedagem. Ver comentário em src/version.js:
 * `version` serve para confirmar que o servidor respondendo é o código da
 * última entrega, e não um processo antigo esquecido rodando na mesma porta.
 */
function buildHealthController() {
  return {
    getHealth(req, res) {
      res.json({
        ok: true,
        service: "spa-novidades-svc",
        uptime: process.uptime(),
        version: BUILD,
      });
    },
  };
}

module.exports = buildHealthController;
