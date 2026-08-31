"use strict";

/**
 * Camada de persistencia do prototipo.
 *
 * Prototipo = arquivo JSON local (data/db.json). Zero configuracao,
 * facil de inspecionar e resetar (basta rodar `npm run seed` de novo).
 * Para produção, trocar por Postgres/SQLite mantendo a mesma interface
 * (todas as funcoes abaixo sao a "fronteira" que o resto do app usa).
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const DB_PATH = path.join(__dirname, "..", "..", "data", "db.json");

function emptyDb() {
  return { clients: [], newsItems: [], clientNewsState: [] };
}

function readDb() {
  if (!fs.existsSync(DB_PATH)) {
    writeDb(emptyDb());
  }
  const raw = fs.readFileSync(DB_PATH, "utf-8");
  try {
    return JSON.parse(raw);
  } catch (err) {
    throw new Error(`db.json corrompido: ${err.message}`);
  }
}

function writeDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

function id() {
  return crypto.randomUUID();
}

// ---------------------------------------------------------------------------
// Clients (tenants)
// ---------------------------------------------------------------------------

function listClients() {
  return readDb().clients;
}

function getClient(clientId) {
  return readDb().clients.find((c) => c.id === clientId) || null;
}

function createClient({ id: clientId, name, subdomain }) {
  const db = readDb();
  if (db.clients.some((c) => c.id === clientId)) {
    throw new Error(`Cliente '${clientId}' ja existe`);
  }
  const client = { id: clientId, name, subdomain, createdAt: new Date().toISOString() };
  db.clients.push(client);
  writeDb(db);
  return client;
}

// ---------------------------------------------------------------------------
// News items (novidades) — o conteudo que alimenta a tela "Novidades do SPA"
// ---------------------------------------------------------------------------

const CATEGORIES = {
  inteligencia_artificial: { label: "INTELIGÊNCIA ARTIFICIAL", color: "blue", icon: "sparkles" },
  melhoria: { label: "MELHORIA", color: "green", icon: "pen" },
  resultado: { label: "RESULTADO", color: "amber", icon: "chart" },
  novo_fluxo: { label: "NOVO FLUXO", color: "purple", icon: "scale" },
};

function listNewsItemsAdmin() {
  return readDb().newsItems.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

function getNewsItem(newsItemId) {
  return readDb().newsItems.find((n) => n.id === newsItemId) || null;
}

/**
 * Cria uma novidade em rascunho. target define quem vai receber quando
 * for publicada:
 *   { mode: "all" }                        -> todos os clientes (broadcast)
 *   { mode: "clients", clientIds: ["x"] }   -> um unico cliente
 *   { mode: "clients", clientIds: ["x","y"] } -> varios clientes (em massa)
 */
function createNewsItem({ category, title, description, publishedAt, target }) {
  if (!CATEGORIES[category]) {
    throw new Error(`categoria invalida: ${category}. Use uma de: ${Object.keys(CATEGORIES).join(", ")}`);
  }
  if (!title || !description) {
    throw new Error("title e description sao obrigatorios");
  }
  validateTarget(target);

  const db = readDb();
  const item = {
    id: id(),
    category,
    title,
    description,
    publishedAt: publishedAt || new Date().toISOString().slice(0, 10),
    status: "draft",
    target,
    createdAt: new Date().toISOString(),
    publishedAtSystem: null,
  };
  db.newsItems.push(item);
  writeDb(db);
  return item;
}

function validateTarget(target) {
  if (!target || typeof target !== "object") throw new Error("target e obrigatorio");
  if (target.mode === "all") return;
  if (target.mode === "clients") {
    if (!Array.isArray(target.clientIds) || target.clientIds.length === 0) {
      throw new Error("target.clientIds deve ter pelo menos 1 cliente quando mode='clients'");
    }
    return;
  }
  throw new Error("target.mode deve ser 'all' ou 'clients'");
}

function updateNewsItem(newsItemId, patch) {
  const db = readDb();
  const item = db.newsItems.find((n) => n.id === newsItemId);
  if (!item) return null;
  if (patch.target) validateTarget(patch.target);
  Object.assign(item, patch);
  writeDb(db);
  return item;
}

