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
import { Save, X } from "lucide-react";

export type ContaReceberFormState = {
  patient_id: string;
  description: string;
  category: string;
  amount: string | number;
  due_date: string;
  payment_date: string;
  payment_method: string;
  status: string;
  notes: string;
};

export type PatientOption = { id: string; full_name?: string };

export type ContaReceberFormProps = {
  conta?: Partial<ContaReceberFormState> | null;
  patients?: PatientOption[];
  onSave: (data: ContaReceberFormState) => void;
  onCancel: () => void;
};

const NO_PATIENT = "__none__";

export default function ContaReceberForm({
  conta,
  patients,
  onSave,
  onCancel,
}: ContaReceberFormProps) {
  const [formData, setFormData] = useState<ContaReceberFormState>({
    patient_id: conta?.patient_id || "",
    description: conta?.description || "",
    category: conta?.category || "outros",
    amount: conta?.amount ?? "",
    due_date: conta?.due_date || "",
    payment_date: conta?.payment_date || "",
    payment_method: conta?.payment_method || "",
    status: conta?.status || "pendente",
    notes: conta?.notes || "",
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      patient_id:
        formData.patient_id === NO_PATIENT ? "" : formData.patient_id,
    });
  };

  const handleChange = <K extends keyof ContaReceberFormState>(
    field: K,
    value: ContaReceberFormState[K]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const patientSelectValue = formData.patient_id || NO_PATIENT;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label>Descrição *</Label>
          <Input
            value={formData.description}
            onChange={(e) => handleChange("description", e.target.value)}
            placeholder="Ex: Consulta Dr. João"
            required
          />
        </div>

        <div>
          <Label>Categoria *</Label>
          <Select
            value={formData.category}
            onValueChange={(val) => handleChange("category", val)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="consulta">Consulta</SelectItem>
              <SelectItem value="procedimento">Procedimento</SelectItem>
              <SelectItem value="convenio">Convênio</SelectItem>
              <SelectItem value="pacote">Pacote</SelectItem>
              <SelectItem value="outros">Outros</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label>Paciente (opcional)</Label>
          <Select
            value={patientSelectValue}
            onValueChange={(val) =>
              handleChange("patient_id", val === NO_PATIENT ? "" : val)
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_PATIENT}>Nenhum</SelectItem>
              {patients?.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.full_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label>Valor (R$) *</Label>
          <Input
            type="number"
            step="0.01"
            value={formData.amount}
            onChange={(e) => handleChange("amount", e.target.value)}
            placeholder="0.00"
            required
          />
        </div>

        <div>
          <Label>Data de Vencimento *</Label>
          <Input
            type="date"
            value={formData.due_date}
            onChange={(e) => handleChange("due_date", e.target.value)}
            required
          />
        </div>

        <div>
          <Label>Status *</Label>
          <Select
            value={formData.status}
            onValueChange={(val) => handleChange("status", val)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pendente">Pendente</SelectItem>
              <SelectItem value="recebido">Recebido</SelectItem>
              <SelectItem value="atrasado">Atrasado</SelectItem>
              <SelectItem value="cancelado">Cancelado</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {formData.status === "recebido" && (
          <>
            <div>
              <Label>Data do Recebimento</Label>
              <Input
                type="date"
                value={formData.payment_date}
                onChange={(e) => handleChange("payment_date", e.target.value)}
              />
            </div>

            <div>
              <Label>Método de Recebimento</Label>
              <Select
                value={formData.payment_method}
                onValueChange={(val) => handleChange("payment_method", val)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dinheiro">Dinheiro</SelectItem>
                  <SelectItem value="cartao">Cartão</SelectItem>
                  <SelectItem value="pix">PIX</SelectItem>
                  <SelectItem value="transferencia">Transferência</SelectItem>
                  <SelectItem value="boleto">Boleto</SelectItem>
                  <SelectItem value="convenio">Convênio</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}
      </div>

      <div>
        <Label>Observações</Label>
        <Textarea
          value={formData.notes}
          onChange={(e) => handleChange("notes", e.target.value)}
          placeholder="Observações adicionais..."
          rows={3}
        />
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          <X className="w-4 h-4 mr-2" />
          Cancelar
        </Button>
        <Button
          type="submit"
          className="bg-gradient-to-r from-green-600 to-green-700"
        >
          <Save className="w-4 h-4 mr-2" />
          Salvar
        </Button>
      </div>
    </form>
  );
}
