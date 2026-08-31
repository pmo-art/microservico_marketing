"use strict";

/**
 * Catálogo de categorias de novidade — fonte única da verdade para o
 * rótulo/cor/ícone exibidos na tela e para as chaves aceitas na validação.
 */
const CATEGORIES = {
  inteligencia_artificial: { label: "INTELIGÊNCIA ARTIFICIAL", color: "blue", icon: "sparkles" },
  melhoria: { label: "MELHORIA", color: "green", icon: "pen" },
  resultado: { label: "RESULTADO", color: "amber", icon: "chart" },
  novo_fluxo: { label: "NOVO FLUXO", color: "purple", icon: "scale" },
};

const CATEGORY_KEYS = Object.keys(CATEGORIES);

module.exports = { CATEGORIES, CATEGORY_KEYS };
