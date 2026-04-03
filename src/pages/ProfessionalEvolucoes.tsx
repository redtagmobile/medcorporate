import { useState, useEffect } from "react";
import { Evolucao } from "@/entities/Evolucao";
import { Patient } from "@/entities/Patient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  FileText, 
  Plus,
  Eye,
  Pencil,
  Search,
  Filter,
  User,
  Calendar
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

import EvolucaoForm, { type EvolucaoSavePayload } from "../components/clinic/EvolucaoForm";
import EvolucaoViewer, { type EvolucaoViewerData } from "../components/clinic/EvolucaoViewer";

type ProfSession = {
  id?: string;
  clinic_ids?: string[];
  full_name?: string;
};

type PatientRow = { id: string; clinic_id?: string; full_name?: string };

type EvolucaoEnriched = EvolucaoViewerData & {
  id: string;
  patient_id: string;
  evolution_date?: string;
  title?: string;
  content?: string;
  status?: string;
  patientName: string;
};

export default function ProfessionalEvolucoes() {
  const [evolucoes, setEvolucoes] = useState<EvolucaoEnriched[]>([]);
  const [filteredEvolucoes, setFilteredEvolucoes] = useState<EvolucaoEnriched[]>([]);
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [professional, setProfessional] = useState<ProfSession | null>(null);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [showViewer, setShowViewer] = useState(false);
  const [editingEvolucao, setEditingEvolucao] = useState<EvolucaoEnriched | null>(null);
  const [viewingEvolucao, setViewingEvolucao] = useState<EvolucaoEnriched | null>(null);
  
  // Filtros
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPatient, setSelectedPatient] = useState("all");

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    filterEvolucoes();
  }, [evolucoes, searchTerm, selectedPatient]);

  const loadData = async () => {
    try {
      let sessionUser: ProfSession | null = null;
      try {
        const raw = sessionStorage.getItem("professional_user");
        if (raw) sessionUser = JSON.parse(raw) as ProfSession;
      } catch {
        sessionUser = null;
      }
      setProfessional(sessionUser);

      if (sessionUser?.id) {
        if (!sessionUser.clinic_ids || sessionUser.clinic_ids.length === 0) {
          setEvolucoes([]);
          setPatients([]);
          setLoading(false);
          return;
        }

        const [evolucoesData, patientsData] = await Promise.all([
          Evolucao.filter({ professional_id: sessionUser.id }, "-evolution_date"),
          Patient.list(),
        ]);

        const filteredPatients = (patientsData as PatientRow[]).filter((p) =>
          p.clinic_id && sessionUser.clinic_ids?.includes(p.clinic_id)
        );

        const enrichedEvolucoes: EvolucaoEnriched[] = (evolucoesData as EvolucaoEnriched[])
          .filter((evolucao) => filteredPatients.some((p) => p.id === evolucao.patient_id))
          .map((evolucao) => {
            const patient = filteredPatients.find((p) => p.id === evolucao.patient_id);
            return {
              ...evolucao,
              evolution_date: evolucao.evolution_date ?? "",
              patientName: patient?.full_name || "Paciente não encontrado",
            };
          });

        setEvolucoes(enrichedEvolucoes);
        setPatients(filteredPatients);
      }
    } catch (error: unknown) {
      console.error("Erro ao carregar evoluções:", error);
    }
    setLoading(false);
  };

  const filterEvolucoes = () => {
    let filtered = [...evolucoes];

    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (evolucao) =>
          evolucao.patientName.toLowerCase().includes(q) ||
          evolucao.title?.toLowerCase().includes(q) ||
          evolucao.content?.toLowerCase().includes(q)
      );
    }

    if (selectedPatient !== "all") {
      filtered = filtered.filter(evolucao => evolucao.patient_id === selectedPatient);
    }

    setFilteredEvolucoes(filtered);
  };

  const handleSaveEvolucao = async (evolucaoData: EvolucaoSavePayload) => {
    try {
      if (!professional?.id || !professional?.clinic_ids?.length) {
        alert("Erro: Você não está cadastrado em nenhuma clínica. Contate a administração.");
        setShowForm(false);
        return;
      }

      const dataWithProfessional = {
        ...evolucaoData,
        clinic_id: professional.clinic_ids[0],
        professional_id: professional.id
      };

      if (editingEvolucao) {
        await Evolucao.update(editingEvolucao.id, dataWithProfessional);
      } else {
        await Evolucao.create(dataWithProfessional);
      }
      
      setShowForm(false);
      setEditingEvolucao(null);
      loadData();
    } catch (error: unknown) {
      console.error("Erro ao salvar evolução:", error);
      alert("Erro ao salvar evolução. Tente novamente.");
    }
  };

  const handleEditEvolucao = (evolucao: EvolucaoEnriched) => {
    setEditingEvolucao(evolucao);
    setShowViewer(false);
    setShowForm(true);
  };

  const handleViewEvolucao = (evolucao: EvolucaoEnriched) => {
    setViewingEvolucao(evolucao);
    setShowViewer(true);
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">
              Minhas Evoluções
            </h1>
            <p className="text-slate-600">
              Registre e acompanhe as evoluções dos seus pacientes
            </p>
          </div>
          <Button 
            onClick={() => {
              setEditingEvolucao(null);
              setShowForm(true);
            }}
            className="bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 shadow-lg"
          >
            <Plus className="w-5 h-5 mr-2" />
            Nova Evolução
          </Button>
        </div>

        {/* Filtros */}
        <Card className="mb-8 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="w-5 h-5" />
              Filtros
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por paciente ou conteúdo..."
                    className="pl-8"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Select value={selectedPatient} onValueChange={setSelectedPatient}>
                  <SelectTrigger>
                    <SelectValue placeholder="Todos os pacientes" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os pacientes</SelectItem>
                    {patients.map(patient => (
                      <SelectItem key={patient.id} value={patient.id}>
                        {patient.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Lista de Evoluções */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredEvolucoes.map((evolucao) => (
            <Card key={evolucao.id} className="shadow-lg hover:shadow-xl transition-all duration-300">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg mb-2">
                      {evolucao.title || "Evolução sem título"}
                    </CardTitle>
                    <div className="space-y-1 text-sm text-slate-600">
                      <p className="flex items-center gap-2">
                        <User className="w-4 h-4" />
                        Paciente: {evolucao.patientName}
                      </p>
                      <p className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        {format(new Date(evolucao.evolution_date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                      </p>
                    </div>
                  </div>
                  <Badge className={evolucao.status === "finalizado" ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}>
                    {evolucao.status === "finalizado" ? "Finalizado" : "Rascunho"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-slate-700 line-clamp-3 mb-4">
                  {evolucao.content}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleViewEvolucao(evolucao)}
                    className="flex-1"
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    Visualizar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleEditEvolucao(evolucao)}
                    className="flex-1"
                  >
                    <Pencil className="w-4 h-4 mr-2" />
                    Editar
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredEvolucoes.length === 0 && (
          <div className="text-center py-12">
            <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-600 mb-2">
              Nenhuma evolução encontrada
            </h3>
            <p className="text-slate-500">
              {searchTerm || selectedPatient !== "all"
                ? "Tente ajustar os filtros de busca"
                : "Clique em 'Nova Evolução' para começar"
              }
            </p>
          </div>
        )}

        {/* Modal de Formulário */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingEvolucao ? "Editar Evolução" : "Nova Evolução"}
              </DialogTitle>
            </DialogHeader>
            <EvolucaoForm
              evolucao={editingEvolucao}
              patients={patients}
              professionals={
                professional?.id
                  ? [{ id: professional.id, full_name: professional.full_name }]
                  : []
              }
              onSave={handleSaveEvolucao}
              onCancel={() => {
                setShowForm(false);
                setEditingEvolucao(null);
              }}
              isProfessionalView={true}
            />
          </DialogContent>
        </Dialog>

        {/* Modal de Visualização */}
        <Dialog open={showViewer} onOpenChange={setShowViewer}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Visualizar Evolução</DialogTitle>
            </DialogHeader>
            {viewingEvolucao && (
              <EvolucaoViewer
                evolucao={{
                  ...viewingEvolucao,
                  evolution_date: viewingEvolucao.evolution_date ?? "",
                }}
                onEdit={() => handleEditEvolucao(viewingEvolucao)}
                onClose={() => setShowViewer(false)}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}