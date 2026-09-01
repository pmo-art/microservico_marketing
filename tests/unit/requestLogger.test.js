"use strict";

const requestLogger = require("../../src/middlewares/requestLogger");

describe("requestLogger", () => {
  test("loga método, URL, status e duração quando a resposta termina", () => {
    const consoleLogSpy = jest.spyOn(console, "log").mockImplementation(() => {});

    const req = { method: "GET", originalUrl: "/admin/clients" };
    let finishCallback;
    const res = {
      statusCode: 200,
      on: jest.fn((event, cb) => {
        if (event === "finish") finishCallback = cb;
      }),
    };
    const next = jest.fn();

    requestLogger()(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.on).toHaveBeenCalledWith("finish", expect.any(Function));

    finishCallback();

    expect(consoleLogSpy).toHaveBeenCalledTimes(1);
    expect(consoleLogSpy.mock.calls[0][0]).toMatch(/^GET \/admin\/clients -> 200 \(\d+ms\)$/);

    consoleLogSpy.mockRestore();
  });
});
