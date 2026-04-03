import { useState, useEffect } from "react";
import { Atendimento } from "@/entities/Atendimento";
import { Patient } from "@/entities/Patient";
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
  FileText,
  Clock
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { motion, AnimatePresence } from "framer-motion";

type ProfessionalSession = {
  id?: string;
  clinic_ids?: string[];
} & Record<string, unknown>;

type PatientRow = {
  id?: string;
  full_name?: string;
  clinic_id?: string;
} & Record<string, unknown>;

type ServiceRow = {
  id?: string;
  name?: string;
  clinic_id?: string;
} & Record<string, unknown>;

type AtendimentoRow = {
  id?: string;
  patient_id?: string;
  service_id?: string;
  attendance_date?: string;
  duration_minutes?: number;
  status?: string;
  diagnosis?: string;
  chief_complaint?: string;
  symptoms?: string;
  physical_examination?: string;
  treatment?: string;
  recommendations?: string;
  next_appointment?: string;
  notes?: string;
  custom_questions?: { question?: string; answer?: string }[];
  patientName?: string;
  serviceName?: string;
} & Record<string, unknown>;

export default function ProfessionalAtendimentos() {
  const [atendimentos, setAtendimentos] = useState<AtendimentoRow[]>([]);
  const [filteredAtendimentos, setFilteredAtendimentos] = useState<AtendimentoRow[]>([]);
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filtros
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPatient, setSelectedPatient] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  
  // Modal de visualização
  const [selectedAtendimento, setSelectedAtendimento] = useState<AtendimentoRow | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    filterAtendimentos();
  }, [atendimentos, searchTerm, selectedPatient, selectedStatus, startDate, endDate]);

  const loadData = async () => {
    try {
      const raw = sessionStorage.getItem("professional_user");
      const sessionUser = raw ? (JSON.parse(raw) as ProfessionalSession) : null;

      if (sessionUser?.id) {
        // Busca apenas os atendimentos deste profissional
        const atendimentosData = (await Atendimento.filter(
          { professional_id: sessionUser.id },
          "-attendance_date",
        )) as AtendimentoRow[];
        
        // Busca pacientes apenas das clínicas onde o profissional trabalha
        const allPatients = (await Patient.list()) as PatientRow[];
        const patientsData = allPatients.filter((p) =>
          p.clinic_id ? sessionUser.clinic_ids?.includes(p.clinic_id) : false,
        );
        
        // Busca serviços apenas das clínicas onde o profissional trabalha
        const allServices = (await Service.list()) as ServiceRow[];
        const servicesData = allServices.filter((s) =>
          s.clinic_id ? sessionUser.clinic_ids?.includes(s.clinic_id) : false,
        );

        // Enriquece os atendimentos
        const enrichedAtendimentos = atendimentosData.map((atendimento) => {
          const patient = patientsData.find((p) => p.id === atendimento.patient_id);
          const service = servicesData.find((s) => s.id === atendimento.service_id);

          return {
            ...atendimento,
            patientName: patient?.full_name || "Paciente não encontrado",
            serviceName: service?.name || "Serviço não encontrado"
          };
        });

        setAtendimentos(enrichedAtendimentos);
        setPatients(patientsData);
      }
    } catch (error: unknown) {
      console.error("Erro ao carregar atendimentos:", error);
    }
    setLoading(false);
  };

  const filterAtendimentos = () => {
    let filtered = [...atendimentos];

    if (searchTerm) {
      filtered = filtered.filter((atendimento) =>
        (atendimento.patientName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        atendimento.diagnosis?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        atendimento.chief_complaint?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (selectedPatient !== "all") {
      filtered = filtered.filter((atendimento) => atendimento.patient_id === selectedPatient);
    }

    if (selectedStatus !== "all") {
      filtered = filtered.filter((atendimento) => atendimento.status === selectedStatus);
    }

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

  const handleViewDetail = (atendimento: AtendimentoRow) => {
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
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">
            Meus Atendimentos
          </h1>
          <p className="text-slate-600">
            Consulte o histórico dos seus atendimentos realizados
          </p>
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
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div>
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
                    {patients
                      .filter((patient): patient is PatientRow & { id: string } => typeof patient.id === "string")
                      .map((patient) => (
                      <SelectItem key={patient.id} value={patient.id}>
                        {patient.full_name}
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
          </CardContent>
        </Card>

        {/* Lista de Atendimentos */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredAtendimentos.map((atendimento) => (
              <motion.div
                key={atendimento.id}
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
                          <Stethoscope className="w-4 h-4" /> {atendimento.serviceName}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewDetail(atendimento)}
                        className="hover:bg-purple-50"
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
              {searchTerm || selectedPatient !== "all" || selectedStatus !== "all" || startDate || endDate
                ? "Tente ajustar os filtros de busca"
                : "Você ainda não realizou nenhum atendimento"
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
                {/* Informações Gerais */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Informações Gerais</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-slate-500">Paciente</p>
                        <p className="font-semibold">{selectedAtendimento.patientName}</p>
                      </div>
                      <div>
                        <p className="text-sm text-slate-500">Serviço</p>
                        <p className="font-semibold">{selectedAtendimento.serviceName}</p>
                      </div>
                      <div>
                        <p className="text-sm text-slate-500">Data e Hora</p>
                        <p className="font-semibold">
                          {selectedAtendimento.attendance_date
                            ? format(new Date(selectedAtendimento.attendance_date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })
                            : "-"}
                        </p>
                      </div>
                      {selectedAtendimento.duration_minutes && (
                        <div>
                          <p className="text-sm text-slate-500">Duração</p>
                          <p className="font-semibold">{selectedAtendimento.duration_minutes} minutos</p>
                        </div>
                      )}
                      <div className="col-span-2">
                        <p className="text-sm text-slate-500">Status</p>
                        <Badge className={getStatusColor(selectedAtendimento.status)}>
                          {selectedAtendimento.status === "concluido" ? "Concluído" : "Em Andamento"}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Queixa Principal */}
                {selectedAtendimento.chief_complaint && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Queixa Principal</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-slate-700 whitespace-pre-wrap">{selectedAtendimento.chief_complaint}</p>
                    </CardContent>
                  </Card>
                )}

                {/* Sintomas */}
                {selectedAtendimento.symptoms && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Sintomas</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-slate-700 whitespace-pre-wrap">{selectedAtendimento.symptoms}</p>
                    </CardContent>
                  </Card>
                )}

                {/* Exame Físico */}
                {selectedAtendimento.physical_examination && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Exame Físico</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-slate-700 whitespace-pre-wrap">{selectedAtendimento.physical_examination}</p>
                    </CardContent>
                  </Card>
                )}

                {/* Diagnóstico */}
                {selectedAtendimento.diagnosis && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Diagnóstico</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-slate-700 whitespace-pre-wrap">{selectedAtendimento.diagnosis}</p>
                    </CardContent>
                  </Card>
                )}

                {/* Tratamento */}
                {selectedAtendimento.treatment && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Tratamento</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-slate-700 whitespace-pre-wrap">{selectedAtendimento.treatment}</p>
                    </CardContent>
                  </Card>
                )}

                {/* Recomendações */}
                {selectedAtendimento.recommendations && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Recomendações</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-slate-700 whitespace-pre-wrap">{selectedAtendimento.recommendations}</p>
                    </CardContent>
                  </Card>
                )}

                {/* Perguntas Personalizadas */}
                {selectedAtendimento.custom_questions && selectedAtendimento.custom_questions.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Informações Adicionais</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {selectedAtendimento.custom_questions.map((item, idx) => (
                        <div key={idx} className="border-b pb-3 last:border-b-0">
                          <p className="text-sm font-medium text-slate-700 mb-1">{item.question}</p>
                          <p className="text-slate-600">{item.answer}</p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {/* Próxima Consulta */}
                {selectedAtendimento.next_appointment && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Próxima Consulta</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-slate-700">
                        {format(new Date(selectedAtendimento.next_appointment), "dd/MM/yyyy", { locale: ptBR })}
                      </p>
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
                      <p className="text-slate-700 whitespace-pre-wrap">{selectedAtendimento.notes}</p>
                    </CardContent>
                  </Card>
                )}

                {/* Botão Fechar */}
                <div className="flex justify-end pt-4 border-t">
                  <Button onClick={() => setShowDetailModal(false)}>
                    Fechar
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}