"use strict";

/**
 * Zera a base do prototipo e recria um cenario de demonstracao:
 *  - lista real de clientes (tenants) da Coreplan, agrupados e ordenados
 *    como PGDF, PGE, PGM e demais (ver CLIENTS abaixo)
 *  - 4 novidades, reproduzindo o print da tela "Novidades do SPA":
 *      3 delas publicadas para TODOS os clientes (recurso de produto)
 *      1 delas publicada so para o cliente "sao-luis" (resultado local)
 *    -> isso ilustra na pratica o "só para alguns clientes" e o
 *       "para todos os clientes" pedidos no protótipo.
 *
 * Rodar com: npm run seed
 */

const config = require("../config");
const JsonDatabase = require("../repositories/JsonDatabase");
const NewsRepository = require("../repositories/NewsRepository");
const NewsService = require("../services/NewsService");

// Lista real de clientes, na ordem pedida: PGDF, depois PGEs, depois PGMs,
// depois os demais orgaos — mantendo essa ordem de cadastro para que a
// lista de checkboxes do admin.html (que reflete a ordem devolvida pela
// API) apareca exatamente assim, sem precisar reordenar nada no frontend.
// Os ids "jaboatao" e "sao-luis" foram mantidos (em vez de gerados a partir
// do nome completo) para nao quebrar a novidade de exemplo abaixo, que ja
// referencia especificamente o cliente "sao-luis".
const CLIENTS = [
  // PGDF
  { id: "pgdf", name: "PGDF" },
  // PGE
  { id: "pge-paraiba", name: "PGE Paraíba" },
  { id: "pge-mato-grosso-processo", name: "PGE Mato Grosso – Processo" },
  { id: "pge-espirito-santo", name: "PGE Espírito Santo" },
  { id: "pge-mato-grosso-divida-ativa", name: "PGE Mato Grosso – Dívida Ativa" },
  { id: "pge-maranhao", name: "PGE Maranhão" },
  { id: "pge-sergipe-precatorios", name: "PGE Sergipe – Precatórios" },
  { id: "pge-rio-grande-do-norte-processo", name: "PGE Rio Grande do Norte – Processo" },
  { id: "pge-rio-grande-do-norte-divida", name: "PGE Rio Grande do Norte – Dívida" },
  // PGM
  { id: "pgm-maceio", name: "PGM Maceió" },
  { id: "pgm-joao-pessoa", name: "PGM João Pessoa" },
  { id: "pgm-cuiaba", name: "PGM Cuiabá" },
  { id: "pgm-cariacica", name: "PGM Cariacica" },
  { id: "pgm-aracruz", name: "PGM Aracruz" },
  { id: "pgm-viana", name: "PGM Viana" },
  { id: "pgm-linhares", name: "PGM Linhares" },
  { id: "pgm-santo-antonio-de-jesus", name: "PGM Santo Antônio de Jesus" },
  { id: "pgm-teresina", name: "PGM Teresina" },
  { id: "pgm-lucas-do-rio-verde", name: "PGM Lucas do Rio Verde" },
  { id: "pgm-niteroi", name: "PGM Niterói" },
  { id: "sao-luis", name: "PGM São Luís" },
  { id: "pgm-santa-luzia", name: "PGM Santa Luzia" },
  { id: "pgm-curvelo", name: "PGM Curvelo" },
  { id: "jaboatao", name: "PGM Jaboatão dos Guararapes" },
  { id: "pgm-camaragibe", name: "PGM Camaragibe" },
  { id: "pgm-ilheus", name: "PGM Ilhéus" },
  { id: "pgm-juiz-de-fora", name: "PGM Juiz de Fora" },
  { id: "pgm-eusebio", name: "PGM Eusébio" },
  { id: "pgm-araruama", name: "PGM Araruama" },
  { id: "pgm-porto-velho", name: "PGM Porto Velho" },
  { id: "pgm-sao-jose-do-rio-preto", name: "PGM São José do Rio Preto" },
  { id: "pgm-amargosa", name: "PGM Amargosa" },
  { id: "pgm-tiangua", name: "PGM Tianguá" },
  { id: "pgm-vitoria", name: "PGM Vitória" },
  { id: "pgm-aquiraz", name: "PGM Aquiraz" },
  { id: "pgm-campos-dos-goytacazes", name: "PGM Campos dos Goytacazes" },
  { id: "pgm-cachoeiro-do-itapemirim", name: "PGM Cachoeiro do Itapemirim" },
  // Demais
  { id: "pbprev", name: "PBPREV" },
  { id: "cagepa", name: "CAGEPA" },
  { id: "uepb", name: "UEPB" },
  { id: "cni", name: "CNI" },
  { id: "seuma-tiangua", name: "SEUMA Tianguá" },
  { id: "ipam", name: "IPAM" },
];

function run(dbPath = config.dbPath) {
  const db = new JsonDatabase(dbPath);
  db.reset();

  const repo = new NewsRepository(db);
  const service = new NewsService(repo);

  for (const client of CLIENTS) {
    service.createClient({ ...client, subdomain: `${client.id}.spa.coreplan.com.br` });
  }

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

/* istanbul ignore if -- só roda quando `node src/lib/seed.js` (ou `npm run
   seed`) é o processo principal; sob testes, `run()` é sempre chamado
   diretamente pelo módulo de teste, então este branch nunca deve executar aqui. */
if (require.main === module) {
  run();
}

module.exports = { run };
