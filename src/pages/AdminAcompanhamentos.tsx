import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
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
import { ChevronRight } from "lucide-react";
import { format } from "date-fns";

const statusConfig = {
  aguardando: { label: "Aguardando", color: "bg-yellow-100 text-yellow-800" },
  em_atendimento: {
    label: "Em Atendimento",
    color: "bg-blue-100 text-blue-800",
  },
  finalizado: { label: "Finalizado", color: "bg-green-100 text-green-800" },
};

type PatientRef = { id: string; full_name?: string };
type ProfessionalRef = { id: string; full_name?: string };
type ClinicRef = { id: string; name?: string };
type AcompanhamentoHistEntry = {
  status_anterior?: string;
  status_novo?: string;
  alterado_por?: string;
  tipo_usuario?: string;
  data: string;
};
type AcompanhamentoRow = {
  id: string;
  patient_id?: string;
  professional_id?: string;
  clinic_id?: string;
  status?: string;
  data_criacao: string;
  observacao_clinica?: string;
  evolucao_profissional?: string;
  historico?: AcompanhamentoHistEntry[];
};

export default function AdminAcompanhamentos() {
  const [acompanhamentos, setAcompanhamentos] = useState<AcompanhamentoRow[]>([]);
  const [patients, setPatients] = useState<PatientRef[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalRef[]>([]);
  const [clinics, setClinics] = useState<ClinicRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [clinicFilter, setClinicFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedAcompanhamento, setSelectedAcompanhamento] = useState<AcompanhamentoRow | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [acomp, pats, profs, clins] = await Promise.all([
        base44.entities.Acompanhamento.list(),
        base44.entities.Patient.list(),
        base44.entities.Professional.list(),
        base44.entities.Clinic.list(),
      ]);

      setAcompanhamentos(acomp as AcompanhamentoRow[]);
      setPatients(pats as PatientRef[]);
      setProfessionals(profs as ProfessionalRef[]);
      setClinics(clins as ClinicRef[]);
    } catch (error: unknown) {
      console.error("Erro ao carregar dados:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredAcompanhamentos = acompanhamentos.filter((acomp) => {
    const patient = patients.find((p) => p.id === acomp.patient_id);
    const matchesSearch =
      !searchTerm ||
      (patient?.full_name || "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesClinic =
      clinicFilter === "all" || acomp.clinic_id === clinicFilter;
    const matchesStatus = statusFilter === "all" || acomp.status === statusFilter;
    return matchesSearch && matchesClinic && matchesStatus;
  });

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
          Acompanhamentos (Visualização)
        </h1>

        <div className="flex gap-4 mb-6 flex-wrap">
          <Input
            placeholder="Pesquisar paciente..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 min-w-64"
          />
          <Select value={clinicFilter} onValueChange={setClinicFilter}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filtrar por clínica" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as clínicas</SelectItem>
              {clinics.map((clinic) => (
                <SelectItem key={clinic.id} value={String(clinic.id)}>
                  {clinic.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
              const professional = professionals.find(
                (p) => p.id === acomp.professional_id
              );
              const clinic = clinics.find((c) => c.id === acomp.clinic_id);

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
                        <p className="text-sm text-slate-500">
                          Clínica: {clinic?.name}
                        </p>
                        <p className="text-sm text-slate-500">
                          Profissional: Dr(a). {professional?.full_name}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Criado em{" "}
                          {format(
                            new Date(acomp.data_criacao),
                            "dd/MM/yyyy HH:mm"
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge className={statusConfig[acomp.status as keyof typeof statusConfig]?.color || "bg-slate-100 text-slate-800"}>
                          {statusConfig[acomp.status as keyof typeof statusConfig]?.label || acomp.status}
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
            professional={professionals.find(
              (p) => p.id === selectedAcompanhamento.professional_id
            )}
            clinic={clinics.find((c) => c.id === selectedAcompanhamento.clinic_id)}
            onClose={() => setSelectedAcompanhamento(null)}
          />
        )}
      </div>
    </div>
  );
}

type AcompanhamentoDetailProps = {
  acompanhamento: AcompanhamentoRow;
  patient?: PatientRef;
  professional?: ProfessionalRef;
  clinic?: ClinicRef;
  onClose: () => void;
};

function AcompanhamentoDetail({
  acompanhamento,
  patient,
  professional,
  clinic,
  onClose,
}: AcompanhamentoDetailProps) {
  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{patient?.full_name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-slate-500">
                Clínica
              </label>
              <p className="font-medium">{clinic?.name}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-500">
                Profissional
              </label>
              <p className="font-medium">Dr(a). {professional?.full_name}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-500">
                Status
              </label>
              <Badge className={statusConfig[acompanhamento.status as keyof typeof statusConfig]?.color || "bg-slate-100 text-slate-800"}>
                {statusConfig[acompanhamento.status as keyof typeof statusConfig]?.label || acompanhamento.status}
              </Badge>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-500">
                Criado em
              </label>
              <p className="font-medium">
                {format(
                  new Date(acompanhamento.data_criacao),
                  "dd/MM/yyyy HH:mm"
                )}
              </p>
            </div>
          </div>

          {acompanhamento.observacao_clinica && (
            <div>
              <label className="text-sm font-medium text-slate-500 block mb-2">
                Observações Clínicas
              </label>
              <p className="p-3 bg-slate-50 rounded text-sm whitespace-pre-wrap">
                {acompanhamento.observacao_clinica}
              </p>
            </div>
          )}

          {acompanhamento.evolucao_profissional && (
            <div>
              <label className="text-sm font-medium text-slate-500 block mb-2">
                Evolução Profissional
              </label>
              <p className="p-3 bg-slate-50 rounded text-sm whitespace-pre-wrap">
                {acompanhamento.evolucao_profissional}
              </p>
            </div>
          )}

          {acompanhamento.historico && acompanhamento.historico.length > 0 && (
            <div>
              <label className="text-sm font-medium text-slate-500 mb-3 block">
                Histórico
              </label>
              <div className="space-y-2">
                {acompanhamento.historico.map((hist, idx: number) => (
                  <div key={idx} className="text-sm p-3 bg-slate-50 rounded">
                    <p className="font-medium">
                      {hist.status_anterior} → {hist.status_novo}
                    </p>
                    <p className="text-slate-500">
                      Por {hist.alterado_por} ({hist.tipo_usuario})
                    </p>
                    <p className="text-xs text-slate-400">
                      {format(new Date(hist.data), "dd/MM/yyyy HH:mm")}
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