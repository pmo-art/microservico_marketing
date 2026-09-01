"use strict";

const { formatRelativeTime } = require("../../src/utils/time");

describe("formatRelativeTime", () => {
  const base = new Date("2026-08-27T12:00:00.000Z").getTime();

  test("retorna 'agora' para menos de 1 minuto", () => {
    const isoDate = new Date(base - 30_000).toISOString();
    expect(formatRelativeTime(isoDate, { now: base })).toBe("agora");
  });

  test("retorna minutos quando entre 1 e 59 minutos", () => {
    const isoDate = new Date(base - 5 * 60_000).toISOString();
    expect(formatRelativeTime(isoDate, { now: base })).toBe("5 min");
  });

  test("retorna horas quando entre 1 e 23 horas", () => {
    const isoDate = new Date(base - 3 * 60 * 60_000).toISOString();
    expect(formatRelativeTime(isoDate, { now: base })).toBe("3 h");
  });

  test("retorna dias quando 24 horas ou mais", () => {
    const isoDate = new Date(base - 2 * 24 * 60 * 60_000).toISOString();
    expect(formatRelativeTime(isoDate, { now: base })).toBe("2 d");
  });

  test("usa Date.now() como padrão quando `now` não é informado", () => {
    const isoDate = new Date().toISOString();
    expect(formatRelativeTime(isoDate)).toBe("agora");
  });
});
