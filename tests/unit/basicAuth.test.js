"use strict";

const createBasicAuth = require("../../src/middlewares/basicAuth");

function mockRes() {
  const res = {};
  res.status = jest.fn(() => res);
  res.send = jest.fn(() => res);
  res.set = jest.fn(() => res);
  return res;
}

function authHeader(user, pass) {
  return `Basic ${Buffer.from(`${user}:${pass}`).toString("base64")}`;
}

describe("basicAuth", () => {
  const middleware = createBasicAuth({ user: "admin", pass: "segredo", skipPaths: ["/health"] });

  test("sem skipPaths informado (usa o padrão []), ainda exige credenciais normalmente", () => {
    const noSkipMiddleware = createBasicAuth({ user: "admin", pass: "segredo" });
    const req = { path: "/qualquer-rota", headers: { authorization: authHeader("admin", "segredo") } };
    const res = mockRes();
    const next = jest.fn();

    noSkipMiddleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  test("deixa passar sem checar credenciais quando o path está em skipPaths", () => {
    const req = { path: "/health", headers: {} };
    const res = mockRes();
    const next = jest.fn();

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  test("chama next() quando usuário e senha estão corretos", () => {
    const req = { path: "/admin.html", headers: { authorization: authHeader("admin", "segredo") } };
    const res = mockRes();
    const next = jest.fn();

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  test("responde 401 quando não há header authorization", () => {
    const req = { path: "/admin.html", headers: {} };
    const res = mockRes();
    const next = jest.fn();

    middleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.set).toHaveBeenCalledWith("WWW-Authenticate", expect.stringContaining("Basic"));
    expect(res.status).toHaveBeenCalledWith(401);
  });

  test("responde 401 quando o esquema é Basic mas não há token codificado", () => {
    const req = { path: "/admin.html", headers: { authorization: "Basic" } };
    const res = mockRes();
    const next = jest.fn();

    middleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });

  test("responde 401 quando o esquema não é Basic", () => {
    const req = { path: "/admin.html", headers: { authorization: "Bearer algum-token" } };
    const res = mockRes();
    const next = jest.fn();

    middleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });

  test("responde 401 quando usuário ou senha estão incorretos", () => {
    const req = { path: "/admin.html", headers: { authorization: authHeader("admin", "senha-errada") } };
    const res = mockRes();
    const next = jest.fn();

    middleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(401);
  });
});
