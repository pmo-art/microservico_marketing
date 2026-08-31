"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const JsonDatabase = require("../../src/repositories/JsonDatabase");
const NewsRepository = require("../../src/repositories/NewsRepository");
const NewsService = require("../../src/services/NewsService");
const createApp = require("../../src/app");

/**
 * Cria um arquivo de banco temporário e isolado (um por chamada), para que
 * os testes nunca leiam/escrevam `data/db.json` nem interfiram uns com os
 * outros quando rodam em paralelo.
 */
function makeTempDbPath() {
  return path.join(os.tmpdir(), `spa-novidades-test-${crypto.randomUUID()}.json`);
}

/** Monta repository + service já apontando para um banco temporário limpo. */
function buildTestService() {
  const dbPath = makeTempDbPath();
  const db = new JsonDatabase(dbPath);
  db.reset();
  const repo = new NewsRepository(db);
  const service = new NewsService(repo);
  return {
    service,
    dbPath,
    cleanup: () => fs.rmSync(dbPath, { force: true }),
  };
}

/** Monta o app Express inteiro (para testes de integração via supertest). */
function buildTestApp() {
  const dbPath = makeTempDbPath();
  const app = createApp({ dbPath, silent: true });
  return {
    app,
    dbPath,
    cleanup: () => fs.rmSync(dbPath, { force: true }),
  };
}

module.exports = { makeTempDbPath, buildTestService, buildTestApp };
