import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Appointment } from "@/entities/Appointment";
import { Patient } from "@/entities/Patient";
import { Professional } from "@/entities/Professional";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { 
  Calendar, 
  Users, 
  UserCheck, 
  ArrowRight,
  Clock,
  DollarSign
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type ClinicSessionUser = {
  clinic_id?: string;
  full_name?: string;
} & Record<string, unknown>;

type TodayAppointmentRow = {
  id?: string;
  patient_id?: string;
  professional_id?: string;
  appointment_time?: string;
  status?: string;
  patientName: string;
  professionalName: string;
} & Record<string, unknown>;

export default function ClinicDashboard() {
  const [stats, setStats] = useState({
    todayAppointments: 0,
    totalPatients: 0,
    totalProfessionals: 0,
  });
  const [upcomingAppointments, setUpcomingAppointments] = useState<TodayAppointmentRow[]>([]);
  const [user, setUser] = useState<ClinicSessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const raw = sessionStorage.getItem("clinic_user");
      const sessionUser = raw ? (JSON.parse(raw) as ClinicSessionUser) : null;
      if (!sessionUser?.clinic_id) {
        setLoading(false);
        return;
      }
      setUser(sessionUser);
      
      const clinicId = sessionUser.clinic_id;
      const today = new Date();
      const todayString = format(today, "yyyy-MM-dd");

      const [patients, professionals, appointments] = await Promise.all([
        Patient.filter({ clinic_id: clinicId }),
        Professional.filter({ clinic_id: clinicId }),
        Appointment.filter({ 
          clinic_id: clinicId, 
          appointment_date: todayString,
          status: "agendado" // ou "confirmado"
        }, "appointment_time")
      ]);
      
      const appointmentsWithDetails = await Promise.all(
        appointments.map(async (apt) => {
          const [patientData] = await Patient.filter({ id: apt.patient_id });
          const [profData] = await Professional.filter({ id: apt.professional_id });
          return {
            ...apt,
            patientName: patientData?.full_name || "Desconhecido",
            professionalName: profData?.full_name || "Desconhecido",
          };
        })
      );
      
      setStats({
        todayAppointments: appointments.length,
        totalPatients: patients.length,
        totalProfessionals: professionals.length,
      });

      setUpcomingAppointments(appointmentsWithDetails);

    } catch (error: unknown) {
      console.error("Erro ao carregar dados do dashboard:", error);
    } finally {
      setLoading(false);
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
    <div className="p-8 bg-slate-50 min-h-full">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">
            Dashboard da Clínica
          </h1>
          <p className="text-slate-600">
            Olá, {user?.full_name}! Aqui está um resumo do seu dia.
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-blue-700">
                Agendamentos Hoje
              </CardTitle>
              <Calendar className="w-5 h-5 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-900">{stats.todayAppointments}</div>
              <p className="text-xs text-blue-600 mt-1">{format(new Date(), "eeee, dd 'de' MMMM", { locale: ptBR })}</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-green-700">
                Total de Pacientes
              </CardTitle>
              <Users className="w-5 h-5 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-900">{stats.totalPatients}</div>
              <p className="text-xs text-green-600 mt-1">Pacientes cadastrados</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-purple-700">
                Profissionais Ativos
              </CardTitle>
              <UserCheck className="w-5 h-5 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-900">{stats.totalProfessionals}</div>
              <p className="text-xs text-purple-600 mt-1">Profissionais na clínica</p>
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
                  Próximos Agendamentos de Hoje
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {upcomingAppointments.length > 0 ? (
                    upcomingAppointments.map((apt) => (
                      <div key={apt.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                        <div className="flex items-center gap-4">
                           <Avatar>
                              <AvatarFallback className="bg-gradient-to-r from-blue-100 to-blue-200 text-blue-700 font-semibold">
                                {apt.patientName?.charAt(0).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                          <div>
                            <p className="font-semibold text-slate-900">{apt.patientName}</p>
                            <p className="text-sm text-slate-500">com {apt.professionalName}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-slate-800 text-lg">{apt.appointment_time}</p>
                           <Badge variant="secondary" className="mt-1 bg-blue-100 text-blue-800 border-blue-200">{apt.status}</Badge>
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
                 <Link to={createPageUrl("Appointments")}>
                    <Button variant="outline" className="w-full mt-6">
                      Ver todos os agendamentos <ArrowRight className="w-4 h-4 ml-2"/>
                    </Button>
                  </Link>
              </CardContent>
            </Card>
          </div>

          <div>
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle>Ações Rápidas</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Link to={createPageUrl("Appointments")}>
                  <Button className="w-full justify-start bg-blue-50 text-blue-700 hover:bg-blue-100">
                    <Calendar className="w-5 h-5 mr-3"/> Novo Agendamento
                  </Button>
                </Link>
                 <Link to={createPageUrl("Patients")}>
                  <Button className="w-full justify-start bg-green-50 text-green-700 hover:bg-green-100">
                    <Users className="w-5 h-5 mr-3"/> Cadastrar Paciente
                  </Button>
                </Link>
                <Link to={createPageUrl("Services")}>
                  <Button className="w-full justify-start bg-orange-50 text-orange-700 hover:bg-orange-100">
                    <DollarSign className="w-5 h-5 mr-3"/> Faturamento
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
