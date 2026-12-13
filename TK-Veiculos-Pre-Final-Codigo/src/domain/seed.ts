import { initialState as previousSeed } from "../../legacy/data.js";
import type { Lead, State, Vehicle, Expense } from "./types";
export const STORE_KEY = "tk-central-v2";
export const SELLERS_URL = "https://tk-veiculos.vercel.app/";
export const OWNERS = ["Rafael", "Camila", "Bruno"];
export function createSeed(now = Date.now()): State {
  const previous = previousSeed();
  const ago = (minutes: number) =>
    new Date(now - minutes * 60000).toISOString();
  const raw = [
    [
      "L01",
      "Mariana Costa",
      "MC",
      "Vitrine TK",
      "TK-003",
      35000,
      "Celta 2010",
      "",
      64,
      "Vocês ainda têm o Celta vermelho? Consigo ir aí hoje?",
      18,
      "Confirmar disponibilidade e sugerir horário",
    ],
    [
      "L02",
      "Pedro Almeida",
      "PA",
      "WhatsApp",
      "TK-001",
      70000,
      "Sem troca",
      "Rafael",
      38,
      "O Onix é manual? Qual o valor à vista?",
      0,
      "",
    ],
    [
      "L03",
      "Juliana Santos",
      "JS",
      "Indicação",
      "TK-002",
      60000,
      "Moto para avaliação",
      "Camila",
      170,
      "Consegue me retornar sobre a avaliação da minha moto?",
      90,
      "Retornar sobre o veículo de troca",
    ],
    [
      "L04",
      "Carlos Oliveira",
      "CO",
      "WhatsApp",
      "TK-009",
      68000,
      "Gol 2015",
      "Bruno",
      1560,
      "Gostei do Onix, mas preciso conversar com minha esposa.",
      60,
      "Retomar interesse e oferecer visita",
    ],
    [
      "L05",
      "Ana Beatriz",
      "AB",
      "Vitrine TK",
      "TK-007",
      32000,
      "Sem troca",
      "Camila",
      8,
      "Pode me mandar mais detalhes desse Celta?",
      0,
      "",
    ],
    [
      "L06",
      "Roberto Lima",
      "RL",
      "WhatsApp",
      "TK-006",
      62000,
      "Sem troca",
      "Rafael",
      120,
      "Combinado, amanhã às 10h está ótimo.",
      -1080,
      "Confirmar visita na loja",
    ],
    [
      "L07",
      "Fernanda Souza",
      "FS",
      "Indicação",
      "TK-004",
      65000,
      "Palio 2014",
      "Bruno",
      360,
      "Estou esperando a proposta. Me avisa quando tiver.",
      30,
      "Apresentar proposta após revisão",
    ],
    [
      "L08",
      "Lucas Pereira",
      "LP",
      "WhatsApp",
      "TK-005",
      27000,
      "Sem troca",
      "",
      18,
      "Esse carro de repasse já foi vendido?",
      0,
      "",
    ],
  ] as const;
  const leads: Lead[] = raw.map((r, i) => ({
    id: r[0],
    name: r[1],
    initials: r[2],
    source: r[3],
    vehicleId: r[4],
    budget: r[5],
    tradeIn: r[6],
    owner: r[7],
    stage:
      i === 5
        ? "Visita agendada"
        : i === 6
          ? "Proposta"
          : i === 2 || i === 3
            ? "Qualificando"
            : "Novo contato",
    messages: [
      {
        id: `${r[0]}-0`,
        direction: "in",
        text: `Olá! Tenho interesse no ${i === 0 || i === 4 || i === 7 ? "Celta" : "carro do anúncio"}.`,
        at: ago(r[8] + 30),
      },
      ...(i === 2 || i === 3 || i === 5 || i === 6
        ? [
            {
              id: `${r[0]}-1`,
              direction: "out" as const,
              text: "Olá! Vou conferir os detalhes da unidade e retorno por aqui.",
              at: ago(r[8] + 20),
            },
          ]
        : []),
      { id: `${r[0]}-2`, direction: "in", text: r[9], at: ago(r[8]) },
      ...(i === 3 || i === 5
        ? [
            {
              id: `${r[0]}-3`,
              direction: "out" as const,
              text:
                i === 5
                  ? "Sua visita está agendada. Até lá!"
                  : "Combinado! Podemos continuar quando vocês preferirem.",
              at: ago(r[8] - 10),
            },
          ]
        : []),
    ],
    nextAction: r[11],
    dueAt: r[10] ? ago(r[10]) : "",
    optOut: false,
    closeReason: "",
    events: [{ at: ago(r[8] + 30), text: "Contato de demonstração criado." }],
  }));
  return {
    version: 2,
    vehicles: previous.vehicles as unknown as Vehicle[],
    expenses: previous.expenses as Expense[],
    leads,
    favorites: [],
    slaMinutes: 15,
  };
}
export function loadState(): State {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
    if (
      saved?.version === 2 &&
      Array.isArray(saved.leads) &&
      Array.isArray(saved.vehicles) &&
      Array.isArray(saved.expenses) &&
      Array.isArray(saved.favorites) &&
      saved.slaMinutes > 0
    )
      return saved;
  } catch {
    /* Recover a corrupted local demonstration. */
  }
  const seed = createSeed();
  try {
    const previous = JSON.parse(
      localStorage.getItem("tk-veiculos-preview-v1") || "null",
    );
    if (
      previous?.version === 1 &&
      Array.isArray(previous.vehicles) &&
      Array.isArray(previous.expenses)
    ) {
      seed.vehicles = previous.vehicles;
      seed.expenses = previous.expenses;
      seed.favorites = previous.favorites || [];
    }
  } catch {
    /* Preserve the v1 store without overwriting it. */
  }
  return seed;
}
