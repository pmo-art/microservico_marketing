"use strict";

const { buildTestService } = require("../helpers/testDb");
const { NotFoundError, ValidationError, ConflictError } = require("../../src/errors/AppError");

describe("NewsService — clients", () => {
  let ctx;
  beforeEach(() => {
    ctx = buildTestService();
  });
  afterEach(() => ctx.cleanup());

  test("cria um cliente válido", () => {
    const client = ctx.service.createClient({
      id: "jaboatao",
      name: "PGM Jaboatão",
      subdomain: "jaboatao.spa.coreplan.com.br",
    });
    expect(client.id).toBe("jaboatao");
    expect(ctx.service.listClients()).toHaveLength(1);
  });

  test("rejeita id de cliente com formato inválido", () => {
    expect(() => ctx.service.createClient({ id: "São Luís!", name: "x", subdomain: "y" })).toThrow(
      ValidationError
    );
  });

  test("rejeita cliente duplicado", () => {
    ctx.service.createClient({ id: "jaboatao", name: "PGM Jaboatão", subdomain: "x" });
    expect(() => ctx.service.createClient({ id: "jaboatao", name: "Outro", subdomain: "y" })).toThrow(
      ConflictError
    );
  });

  test("getClientOrThrow lança NotFoundError para cliente inexistente", () => {
    expect(() => ctx.service.getClientOrThrow("naoexiste")).toThrow(NotFoundError);
  });
});

describe("NewsService — criação de novidades", () => {
  let ctx;
  beforeEach(() => {
    ctx = buildTestService();
  });
  afterEach(() => ctx.cleanup());

  test("cria novidade válida em rascunho", () => {
    const item = ctx.service.createNewsItem({
      category: "melhoria",
      title: "Título",
      subtitle: "Descrição",
      target: { mode: "all" },
    });
    expect(item.status).toBe("draft");
    expect(item.id).toBeDefined();
  });

  test("rejeita categoria inválida", () => {
    expect(() =>
      ctx.service.createNewsItem({
        category: "categoria-fake",
        title: "T",
        subtitle: "D",
        target: { mode: "all" },
      })
    ).toThrow(ValidationError);
  });

  test("rejeita título vazio", () => {
    expect(() =>
      ctx.service.createNewsItem({
        category: "melhoria",
        title: "",
        subtitle: "D",
        target: { mode: "all" },
      })
    ).toThrow(ValidationError);
  });

  test("rejeita target 'clients' sem clientIds", () => {
    expect(() =>
      ctx.service.createNewsItem({
        category: "melhoria",
        title: "T",
        subtitle: "D",
        target: { mode: "clients", clientIds: [] },
      })
    ).toThrow(ValidationError);
  });
});

