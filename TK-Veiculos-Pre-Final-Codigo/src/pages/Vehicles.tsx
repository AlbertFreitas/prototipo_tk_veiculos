import { SaleForm } from "../components/SaleForm";
import { reverseSale, settleOwner } from "../domain/sales";
import { useState } from "react";
import {
  CarFront,
  Plus,
  Download,
  Wallet,
  Clock3,
  BriefcaseBusiness,
  ArrowUpRight,
  Heart,
  Search,
  SlidersHorizontal,
  Check,
  ImagePlus,
  ExternalLink,
  Info,
  MessageCircle,
  CalendarDays,
} from "lucide-react";
import { useStore } from "../store";
import type { Vehicle, VehicleStatus, State } from "../domain/types";
import {
  money,
  safeImage,
  vehicleResult,
  vehicleExpenses,
  publicVehicles,
  activeVehicles,
  localDay,
} from "../domain/logic";
import { SELLERS_URL } from "../domain/seed";
import {
  PageHeading,
  SearchInput,
  Badge,
  Metric,
  Modal,
  Empty,
  exportCSV,
} from "../components/ui";
const STATUS: VehicleStatus[] = [
  "Disponível",
  "Em negociação",
  "Reservado",
  "Em preparação",
  "Vendido",
];
const tone = (s: string) =>
  s === "Disponível"
    ? "success"
    : s === "Vendido"
      ? "neutral"
      : s === "Em preparação"
        ? "neutral"
        : "warning";
const name = (v: Vehicle) => `${v.brand} ${v.model}`;
const day = (s: string) =>
  s ? new Date(s + "T12:00:00").toLocaleDateString("pt-BR") : "—";
const days = (v: Vehicle) =>
  Math.max(
    0,
    Math.floor((Date.now() - Date.parse(v.entered + "T12:00:00")) / 86400000),
  );
