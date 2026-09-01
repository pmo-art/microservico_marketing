"use strict";

const { buildTestService } = require("../helpers/testDb");

/**
 * Testes unitários da camada de repositório, direto (sem passar pelo
 * NewsService) — importante porque o service protege várias operações com
 * `getXOrThrow` antes de chamar o repository, o que deixa alguns caminhos
 * do repository (ex: "não encontrado") inalcançáveis pelos testes de
 * service/integração. Testar o repository isoladamente garante que ele
 * continue seguro mesmo se um novo chamador (fora do service) o usar
 * diretamente.
 */
describe("NewsRepository", () => {
  let ctx;
  beforeEach(() => {
    ctx = buildTestService();
  });
  afterEach(() => ctx.cleanup());

  function repo() {
    return ctx.service.repo;
  }

  test("getClient retorna null para cliente inexistente", () => {
    expect(repo().getClient("fantasma")).toBeNull();
  });

  test("getNewsItem retorna null para novidade inexistente", () => {
    expect(repo().getNewsItem("fantasma")).toBeNull();
  });

  test("updateNewsItem retorna null quando a novidade não existe", () => {
    expect(repo().updateNewsItem("fantasma", { title: "x" })).toBeNull();
  });

  test("deleteNewsItem retorna false quando a novidade não existe", () => {
    expect(repo().deleteNewsItem("fantasma")).toBe(false);
  });

  test("deleteNewsItem retorna true e remove o item quando ele existe", () => {
    const item = repo().createNewsItem({
      category: "melhoria",
      title: "T",
      subtitle: "D",
      description: "",
      target: { mode: "all" },
    });
    expect(repo().deleteNewsItem(item.id)).toBe(true);
    expect(repo().getNewsItem(item.id)).toBeNull();
  });

  test("deleteNewsItem também remove as entregas (clientNewsState) associadas à novidade", () => {
    repo().createClient({ id: "cliente-a", name: "A", subdomain: "a" });
    const item = repo().createNewsItem({
      category: "melhoria",
      title: "T",
      subtitle: "D",
      description: "",
      target: { mode: "clients", clientIds: ["cliente-a"] },
    });
    repo().publishWithDeliveries(item.id, ["cliente-a"]);
    expect(repo().listDeliveriesForClient("cliente-a")).toHaveLength(1);

    repo().deleteNewsItem(item.id);

    expect(repo().listDeliveriesForClient("cliente-a")).toHaveLength(0);
  });

  test("publishWithDeliveries retorna null quando a novidade não existe", () => {
    expect(repo().publishWithDeliveries("fantasma", ["cliente-a"])).toBeNull();
  });

  test("publishWithDeliveries não duplica entrega já existente para o mesmo cliente", () => {
    repo().createClient({ id: "cliente-a", name: "A", subdomain: "a" });
    const item = repo().createNewsItem({
      category: "melhoria",
      title: "T",
      subtitle: "D",
      description: "",
      target: { mode: "clients", clientIds: ["cliente-a"] },
    });

    repo().publishWithDeliveries(item.id, ["cliente-a"]);
    repo().publishWithDeliveries(item.id, ["cliente-a"]);

    expect(repo().listDeliveriesForClient("cliente-a")).toHaveLength(1);
  });

  test("markDeliveryRead retorna false quando não existe entrega para o cliente/novidade", () => {
    expect(repo().markDeliveryRead("cliente-a", "novidade-fake")).toBe(false);
  });

  test("markAllDeliveriesRead ignora entregas já lidas e conta só as que muda", () => {
    repo().createClient({ id: "cliente-a", name: "A", subdomain: "a" });
    const item1 = repo().createNewsItem({
      category: "melhoria",
      title: "T1",
      subtitle: "D",
      description: "",
      target: { mode: "clients", clientIds: ["cliente-a"] },
    });
    const item2 = repo().createNewsItem({
      category: "melhoria",
      title: "T2",
      subtitle: "D",
      description: "",
      target: { mode: "clients", clientIds: ["cliente-a"] },
    });
    repo().publishWithDeliveries(item1.id, ["cliente-a"]);
    repo().publishWithDeliveries(item2.id, ["cliente-a"]);

    repo().markDeliveryRead("cliente-a", item1.id);

    const marked = repo().markAllDeliveriesRead("cliente-a");
    expect(marked).toBe(1);
    expect(repo().countUnreadForClient("cliente-a")).toBe(0);
  });

  test("countUnreadForClient conta só as entregas não lidas do cliente informado", () => {
    repo().createClient({ id: "cliente-a", name: "A", subdomain: "a" });
    repo().createClient({ id: "cliente-b", name: "B", subdomain: "b" });
    const item = repo().createNewsItem({
      category: "melhoria",
      title: "T",
      subtitle: "D",
      description: "",
      target: { mode: "all" },
    });
    repo().publishWithDeliveries(item.id, ["cliente-a", "cliente-b"]);

    expect(repo().countUnreadForClient("cliente-a")).toBe(1);
  });
});
