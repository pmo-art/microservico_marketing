"use strict";

/** API consumida pelo frontend do SPA de cada cliente (tenant). */
function buildTenantController(newsService) {
  return {
    getVersions(req, res) {
      const clientId = req.params.clientId;
      res.json({ client: clientId, items: newsService.getVersionsForClient(clientId) });
    },

    getNotifications(req, res) {
      const clientId = req.params.clientId;
      res.json({ client: clientId, items: newsService.getNotificationsForClient(clientId) });
    },

    getUnreadCount(req, res) {
      const clientId = req.params.clientId;
      res.json({ client: clientId, unread: newsService.getUnreadCountForClient(clientId) });
    },

    markRead(req, res) {
      newsService.markNotificationRead(req.params.clientId, req.params.newsItemId);
      res.json({ ok: true });
    },

    markAllRead(req, res) {
      const marked = newsService.markAllNotificationsRead(req.params.clientId);
      res.json({ ok: true, marked });
    },
  };
}

module.exports = buildTenantController;
