import { useState } from "react";
import { useStore } from "../store";
import type { Vehicle } from "../domain/types";
import { localDay, money } from "../domain/logic";
import { sellVehicle } from "../domain/sales";

export function SaleForm({
  vehicle,
  leadId,
  onClose,
}: {
  vehicle?: Vehicle;
  leadId?: string;
  onClose: () => void;
}) {
  const { update, notify } = useStore();
  const [error, setError] = useState("");
  if (!vehicle || vehicle.status === "Vendido")
    return (
      <>
        <p role="alert" className="error">
          {vehicle
            ? vehicle.id + " já foi vendido. Confira o veículo vinculado."
            : "É necessário vincular um veículo para registrar a venda."}
        </p>
        <button className="btn" onClick={onClose}>
          Voltar
        </button>
      </>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fields = new FormData(e.currentTarget);
        try {
          update((s) =>
            sellVehicle(
              s,
              vehicle.id,
              Number(fields.get("price")),
              String(fields.get("date")),
              leadId,
            ),
          );
          onClose();
          notify(
            leadId
              ? "Atendimento concluído. Venda registrada e anúncio retirado."
              : "Venda registrada. Veículo retirado da vitrine.",
          );
        } catch (err) {
          setError((err as Error).message);
        }
      }}
    >
      <p>
        <b>
          {vehicle.brand} {vehicle.model} {vehicle.year}
        </b>{" "}
        · {vehicle.id} · {vehicle.plate}
      </p>
      <label>
        Valor final (R$)
        <input
          type="number"
          name="price"
          required
          min={1}
          max={10000000}
          step="0.01"
          defaultValue={vehicle.price}
        />
      </label>
      <label>
        Data da venda
        <input
          type="date"
          name="date"
          required
          min={vehicle.entered}
          max={localDay()}
          defaultValue={localDay()}
        />
      </label>
      <p className="note">
        A venda entra no financeiro e a unidade sai da vitrine.{" "}
        {leadId &&
          "O atendimento será concluído e o retorno pendente será removido."}
      </p>
      {vehicle.ownerPaid && (
        <p>
          Acerto de {money(vehicle.ownerValue)} já pago a {vehicle.owner}.
          Nenhum novo valor a pagar.
        </p>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button className="btn" type="button" onClick={onClose}>
          Cancelar
        </button>
        <button className="btn primary">
          {leadId ? "Confirmar venda e concluir" : "Confirmar venda"}
        </button>
      </div>
    </form>
  );
}
