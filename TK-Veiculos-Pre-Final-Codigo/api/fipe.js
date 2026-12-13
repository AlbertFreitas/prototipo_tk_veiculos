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
  const path =
    new URL(req.url || "/", "http://local").searchParams.get("path") || "";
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
