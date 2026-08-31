"use strict";

const { NotFoundError } = require("../errors/AppError");

/** Deve ser o ultimo middleware registrado (depois de todas as rotas). */
function notFoundHandler(req, res, next) {
  next(new NotFoundError(`Rota não encontrada: ${req.method} ${req.originalUrl}`));
}

/**
 * Error handler central. Erros operacionais (AppError) viram uma resposta
 * JSON limpa com o statusCode certo; qualquer outro erro (bug, exception
 * inesperada) vira 500 e e logado com stack trace completo para depuracao,
 * sem vazar detalhes internos para quem chamou a API.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Erro do body-parser do Express quando o corpo da requisição (JSON) é
  // maior que o limite configurado em app.js — acontece, por exemplo, ao
  // colar uma imagem grande direto no editor de "Descrição". Sem este
  // tratamento específico ele caía no 500 genérico de "Erro interno do
  // servidor", que não explica o que realmente aconteceu.
  if (err.type === "entity.too.large" || err.status === 413) {
    return res.status(413).json({
      error:
        "O conteúdo enviado é grande demais (provavelmente uma imagem colada ou anexada na Descrição). " +
        "Tente usar uma imagem menor ou removê-la e inserir novamente pelo botão de imagem.",
    });
  }

  const statusCode = err.statusCode || 500;
  const isOperational = err.isOperational === true;

  if (!isOperational) {
    console.error("[unhandled error]", err);
  }

  res.status(statusCode).json({
    error: isOperational ? err.message : "Erro interno do servidor",
    ...(isOperational && err.details ? { details: err.details } : {}),
  });
}

module.exports = { notFoundHandler, errorHandler };
