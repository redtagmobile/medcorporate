import { useState, useEffect } from "react";
import { Atendimento } from "@/entities/Atendimento";
import { Patient } from "@/entities/Patient";
import { Professional } from "@/entities/Professional";
import { Service } from "@/entities/Service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  Stethoscope, 
  Search, 
  Filter, 
  Eye, 
  Calendar,
  User,
  FileText,
  Clock
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { motion, AnimatePresence } from "framer-motion";

type ClinicSession = { clinic_id?: string } & Record<string, unknown>;

type PersonRow = { id?: string; full_name?: string };
type ServiceLite = { id?: string; name?: string };

type CustomQuestion = { question?: string; answer?: string };

type AtendimentoBase = {
  id?: string;
  patient_id?: string;
  professional_id?: string;
  service_id?: string;
  attendance_date?: string;
  status?: string;
  diagnosis?: string;
  chief_complaint?: string;
  duration_minutes?: number;
  symptoms?: string;
  physical_examination?: string;
  treatment?: string;
  recommendations?: string;
  next_appointment?: string;
  notes?: string;
  custom_questions?: CustomQuestion[];
};

type EnrichedAtendimento = AtendimentoBase & {
  patientName: string;
  professionalName: string;
  serviceName: string;
};

export default function AtendimentosPage() {
  const [atendimentos, setAtendimentos] = useState<EnrichedAtendimento[]>([]);
  const [filteredAtendimentos, setFilteredAtendimentos] = useState<EnrichedAtendimento[]>([]);
  const [patients, setPatients] = useState<PersonRow[]>([]);
  const [professionals, setProfessionals] = useState<PersonRow[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filtros
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPatient, setSelectedPatient] = useState("all");
  const [selectedProfessional, setSelectedProfessional] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  
  // Modal de visualização
  const [selectedAtendimento, setSelectedAtendimento] = useState<EnrichedAtendimento | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    filterAtendimentos();
  }, [atendimentos, searchTerm, selectedPatient, selectedProfessional, selectedStatus, startDate, endDate]);

  const loadData = async () => {
    try {
      const raw = sessionStorage.getItem("clinic_user");
      const sessionUser = raw ? (JSON.parse(raw) as ClinicSession) : null;

      if (sessionUser?.clinic_id) {
        const cid = sessionUser.clinic_id;
        const [atendimentosData, patientsData, professionalsData, servicesData] = await Promise.all([
          Atendimento.filter({ clinic_id: cid }, "-attendance_date"),
          Patient.filter({ clinic_id: cid }),
          Professional.filter({ clinic_id: cid }),
          Service.filter({ clinic_id: cid }),
        ]);

        const pRows = patientsData as PersonRow[];
        const prRows = professionalsData as PersonRow[];
        const sRows = servicesData as ServiceLite[];

        const enrichedAtendimentos: EnrichedAtendimento[] = (atendimentosData as AtendimentoBase[]).map(
          (atendimento) => {
            const patient = pRows.find((p) => p.id === atendimento.patient_id);
            const professional = prRows.find((p) => p.id === atendimento.professional_id);
            const service = sRows.find((s) => s.id === atendimento.service_id);

            return {
              ...atendimento,
              patientName: patient?.full_name || "Paciente não encontrado",
              professionalName: professional?.full_name || "Profissional não encontrado",
              serviceName: service?.name || "Serviço não encontrado",
            };
          },
        );

        setAtendimentos(enrichedAtendimentos);
        setPatients(pRows);
        setProfessionals(prRows);
      }
    } catch (error: unknown) {
      console.error("Erro ao carregar atendimentos:", error);
    }
    setLoading(false);
  };

  const filterAtendimentos = () => {
    let filtered = [...atendimentos];

    // Filtro por busca
    if (searchTerm) {
      filtered = filtered.filter((atendimento) =>
        (atendimento.patientName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (atendimento.professionalName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        atendimento.diagnosis?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        atendimento.chief_complaint?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filtro por paciente
    if (selectedPatient !== "all") {
      filtered = filtered.filter((atendimento) => atendimento.patient_id === selectedPatient);
    }

    // Filtro por profissional
    if (selectedProfessional !== "all") {
      filtered = filtered.filter((atendimento) => atendimento.professional_id === selectedProfessional);
    }

    // Filtro por status
    if (selectedStatus !== "all") {
      filtered = filtered.filter((atendimento) => atendimento.status === selectedStatus);
    }

    // Filtro por data
    if (startDate) {
      filtered = filtered.filter((atendimento) => {
        if (!atendimento.attendance_date) return false;
        const attendanceDate = new Date(atendimento.attendance_date);
        const filterDate = new Date(startDate);
        return attendanceDate >= filterDate;
      });
    }

    if (endDate) {
      filtered = filtered.filter((atendimento) => {
        if (!atendimento.attendance_date) return false;
        const attendanceDate = new Date(atendimento.attendance_date);
        const filterDate = new Date(endDate + 'T23:59:59');
        return attendanceDate <= filterDate;
      });
    }

    setFilteredAtendimentos(filtered);
  };

  const handleViewDetail = (atendimento: EnrichedAtendimento) => {
    setSelectedAtendimento(atendimento);
    setShowDetailModal(true);
  };

  const getStatusColor = (status: string | undefined) => {
    switch (status) {
      case "em_andamento": return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "concluido": return "bg-green-100 text-green-800 border-green-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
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
              Histórico de Atendimentos
            </h1>
            <p className="text-slate-600">
              Consulte e acompanhe todos os atendimentos realizados
            </p>
          </div>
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
            <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
              <div className="md:col-span-2">
                <Label>Buscar</Label>
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Paciente, diagnóstico..."
                    className="pl-8"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label>Paciente</Label>
                <Select value={selectedPatient} onValueChange={setSelectedPatient}>
                  <SelectTrigger>
                    <SelectValue placeholder="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os pacientes</SelectItem>
                    {patients.map((patient) => (
                      <SelectItem key={patient.id} value={String(patient.id)}>
                        {patient.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Profissional</Label>
                <Select value={selectedProfessional} onValueChange={setSelectedProfessional}>
                  <SelectTrigger>
                    <SelectValue placeholder="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    {professionals.map((prof) => (
                      <SelectItem key={prof.id} value={String(prof.id)}>
                        {prof.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Status</Label>
                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                  <SelectTrigger>
                    <SelectValue placeholder="Todos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="em_andamento">Em Andamento</SelectItem>
                    <SelectItem value="concluido">Concluído</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Data Início</Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div>
                <Label>Data Fim</Label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-end mt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setSearchTerm("");
                  setSelectedPatient("all");
                  setSelectedProfessional("all");
                  setSelectedStatus("all");
                  setStartDate("");
                  setEndDate("");
                }}
              >
                Limpar Filtros
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Lista de Atendimentos */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredAtendimentos.map((atendimento) => (
              <motion.div
                key={atendimento.id ?? `${atendimento.patient_id}-${atendimento.attendance_date}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.2 }}
              >
                <Card className="h-full shadow-lg hover:shadow-xl transition-all duration-300 border-0 bg-white">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">{atendimento.patientName}</CardTitle>
                        <p className="text-sm text-slate-500 flex items-center gap-2 mt-1">
                          <User className="w-4 h-4" /> {atendimento.professionalName}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewDetail(atendimento)}
                        className="hover:bg-blue-50"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        <span className="text-slate-600">
                          {atendimento.attendance_date
                            ? format(new Date(atendimento.attendance_date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })
                            : "-"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Stethoscope className="w-4 h-4 text-slate-400" />
                        <span className="text-slate-600">{atendimento.serviceName}</span>
                      </div>
                      {atendimento.duration_minutes && (
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-slate-400" />
                          <span className="text-slate-600">{atendimento.duration_minutes}min</span>
                        </div>
                      )}
                    </div>

                    {atendimento.chief_complaint && (
                      <div className="bg-blue-50 rounded-lg p-3">
                        <p className="text-xs text-blue-600 font-medium mb-1">Queixa Principal:</p>
                        <p className="text-sm text-slate-700 line-clamp-2">
                          {atendimento.chief_complaint}
                        </p>
                      </div>
                    )}

                    {atendimento.diagnosis && (
                      <div className="bg-green-50 rounded-lg p-3">
                        <p className="text-xs text-green-600 font-medium mb-1">Diagnóstico:</p>
                        <p className="text-sm text-slate-700 line-clamp-2">
                          {atendimento.diagnosis}
                        </p>
                      </div>
                    )}

                    <div className="flex justify-between items-center pt-4 border-t">
                      <Badge className={getStatusColor(atendimento.status)}>
                        {atendimento.status === "concluido" ? "Concluído" : "Em Andamento"}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {filteredAtendimentos.length === 0 && (
          <div className="text-center py-12">
            <Stethoscope className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-600 mb-2">
              Nenhum atendimento encontrado
            </h3>
            <p className="text-slate-500">
              {searchTerm || selectedPatient !== "all" || selectedProfessional !== "all" || selectedStatus !== "all" || startDate || endDate
                ? "Tente ajustar os filtros de busca"
                : "Ainda não há atendimentos registrados"
              }
            </p>
          </div>
        )}

        {/* Modal de Detalhes */}
        <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Detalhes do Atendimento
              </DialogTitle>
            </DialogHeader>
            
            {selectedAtendimento && (
              <div className="space-y-6">
                {/* Informações Básicas */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Informações do Atendimento</CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium text-slate-600">Paciente</Label>
                      <p className="text-lg font-semibold">{selectedAtendimento.patientName}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-slate-600">Profissional</Label>
                      <p>{selectedAtendimento.professionalName}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-slate-600">Data/Hora</Label>
                      <p>{selectedAtendimento.attendance_date ? format(new Date(selectedAtendimento.attendance_date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR }) : "-"}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-slate-600">Duração</Label>
                      <p>{selectedAtendimento.duration_minutes || 0} minutos</p>
                    </div>
                  </CardContent>
                </Card>

                {/* Anamnese */}
                {(selectedAtendimento.chief_complaint || selectedAtendimento.symptoms || selectedAtendimento.physical_examination) && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Anamnese</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {selectedAtendimento.chief_complaint && (
                        <div>
                          <Label className="text-sm font-medium text-slate-600">Queixa Principal</Label>
                          <p className="text-slate-700 bg-slate-50 p-3 rounded-lg">{selectedAtendimento.chief_complaint}</p>
                        </div>
                      )}
                      {selectedAtendimento.symptoms && (
                        <div>
                          <Label className="text-sm font-medium text-slate-600">Sintomas</Label>
                          <p className="text-slate-700 bg-slate-50 p-3 rounded-lg">{selectedAtendimento.symptoms}</p>
                        </div>
                      )}
                      {selectedAtendimento.physical_examination && (
                        <div>
                          <Label className="text-sm font-medium text-slate-600">Exame Físico</Label>
                          <p className="text-slate-700 bg-slate-50 p-3 rounded-lg">{selectedAtendimento.physical_examination}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Perguntas Personalizadas */}
                {selectedAtendimento.custom_questions && selectedAtendimento.custom_questions.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Perguntas Adicionais</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {selectedAtendimento.custom_questions.map((customQ, index: number) => (
                        <div key={index}>
                          <Label className="text-sm font-medium text-slate-600">{customQ.question}</Label>
                          <p className="text-slate-700 bg-slate-50 p-3 rounded-lg">{customQ.answer}</p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {/* Diagnóstico e Tratamento */}
                {(selectedAtendimento.diagnosis || selectedAtendimento.treatment) && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Diagnóstico e Tratamento</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {selectedAtendimento.diagnosis && (
                        <div>
                          <Label className="text-sm font-medium text-slate-600">Diagnóstico</Label>
                          <p className="text-slate-700 bg-green-50 p-3 rounded-lg">{selectedAtendimento.diagnosis}</p>
                        </div>
                      )}
                      {selectedAtendimento.treatment && (
                        <div>
                          <Label className="text-sm font-medium text-slate-600">Tratamento</Label>
                          <p className="text-slate-700 bg-slate-50 p-3 rounded-lg">{selectedAtendimento.treatment}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Recomendações */}
                {(selectedAtendimento.recommendations || selectedAtendimento.next_appointment) && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Orientações</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {selectedAtendimento.recommendations && (
                        <div>
                          <Label className="text-sm font-medium text-slate-600">Recomendações</Label>
                          <p className="text-slate-700 bg-slate-50 p-3 rounded-lg">{selectedAtendimento.recommendations}</p>
                        </div>
                      )}
                      {selectedAtendimento.next_appointment && (
                        <div>
                          <Label className="text-sm font-medium text-slate-600">Próxima Consulta Sugerida</Label>
                          <p className="text-slate-700 bg-yellow-50 p-3 rounded-lg">
                            {selectedAtendimento.next_appointment ? format(new Date(selectedAtendimento.next_appointment), "dd/MM/yyyy", { locale: ptBR }) : "-"}
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Observações */}
                {selectedAtendimento.notes && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Observações</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-slate-700 bg-slate-50 p-3 rounded-lg">{selectedAtendimento.notes}</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
