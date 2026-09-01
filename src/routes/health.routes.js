"use strict";

const express = require("express");
const asyncHandler = require("../middlewares/asyncHandler");
const buildHealthController = require("../controllers/healthController");

function buildHealthRouter() {
  const router = express.Router();
  const controller = buildHealthController();

  router.get("/health", asyncHandler(controller.getHealth));

  return router;
}

module.exports = buildHealthRouter;
