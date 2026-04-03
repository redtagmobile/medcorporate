import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Save, X, DollarSign, UserCheck, Building2, Plus, Trash2, Info, Link2 } from "lucide-react";

export type ConvenioOption = { id: string; nome_convenio: string };

export type ServiceFormProfessional = {
  id: string;
  full_name?: string;
  specialty?: string;
  user_category?: string;
};

export type ServiceForEdit = {
  name?: string;
  specialty?: string;
  classe?: string;
  categoria?: string;
  obs?: string;
  status?: string;
  professionals?: string[];
  valor_total?: number | string;
  valor_clinica?: number | string;
};

type ProcRow = {
  name: string;
  specialty: string;
  classe: string;
  categoria: string;
  obs: string;
  status: string;
  professionals: string[];
  valor_total: number | string;
  valor_clinica: number | string;
  vincularMedCorporate: boolean;
  valor_med_corporate: number | string;
  valor_clinica_med: number | string;
};

export type ServiceEditSavePayload = {
  name: string;
  specialty: string;
  classe: string;
  categoria: string;
  obs: string;
  status: string;
  professionals: string[];
};

export type ServiceCreateRowPayload = {
  name: string;
  specialty: string;
  classe: string;
  categoria: string;
  obs: string;
  status: string;
  professionals: string[];
  convenio: string;
  particular: { valor_total: number; valor_clinica: number; valor_prestador: number };
  medCorporate: { valor_total: number; valor_clinica: number; valor_prestador: number } | null;
};

export type ServiceFormSavePayload =
  | ServiceEditSavePayload
  | { _creation: ServiceCreateRowPayload[] };

const emptyProc = (): ProcRow => ({
  name: "",
  specialty: "",
  classe: "",
  categoria: "",
  obs: "",
  status: "ativo",
  professionals: [],
  valor_total: "",
  valor_clinica: "",
  vincularMedCorporate: false,
  valor_med_corporate: "",
  valor_clinica_med: "",
});

const parseMoney = (masked: string): number | "" => {
  const digits = String(masked).replace(/\D/g, "");
  return digits ? parseFloat(digits) / 100 : "";
};

