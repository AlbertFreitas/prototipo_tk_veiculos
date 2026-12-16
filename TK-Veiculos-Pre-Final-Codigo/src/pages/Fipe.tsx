import { useEffect, useRef, useState } from "react";
import {
  ChartNoAxesCombined,
  ChevronRight,
  Copy,
  ExternalLink,
  Info,
  RefreshCcw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useStore } from "../store";
import { money, parseBRL } from "../domain/logic";
import { PageHeading, Badge } from "../components/ui";
interface Option {
  code: string;
  name: string;
}
interface Result {
  provider?: "Placa & FIPE" | "Placa FIPE";
  fuelMismatch?: boolean;
  price: string;
  brand: string;
  model: string;
  modelYear: number;
  fuel: string;
  codeFipe: string;
  referenceMonth: string;
}
const PLATE_CACHE_KEY = "tk-fipe-plate-cache-v1";

function isResult(value: unknown): value is Result {
  if (!value || typeof value !== "object") return false;
  const result = value as Partial<Result>;
  return (
    typeof result.price === "string" &&
    typeof result.brand === "string" &&
    typeof result.model === "string" &&
    typeof result.modelYear === "number" &&
    typeof result.fuel === "string" &&
    typeof result.codeFipe === "string" &&
    typeof result.referenceMonth === "string" &&
    (result.provider === undefined ||
      result.provider === "Placa & FIPE" ||
      result.provider === "Placa FIPE")
  );
}

function readPlateCache(plate: string): Result[] | undefined {
  try {
    const stored = JSON.parse(
      localStorage.getItem(PLATE_CACHE_KEY) || "{}",
    ) as Record<string, { date?: string; results?: unknown }>;
    const entry = stored[plate];
    if (
      entry?.date === new Date().toLocaleDateString("pt-BR") &&
      Array.isArray(entry.results) &&
      entry.results.length > 0 &&
      entry.results.every(isResult)
    )
      return entry.results;
  } catch {
    return undefined;
  }
  return undefined;
}

function writePlateCache(plate: string, results: Result[]) {
  try {
    const stored = JSON.parse(
      localStorage.getItem(PLATE_CACHE_KEY) || "{}",
    ) as Record<string, { date?: string; results?: unknown }>;
    const today = new Date().toLocaleDateString("pt-BR");
    const current = Object.entries(stored).filter(
      ([, entry]) =>
        entry?.date === today &&
        Array.isArray(entry.results) &&
        entry.results.every(isResult),
    );
    const updated = Object.fromEntries([
      ...current.filter(([cachedPlate]) => cachedPlate !== plate).slice(-19),
      [plate, { date: today, results }],
    ]);
    localStorage.setItem(PLATE_CACHE_KEY, JSON.stringify(updated));
  } catch {
    return;
  }
}

async function fetchFipe<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch("/api/fipe?path=" + encodeURIComponent(path), {
    signal,
  });
  const data = await response
    .json()
    .catch(() => ({ error: "Resposta inválida do serviço de consulta." }));
  if (!response.ok)
    throw new Error(data.error || "Não foi possível completar a consulta.");
  return data;
}
export function Fipe() {
  const [byPlate, setByPlate] = useState(true);
  return (
    <FipeSearch
      key={String(byPlate)}
      byPlate={byPlate}
      switchMode={setByPlate}
    />
  );
}

