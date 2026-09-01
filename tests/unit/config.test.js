"use strict";

const path = require("path");
const config = require("../../src/config");

describe("config", () => {
  test("exporta os valores padrão a partir do process.env atual (ambiente de teste)", () => {
    expect(config.nodeEnv).toBe("test");
    expect(config.isTest).toBe(true);
    expect(typeof config.port).toBe("number");
    expect(typeof config.dbPath).toBe("string");
  });

  describe("loadConfig(env)", () => {
    test("usa 'development' e a porta 3737 quando nada está definido", () => {
      const result = config.loadConfig({});
      expect(result.nodeEnv).toBe("development");
      expect(result.port).toBe(3737);
      expect(result.isTest).toBe(false);
      expect(result.dbPath).toBe(config.DEFAULT_DB_PATH);
    });

    test("usa NODE_ENV, PORT e DB_PATH do ambiente informado", () => {
      const result = config.loadConfig({
        NODE_ENV: "production",
        PORT: "8080",
        DB_PATH: "/tmp/custom-db.json",
      });
      expect(result.nodeEnv).toBe("production");
      expect(result.port).toBe(8080);
      expect(result.dbPath).toBe("/tmp/custom-db.json");
      expect(result.isTest).toBe(false);
    });

    test("marca isTest quando NODE_ENV é 'test'", () => {
      expect(config.loadConfig({ NODE_ENV: "test" }).isTest).toBe(true);
    });

    test("cai para a porta padrão quando PORT não é um número válido", () => {
      expect(config.loadConfig({ PORT: "não-é-numero" }).port).toBe(3737);
    });

    test("DEFAULT_DB_PATH aponta para data/db.json na raiz do projeto", () => {
      expect(config.DEFAULT_DB_PATH).toBe(path.join(__dirname, "..", "..", "data", "db.json"));
    });

    test("sem argumento, lê o process.env real (mesmo resultado do config já carregado)", () => {
      expect(config.loadConfig()).toEqual({
        nodeEnv: config.nodeEnv,
        port: config.port,
        dbPath: config.dbPath,
        isTest: config.isTest,
      });
    });
  });
});
