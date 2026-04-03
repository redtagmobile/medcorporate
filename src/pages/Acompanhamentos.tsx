import { useState, useEffect } from "react";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Plus, ChevronRight, MessageSquare } from "lucide-react";
import { format } from "date-fns";

type UserKind = "clinica" | "super_admin" | "admin" | "profissional";

type PatientRow = { id: string; full_name?: string };
type ProfessionalRow = { id: string; full_name?: string; user_category?: string };
type ClinicRow = { id: string; name?: string };

type HistoricoItem = {
  status_anterior?: string;
  status_novo?: string;
  alterado_por?: string;
  tipo_usuario?: string;
  data?: string;
};

type ObservacaoItem = {
  texto: string;
  adicionado_por?: string;
  tipo_usuario?: string;
  data: string;
};

type AcompanhamentoRow = {
  id: string;
  patient_id?: string;
  professional_id?: string;
  clinic_id?: string;
  status: string;
  data_criacao: string;
  data_inicio?: string;
  data_finalizacao?: string;
  observacao_clinica?: string;
  evolucao_profissional?: string;
  observacoes?: ObservacaoItem[];
  historico?: HistoricoItem[];
};

const statusConfig = {
  aguardando: { label: "Aguardando", color: "bg-yellow-100 text-yellow-800" },
  em_atendimento: {
    label: "Em Atendimento",
    color: "bg-blue-100 text-blue-800",
  },
  finalizado: { label: "Finalizado", color: "bg-green-100 text-green-800" },
} as const;

function getStatusBadge(status: string) {
  const cfg = statusConfig[status as keyof typeof statusConfig];
  return cfg ?? { label: status, color: "bg-gray-100 text-gray-800" };
}

