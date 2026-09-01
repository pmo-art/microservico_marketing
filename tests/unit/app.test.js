"use strict";

const createApp = require("../../src/app");

describe("createApp", () => {
  test("lança erro quando chamado sem nenhum argumento", () => {
    expect(() => createApp()).toThrow("createApp requer { dbPath }");
  });

  test("lança erro quando chamado sem dbPath", () => {
    expect(() => createApp({})).toThrow("createApp requer { dbPath }");
  });
});
