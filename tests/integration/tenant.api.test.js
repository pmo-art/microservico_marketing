"use strict";

const request = require("supertest");
const { buildTestApp } = require("../helpers/testDb");

async function createClient(app, id) {
  return request(app)
    .post("/admin/clients")
    .send({ id, name: id, subdomain: `${id}.spa.coreplan.com.br` });
}

async function createAndPublish(app, target) {
  const created = await request(app)
    .post("/admin/news")
    .send({ category: "melhoria", title: "Título", subtitle: "Descrição", target });
  await request(app).post(`/admin/news/${created.body.id}/publish`);
  return created.body.id;
}

describe("Tenant API — /clients/:clientId/*", () => {
  let ctx;
  beforeEach(async () => {
    ctx = buildTestApp();
    await createClient(ctx.app, "jaboatao");
  });
  afterEach(() => ctx.cleanup());

  test("GET /clients/:id/versions para cliente inexistente retorna 404", async () => {
    const res = await request(ctx.app).get("/clients/fantasma/versions");
    expect(res.status).toBe(404);
  });

  test("GET /clients/:id/versions retorna lista vazia quando não há novidades", async () => {
    const res = await request(ctx.app).get("/clients/jaboatao/versions");
    expect(res.status).toBe(200);
    expect(res.body.items).toEqual([]);
  });

  test("notificação nova conta no unread-count e some depois de marcar como lida", async () => {
    const itemId = await createAndPublish(ctx.app, { mode: "clients", clientIds: ["jaboatao"] });

    const unreadBefore = await request(ctx.app).get("/clients/jaboatao/notifications/unread-count");
    expect(unreadBefore.body.unread).toBe(1);

    const markRead = await request(ctx.app).post(`/clients/jaboatao/notifications/${itemId}/read`);
    expect(markRead.status).toBe(200);

    const unreadAfter = await request(ctx.app).get("/clients/jaboatao/notifications/unread-count");
    expect(unreadAfter.body.unread).toBe(0);
  });

  test("marcar como lida uma notificação inexistente retorna 404", async () => {
    const res = await request(ctx.app).post("/clients/jaboatao/notifications/id-fake/read");
    expect(res.status).toBe(404);
  });

  test("POST /clients/:id/notifications/read-all zera o unread-count e informa quantas marcou", async () => {
    await createAndPublish(ctx.app, { mode: "clients", clientIds: ["jaboatao"] });
    await createAndPublish(ctx.app, { mode: "clients", clientIds: ["jaboatao"] });

    const res = await request(ctx.app).post("/clients/jaboatao/notifications/read-all");
    expect(res.body.marked).toBe(2);

    const unread = await request(ctx.app).get("/clients/jaboatao/notifications/unread-count");
    expect(unread.body.unread).toBe(0);
  });

  test("GET /clients/:id/notifications lista as notificações do cliente", async () => {
    const itemId = await createAndPublish(ctx.app, { mode: "clients", clientIds: ["jaboatao"] });

    const res = await request(ctx.app).get("/clients/jaboatao/notifications");
    expect(res.status).toBe(200);
    expect(res.body.client).toBe("jaboatao");
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].id).toBe(itemId);
    expect(res.body.items[0].read).toBe(false);
  });

  test("GET /health responde ok", async () => {
    const res = await request(ctx.app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });
});
