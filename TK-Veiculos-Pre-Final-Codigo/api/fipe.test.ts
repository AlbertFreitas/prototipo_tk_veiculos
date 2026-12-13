import { afterEach, describe, it, expect, vi } from "vitest";
import handler, { validPath } from "./fipe.js";
afterEach(() => vi.unstubAllGlobals());
function response() {
  let body = "";
  return {
    statusCode: 0,
    headers: {} as Record<string, string>,
    setHeader(k: string, v: string) {
      this.headers[k] = v;
    },
    end(value: string) {
      body = value;
    },
    read: () => JSON.parse(body),
  };
}
describe("proxy FIPE", () => {
  it("restringe os caminhos ao provedor e recursos permitidos", () => {
    expect(validPath("cars/brands/25/models/7693/years/2020-5")).toBe(true);
    expect(validPath("https://evil.example")).toBe(false);
    expect(validPath("cars/brands/../../secret")).toBe(false);
    expect(validPath("cars/brands?token=bad")).toBe(false);
  });
  it("rejeita métodos mutáveis", async () => {
    const res = response();
    await handler({ method: "POST", url: "/?path=cars/brands" }, res);
    expect(res.statusCode).toBe(405);
  });
  it("retorna erro de limite em vez de um valor fictício", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 429 }),
    );
    const res = response();
    await handler({ method: "GET", url: "/?path=cars/brands/1/models" }, res);
    expect(res.statusCode).toBe(429);
    expect(res.read().error).toContain("Limite");
  });
  it("trata falha de rede sem devolver dados de demonstração", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    const res = response();
    await handler({ method: "GET", url: "/?path=cars/brands/2/models" }, res);
    expect(res.statusCode).toBe(503);
    expect(res.read().price).toBeUndefined();
  });
  it("cacheia respostas bem sucedidas e preserva a referência", async () => {
    const data = {
      price: "R$ 42.000,00",
      referenceMonth: "dezembro de 2026",
      codeFipe: "000000-0",
    };
    const fetch = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => data });
    vi.stubGlobal("fetch", fetch);
    const one = response(),
      two = response();
    const req = {
      method: "GET",
      url: "/?path=cars/brands/3/models/1/years/2020-5",
    };
    await handler(req, one);
    await handler(req, two);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(two.read()).toEqual(data);
  });
});
