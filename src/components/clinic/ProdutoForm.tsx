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

export type ProdutoFormState = {
  name: string;
  description: string;
  category: string;
  unit: string;
  price: string | number;
  cost: string | number;
  stock_quantity: string | number;
  min_stock: string | number;
  barcode: string;
  supplier: string;
  status: string;
  notes: string;
};

export type ProdutoFormProps = {
  produto?: Partial<ProdutoFormState> | null;
  onSave: (data: ProdutoFormState) => void;
  onCancel: () => void;
};

export default function ProdutoForm({
  produto,
  onSave,
  onCancel,
}: ProdutoFormProps) {
  const [formData, setFormData] = useState<ProdutoFormState>({
    name: produto?.name || "",
    description: produto?.description || "",
    category: produto?.category || "outros",
    unit: produto?.unit || "unidade",
    price: produto?.price ?? "",
    cost: produto?.cost ?? "",
    stock_quantity: produto?.stock_quantity ?? 0,
    min_stock: produto?.min_stock ?? 0,
    barcode: produto?.barcode || "",
    supplier: produto?.supplier || "",
    status: produto?.status || "ativo",
    notes: produto?.notes || "",
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  const handleChange = <K extends keyof ProdutoFormState>(
    field: K,
    value: ProdutoFormState[K]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label>Nome do Produto *</Label>
          <Input
            value={formData.name}
            onChange={(e) => handleChange("name", e.target.value)}
            placeholder="Ex: Creme Hidratante"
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
              <SelectItem value="medicamento">Medicamento</SelectItem>
              <SelectItem value="suplemento">Suplemento</SelectItem>
              <SelectItem value="cosmetico">Cosmético</SelectItem>
              <SelectItem value="equipamento">Equipamento</SelectItem>
              <SelectItem value="material">Material</SelectItem>
              <SelectItem value="outros">Outros</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label>Preço de Venda (R$) *</Label>
          <Input
            type="number"
            step="0.01"
            value={formData.price}
            onChange={(e) => handleChange("price", e.target.value)}
            placeholder="0.00"
            required
          />
        </div>

        <div>
          <Label>Custo (R$)</Label>
          <Input
            type="number"
            step="0.01"
            value={formData.cost}
            onChange={(e) => handleChange("cost", e.target.value)}
            placeholder="0.00"
          />
        </div>

        <div>
          <Label>Quantidade em Estoque</Label>
          <Input
            type="number"
            value={formData.stock_quantity}
            onChange={(e) => handleChange("stock_quantity", e.target.value)}
            placeholder="0"
          />
        </div>

        <div>
          <Label>Estoque Mínimo (Alerta)</Label>
          <Input
            type="number"
            value={formData.min_stock}
            onChange={(e) => handleChange("min_stock", e.target.value)}
            placeholder="0"
          />
        </div>

        <div>
          <Label>Código de Barras</Label>
          <Input
            value={formData.barcode}
            onChange={(e) => handleChange("barcode", e.target.value)}
            placeholder="Ex: 7891234567890"
          />
        </div>

        <div>
          <Label>Fornecedor</Label>
          <Input
            value={formData.supplier}
            onChange={(e) => handleChange("supplier", e.target.value)}
            placeholder="Nome do fornecedor"
          />
        </div>

        <div>
          <Label>Unidade</Label>
          <Select
            value={formData.unit}
            onValueChange={(val) => handleChange("unit", val)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="unidade">Unidade</SelectItem>
              <SelectItem value="mg">mg (miligrama)</SelectItem>
              <SelectItem value="ml">ml (mililitro)</SelectItem>
              <SelectItem value="g">g (grama)</SelectItem>
              <SelectItem value="L">L (litro)</SelectItem>
              <SelectItem value="comprimido">Comprimido</SelectItem>
              <SelectItem value="capsula">Cápsula</SelectItem>
              <SelectItem value="ampola">Ampola</SelectItem>
              <SelectItem value="frasco">Frasco</SelectItem>
              <SelectItem value="caixa">Caixa</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label>Status</Label>
          <Select
            value={formData.status}
            onValueChange={(val) => handleChange("status", val)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ativo">Ativo</SelectItem>
              <SelectItem value="inativo">Inativo</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label>Descrição</Label>
        <Textarea
          value={formData.description}
          onChange={(e) => handleChange("description", e.target.value)}
          placeholder="Descrição detalhada do produto..."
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