describe("NewsService — publicação (single / bulk / broadcast)", () => {
  let ctx;
  beforeEach(() => {
    ctx = buildTestService();
    ctx.service.createClient({ id: "jaboatao", name: "PGM Jaboatão", subdomain: "a" });
    ctx.service.createClient({ id: "sao-luis", name: "PGM São Luís", subdomain: "b" });
    ctx.service.createClient({ id: "outro", name: "Outro Cliente", subdomain: "c" });
  });
  afterEach(() => ctx.cleanup());

  test("publica para 1 único cliente", () => {
    const item = ctx.service.createNewsItem({
      category: "resultado",
      title: "Resultado local",
      subtitle: "D",
      target: { mode: "clients", clientIds: ["sao-luis"] },
    });
    const result = ctx.service.publishNewsItem(item.id);

    expect(result.mode).toBe("single");
    expect(result.deliveredTo).toEqual(["sao-luis"]);
    expect(ctx.service.getVersionsForClient("sao-luis")).toHaveLength(1);
    expect(ctx.service.getVersionsForClient("jaboatao")).toHaveLength(0);
  });

  test("publica em massa para vários clientes", () => {
    const item = ctx.service.createNewsItem({
      category: "melhoria",
      title: "Melhoria multi-cliente",
      subtitle: "D",
      target: { mode: "clients", clientIds: ["jaboatao", "sao-luis"] },
    });
    const result = ctx.service.publishNewsItem(item.id);

    expect(result.mode).toBe("bulk");
    expect(result.deliveredTo.sort()).toEqual(["jaboatao", "sao-luis"]);
    expect(ctx.service.getVersionsForClient("jaboatao")).toHaveLength(1);
    expect(ctx.service.getVersionsForClient("sao-luis")).toHaveLength(1);
    expect(ctx.service.getVersionsForClient("outro")).toHaveLength(0);
  });

  test("publica em broadcast (mode: all) para todos os clientes cadastrados", () => {
    const item = ctx.service.createNewsItem({
      category: "novo_fluxo",
      title: "Recurso de produto",
      subtitle: "D",
      target: { mode: "all" },
    });
    const result = ctx.service.publishNewsItem(item.id);

    expect(result.deliveredTo.sort()).toEqual(["jaboatao", "outro", "sao-luis"]);
    expect(ctx.service.getVersionsForClient("jaboatao")).toHaveLength(1);
    expect(ctx.service.getVersionsForClient("sao-luis")).toHaveLength(1);
    expect(ctx.service.getVersionsForClient("outro")).toHaveLength(1);
  });

  test("filtra clientIds que não existem mais e ainda publica para os válidos", () => {
    const item = ctx.service.createNewsItem({
      category: "melhoria",
      title: "T",
      subtitle: "D",
      target: { mode: "clients", clientIds: ["jaboatao", "cliente-fantasma"] },
    });
    const result = ctx.service.publishNewsItem(item.id);
    expect(result.deliveredTo).toEqual(["jaboatao"]);
  });

  test("lança erro se nenhum clientId do target existir", () => {
    const item = ctx.service.createNewsItem({
      category: "melhoria",
      title: "T",
      subtitle: "D",
      target: { mode: "clients", clientIds: ["fantasma-1", "fantasma-2"] },
    });
    expect(() => ctx.service.publishNewsItem(item.id)).toThrow(ValidationError);
  });

  test("publicar novidade inexistente lança NotFoundError", () => {
    expect(() => ctx.service.publishNewsItem("id-que-nao-existe")).toThrow(NotFoundError);
  });

  test("publicar novamente não duplica a entrega para o mesmo cliente", () => {
    const item = ctx.service.createNewsItem({
      category: "melhoria",
      title: "T",
      subtitle: "D",
      target: { mode: "clients", clientIds: ["jaboatao"] },
    });
    ctx.service.publishNewsItem(item.id);
    ctx.service.publishNewsItem(item.id); // publicar de novo (idempotência de entrega)
    expect(ctx.service.getVersionsForClient("jaboatao")).toHaveLength(1);
  });
});

describe("NewsService — listagem admin ordena por createdAt (mais recente primeiro)", () => {
  let ctx;
  beforeEach(() => {
    ctx = buildTestService();
  });
  afterEach(() => ctx.cleanup());

  test("mantém a ordem correta mesmo quando o item mais novo já está armazenado antes do mais antigo", () => {
    // Manipula o estado diretamente (em vez de criar via createNewsItem, que
    // sempre usa "agora" como createdAt) para controlar com precisão a
    // ordem de inserção x a ordem cronológica — é o único jeito de exercitar
    // os dois lados do comparador de ordenação de forma determinística.
    const state = ctx.service.repo.db.read();
    state.newsItems = [
      {
        id: "mais-novo",
        status: "draft",
        createdAt: "2026-08-27T10:00:00.000Z",
        publishedAtSystem: null,
        category: "melhoria",
        title: "Novo",
        subtitle: "D",
        description: "",
        target: { mode: "all" },
      },
      {
        id: "mais-antigo",
        status: "draft",
        createdAt: "2026-08-20T10:00:00.000Z",
        publishedAtSystem: null,
        category: "melhoria",
        title: "Antigo",
        subtitle: "D",
        description: "",
        target: { mode: "all" },
      },
    ];
    ctx.service.repo.db.write(state);

    const { items } = ctx.service.listNewsItemsAdmin();
    expect(items.map((i) => i.id)).toEqual(["mais-novo", "mais-antigo"]);
  });
});