function FipeSearch({
  byPlate,
  switchMode,
}: {
  byPlate: boolean;
  switchMode: (value: boolean) => void;
}) {
  const [plate, setPlate] = useState("");
  const [versions, setVersions] = useState<Result[]>([]);
  const plateInput = useRef<HTMLInputElement>(null);
  const recent = useRef(new Map<string, Result[]>());
  const validPlate = /^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(plate);
  const { state, notify } = useStore();
  const [brands, setBrands] = useState<Option[]>([]),
    [models, setModels] = useState<Option[]>([]),
    [years, setYears] = useState<Option[]>([]),
    [brand, setBrand] = useState(""),
    [model, setModel] = useState(""),
    [year, setYear] = useState(""),
    [result, setResult] = useState<Result | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(byPlate ? "" : "marcas"),
    [attempt, setAttempt] = useState(0),
    [price, setPrice] = useState(""),
    [stock, setStock] = useState("");
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    if (byPlate) return;
    const ac = new AbortController();
    setLoading("marcas");
    setError("");
    fetchFipe<Option[]>("cars/brands", ac.signal)
      .then(setBrands)
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      })
      .finally(() => {
        if (!ac.signal.aborted) setLoading("");
      });
    return () => ac.abort();
  }, [attempt, byPlate]);
  useEffect(() => {
    setModels([]);
    setModel("");
    setYears([]);
    setYear("");
    setResult(null);
    controller.current?.abort();
    if (!brand) return;
    const ac = new AbortController();
    setLoading("modelos");
    setError("");
    fetchFipe<Option[]>(`cars/brands/${brand}/models`, ac.signal)
      .then(setModels)
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      })
      .finally(() => {
        if (!ac.signal.aborted) setLoading("");
      });
    return () => ac.abort();
  }, [brand]);
  useEffect(() => {
    setYears([]);
    setYear("");
    setResult(null);
    controller.current?.abort();
    if (!brand || !model) return;
    const ac = new AbortController();
    setLoading("anos");
    setError("");
    fetchFipe<Option[]>(`cars/brands/${brand}/models/${model}/years`, ac.signal)
      .then(setYears)
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      })
      .finally(() => {
        if (!ac.signal.aborted) setLoading("");
      });
    return () => ac.abort();
  }, [brand, model]);
  useEffect(() => () => controller.current?.abort(), []);
  const resetPlate = (value: string) => {
    controller.current?.abort();
    setLoading("");
    setPlate(value.toUpperCase().replace(/[\s-]/g, ""));
    setResult(null);
    setVersions([]);
    setPrice("");
    setStock("");
    setError("");
  };
  const lookupPlate = async () => {
    if (!validPlate || loading) return;
    plateInput.current?.blur();
    const ac = new AbortController();
    controller.current = ac;
    setError("");
    setLoading("placa");
    try {
      const key = new Date().toLocaleDateString("pt-BR") + plate;
      let options = recent.current.get(key);
      if (!options) options = readPlateCache(plate);
      if (!options) {
        const response = await fetch("/api/fipe?plate=" + plate, {
          signal: ac.signal,
          cache: "no-store",
        });
        const data = await response.json();
        if (ac.signal.aborted) return;
        if (!response.ok) {
          setError(data.error || "Tente consultar por modelo.");
          return;
        }
        if (!Array.isArray(data) || !data.length) throw new Error();
        options = data;
        recent.current.set(key, options);
        writePlateCache(plate, options);
      }
      recent.current.set(key, options);
      setVersions(options);
      if (options.length === 1) setResult(options[0]);
    } catch {
      if (!ac.signal.aborted)
        setError("Falha na consulta. Verifique a conexão e tente novamente.");
    } finally {
      if (!ac.signal.aborted) setLoading("");
    }
  };
  const query = async () => {
    controller.current?.abort();
    const ac = new AbortController();
    controller.current = ac;
    setLoading("valor");
    setResult(null);
    setError("");
    try {
      const data = await fetchFipe<Result>(
        `cars/brands/${brand}/models/${model}/years/${year}`,
        ac.signal,
      );
      if (!data.codeFipe || !data.price || !data.referenceMonth)
        throw new Error(
          "O provedor retornou dados incompletos. Tente novamente.",
        );
      setResult(data);
    } catch (e) {
      if ((e as Error).name !== "AbortError") setError((e as Error).message);
    } finally {
      if (!ac.signal.aborted) setLoading("");
    }
  };
  const plateError = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (error && byPlate)
      plateError.current?.scrollIntoView({ block: "nearest" });
  }, [error, byPlate]);
  const resultPanel = useRef<HTMLElement>(null);
  useEffect(() => {
    if (byPlate && result && window.matchMedia("(max-width: 768px)").matches) {
      resultPanel.current?.scrollIntoView({ block: "nearest" });
    }
  }, [byPlate, result]);
  const provider = versions[0]?.provider || "FIPE API / Parallelum";
  const reference = result ? parseBRL(result.price) : 0,
    offer = Number(price),
    difference = offer - reference;
  return (
    <>
      <PageHeading
        eyebrow="AVALIAÇÃO DE VEÍCULOS"
        title="Consulte a referência FIPE"
        description="Uma referência real para apoiar a conversa e a avaliação de uma troca."
        action={<Badge tone="success">Consulta externa por API</Badge>}
      />
      <div className="fipe-layout">
        <section className="panel fipe-form">
          <div className="plate-tabs">
            <button
              className={byPlate ? "btn primary" : "btn"}
              aria-pressed={byPlate}
              onClick={() => switchMode(true)}
            >
              Por placa
            </button>
            <button
              className={byPlate ? "btn" : "btn primary"}
              aria-pressed={!byPlate}
              onClick={() => switchMode(false)}
            >
              Por modelo
            </button>
          </div>
          {byPlate ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void lookupPlate();
              }}
            >
              <label>
                Placa do veículo
                <input
                  className="plate-input"
                  ref={plateInput}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  enterKeyHint="search"
                  placeholder="ABC1D23"
                  value={plate}
                  onChange={(e) => resetPlate(e.target.value)}
                />
                <small>
                  {plate && !validPlate ? "Confira a placa. " : ""}Formato
                  antigo ABC1234 ou Mercosul ABC1D23
                </small>
              </label>
              {versions.length ? (
                <button
                  type="button"
                  className="btn full"
                  onClick={() => {
                    resetPlate("");
                    plateInput.current?.focus();
                  }}
                >
                  Nova consulta
                </button>
              ) : (
                <button
                  className="btn primary full"
                  disabled={!validPlate || !!loading}
                >
                  <Search size={18} />
                  {loading ? "Consultando…" : "Consultar FIPE"}
                </button>
              )}
              {versions.length > 1 && (
                <label className="plate-versions">
                  Confirme a versão
                  <select
                    value={result ? versions.indexOf(result) : ""}
                    onChange={(e) =>
                      setResult(versions[Number(e.target.value)])
                    }
                  >
                    <option value="" disabled>
                      Selecione a versão
                    </option>
                    {versions.map((v, i) => (
                      <option key={i} value={i}>
                        {v.model} · {v.modelYear} · {v.fuel} · {v.codeFipe} ·{" "}
                        {v.price}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {error && (
                <div ref={plateError} className="api-error plate-error">
                  <p role="alert">{error}</p>
                  <button
                    className="btn small"
                    type="button"
                    onClick={() => switchMode(false)}
                  >
                    Consultar por modelo
                  </button>
                </div>
              )}
            </form>
          ) : (
            <>
              {" "}
              <div className="panel-title">
                <div>
                  <h2>Encontre a versão exata</h2>
                  <p>Carros e utilitários</p>
                </div>
                <CarIcon />
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void query();
                }}
              >
                <label>
                  Marca
                  <select
                    aria-label="Marca FIPE"
                    required
                    value={brand}
                    disabled={!brands.length || loading === "marcas"}
                    onChange={(e) => {
                      setBrand(e.target.value);
                      setResult(null);
                    }}
                  >
                    <option value="">
                      {loading === "marcas"
                        ? "Carregando marcas…"
                        : "Selecione a marca"}
                    </option>
                    {brands.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Modelo e versão
                  <select
                    aria-label="Modelo FIPE"
                    required
                    disabled={!brand || loading === "modelos"}
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                  >
                    <option value="">
                      {loading === "modelos"
                        ? "Carregando modelos…"
                        : "Selecione o modelo"}
                    </option>
                    {models.map((m) => (
                      <option key={m.code} value={m.code}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Ano e combustível
                  <select
                    aria-label="Ano FIPE"
                    required
                    disabled={!model || loading === "anos"}
                    value={year}
                    onChange={(e) => {
                      controller.current?.abort();
                      setYear(e.target.value);
                      setResult(null);
                      setLoading("");
                    }}
                  >
                    <option value="">
                      {loading === "anos"
                        ? "Carregando anos…"
                        : "Selecione o ano"}
                    </option>
                    {years.map((y) => (
                      <option key={y.code} value={y.code}>
                        {y.name}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  className="btn primary full"
                  disabled={!year || !!loading}
                >
                  {loading === "valor" ? (
                    <RefreshCcw className="spin" size={18} />
                  ) : (
                    <Search size={18} />
                  )}{" "}
                  {loading === "valor"
                    ? "Consultando…"
                    : "Consultar valor FIPE"}
                </button>
              </form>
              {error && (
                <div className="api-error" role="alert">
                  <Info size={18} />
                  <p>{error}</p>
                  <button
                    className="btn small"
                    onClick={() => {
                      if (year) void query();
                      else {
                        setBrand("");
                        setModel("");
                        setAttempt((n) => n + 1);
                      }
                    }}
                  >
                    Tentar novamente
                  </button>
                </div>
              )}
            </>
          )}
          <div className="fipe-source">
            <ShieldCheck size={18} />
            <p>
              {versions.length || !byPlate ? "Fonte: " + provider + ". " : ""}
              {versions[0]?.fuelMismatch
                ? "O combustível diverge do cadastro. Confirme antes de usar o preço."
                : versions[0]?.provider
                  ? "Confira a versão sugerida antes de avaliar o veículo."
                  : "Serviço independente da Fundação FIPE. Consultas sujeitas a limite."}
            </p>
          </div>
        </section>
        <section
          aria-live="polite"
          className={`panel fipe-result ${result ? "has-result" : ""}`}
        >
          {!result ? (
            <div className="fipe-placeholder">
              <div>
                <ChartNoAxesCombined size={38} />
              </div>
              <h2>Qual é o valor de referência?</h2>
              <p>
                {byPlate
                  ? versions.length > 1
                    ? "Confirme a versão para ver o valor."
                    : "Digite ou cole a placa e toque em Consultar FIPE."
                  : "Selecione a marca, a versão e o ano."}
              </p>
              <span>Sem valores estimados ou simulados</span>
            </div>
          ) : (
            <>
              <div className="fipe-result-top">
                <span className="eyebrow">TABELA FIPE</span>
                <Badge tone="success">
                  {byPlate ? plate : result.referenceMonth}
                </Badge>
              </div>
              <h2>
                {result.brand} {result.model}
              </h2>
              <p>
                {result.modelYear === 32000 ? "Zero km" : result.modelYear} ·{" "}
                {result.fuel}
              </p>
              <strong ref={resultPanel} className="fipe-value">
                {result.price}
              </strong>
              <div className="fipe-details">
                <div>
                  <span>Código FIPE</span>
                  <b>{result.codeFipe}</b>
                </div>
                <div>
                  <span>Referência</span>
                  <b>{result.referenceMonth || "Mês não informado"}</b>
                </div>
              </div>
              <div className="compare-fipe">
                <h3>Compare com o preço de anúncio</h3>
                <label>
                  Usar valor de uma unidade
                  <select
                    aria-label="Veículo para comparar"
                    value={stock}
                    onChange={(e) => {
                      setStock(e.target.value);
                      const v = state.vehicles.find(
                        (v) => v.id === e.target.value,
                      );
                      setPrice(v ? String(v.price) : "");
                    }}
                  >
                    <option value="">Informar manualmente</option>
                    {state.vehicles
                      .filter((v) => v.status !== "Vendido")
                      .map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.brand} {v.model} {v.year} · {v.id}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  Preço informado (R$)
                  <input
                    aria-label="Preço para comparar"
                    type="number"
                    min="0"
                    max="10000000"
                    step="0.01"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                  />
                </label>
                {offer > 0 && reference > 0 && (
                  <div className="price-difference">
                    <b>
                      {Math.abs((difference / reference) * 100).toLocaleString(
                        "pt-BR",
                        { maximumFractionDigits: 1 },
                      )}
                      % {difference >= 0 ? "acima" : "abaixo"} da referência
                    </b>
                    <span>Diferença de {money(Math.abs(difference))}</span>
                  </div>
                )}
                <p className="small-text muted">
                  Compare apenas versões, anos e combustíveis equivalentes.
                  Conservação, região e condições da negociação podem alterar o
                  preço.
                </p>
              </div>
              <button
                className="btn"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      `${result.brand} ${result.model} · ${result.modelYear} · ${result.fuel}\nFIPE: ${result.price}\nCódigo: ${result.codeFipe}\nReferência: ${result.referenceMonth || "Mês não informado"}\nFonte: ${provider}${result.fuelMismatch ? " — combustível divergente, confirme antes de usar" : ""}`,
                    );
                    notify("Consulta copiada.");
                  } catch {
                    notify(
                      "Não foi possível copiar. Selecione as informações na tela.",
                    );
                  }
                }}
              >
                <Copy size={16} /> Copiar consulta
              </button>
            </>
          )}
        </section>
      </div>
      <p className="fipe-disclaimer">
        <Info size={16} /> A tabela é uma referência de preço médio, não uma
        proposta de compra ou garantia de valor.{" "}
        <a
          href={
            versions[0]?.provider === "Placa & FIPE"
              ? "https://placaefipe.com.br/docs"
              : versions[0]?.provider === "Placa FIPE"
                ? "https://doc.placafipe.com.br/api/getplacafipe.html"
                : "https://fipe.api.br/docs/comece-aqui"
          }
          target="_blank"
          rel="noreferrer"
        >
          Sobre o provedor <ExternalLink size={13} />
        </a>
      </p>
    </>
  );
}
function CarIcon() {
  return <ChartNoAxesCombined size={24} className="muted" />;
}
