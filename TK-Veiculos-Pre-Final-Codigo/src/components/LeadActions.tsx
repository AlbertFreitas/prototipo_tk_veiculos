import { useState } from "react";
import { Modal } from "./ui";
import { useStore } from "../store";
import type { Lead } from "../domain/types";
import { schedule } from "../domain/logic";
export function ScheduleModal({
  lead,
  onClose,
}: {
  lead: Lead;
  onClose: () => void;
}) {
  const { editLead, notify } = useStore();
  const [action, setAction] = useState(
      lead.nextAction || "Retornar para o cliente",
    ),
    [date, setDate] = useState(() => {
      const d = new Date(Date.now() + 3600000);
      return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);
    }),
    [error, setError] = useState("");
  return (
    <Modal title="Agendar próximo retorno" onClose={onClose}>
      <p className="muted">
        {lead.name} · O compromisso ficará visível para a equipe.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          try {
            editLead(lead.id, (l) =>
              schedule(l, action, new Date(date).toISOString(), Date.now()),
            );
            notify("Retorno agendado na demonstração.");
            onClose();
          } catch (err) {
            setError((err as Error).message);
          }
        }}
      >
        <label>
          Próximo passo
          <input
            required
            maxLength={180}
            value={action}
            onChange={(e) => setAction(e.target.value)}
          />
        </label>
        <label>
          Data e hora
          <input
            required
            type="datetime-local"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn primary">Agendar retorno</button>
        </div>
      </form>
    </Modal>
  );
}
