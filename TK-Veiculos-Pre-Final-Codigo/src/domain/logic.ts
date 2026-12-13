import type { Lead, State, Vehicle, Message } from "./types";
export const money = (n: number) =>
  n.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 2,
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
  });
export const localDay = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const latestInbound = (l: Lead) =>
  l.messages.filter((m) => m.direction === "in").at(-1);
export const needsReply = (l: Lead) =>
  l.stage !== "Concluído" &&
  l.messages.filter((m) => m.direction !== "note").at(-1)?.direction === "in";
export const waitMinutes = (l: Lead, now: number) =>
  needsReply(l)
    ? Math.max(
        0,
        Math.floor((now - Date.parse(firstUnanswered(l)?.at || "")) / 60000),
      )
    : 0;
// A second message must not reset the customer's waiting time.
export function firstUnanswered(l: Lead) {
  const lastReply = l.messages.map((m) => m.direction).lastIndexOf("out");
  return l.messages.slice(lastReply + 1).find((m) => m.direction === "in");
}
export const overdue = (l: Lead, now: number) =>
  l.stage !== "Concluído" && !!l.dueAt && Date.parse(l.dueAt) <= now;
export const windowOpen = (l: Lead, now: number) =>
  !!latestInbound(l) &&
  now - Date.parse(latestInbound(l)!.at) < 24 * 60 * 60000;
export const priority = (l: Lead, now: number, sla: number) =>
  (l.stage === "Concluído" ? -10000 : 0) +
  (needsReply(l) && waitMinutes(l, now) >= sla ? 500 : 0) +
  (overdue(l, now) ? 350 : 0) +
  (!l.owner ? 150 : 0) +
  (needsReply(l) ? 100 : 0) +
  Math.min(waitMinutes(l, now), 99);
export function urgency(l: Lead, now: number, sla: number) {
  if (l.stage === "Concluído") return { label: "Concluído", tone: "neutral" };
  if (needsReply(l) && waitMinutes(l, now) >= sla)
    return { label: "Resposta atrasada", tone: "danger" };
  if (overdue(l, now)) return { label: "Retorno vencido", tone: "warning" };
  if (!l.owner) return { label: "Sem responsável", tone: "warning" };
  if (needsReply(l)) return { label: "Aguardando resposta", tone: "warning" };
  return { label: "Em acompanhamento", tone: "success" };
}
export function elapsed(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 1440)
    return `${Math.floor(minutes / 60)}h ${minutes % 60 ? `${minutes % 60}min` : ""}`;
  return `${Math.floor(minutes / 1440)}d ${Math.floor((minutes % 1440) / 60)}h`;
}
export const activeVehicles = (s: State) =>
  s.vehicles.filter((v) => v.status !== "Vendido");
export const publicVehicles = (s: State) =>
  s.vehicles.filter(
    (v) => v.published && !["Vendido", "Em preparação"].includes(v.status),
  );
export const vehicleExpenses = (s: State, id: string) =>
  s.expenses
    .filter((e) => e.vehicleId === id)
    .reduce((sum, e) => sum + e.amount, 0);
export const vehicleResult = (s: State, v: Vehicle) =>
  (v.status === "Vendido" ? v.soldPrice : v.price) -
  (v.origin === "Consignado" ? v.ownerValue : v.cost) -
  vehicleExpenses(s, v.id);
export const safeImage = (v: Vehicle) => {
  const src = v.photos?.[0] || v.image || "";
  return /^assets\/[\w.-]+$/.test(src)
    ? "/" + src
    : /^data:image\/(jpeg|png|webp);base64,/.test(src)
      ? src
      : "/assets/vehicle-placeholder.svg";
};
export function matchingVehicles(s: State, l: Lead) {
  const selected = s.vehicles.find((v) => v.id === l.vehicleId);
  return publicVehicles(s)
    .filter((v) => v.status === "Disponível" && v.id !== l.vehicleId)
    .sort(
      (a, b) =>
        Number(b.model === selected?.model) -
          Number(a.model === selected?.model) ||
        Math.abs(a.price - l.budget) - Math.abs(b.price - l.budget),
    )
    .slice(0, 3);
}
export function suggestion(s: State, l: Lead) {
  const v = s.vehicles.find((v) => v.id === l.vehicleId);
  const first = l.name.split(" ")[0];
  if (!v)
    return `Olá, ${first}! Qual modelo e faixa de valor você está procurando? Vou conferir as opções disponíveis.`;
  if (v.status !== "Disponível") {
    const other = matchingVehicles(s, l)[0];
    return `Olá, ${first}! O ${v.brand} ${v.model} (${v.id}) está ${v.status.toLowerCase()}.${other ? ` Temos o ${other.brand} ${other.model} ${other.year}, por ${money(other.price)}, disponível. Gostaria de conhecer?` : " Posso consultar outras opções para você?"}`;
  }
  return `Olá, ${first}! O ${v.brand} ${v.model} ${v.version}, ano ${v.year}, está disponível por ${money(v.price)}. Tem ${v.km.toLocaleString("pt-BR")} km e câmbio ${v.transmission.toLowerCase()}. ${l.tradeIn !== "Sem troca" ? "Podemos avaliar seu veículo de troca presencialmente. " : ""}Qual horário seria bom para conhecer o carro?`;
}
export function appendMessage(
  l: Lead,
  text: string,
  now: number,
  mode: "text" | "template" | "note",
): Lead {
  if (!text.trim()) throw new Error("Escreva a mensagem antes de continuar.");
  if (mode !== "note" && !l.owner)
    throw new Error("Atribua um responsável antes de responder.");
  if (mode !== "note" && l.optOut)
    throw new Error("Este contato pediu para não receber mensagens.");
  if (mode !== "note" && l.stage === "Concluído")
    throw new Error("Reabra o atendimento antes de responder.");
  if (mode === "text" && !windowOpen(l, now))
    throw new Error(
      "A janela de 24 horas encerrou. Selecione o exemplo de modelo.",
    );
  const at = new Date(now).toISOString();
  const m: Message = {
    id: crypto.randomUUID(),
    direction: mode === "note" ? "note" : "out",
    text: text.trim(),
    at,
    template: mode === "template",
  };
  return {
    ...l,
    messages: [...l.messages, m],
    stage:
      mode !== "note" && l.stage === "Novo contato" ? "Qualificando" : l.stage,
    events: [
      {
        at,
        text:
          mode === "note"
            ? "Nota interna adicionada."
            : "Resposta simulada registrada. Nenhuma mensagem enviada ao WhatsApp.",
      },
      ...l.events,
    ],
  };
}
export function schedule(
  l: Lead,
  action: string,
  date: string,
  now: number,
): Lead {
  if (!action.trim()) throw new Error("Descreva o próximo passo.");
  if (!Number.isFinite(Date.parse(date)) || Date.parse(date) <= now)
    throw new Error("Escolha uma data e hora futuras.");
  return {
    ...l,
    nextAction: action.trim(),
    dueAt: date,
    events: [
      {
        at: new Date(now).toISOString(),
        text: `Retorno agendado: ${action.trim()}`,
      },
      ...l.events,
    ],
  };
}
export const parseBRL = (value: string) => {
  const n = Number(
    value
      .replace(/[^\d,.-]/g, "")
      .replace(/\./g, "")
      .replace(",", "."),
  );
  return Number.isFinite(n) ? n : 0;
};
