export type VehicleStatus =
  "Disponível" | "Em negociação" | "Reservado" | "Em preparação" | "Vendido";
export interface Vehicle {
  id: string;
  brand: string;
  model: string;
  version: string;
  year: number;
  km: number;
  price: number;
  cost: number;
  origin: "Próprio" | "Consignado";
  channel: "Varejo" | "Repasse";
  status: VehicleStatus;
  entered: string;
  image: string;
  photos: string[];
  color: string;
  plate: string;
  transmission: string;
  fuel: string;
  owner: string;
  ownerValue: number;
  ownerPaid: boolean;
  saleLeadId?: string;
  soldPrice: number;
  soldDate: string;
  published: boolean;
  description: string;
  notes: string;
  history: {
    date: string;
    text: string;
    settlement?: {
      kind: "payment" | "retain" | "refund";
      owner: string;
      amount: number;
      operator?: string;
      reason?: string;
    };
  }[];
}
export interface Expense {
  id: string;
  vehicleId: string;
  description: string;
  amount: number;
  date: string;
}
export type Stage =
  | "Novo contato"
  | "Qualificando"
  | "Visita agendada"
  | "Proposta"
  | "Concluído";
export interface Message {
  id: string;
  direction: "in" | "out" | "note";
  text: string;
  at: string;
  template?: boolean;
}
export interface Lead {
  id: string;
  name: string;
  initials: string;
  source: string;
  vehicleId: string;
  budget: number;
  tradeIn: string;
  owner: string;
  stage: Stage;
  messages: Message[];
  nextAction: string;
  dueAt: string;
  optOut: boolean;
  closeReason: string;
  events: { at: string; text: string }[];
}
export interface State {
  version: 2;
  vehicles: Vehicle[];
  expenses: Expense[];
  leads: Lead[];
  favorites: string[];
  slaMinutes: number;
}
export type Route =
  | "visao"
  | "atendimento"
  | "retornos"
  | "estoque"
  | "financeiro"
  | "fipe"
  | "conexoes"
  | "vitrine";
