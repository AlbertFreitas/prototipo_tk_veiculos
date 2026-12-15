import { SaleForm } from "../components/SaleForm";
import { SALE_REASON } from "../domain/sales";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarClock,
  Check,
  ChevronDown,
  Clock3,
  Copy,
  FileText,
  Info,
  MessageCircle,
  MessagesSquare,
  Send,
  ShieldCheck,
  Sparkles,
  UserRound,
  UserRoundCheck,
  History,
  CarFront,
} from "lucide-react";
import { useStore } from "../store";
import { OWNERS } from "../domain/seed";
import type { Lead, Stage } from "../domain/types";
import {
  needsReply,
  waitMinutes,
  overdue,
  priority,
  urgency,
  elapsed,
  windowOpen,
  suggestion,
  appendMessage,
  safeImage,
  money,
  matchingVehicles,
} from "../domain/logic";
import { Badge, Avatar, SearchInput, Empty, Modal } from "../components/ui";
import { ScheduleModal } from "../components/LeadActions";
const stamp = (s: string) =>
  new Date(s).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
export function Inbox() {
  const { state, now, selected, select } = useStore();
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("Pendentes"),
    [owner, setOwner] = useState("");
  const list = state.leads
    .filter(
      (l) =>
        (l.name + " " + l.messages.at(-1)?.text)
          .toLowerCase()
          .includes(query.toLowerCase()) &&
        (!owner || l.owner === owner) &&
        (filter === "Todos" ||
          (filter === "Pendentes" &&
            l.stage !== "Concluído" &&
            (needsReply(l) || overdue(l, now))) ||
          (filter === "Sem dono" && !l.owner && l.stage !== "Concluído") ||
          (filter === "Concluídos" && l.stage === "Concluído")),
    )
    .sort(
      (a, b) =>
        priority(b, now, state.slaMinutes) - priority(a, now, state.slaMinutes),
    );
  const lead = state.leads.find((l) => l.id === selected) || list[0];
  return (
    <div className={`inbox-layout ${selected ? "has-selection" : ""}`}>
      <section className="conversation-list">
        <header>
          <div>
            <h1>Atendimento</h1>
            <Badge>{state.leads.filter(needsReply).length}</Badge>
          </div>
          <p>Uma fila. Nenhum retorno esquecido.</p>
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Buscar cliente ou mensagem"
          />
        </header>
        <div className="inbox-filters">
          <div className="tabs compact">
            {["Pendentes", "Todos", "Sem dono", "Concluídos"].map((f) => (
              <button
                key={f}
                className={filter === f ? "selected" : ""}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>
          <select
            aria-label="Filtrar vendedor"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
          >
            <option value="">Toda a equipe</option>
            {OWNERS.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </div>
        <div className="conversation-scroll">
          {list.map((l, i) => {
            const u = urgency(l, now, state.slaMinutes);
            return (
              <button
                key={l.id}
                className={`conversation-item ${lead?.id === l.id ? "selected" : ""}`}
                onClick={() => select(l.id)}
              >
                <div className="conversation-person">
                  <Avatar initials={l.initials} color={i} />
                  <div>
                    <strong>{l.name}</strong>
                    <span>{l.owner || "Sem responsável"}</span>
                  </div>
                  <time>
                    {needsReply(l) ? (
                      elapsed(waitMinutes(l, now))
                    ) : (
                      <Check size={15} />
                    )}
                  </time>
                </div>
                <p>
                  {
                    l.messages.filter((m) => m.direction !== "note").at(-1)
                      ?.text
                  }
                </p>
                <div>
                  <Badge tone={u.tone}>{u.label}</Badge>
                  <span>{l.source}</span>
                </div>
              </button>
            );
          })}
          {!list.length && (
            <Empty
              title="Nenhum contato aqui"
              description="Tente outro filtro ou crie uma demonstração na visão geral."
            />
          )}
        </div>
        <footer>
          <span className="connection-dot" /> WhatsApp desconectado{" "}
          <Info size={13} />
        </footer>
      </section>
      {lead ? (
        <Conversation key={lead.id} lead={lead} />
      ) : (
        <div className="no-conversation">
          <MessagesSquare size={44} />
          <h2>Sua fila está em dia</h2>
          <p>Selecione outro filtro para consultar o histórico.</p>
        </div>
      )}
    </div>
  );
}
function Conversation({ lead }: { lead: Lead }) {
  const { state, now, editLead, notify, select, navigate } = useStore();
  const timeline = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (timeline.current)
      timeline.current.scrollTop = timeline.current.scrollHeight;
  }, [lead.id, lead.messages.length]);
  const [draft, setDraft] = useState(""),
    [mode, setMode] = useState<"text" | "template" | "note">("text"),
    [schedule, setSchedule] = useState(false),
    [profile, setProfile] = useState(false),
    [closing, setClosing] = useState(false),
    [showHistory, setShowHistory] = useState(false),
    [reason, setReason] = useState("Sem interesse no momento"),
    [error, setError] = useState("");
  const v = state.vehicles.find((v) => v.id === lead.vehicleId),
    u = urgency(lead, now, state.slaMinutes),
    open = windowOpen(lead, now);
  const change = (fn: (l: Lead) => Lead) => {
    try {
      editLead(lead.id, fn);
      setError("");
    } catch (err) {
      setError((err as Error).message);
    }
  };
  const useSuggestion = () => {
    if (!open) {
      setMode("template");
      setDraft(
        `Olá, ${lead.name.split(" ")[0]}! Aqui é da TK Veículos. Podemos retomar a conversa sobre o veículo que você consultou?`,
      );
    } else {
      setMode("text");
      setDraft(suggestion(state, lead));
    }
    setError("");
  };
  const context = (
    <>
      <div className="profile-head">
        <Avatar initials={lead.initials} />
        <h2>{lead.name}</h2>
        <span>{lead.source} · Contato fictício</span>
      </div>
      <section>
        <label>
          Responsável
          <select
            aria-label="Responsável pelo atendimento"
            value={lead.owner}
            onChange={(e) =>
              change((l) => ({
                ...l,
                owner: e.target.value,
                events: [
                  {
                    at: new Date().toISOString(),
                    text: `Responsável: ${e.target.value || "não atribuído"}.`,
                  },
                  ...l.events,
                ],
              }))
            }
          >
            <option value="">Atribuir vendedor</option>
            {OWNERS.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <label>
          Etapa da oportunidade
          <select
            aria-label="Etapa da oportunidade"
            value={lead.stage}
            onChange={(e) =>
              change((l) => ({
                ...l,
                stage: e.target.value as Stage,
                events: [
                  {
                    at: new Date().toISOString(),
                    text: `Etapa alterada para ${e.target.value}.`,
                  },
                  ...l.events,
                ],
              }))
            }
            disabled={lead.stage === "Concluído"}
          >
            {[
              "Novo contato",
              "Qualificando",
              "Visita agendada",
              "Proposta",
              ...(lead.stage === "Concluído" ? ["Concluído"] : []),
            ].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </section>
      <section className="customer-facts">
        <h3>O que já sabemos</h3>
        <dl>
          <div>
            <dt>Orçamento</dt>
            <dd>{money(lead.budget)}</dd>
          </div>
          <div>
            <dt>Veículo de troca</dt>
            <dd>{lead.tradeIn}</dd>
          </div>
        </dl>
      </section>
      {v && (
        <section>
          <h3>Veículo de interesse</h3>
          <div className="context-car">
            <img src={safeImage(v)} alt={`${v.brand} ${v.model}`} />
            <div>
              <b>
                {v.brand} {v.model}
              </b>
              <span>
                {v.year} · {v.id}
              </span>
            </div>
          </div>
          <div className="car-summary">
            <strong>{money(v.price)}</strong>
            <Badge tone={v.status === "Disponível" ? "success" : "warning"}>
              {v.status}
            </Badge>
          </div>
          <button className="text-btn" onClick={() => navigate("fipe")}>
            Conferir referência FIPE <ArrowUpRight size={15} />
          </button>
        </section>
      )}
      <section>
        <h3>Próximo retorno</h3>
        {lead.dueAt ? (
          <div className={`next-action ${overdue(lead, now) ? "overdue" : ""}`}>
            <CalendarClock size={18} />
            <div>
              <b>{lead.nextAction}</b>
              <span>{stamp(lead.dueAt)}</span>
            </div>
          </div>
        ) : (
          <p className="muted small-text">Nenhum retorno agendado.</p>
        )}
        <button
          className="btn full"
          disabled={lead.stage === "Concluído"}
          onClick={() => setSchedule(true)}
        >
          <CalendarClock size={16} />
          {lead.dueAt ? "Reagendar retorno" : "Agendar retorno"}
        </button>
      </section>
      <section>
        <label className="check-label">
          <input
            type="checkbox"
            checked={lead.optOut}
            onChange={(e) =>
              change((l) => ({
                ...l,
                optOut: e.target.checked,
                events: [
                  {
                    at: new Date().toISOString(),
                    text: e.target.checked
                      ? "Contato marcado como não deseja mensagens."
                      : "Restrição de mensagens removida na demonstração.",
                  },
                  ...l.events,
                ],
              }))
            }
          />
          Não deseja receber mensagens
        </label>
        <button className="text-btn" onClick={() => setShowHistory(true)}>
          <History size={16} /> Histórico do atendimento
        </button>
      </section>
    </>
  );
  return (
    <>
      <section className="conversation">
        <header className="chat-heading">
          <button
            className="icon-btn mobile-back"
            aria-label="Voltar para lista"
            onClick={() => select("")}
          >
            <ArrowLeft />
          </button>
          <Avatar initials={lead.initials} />
          <div>
            <h2>{lead.name}</h2>
            <span>
              {u.label} ·{" "}
              {needsReply(lead)
                ? `${elapsed(waitMinutes(lead, now))} de espera`
                : lead.stage}
            </span>
          </div>
          <button
            className="icon-btn profile-toggle"
            aria-label="Abrir perfil do cliente"
            onClick={() => setProfile(true)}
          >
            <UserRound />
          </button>
          <button
            className="btn small close-conversation"
            onClick={() =>
              lead.stage === "Concluído"
                ? change((l) => ({
                    ...l,
                    stage: "Qualificando",
                    closeReason: "",
                    events: [
                      {
                        at: new Date().toISOString(),
                        text: "Atendimento reaberto.",
                      },
                      ...l.events,
                    ],
                  }))
                : setClosing(true)
            }
          >
            {lead.stage === "Concluído" ? "Reabrir" : "Concluir"}
          </button>
        </header>
        {!lead.owner && (
          <div className="assign-banner">
            <UserRoundCheck size={18} />
            <span>Este cliente precisa de um responsável.</span>
            <button
              onClick={() =>
                change((l) => ({
                  ...l,
                  owner: "Rafael",
                  events: [
                    {
                      at: new Date().toISOString(),
                      text: "Rafael assumiu o atendimento.",
                    },
                    ...l.events,
                  ],
                }))
              }
            >
              Atribuir a Rafael
            </button>
          </div>
        )}
        <div className="chat-timeline" ref={timeline}>
          <div className="timeline-notice">
            <ShieldCheck size={13} /> Conversa fictícia para demonstração
          </div>
          {lead.messages.map((m) => (
            <div key={m.id} className={`message ${m.direction}`}>
              <div>
                {m.direction === "note" && (
                  <strong>
                    <FileText size={13} /> Nota interna
                  </strong>
                )}
                <p>{m.text}</p>
                <footer>
                  {m.direction === "out" && (
                    <span>
                      {m.template ? "Modelo simulado" : "Resposta simulada"}{" "}
                      ·{" "}
                    </span>
                  )}
                  {stamp(m.at)}
                </footer>
              </div>
            </div>
          ))}
          {lead.stage === "Concluído" && (
            <div className="timeline-notice">
              Atendimento concluído: {lead.closeReason}
            </div>
          )}
        </div>
        <div className="assistant-panel">
          <div>
            <Sparkles size={18} />
            <b>Assistente de atendimento</b>
            <span>Sugestões por regras</span>
          </div>
          <p>
            {v?.status === "Disponível"
              ? `Use o contexto de ${lead.name.split(" ")[0]} e os dados do ${v.model} para preparar a resposta.`
              : "Confira alternativas disponíveis antes de oferecer o veículo."}
          </p>
          <button className="btn small" onClick={useSuggestion}>
            Preparar resposta <Sparkles size={14} />
          </button>
          {v?.status !== "Disponível" &&
            matchingVehicles(state, lead).length > 0 && (
              <small>
                Alternativas:{" "}
                {matchingVehicles(state, lead)
                  .map((v) => `${v.model} (${v.id})`)
                  .join(", ")}
              </small>
            )}
        </div>
        <form
          className="composer"
          onSubmit={(e) => {
            e.preventDefault();
            try {
              editLead(lead.id, (l) =>
                appendMessage(l, draft, Date.now(), mode),
              );
              setDraft("");
              setError("");
              notify(
                mode === "note"
                  ? "Nota adicionada."
                  : "Resposta registrada na simulação. Nenhum envio real.",
              );
            } catch (err) {
              setError((err as Error).message);
            }
          }}
        >
          <div className="composer-tabs">
            <button
              type="button"
              className={mode === "text" ? "active" : ""}
              onClick={() => setMode("text")}
            >
              Resposta
            </button>
            <button
              type="button"
              className={mode === "note" ? "active" : ""}
              onClick={() => setMode("note")}
            >
              Nota interna
            </button>
            <span className={open ? "window-open" : "window-closed"}>
              <Clock3 size={12} />
              {open ? "Janela de 24h aberta" : "Janela de 24h encerrada"}
            </span>
          </div>
          {!open && mode !== "note" && (
            <p className="template-notice">
              Fora da janela, a operação real requer modelo aprovado.{" "}
              <button type="button" onClick={useSuggestion}>
                Usar exemplo de modelo
              </button>
            </p>
          )}
          {mode === "template" && (
            <Badge tone="warning">
              Modelo de demonstração, sem aprovação ou envio
            </Badge>
          )}
          <textarea
            aria-label={
              mode === "note" ? "Nota interna" : "Mensagem de resposta"
            }
            placeholder={
              mode === "note"
                ? "Anote um detalhe para a equipe..."
                : "Escreva uma resposta ou prepare uma sugestão..."
            }
            maxLength={2000}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            readOnly={mode === "template"}
            disabled={lead.optOut && mode !== "note"}
          />
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          {lead.optOut && (
            <p className="error">
              Contato marcado como não deseja receber mensagens.
            </p>
          )}
          <div className="composer-bottom">
            <span>
              <Info size={13} /> Nenhuma mensagem sai deste protótipo
            </span>
            <button
              className="btn primary"
              disabled={
                !draft.trim() ||
                (mode !== "note" &&
                  (lead.optOut ||
                    lead.stage === "Concluído" ||
                    (!open && mode !== "template")))
              }
            >
              {mode === "note" ? <FileText size={16} /> : <Send size={16} />}{" "}
              {mode === "note" ? "Salvar nota" : "Simular resposta"}
            </button>
          </div>
        </form>
      </section>
      <aside className="customer-context">{context}</aside>
      {profile && (
        <Modal title="Contexto do cliente" onClose={() => setProfile(false)}>
          <div className="mobile-context">{context}</div>
        </Modal>
      )}
      {schedule && (
        <ScheduleModal lead={lead} onClose={() => setSchedule(false)} />
      )}{" "}
      {showHistory && (
        <Modal
          title="Histórico do atendimento"
          onClose={() => setShowHistory(false)}
        >
          <ol className="event-list">
            {lead.events.map((event, i) => (
              <li key={i}>
                <b>{event.text}</b>
                <time>{stamp(event.at)}</time>
              </li>
            ))}
          </ol>
        </Modal>
      )}
      {closing && (
        <Modal title="Concluir atendimento" onClose={() => setClosing(false)}>
          <p>
            O histórico fica disponível. Retornos pendentes deixam de aparecer
            na agenda.
          </p>
          <label>
            Motivo
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              {[
                "Sem interesse no momento",
                SALE_REASON,
                "Sem resposta após tentativas",
                "Atendimento duplicado",
              ].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          {reason === SALE_REASON ? (
            <SaleForm
              key={lead.vehicleId}
              vehicle={v}
              leadId={lead.id}
              onClose={() => setClosing(false)}
            />
          ) : (
            <div className="form-actions">
              <button className="btn" onClick={() => setClosing(false)}>
                Cancelar
              </button>
              <button
                className="btn primary"
                onClick={() => {
                  change((l) => ({
                    ...l,
                    stage: "Concluído",
                    closeReason: reason,
                    dueAt: "",
                    nextAction: "",
                    events: [
                      {
                        at: new Date().toISOString(),
                        text: `Atendimento concluído: ${reason}.`,
                      },
                      ...l.events,
                    ],
                  }));
                  setClosing(false);
                }}
              >
                Concluir atendimento
              </button>
            </div>
          )}
        </Modal>
      )}
    </>
  );
}
