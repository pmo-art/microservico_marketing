"use strict";

/**
 * API consumida pelo FRONTEND do SPA de cada cliente (tenant).
 *
 * Neste prototipo o cliente e identificado explicitamente por :clientId
 * na URL (ex: /clients/jaboatao/versions). Em producao, o mesmo efeito
 * pode ser obtido resolvendo o clientId a partir do subdominio da
 * requisicao (jaboatao.spa.coreplan.com.br -> "jaboatao") num middleware
 * antes destas rotas — ver README, secao "Evoluindo para subdominio".
 */

const express = require("express");
const store = require("../lib/store");

const router = express.Router();

function requireClient(req, res, next) {
  const client = store.getClient(req.params.clientId);
  if (!client) {
    return res.status(404).json({ error: `cliente '${req.params.clientId}' nao encontrado` });
  }
  req.client = client;
  next();
}

router.use("/:clientId", requireClient);

// Alimenta a tela "Novidades do SPA"
router.get("/:clientId/versions", (req, res) => {
  res.json({ client: req.client.id, items: store.getVersionsForClient(req.client.id) });
});

// Alimenta o dropdown do sino de notificacoes
router.get("/:clientId/notifications", (req, res) => {
  res.json({ client: req.client.id, items: store.getNotificationsForClient(req.client.id) });
});

router.get("/:clientId/notifications/unread-count", (req, res) => {
  res.json({ client: req.client.id, unread: store.unreadCountForClient(req.client.id) });
});

router.post("/:clientId/notifications/:newsItemId/read", (req, res) => {
  const ok = store.markRead(req.client.id, req.params.newsItemId);
  if (!ok) return res.status(404).json({ error: "notificacao nao encontrada para este cliente" });
  res.json({ ok: true });
});

router.post("/:clientId/notifications/read-all", (req, res) => {
  const count = store.markAllRead(req.client.id);
  res.json({ ok: true, marked: count });
});

module.exports = router;
