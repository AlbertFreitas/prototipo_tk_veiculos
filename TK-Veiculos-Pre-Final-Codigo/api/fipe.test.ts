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

describe("FIPE por placa", () => {
  it("rejeita placa incompleta antes de consumir a cota", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const res = response();
    await handler({ method: "GET", url: "/?plate=ABC12" }, res);
    expect(res.statusCode).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });
  it.each(["abc-1234", "abc-1d23"])(
    "normaliza %s e preserva todas as versões sem dados de localização",
    async (input) => {
      const plate = input.replace("-", "").toUpperCase();
      const fipePrices = ["001001-1", "001002-2"].map((codeFipe) => ({
        codeFipe,
        model: "Modelo",
        price: "R$ 42.000,00",
      }));
      const fetch = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          plate,
          brand: "Marca",
          year: "2020",
          city: "Cidade",
          chassis: "123",
          fipePrices,
        }),
      });
      vi.stubGlobal("fetch", fetch);
      const res = response();
      await handler({ method: "GET", url: "/?plate=" + input }, res);
      expect(fetch.mock.calls[0][0]).toBe(
        "https://fipe.api.br/api/v2/plates/" + plate,
      );
      expect(res.read()).toEqual(
        fipePrices.map((item) => ({
          ...item,
          brand: "Marca",
          modelYear: 2020,
          fuel: "Combustível não informado",
          referenceMonth: "",
        })),
      );
      expect(res.headers["Cache-Control"]).toContain("no-store");
    },
  );
  it.each([404, 429])("informa erro %i sem simular preço", async (status) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status }));
    const res = response();
    await handler({ method: "GET", url: "/?plate=ABC1234" }, res);
    expect(res.statusCode).toBe(status);
    expect(res.read().error).toContain("modelo");
  });
});
