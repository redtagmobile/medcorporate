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
import { Checkbox } from "@/components/ui/checkbox";
import { Save, X } from "lucide-react";

export type ContaPagarFormState = {
  description: string;
  category: string;
  supplier: string;
  amount: string | number;
  due_date: string;
  payment_date: string;
  payment_method: string;
  status: string;
  recurrent: boolean;
  recurrence_type: string;
  notes: string;
};

export type ContaPagarFormProps = {
  conta?: Partial<ContaPagarFormState> | null;
  onSave: (data: ContaPagarFormState) => void;
  onCancel: () => void;
};

export default function ContaPagarForm({
  conta,
  onSave,
  onCancel,
}: ContaPagarFormProps) {
  const [formData, setFormData] = useState<ContaPagarFormState>({
    description: conta?.description || "",
    category: conta?.category || "outros",
    supplier: conta?.supplier || "",
    amount: conta?.amount ?? "",
    due_date: conta?.due_date || "",
    payment_date: conta?.payment_date || "",
    payment_method: conta?.payment_method || "",
    status: conta?.status || "pendente",
    recurrent: conta?.recurrent || false,
    recurrence_type: conta?.recurrence_type || "mensal",
    notes: conta?.notes || "",
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  const handleChange = <K extends keyof ContaPagarFormState>(
    field: K,
    value: ContaPagarFormState[K]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label>Descrição *</Label>
          <Input
            value={formData.description}
            onChange={(e) => handleChange("description", e.target.value)}
            placeholder="Ex: Aluguel do consultório"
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
              <SelectItem value="aluguel">Aluguel</SelectItem>
              <SelectItem value="salarios">Salários</SelectItem>
              <SelectItem value="fornecedores">Fornecedores</SelectItem>
              <SelectItem value="impostos">Impostos</SelectItem>
              <SelectItem value="utilities">Contas (Água, Luz, etc)</SelectItem>
              <SelectItem value="equipamentos">Equipamentos</SelectItem>
              <SelectItem value="marketing">Marketing</SelectItem>
              <SelectItem value="outros">Outros</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label>Fornecedor/Beneficiário</Label>
          <Input
            value={formData.supplier}
            onChange={(e) => handleChange("supplier", e.target.value)}
            placeholder="Nome do fornecedor"
          />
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
              <SelectItem value="pago">Pago</SelectItem>
              <SelectItem value="atrasado">Atrasado</SelectItem>
              <SelectItem value="cancelado">Cancelado</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {formData.status === "pago" && (
          <>
            <div>
              <Label>Data do Pagamento</Label>
              <Input
                type="date"
                value={formData.payment_date}
                onChange={(e) => handleChange("payment_date", e.target.value)}
              />
            </div>

            <div>
              <Label>Método de Pagamento</Label>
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
                  <SelectItem value="cheque">Cheque</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        )}
      </div>

      <div className="flex items-center space-x-2">
        <Checkbox
          checked={formData.recurrent}
          onCheckedChange={(checked) =>
            handleChange("recurrent", checked === true)
          }
        />
        <Label>Conta recorrente</Label>
      </div>

      {formData.recurrent && (
        <div>
          <Label>Tipo de Recorrência</Label>
          <Select
            value={formData.recurrence_type}
            onValueChange={(val) => handleChange("recurrence_type", val)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="mensal">Mensal</SelectItem>
              <SelectItem value="trimestral">Trimestral</SelectItem>
              <SelectItem value="semestral">Semestral</SelectItem>
              <SelectItem value="anual">Anual</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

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
          className="bg-gradient-to-r from-blue-600 to-blue-700"
        >
          <Save className="w-4 h-4 mr-2" />
          Salvar
        </Button>
      </div>
    </form>
  );
}
