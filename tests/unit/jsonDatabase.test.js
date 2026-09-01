"use strict";

const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");

const JsonDatabase = require("../../src/repositories/JsonDatabase");

function tempPath() {
  return path.join(os.tmpdir(), `spa-novidades-jsondb-${crypto.randomUUID()}.json`);
}

describe("JsonDatabase", () => {
  test("lança erro se instanciado sem filePath", () => {
    expect(() => new JsonDatabase()).toThrow("JsonDatabase requer um filePath");
  });

  test("read() cria o arquivo com o estado vazio quando ele ainda não existe", () => {
    const filePath = tempPath();
    expect(fs.existsSync(filePath)).toBe(false);

    const db = new JsonDatabase(filePath);
    const state = db.read();

    expect(fs.existsSync(filePath)).toBe(true);
    expect(state).toEqual({ clients: [], newsItems: [], clientNewsState: [] });

    fs.rmSync(filePath, { force: true });
  });

  test("write() cria os diretórios intermediários necessários", () => {
    const dir = path.join(os.tmpdir(), `spa-novidades-jsondb-dir-${crypto.randomUUID()}`);
    const filePath = path.join(dir, "nested", "db.json");
    const db = new JsonDatabase(filePath);

    db.write({ clients: [{ id: "x" }], newsItems: [], clientNewsState: [] });

    expect(fs.existsSync(filePath)).toBe(true);
    expect(JSON.parse(fs.readFileSync(filePath, "utf-8")).clients).toHaveLength(1);

    fs.rmSync(dir, { recursive: true, force: true });
  });

  test("reset() sobrescreve o arquivo com o estado vazio", () => {
    const filePath = tempPath();
    const db = new JsonDatabase(filePath);
    db.write({ clients: [{ id: "x" }], newsItems: [], clientNewsState: [] });

    db.reset();

    expect(db.read()).toEqual({ clients: [], newsItems: [], clientNewsState: [] });
    fs.rmSync(filePath, { force: true });
  });

  test("read() lança erro descritivo quando o arquivo contém JSON inválido", () => {
    const filePath = tempPath();
    fs.writeFileSync(filePath, "{ isso não é json válido", "utf-8");
    const db = new JsonDatabase(filePath);

    expect(() => db.read()).toThrow(/Base de dados corrompida/);

    fs.rmSync(filePath, { force: true });
  });
});
