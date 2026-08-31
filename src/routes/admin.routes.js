"use strict";

const express = require("express");
const asyncHandler = require("../middlewares/asyncHandler");
const buildAdminController = require("../controllers/adminController");

function buildAdminRouter(newsService) {
  const router = express.Router();
  const controller = buildAdminController(newsService);

  // /admin sozinho não é uma rota de API — manda quem for parar aqui de
  // volta para o painel de verdade, em vez de um JSON 404 confuso.
  router.get("/", (req, res) => res.redirect("/admin.html"));

  router.get("/clients", asyncHandler(controller.listClients));
  router.post("/clients", asyncHandler(controller.createClient));

  router.get("/news", asyncHandler(controller.listNews));
  router.get("/news/:id", asyncHandler(controller.getNews));
  router.post("/news", asyncHandler(controller.createNews));
  router.put("/news/:id", asyncHandler(controller.updateNews));
  router.delete("/news/:id", asyncHandler(controller.deleteNews));
  router.post("/news/:id/publish", asyncHandler(controller.publishNews));

  return router;
}

module.exports = buildAdminRouter;
