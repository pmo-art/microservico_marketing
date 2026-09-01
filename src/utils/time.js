"use strict";

/**
 * Formata a distância entre `isoDate` e "agora" em texto curto (usado no
 * sino de notificações: "agora", "5 min", "3 h", "2 d"). `now` é injetável
 * (em vez de sempre `Date.now()`) para que os testes sejam determinísticos —
 * sem isso, testar as faixas de minutos/horas/dias exigiria mockar relógio
 * global ou esperar tempo real passar.
 */
function formatRelativeTime(isoDate, { now = Date.now() } = {}) {
  const diffMs = now - new Date(isoDate).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "agora";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.floor(hours / 24);
  return `${days} d`;
}

module.exports = { formatRelativeTime };
