"use strict";

/**
 * Zera a base do prototipo e recria um cenario de demonstracao:
 *  - 2 clientes (tenants): jaboatao e sao-luis
 *  - 4 novidades, reproduzindo o print da tela "Novidades do SPA":
 *      3 delas publicadas para TODOS os clientes (recurso de produto)
 *      1 delas publicada so para o cliente "sao-luis" (resultado local)
 *    -> isso ilustra na pratica o "só para um dos clientes" e o
 *       "em massa para dois ou mais clientes" pedidos no protótipo.
 *
 * Rodar com: npm run seed
 */

const config = require("../config");
const JsonDatabase = require("../repositories/JsonDatabase");
const NewsRepository = require("../repositories/NewsRepository");
const NewsService = require("../services/NewsService");

function run(dbPath = config.dbPath) {
  const db = new JsonDatabase(dbPath);
  db.reset();

  const repo = new NewsRepository(db);
  const service = new NewsService(repo);

  service.createClient({ id: "jaboatao", name: "PGM Jaboatão", subdomain: "jaboatao.spa.coreplan.com.br" });
  service.createClient({ id: "sao-luis", name: "PGM São Luís", subdomain: "saoluis.spa.coreplan.com.br" });

  const broadcastItems = [
    {
      category: "inteligencia_artificial",
      title: "IA passa a apoiar a triagem de expedientes",
      subtitle:
        "O SPA agora lê o conteúdo recebido, identifica o tipo de demanda e direciona automaticamente o expediente ao núcleo responsável.",
      description:
        "O modelo analisa o texto do expediente recebido e sugere o núcleo responsável e o tipo de demanda, reduzindo o tempo de triagem manual. A classificação pode ser revisada pelo usuário antes da confirmação.",
      publishedAt: "2026-08-27",
      target: { mode: "all" },
    },
    {
      category: "melhoria",
      title: "Assinatura automática reduz etapas na geração de documentos",
      subtitle:
        "Com o usuário autenticado, o SPA pode gerar e assinar documentos por carimbo dentro do próprio fluxo, tornando a operação mais simples e ágil.",
      description:
        "A assinatura por carimbo elimina a necessidade de exportar o documento para assinar em outra ferramenta e reimportar. Fica disponível para os fluxos que já usam autenticação do usuário.",
      publishedAt: "2026-08-26",
      target: { mode: "all" },
    },
    {
      category: "novo_fluxo",
      title: "Execução Fiscal ganha fluxo mais integrado e automatizado",
      subtitle:
        "O novo fluxo reúne distribuição, elaboração de peças, peticionamento e novas movimentações, com integração às comunicações do Tribunal.",
      description:
        "As movimentações recebidas do Tribunal são vinculadas automaticamente ao processo correspondente no SPA, reduzindo lançamento manual e risco de perda de prazo.",
      publishedAt: "2026-08-24",
      target: { mode: "all" },
    },
  ];

  for (const data of broadcastItems) {
    const item = service.createNewsItem(data);
    service.publishNewsItem(item.id);
  }

  // Exemplo de novidade so para UM cliente (resultado especifico da PGM Sao Luis)
  const singleClientItem = service.createNewsItem({
    category: "resultado",
    title: "Arrecadação avança 8,94% no primeiro semestre de 2026",
    subtitle: "O resultado reflete a evolução da gestão e do acompanhamento da arrecadação na PGM São Luís.",
    description:
      "O crescimento foi impulsionado pelo acompanhamento mais próximo das execuções fiscais e pelas novas rotinas de cobrança implantadas no primeiro trimestre.",
    publishedAt: "2026-08-25",
    target: { mode: "clients", clientIds: ["sao-luis"] },
  });
  service.publishNewsItem(singleClientItem.id);

  console.log("Seed concluído.");
  console.log(
    "Clientes:",
    service
      .listClients()
      .map((c) => c.id)
      .join(", ")
  );
  console.log("Novidades publicadas:", service.listNewsItemsAdmin().items.length);
  console.log("  -> jaboatao vê:", service.getVersionsForClient("jaboatao").length, "novidades (broadcast)");
  console.log(
    "  -> sao-luis vê:",
    service.getVersionsForClient("sao-luis").length,
    "novidades (broadcast + exclusiva)"
  );
}

if (require.main === module) {
  run();
}

module.exports = { run };
