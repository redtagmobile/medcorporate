import { useState, useEffect } from "react";
import { Appointment } from "@/entities/Appointment";
import { Patient } from "@/entities/Patient";
import { Professional } from "@/entities/Professional";
import { Clinic } from "@/entities/Clinic";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Calendar, CheckCircle, Clock } from "lucide-react";
import { format } from "date-fns";

type ClinicSessionUser = {
  clinic_id?: string;
} & Record<string, unknown>;

type ClinicRow = {
  id?: string;
  name?: string;
} & Record<string, unknown>;

type AppointmentEnriched = {
  id?: string;
  patient_id?: string;
  professional_id?: string;
  appointment_date?: string;
  appointment_time?: string;
  status?: string;
  payment_status?: string;
  patientName: string;
  professionalName: string;
} & Record<string, unknown>;

const STATUS_BADGE_MAP: Record<string, string> = {
  agendado: "bg-slate-100 text-slate-700",
  confirmado: "bg-blue-100 text-blue-700",
  em_andamento: "bg-yellow-100 text-yellow-700",
  concluido: "bg-green-100 text-green-700",
  cancelado: "bg-red-100 text-red-700",
  faltou: "bg-orange-100 text-orange-700",
};

export default function DashboardRecepcao() {
  const [appointments, setAppointments] = useState<AppointmentEnriched[]>([]);
  const [clinic, setClinic] = useState<ClinicRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    today: 0,
    completed: 0,
    pending: 0,
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const raw = sessionStorage.getItem("clinic_user");
      const sessionUser = raw ? (JSON.parse(raw) as ClinicSessionUser) : null;

      if (sessionUser?.clinic_id) {
        const [aptsData, clinicData] = await Promise.all([
          Appointment.filter({ clinic_id: sessionUser.clinic_id }, "-appointment_date"),
          Clinic.filter({ id: sessionUser.clinic_id }),
        ]);

        const today = format(new Date(), "yyyy-MM-dd");
        const todayAppts = aptsData.filter((a) => a.appointment_date === today);

        const allPatients = await Patient.filter({ clinic_id: sessionUser.clinic_id });
        const allProfessionals = await Professional.list();

        const enriched: AppointmentEnriched[] = aptsData.slice(0, 10).map((apt) => ({
          ...apt,
          patientName: allPatients.find((p) => p.id === apt.patient_id)?.full_name || "N/A",
          professionalName: allProfessionals.find((p) => p.id === apt.professional_id)?.full_name || "N/A",
        }));

        setAppointments(enriched);
        setClinic((clinicData[0] as ClinicRow | undefined) ?? null);
        setStats({
          today: todayAppts.length,
          completed: todayAppts.filter((a) => a.status === "concluido").length,
          pending: aptsData.filter((a) => a.payment_status === "pendente" && a.status === "concluido").length,
        });
      }
    } catch (error: unknown) {
      console.error("Erro ao carregar dados:", error);
    }
    setLoading(false);
  };

  const getStatusBadge = (status: string | undefined) =>
    (status && STATUS_BADGE_MAP[status]) || "bg-gray-100 text-gray-700";

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Dashboard da Recepção</h1>
          <p className="text-slate-500 text-sm mt-1">{clinic?.name}</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardContent className="p-6 flex items-center gap-4">
              <Calendar className="w-10 h-10 text-blue-600" />
              <div>
                <p className="text-sm text-blue-700 font-medium">Agendamentos Hoje</p>
                <p className="text-3xl font-bold text-blue-900">{stats.today}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardContent className="p-6 flex items-center gap-4">
              <CheckCircle className="w-10 h-10 text-green-600" />
              <div>
                <p className="text-sm text-green-700 font-medium">Concluídos Hoje</p>
                <p className="text-3xl font-bold text-green-900">{stats.completed}</p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
            <CardContent className="p-6 flex items-center gap-4">
              <Clock className="w-10 h-10 text-orange-600" />
              <div>
                <p className="text-sm text-orange-700 font-medium">Pagamentos Pendentes</p>
                <p className="text-3xl font-bold text-orange-900">{stats.pending}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Próximos Agendamentos */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Próximos Agendamentos
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Paciente</TableHead>
                  <TableHead>Profissional</TableHead>
                  <TableHead>Data/Hora</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {appointments.length > 0 ? (
                  appointments.map(apt => (
                    <TableRow key={apt.id}>
                      <TableCell className="font-medium">{apt.patientName}</TableCell>
                      <TableCell>{apt.professionalName}</TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <p>{apt.appointment_date ? format(new Date(apt.appointment_date + 'T00:00:00'), "dd/MM/yyyy") : "-"}</p>
                          <p className="text-slate-500">{apt.appointment_time}</p>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge className={getStatusBadge(apt.status)}>
                          {apt.status?.replace("_", " ")}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center h-24 text-slate-500">
                      Nenhum agendamento próximo
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}