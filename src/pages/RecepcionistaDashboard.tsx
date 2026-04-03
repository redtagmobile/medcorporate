import { useState, useEffect } from "react";
import { Appointment } from "@/entities/Appointment";
import { Patient } from "@/entities/Patient";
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
  Building2
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

type ReceptionistProfile = {
  id?: string;
  full_name?: string;
  clinic_ids?: string[];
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

export default function RecepcionistaDashboard() {
  const [stats, setStats] = useState({
    todayAppointments: 0,
    totalPatients: 0,
  });
  const [upcomingAppointments, setUpcomingAppointments] = useState<TodayAptWithPatient[]>([]);
  const [receptionist, setReceptionist] = useState<ReceptionistProfile | null>(null);
  const [clinics, setClinics] = useState<ClinicSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const raw = sessionStorage.getItem("professional_user");
      const sessionUser = raw ? (JSON.parse(raw) as ReceptionistProfile) : null;
      if (!sessionUser?.id) {
        setLoading(false);
        return;
      }
      // Recarrega dados atualizados do profissional
      const [freshProfData] = await Professional.filter({ id: sessionUser.id });
      const profData = freshProfData || sessionUser;
      setReceptionist(profData);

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

      // Busca todos os agendamentos da clínica do recepcionista
      const allAppointmentsToday = await Appointment.filter({ 
        appointment_date: todayString
      }, "appointment_time");

      // Filtra agendamentos das clínicas do recepcionista
      const clinicIds = profData?.clinic_ids || [];
      const appointmentsFiltered = allAppointmentsToday.filter((apt) => {
        const appointmentClinic = clinicIds.find((cid: string) => cid === apt.clinic_id);
        return !!appointmentClinic;
      });

      // Busca todos os agendamentos para contar pacientes únicos
      const allAppointments = await Appointment.filter({ 
        clinic_id: clinicIds[0] // Recepcionista trabalha com uma clínica
      });

      // Enriquece agendamentos com dados do paciente
      const appointmentsWithDetails = await Promise.all(
        appointmentsFiltered.map(async (apt) => {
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
        todayAppointments: appointmentsFiltered.length,
        totalPatients: uniquePatients.length,
      });

      setUpcomingAppointments(appointmentsWithDetails);

    } catch (error: unknown) {
      console.error("Erro ao carregar dados do dashboard de recepção:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
      </div>
    );
  }

  return (
    <div className="p-8 bg-slate-50 min-h-full">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">
            Painel de Recepção
          </h1>
          <p className="text-slate-600">
            Olá, {receptionist?.full_name}! Aqui está o resumo da recepção.
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-orange-700">
                Agendamentos Hoje
              </CardTitle>
              <Calendar className="w-5 h-5 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-orange-900">{stats.todayAppointments}</div>
              <p className="text-xs text-orange-600 mt-1">{format(new Date(), "eeee, dd 'de' MMMM", { locale: ptBR })}</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-blue-700">
                Total de Pacientes
              </CardTitle>
              <Users className="w-5 h-5 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-900">{stats.totalPatients}</div>
              <p className="text-xs text-blue-600 mt-1">Pacientes cadastrados</p>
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
                  Agendamentos de Hoje
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {upcomingAppointments.length > 0 ? (
                    upcomingAppointments.map((apt) => (
                      <div key={apt.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                        <div className="flex items-center gap-4">
                          <Avatar>
                            <AvatarFallback className="bg-gradient-to-r from-orange-100 to-orange-200 text-orange-700 font-semibold">
                              {apt.patientName?.charAt(0).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-semibold text-slate-900">{apt.patientName}</p>
                            <p className="text-sm text-slate-500">{apt.appointment_time}</p>
                          </div>
                        </div>
                        <Badge variant="secondary" className="mt-1 bg-orange-100 text-orange-800 border-orange-200">{apt.status}</Badge>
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
                <CardTitle>Ações Rápidas</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button 
                  className="w-full justify-start bg-orange-50 text-orange-700 hover:bg-orange-100"
                  onClick={() => navigate(createPageUrl('Appointments'))}
                >
                  <Calendar className="w-5 h-5 mr-3"/> Agendamentos
                </Button>
                <Button 
                  className="w-full justify-start bg-blue-50 text-blue-700 hover:bg-blue-100"
                  onClick={() => navigate(createPageUrl('Patients'))}
                >
                  <Users className="w-5 h-5 mr-3"/> Pacientes
                </Button>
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
      </div>
    </div>
  );
}