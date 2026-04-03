import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, FileText, Pill, ArrowRight } from "lucide-react";
import { Appointment } from "@/entities/Appointment";

type PatientSessionUser = {
  id?: string;
  full_name?: string;
} & Record<string, unknown>;

type NextAppointmentRow = {
  appointment_date?: string;
  appointment_time?: string;
} & Record<string, unknown>;

export default function PatientDashboard() {
  const [patient, setPatient] = useState<PatientSessionUser | null>(null);
  const [nextAppointment, setNextAppointment] = useState<NextAppointmentRow | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const raw = sessionStorage.getItem("patient_user");
        const sessionUser = raw ? (JSON.parse(raw) as PatientSessionUser) : null;
        setPatient(sessionUser);

        if (sessionUser?.id) {
          const today = new Date().toISOString().split("T")[0];
          const appointments = (await Appointment.filter(
            { patient_id: sessionUser.id, appointment_date: { $gte: today } },
            "appointment_date",
            1,
          )) as NextAppointmentRow[];
          if (appointments.length > 0) {
            setNextAppointment(appointments[0]);
          }
        }
      } catch (error: unknown) {
        console.error("Erro ao carregar dados do paciente:", error);
      }
      setLoading(false);
    };

    loadData();
  }, []);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 bg-slate-50 min-h-full">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-slate-800">
            Olá, {patient?.full_name?.split(' ')[0]}!
          </h1>
          <p className="text-slate-600 mt-2 text-lg">
            Bem-vindo(a) ao seu portal do paciente.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card de Próximo Agendamento */}
          <Card className="col-span-1 md:col-span-2 bg-gradient-to-r from-teal-500 to-teal-600 text-white shadow-lg">
            <CardHeader>
              <CardTitle className="text-2xl">Seu Próximo Agendamento</CardTitle>
            </CardHeader>
            <CardContent>
              {nextAppointment ? (
                <div>
                  <p className="text-xl font-semibold">
                    {new Date(nextAppointment.appointment_date + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </p>
                  <p className="text-lg">às {nextAppointment.appointment_time}</p>
                </div>
              ) : (
                <p>Você não tem agendamentos futuros.</p>
              )}
              <Link to={createPageUrl("PatientAppointments")}>
                <Button variant="secondary" className="mt-4 bg-white text-teal-600 hover:bg-slate-100">
                  Ver todos agendamentos
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* Cards de Navegação */}
          <Link to={createPageUrl("PatientAppointments")}>
            <Card className="hover:shadow-xl hover:border-teal-500 transition-all duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-lg font-medium text-slate-700">Meus Agendamentos</CardTitle>
                <Calendar className="h-6 w-6 text-teal-500" />
              </CardHeader>
              <CardContent>
                <p className="text-slate-500">Visualize e marque novas consultas.</p>
              </CardContent>
            </Card>
          </Link>
          
          <Link to={createPageUrl("PatientReceitas")}>
            <Card className="hover:shadow-xl hover:border-teal-500 transition-all duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-lg font-medium text-slate-700">Minhas Receitas</CardTitle>
                <Pill className="h-6 w-6 text-teal-500" />
              </CardHeader>
              <CardContent>
                <p className="text-slate-500">Acesse suas receitas médicas digitais.</p>
              </CardContent>
            </Card>
          </Link>

          <Link to={createPageUrl("PatientAtestados")}>
            <Card className="hover:shadow-xl hover:border-teal-500 transition-all duration-300">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-lg font-medium text-slate-700">Meus Atestados</CardTitle>
                <FileText className="h-6 w-6 text-teal-500" />
              </CardHeader>
              <CardContent>
                <p className="text-slate-500">Veja seus atestados médicos emitidos.</p>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </div>
  );
}