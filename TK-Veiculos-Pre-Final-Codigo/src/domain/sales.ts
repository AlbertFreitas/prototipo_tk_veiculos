import type { State, Vehicle } from "./types";
import { localDay, money } from "./logic";

export const SALE_REASON = "Venda concluída";

export function sellVehicle(
  state: State,
  id: string,
  price: number,
  date: string,
  leadId?: string,
) {
  const car = state.vehicles.find((v) => v.id === id);
  if (!car || car.status === "Vendido")
    throw new Error("Unidade ausente ou já vendida. Confira o estoque.");
  if (!Number.isFinite(price) || price < 1 || price > 10000000)
    throw new Error("Confira o valor da venda.");
  const parsed = new Date(date + "T12:00:00");
  if (localDay(parsed) !== date || date < car.entered || date > localDay())
    throw new Error("Confira a data da venda.");
  const lead = state.leads.find((l) => l.id === leadId);
  if (
    leadId !== undefined &&
    (!lead || lead.stage === "Concluído" || lead.vehicleId !== id)
  )
    throw new Error("Confira o atendimento e o veículo vinculado.");
  const at = new Date().toISOString();
  car.status = "Vendido";
  car.soldDate = date;
  car.soldPrice = price;
  car.saleLeadId = leadId;
  car.history.unshift({
    date: at,
    text: `Venda de ${money(price)} em ${date}${lead ? " · Atendimento " + lead.id : ""}.`,
  });
  if (lead) {
    lead.stage = "Concluído";
    lead.closeReason = SALE_REASON;
    lead.nextAction = "";
    lead.dueAt = "";
    lead.events.unshift({
      at,
      text: `Venda concluída · ${id} · ${money(price)} em ${date}.`,
    });
  }
}

export function settleOwner(car: Vehicle, confirmed: Vehicle) {
  if (
    car.status !== "Vendido" ||
    car.origin !== "Consignado" ||
    car.ownerPaid ||
    car.owner !== confirmed.owner ||
    car.ownerValue !== confirmed.ownerValue
  )
    throw new Error(
      "O acerto mudou. Confira o proprietário e o valor antes de pagar.",
    );
  car.ownerPaid = true;
  car.history.unshift({
    date: new Date().toISOString(),
    text: `Acerto pago a ${car.owner} · ${money(car.ownerValue)}.`,
    settlement: { kind: "payment", owner: car.owner, amount: car.ownerValue },
  });
}

export function reverseSale(
  state: State,
  id: string,
  adjustment?: { action: string; reason: string; operator: string },
) {
  const car = state.vehicles.find((v) => v.id === id);
  if (!car || car.status !== "Vendido")
    throw new Error("Esta venda já foi desfeita ou não existe.");
  const at = new Date().toISOString();
  if (car.ownerPaid) {
    const reason = adjustment?.reason.trim();
    const operator = adjustment?.operator.trim();
    const action = adjustment?.action;
    if (!reason || !operator || (action !== "retain" && action !== "refund"))
      throw new Error("Informe o destino do acerto, o responsável e o motivo.");
    const label =
      action === "refund"
        ? "Devolução integral recebida"
        : "Pagamento mantido para revenda";
    car.history.unshift({
      date: at,
      text: `${label} · ${car.owner} · ${money(car.ownerValue)}. Responsável: ${operator}. Motivo: ${reason}`,
      settlement: {
        kind: action,
        owner: car.owner,
        amount: car.ownerValue,
        operator,
        reason,
      },
    });
    car.ownerPaid = action === "retain";
  }
  const lead = state.leads.find((l) => l.id === car.saleLeadId);
  if (lead) {
    if (
      lead.stage === "Concluído" &&
      lead.closeReason === SALE_REASON &&
      lead.vehicleId === id
    ) {
      lead.stage = "Qualificando";
      lead.closeReason = "";
    }
    lead.events.unshift({
      at,
      text: `Venda de ${id} desfeita. Unidade de volta ao estoque.`,
    });
  }
  car.history.unshift({
    date: at,
    text: `Venda de ${money(car.soldPrice)} de ${car.soldDate} desfeita. Unidade disponível.`,
  });
  delete car.saleLeadId;
  car.status = "Disponível";
  car.soldDate = "";
  car.soldPrice = 0;
}
