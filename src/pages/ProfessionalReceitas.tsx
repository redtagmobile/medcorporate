import { useState, useEffect } from "react";
import { Receita } from "@/entities/Receita";
import { Patient } from "@/entities/Patient";
import { Appointment } from "@/entities/Appointment";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Pill,
  Eye,
  Plus,
  Send,
  Search,
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

import ReceitaViewer from "../components/clinic/ReceitaViewer";
import ReceitaForm, { type ReceitaPartial } from "../components/clinic/ReceitaForm";
import { Input } from "@/components/ui/input";

type ProfessionalSession = {
  id?: string;
  full_name?: string;
  crm?: string;
  clinic_ids?: string[];
  clinic_id?: string;
} & Record<string, unknown>;

type PatientRow = {
  id?: string;
  full_name?: string;
  clinic_id?: string;
} & Record<string, unknown>;

type AppointmentRow = {
  patient_id?: string;
} & Record<string, unknown>;

type ReceitaMedication = { name?: string } & Record<string, unknown>;
type ReceitaRow = {
  id?: string;
  patient_id?: string;
  professional_id?: string;
  prescription_date?: string;
  status?: string;
  medications?: ReceitaMedication[];
  shared_with_patient?: boolean;
  patientName?: string;
} & Record<string, unknown>;

