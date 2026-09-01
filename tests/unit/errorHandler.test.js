"use strict";

const { notFoundHandler, errorHandler } = require("../../src/middlewares/errorHandler");
const { NotFoundError } = require("../../src/errors/AppError");

function mockRes() {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  res.set = jest.fn(() => res);
  return res;
}

describe("notFoundHandler", () => {
  test("encaminha um NotFoundError com o método e a URL da requisição", () => {
    const req = { method: "GET", originalUrl: "/rota-fake" };
    const next = jest.fn();

    notFoundHandler(req, {}, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(NotFoundError);
    expect(err.message).toBe("Rota não encontrada: GET /rota-fake");
  });
});

describe("errorHandler", () => {
  let consoleErrorSpy;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  test("responde 413 com mensagem amigável quando err.type é entity.too.large", () => {
    const res = mockRes();
    errorHandler({ type: "entity.too.large" }, {}, res, () => {});

    expect(res.status).toHaveBeenCalledWith(413);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.stringContaining("grande demais") })
    );
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  test("responde 413 também quando err.status é 413 (sem err.type)", () => {
    const res = mockRes();
    errorHandler({ status: 413 }, {}, res, () => {});

    expect(res.status).toHaveBeenCalledWith(413);
  });

  test("erro operacional (AppError) vira resposta JSON limpa, sem logar no console", () => {
    const res = mockRes();
    const err = new NotFoundError("Cliente não encontrado");

    errorHandler(err, {}, res, () => {});

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: "Cliente não encontrado" });
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  test("erro operacional com details inclui details na resposta", () => {
    const res = mockRes();
    const err = { isOperational: true, statusCode: 400, message: "Dados inválidos", details: [{ x: 1 }] };

    errorHandler(err, {}, res, () => {});

    expect(res.json).toHaveBeenCalledWith({ error: "Dados inválidos", details: [{ x: 1 }] });
  });

  test("erro não operacional vira 500 genérico e é logado no console", () => {
    const res = mockRes();
    const err = new Error("bug inesperado");

    errorHandler(err, {}, res, () => {});

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: "Erro interno do servidor" });
    expect(consoleErrorSpy).toHaveBeenCalledWith("[unhandled error]", err);
  });

  test("erro sem statusCode explícito usa 500 como padrão", () => {
    const res = mockRes();
    errorHandler({}, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(500);
  });
});
