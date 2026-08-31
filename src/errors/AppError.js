"use strict";

/**
 * Erros de negocio tipados. `isOperational = true` sinaliza para o error
 * handler que e um erro esperado (deve virar uma resposta HTTP limpa),
 * em vez de um bug — que deve ser logado com stack trace completo.
 */
class AppError extends Error {
  constructor(message, statusCode = 500, details) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

class NotFoundError extends AppError {
  constructor(message = "Recurso não encontrado") {
    super(message, 404);
  }
}

class ValidationError extends AppError {
  constructor(message = "Dados inválidos", details) {
    super(message, 400, details);
  }
}

class ConflictError extends AppError {
  constructor(message = "Conflito com o estado atual do recurso") {
    super(message, 409);
  }
}

module.exports = { AppError, NotFoundError, ValidationError, ConflictError };