export default function ProfessionalReceitas() {
  const [receitas, setReceitas] = useState<ReceitaRow[]>([]);
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [professional, setProfessional] = useState<ProfessionalSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [showViewer, setShowViewer] = useState(false);
  const [viewingReceita, setViewingReceita] = useState<ReceitaRow | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingReceita, setEditingReceita] = useState<ReceitaRow | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [todayAppointmentPatients, setTodayAppointmentPatients] = useState<string[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const raw = sessionStorage.getItem("professional_user");
      const sessionUser = raw ? (JSON.parse(raw) as ProfessionalSession) : null;
      setProfessional(sessionUser);
      
      if (sessionUser?.id) {
        // Busca apenas as receitas deste profissional
        const receitasData = (await Receita.filter(
          { professional_id: sessionUser.id },
          "-created_date",
        )) as ReceitaRow[];
        
        // Busca pacientes apenas das clínicas onde o profissional trabalha
        const allPatients = (await Patient.list()) as PatientRow[];
        const patientsData = allPatients.filter((p) =>
          p.clinic_id ? sessionUser.clinic_ids?.includes(p.clinic_id) : false,
        );

        // Busca agendamentos de hoje para este profissional
        const today = format(new Date(), 'yyyy-MM-dd');
        const appointmentsData = (await Appointment.filter({
          professional_id: sessionUser.id,
          appointment_date: today,
        })) as AppointmentRow[];
        const todayPatientIds = appointmentsData
          .map((apt) => apt.patient_id)
          .filter((id): id is string => Boolean(id));
        setTodayAppointmentPatients(todayPatientIds);

        // Enriquece as receitas
        const enrichedReceitas = receitasData.map((receita) => {
          const patient = patientsData.find((p) => p.id === receita.patient_id);
          return {
            ...receita,
            patientName: patient?.full_name || "Paciente não encontrado"
          };
        });

        setReceitas(enrichedReceitas);
        setPatients(patientsData);
      }
    } catch (error: unknown) {
      console.error("Erro ao carregar receitas:", error);
    }
    setLoading(false);
  };

  const handleViewReceita = (receita: ReceitaRow) => {
    setViewingReceita(receita);
    setShowViewer(true);
  };

  const handleSaveReceita = async (receitaData: Record<string, unknown>) => {
    if (!professional?.id) return;
    try {
      const dataWithClinic = {
        ...receitaData,
        clinic_id: professional.clinic_ids?.[0] || professional.clinic_id,
        professional_id: professional.id,
      };

      if (editingReceita) {
        // Profissional não pode editar receita finalizada
        if (editingReceita.status === "assinada") {
          alert("Receita finalizada não pode ser alterada.");
          return;
        }
        if (!editingReceita.id) return;
        await Receita.update(editingReceita.id, dataWithClinic);
      } else {
        await Receita.create(dataWithClinic);
      }
      
      setShowForm(false);
      setEditingReceita(null);
      loadData();
    } catch (error: unknown) {
      console.error("Erro ao salvar receita:", error);
      alert("Erro ao salvar receita. Tente novamente.");
    }
  };

  const handleSendToPatient = async (receita: ReceitaRow) => {
    if (!receita.id) return;
    try {
      await Receita.update(receita.id, {
        shared_with_patient: true,
        shared_at: new Date().toISOString()
      });
      alert("Receita enviada para o paciente com sucesso!");
      loadData();
    } catch (error: unknown) {
      console.error("Erro ao enviar receita:", error);
      alert("Erro ao enviar receita. Tente novamente.");
    }
  };

  const getStatusColor = (status: string | undefined) => {
    switch (status) {
      case "assinada": return "bg-green-100 text-green-800 border-green-200";
      case "rascunho": return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "cancelada": return "bg-red-100 text-red-800 border-red-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const filteredReceitas = receitas.filter((receita) => {
    const matchesSearch = searchTerm === "" || 
      (receita.patientName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      receita.medications?.some((med) =>
        (med.name || "").toLowerCase().includes(searchTerm.toLowerCase()),
      );
    
    if (!receita.prescription_date) return false;
    const receitaDate = new Date(receita.prescription_date + 'T00:00:00');
    const matchesStartDate = !startDate || receitaDate >= new Date(startDate + 'T00:00:00');
    const matchesEndDate = !endDate || receitaDate <= new Date(endDate + 'T23:59:59');
    
    return matchesSearch && matchesStartDate && matchesEndDate;
  });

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
              Minhas Receitas
            </h1>
            <p className="text-slate-600">
              Prescrições para pacientes agendados hoje
            </p>
          </div>
          <Button
            onClick={() => {
              setEditingReceita(null);
              setShowForm(true);
            }}
            className="bg-purple-600 hover:bg-purple-700"
            disabled={todayAppointmentPatients.length === 0}
            title={todayAppointmentPatients.length === 0 ? "Nenhum paciente agendado para hoje" : ""}
          >
            <Plus className="w-5 h-5 mr-2" />
            Nova Receita
          </Button>
        </div>

        {/* Barra de Pesquisa e Filtros */}
        <Card className="shadow-lg mb-6">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
                  <Input
                    placeholder="Buscar por paciente ou medicamento..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <div>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabela de Receitas */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Pill className="w-5 h-5" />
              Receitas Prescritas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Paciente</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Medicamentos</TableHead>
                  <TableHead className="text-center">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReceitas.length > 0 ? filteredReceitas.map((receita) => (
                  <TableRow key={receita.id}>
                    <TableCell className="font-medium">{receita.patientName}</TableCell>
                    <TableCell>
                      {format(new Date(receita.prescription_date + 'T00:00:00'), "dd/MM/yyyy", { locale: ptBR })}
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(receita.status)}>
                        {receita.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {receita.medications?.length || 0} item(s)
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewReceita(receita)}
                          className="text-purple-600 hover:text-purple-700"
                          title="Visualizar"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        {receita.status === "assinada" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleSendToPatient(receita)}
                            className="text-blue-600 hover:text-blue-700"
                            title="Enviar para Paciente"
                            disabled={receita.shared_with_patient}
                          >
                            <Send className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      <Pill className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                      <p className="text-slate-500">Você ainda não prescreveu nenhuma receita</p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Form Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingReceita ? "Editar Receita" : "Nova Receita"}
              </DialogTitle>
            </DialogHeader>
            <ReceitaForm
              receita={editingReceita as ReceitaPartial | null}
              patients={patients
                .filter((p) => (p.id ? todayAppointmentPatients.includes(p.id) : false))
                .filter((p): p is { id: string; full_name?: string } => typeof p.id === "string")}
              professionals={professional?.id ? [{ id: professional.id, full_name: professional.full_name, crm: professional.crm }] : []}
              onSave={handleSaveReceita}
              onCancel={() => {
                setShowForm(false);
                setEditingReceita(null);
              }}
              isProfessionalView={true}
            />
          </DialogContent>
        </Dialog>

        {/* Viewer Dialog */}
        <Dialog open={showViewer} onOpenChange={setShowViewer}>
          <DialogContent className="max-w-4xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle>Visualizar Receita</DialogTitle>
            </DialogHeader>
            {viewingReceita && (
              <ReceitaViewer
                receita={viewingReceita}
                onClose={() => setShowViewer(false)}
                onUpdate={() => {}} // Profissional não pode alterar
                readOnly={true}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}