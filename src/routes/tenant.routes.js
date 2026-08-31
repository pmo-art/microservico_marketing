"use strict";

/**
 * Neste protótipo o cliente é identificado explicitamente na URL
 * (/clients/jaboatao/...). Para refletir jaboatao.spa.coreplan.com.br em
 * produção, adicione um middleware antes deste router que resolve
 * req.hostname.split(".")[0] e reescreve/injeta como :clientId — ver README.
 */
const express = require("express");
const asyncHandler = require("../middlewares/asyncHandler");
const buildTenantController = require("../controllers/tenantController");

function buildTenantRouter(newsService) {
  const router = express.Router();
  const controller = buildTenantController(newsService);

  router.get("/:clientId/versions", asyncHandler(controller.getVersions));
  router.get("/:clientId/notifications", asyncHandler(controller.getNotifications));
  router.get("/:clientId/notifications/unread-count", asyncHandler(controller.getUnreadCount));
  router.post("/:clientId/notifications/:newsItemId/read", asyncHandler(controller.markRead));
  router.post("/:clientId/notifications/read-all", asyncHandler(controller.markAllRead));

  return router;
}

module.exports = buildTenantRouter;
