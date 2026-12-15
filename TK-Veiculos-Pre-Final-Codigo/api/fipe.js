// Read-only FIPE proxy. Credentials never enter the browser bundle.
const API = "https://fipe.parallelum.com.br/api/v2/";
const cache = new Map();
export const validPath = (path) =>
  /^(cars|motorcycles|trucks)\/brands(?:\/\d+\/models(?:\/\d+\/years(?:\/\d{4,5}-[1-7])?)?)?$/.test(
    path,
  );
export default async function handler(req, res) {
  const respond = (status, body) => {
    res.statusCode = status;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.end(JSON.stringify(body));
  };
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return respond(405, { error: "Método não permitido." });
  }
  const params = new URL(req.url || "/", "http://local").searchParams;
  if (params.has("plate")) {
    res.setHeader("Cache-Control", "private, no-store");
    const plate = params.get("plate").toUpperCase().replace(/[\s-]/g, "");
    if (!/^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(plate))
      return respond(400, {
        error: "Confira a placa. Use ABC1234 ou ABC1D23.",
      });
    const primary = await parallelum(plate);
    const token = process.env.FIPE_PLACAFIPE_TOKEN?.trim();
    if (primary.status === 200 || primary.status === 400)
      return respond(primary.status, primary.body);

    const primaryMessage = "Parallelum: " + primary.body.error;
    if (!token)
      return respond(primary.status, {
        error:
          primaryMessage +
          " Placa FIPE não consultado: chave de API não configurada. Consulte por modelo.",
      });

    const secondary = await placaFipe(plate, token);
    if (secondary.status === 200) return respond(200, secondary.body);
    const status = secondary.status === 404 ? primary.status : secondary.status;
    return respond(status, {
      error:
        primaryMessage +
        " Placa FIPE: " +
        secondary.body.error +
        " Consulte por modelo.",
    });
  }
  const path = params.get("path") || "";
  if (!validPath(path))
    return respond(400, {
      error: "Consulta inválida. Selecione marca, modelo e ano.",
    });
  const hit = cache.get(path);
  if (hit && hit.expires > Date.now()) {
    res.setHeader("Cache-Control", "public, s-maxage=21600, max-age=300");
    return respond(200, hit.data);
  }
  try {
    const token = process.env.FIPE_SUBSCRIPTION_TOKEN;
    const upstream = await fetch(API + path, {
      headers: token ? { "X-Subscription-Token": token } : {},
      signal: AbortSignal.timeout(10000),
    });
    if (!upstream.ok)
      return respond(upstream.status === 429 ? 429 : 502, {
        error:
          upstream.status === 429
            ? "Limite de consultas atingido. Tente novamente mais tarde."
            : "O provedor FIPE está indisponível ou não encontrou esta combinação.",
      });
    const data = await upstream.json();
    if (cache.size >= 400) cache.delete(cache.keys().next().value);
    cache.set(path, { data, expires: Date.now() + 21600000 });
    res.setHeader("Cache-Control", "public, s-maxage=21600, max-age=300");
    return respond(200, data);
  } catch {
    return respond(503, {
      error:
        "Não foi possível consultar a FIPE agora. Verifique a conexão e tente novamente.",
    });
  }
}

function outcome(status, body) {
  return { status, body };
}

async function parallelum(plate) {
  const signal = AbortSignal.timeout(10000);
  try {
    const token = process.env.FIPE_SUBSCRIPTION_TOKEN;
    const response = await fetch("https://fipe.api.br/api/v2/plates/" + plate, {
      headers: token ? { "X-Subscription-Token": token } : {},
      signal,
    });
    if (!response.ok) {
      const messages = {
        400: "Placa inválida. Confira os caracteres.",
        404: "Placa não encontrada.",
        429: "Limite de placas atingido.",
      };
      if (messages[response.status])
        return outcome(response.status, { error: messages[response.status] });
      throw new Error();
    }
    const data = await response.json();
    if (
      data.plate !== plate ||
      !data.brand ||
      !/^\d{4}$/.test(data.year) ||
      !Array.isArray(data.fipePrices)
    )
      throw new Error();
    const results = data.fipePrices
      .filter(
        (item) =>
          item?.model &&
          item.codeFipe &&
          /^R\$\s*[\d.]+,\d{2}$/.test(item.price),
      )
      .map(({ model, codeFipe, price, referenceMonth }) => ({
        brand: data.brand,
        model,
        modelYear: Number(data.year),
        fuel: data.fuel || "Combustível não informado",
        codeFipe,
        price,
        referenceMonth: referenceMonth || data.referenceMonth || "",
      }));
    if (!results.length)
      return outcome(404, {
        error: "Sem cotação para esta placa.",
      });
    return outcome(200, results);
  } catch {
    if (signal.aborted)
      return outcome(503, { error: "Tempo de resposta esgotado." });
    return outcome(503, {
      error: "Serviço indisponível ou resposta inválida.",
    });
  }
}

async function placaFipe(plate, token) {
  try {
    const response = await fetch("https://api.placafipe.com.br/getplacafipe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ placa: plate, token }),
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    const data = await response.json();
    const code = Number(data.codigo);
    if (response.status === 429 || code === 4862)
      return outcome(429, {
        error: "Verifique a cota ou a chave de API.",
      });
    if ([167, 312, 499, 759].includes(code))
      return outcome(404, {
        error: "Sem cotação para esta placa.",
      });
    if (!response.ok || ![1, 22].includes(code) || !Array.isArray(data.fipe))
      throw new Error();
    const returnedPlate = data.placa || data.informacoes_veiculo?.placa;
    if (returnedPlate?.toUpperCase().replace(/[\s-]/g, "") !== plate)
      throw new Error();
    const results = [];
    for (const item of data.fipe) {
      if (
        !item?.modelo ||
        !item.marca ||
        !item.codigo_fipe ||
        !/^\d{4}$/.test(item.ano_modelo) ||
        !/^\d+(?:\.\d{1,2})?$/.test(item.valor) ||
        Number(item.valor) <= 0 ||
        (item.unidade_valor && item.unidade_valor !== "R$")
      )
        continue;
      results.push({
        provider: "Placa FIPE",
        brand: item.marca,
        model: item.modelo,
        modelYear: Number(item.ano_modelo),
        fuel: item.combustivel || "Combustível não informado",
        codeFipe: item.codigo_fipe,
        referenceMonth: item.mes_referencia || "",
        price: Number(item.valor).toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL",
        }),
        fuelMismatch: code === 22,
      });
    }
    if (!results.length) throw new Error();
    return outcome(200, results);
  } catch {
    return outcome(503, {
      error: "Serviço indisponível ou resposta inválida.",
    });
  }
}
