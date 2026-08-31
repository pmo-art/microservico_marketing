"use strict";

const fs = require("fs");
const path = require("path");

/**
 * Camada de persistencia mais baixa: le/escreve um unico arquivo JSON.
 *
 * E uma classe (nao um singleton de modulo) de proposito: cada instancia
 * aponta para o seu proprio arquivo, o que permite aos testes usarem um
 * arquivo temporario isolado por teste em vez de compartilhar (e sujar) o
 * `data/db.json` de desenvolvimento.
 *
 * Prototipo = arquivo local. Para producao, trocar por um client de
 * Postgres/SQLite mantendo a mesma interface (`read`/`write`) — nada fora
 * desta classe conhece o formato de armazenamento.
 */
class JsonDatabase {
  constructor(filePath) {
    if (!filePath) throw new Error("JsonDatabase requer um filePath");
    this.filePath = filePath;
  }

  emptyState() {
    return { clients: [], newsItems: [], clientNewsState: [] };
  }

  read() {
    if (!fs.existsSync(this.filePath)) {
      this.write(this.emptyState());
    }
    const raw = fs.readFileSync(this.filePath, "utf-8");
    try {
      return JSON.parse(raw);
    } catch (err) {
      throw new Error(`Base de dados corrompida em ${this.filePath}: ${err.message}`, { cause: err });
    }
  }

  write(state) {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(state, null, 2), "utf-8");
  }

  reset() {
    this.write(this.emptyState());
  }
}

module.exports = JsonDatabase;
