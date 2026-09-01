"use strict";

const request = require("supertest");
const { buildTestApp } = require("../helpers/testDb");

describe("Basic Auth opcional (BASIC_AUTH_USER + BASIC_AUTH_PASS)", () => {
  let ctx;
  let originalUser;
  let originalPass;

  beforeEach(() => {
    originalUser = process.env.BASIC_AUTH_USER;
    originalPass = process.env.BASIC_AUTH_PASS;
    process.env.BASIC_AUTH_USER = "admin";
    process.env.BASIC_AUTH_PASS = "segredo";
    ctx = buildTestApp();
  });

  afterEach(() => {
    ctx.cleanup();
    process.env.BASIC_AUTH_USER = originalUser;
    process.env.BASIC_AUTH_PASS = originalPass;
  });

  test("bloqueia com 401 quando não há credenciais", async () => {
    const res = await request(ctx.app).get("/admin.html");
    expect(res.status).toBe(401);
  });

  test("libera com as credenciais corretas", async () => {
    const res = await request(ctx.app).get("/admin/clients").auth("admin", "segredo");
    expect(res.status).toBe(200);
  });

  test("/health continua acessível mesmo sem credenciais", async () => {
    const res = await request(ctx.app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});
