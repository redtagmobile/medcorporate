import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { ChevronRight } from "lucide-react";
import { format } from "date-fns";

const statusConfig: Record<
  string,
  { label: string; color: string }
> = {
  aguardando: { label: "Aguardando", color: "bg-yellow-100 text-yellow-800" },
  em_atendimento: {
    label: "Em Atendimento",
    color: "bg-blue-100 text-blue-800",
  },
  finalizado: { label: "Finalizado", color: "bg-green-100 text-green-800" },
};

type PatientRow = { id: string; full_name?: string };
type HistRow = {
  status_anterior?: string;
  status_novo?: string;
  alterado_por?: string;
  tipo_usuario?: string;
  data?: string;
};
type AcompanhamentoRow = {
  id: string;
  patient_id?: string;
  status: string;
  historico?: HistRow[];
  data_criacao?: string;
  data_inicio?: string;
  data_finalizacao?: string;
  evolucao_profissional?: string;
  observacao_clinica?: string;
};

export default function ProfessionalAcompanhamentos() {
  const [acompanhamentos, setAcompanhamentos] = useState<AcompanhamentoRow[]>([]);
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedAcompanhamento, setSelectedAcompanhamento] = useState<AcompanhamentoRow | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const sessionData = sessionStorage.getItem("professional_user");
      if (!sessionData) {
        setLoading(false);
        return;
      }

      const userData = JSON.parse(sessionData) as { id?: string };
      const [acomp, pats] = await Promise.all([
        base44.entities.Acompanhamento.filter({
          professional_id: userData.id,
        }),
        base44.entities.Patient.filter({}),
      ]);

      setAcompanhamentos(acomp as AcompanhamentoRow[]);
      setPatients(pats as PatientRow[]);
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredAcompanhamentos = acompanhamentos.filter((acomp) => {
    const patient = patients.find((p) => p.id === acomp.patient_id);
    const matchesSearch =
      !searchTerm ||
      (patient?.full_name ?? "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || acomp.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleStatusChange = async (acomp: AcompanhamentoRow, newStatus: string) => {
    try {
      const updatedHistorico = [
        ...(acomp.historico || []),
        {
          status_anterior: acomp.status,
          status_novo: newStatus,
          alterado_por: "Profissional",
          tipo_usuario: "profissional",
          data: new Date().toISOString(),
        },
      ];

      const updateData: Record<string, unknown> = {
        status: newStatus,
        historico: updatedHistorico,
      };

      if (newStatus === "em_atendimento" && !acomp.data_inicio) {
        updateData.data_inicio = new Date().toISOString();
      }
      if (newStatus === "finalizado") {
        updateData.data_finalizacao = new Date().toISOString();
      }

      await base44.entities.Acompanhamento.update(acomp.id, updateData);
      await loadData();
      setSelectedAcompanhamento(null);
    } catch (error: unknown) {
      console.error("Erro ao alterar status:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-slate-900 mb-6">
          Meus Acompanhamentos
        </h1>

        <div className="flex gap-4 mb-6">
          <Input
            placeholder="Pesquisar paciente..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1"
          />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filtrar status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os status</SelectItem>
              <SelectItem value="aguardando">Aguardando</SelectItem>
              <SelectItem value="em_atendimento">Em Atendimento</SelectItem>
              <SelectItem value="finalizado">Finalizado</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-3">
          {filteredAcompanhamentos.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-slate-500">
                Nenhum acompanhamento encontrado
              </CardContent>
            </Card>
          ) : (
            filteredAcompanhamentos.map((acomp) => {
              const patient = patients.find((p) => p.id === acomp.patient_id);

              return (
                <Card
                  key={acomp.id}
                  className="hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => setSelectedAcompanhamento(acomp)}
                >
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h3 className="font-semibold text-slate-900">
                          {patient?.full_name}
                        </h3>
                        <p className="text-xs text-slate-400 mt-1">
                          Criado em{" "}
                          {format(
                            new Date(acomp.data_criacao ?? Date.now()),
                            "dd/MM/yyyy HH:mm"
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge className={statusConfig[acomp.status]?.color ?? "bg-slate-100 text-slate-800"}>
                          {statusConfig[acomp.status]?.label ?? acomp.status}
                        </Badge>
                        <ChevronRight className="w-5 h-5 text-slate-400" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>

        {selectedAcompanhamento && (
          <AcompanhamentoDetail
            acompanhamento={selectedAcompanhamento}
            patient={patients.find(
              (p) => p.id === selectedAcompanhamento.patient_id
            )}
            onClose={() => setSelectedAcompanhamento(null)}
            onStatusChange={handleStatusChange}
          />
        )}
      </div>
    </div>
  );
}

type AcompDetailProps = {
  acompanhamento: AcompanhamentoRow;
  patient: PatientRow | undefined;
  onClose: () => void;
  onStatusChange: (a: AcompanhamentoRow, s: string) => void | Promise<void>;
};

function AcompanhamentoDetail({
  acompanhamento,
  patient,
  onClose,
  onStatusChange,
}: AcompDetailProps) {
  const [evolucao, setEvolucao] = useState(
    acompanhamento.evolucao_profissional || ""
  );
  const [saving, setSaving] = useState(false);

  const handleSaveEvolucao = async () => {
    setSaving(true);
    try {
      await base44.entities.Acompanhamento.update(acompanhamento.id, {
        evolucao_profissional: evolucao,
      });
      setSaving(false);
      onClose();
    } catch (error: unknown) {
      console.error("Erro ao salvar evolução:", error);
      setSaving(false);
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{patient?.full_name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-slate-500 block mb-1">
                Status
              </label>
              {acompanhamento.status === "finalizado" ? (
                <Badge
                  className={statusConfig[acompanhamento.status]?.color ?? "bg-slate-100 text-slate-800"}
                >
                  {statusConfig[acompanhamento.status]?.label ?? acompanhamento.status}
                </Badge>
              ) : (
                <Select
                  value={acompanhamento.status}
                  onValueChange={(newStatus) => onStatusChange(acompanhamento, newStatus)}
                >
                  <SelectTrigger className="w-44">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="aguardando">Aguardando</SelectItem>
                    <SelectItem value="em_atendimento">Em Atendimento</SelectItem>
                    <SelectItem value="finalizado">Finalizado</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>

          {acompanhamento.observacao_clinica && (
            <div>
              <label className="text-sm font-medium text-slate-500">
                Observações Clínicas
              </label>
              <p className="p-3 bg-slate-50 rounded text-sm">
                {acompanhamento.observacao_clinica}
              </p>
            </div>
          )}

          <div>
            <label className="text-sm font-medium mb-2 block">
              Evolução Profissional
            </label>
            <Textarea
              value={evolucao}
              onChange={(e) => setEvolucao(e.target.value)}
              placeholder="Evolução do paciente e procedimentos realizados..."
              disabled={acompanhamento.status === "finalizado"}
            />
          </div>

          {acompanhamento.status !== "finalizado" && (
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={handleSaveEvolucao}
                disabled={saving}
              >
                {saving ? "Salvando..." : "Salvar Evolução"}
              </Button>
            </div>
          )}

          {acompanhamento.historico && acompanhamento.historico.length > 0 && (
            <div>
              <label className="text-sm font-medium text-slate-500 mb-3 block">
                Histórico
              </label>
              <div className="space-y-2">
                {acompanhamento.historico.map((hist, idx) => (
                  <div key={idx} className="text-sm p-3 bg-slate-50 rounded">
                    <p className="font-medium">
                      {hist.status_anterior} → {hist.status_novo}
                    </p>
                    <p className="text-slate-500">
                      Por {hist.alterado_por} ({hist.tipo_usuario})
                    </p>
                    <p className="text-xs text-slate-400">
                      {format(new Date(hist.data ?? Date.now()), "dd/MM/yyyy HH:mm")}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}