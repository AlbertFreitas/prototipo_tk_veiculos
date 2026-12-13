import { useState } from "react";
import {
  Clock3,
  MessagesSquare,
  CalendarClock,
  UserRoundCheck,
  ArrowUpRight,
  Plus,
  Download,
  Check,
  RefreshCcw,
  Plug,
  Database,
  ShieldCheck,
  ChartNoAxesCombined,
  ExternalLink,
  ChevronRight,
} from "lucide-react";
import { useStore } from "../store";
import {
  needsReply,
  waitMinutes,
  overdue,
  priority,
  urgency,
  elapsed,
} from "../domain/logic";
import type { Lead, Stage } from "../domain/types";
import { OWNERS } from "../domain/seed";
import {
  PageHeading,
  Metric,
  Badge,
  Avatar,
  Empty,
  Modal,
  exportCSV,
  download,
} from "../components/ui";
import { ScheduleModal } from "../components/LeadActions";
const when = (s: string) =>
  new Date(s).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
export function Dashboard() {
  const { state, now, navigate, update, notify } = useStore();
  const [newContact, setNewContact] = useState(false);
  const open = state.leads.filter((l) => l.stage !== "Concluído"),
    pending = open.filter(needsReply),
    late = pending.filter((l) => waitMinutes(l, now) >= state.slaMinutes),
    due = open.filter((l) => overdue(l, now)),
    unassigned = open.filter((l) => !l.owner);
  const queue = [...open]
    .filter((l) => needsReply(l) || overdue(l, now) || !l.owner)
    .sort(
      (a, b) =>
        priority(b, now, state.slaMinutes) - priority(a, now, state.slaMinutes),
    );
  const stages: Stage[] = [
    "Novo contato",
    "Qualificando",
    "Visita agendada",
    "Proposta",
    "Concluído",
  ];
  return (
    <>
      <PageHeading
        eyebrow="CENTRAL DA LOJA"
        title="Cada conversa tem um próximo passo"
        description="Encontre quem espera uma resposta e organize os retornos da equipe."
        action={
          <button className="btn primary" onClick={() => setNewContact(true)}>
            <Plus size={18} /> Simular novo contato
          </button>
        }
      />
      <div className="metrics">
        <Metric
          label="Aguardando resposta"
          value={pending.length}
          description={`${late.length} acima da meta de ${state.slaMinutes} min`}
          icon={<MessagesSquare size={18} />}
          accent
        />
        <Metric
          label="Retornos vencidos"
          value={due.length}
          description="Compromissos que precisam de atenção"
          icon={<CalendarClock size={18} />}
        />
        <Metric
          label="Sem responsável"
          value={unassigned.length}
          description="Clientes ainda sem vendedor atribuído"
          icon={<UserRoundCheck size={18} />}
        />
        <Metric
          label="Visitas agendadas"
          value={open.filter((l) => l.stage === "Visita agendada").length}
          description="Contatos na etapa de visita"
          icon={<Clock3 size={18} />}
        />
      </div>
      <div className="overview-grid">
        <section className="panel radar">
          <div className="panel-title">
            <div>
              <h2>Prioridades de atendimento</h2>
              <p>Ordenadas por espera, prazo do retorno e responsável</p>
            </div>
            <Badge tone="danger">{queue.length} precisam de ação</Badge>
          </div>
          <div className="priority-head">
            <span>Cliente e interesse</span>
            <span>Situação</span>
            <span>Responsável</span>
            <span></span>
          </div>
          {queue.slice(0, 5).map((l, i) => {
            const v = state.vehicles.find((v) => v.id === l.vehicleId),
              u = urgency(l, now, state.slaMinutes);
            return (
              <button
                key={l.id}
                className="priority-row"
                onClick={() => navigate("atendimento", l.id)}
              >
                <span className="person">
                  <Avatar initials={l.initials} color={i} />
                  <span>
                    <b>{l.name}</b>
                    <small>
                      {v
                        ? `${v.brand} ${v.model} · ${v.year}`
                        : "Interesse a identificar"}
                    </small>
                  </span>
                </span>
                <span>
                  <Badge tone={u.tone}>{u.label}</Badge>
                  <small>
                    {needsReply(l)
                      ? `${elapsed(waitMinutes(l, now))} sem resposta`
                      : l.nextAction}
                  </small>
                </span>
                <span className={!l.owner ? "unassigned" : ""}>
                  {l.owner || "Atribuir vendedor"}
                </span>
                <ChevronRight size={17} />
              </button>
            );
          })}
          {queue.length === 0 && (
            <Empty
              title="Fila em dia"
              description="Nenhum atendimento pendente neste momento."
            />
          )}
          <button
            className="panel-link"
            onClick={() => navigate("atendimento")}
          >
            Abrir central de atendimento <ArrowUpRight size={17} />
          </button>
        </section>
        <section className="panel team-panel">
          <div className="panel-title">
            <div>
              <h2>Distribuição da equipe</h2>
              <p>Atendimentos abertos por responsável</p>
            </div>
          </div>
          {[...OWNERS, "Sem responsável"].map((name, i) => {
            const n = open.filter(
              (l) => (l.owner || "Sem responsável") === name,
            ).length;
            return (
              <div className="team-row" key={name}>
                <div>
                  <Avatar
                    initials={name === "Sem responsável" ? "?" : name[0]}
                    color={i}
                  />
                  <span>{name}</span>
                  <b>{n}</b>
                </div>
                <div className="progress-track">
                  <span
                    style={{
                      width: `${(n / Math.max(open.length, 1)) * 100}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
          <div className="team-insight">
            <ShieldCheck size={22} />
            <p>
              <b>Acompanhamento visível</b>
              <span>
                Defina um responsável e um próximo retorno para cada
                oportunidade.
              </span>
            </p>
          </div>
        </section>
      </div>
      <div className="overview-grid lower">
        <section className="panel">
          <div className="panel-title">
            <div>
              <h2>Oportunidades por etapa</h2>
              <p>Distribuição atual dos contatos de demonstração</p>
            </div>
          </div>
          <div className="pipeline">
            {stages.map((stage) => {
              const count = state.leads.filter((l) => l.stage === stage).length;
              return (
                <div key={stage}>
                  <span>{stage}</span>
                  <b>{count}</b>
                  <div className="pipeline-track">
                    <i
                      style={{
                        width: `${(count / Math.max(state.leads.length, 1)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        <section className="panel next-panel">
          <p className="eyebrow">PARA A REUNIÃO</p>
          <h2>Mostre o retorno acontecendo</h2>
          <p>
            Abra um cliente atrasado, prepare a resposta com o estoque e agende
            a próxima conversa. Depois confira a fila atualizada.
          </p>
          <button
            className="btn dark"
            onClick={() => navigate("atendimento", queue[0]?.id)}
          >
            Começar demonstração <ArrowUpRight size={17} />
          </button>
          <span>Simulação local. Nenhum cliente real recebe mensagens.</span>
        </section>
      </div>
      {newContact && (
        <Modal
          title="Simular novo contato"
          onClose={() => setNewContact(false)}
        >
          <p className="muted">
            Cria uma conversa fictícia para demonstrar a entrada na fila.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget),
                name = String(f.get("name")).trim(),
                at = new Date().toISOString();
              if (!name) return;
              const lead: Lead = {
                id: crypto.randomUUID(),
                name,
                initials: name
                  .split(" ")
                  .slice(0, 2)
                  .map((n) => n[0])
                  .join("")
                  .toUpperCase(),
                source: "Vitrine TK",
                vehicleId: String(f.get("vehicle")),
                budget: 70000,
                tradeIn: "A confirmar",
                owner: "",
                stage: "Novo contato",
                messages: [
                  {
                    id: crypto.randomUUID(),
                    direction: "in",
                    text: String(f.get("message")).trim(),
                    at,
                  },
                ],
                nextAction: "",
                dueAt: "",
                optOut: false,
                closeReason: "",
                events: [{ at, text: "Novo contato simulado." }],
              };
              try {
                update((s) => {
                  s.leads.unshift(lead);
                });
                setNewContact(false);
                navigate("atendimento", lead.id);
                notify("Contato fictício adicionado à fila.");
              } catch (err) {
                notify((err as Error).message);
              }
            }}
          >
            <label>
              Nome fictício
              <input
                name="name"
                required
                maxLength={60}
                defaultValue="Gabriel Martins"
              />
            </label>
            <label>
              Veículo de interesse
              <select name="vehicle">
                {state.vehicles
                  .filter((v) => v.status === "Disponível")
                  .map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.brand} {v.model} · {v.id}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Mensagem do cliente
              <textarea
                name="message"
                required
                maxLength={600}
                defaultValue="Olá! Esse carro ainda está disponível? Gostaria de conhecer."
              />
            </label>
            <div className="form-actions">
              <button className="btn primary">
                Criar contato de demonstração
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
export function FollowUps() {
  const { state, now, navigate, editLead, notify } = useStore();
  const [filter, setFilter] = useState("Todos"),
    [owner, setOwner] = useState(""),
    [scheduling, setScheduling] = useState<Lead | null>(null);
  const list = state.leads
    .filter(
      (l) =>
        l.stage !== "Concluído" &&
        l.dueAt &&
        (!owner || l.owner === owner) &&
        (filter === "Todos" ||
          (filter === "Vencidos" ? overdue(l, now) : !overdue(l, now))),
    )
    .sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  return (
    <>
      <PageHeading
        eyebrow="CONTINUIDADE DO ATENDIMENTO"
        title="Retornos da equipe"
        description="Cada compromisso tem cliente, responsável e prazo."
        action={
          <button
            className="btn"
            onClick={() =>
              exportCSV("tk-retornos.csv", [
                ["Cliente", "Responsável", "Próximo passo", "Prazo"],
                ...list.map((l) => [
                  l.name,
                  l.owner,
                  l.nextAction,
                  when(l.dueAt),
                ]),
              ])
            }
          >
            <Download size={17} /> Exportar
          </button>
        }
      />
      <div className="filter-line">
        <div className="tabs">
          {["Todos", "Vencidos", "Agendados"].map((f) => (
            <button
              className={filter === f ? "selected" : ""}
              key={f}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
        <select
          aria-label="Responsável pelos retornos"
          value={owner}
          onChange={(e) => setOwner(e.target.value)}
        >
          <option value="">Toda a equipe</option>
          {OWNERS.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </div>
      <section className="panel followups">
        {list.map((l) => (
          <article key={l.id} className="followup-row">
            <div className={`date-icon ${overdue(l, now) ? "late" : ""}`}>
              <CalendarClock size={24} />
            </div>
            <div className="followup-person">
              <button onClick={() => navigate("atendimento", l.id)}>
                {l.name}
              </button>
              <p>{l.nextAction}</p>
              <small>
                {l.owner || "Sem responsável"} · {when(l.dueAt)}
              </small>
            </div>
            <Badge tone={overdue(l, now) ? "danger" : "success"}>
              {overdue(l, now) ? "Vencido" : "Agendado"}
            </Badge>
            <div className="row-actions">
              <button className="btn small" onClick={() => setScheduling(l)}>
                Reagendar
              </button>
              <button
                className="btn small"
                aria-label={`Concluir retorno de ${l.name}`}
                onClick={() => {
                  try {
                    editLead(l.id, (current) => ({
                      ...current,
                      nextAction: "",
                      dueAt: "",
                      events: [
                        {
                          at: new Date().toISOString(),
                          text: `Tarefa concluída manualmente: ${current.nextAction}`,
                        },
                        ...current.events,
                      ],
                    }));
                    notify(
                      "Tarefa concluída. Mensagens pendentes continuam na fila.",
                    );
                  } catch (err) {
                    notify((err as Error).message);
                  }
                }}
              >
                <Check size={16} /> Concluir
              </button>
              <button
                className="btn primary small"
                onClick={() => navigate("atendimento", l.id)}
              >
                Atender
              </button>
            </div>
          </article>
        ))}
        {!list.length && (
          <Empty
            title="Nenhum retorno neste filtro"
            description="Agende o próximo passo dentro de um atendimento."
            action={
              <button className="btn" onClick={() => navigate("atendimento")}>
                Abrir atendimento
              </button>
            }
          />
        )}
      </section>
      {scheduling && (
        <ScheduleModal lead={scheduling} onClose={() => setScheduling(null)} />
      )}
    </>
  );
}
export function Connections() {
  const { state, update, notify, reset, navigate } = useStore();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <PageHeading
        eyebrow="AMBIENTE DE DEMONSTRAÇÃO"
        title="Conexões e preferências"
        description="O que funciona agora e o que precisa ser conectado para operar com clientes reais."
      />
      <div className="connection-grid">
        <section className="panel integration">
          <span className="integration-icon">
            <MessagesSquare />
          </span>
          <Badge tone="warning">Não conectado</Badge>
          <h2>WhatsApp Business</h2>
          <p>
            Conversas fictícias para validar a rotina. A conexão real exige a
            conta da TK, API oficial, webhooks e armazenamento compartilhado.
          </p>
          <div className="integration-foot">
            Não recebe nem envia mensagens reais
          </div>
        </section>
        <section className="panel integration">
          <span className="integration-icon">
            <ChartNoAxesCombined />
          </span>
          <Badge tone="success">Consulta real</Badge>
          <h2>Tabela FIPE</h2>
          <p>
            Marca, modelo, ano e combustível pela FIPE API / Parallelum. Exibe o
            preço retornado e o mês de referência, sem valores inventados.
          </p>
          <button className="text-btn" onClick={() => navigate("fipe")}>
            Consultar um veículo <ArrowUpRight size={17} />
          </button>
        </section>
        <section className="panel integration">
          <span className="integration-icon">
            <Plug />
          </span>
          <Badge>Em avaliação</Badge>
          <h2>Sistema atual da loja</h2>
          <p>
            O Autoconf publica opções de feed, API e webhook. Acesso, campos e
            condições comerciais precisam ser confirmados com a TK e o
            fornecedor.
          </p>
          <a
            className="text-btn"
            href="https://autoconf.com.br/api/"
            target="_blank"
            rel="noreferrer"
          >
            Ver informações do fornecedor <ExternalLink size={15} />
          </a>
        </section>
      </div>
      <div className="settings-grid">
        <section className="panel settings-panel">
          <h2>Meta de primeira atenção</h2>
          <p>
            O limite destaca mensagens que aguardam resposta. É uma meta
            configurável, não uma garantia de atendimento.
          </p>
          <label>
            Tempo de espera
            <select
              value={state.slaMinutes}
              onChange={(e) => {
                try {
                  update((s) => {
                    s.slaMinutes = Number(e.target.value);
                  });
                  notify("Meta atualizada.");
                } catch (err) {
                  notify((err as Error).message);
                }
              }}
            >
              {[5, 10, 15, 30, 60].map((n) => (
                <option key={n} value={n}>
                  {n} minutos
                </option>
              ))}
            </select>
          </label>
          <div className="note">
            <Database size={20} />
            <p>
              Dados salvos neste navegador, sem autenticação. Use somente
              informações fictícias.
            </p>
          </div>
          <div className="settings-actions">
            <button
              className="btn"
              onClick={() =>
                download("tk-central-demo.json", JSON.stringify(state, null, 2))
              }
            >
              <Download size={17} /> Exportar demonstração
            </button>
            <button className="btn" onClick={() => setConfirm(true)}>
              <RefreshCcw size={17} /> Restaurar
            </button>
          </div>
        </section>
        <section className="panel settings-panel">
          <h2>Um piloto para medir o resultado</h2>
          <p>
            Antes de propor a troca completa, avaliem com a TK onde o processo
            atual deixa clientes sem retorno.
          </p>
          <ol className="pilot-list">
            <li>
              <b>Medir a rotina atual</b>
              <span>
                Tempo de resposta, conversas sem responsável e retornos
                vencidos.
              </span>
            </li>
            <li>
              <b>Testar com uma equipe</b>
              <span>
                Aplicar a fila de prioridades e os próximos passos durante 14
                dias.
              </span>
            </li>
            <li>
              <b>Decidir com os resultados</b>
              <span>
                Comparar visitas e continuidade do atendimento antes de ampliar
                o escopo.
              </span>
            </li>
          </ol>
        </section>
      </div>
      <footer className="credits">
        <a href="/CREDITS.md" target="_blank" rel="noreferrer">
          Fotos e créditos
        </a>
        <span>Proposta de Alcides Casemiro e Albert Freitas</span>
      </footer>
      {confirm && (
        <Modal
          title="Restaurar demonstração?"
          onClose={() => setConfirm(false)}
        >
          <p>
            Os testes feitos nesta versão do navegador serão substituídos pelos
            dados iniciais. Exporte uma cópia se quiser guardar as alterações.
          </p>
          <div className="form-actions">
            <button className="btn" onClick={() => setConfirm(false)}>
              Cancelar
            </button>
            <button
              className="btn primary"
              onClick={() => {
                try {
                  reset();
                  setConfirm(false);
                } catch {
                  notify("Não foi possível restaurar os dados.");
                }
              }}
            >
              Restaurar demonstração
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
