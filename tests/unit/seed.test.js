"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const { run: seed } = require("../../src/lib/seed");
const config = require("../../src/config");
const JsonDatabase = require("../../src/repositories/JsonDatabase");
const NewsRepository = require("../../src/repositories/NewsRepository");
const NewsService = require("../../src/services/NewsService");

function tempPath() {
  return path.join(os.tmpdir(), `spa-novidades-seed-${crypto.randomUUID()}.json`);
}

describe("seed", () => {
  test("popula a base com os 43 clientes reais e as 4 novidades de demonstração", () => {
    const dbPath = tempPath();
    const consoleLogSpy = jest.spyOn(console, "log").mockImplementation(() => {});

    seed(dbPath);

    const service = new NewsService(new NewsRepository(new JsonDatabase(dbPath)));
    const clients = service.listClients();

    expect(clients).toHaveLength(43);
    expect(clients[0].id).toBe("pgdf");
    expect(clients.map((c) => c.id)).toContain("sao-luis");

    const admin = service.listNewsItemsAdmin();
    expect(admin.items).toHaveLength(4);

    expect(service.getVersionsForClient("jaboatao")).toHaveLength(3);
    expect(service.getVersionsForClient("sao-luis")).toHaveLength(4);

    consoleLogSpy.mockRestore();
    fs.rmSync(dbPath, { force: true });
  });

  test("reseta a base antes de popular (não duplica ao rodar mais de uma vez)", () => {
    const dbPath = tempPath();
    jest.spyOn(console, "log").mockImplementation(() => {});

    seed(dbPath);
    seed(dbPath);

    const service = new NewsService(new NewsRepository(new JsonDatabase(dbPath)));
    expect(service.listClients()).toHaveLength(43);

    jest.restoreAllMocks();
    fs.rmSync(dbPath, { force: true });
  });

  test("sem dbPath informado, usa config.dbPath por padrão", () => {
    const dbPath = tempPath();
    const originalDbPath = config.dbPath;
    config.dbPath = dbPath;
    jest.spyOn(console, "log").mockImplementation(() => {});

    try {
      seed();
      const service = new NewsService(new NewsRepository(new JsonDatabase(dbPath)));
      expect(service.listClients()).toHaveLength(43);
    } finally {
      config.dbPath = originalDbPath;
      jest.restoreAllMocks();
      fs.rmSync(dbPath, { force: true });
    }
  });
});
