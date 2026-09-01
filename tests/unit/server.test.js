"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const { start } = require("../../src/server");
const config = require("../../src/config");
const JsonDatabase = require("../../src/repositories/JsonDatabase");
const NewsRepository = require("../../src/repositories/NewsRepository");
const NewsService = require("../../src/services/NewsService");

function tempPath() {
  return path.join(os.tmpdir(), `spa-novidades-server-${crypto.randomUUID()}.json`);
}

/** Espera o servidor efetivamente entrar em modo de escuta antes de seguir. */
function startAndWaitListening(overrides) {
  return new Promise((resolve) => {
    const server = start(overrides);
    server.on("listening", () => resolve(server));
  });
}

function closeServer(server) {
  return new Promise((resolve) => server.close(resolve));
}

describe("server.start()", () => {
  const dbPaths = [];
  let consoleLogSpy;

  beforeEach(() => {
    consoleLogSpy = jest.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleLogSpy.mockRestore();
    for (const p of dbPaths.splice(0)) fs.rmSync(p, { force: true });
  });

  function newDbPath() {
    const p = tempPath();
    dbPaths.push(p);
    return p;
  }

  test("com base vazia e silent:true, popula via seed e não loga o resumo de start", async () => {
    const dbPath = newDbPath();
    const server = await startAndWaitListening({ dbPath, port: 0, silent: true });
    try {
      const db = new JsonDatabase(dbPath);
      expect(db.read().clients.length).toBeGreaterThan(0);

      // silent:true não suprime os console.log do próprio script de seed
      // (são de outro módulo, chamado sempre que a base está vazia) — o que
      // ele suprime é só o resumo de start (linhas "rodando em", "Versão do
      // código" etc), que é o que de fato pertence a esta função.
      const logs = consoleLogSpy.mock.calls.map((call) => call[0]);
      expect(logs.some((line) => String(line).includes("spa-novidades-svc rodando em"))).toBe(false);
    } finally {
      await closeServer(server);
    }
  });

  test("com base vazia e silent:false, popula via seed e loga o aviso + o resumo de start", async () => {
    const dbPath = newDbPath();
    const server = await startAndWaitListening({ dbPath, port: 0, silent: false });
    try {
      const logs = consoleLogSpy.mock.calls.map((call) => call[0]);
      expect(logs.some((line) => String(line).includes("Base de dados vazia"))).toBe(true);
      expect(logs.some((line) => String(line).includes("spa-novidades-svc rodando em"))).toBe(true);
      expect(logs.some((line) => String(line).includes("Versão do código"))).toBe(true);
    } finally {
      await closeServer(server);
    }
  });

  test("com base já populada, não roda o aviso de base vazia mas loga o resumo de start", async () => {
    const dbPath = newDbPath();
    const service = new NewsService(new NewsRepository(new JsonDatabase(dbPath)));
    service.createClient({ id: "jaboatao", name: "PGM Jaboatão", subdomain: "jaboatao.spa.coreplan.com.br" });

    const server = await startAndWaitListening({ dbPath, port: 0, silent: false });
    try {
      const logs = consoleLogSpy.mock.calls.map((call) => call[0]);
      expect(logs.some((line) => String(line).includes("Base de dados vazia"))).toBe(false);
      expect(logs.some((line) => String(line).includes("Clientes cadastrados: jaboatao"))).toBe(true);

      const db = new JsonDatabase(dbPath);
      expect(db.read().clients).toHaveLength(1);
    } finally {
      await closeServer(server);
    }
  });

  test("usa config.dbPath quando overrides.dbPath não é informado", async () => {
    const originalDbPath = config.dbPath;
    const dbPath = newDbPath();
    config.dbPath = dbPath;

    let server;
    try {
      server = await startAndWaitListening({ port: 0, silent: true });
      const db = new JsonDatabase(dbPath);
      expect(db.read().clients.length).toBeGreaterThan(0);
    } finally {
      config.dbPath = originalDbPath;
      if (server) await closeServer(server);
    }
  });

  test("funciona sem nenhum argumento, usando config.dbPath e config.port por padrão", async () => {
    const originalDbPath = config.dbPath;
    const originalPort = config.port;
    config.dbPath = newDbPath();
    config.port = 0;

    let server;
    try {
      server = await startAndWaitListening();
    } finally {
      config.dbPath = originalDbPath;
      config.port = originalPort;
      if (server) await closeServer(server);
    }
  });

  test("usa config.port quando overrides.port não é informado", async () => {
    // Sobrescreve config.port temporariamente para 0 (porta efêmera do SO)
    // só para não depender de a porta real (3737) estar livre no ambiente
    // onde os testes rodam — o que importa aqui é cobrir o ramo em que
    // `overrides.port` fica de fora e o valor vem de `config.port`.
    const originalPort = config.port;
    config.port = 0;

    let server;
    try {
      server = await startAndWaitListening({ dbPath: newDbPath(), silent: true });
    } finally {
      config.port = originalPort;
      if (server) await closeServer(server);
    }
  });
});