export function Stock() {
  const { state } = useStore();
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("Ativos"),
    [sort, setSort] = useState("recent"),
    [selected, setSelected] = useState(""),
    [editing, setEditing] = useState<Vehicle | "new" | null>(null);
  const list = state.vehicles
    .filter(
      (v) =>
        `${name(v)} ${v.id} ${v.plate}`
          .toLowerCase()
          .includes(query.toLowerCase()) &&
        (filter === "Todos" ||
          (filter === "Ativos" && v.status !== "Vendido") ||
          (filter === "Consignado" &&
            v.origin === "Consignado" &&
            v.status !== "Vendido") ||
          (filter === "Repasse" &&
            v.channel === "Repasse" &&
            v.status !== "Vendido") ||
          v.status === filter),
    )
    .sort((a, b) =>
      sort === "price"
        ? a.price - b.price
        : sort === "oldest"
          ? a.entered.localeCompare(b.entered)
          : b.entered.localeCompare(a.entered),
    );
  const v = state.vehicles.find((v) => v.id === selected);
  const active = activeVehicles(state);
  return (
    <>
      <PageHeading
        eyebrow="OPERAÇÃO"
        title="Estoque de veículos"
        description="Uma informação atualizada para o vendedor, o dono e a vitrine."
        action={
          <button className="btn primary" onClick={() => setEditing("new")}>
            <Plus size={18} /> Cadastrar veículo
          </button>
        }
      />
      <div className="stock-summary">
        <div>
          <b>{active.length}</b>
          <span>no estoque</span>
        </div>
        <div>
          <b>{active.filter((v) => v.status === "Disponível").length}</b>
          <span>disponíveis</span>
        </div>
        <div>
          <b>{active.filter((v) => v.origin === "Consignado").length}</b>
          <span>consignados</span>
        </div>
        <div>
          <b>{active.filter((v) => days(v) > 45).length}</b>
          <span>há mais de 45 dias</span>
        </div>
      </div>
      <div className="stock-tools">
        <SearchInput
          value={query}
          onChange={setQuery}
          placeholder="Buscar modelo, placa ou código"
        />
        <select
          aria-label="Ordenar estoque"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="recent">Mais recentes</option>
          <option value="oldest">Mais tempo em estoque</option>
          <option value="price">Menor preço</option>
        </select>
      </div>
      <div className="filter-line">
        <div className="tabs stock-tabs">
          {[
            "Ativos",
            "Disponível",
            "Consignado",
            "Repasse",
            "Em negociação",
            "Reservado",
            "Em preparação",
            "Vendido",
            "Todos",
          ].map((f) => (
            <button
              key={f}
              className={filter === f ? "selected" : ""}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
      <div className="results-label">
        <span>{list.length} veículos encontrados</span>
        <button
          className="text-btn"
          onClick={() =>
            exportCSV("tk-estoque.csv", [
              [
                "Código",
                "Marca",
                "Modelo",
                "Ano",
                "Origem",
                "Canal",
                "Situação",
                "Preço",
              ],
              ...list.map((v) => [
                v.id,
                v.brand,
                v.model,
                v.year,
                v.origin,
                v.channel,
                v.status,
                v.status === "Vendido" ? v.soldPrice : v.price,
              ]),
            ])
          }
        >
          <Download size={16} /> Exportar
        </button>
      </div>
      <section className="panel stock-list">
        <div className="stock-table-head">
          <span>Veículo</span>
          <span>Modalidade</span>
          <span>Situação</span>
          <span>Preço</span>
          <span>Estoque</span>
        </div>
        {list.map((v) => (
          <button
            className="stock-row"
            key={v.id}
            onClick={() => setSelected(v.id)}
          >
            <div className="stock-car">
              <img src={safeImage(v)} alt={name(v)} />
              <span>
                <b>{name(v)}</b>
                <small>
                  {v.version} · {v.year}
                </small>
                <small>
                  {v.id} · {v.km.toLocaleString("pt-BR")} km
                </small>
              </span>
            </div>
            <div className="stock-kind">
              <Badge>{v.origin}</Badge>
              {v.channel === "Repasse" && <Badge tone="warning">Repasse</Badge>}
            </div>
            <div className="stock-status">
              <Badge tone={tone(v.status)}>{v.status}</Badge>
              {!v.published && v.status !== "Vendido" && (
                <small>Fora da vitrine</small>
              )}
            </div>
            <strong>
              {money(v.status === "Vendido" ? v.soldPrice : v.price)}
            </strong>
            <span className={days(v) > 45 ? "stock-age old" : "stock-age"}>
              {v.status === "Vendido" ? day(v.soldDate) : `${days(v)} dias`}
              <ArrowUpRight size={17} />
            </span>
          </button>
        ))}
        {!list.length && (
          <Empty
            title="Nenhum veículo encontrado"
            description="Altere a busca ou os filtros."
          />
        )}
      </section>
      {v && (
        <VehicleModal
          vehicle={v}
          onClose={() => setSelected("")}
          onEdit={() => {
            setEditing(v);
            setSelected("");
          }}
        />
      )}
      {editing && (
        <EditVehicle
          vehicle={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
async function compress(file: File) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 10 * 1024 * 1024
  )
    throw new Error("Use JPG, PNG ou WebP com até 10 MB por foto.");
  const image = await createImageBitmap(file),
    scale = Math.min(1, 1200 / Math.max(image.width, image.height)),
    canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.75);
}
function EditVehicle({
  vehicle: v,
  onClose,
}: {
  vehicle?: Vehicle;
  onClose: () => void;
}) {
  const { state, update, notify } = useStore();
  const [origin, setOrigin] = useState(v?.origin || "Próprio"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <Modal
      title={v ? "Editar veículo" : "Cadastrar veículo"}
      onClose={onClose}
      wide
    >
      <p className="muted">
        {v
          ? `${v.id} · Atualize os dados desta unidade.`
          : "O novo cadastro começa em preparação. Publique quando estiver pronto."}
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            files = f
              .getAll("photos")
              .filter((f): f is File => f instanceof File && f.size > 0);
          setBusy(true);
          try {
            if (files.length > 3) throw new Error("Escolha no máximo 3 fotos.");
            const photos = files.length
              ? await Promise.all(files.map(compress))
              : undefined;
            const brand = String(f.get("brand")).trim(),
              model = String(f.get("model")).trim();
            if (!brand || !model) throw new Error("Preencha marca e modelo.");
            update((s) => {
              const id =
                v?.id ||
                "TK-" +
                  String(
                    Math.max(
                      0,
                      ...s.vehicles.map(
                        (v) => Number(v.id.replace("TK-", "")) || 0,
                      ),
                    ) + 1,
                  ).padStart(3, "0");
              if (v && state.vehicles.find((car) => car.id === id) !== v)
                throw new Error(
                  "O estoque foi atualizado. Reabra o cadastro antes de editar.",
                );
              const base: Vehicle = v
                ? { ...v }
                : {
                    id,
                    brand: "",
                    model: "",
                    version: "",
                    year: 2020,
                    km: 0,
                    price: 0,
                    cost: 0,
                    origin: "Próprio",
                    channel: "Varejo",
                    status: "Em preparação",
                    entered: localDay(),
                    image: "assets/vehicle-placeholder.svg",
                    photos: [],
                    color: "",
                    plate: id,
                    transmission: "Manual",
                    fuel: "Flex",
                    owner: "",
                    ownerValue: 0,
                    ownerPaid: false,
                    soldPrice: 0,
                    soldDate: "",
                    published: true,
                    description: "",
                    notes: "",
                    history: [],
                  };
              Object.assign(base, {
                brand,
                model,
                version: String(f.get("version")).trim(),
                year: Number(f.get("year")),
                km: Number(f.get("km")),
                price: Number(f.get("price")),
                origin,
                channel: f.get("channel"),
                entered: f.get("entered"),
                plate: String(f.get("plate")).trim() || id,
                color: String(f.get("color")).trim(),
                transmission: f.get("transmission"),
                fuel: f.get("fuel"),
                cost: origin === "Próprio" ? Number(f.get("cost")) : 0,
                owner:
                  origin === "Consignado" ? String(f.get("owner")).trim() : "",
                ownerValue:
                  origin === "Consignado" ? Number(f.get("ownerValue")) : 0,
                description: String(f.get("description")).trim(),
                notes: String(f.get("notes")).trim(),
                published: f.get("published") === "on",
              });
              if (origin === "Consignado" && !base.owner)
                throw new Error("Informe o proprietário.");
              if (
                v?.ownerPaid &&
                (base.origin !== v.origin ||
                  base.owner !== v.owner ||
                  base.ownerValue !== v.ownerValue)
              )
                throw new Error(
                  "O proprietário, a origem e o valor estão vinculados ao acerto já pago.",
                );
              if (photos) base.photos = photos;
              base.history = [
                {
                  date: new Date().toISOString(),
                  text: v
                    ? "Cadastro atualizado."
                    : "Cadastro incluído em preparação.",
                },
                ...base.history,
              ];
              if (v)
                s.vehicles = s.vehicles.map((x) => (x.id === id ? base : x));
              else s.vehicles.unshift(base);
            });
            notify(
              v ? "Cadastro atualizado." : "Veículo cadastrado em preparação.",
            );
            onClose();
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="form-grid">
          <label>
            Marca
            <input
              name="brand"
              defaultValue={v?.brand}
              required
              maxLength={40}
            />
          </label>
          <label>
            Modelo
            <input
              name="model"
              defaultValue={v?.model}
              required
              maxLength={50}
            />
          </label>
          <label>
            Versão
            <input
              name="version"
              defaultValue={v?.version}
              required
              maxLength={70}
            />
          </label>
          <label>
            Ano
            <input
              name="year"
              type="number"
              defaultValue={v?.year || 2020}
              required
              min={1950}
              max={new Date().getFullYear() + 1}
            />
          </label>
          <label>
            Quilometragem
            <input
              name="km"
              type="number"
              defaultValue={v?.km}
              required
              min={0}
              max={2000000}
            />
          </label>
          <label>
            Preço de anúncio (R$)
            <input
              name="price"
              type="number"
              step="0.01"
              defaultValue={v?.price}
              required
              min={1}
              max={10000000}
            />
          </label>
          <label>
            Origem
            <select
              name="origin"
              value={origin}
              onChange={(e) =>
                setOrigin(e.target.value as "Próprio" | "Consignado")
              }
            >
              <option>Próprio</option>
              <option>Consignado</option>
            </select>
          </label>
          <label>
            Canal
            <select name="channel" defaultValue={v?.channel || "Varejo"}>
              <option>Varejo</option>
              <option>Repasse</option>
            </select>
          </label>
          <label>
            Placa / identificação
            <input name="plate" defaultValue={v?.plate} maxLength={15} />
          </label>
          <label>
            Cor
            <input
              name="color"
              defaultValue={v?.color}
              required
              maxLength={30}
            />
          </label>
          <label>
            Câmbio
            <select
              name="transmission"
              defaultValue={v?.transmission || "Manual"}
            >
              <option>Manual</option>
              <option>Automático</option>
            </select>
          </label>
          <label>
            Combustível
            <select name="fuel" defaultValue={v?.fuel || "Flex"}>
              {["Flex", "Gasolina", "Diesel", "Elétrico", "Híbrido"].map(
                (f) => (
                  <option key={f}>{f}</option>
                ),
              )}
            </select>
          </label>
          <label>
            Data de entrada
            <input
              name="entered"
              type="date"
              defaultValue={v?.entered || localDay()}
              required
              max={localDay()}
            />
          </label>
          {origin === "Próprio" ? (
            <label>
              Custo de aquisição (R$)
              <input
                name="cost"
                type="number"
                step="0.01"
                min={0}
                max={10000000}
                defaultValue={v?.cost}
                required
              />
            </label>
          ) : (
            <>
              <label>
                Proprietário fictício
                <input
                  name="owner"
                  defaultValue={v?.owner}
                  required
                  maxLength={80}
                />
              </label>
              <label>
                Valor do proprietário (R$)
                <input
                  name="ownerValue"
                  type="number"
                  step="0.01"
                  min={0}
                  max={10000000}
                  defaultValue={v?.ownerValue}
                  required
                />
              </label>
            </>
          )}
          <label className="span-2">
            Descrição do anúncio
            <textarea
              name="description"
              defaultValue={v?.description}
              maxLength={1000}
            />
          </label>
          <label className="span-2">
            Observações internas
            <textarea name="notes" defaultValue={v?.notes} maxLength={1000} />
          </label>
          <label className="span-2 upload-field">
            <ImagePlus size={20} /> Até 3 fotos
            <input
              type="file"
              name="photos"
              accept="image/jpeg,image/png,image/webp"
              multiple
            />
            <small>Deixe vazio para manter as fotos atuais.</small>
          </label>
          <label className="check-label span-2">
            <input
              type="checkbox"
              name="published"
              defaultChecked={v?.published ?? true}
            />
            Publicar na vitrine quando sair de preparação
          </label>
        </div>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn primary" disabled={busy}>
            {busy ? "Salvando…" : v ? "Salvar alterações" : "Cadastrar veículo"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
function VehicleModal({
  vehicle: v,
  onClose,
  onEdit,
  publicView = false,
}: {
  vehicle: Vehicle;
  onClose: () => void;
  onEdit?: () => void;
  publicView?: boolean;
}) {
  const { state, update, notify } = useStore();
  const [sale, setSale] = useState(false),
    [undo, setUndo] = useState(false),
    [expense, setExpense] = useState(false),
    [error, setError] = useState(""),
    [photo, setPhoto] = useState(safeImage(v));
  const changeStatus = (status: VehicleStatus) => {
    try {
      update((s) => {
        const car = s.vehicles.find((x) => x.id === v.id)!;
        car.status = status;
        car.history.unshift({
          date: new Date().toISOString(),
          text: `Situação atualizada: ${status}.`,
        });
      });
      notify("Situação atualizada.");
    } catch (err) {
      setError((err as Error).message);
    }
  };
  return (
    <Modal
      title={publicView ? name(v) : "Ficha do veículo"}
      onClose={onClose}
      wide
    >
      <div className="vehicle-detail">
        <div>
          <img className="detail-photo" src={photo} alt={name(v)} />
          {v.photos.length > 1 && (
            <div className="photo-thumbs">
              {v.photos.map((src, i) => (
                <button
                  aria-label={`Foto ${i + 1}`}
                  key={i}
                  onClick={() => setPhoto(src)}
                >
                  <img src={src} alt="" />
                </button>
              ))}
            </div>
          )}
          <span className="photo-caption">
            {v.photos.length
              ? "Foto cadastrada na demonstração"
              : "Foto ilustrativa. Não representa uma oferta real."}
          </span>
        </div>
        <div>
          <Badge tone={tone(v.status)}>{v.status}</Badge>
          <h2>{name(v)}</h2>
          <p>{v.version}</p>
          <strong className="detail-price">
            {money(v.status === "Vendido" ? v.soldPrice : v.price)}
          </strong>
          <div className="specs">
            {[
              ["Ano", v.year],
              ["Quilometragem", v.km.toLocaleString("pt-BR") + " km"],
              ["Câmbio", v.transmission],
              ["Combustível", v.fuel],
              ["Cor", v.color],
              ["Código", v.id],
            ].map(([k, val]) => (
              <div key={k}>
                <span>{k}</span>
                <b>{val}</b>
              </div>
            ))}
          </div>
          {publicView ? (
            <>
              <a
                className="btn primary full"
                href={SELLERS_URL}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle size={18} /> Falar com um vendedor
              </a>
              <p className="small-text muted">
                Escolha um vendedor na página de contatos da TK.
              </p>
            </>
          ) : (
            <div className="detail-buttons">
              <button className="btn" onClick={onEdit}>
                Editar cadastro
              </button>
              <button className="btn" onClick={() => setExpense(true)}>
                <Plus size={16} /> Despesa
              </button>
            </div>
          )}
        </div>
      </div>
      {publicView ? (
        <div className="public-description">
          <h3>Sobre o veículo</h3>
          <p>
            {v.description ||
              "Consulte a equipe para conhecer os detalhes desta unidade."}
          </p>
        </div>
      ) : (
        <>
          <div className="vehicle-control">
            <div>
              <h3>Situação do veículo</h3>
              <p>Vendidos saem da vitrine. Preparação fica na operação.</p>
            </div>
            {v.status === "Vendido" ? (
              <button
                className="btn"
                onClick={() => {
                  setError("");
                  setUndo(true);
                }}
              >
                Retornar ao estoque
              </button>
            ) : (
              <div className="detail-buttons">
                <select
                  aria-label="Situação do veículo"
                  value={v.status}
                  onChange={(e) =>
                    changeStatus(e.target.value as VehicleStatus)
                  }
                >
                  {STATUS.filter((s) => s !== "Vendido").map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                <button className="btn primary" onClick={() => setSale(true)}>
                  Registrar venda
                </button>
              </div>
            )}
          </div>
          <div className="private-detail">
            <section>
              <h3>Controle interno</h3>
              <dl>
                {[
                  ["Origem", v.origin],
                  ["Canal", v.channel],
                  ["Placa", v.plate],
                  ["Entrada", day(v.entered)],
                  [
                    v.origin === "Consignado"
                      ? "Valor do proprietário"
                      : "Custo de aquisição",
                    money(v.origin === "Consignado" ? v.ownerValue : v.cost),
                  ],
                  ["Despesas", money(vehicleExpenses(state, v.id))],
                  ["Resultado estimado", money(vehicleResult(state, v))],
                  ...(v.origin === "Consignado"
                    ? [["Proprietário", v.owner]]
                    : []),
                ].map(([k, val]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{val}</dd>
                  </div>
                ))}
              </dl>
              <p className="small-text muted">
                Antes de despesas gerais e impostos.
              </p>
              {v.notes && <p>{v.notes}</p>}
            </section>
            <section>
              <h3>Histórico</h3>
              {v.ownerPaid && (
                <p>
                  Acerto pago · {v.owner} · {money(v.ownerValue)}
                </p>
              )}
              <ol className="event-list">
                {v.history.map((e, i) => (
                  <li key={i}>
                    <b>{e.text}</b>
                    <time>{new Date(e.date).toLocaleString("pt-BR")}</time>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </>
      )}
      {error && <p className="error">{error}</p>}
      {sale && (
        <Modal title="Confirmar venda" onClose={() => setSale(false)}>
          <SaleForm vehicle={v} onClose={() => setSale(false)} />
        </Modal>
      )}
      {undo && (
        <Modal title="Retornar ao estoque?" onClose={() => setUndo(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              try {
                update((s) =>
                  reverseSale(s, v.id, {
                    action: String(f.get("action") || ""),
                    reason: String(f.get("reason") || ""),
                    operator: String(f.get("operator") || ""),
                  }),
                );
                setUndo(false);
                notify("Veículo retornou ao estoque.");
              } catch (err) {
                setError((err as Error).message);
              }
            }}
          >
            <p>
              A venda de {money(v.soldPrice)} será desfeita. A unidade voltará a
              ficar disponível.
            </p>
            {v.ownerPaid && (
              <>
                <p>
                  Acerto já pago a {v.owner} · <b>{money(v.ownerValue)}</b>
                </p>
                <label>
                  Destino do acerto
                  <select name="action" required defaultValue="">
                    <option disabled value="">
                      Selecione o ajuste
                    </option>
                    <option value="retain">
                      Manter o pagamento para a revenda
                    </option>
                    <option value="refund">
                      Confirmar devolução integral já recebida
                    </option>
                  </select>
                </label>
                <p className="small-text muted">
                  Somente a devolução integral permite gerar outro acerto na
                  revenda. Este registro não movimenta dinheiro.
                </p>
                <label>
                  Responsável pelo ajuste
                  <input name="operator" required maxLength={80} />
                </label>
                <label>
                  Motivo e referência do ajuste
                  <textarea name="reason" required maxLength={500} />
                </label>
              </>
            )}
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <div className="form-actions">
              <button
                type="button"
                className="btn"
                onClick={() => setUndo(false)}
              >
                Cancelar
              </button>
              <button className="btn primary">Confirmar retorno</button>
            </div>
          </form>
        </Modal>
      )}
      {expense && (
        <ExpenseModal vehicleId={v.id} onClose={() => setExpense(false)} />
      )}
    </Modal>
  );
}
function ExpenseModal({
  vehicleId = "",
  onClose,
}: {
  vehicleId?: string;
  onClose: () => void;
}) {
  const { state, update, notify } = useStore();
  const [error, setError] = useState("");
  return (
    <Modal title="Registrar despesa" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          try {
            const description = String(f.get("description")).trim();
            if (!description) throw new Error("Informe a descrição.");
            update((s) => {
              s.expenses.unshift({
                id: crypto.randomUUID(),
                vehicleId: String(f.get("vehicleId")),
                description,
                amount: Number(f.get("amount")),
                date: String(f.get("date")),
              });
            });
            notify("Despesa registrada.");
            onClose();
          } catch (err) {
            setError((err as Error).message);
          }
        }}
      >
        <label>
          Vincular a
          <select name="vehicleId" defaultValue={vehicleId}>
            <option value="">Despesas gerais da loja</option>
            {state.vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {name(v)} · {v.id}
              </option>
            ))}
          </select>
        </label>
        <label>
          Descrição
          <input name="description" required maxLength={120} />
        </label>
        <label>
          Valor (R$)
          <input
            type="number"
            name="amount"
            min={0.01}
            max={10000000}
            step="0.01"
            required
          />
        </label>
        <label>
          Data
          <input
            name="date"
            type="date"
            required
            defaultValue={localDay()}
            max={localDay()}
          />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button className="btn primary">Salvar despesa</button>
        </div>
      </form>
    </Modal>
  );
}
export function Finance() {
  const { state, update, notify } = useStore();
  const [period, setPeriod] = useState("month"),
    [expense, setExpense] = useState(false),
    [settle, setSettle] = useState<Vehicle | null>(null);
  const periodStart = new Date();
  periodStart.setDate(periodStart.getDate() - 89);
  const inPeriod = (date: string) =>
    !!date &&
    (period === "all" ||
      (period === "month" && date.slice(0, 7) === localDay().slice(0, 7)) ||
      (period === "90" && date <= localDay() && date >= localDay(periodStart)));
  const sold = state.vehicles.filter(
      (v) => v.status === "Vendido" && inPeriod(v.soldDate),
    ),
    expenses = state.expenses.filter((e) => inPeriod(e.date)),
    overhead = expenses
      .filter((e) => !e.vehicleId)
      .reduce((s, e) => s + e.amount, 0),
    result = sold.reduce((s, v) => s + vehicleResult(state, v), 0) - overhead,
    pending = state.vehicles.filter(
      (v) =>
        v.status === "Vendido" && v.origin === "Consignado" && !v.ownerPaid,
    ),
    capital = activeVehicles(state)
      .filter((v) => v.origin === "Próprio")
      .reduce((s, v) => s + v.cost + vehicleExpenses(state, v.id), 0);
  return (
    <>
      <PageHeading
        eyebrow="VISÃO DO DONO"
        title="Resultado e compromissos da loja"
        description="Estoque próprio, vendas e valores devidos aos proprietários."
        action={
          <select
            aria-label="Período financeiro"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
          >
            <option value="month">Este mês</option>
            <option value="90">Últimos 90 dias</option>
            <option value="all">Todo o histórico</option>
          </select>
        }
      />
      <div className="metrics">
        <Metric
          label="Resultado operacional"
          value={money(result)}
          description="Após custos e despesas informados"
          icon={<Wallet size={18} />}
          accent
        />
        <Metric
          label="Volume vendido"
          value={money(sold.reduce((s, v) => s + v.soldPrice, 0))}
          description={`${sold.length} veículos vendidos no período`}
          icon={<CarFront size={18} />}
        />
        <Metric
          label="Capital no estoque"
          value={money(capital)}
          description="Aquisição e despesas dos próprios ativos"
          icon={<BriefcaseBusiness size={18} />}
        />
        <Metric
          label="Consignados a pagar"
          value={money(pending.reduce((s, v) => s + v.ownerValue, 0))}
          description={`${pending.length} acertos pendentes`}
          icon={<Clock3 size={18} />}
        />
      </div>
      <p className="finance-note">
        <Info size={15} /> Resultado estimado antes de impostos. O valor do
        proprietário é descontado no consignado.
      </p>
      <div className="overview-grid">
        <section className="panel">
          <div className="panel-title">
            <div>
              <h2>Vendas do período</h2>
              <p>Resultado por veículo, antes das despesas gerais</p>
            </div>
            <button
              className="text-btn"
              onClick={() =>
                exportCSV("tk-vendas.csv", [
                  ["Código", "Veículo", "Venda", "Valor", "Resultado"],
                  ...sold.map((v) => [
                    v.id,
                    name(v),
                    v.soldDate,
                    v.soldPrice,
                    vehicleResult(state, v),
                  ]),
                ])
              }
            >
              <Download size={16} /> Exportar
            </button>
          </div>
          {sold.map((v) => (
            <div className="sale-row" key={v.id}>
              <img src={safeImage(v)} alt={name(v)} />
              <div>
                <b>{name(v)}</b>
                <small>
                  {v.id} · {day(v.soldDate)}
                </small>
              </div>
              <strong
                className={vehicleResult(state, v) >= 0 ? "positive" : "loss"}
              >
                {money(vehicleResult(state, v))}
              </strong>
            </div>
          ))}
          {!sold.length && (
            <Empty
              title="Nenhuma venda no período"
              description="Registre uma venda na operação para acompanhar o resultado."
            />
          )}
          <div className="panel-summary">
            <span>Despesas gerais</span>
            <b>{money(overhead)}</b>
          </div>
        </section>
        <section className="panel">
          <div className="panel-title">
            <div>
              <h2>Acertos de consignados</h2>
              <p>Valores devidos aos proprietários</p>
            </div>
          </div>
          {pending.map((v) => (
            <div className="settlement" key={v.id}>
              <div>
                <b>{name(v)}</b>
                <small>
                  {v.owner} · {v.id}
                </small>
              </div>
              <strong>{money(v.ownerValue)}</strong>
              <button className="btn small" onClick={() => setSettle(v)}>
                Registrar acerto
              </button>
            </div>
          ))}
          {!pending.length && (
            <div className="small-empty">
              <Check size={20} /> Nenhum repasse pendente
            </div>
          )}
          <p className="panel-note">
            O acerto baixa a pendência sem descontar novamente o valor do
            resultado.
          </p>
        </section>
      </div>
      <section className="panel expenses-panel">
        <div className="panel-title">
          <div>
            <h2>Despesas registradas</h2>
            <p>Custos por veículo e despesas gerais</p>
          </div>
          <button className="btn" onClick={() => setExpense(true)}>
            <Plus size={17} /> Nova despesa
          </button>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Descrição</th>
                <th>Vínculo</th>
                <th>Data</th>
                <th>Valor</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((e) => (
                <tr key={e.id}>
                  <td>{e.description}</td>
                  <td>{e.vehicleId || "Loja"}</td>
                  <td>{day(e.date)}</td>
                  <td>{money(e.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!expenses.length && (
          <p className="small-empty">Nenhuma despesa no período</p>
        )}
      </section>
      {expense && <ExpenseModal onClose={() => setExpense(false)} />}{" "}
      {settle && (
        <Modal
          title="Confirmar acerto do consignado"
          onClose={() => setSettle(null)}
        >
          <p>
            Registrar o pagamento demonstrativo de{" "}
            <b>{money(settle.ownerValue)}</b> ao proprietário de {name(settle)}?
          </p>
          <div className="form-actions">
            <button className="btn" onClick={() => setSettle(null)}>
              Cancelar
            </button>
            <button
              className="btn primary"
              onClick={() => {
                try {
                  update((s) => {
                    const vehicle = s.vehicles.find((v) => v.id === settle.id)!;
                    settleOwner(vehicle, settle);
                  });
                  setSettle(null);
                  notify("Acerto registrado.");
                } catch (err) {
                  notify((err as Error).message);
                }
              }}
            >
              Confirmar acerto
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
export function Showroom() {
  const { state, update, notify } = useStore();
  const [query, setQuery] = useState(""),
    [brand, setBrand] = useState(""),
    [max, setMax] = useState(""),
    [favorite, setFavorite] = useState(false),
    [selected, setSelected] = useState("");
  const list = publicVehicles(state).filter(
    (v) =>
      name(v).toLowerCase().includes(query.toLowerCase()) &&
      (!brand || v.brand === brand) &&
      (!max || v.price <= Number(max)) &&
      (!favorite || state.favorites.includes(v.id)),
  );
  const v = publicVehicles(state).find((v) => v.id === selected);
  return (
    <>
      <header className="showroom-header">
        <a className="brand" href="#/vitrine">
          <span className="logo">
            <img src="/assets/tk-logo.jpg" alt="TK Veículos" />
          </span>
          <b>TK VEÍCULOS</b>
        </a>
        <a
          className="btn dark"
          href={SELLERS_URL}
          target="_blank"
          rel="noreferrer"
        >
          <MessageCircle size={18} /> Fale com a equipe
        </a>
      </header>
      <section className="showroom-hero">
        <div>
          <p>TK VEÍCULOS</p>
          <h1>
            Seu próximo carro.
            <br />
            <span>Do seu jeito.</span>
          </h1>
          <p>Encontre seu carro e converse com quem entende da sua escolha.</p>
          <button
            className="btn light"
            onClick={() =>
              document
                .getElementById("catalogo")
                ?.scrollIntoView({ behavior: "smooth" })
            }
          >
            Explorar veículos <Search size={17} />
          </button>
        </div>
        <figure>
          <img src="/assets/onix.jpg" alt="Chevrolet Onix, foto ilustrativa" />
          <figcaption>Foto ilustrativa</figcaption>
        </figure>
      </section>
      <section className="catalog" id="catalogo">
        <div className="catalog-heading">
          <div>
            <p className="eyebrow">NOSSO ESTOQUE</p>
            <h2>Encontre o seu próximo</h2>
            <p>
              {publicVehicles(state).length} veículos na vitrine de demonstração
            </p>
          </div>
          <button
            className={`btn ${favorite ? "favorite-active" : ""}`}
            onClick={() => setFavorite(!favorite)}
          >
            <Heart size={18} /> Favoritos {state.favorites.length}
          </button>
        </div>
        <div className="catalog-filters">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Qual carro você procura?"
          />
          <select
            aria-label="Marca da vitrine"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
          >
            <option value="">Todas as marcas</option>
            {[...new Set(publicVehicles(state).map((v) => v.brand))].map(
              (b) => (
                <option key={b}>{b}</option>
              ),
            )}
          </select>
          <select
            aria-label="Preço máximo"
            value={max}
            onChange={(e) => setMax(e.target.value)}
          >
            <option value="">Qualquer preço</option>
            {[30000, 50000, 70000, 100000].map((n) => (
              <option value={n} key={n}>
                Até {money(n)}
              </option>
            ))}
          </select>
        </div>
        <div className="results-label">
          <span>{list.length} veículos encontrados</span>
          <button
            className="text-btn"
            onClick={() => {
              setQuery("");
              setBrand("");
              setMax("");
              setFavorite(false);
            }}
          >
            Limpar filtros
          </button>
        </div>
        <div className="catalog-grid">
          {list.map((v) => (
            <article key={v.id} className="car-card">
              <div className="catalog-image">
                <button
                  aria-label={`Ver ${name(v)} ${v.id}`}
                  onClick={() => setSelected(v.id)}
                >
                  <img src={safeImage(v)} alt={name(v)} />
                </button>
                <Badge tone={tone(v.status)}>{v.status}</Badge>
                <button
                  className={`favorite-button ${state.favorites.includes(v.id) ? "active" : ""}`}
                  aria-label={`Favoritar ${v.id}`}
                  aria-pressed={state.favorites.includes(v.id)}
                  onClick={() => {
                    try {
                      update((s) => {
                        s.favorites = s.favorites.includes(v.id)
                          ? s.favorites.filter((id) => id !== v.id)
                          : [...s.favorites, v.id];
                      });
                    } catch (err) {
                      notify((err as Error).message);
                    }
                  }}
                >
                  <Heart size={20} />
                </button>
              </div>
              <div className="catalog-content">
                <span>{v.brand}</span>
                <h3>
                  {v.model} <small>{v.version}</small>
                </h3>
                <p>
                  {v.year} · {v.km.toLocaleString("pt-BR")} km ·{" "}
                  {v.transmission}
                </p>
                <div>
                  <strong>{money(v.price)}</strong>
                  <small>{v.id}</small>
                </div>
                <button className="btn full" onClick={() => setSelected(v.id)}>
                  Conhecer veículo <Plus size={17} />
                </button>
              </div>
            </article>
          ))}
        </div>
        {!list.length && (
          <Empty
            title="Nenhum veículo encontrado"
            description="Experimente outra marca, modelo ou faixa de preço."
          />
        )}
      </section>
      <section className="showroom-contact">
        <div>
          <p className="eyebrow">VAMOS CONVERSAR?</p>
          <h2>
            A próxima conversa
            <br />
            pode ser sobre o seu carro.
          </h2>
        </div>
        <a
          className="btn primary"
          href={SELLERS_URL}
          target="_blank"
          rel="noreferrer"
        >
          <MessageCircle size={19} /> Falar com um vendedor
        </a>
      </section>
      <footer className="credits">
        <span>Catálogo de demonstração · Sem ofertas reais</span>
        <a href="/CREDITS.md" target="_blank" rel="noreferrer">
          Fotos e créditos
        </a>
      </footer>
      {v && (
        <VehicleModal vehicle={v} onClose={() => setSelected("")} publicView />
      )}
    </>
  );
}
