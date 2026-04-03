import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { format, addDays } from "date-fns";

export type VendaPacoteFormBase = {
  patient_id: string;
  pacote_id: string;
  purchase_date: string;
  payment_status: string;
  notes: string;
};

export type VendaPacoteSavePayload = VendaPacoteFormBase & {
  total_sessions: number;
  expiration_date: string;
};

type PacienteOption = { id: string; full_name?: string };

type ModeloPacote = {
  id: string;
  name?: string;
  price: number;
  sessions_count: number;
  validity_days: number;
  status?: string;
};

export type VendaPacoteFormProps = {
  patients: PacienteOption[];
  modelos: ModeloPacote[];
  onSave: (data: VendaPacoteSavePayload) => void;
  onCancel: () => void;
};

export default function VendaPacoteForm({
  patients,
  modelos,
  onSave,
  onCancel,
}: VendaPacoteFormProps) {
  const [formData, setFormData] = useState<VendaPacoteFormBase>({
    patient_id: "",
    pacote_id: "",
    purchase_date: format(new Date(), "yyyy-MM-dd"),
    payment_status: "pendente",
    notes: "",
  });

  const [selectedModelo, setSelectedModelo] = useState<ModeloPacote | null>(
    null
  );

  const handleInputChange = <K extends keyof VendaPacoteFormBase>(
    field: K,
    value: VendaPacoteFormBase[K]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (field === "pacote_id") {
      const modelo = modelos.find((m) => m.id === value);
      setSelectedModelo(modelo ?? null);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedModelo) {
      alert("Selecione um modelo de pacote.");
      return;
    }

    const expiration_date = addDays(
      new Date(`${formData.purchase_date}T00:00:00`),
      selectedModelo.validity_days
    );

    const finalData: VendaPacoteSavePayload = {
      ...formData,
      total_sessions: selectedModelo.sessions_count,
      expiration_date: format(expiration_date, "yyyy-MM-dd"),
    };
    onSave(finalData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label>Paciente</Label>
        <Select
          value={formData.patient_id}
          onValueChange={(val) => handleInputChange("patient_id", val)}
          required
        >
          <SelectTrigger>
            <SelectValue placeholder="Selecione..." />
          </SelectTrigger>
          <SelectContent>
            {patients.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.full_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label>Modelo do Pacote</Label>
        <Select
          value={formData.pacote_id}
          onValueChange={(val) => handleInputChange("pacote_id", val)}
          required
        >
          <SelectTrigger>
            <SelectValue placeholder="Selecione..." />
          </SelectTrigger>
          <SelectContent>
            {modelos
              .filter((m) => m.status === "ativo")
              .map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.name} (R$ {m.price.toFixed(2)})
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
      </div>

      {selectedModelo ? (
        <div className="bg-slate-50 p-3 rounded-md text-sm">
          <p>
            <strong>Sessões:</strong> {selectedModelo.sessions_count}
          </p>
          <p>
            <strong>Validade:</strong> {selectedModelo.validity_days} dias
          </p>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Data da Compra</Label>
          <Input
            type="date"
            value={formData.purchase_date}
            onChange={(e) =>
              handleInputChange("purchase_date", e.target.value)
            }
            required
          />
        </div>
        <div>
          <Label>Status do Pagamento</Label>
          <Select
            value={formData.payment_status}
            onValueChange={(val) => handleInputChange("payment_status", val)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pendente">Pendente</SelectItem>
              <SelectItem value="pago">Pago</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div>
        <Label>Observações</Label>
        <Textarea
          value={formData.notes}
          onChange={(e) => handleInputChange("notes", e.target.value)}
        />
      </div>

      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit">Salvar Venda</Button>
      </div>
    </form>
  );
}
