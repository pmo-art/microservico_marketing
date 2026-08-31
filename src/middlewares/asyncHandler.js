"use strict";

/**
 * Evita repetir try/catch em cada controller: qualquer rejeicao da Promise
 * retornada pelo handler async e encaminhada para o Express via next(err),
 * chegando no errorHandler central.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