const formatMoney = (val: number | string | undefined | null): string => {
  if (val === "" || val === undefined || val === null) return "";
  const num = parseFloat(String(val));
  if (isNaN(num)) return "";
  return num.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const calcPrestador = (vt: number | string, vc: number | string): number =>
  Math.max(0, (parseFloat(String(vt)) || 0) - (parseFloat(String(vc)) || 0));

type ServiceFormProps = {
  service?: ServiceForEdit | null;
  professionals?: ServiceFormProfessional[];
  convenios?: ConvenioOption[];
  onSave: (payload: ServiceFormSavePayload) => void;
  onCancel: () => void;
};

export default function ServiceForm({
  service,
  professionals = [],
  convenios = [],
  onSave,
  onCancel,
}: ServiceFormProps) {
  const isEditing = !!service;

  const [convenioSelecionado, setConvenioSelecionado] = useState("particular");

  const [procedimentos, setProcedimentos] = useState<ProcRow[]>([
    isEditing && service
      ? {
          ...emptyProc(),
          name: service.name || "",
          specialty: service.specialty || "",
          classe: service.classe || "",
          categoria: service.categoria || "",
          obs: service.obs || "",
          status: service.status || "ativo",
          professionals: service.professionals || [],
          valor_total: service.valor_total ?? "",
          valor_clinica: service.valor_clinica ?? "",
        }
      : emptyProc(),
  ]);

  const updateProc = (idx: number, field: keyof ProcRow, value: ProcRow[keyof ProcRow]) =>
    setProcedimentos((prev) => prev.map((p, i) => (i === idx ? { ...p, [field]: value } : p)));

  const toggleProfissional = (idx: number, profId: string) => {
    setProcedimentos((prev) =>
      prev.map((p, i) => {
        if (i !== idx) return p;
        const profs = p.professionals || [];
        return {
          ...p,
          professionals: profs.includes(profId)
            ? profs.filter((x) => x !== profId)
            : [...profs, profId],
        };
      })
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    for (const proc of procedimentos) {
      if (!proc.name.trim()) {
        alert("Nome do procedimento é obrigatório.");
        return;
      }
      const vt = parseFloat(String(proc.valor_total)) || 0;
      const vc = parseFloat(String(proc.valor_clinica)) || 0;
      if (vt && vc > vt) {
        alert(`Valor Clínica não pode ser maior que Valor Total em "${proc.name}".`);
        return;
      }
      if (proc.vincularMedCorporate) {
        const vtm = parseFloat(String(proc.valor_med_corporate)) || 0;
        const vcm = parseFloat(String(proc.valor_clinica_med)) || 0;
        if (!vtm) {
          alert(`Informe o valor MED Corporate para "${proc.name}".`);
          return;
        }
        if (vcm > vtm) {
          alert(`Valor Clínica MED não pode ser maior que Valor Total MED em "${proc.name}".`);
          return;
        }
      }
    }

    if (isEditing) {
      const p = procedimentos[0];
      onSave({
        name: p.name,
        specialty: p.specialty,
        classe: p.classe,
        categoria: p.categoria,
        obs: p.obs,
        status: p.status,
        professionals: p.professionals,
      });
      return;
    }

    const toCreate: ServiceCreateRowPayload[] = procedimentos.map((p) => {
      const vt = parseFloat(String(p.valor_total)) || 0;
      const vc = parseFloat(String(p.valor_clinica)) || 0;
      const vtm = parseFloat(String(p.valor_med_corporate)) || 0;
      const vcm = parseFloat(String(p.valor_clinica_med)) || 0;
      return {
        name: p.name,
        specialty: p.specialty,
        classe: p.classe,
        categoria: p.categoria,
        obs: p.obs,
        status: p.status,
        professionals: p.professionals,
        convenio: convenioSelecionado,
        particular: { valor_total: vt, valor_clinica: vc, valor_prestador: calcPrestador(vt, vc) },
        medCorporate:
          p.vincularMedCorporate && vtm > 0
            ? { valor_total: vtm, valor_clinica: vcm, valor_prestador: calcPrestador(vtm, vcm) }
            : null,
      };
    });

    onSave({ _creation: toCreate });
  };

  const medicosProfissionais = professionals.filter(
    (p) => p.user_category !== "profissional_recepcao"
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {!isEditing && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="w-4 h-4" />
              Convênio do Procedimento
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={convenioSelecionado} onValueChange={setConvenioSelecionado}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione o convênio" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="particular">Particular</SelectItem>
                {convenios.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.nome_convenio}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-slate-500 mt-2 flex items-center gap-1">
              <Info className="w-3 h-3" />
              Somente convênios vinculados à sua clínica são exibidos.
            </p>
          </CardContent>
        </Card>
      )}

      {procedimentos.map((proc, idx) => (
        <Card key={idx}>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">
                {isEditing
                  ? "Editar Procedimento"
                  : `Procedimento ${procedimentos.length > 1 ? idx + 1 : ""}`}
              </CardTitle>
              {!isEditing && procedimentos.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-red-500 hover:text-red-700"
                  onClick={() => setProcedimentos((prev) => prev.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="w-4 h-4 mr-1" /> Remover
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Nome *</Label>
              <Input
                value={proc.name}
                onChange={(e) => updateProc(idx, "name", e.target.value)}
                placeholder="Ex: Consulta Cardiológica"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Especialidade</Label>
                <Input
                  value={proc.specialty}
                  onChange={(e) => updateProc(idx, "specialty", e.target.value)}
                  placeholder="Ex: Cardiologia"
                />
              </div>
              <div>
                <Label>Classe</Label>
                <Input
                  value={proc.classe}
                  onChange={(e) => updateProc(idx, "classe", e.target.value)}
                  placeholder="Ex: Consulta"
                />
              </div>
              <div>
                <Label>Categoria</Label>
                <Input
                  value={proc.categoria}
                  onChange={(e) => updateProc(idx, "categoria", e.target.value)}
                  placeholder="Ex: Ginecologia"
                />
              </div>
              <div>
                <Label>Status</Label>
                <Select value={proc.status} onValueChange={(v) => updateProc(idx, "status", v)}>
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

            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5" /> Valores
              </p>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label className="text-xs">Valor Total (R$)</Label>
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder="0,00"
                    value={formatMoney(proc.valor_total)}
                    onChange={(e) => updateProc(idx, "valor_total", parseMoney(e.target.value))}
                  />
                </div>
                <div>
                  <Label className="text-xs">Valor Clínica (R$)</Label>
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder="0,00"
                    value={formatMoney(proc.valor_clinica)}
                    onChange={(e) => updateProc(idx, "valor_clinica", parseMoney(e.target.value))}
                  />
                </div>
                <div>
                  <Label className="text-xs text-slate-500">Valor Prestador</Label>
                  <Input
                    readOnly
                    className="bg-white cursor-not-allowed font-medium"
                    value={calcPrestador(proc.valor_total, proc.valor_clinica).toLocaleString("pt-BR", {
                      minimumFractionDigits: 2,
                    })}
                  />
                </div>
              </div>
            </div>

            {!isEditing && convenioSelecionado === "particular" && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <Checkbox
                    id={`med-${idx}`}
                    checked={proc.vincularMedCorporate}
                    onCheckedChange={(v) => updateProc(idx, "vincularMedCorporate", v === true)}
                  />
                  <label
                    htmlFor={`med-${idx}`}
                    className="cursor-pointer text-sm font-semibold text-emerald-700 flex items-center gap-2"
                  >
                    <Link2 className="w-4 h-4" />
                    Vincular ao MED Corporate
                  </label>
                </div>
                {proc.vincularMedCorporate && (
                  <div className="grid grid-cols-3 gap-3 pt-2">
                    <div>
                      <Label className="text-xs">Valor Total MED (R$)</Label>
                      <Input
                        type="text"
                        inputMode="numeric"
                        placeholder="0,00"
                        value={formatMoney(proc.valor_med_corporate)}
                        onChange={(e) => updateProc(idx, "valor_med_corporate", parseMoney(e.target.value))}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Valor Clínica MED (R$)</Label>
                      <Input
                        type="text"
                        inputMode="numeric"
                        placeholder="0,00"
                        value={formatMoney(proc.valor_clinica_med)}
                        onChange={(e) => updateProc(idx, "valor_clinica_med", parseMoney(e.target.value))}
                      />
                    </div>
                    <div>
                      <Label className="text-xs text-slate-500">Valor Prestador MED</Label>
                      <Input
                        readOnly
                        className="bg-white cursor-not-allowed font-medium"
                        value={calcPrestador(proc.valor_med_corporate, proc.valor_clinica_med).toLocaleString(
                          "pt-BR",
                          { minimumFractionDigits: 2 }
                        )}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            <div>
              <Label className="text-xs">Observações</Label>
              <Textarea
                value={proc.obs}
                onChange={(e) => updateProc(idx, "obs", e.target.value)}
                placeholder="Observações adicionais..."
                className="h-16 mt-1"
              />
            </div>

            {medicosProfissionais.length > 0 && (
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1">
                  <UserCheck className="w-3.5 h-3.5" /> Prestadores Habilitados
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {medicosProfissionais.map((prof) => (
                    <div
                      key={prof.id}
                      className="flex items-center gap-3 p-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50"
                    >
                      <Checkbox
                        id={`prof-${idx}-${prof.id}`}
                        checked={(proc.professionals || []).includes(prof.id)}
                        onCheckedChange={() => toggleProfissional(idx, prof.id)}
                      />
                      <label
                        htmlFor={`prof-${idx}-${prof.id}`}
                        className="cursor-pointer flex-1 text-sm font-medium text-slate-700"
                      >
                        {prof.full_name}
                        {prof.specialty && (
                          <span className="text-xs text-slate-500 ml-1">— {prof.specialty}</span>
                        )}
                      </label>
                    </div>
                  ))}
                </div>
                {(proc.professionals || []).length > 0 && (
                  <p className="text-xs text-[#007066] mt-2">
                    {proc.professionals.length} prestador(es) selecionado(s)
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      ))}

      {!isEditing && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="border-[#007066] text-[#007066] hover:bg-emerald-50"
          onClick={() => setProcedimentos((prev) => [...prev, emptyProc()])}
        >
          <Plus className="w-4 h-4 mr-1" /> Adicionar Procedimento
        </Button>
      )}

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel}>
          <X className="w-4 h-4 mr-2" /> Cancelar
        </Button>
        <Button type="submit" className="bg-gradient-to-r from-[#007066] to-[#005a52]">
          <Save className="w-4 h-4 mr-2" />
          {isEditing ? "Atualizar" : "Salvar"} Procedimento
        </Button>
      </div>
    </form>
  );
}
