"use strict";

/**
 * API de conteudo (uso interno da Coreplan / time de produto) para
 * cadastrar novidades e decidir para quem elas vao:
 *   - 1 cliente especifico          -> target: { mode: "clients", clientIds: ["jaboatao"] }
 *   - varios clientes (em massa)    -> target: { mode: "clients", clientIds: ["jaboatao","sao-luis"] }
 *   - todos os clientes (broadcast) -> target: { mode: "all" }
 *
 * IMPORTANTE (prototipo): sem autenticacao/autorizacao. Antes de qualquer
 * uso alem de demonstracao, colocar atras de auth (ex: JWT de operador
 * interno) — ver README, secao "Do prototipo a producao".
 */

const express = require("express");
const store = require("../lib/store");

const router = express.Router();

// --- Clients -----------------------------------------------------------

router.get("/clients", (req, res) => {
  res.json({ items: store.listClients() });
});

router.post("/clients", (req, res) => {
  try {
    const client = store.createClient(req.body);
    res.status(201).json(client);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// --- News items (novidades) --------------------------------------------

router.get("/news", (req, res) => {
  res.json({ items: store.listNewsItemsAdmin(), categories: store.CATEGORIES });
});

router.get("/news/:id", (req, res) => {
  const item = store.getNewsItem(req.params.id);
  if (!item) return res.status(404).json({ error: "novidade nao encontrada" });
  res.json(item);
});

router.post("/news", (req, res) => {
  try {
    const item = store.createNewsItem(req.body);
    res.status(201).json(item);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.put("/news/:id", (req, res) => {
  try {
    const item = store.updateNewsItem(req.params.id, req.body);
    if (!item) return res.status(404).json({ error: "novidade nao encontrada" });
    res.json(item);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

router.delete("/news/:id", (req, res) => {
  const ok = store.deleteNewsItem(req.params.id);
  if (!ok) return res.status(404).json({ error: "novidade nao encontrada" });
  res.status(204).end();
});

// Publica (fan-out) para o(s) cliente(s) definidos em target.
router.post("/news/:id/publish", (req, res) => {
  try {
    const result = store.publishNewsItem(req.params.id);
    res.json({
      ok: true,
      item: result.item,
      deliveredTo: result.deliveredTo,
      mode: result.deliveredTo.length > 1 ? "bulk" : "single",
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