describe("NewsService — notificações (sino) por cliente", () => {
  let ctx;
  let itemId;
  beforeEach(() => {
    ctx = buildTestService();
    ctx.service.createClient({ id: "jaboatao", name: "PGM Jaboatão", subdomain: "a" });
    const item = ctx.service.createNewsItem({
      category: "melhoria",
      title: "T",
      subtitle: "D",
      target: { mode: "all" },
    });
    itemId = item.id;
    ctx.service.publishNewsItem(itemId);
  });
  afterEach(() => ctx.cleanup());

  test("nova entrega começa não lida e conta no unread-count", () => {
    expect(ctx.service.getUnreadCountForClient("jaboatao")).toBe(1);
    const notifs = ctx.service.getNotificationsForClient("jaboatao");
    expect(notifs).toHaveLength(1);
    expect(notifs[0].read).toBe(false);
  });

  test("marcar uma notificação como lida reduz o unread-count", () => {
    ctx.service.markNotificationRead("jaboatao", itemId);
    expect(ctx.service.getUnreadCountForClient("jaboatao")).toBe(0);
  });

  test("marcar leitura de notificação inexistente lança NotFoundError", () => {
    expect(() => ctx.service.markNotificationRead("jaboatao", "id-fake")).toThrow(NotFoundError);
  });

  test("marcar todas como lidas zera o unread-count e retorna a contagem marcada", () => {
    const marked = ctx.service.markAllNotificationsRead("jaboatao");
    expect(marked).toBe(1);
    expect(ctx.service.getUnreadCountForClient("jaboatao")).toBe(0);
  });

  test("operações em cliente inexistente lançam NotFoundError", () => {
    expect(() => ctx.service.getVersionsForClient("fantasma")).toThrow(NotFoundError);
    expect(() => ctx.service.getNotificationsForClient("fantasma")).toThrow(NotFoundError);
    expect(() => ctx.service.getUnreadCountForClient("fantasma")).toThrow(NotFoundError);
  });

  test("com 2 notificações, mantém a mais recente primeiro quando ela já está na frente", () => {
    // Idem ao teste de ordenação da listagem admin: manipula o estado
    // diretamente para controlar deliveredAt sem depender de "agora" nem de
    // esperar tempo real passar entre duas publicações.
    const state = ctx.service.repo.db.read();
    state.clientNewsState = [
      { clientId: "jaboatao", newsItemId: itemId, read: false, deliveredAt: "2026-08-27T10:00:00.000Z" },
      { clientId: "jaboatao", newsItemId: itemId, read: false, deliveredAt: "2026-08-20T10:00:00.000Z" },
    ];
    ctx.service.repo.db.write(state);

    const notifs = ctx.service.getNotificationsForClient("jaboatao");
    expect(notifs.map((n) => n.deliveredAt)).toEqual(["2026-08-27T10:00:00.000Z", "2026-08-20T10:00:00.000Z"]);
  });

  test("com 2 notificações fora de ordem, reordena colocando a mais recente primeiro", () => {
    const state = ctx.service.repo.db.read();
    state.clientNewsState = [
      { clientId: "jaboatao", newsItemId: itemId, read: false, deliveredAt: "2026-08-20T10:00:00.000Z" },
      { clientId: "jaboatao", newsItemId: itemId, read: false, deliveredAt: "2026-08-27T10:00:00.000Z" },
    ];
    ctx.service.repo.db.write(state);

    const notifs = ctx.service.getNotificationsForClient("jaboatao");
    expect(notifs.map((n) => n.deliveredAt)).toEqual(["2026-08-27T10:00:00.000Z", "2026-08-20T10:00:00.000Z"]);
  });
});

describe("NewsService — atualização e exclusão", () => {
  let ctx;
  beforeEach(() => {
    ctx = buildTestService();
  });
  afterEach(() => ctx.cleanup());

  test("atualiza campos de uma novidade existente", () => {
    const item = ctx.service.createNewsItem({
      category: "melhoria",
      title: "Original",
      subtitle: "D",
      target: { mode: "all" },
    });
    const updated = ctx.service.updateNewsItem(item.id, { title: "Atualizado" });
    expect(updated.title).toBe("Atualizado");
  });

  test("atualizar novidade inexistente lança NotFoundError", () => {
    expect(() => ctx.service.updateNewsItem("fake-id", { title: "x" })).toThrow(NotFoundError);
  });

  test("exclui uma novidade existente", () => {
    const item = ctx.service.createNewsItem({
      category: "melhoria",
      title: "T",
      subtitle: "D",
      target: { mode: "all" },
    });
    ctx.service.deleteNewsItem(item.id);
    expect(() => ctx.service.getNewsItemOrThrow(item.id)).toThrow(NotFoundError);
  });
});
