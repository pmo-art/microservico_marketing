"use strict";

/**
 * Proteção opcional por senha simples (HTTP Basic Auth). Extraído em módulo
 * próprio para ser testável sem precisar setar/restaurar variáveis de
 * ambiente globais em cada teste — quem decide *se* isto entra em vigor
 * (checando BASIC_AUTH_USER/BASIC_AUTH_PASS) é o app.js; este módulo só
 * sabe validar credenciais contra o usuário/senha que recebeu.
 *
 * `skipPaths` deixa passar sem exigir credenciais (usado para o /health,
 * que precisa continuar respondendo mesmo com a senha configurada, para
 * checagens automáticas da hospedagem não caírem por causa dela).
 */
function createBasicAuth({ user, pass, skipPaths = [] }) {
  return (req, res, next) => {
    if (skipPaths.includes(req.path)) return next();

    const [scheme, encoded] = (req.headers.authorization || "").split(" ");
    if (scheme === "Basic" && encoded) {
      const [reqUser, reqPass] = Buffer.from(encoded, "base64").toString("utf-8").split(":");
      if (reqUser === user && reqPass === pass) return next();
    }

    res.set("WWW-Authenticate", 'Basic realm="SPA Novidades"');
    res.status(401).send("Autenticação necessária.");
  };
}

module.exports = createBasicAuth;
