"use strict";

/**
 * Controllers sao "burros" de proposito: extraem dados do request, chamam
 * o service, e devolvem a resposta HTTP. Nenhuma regra de negocio mora aqui.
 */
function buildAdminController(newsService) {
  return {
    listClients(req, res) {
      res.json({ items: newsService.listClients() });
    },

    createClient(req, res) {
      const client = newsService.createClient(req.body);
      res.status(201).json(client);
    },

    listNews(req, res) {
      res.json(newsService.listNewsItemsAdmin());
    },

    getNews(req, res) {
      res.json(newsService.getNewsItemOrThrow(req.params.id));
    },

    createNews(req, res) {
      const item = newsService.createNewsItem(req.body);
      res.status(201).json(item);
    },

    updateNews(req, res) {
      res.json(newsService.updateNewsItem(req.params.id, req.body));
    },

    deleteNews(req, res) {
      newsService.deleteNewsItem(req.params.id);
      res.status(204).end();
    },

    publishNews(req, res) {
      const result = newsService.publishNewsItem(req.params.id);
      res.json({ ok: true, ...result });
    },
  };
}

module.exports = buildAdminController;
