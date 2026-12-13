import { describe, it, expect } from "vitest";
import { createSeed } from "./seed";
import {
  appendMessage,
  needsReply,
  overdue,
  priority,
  schedule,
  windowOpen,
  suggestion,
  matchingVehicles,
  publicVehicles,
  vehicleResult,
  parseBRL,
  waitMinutes,
} from "./logic";
const now = Date.parse("2026-12-12T15:00:00Z");
describe("prioridades e continuidade", () => {
  it("uma nova cobrança do cliente não reinicia o tempo sem resposta", () => {
    const l = createSeed(now).leads[0];
    const waiting = waitMinutes(l, now);
    l.messages.push({
      id: "again",
      direction: "in",
      text: "Ainda aguardo",
      at: new Date(now).toISOString(),
    });
    expect(waitMinutes(l, now)).toBe(waiting);
    expect(waiting).toBeGreaterThan(0);
  });
  it("coloca mensagem atrasada sem dono acima de conversa em acompanhamento", () => {
    const s = createSeed(now);
    expect(priority(s.leads[0], now, 15)).toBeGreaterThan(
      priority(s.leads[5], now, 15),
    );
  });
  it("uma nota interna não resolve a mensagem do cliente", () => {
    const l = createSeed(now).leads[0];
    expect(
      needsReply(appendMessage(l, "Precisa de retorno", now, "note")),
    ).toBe(true);
  });
  it("exige responsável antes de uma resposta", () => {
    const l = createSeed(now).leads[0];
    expect(() => appendMessage(l, "Olá", now, "text")).toThrow("responsável");
  });
  it("resposta resolve a espera mas preserva tarefa de retorno", () => {
    const l = { ...createSeed(now).leads[0], owner: "Rafael" };
    const result = appendMessage(l, "Olá", now, "text");
    expect(needsReply(result)).toBe(false);
    expect(overdue(result, now)).toBe(true);
  });
  it("bloqueia mensagem livre após 24h e permite modelo na simulação", () => {
    const l = createSeed(now).leads[3];
    expect(windowOpen(l, now)).toBe(false);
    expect(() => appendMessage(l, "Olá", now, "text")).toThrow("24 horas");
    expect(
      appendMessage(l, "Modelo exemplo", now, "template").messages.at(-1)
        ?.template,
    ).toBe(true);
  });
  it("bloqueia respostas para contato que não deseja mensagens", () => {
    const l = { ...createSeed(now).leads[1], optOut: true };
    expect(() => appendMessage(l, "Olá", now, "template")).toThrow(
      "não receber",
    );
    expect(() =>
      appendMessage(l, "Nota para a equipe", now, "note"),
    ).not.toThrow();
  });
  it("não permite retorno sem descrição ou no passado", () => {
    const l = createSeed(now).leads[0];
    expect(() =>
      schedule(l, "", new Date(now + 60000).toISOString(), now),
    ).toThrow();
    expect(() =>
      schedule(l, "Ligar", new Date(now - 1).toISOString(), now),
    ).toThrow();
    expect(
      overdue(
        schedule(l, "Ligar", new Date(now + 60000).toISOString(), now),
        now,
      ),
    ).toBe(false);
  });
  it("atendimento concluído não fica na fila nem aceita resposta sem reabrir", () => {
    const l = { ...createSeed(now).leads[1], stage: "Concluído" as const };
    expect(needsReply(l)).toBe(false);
    expect(overdue(l, now)).toBe(false);
    expect(() => appendMessage(l, "Olá", now, "text")).toThrow("Reabra");
  });
});
describe("estoque, assistente e financeiro", () => {
  it("não oferece carro vendido como disponível e sugere somente alternativas disponíveis", () => {
    const s = createSeed(now),
      l = s.leads[0],
      v = s.vehicles.find((v) => v.id === l.vehicleId)!;
    v.status = "Vendido";
    expect(suggestion(s, l)).toContain("vendido");
    expect(suggestion(s, l)).not.toContain(
      `${v.version}, ano ${v.year}, está disponível`,
    );
    expect(matchingVehicles(s, l).every((v) => v.status === "Disponível")).toBe(
      true,
    );
    expect(publicVehicles(s).some((x) => x.id === v.id)).toBe(false);
  });
  it("desconta valor do proprietário uma vez, inclusive depois do acerto", () => {
    const s = createSeed(now),
      v = s.vehicles.find((v) => v.id === "TK-011")!;
    expect(vehicleResult(s, v)).toBe(4250);
    v.ownerPaid = true;
    expect(vehicleResult(s, v)).toBe(4250);
  });
  it("interpreta o preço retornado pelo provedor", () => {
    expect(parseBRL("R$ 119.329,00")).toBe(119329);
    expect(parseBRL("R$ 39.842,51")).toBe(39842.51);
  });
});
