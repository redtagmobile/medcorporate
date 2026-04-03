import { useState, useEffect } from "react";
import { Appointment } from "@/entities/Appointment";
import { Patient } from "@/entities/Patient";
import { Service } from "@/entities/Service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  DollarSign, 
  TrendingUp,
  CheckCircle
} from "lucide-react";
import TablePagination from "../components/ui/TablePagination";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type ProfSession = {
  id?: string;
  clinic_id?: string;
  clinic_ids?: string[];
  commission_percentage?: number;
};

type AppointmentRow = {
  id: string;
  patient_id?: string;
  service_id?: string;
  appointment_date: string;
};

type PatientRow = { id: string; full_name?: string };
type ServiceRow = { id: string; name?: string; price?: number };

type EnrichedAppointment = AppointmentRow & {
  patientName: string;
  serviceName: string;
  servicePrice: number;
  commissionAmount: number;
};

export default function ProfessionalComissoes() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [appointments, setAppointments] = useState<EnrichedAppointment[]>([]);
  const [professional, setProfessional] = useState<ProfSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), "yyyy-MM"));

  useEffect(() => {
    loadData();
  }, []);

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

      const clinicIdForFilter =
        sessionUser?.clinic_id ?? sessionUser?.clinic_ids?.[0];

      if (sessionUser?.id && clinicIdForFilter) {
        const [appointmentsData, patientsData, servicesData] = await Promise.all([
          Appointment.filter(
            {
              professional_id: sessionUser.id,
              status: "concluido",
            },
            "-appointment_date"
          ),
          Patient.filter({ clinic_id: clinicIdForFilter }),
          Service.filter({ clinic_id: clinicIdForFilter }),
        ]);

        const apts = appointmentsData as AppointmentRow[];
        const pats = patientsData as PatientRow[];
        const svcs = servicesData as ServiceRow[];

        const enrichedAppointments: EnrichedAppointment[] = apts.map((apt) => {
          const patient = pats.find((p) => p.id === apt.patient_id);
          const service = svcs.find((s) => s.id === apt.service_id);

          const servicePrice = service?.price ?? 0;
          const commissionPercentage = sessionUser.commission_percentage ?? 0;
          const commissionAmount = (servicePrice * commissionPercentage) / 100;

          return {
            ...apt,
            patientName: patient?.full_name || "Paciente não encontrado",
            serviceName: service?.name || "Serviço não encontrado",
            servicePrice,
            commissionAmount,
          };
        });

        setAppointments(enrichedAppointments);
      }
    } catch (error: unknown) {
      console.error("Erro ao carregar dados de comissão:", error);
    }
    setLoading(false);
  };

  // Filtra por mês selecionado
  const filteredAppointments = appointments.filter(apt => {
    const appointmentMonth = format(new Date(apt.appointment_date + 'T00:00:00'), "yyyy-MM");
    return appointmentMonth === selectedMonth;
  });

  // Cálculos
  const totalServices = filteredAppointments.length;
  const totalRevenue = filteredAppointments.reduce((sum, apt) => sum + (apt.servicePrice || 0), 0);
  const totalCommission = filteredAppointments.reduce((sum, apt) => sum + (apt.commissionAmount || 0), 0);

  // Gera opções de meses (últimos 12 meses)
  const getMonthOptions = (): { value: string; label: string }[] => {
    const options: { value: string; label: string }[] = [];
    const today = new Date();
    for (let i = 0; i < 12; i++) {
      const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const value = format(date, "yyyy-MM");
      const label = format(date, "MMMM 'de' yyyy", { locale: ptBR });
      options.push({ value, label });
    }
    return options;
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  const monthOptions = getMonthOptions();

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">
              Minhas Comissões
            </h1>
            <p className="text-slate-600">
              Acompanhe suas comissões por atendimento realizado
            </p>
            <p className="text-sm text-purple-600 mt-1">
              Percentual de comissão: {professional?.commission_percentage || 0}%
            </p>
          </div>
          
          <div className="w-64">
            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {monthOptions.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-green-700">
                Total de Atendimentos
              </CardTitle>
              <CheckCircle className="w-5 h-5 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-900">{totalServices}</div>
              <p className="text-xs text-green-600 mt-1">Atendimentos concluídos</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-blue-700">
                Receita Gerada
              </CardTitle>
              <TrendingUp className="w-5 h-5 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-900">
                R$ {totalRevenue.toFixed(2)}
              </div>
              <p className="text-xs text-blue-600 mt-1">Total em serviços</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-purple-700">
                Minha Comissão
              </CardTitle>
              <DollarSign className="w-5 h-5 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-900">
                R$ {totalCommission.toFixed(2)}
              </div>
              <p className="text-xs text-purple-600 mt-1">
                {professional?.commission_percentage || 0}% dos atendimentos
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Tabela Detalhada */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="w-5 h-5" />
              Detalhamento por Atendimento
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Paciente</TableHead>
                  <TableHead>Serviço</TableHead>
                  <TableHead>Valor do Serviço</TableHead>
                  <TableHead>Comissão (%)</TableHead>
                  <TableHead>Valor da Comissão</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAppointments.length > 0 ? filteredAppointments.slice((currentPage - 1) * pageSize, currentPage * pageSize).map(apt => (
                  <TableRow key={apt.id}>
                    <TableCell>
                      {format(new Date(apt.appointment_date + 'T00:00:00'), "dd/MM/yyyy", { locale: ptBR })}
                    </TableCell>
                    <TableCell className="font-medium">{apt.patientName}</TableCell>
                    <TableCell>{apt.serviceName}</TableCell>
                    <TableCell>R$ {(apt.servicePrice || 0).toFixed(2)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                        {professional?.commission_percentage || 0}%
                      </Badge>
                    </TableCell>
                    <TableCell className="font-bold text-green-600">
                      R$ {(apt.commissionAmount || 0).toFixed(2)}
                    </TableCell>
                  </TableRow>
                )) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      <DollarSign className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                      <p className="text-slate-500">
                        Nenhum atendimento concluído no período selecionado
                      </p>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <TablePagination total={filteredAppointments.length} pageSize={pageSize} currentPage={currentPage} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}