"use strict";

const { NotFoundError, ValidationError, ConflictError } = require("../errors/AppError");
const { CATEGORIES } = require("../domain/categories");
const {
  newsItemCreateSchema,
  newsItemUpdateSchema,
  clientCreateSchema,
  validate,
} = require("../validation/schemas");

function relativeTime(isoDate) {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "agora";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.floor(hours / 24);
  return `${days} d`;
}

function toClientVersionView(newsItem) {
  const meta = CATEGORIES[newsItem.category];
  return {
    id: newsItem.id,
    category: newsItem.category,
    categoryLabel: meta.label,
    color: meta.color,
    icon: meta.icon,
    title: newsItem.title,
    subtitle: newsItem.subtitle,
    description: newsItem.description,
    publishedAt: newsItem.publishedAt,
  };
}

/**
 * Regras de negocio da feature de novidades: validacao de payload,
 * catalogo de categorias, resolucao de "para quem publicar" e as views
 * consumidas pelo frontend do SPA de cada cliente. O controller so chama
 * estes metodos; o repository so sabe ler/escrever registros.
 */
class NewsService {
  constructor(newsRepository) {
    this.repo = newsRepository;
  }

  // --- clients -------------------------------------------------------------

  listClients() {
    return this.repo.listClients();
  }

  createClient(payload) {
    const data = validate(clientCreateSchema, payload);
    if (this.repo.getClient(data.id)) {
      throw new ConflictError(`Cliente '${data.id}' já existe`);
    }
    return this.repo.createClient(data);
  }

  getClientOrThrow(clientId) {
    const client = this.repo.getClient(clientId);
    if (!client) throw new NotFoundError(`Cliente '${clientId}' não encontrado`);
    return client;
  }

  // --- news items (admin) ---------------------------------------------------

  listNewsItemsAdmin() {
    const items = [...this.repo.listNewsItems()].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    return { items, categories: CATEGORIES };
  }

  getNewsItemOrThrow(newsItemId) {
    const item = this.repo.getNewsItem(newsItemId);
    if (!item) throw new NotFoundError("Novidade não encontrada");
    return item;
  }

  createNewsItem(payload) {
    const data = validate(newsItemCreateSchema, payload);
    return this.repo.createNewsItem({
      ...data,
      publishedAt: data.publishedAt || new Date().toISOString().slice(0, 10),
    });
  }

  updateNewsItem(newsItemId, payload) {
    this.getNewsItemOrThrow(newsItemId);
    const patch = validate(newsItemUpdateSchema, payload);
    return this.repo.updateNewsItem(newsItemId, patch);
  }

  deleteNewsItem(newsItemId) {
    this.getNewsItemOrThrow(newsItemId);
    this.repo.deleteNewsItem(newsItemId);
  }

  /**
   * Publica a novidade: resolve o `target` para uma lista de clientIds
   * (1, N ou "todos os clientes atuais") e registra a entrega de cada um.
   * E aqui que o pedido original — "só para um cliente ou em massa para
   * vários" — vira comportamento de fato.
   */
  publishNewsItem(newsItemId) {
    const item = this.getNewsItemOrThrow(newsItemId);

    const allClientIds = this.repo.listClients().map((c) => c.id);
    const requestedIds = item.target.mode === "all" ? allClientIds : item.target.clientIds;
    const deliverTo = requestedIds.filter((id) => allClientIds.includes(id));

    if (deliverTo.length === 0) {
      throw new ValidationError(
        "Nenhum cliente válido no target da novidade (verifique se os clientIds existem)"
      );
    }

    const published = this.repo.publishWithDeliveries(newsItemId, deliverTo);
    return {
      item: published,
      deliveredTo: deliverTo,
      mode: deliverTo.length > 1 ? "bulk" : "single",
    };
  }

  // --- client-facing views ---------------------------------------------------

  getVersionsForClient(clientId) {
    this.getClientOrThrow(clientId);
    const deliveredIds = new Set(this.repo.listDeliveriesForClient(clientId).map((s) => s.newsItemId));
    return this.repo
      .listNewsItems()
      .filter((n) => n.status === "published" && deliveredIds.has(n.id))
      .sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1))
      .map(toClientVersionView);
  }

  getNotificationsForClient(clientId) {
    this.getClientOrThrow(clientId);
    const deliveries = [...this.repo.listDeliveriesForClient(clientId)].sort((a, b) =>
      a.deliveredAt < b.deliveredAt ? 1 : -1
    );

    return deliveries.map((delivery) => {
      const item = this.repo.getNewsItem(delivery.newsItemId);
      const meta = CATEGORIES[item.category];
      return {
        id: item.id,
        title: item.title,
        category: item.category,
        categoryLabel: meta.label,
        icon: meta.icon,
        read: delivery.read,
        deliveredAt: delivery.deliveredAt,
        relativeTime: relativeTime(delivery.deliveredAt),
      };
    });
  }

  getUnreadCountForClient(clientId) {
    this.getClientOrThrow(clientId);
    return this.repo.countUnreadForClient(clientId);
  }

  markNotificationRead(clientId, newsItemId) {
    this.getClientOrThrow(clientId);
    const ok = this.repo.markDeliveryRead(clientId, newsItemId);
    if (!ok) throw new NotFoundError("Notificação não encontrada para este cliente");
  }

  markAllNotificationsRead(clientId) {
    this.getClientOrThrow(clientId);
    return this.repo.markAllDeliveriesRead(clientId);
  }
}

module.exports = NewsService;
