"use strict";

const request = require("supertest");
const { buildTestApp } = require("../helpers/testDb");

describe("Admin API — /admin/*", () => {
  let ctx;
  beforeEach(() => {
    ctx = buildTestApp();
  });
  afterEach(() => ctx.cleanup());

  test("POST /admin/clients cria um cliente", async () => {
    const res = await request(ctx.app)
      .post("/admin/clients")
      .send({ id: "jaboatao", name: "PGM Jaboatão", subdomain: "jaboatao.spa.coreplan.com.br" });

    expect(res.status).toBe(201);
    expect(res.body.id).toBe("jaboatao");
  });

  test("POST /admin/clients com id duplicado retorna 409", async () => {
    const payload = { id: "jaboatao", name: "PGM Jaboatão", subdomain: "x" };
    await request(ctx.app).post("/admin/clients").send(payload);
    const res = await request(ctx.app).post("/admin/clients").send(payload);
    expect(res.status).toBe(409);
  });

  test("POST /admin/clients com payload inválido retorna 400 com detalhes", async () => {
    const res = await request(ctx.app).post("/admin/clients").send({ id: "" });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Dados inválidos");
    expect(Array.isArray(res.body.details)).toBe(true);
  });

  test("fluxo completo: criar novidade -> publicar para 1 cliente -> aparece só para ele", async () => {
    await request(ctx.app).post("/admin/clients").send({ id: "jaboatao", name: "A", subdomain: "a" });
    await request(ctx.app).post("/admin/clients").send({ id: "sao-luis", name: "B", subdomain: "b" });

    const created = await request(ctx.app)
      .post("/admin/news")
      .send({
        category: "resultado",
        title: "Arrecadação avança",
        subtitle: "D",
        target: { mode: "clients", clientIds: ["sao-luis"] },
      });
    expect(created.status).toBe(201);
    expect(created.body.status).toBe("draft");

    const published = await request(ctx.app).post(`/admin/news/${created.body.id}/publish`);
    expect(published.status).toBe(200);
    expect(published.body.mode).toBe("single");
    expect(published.body.deliveredTo).toEqual(["sao-luis"]);

    const saoLuisVersions = await request(ctx.app).get("/clients/sao-luis/versions");
    expect(saoLuisVersions.body.items).toHaveLength(1);

    const jaboataoVersions = await request(ctx.app).get("/clients/jaboatao/versions");
    expect(jaboataoVersions.body.items).toHaveLength(0);
  });

  test("fluxo completo: publicar em massa para vários clientes", async () => {
    await request(ctx.app).post("/admin/clients").send({ id: "jaboatao", name: "A", subdomain: "a" });
    await request(ctx.app).post("/admin/clients").send({ id: "sao-luis", name: "B", subdomain: "b" });

    const created = await request(ctx.app)
      .post("/admin/news")
      .send({
        category: "melhoria",
        title: "Melhoria multi-cliente",
        subtitle: "D",
        target: { mode: "clients", clientIds: ["jaboatao", "sao-luis"] },
      });

    const published = await request(ctx.app).post(`/admin/news/${created.body.id}/publish`);
    expect(published.body.mode).toBe("bulk");
    expect(published.body.deliveredTo.sort()).toEqual(["jaboatao", "sao-luis"]);
  });

  test("POST /admin/news com categoria inválida retorna 400", async () => {
    const res = await request(ctx.app)
      .post("/admin/news")
      .send({ category: "invalida", title: "T", subtitle: "D", target: { mode: "all" } });
    expect(res.status).toBe(400);
  });

  test("POST /admin/news/:id/publish para novidade inexistente retorna 404", async () => {
    const res = await request(ctx.app).post("/admin/news/id-fake/publish");
    expect(res.status).toBe(404);
  });

  test("DELETE /admin/news/:id remove a novidade", async () => {
    const created = await request(ctx.app)
      .post("/admin/news")
      .send({ category: "melhoria", title: "T", subtitle: "D", target: { mode: "all" } });

    const del = await request(ctx.app).delete(`/admin/news/${created.body.id}`);
    expect(del.status).toBe(204);

    const get = await request(ctx.app).get(`/admin/news/${created.body.id}`);
    expect(get.status).toBe(404);
  });

  test("rota desconhecida retorna 404 com corpo JSON", async () => {
    const res = await request(ctx.app).get("/isso-nao-existe");
    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/não encontrada/);
  });

  test("GET /admin/clients lista os clientes cadastrados", async () => {
    await request(ctx.app).post("/admin/clients").send({ id: "jaboatao", name: "A", subdomain: "a" });
    const res = await request(ctx.app).get("/admin/clients");
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0].id).toBe("jaboatao");
  });

  test("GET /admin/news lista as novidades cadastradas (rascunho e publicadas)", async () => {
    await request(ctx.app)
      .post("/admin/news")
      .send({ category: "melhoria", title: "T", subtitle: "D", target: { mode: "all" } });
    const res = await request(ctx.app).get("/admin/news");
    expect(res.status).toBe(200);
    expect(res.body.items).toHaveLength(1);
    expect(res.body.categories).toBeDefined();
  });

  test("GET /admin/news/:id retorna a novidade quando ela existe", async () => {
    const created = await request(ctx.app)
      .post("/admin/news")
      .send({ category: "melhoria", title: "T", subtitle: "D", target: { mode: "all" } });
    const res = await request(ctx.app).get(`/admin/news/${created.body.id}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(created.body.id);
  });

  test("PUT /admin/news/:id atualiza campos da novidade", async () => {
    const created = await request(ctx.app)
      .post("/admin/news")
      .send({ category: "melhoria", title: "Original", subtitle: "D", target: { mode: "all" } });
    const res = await request(ctx.app).put(`/admin/news/${created.body.id}`).send({ title: "Atualizado" });
    expect(res.status).toBe(200);
    expect(res.body.title).toBe("Atualizado");
  });

  test("GET / serve a página inicial (não o 404 de API)", async () => {
    const res = await request(ctx.app).get("/");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/html/);
  });

  test("GET /admin (sem .html) redireciona para /admin.html em vez de dar 404", async () => {
    const res = await request(ctx.app).get("/admin");
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe("/admin.html");
  });
});
