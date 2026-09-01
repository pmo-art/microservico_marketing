"use strict";

const { AppError, NotFoundError, ValidationError, ConflictError } = require("../../src/errors/AppError");

describe("AppError", () => {
  test("usa statusCode 500 por padrão e marca isOperational", () => {
    const err = new AppError("Algo deu errado");
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe("AppError");
    expect(err.statusCode).toBe(500);
    expect(err.isOperational).toBe(true);
    expect(err.details).toBeUndefined();
  });

  test("aceita statusCode e details customizados", () => {
    const err = new AppError("Falhou", 422, { campo: "x" });
    expect(err.statusCode).toBe(422);
    expect(err.details).toEqual({ campo: "x" });
  });
});

describe("NotFoundError", () => {
  test("usa mensagem e statusCode 404 padrão", () => {
    const err = new NotFoundError();
    expect(err.message).toBe("Recurso não encontrado");
    expect(err.statusCode).toBe(404);
    expect(err.name).toBe("NotFoundError");
  });

  test("aceita mensagem customizada", () => {
    const err = new NotFoundError("Cliente 'x' não encontrado");
    expect(err.message).toBe("Cliente 'x' não encontrado");
    expect(err.statusCode).toBe(404);
  });
});

describe("ValidationError", () => {
  test("usa mensagem e statusCode 400 padrão", () => {
    const err = new ValidationError();
    expect(err.message).toBe("Dados inválidos");
    expect(err.statusCode).toBe(400);
    expect(err.name).toBe("ValidationError");
  });

  test("aceita mensagem e details customizados", () => {
    const err = new ValidationError("Ops", [{ path: "title", message: "obrigatório" }]);
    expect(err.message).toBe("Ops");
    expect(err.details).toEqual([{ path: "title", message: "obrigatório" }]);
  });
});

describe("ConflictError", () => {
  test("usa mensagem e statusCode 409 padrão", () => {
    const err = new ConflictError();
    expect(err.message).toBe("Conflito com o estado atual do recurso");
    expect(err.statusCode).toBe(409);
    expect(err.name).toBe("ConflictError");
  });

  test("aceita mensagem customizada", () => {
    const err = new ConflictError("Cliente 'x' já existe");
    expect(err.message).toBe("Cliente 'x' já existe");
    expect(err.statusCode).toBe(409);
  });
});
