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

const config = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 3737,
  dbPath: process.env.DB_PATH || DEFAULT_DB_PATH,
  isTest: process.env.NODE_ENV === "test",
};

module.exports = config;