export default function Acompanhamentos() {
  const [acompanhamentos, setAcompanhamentos] = useState<AcompanhamentoRow[]>([]);
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalRow[]>([]);
  const [clinic, setClinic] = useState<ClinicRow | null>(null);
  const [clinics, setClinics] = useState<ClinicRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [selectedAcompanhamento, setSelectedAcompanhamento] = useState<AcompanhamentoRow | null>(null);
  const [userType, setUserType] = useState<UserKind>("clinica");
  const [formData, setFormData] = useState({
    patient_id: "",
    professional_id: "",
    observacao_clinica: "",
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      // Verifica qual tipo de usuário está autenticado
      const clinicSessionData = sessionStorage.getItem("clinic_user");
      const superAdminAuth = sessionStorage.getItem("super_admin_authenticated");
      const adminUserData = sessionStorage.getItem("admin_user");

      if (superAdminAuth === "true") {
        setUserType("super_admin");
      } else if (adminUserData) {
        setUserType("admin");
      } else if (clinicSessionData) {
        setUserType("clinica");
      } else {
        setLoading(false);
        return;
      }

      const sessionData = clinicSessionData || adminUserData;
      if (!sessionData && superAdminAuth !== "true") {
        setLoading(false);
        return;
      }

      const userData = clinicSessionData
        ? (JSON.parse(clinicSessionData) as { clinic_id?: string })
        : null;

      // Se for super_admin ou admin, carrega todas as clínicas
      if (superAdminAuth === "true" || adminUserData) {
        const [allAcomp, allClinic] = await Promise.all([
          base44.entities.Acompanhamento.list("-created_date"),
          base44.entities.Clinic.list(),
        ]);
        setAcompanhamentos(allAcomp as AcompanhamentoRow[]);
        setClinics((allClinic as ClinicRow[]).slice(0, 1));

        const allPatients = await base44.entities.Patient.list();
        const allProfessionals = await base44.entities.Professional.list();
        setPatients(allPatients as PatientRow[]);
        setProfessionals(allProfessionals as ProfessionalRow[]);
      } else if (userData?.clinic_id) {
        const clinicData = (await base44.entities.Clinic.filter({
          id: userData.clinic_id,
        })) as ClinicRow[];

        if (clinicData.length > 0) {
          setClinic(clinicData[0]);

          const cid = clinicData[0].id;
          const [acomp, pats, profs] = await Promise.all([
            base44.entities.Acompanhamento.filter({
              clinic_id: cid,
            }),
            base44.entities.Patient.filter({ clinic_id: cid }),
            base44.entities.Professional.filter({
              clinic_ids: cid,
            }),
          ]);

          setAcompanhamentos(acomp as AcompanhamentoRow[]);
          setPatients(pats as PatientRow[]);
          setProfessionals(profs as ProfessionalRow[]);
        }
      }
    } catch (error: unknown) {
      console.error("Erro ao carregar dados:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredAcompanhamentos = acompanhamentos.filter((acomp) => {
    const patient = patients.find((p) => p.id === acomp.patient_id);
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !searchTerm || (patient?.full_name?.toLowerCase().includes(q) ?? false);
    const matchesStatus = statusFilter === "all" || acomp.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCreateAcompanhamento = async () => {
    if (!formData.patient_id || !formData.professional_id) return;

    const clinicId = clinic?.id ?? clinics[0]?.id;
    if (!clinicId) return;

    try {
      await base44.entities.Acompanhamento.create({
        clinic_id: clinicId,
        patient_id: formData.patient_id,
        professional_id: formData.professional_id,
        status: "aguardando",
        data_criacao: new Date().toISOString(),
        observacao_clinica: formData.observacao_clinica,
        historico: [],
      });

      setShowForm(false);
      setFormData({
        patient_id: "",
        professional_id: "",
        observacao_clinica: "",
      });
      await loadData();
    } catch (error: unknown) {
      console.error("Erro ao criar acompanhamento:", error);
    }
  };

  const handleStatusChange = async (acomp: AcompanhamentoRow, newStatus: string) => {
    try {
      const updatedHistorico = [
        ...(acomp.historico || []),
        {
          status_anterior: acomp.status,
          status_novo: newStatus,
          alterado_por: "Clínica",
          tipo_usuario: "clinica",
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
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-slate-900">Acompanhamentos</h1>
          <Dialog open={showForm} onOpenChange={setShowForm}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" /> Novo Acompanhamento
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Criar Acompanhamento</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    Paciente
                  </label>
                  <Select
                    value={formData.patient_id}
                    onValueChange={(value) =>
                      setFormData({ ...formData, patient_id: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um paciente" />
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
                  <label className="text-sm font-medium mb-2 block">
                    Profissional
                  </label>
                  <Select
                    value={formData.professional_id}
                    onValueChange={(value) =>
                      setFormData({ ...formData, professional_id: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um profissional" />
                    </SelectTrigger>
                    <SelectContent>
                      {professionals.filter(p => p.user_category !== 'profissional_recepcao').map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          Dr(a). {p.full_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    Observações
                  </label>
                  <Textarea
                    placeholder="Observações administrativas..."
                    value={formData.observacao_clinica}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        observacao_clinica: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="flex gap-2 justify-end">
                  <Button
                    variant="outline"
                    onClick={() => setShowForm(false)}
                  >
                    Cancelar
                  </Button>
                  <Button onClick={handleCreateAcompanhamento}>Criar</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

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
              const professional = professionals.find(
                (p) => p.id === acomp.professional_id
              );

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
                          Dr(a). {professional?.full_name}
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
                        <Badge className={getStatusBadge(acomp.status).color}>
                          {getStatusBadge(acomp.status).label}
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
             onClose={() => setSelectedAcompanhamento(null)}
             onStatusChange={handleStatusChange}
             onReload={loadData}
             userType={userType}
           />
         )}
      </div>
    </div>
  );
}

type AtestadoListRow = {
  id: string;
  title?: string;
  attest_type?: string;
  signed_at?: string;
  issue_date?: string;
  status?: string;
};

function AtestadosHistory(props: { patientId: string; professionalId?: string }) {
  const { patientId } = props;
  const [atestados, setAtestados] = useState<AtestadoListRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAtestados();
  }, [patientId]);

  const loadAtestados = async () => {
    try {
      const data = (await base44.entities.Atestado.filter({
        patient_id: patientId,
      })) as AtestadoListRow[];
      setAtestados(data.filter((a) => a.status === "assinado"));
    } catch (error: unknown) {
      console.error("Erro ao carregar atestados:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="text-sm text-slate-500">Carregando...</div>;
  if (atestados.length === 0) return <p className="text-sm text-slate-500">Nenhum atestado encontrado</p>;

  return (
    <div className="space-y-2">
      {atestados.map(atestado => (
        <div key={atestado.id} className="p-3 bg-green-50 border border-green-200 rounded">
          <p className="text-sm font-medium text-slate-900">{atestado.title || `Atestado de ${atestado.attest_type}`}</p>
          <p className="text-xs text-slate-600 mt-1">
            {format(
              new Date(
                atestado.signed_at ||
                  (atestado.issue_date ? `${atestado.issue_date}T00:00:00` : new Date().toISOString())
              ),
              "dd/MM/yyyy HH:mm"
            )}
          </p>
        </div>
      ))}
    </div>
  );
}

function AcompanhamentoDetail({
  acompanhamento,
  patient,
  professional,
  onClose,
  onStatusChange,
  onReload,
  userType,
}: {
  acompanhamento: AcompanhamentoRow;
  patient?: PatientRow;
  professional?: ProfessionalRow;
  onClose: () => void;
  onStatusChange: (a: AcompanhamentoRow, s: string) => void | Promise<void>;
  onReload: () => void | Promise<void>;
  userType: UserKind;
}) {
  const [observacao, setObservacao] = useState(
    acompanhamento.observacao_clinica || ""
  );
  const [evolucao, setEvolucao] = useState(
    acompanhamento.evolucao_profissional || ""
  );
  const [saving, setSaving] = useState(false);
  const [novaObservacao, setNovaObservacao] = useState("");
  const [adicionandoObs, setAdicionandoObs] = useState(false);

  const handleSaveObservacao = async () => {
    if (userType !== "clinica" && userType !== "super_admin" && userType !== "admin") return;
    setSaving(true);
    try {
      await base44.entities.Acompanhamento.update(acompanhamento.id, {
        observacao_clinica: observacao,
      });
      setSaving(false);
      onClose();
    } catch (error: unknown) {
      console.error("Erro ao salvar observação:", error);
      setSaving(false);
    }
  };

  const handleAdicionarObservacao = async () => {
    if (!novaObservacao.trim() || acompanhamento.status === "finalizado") return;

    setAdicionandoObs(true);
    try {
      const observacoes = acompanhamento.observacoes || [];
      const novaObs = {
        texto: novaObservacao,
        adicionado_por: userType === "clinica" ? "Clínica" : userType === "profissional" ? "Profissional" : "Admin",
        tipo_usuario: userType,
        data: new Date().toISOString(),
      };

      await base44.entities.Acompanhamento.update(acompanhamento.id, {
        observacoes: [...observacoes, novaObs],
      });

      setNovaObservacao("");
      onReload();
    } catch (error: unknown) {
      console.error("Erro ao adicionar observação:", error);
    } finally {
      setAdicionandoObs(false);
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
              <label className="text-sm font-medium text-slate-500">
                Profissional
              </label>
              <p className="font-medium">Dr(a). {professional?.full_name}</p>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-500 block mb-1">
                Status
              </label>
              {acompanhamento.status === "finalizado" ? (
                <Badge className={getStatusBadge(acompanhamento.status).color}>
                  {getStatusBadge(acompanhamento.status).label}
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

          {(userType === "clinica" || userType === "super_admin" || userType === "admin") && (
            <div>
              <label className="text-sm font-medium mb-2 block">
                Observações Clínicas
              </label>
              <Textarea
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                placeholder="Observações administrativas..."
                disabled={acompanhamento.status === "finalizado"}
              />
            </div>
          )}

          {userType === "profissional" && (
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
          )}

          {acompanhamento.status !== "finalizado" && (
            <div>
              <label className="text-sm font-medium mb-2 block">
                <MessageSquare className="w-4 h-4 inline mr-2" />
                Adicionar Observação
              </label>
              <div className="flex gap-2">
                <Textarea
                  value={novaObservacao}
                  onChange={(e) => setNovaObservacao(e.target.value)}
                  placeholder="Digite uma observação..."
                  className="flex-1"
                />
                <Button
                  onClick={handleAdicionarObservacao}
                  disabled={adicionandoObs || !novaObservacao.trim()}
                  className="self-end"
                >
                  {adicionandoObs ? "Adicionando..." : "Adicionar"}
                </Button>
              </div>
            </div>
          )}

          {(userType === "clinica" || userType === "super_admin" || userType === "admin" || userType === "profissional") && acompanhamento.status !== "finalizado" && (
            <div className="flex gap-2">
              {(userType === "clinica" || userType === "super_admin" || userType === "admin") && (
                <Button
                  variant="outline"
                  onClick={handleSaveObservacao}
                  disabled={saving}
                >
                  {saving ? "Salvando..." : "Salvar Observações"}
                </Button>
              )}
            </div>
          )}

          {acompanhamento.observacoes && acompanhamento.observacoes.length > 0 && (
            <div>
              <label className="text-sm font-medium text-slate-500 mb-3 block">
                Histórico de Observações
              </label>
              <div className="space-y-2">
                {acompanhamento.observacoes.map((obs, idx) => (
                  <div key={idx} className="text-sm p-3 bg-blue-50 border border-blue-200 rounded">
                    <p className="font-medium text-slate-900">{obs.texto}</p>
                    <p className="text-xs text-slate-600 mt-1">
                      {obs.adicionado_por} ({obs.tipo_usuario}) -{" "}
                      {obs.data ? format(new Date(obs.data), "dd/MM/yyyy HH:mm") : "—"}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {acompanhamento.historico && acompanhamento.historico.length > 0 && (
            <div>
              <label className="text-sm font-medium text-slate-500 mb-3 block">
                Histórico de Status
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
                      {hist.data
                        ? format(new Date(hist.data), "dd/MM/yyyy HH:mm")
                        : "—"}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {patient && (
            <div>
              <label className="text-sm font-medium text-slate-500 mb-3 block">
                Atestados Emitidos
              </label>
              <AtestadosHistory patientId={patient.id} professionalId={professional?.id} />
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}