function deleteNewsItem(newsItemId) {
  const db = readDb();
  const before = db.newsItems.length;
  db.newsItems = db.newsItems.filter((n) => n.id !== newsItemId);
  db.clientNewsState = db.clientNewsState.filter((s) => s.newsItemId !== newsItemId);
  writeDb(db);
  return db.newsItems.length < before;
}

/**
 * Publica a novidade: resolve a lista de clientes-alvo (1, N ou "todos")
 * e cria o registro de entrega (clientNewsState) para cada um, o que faz
 * a novidade aparecer na tela de Novidades e no sino daquele(s) cliente(s).
 *
 * Retorna a lista de clientIds que efetivamente receberam a novidade —
 * essa e a "prova" do fan-out single-client vs bulk/mass.
 */
function publishNewsItem(newsItemId) {
  const db = readDb();
  const item = db.newsItems.find((n) => n.id === newsItemId);
  if (!item) throw new Error("novidade nao encontrada");

  const allClientIds = db.clients.map((c) => c.id);
  const targetClientIds =
    item.target.mode === "all" ? allClientIds : item.target.clientIds.filter((cid) => allClientIds.includes(cid));

  if (targetClientIds.length === 0) {
    throw new Error("nenhum cliente valido no target (verifique se os clientIds existem)");
  }

  const now = new Date().toISOString();
  item.status = "published";
  item.publishedAtSystem = now;

  for (const clientId of targetClientIds) {
    const already = db.clientNewsState.find((s) => s.clientId === clientId && s.newsItemId === newsItemId);
    if (!already) {
      db.clientNewsState.push({ clientId, newsItemId, read: false, deliveredAt: now });
    }
  }

  writeDb(db);
  return { item, deliveredTo: targetClientIds };
}

// ---------------------------------------------------------------------------
// Client-facing views: feed da tela "Novidades do SPA" + sino de notificacoes
// ---------------------------------------------------------------------------

function getVersionsForClient(clientId) {
  const db = readDb();
  const deliveredIds = new Set(
    db.clientNewsState.filter((s) => s.clientId === clientId).map((s) => s.newsItemId)
  );
  return db.newsItems
    .filter((n) => n.status === "published" && deliveredIds.has(n.id))
    .sort((a, b) => (a.publishedAt < b.publishedAt ? 1 : -1))
    .map((n) => ({
      id: n.id,
      category: n.category,
      categoryLabel: CATEGORIES[n.category].label,
      color: CATEGORIES[n.category].color,
      icon: CATEGORIES[n.category].icon,
      title: n.title,
      description: n.description,
      publishedAt: n.publishedAt,
    }));
}

function getNotificationsForClient(clientId) {
  const db = readDb();
  const states = db.clientNewsState
    .filter((s) => s.clientId === clientId)
    .sort((a, b) => (a.deliveredAt < b.deliveredAt ? 1 : -1));

  return states.map((s) => {
    const item = db.newsItems.find((n) => n.id === s.newsItemId);
    return {
      id: item.id,
      title: `Novo no SPA: ${item.title}`.length > 90 ? item.title : item.title,
      category: item.category,
      categoryLabel: CATEGORIES[item.category].label,
      read: s.read,
      deliveredAt: s.deliveredAt,
      relativeTime: relativeTime(s.deliveredAt),
    };
  });
}

function relativeTime(isoDate) {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `${min} min`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.floor(hours / 24);
  return `${days} d`;
}

function unreadCountForClient(clientId) {
  return readDb().clientNewsState.filter((s) => s.clientId === clientId && !s.read).length;
}

function markRead(clientId, newsItemId) {
  const db = readDb();
  const state = db.clientNewsState.find((s) => s.clientId === clientId && s.newsItemId === newsItemId);
  if (!state) return false;
  state.read = true;
  writeDb(db);
  return true;
}

function markAllRead(clientId) {
  const db = readDb();
  let count = 0;
  for (const s of db.clientNewsState) {
    if (s.clientId === clientId && !s.read) {
      s.read = true;
      count++;
    }
  }
  writeDb(db);
  return count;
}

module.exports = {
  DB_PATH,
  CATEGORIES,
  readDb,
  writeDb,
  listClients,
  getClient,
  createClient,
  listNewsItemsAdmin,
  getNewsItem,
  createNewsItem,
  updateNewsItem,
  deleteNewsItem,
  publishNewsItem,
  getVersionsForClient,
  getNotificationsForClient,
  unreadCountForClient,
  markRead,
  markAllRead,
};
