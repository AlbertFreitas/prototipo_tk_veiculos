import { afterEach, describe, it, expect, vi } from "vitest";
import handler, { validPath } from "./fipe.js";
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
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
    vi.stubEnv("FIPE_PLACAFIPE_TOKEN", "");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status }));
    const res = response();
    await handler({ method: "GET", url: "/?plate=ABC1234" }, res);
    expect(res.statusCode).toBe(status);
    expect(res.read().error).toContain("Placa FIPE não consultado");
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(res.read().error).toContain("modelo");
  });
});

describe("segunda consulta pelo Placa FIPE", () => {
  const req = { method: "GET", url: "/?plate=abc-1d23" };
  const item = {
    marca: "AUDI",
    modelo: "Q3",
    ano_modelo: 2021,
    valor: "161366.00",
    codigo_fipe: "008225-2",
    combustivel: "FLEX",
    mes_referencia: "dezembro de 2026",
  };
  async function lookup(primary: number, data: object) {
    vi.stubEnv("FIPE_PLACAFIPE_TOKEN", "teste-secundario");
    const fetch = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: primary })
      .mockResolvedValueOnce({ ok: true, json: async () => data });
    vi.stubGlobal("fetch", fetch);
    const res = response();
    await handler(req, res);
    return { res, fetch };
  }
  it.each([404, 429, 503])(
    "consulta após %i e preserva as versões",
    async (status) => {
      const { res, fetch } = await lookup(status, {
        codigo: 1,
        placa: "ABC1D23",
        fipe: [item, { ...item, modelo: "Q3 Sport" }],
        informacoes_veiculo: { chassi: "privado" },
      });
      expect(fetch).toHaveBeenCalledTimes(2);
      expect(fetch.mock.calls[1][0]).toBe(
        "https://api.placafipe.com.br/getplacafipe",
      );
      expect(fetch.mock.calls[1][1].method).toBe("POST");
      expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({
        placa: "ABC1D23",
        token: "teste-secundario",
      });
      expect(res.read()).toHaveLength(2);
      expect(res.read()[0]).toMatchObject({
        provider: "Placa FIPE",
        model: "Q3",
        price: "R$\u00a0161.366,00",
        codeFipe: "008225-2",
        referenceMonth: "dezembro de 2026",
      });
      expect(JSON.stringify(res.read())).not.toMatch(
        /privado|teste-secundario/,
      );
    },
  );
  it("sinaliza combustível divergente", async () => {
    const { res } = await lookup(404, {
      codigo: 22,
      placa: "ABC1D23",
      fipe: [item],
    });
    expect(res.read()[0].fuelMismatch).toBe(true);
  });
  it.each([
    [312, 404],
    [4862, 429],
    [3974, 503],
    [9, 503],
  ])("trata código %i sem inventar valores", async (codigo, status) => {
    const { res } = await lookup(404, { codigo });
    expect(res.statusCode).toBe(status);
    expect(res.read().error).toContain("Placa FIPE:");
    expect(res.read().error).toContain("modelo");
  });
  it("descarta cotação de outra placa", async () => {
    const { res } = await lookup(404, {
      codigo: 1,
      placa: "AAA0000",
      fipe: [item],
    });
    expect(res.statusCode).toBe(503);
  });
  it("não consome outra consulta para uma placa inválida", async () => {
    const { fetch } = await lookup(400, {});
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
