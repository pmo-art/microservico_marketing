"use strict";

const { z } = require("zod");
const { CATEGORY_KEYS } = require("../domain/categories");

/**
 * target decide o fan-out da novidade:
 *   { mode: "all" }                              -> todos os clientes
 *   { mode: "clients", clientIds: ["x"] }         -> 1 cliente
 *   { mode: "clients", clientIds: ["x","y",...] } -> vários clientes (em massa)
 */
const targetSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("all") }),
  z.object({
    mode: z.literal("clients"),
    clientIds: z.array(z.string().min(1)).min(1, "clientIds deve ter pelo menos 1 cliente"),
  }),
]);

const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "publishedAt deve estar no formato YYYY-MM-DD")
  .optional();

const newsItemCreateSchema = z.object({
  category: z.enum(CATEGORY_KEYS, {
    message: `category deve ser uma de: ${CATEGORY_KEYS.join(", ")}`,
  }),
  title: z.string().trim().min(1, "title é obrigatório").max(200),
  // "Subtítulo" na tela — o texto curto que aparece no card, logo abaixo do título.
  subtitle: z.string().trim().min(1, "subtitle é obrigatório").max(300),
  // "Descrição" na tela — texto adicional/mais longo, opcional. Vem como
  // HTML do editor de formatação do admin (negrito, listas, imagens em
  // base64 embutidas etc.), por isso o limite é bem maior que um texto puro.
  description: z.string().trim().max(20_000_000, "description excede o tamanho máximo permitido").default(""),
  publishedAt: dateStringSchema,
  target: targetSchema,
});

const newsItemUpdateSchema = newsItemCreateSchema.partial();

const clientCreateSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1)
    .regex(/^[a-z0-9-]+$/, "id deve conter apenas letras minúsculas, números e hífen (ex: sao-luis)"),
  name: z.string().trim().min(1, "name é obrigatório"),
  subdomain: z.string().trim().min(1, "subdomain é obrigatório"),
});

/**
 * Valida `input` contra `schema` e retorna os dados já normalizados
 * (defaults/coerções aplicadas pelo zod). Lança ValidationError — importado
 * de forma preguiçosa para evitar dependência circular com errors/AppError.
 */
function validate(schema, input) {
  const { ValidationError } = require("../errors/AppError");
  const result = schema.safeParse(input);
  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
    throw new ValidationError("Dados inválidos", details);
  }
  return result.data;
}

module.exports = {
  CATEGORY_KEYS,
  targetSchema,
  newsItemCreateSchema,
  newsItemUpdateSchema,
  clientCreateSchema,
  validate,
};
