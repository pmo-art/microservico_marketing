"use strict";

module.exports = {
  testEnvironment: "node",
  testMatch: ["**/tests/**/*.test.js"],
  verbose: true,
  clearMocks: true,
  // Cobertura sempre medida sobre TODO o código de produção em src/ — não
  // só sobre os arquivos que os testes efetivamente importam. Sem isto, um
  // arquivo novo esquecido sem nenhum teste simplesmente não apareceria no
  // relatório, em vez de derrubar o build.
  collectCoverageFrom: ["src/**/*.js"],
  coverageThreshold: {
    global: {
      statements: 100,
      branches: 100,
      functions: 100,
      lines: 100,
    },
  },
};
