import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Pencil, Trash2, X, Check } from "lucide-react";
import { ConvenioServico } from "@/entities/ConvenioServico";

export type ConvenioListItem = {
  id: string;
  nome_convenio?: string;
  nome_empresa?: string;
};

export type ServiceConveniosService = {
  id: string;
  name?: string;
  valor_total?: number;
  price?: number;
  valor_clinica?: number;
  valor_prestador?: number;
};

type ConvenioServicoRow = {
  id: string;
  convenio_id: string;
  valor_total?: number;
  valor_clinica?: number;
  valor_prestador?: number;
};

type FormState = {
  convenio_id: string;
  valor_total: string;
  valor_clinica: string;
};

export type ServiceConveniosModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  service: ServiceConveniosService | null | undefined;
  convenios: ConvenioListItem[];
  clinicId: string;
};

export default function ServiceConveniosModal({
  open,
  onOpenChange,
  service,
  convenios,
  clinicId,
}: ServiceConveniosModalProps) {
  const [convenioServicos, setConvenioServicos] = useState<ConvenioServicoRow[]>(
    []
  );
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormState>({
    convenio_id: "",
    valor_total: "",
    valor_clinica: "",
  });

  const loadConvenioServicos = async () => {
    if (!service) return;
    setLoading(true);
    const data = (await ConvenioServico.filter({
      clinica_id: clinicId,
      service_id: service.id,
    })) as ConvenioServicoRow[];
    setConvenioServicos(data);
    setLoading(false);
  };

  useEffect(() => {
    if (open && service) void loadConvenioServicos();
  }, [open, service?.id, clinicId]);

  const getConvenioName = (id: string) => {
    const c = convenios.find((x) => x.id === id);
    const name = c?.nome_convenio || c?.nome_empresa || id;
    return name === "med_corporate" ? "MED CORPORATE" : name;
  };

  const valorPrestador = (vt: string, vc: string) => {
    const t = parseFloat(vt) || 0;
    const c = parseFloat(vc) || 0;
    return Math.max(0, t - c);
  };

  const handleSave = async () => {
    if (!service) return;
    const vt = parseFloat(formData.valor_total);
    const vc = parseFloat(formData.valor_clinica) || 0;
    if (!formData.convenio_id || !vt || vt <= 0) return;
    if (vc > vt) {
      alert("Valor Clínica não pode ser maior que o Valor Total.");
      return;
    }

    const payload = {
      clinica_id: clinicId,
      convenio_id: formData.convenio_id,
      service_id: service.id,
      valor_total: vt,
      valor_clinica: vc,
      valor_prestador: Math.max(0, vt - vc),
    };

    if (editingId) {
      await ConvenioServico.update(editingId, payload);
    } else {
      await ConvenioServico.create(payload);
    }

    setShowAddForm(false);
    setEditingId(null);
    setFormData({ convenio_id: "", valor_total: "", valor_clinica: "" });
    void loadConvenioServicos();
  };

  const handleEdit = (cs: ConvenioServicoRow) => {
    setEditingId(cs.id);
    setFormData({
      convenio_id: cs.convenio_id,
      valor_total: String(cs.valor_total ?? ""),
      valor_clinica: String(cs.valor_clinica ?? ""),
    });
    setShowAddForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Remover vínculo com este convênio?")) return;
    await ConvenioServico.delete(id);
    void loadConvenioServicos();
  };

  const handleCancel = () => {
    setShowAddForm(false);
    setEditingId(null);
    setFormData({ convenio_id: "", valor_total: "", valor_clinica: "" });
  };

  const linkedIds = convenioServicos.map((cs) => cs.convenio_id);
  const availableConvenios = editingId
    ? convenios
    : convenios.filter((c) => !linkedIds.includes(c.id));

  const fmt = (v: number | string | undefined | null) =>
    (v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[#007066]">Convênios</DialogTitle>
        </DialogHeader>

        <p className="text-sm text-slate-600 font-medium">
          Procedimento:{" "}
          <span className="text-slate-900">{service?.name}</span>
        </p>

        {showAddForm && (
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
            <p className="font-medium text-sm text-slate-700">
              {editingId ? "Editar vínculo" : "Vincular Convênio"}
            </p>
            <div>
              <Label className="text-xs">Convênio *</Label>
              <Select
                value={formData.convenio_id}
                onValueChange={(v) =>
                  setFormData((p) => ({ ...p, convenio_id: v }))
                }
                disabled={!!editingId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o convênio..." />
                </SelectTrigger>
                <SelectContent>
                  {availableConvenios.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.nome_convenio}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Valor Total (R$) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0,00"
                  value={formData.valor_total}
                  onChange={(e) => {
                    const vt = e.target.value;
                    setFormData((p) => ({ ...p, valor_total: vt }));
                  }}
                />
              </div>
              <div>
                <Label className="text-xs">Valor Clínica (R$)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0,00"
                  value={formData.valor_clinica}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, valor_clinica: e.target.value }))
                  }
                />
              </div>
              <div>
                <Label className="text-xs text-slate-500">Valor Prestador</Label>
                <Input
                  readOnly
                  className="bg-slate-100 text-slate-600 cursor-not-allowed"
                  value={valorPrestador(
                    formData.valor_total,
                    formData.valor_clinica
                  ).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button size="sm" variant="outline" onClick={handleCancel}>
                <X className="w-3 h-3 mr-1" />
                Cancelar
              </Button>
              <Button
                size="sm"
                className="bg-[#007066] hover:bg-[#005a52]"
                onClick={() => void handleSave()}
                disabled={!formData.convenio_id || !formData.valor_total}
              >
                <Check className="w-3 h-3 mr-1" />
                {editingId ? "Salvar" : "Vincular"}
              </Button>
            </div>
          </div>
        )}

        {!showAddForm && (
          <div className="flex justify-end">
            <Button
              size="sm"
              className="bg-[#007066] hover:bg-[#005a52]"
              onClick={() => setShowAddForm(true)}
              disabled={availableConvenios.length === 0}
            >
              <Plus className="w-4 h-4 mr-1" />
              Vincular Convênio
            </Button>
          </div>
        )}

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Convênio</TableHead>
              <TableHead className="text-right">Valor Total</TableHead>
              <TableHead className="text-right">Clínica</TableHead>
              <TableHead className="text-right">Prestador</TableHead>
              <TableHead className="w-16"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow className="bg-slate-50">
              <TableCell className="font-medium text-slate-700">
                Particular
              </TableCell>
              <TableCell className="text-right font-semibold">
                {fmt(service?.valor_total ?? service?.price)}
              </TableCell>
              <TableCell className="text-right">
                {fmt(service?.valor_clinica)}
              </TableCell>
              <TableCell className="text-right">
                {fmt(service?.valor_prestador)}
              </TableCell>
              <TableCell></TableCell>
            </TableRow>
            {loading ? (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="text-center py-6 text-slate-400"
                >
                  Carregando...
                </TableCell>
              </TableRow>
            ) : (
              [...convenioServicos]
                .sort((a, b) => {
                  const nameA = getConvenioName(a.convenio_id);
                  const nameB = getConvenioName(b.convenio_id);
                  if (nameA === "MED CORPORATE") return -1;
                  if (nameB === "MED CORPORATE") return 1;
                  return nameA.localeCompare(nameB);
                })
                .map((cs) => (
                  <TableRow key={cs.id}>
                    <TableCell className="font-medium text-[#007066]">
                      {getConvenioName(cs.convenio_id)}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {fmt(cs.valor_total)}
                    </TableCell>
                    <TableCell className="text-right">
                      {fmt(cs.valor_clinica)}
                    </TableCell>
                    <TableCell className="text-right">
                      {fmt(cs.valor_prestador)}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1 justify-end">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => handleEdit(cs)}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-red-500 hover:text-red-700"
                          onClick={() => void handleDelete(cs.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
            )}
            {!loading && convenioServicos.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className="text-center py-4 text-slate-400"
                >
                  Nenhum convênio vinculado
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </DialogContent>
    </Dialog>
  );
}
