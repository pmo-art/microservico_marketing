"use strict";

const crypto = require("crypto");

/**
 * Acesso a dados puro — sem regra de negocio, sem validacao de payload.
 * A camada de servico (src/services) e quem decide "o que e permitido";
 * aqui e so leitura/escrita da estrutura { clients, newsItems, clientNewsState }.
 */
class NewsRepository {
  constructor(db) {
    this.db = db;
  }

  // --- clients -----------------------------------------------------------

  listClients() {
    return this.db.read().clients;
  }

  getClient(clientId) {
    return this.db.read().clients.find((c) => c.id === clientId) || null;
  }

  createClient({ id, name, subdomain }) {
    const state = this.db.read();
    const client = { id, name, subdomain, createdAt: new Date().toISOString() };
    state.clients.push(client);
    this.db.write(state);
    return client;
  }

  // --- news items ----------------------------------------------------------

  listNewsItems() {
    return this.db.read().newsItems;
  }

  getNewsItem(newsItemId) {
    return this.db.read().newsItems.find((n) => n.id === newsItemId) || null;
  }

  createNewsItem(data) {
    const state = this.db.read();
    const item = {
      id: crypto.randomUUID(),
      status: "draft",
      createdAt: new Date().toISOString(),
      publishedAtSystem: null,
      ...data,
    };
    state.newsItems.push(item);
    this.db.write(state);
    return item;
  }

  updateNewsItem(newsItemId, patch) {
    const state = this.db.read();
    const item = state.newsItems.find((n) => n.id === newsItemId);
    if (!item) return null;
    Object.assign(item, patch);
    this.db.write(state);
    return item;
  }

  deleteNewsItem(newsItemId) {
    const state = this.db.read();
    const before = state.newsItems.length;
    state.newsItems = state.newsItems.filter((n) => n.id !== newsItemId);
    state.clientNewsState = state.clientNewsState.filter((s) => s.newsItemId !== newsItemId);
    this.db.write(state);
    return state.newsItems.length < before;
  }

  /**
   * Marca a novidade como publicada e registra a entrega para cada
   * clientId em `deliverTo`, tudo numa unica leitura/escrita — evita
   * deixar o item "published" sem as entregas correspondentes caso o
   * processo seja interrompido no meio (o mais perto de uma transacao
   * que um arquivo JSON permite).
   */
  publishWithDeliveries(newsItemId, deliverTo) {
    const state = this.db.read();
    const item = state.newsItems.find((n) => n.id === newsItemId);
    if (!item) return null;

    const now = new Date().toISOString();
    item.status = "published";
    item.publishedAtSystem = now;

    for (const clientId of deliverTo) {
      const exists = state.clientNewsState.some(
        (s) => s.clientId === clientId && s.newsItemId === newsItemId
      );
      if (!exists) {
        state.clientNewsState.push({ clientId, newsItemId, read: false, deliveredAt: now });
      }
    }

    this.db.write(state);
    return item;
  }

  // --- deliveries (clientNewsState) --------------------------------------

  listDeliveriesForClient(clientId) {
    return this.db.read().clientNewsState.filter((s) => s.clientId === clientId);
  }

  countUnreadForClient(clientId) {
    return this.db.read().clientNewsState.filter((s) => s.clientId === clientId && !s.read).length;
  }

  markDeliveryRead(clientId, newsItemId) {
    const state = this.db.read();
    const delivery = state.clientNewsState.find(
      (s) => s.clientId === clientId && s.newsItemId === newsItemId
    );
    if (!delivery) return false;
    delivery.read = true;
    this.db.write(state);
    return true;
  }

  markAllDeliveriesRead(clientId) {
    const state = this.db.read();
    let count = 0;
    for (const s of state.clientNewsState) {
      if (s.clientId === clientId && !s.read) {
        s.read = true;
        count++;
      }
    }
    this.db.write(state);
    return count;
  }
}

module.exports = NewsRepository;
