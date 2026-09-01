"use strict";

/**
 * Configuracao centralizada, lida de variaveis de ambiente (.env em dev).
 * Nenhum outro modulo deve ler process.env diretamente — tudo passa por aqui,
 * o que torna o comportamento do app explicito e facil de testar.
 */

const path = require("path");
// quiet: true — evita que o dotenv imprima dicas/avisos promocionais no
// console a cada start do servidor (comportamento de versões recentes do
// pacote); ver https://github.com/motdotla/dotenv.
require("dotenv").config({ quiet: true });

const DEFAULT_DB_PATH = path.join(__dirname, "..", "..", "data", "db.json");

/**
 * Monta o objeto de configuração a partir de um mapa de variáveis de
 * ambiente. Extraído como função pura (em vez de ler `process.env`
 * diretamente no corpo do módulo) para que os testes possam exercitar cada
 * combinação de variáveis sem precisar mexer no `process.env` global nem
 * recorrer a `jest.resetModules()`.
 */
function loadConfig(env = process.env) {
  return {
    nodeEnv: env.NODE_ENV || "development",
    port: Number(env.PORT) || 3737,
    dbPath: env.DB_PATH || DEFAULT_DB_PATH,
    isTest: env.NODE_ENV === "test",
  };
}

const config = loadConfig(process.env);
config.loadConfig = loadConfig;
config.DEFAULT_DB_PATH = DEFAULT_DB_PATH;

module.exports = config;
