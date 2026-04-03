import { useState, useEffect } from "react";
import { Appointment } from "@/entities/Appointment";
import { Patient } from "@/entities/Patient";
import { Atendimento } from "@/entities/Atendimento";
import { Professional } from "@/entities/Professional";
import { Clinic } from "@/entities/Clinic";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, 
  Users, 
  Clock,
  Activity,
  Stethoscope,
  FileText,
  Building2,
} from "lucide-react";
import DocumentosUpload, { type ProfissionalDocumento } from "@/components/professional/DocumentosUpload";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

type ProfessionalProfile = {
  id?: string;
  full_name?: string;
  specialty?: string;
  clinic_name?: string;
  conselho_profissional?: string;
  crm?: string;
  clinic_ids?: string[];
  documentos?: ProfissionalDocumento[];
} & Record<string, unknown>;

type ClinicSummary = {
  id?: string;
  name?: string;
  nickname?: string;
  city?: string;
} & Record<string, unknown>;

type TodayAptWithPatient = {
  id?: string;
  patient_id?: string;
  appointment_time?: string;
  status?: string;
  patientName: string;
} & Record<string, unknown>;

export default function ProfessionalDashboard() {
  const [stats, setStats] = useState({
    todayAppointments: 0,
    totalPatients: 0,
    completedAttendances: 0,
  });
  const [upcomingAppointments, setUpcomingAppointments] = useState<TodayAptWithPatient[]>([]);
  const [professional, setProfessional] = useState<ProfessionalProfile | null>(null);
  const [clinics, setClinics] = useState<ClinicSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingDocs, setSavingDocs] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const raw = sessionStorage.getItem("professional_user");
      const sessionUser = raw ? (JSON.parse(raw) as ProfessionalProfile) : null;
      if (!sessionUser?.id) {
        setLoading(false);
        return;
      }
      // Recarrega dados atualizados do profissional
      const [freshProfData] = await Professional.filter({ id: sessionUser.id });
      const profData = freshProfData || sessionUser;
      setProfessional(profData);

      // Busca as clínicas do profissional
      if (profData?.clinic_ids && profData.clinic_ids.length > 0) {
        const clinicsData = await Promise.all(
          profData.clinic_ids.map((clinicId: string) => Clinic.filter({ id: clinicId })),
        );
        setClinics(
          clinicsData.map((result) => result[0]).filter((c): c is ClinicSummary => Boolean(c)),
        );
      }
      
      const today = new Date();
      const todayString = format(today, "yyyy-MM-dd");

      // Busca agendamentos de hoje do profissional
      const appointments = await Appointment.filter({ 
        professional_id: sessionUser.id,
        appointment_date: todayString
      }, "appointment_time");

      // Busca todos os agendamentos do profissional para contar pacientes únicos
      const allAppointments = await Appointment.filter({ 
        professional_id: sessionUser.id
      });

      // Busca atendimentos concluídos
      const completedAttendances = await Atendimento.filter({
        professional_id: sessionUser.id,
        status: "concluido"
      });

      // Enriquece agendamentos com dados do paciente
      const appointmentsWithDetails = await Promise.all(
        appointments.map(async (apt) => {
          const [patientData] = await Patient.filter({ id: apt.patient_id });
          return {
            ...apt,
            patientName: patientData?.full_name || "Desconhecido",
          };
        })
      );

      // Conta pacientes únicos
      const uniquePatients = [...new Set(allAppointments.map(apt => apt.patient_id))];
      
      setStats({
        todayAppointments: appointments.length,
        totalPatients: uniquePatients.length,
        completedAttendances: completedAttendances.length,
      });

      setUpcomingAppointments(appointmentsWithDetails);
      setProfessional(profData);

    } catch (error: unknown) {
      console.error("Erro ao carregar dados do dashboard:", error);
    } finally {
      setLoading(false);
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
    <div className="p-8 bg-slate-50 min-h-full">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
         <div className="mb-8">
           <h1 className="text-4xl font-bold text-slate-900 mb-2">
             Meu Painel
           </h1>
           <p className="text-slate-600">
             Olá, {professional?.full_name}! Aqui está um resumo do seu dia.
           </p>
          <p className="text-sm text-purple-600 mt-1">
            {professional?.specialty} • {professional?.clinic_name}
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-purple-700">
                Agendamentos Hoje
              </CardTitle>
              <Calendar className="w-5 h-5 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-900">{stats.todayAppointments}</div>
              <p className="text-xs text-purple-600 mt-1">{format(new Date(), "eeee, dd 'de' MMMM", { locale: ptBR })}</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-blue-700">
                Meus Pacientes
              </CardTitle>
              <Users className="w-5 h-5 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-900">{stats.totalPatients}</div>
              <p className="text-xs text-blue-600 mt-1">Pacientes atendidos</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-green-700">
                Atendimentos Realizados
              </CardTitle>
              <Activity className="w-5 h-5 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-900">{stats.completedAttendances}</div>
              <p className="text-xs text-green-600 mt-1">Consultas concluídas</p>
            </CardContent>
          </Card>
        </div>

        {/* Upcoming Appointments and Quick Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  Meus Agendamentos de Hoje
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {upcomingAppointments.length > 0 ? (
                    upcomingAppointments.map((apt) => (
                      <div key={apt.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                        <div className="flex items-center gap-4">
                           <Avatar>
                              <AvatarFallback className="bg-gradient-to-r from-purple-100 to-purple-200 text-purple-700 font-semibold">
                                {apt.patientName?.charAt(0).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                          <div>
                            <p className="font-semibold text-slate-900">{apt.patientName}</p>
                            <p className="text-sm text-slate-500">Agendamento</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-slate-800 text-lg">{apt.appointment_time}</p>
                           <Badge variant="secondary" className="mt-1 bg-purple-100 text-purple-800 border-purple-200">{apt.status}</Badge>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-slate-500">
                      <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                      <p>Nenhum agendamento para hoje.</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          <div>
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle>Acesso Rápido</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link to={createPageUrl('ProfessionalAgenda')} className="w-full">
                  <Button className="w-full justify-start bg-purple-50 text-purple-700 hover:bg-purple-100">
                    <Calendar className="w-5 h-5 mr-3"/> Minha Agenda
                  </Button>
                </Link>
                <Link to={createPageUrl('Patients')} className="w-full">
                  <Button className="w-full justify-start bg-blue-50 text-blue-700 hover:bg-blue-100">
                    <Users className="w-5 h-5 mr-3"/> Meus Pacientes
                  </Button>
                </Link>
                <Link to={createPageUrl('ProfessionalAtendimentos')} className="w-full">
                  <Button className="w-full justify-start bg-green-50 text-green-700 hover:bg-green-100">
                    <Stethoscope className="w-5 h-5 mr-3"/> Atendimentos
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <Card className="shadow-lg mt-6">
              <CardHeader>
                <CardTitle className="text-sm">Informações</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <p><span className="font-medium">{professional?.conselho_profissional || "Nº"}:</span> {professional?.crm}</p>
                  <p><span className="font-medium">Especialidade:</span> {professional?.specialty}</p>
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-lg mt-6">
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#007066]" />
                  Clínicas
                </CardTitle>
              </CardHeader>
              <CardContent>
                {clinics.length > 0 ? (
                  <div className="space-y-2">
                    {clinics.map(clinic => (
                      <div key={clinic.id} className="flex items-center justify-between p-2 bg-slate-50 rounded">
                        <div>
                          <p className="font-medium text-sm text-slate-900">{clinic.nickname || clinic.name}</p>
                          <p className="text-xs text-slate-500">{clinic.city}</p>
                        </div>
                        <Badge className="bg-[#007066] text-white">Ativa</Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">Nenhuma clínica cadastrada.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Documentos */}
        <div className="mt-6">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#007066]" />
                Meus Documentos
              </CardTitle>
              <p className="text-sm text-slate-500">Título profissional, diplomas e certificados</p>
            </CardHeader>
            <CardContent>
              <DocumentosUpload
                documentos={professional?.documentos || []}
                onChange={async (docs) => {
                  const id = professional?.id;
                  if (!id) return;
                  setSavingDocs(true);
                  try {
                    await Professional.update(id, { documentos: docs });
                    setProfessional((prev) => (prev ? { ...prev, documentos: docs } : prev));
                  } finally {
                    setSavingDocs(false);
                  }
                }}
              />
              {savingDocs && <p className="text-xs text-slate-400 mt-2">Salvando...</p>}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}