import { useState, useEffect } from "react";
import { Appointment } from "@/entities/Appointment";
import { Patient } from "@/entities/Patient";
import { Service } from "@/entities/Service";
import { Clinic } from "@/entities/Clinic";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  ChevronLeft, 
  ChevronRight, 
  Grid, 
  List, 
  Filter 
} from "lucide-react";
import { format, startOfWeek, endOfWeek, addWeeks, subWeeks, addMonths, subMonths, addDays as addDaysToDate } from "date-fns";
import { ptBR } from "date-fns/locale";

import DailyView from "../components/clinic/DailyView";
import WeeklyView from "../components/clinic/WeeklyView";
import MonthlyView from "../components/clinic/MonthlyView";
import ListView, { type ListViewAppointment } from "../components/clinic/ListView";

type ProfessionalSession = {
  id?: string;
  full_name?: string;
  clinic_name?: string;
  clinic_ids?: string[];
  clinic_id?: string;
  user_type?: string;
} & Record<string, unknown>;

type PatientRow = {
  id?: string;
  full_name?: string;
  clinic_id?: string;
  whatsapp_number?: string;
} & Record<string, unknown>;

type ServiceRow = {
  id?: string;
  name?: string;
  clinic_id?: string;
} & Record<string, unknown>;

type ClinicRow = {
  id?: string;
  name?: string;
  nickname?: string;
} & Record<string, unknown>;

type AppointmentRow = {
  id?: string;
  patient_id?: string;
  service_id?: string;
  clinic_id?: string;
  appointment_date?: string;
  appointment_time?: string;
  status?: string;
} & Record<string, unknown>;

type EnrichedAppointment = ListViewAppointment &
  AppointmentRow & {
  id: string;
  patientName: string;
  professionalName: string;
  serviceName: string;
  clinicName: string;
  professionalColor: string;
};

export default function ProfessionalAgenda() {
  const [appointments, setAppointments] = useState<{ enriched: EnrichedAppointment[]; raw: AppointmentRow[] }>({
    enriched: [],
    raw: [],
  });
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [clinics, setClinics] = useState<ClinicRow[]>([]);
  const [professional, setProfessional] = useState<ProfessionalSession | null>(null);
  const [loading, setLoading] = useState(true);
  
  // View states
  const [viewMode, setViewMode] = useState("calendar"); // "calendar" ou "list"
  const [viewType, setViewType] = useState("weekly"); // "daily", "weekly", "monthly"
  const [currentDate, setCurrentDate] = useState(new Date());
  
  // Filter states
  const [statusFilter, setStatusFilter] = useState("all");
  const [clinicFilter, setClinicFilter] = useState("all");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const raw = sessionStorage.getItem("professional_user");
      const sessionUser = raw ? (JSON.parse(raw) as ProfessionalSession) : null;
      setProfessional(sessionUser);
      
      if (sessionUser?.id && sessionUser?.clinic_ids && sessionUser.clinic_ids.length > 0) {
        // Carrega dados de todas as clínicas do profissional
        const appointmentsData = (await Appointment.filter(
          { professional_id: sessionUser.id },
          "-appointment_date",
        )) as AppointmentRow[];
        
        // Busca todas as clínicas e filtra apenas as do profissional
        const clinicsData = (await Clinic.list()) as ClinicRow[];
        const professionalClinics = clinicsData.filter((c) =>
          c.id ? sessionUser.clinic_ids?.includes(c.id) : false,
        );
        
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

        const rawAppointments = [...appointmentsData];

        const enrichedAppointments: EnrichedAppointment[] = appointmentsData.map((apt) => {
          const patient = patientsData.find((p) => p.id === apt.patient_id);
          const service = servicesData.find((s) => s.id === apt.service_id);
          const clinic = clinicsData.find((c) => c.id === apt.clinic_id);

          return {
            ...apt,
            id: String(apt.id ?? `${apt.appointment_date ?? "date"}-${apt.appointment_time ?? "time"}`),
            patientName: patient?.full_name || "Paciente não encontrado",
            professionalName: sessionUser.full_name || "Profissional",
            serviceName: service?.name || "Serviço não encontrado",
            clinicName: clinic?.nickname || clinic?.name || "Clínica não encontrada",
            professionalColor: getStatusColor(apt.status),
            status: apt.status || "agendado",
          };
        });

        setAppointments({ enriched: enrichedAppointments, raw: rawAppointments });
        setPatients(patientsData);
        setClinics(professionalClinics);
      }
    } catch (error: unknown) {
      console.error("Erro ao carregar agenda:", error);
    }
    setLoading(false);
  };

  const getStatusColor = (status: string | undefined) => {
    switch (status) {
      case "agendado": 
        return "bg-slate-500";
      case "confirmado": 
        return "bg-blue-500";
      case "em_andamento": 
        return "bg-yellow-500";
      case "concluido": 
        return "bg-green-500";
      case "cancelado": 
        return "bg-red-500";
      case "faltou": 
        return "bg-orange-500";
      default: 
        return "bg-gray-500";
    }
  };

  // O profissional não pode editar agendamentos, apenas iniciar atendimento
  const handleEditAppointment = (..._args: unknown[]) => {
    void _args;
    // Não permite edição
  };

  const handleNewAppointment = (..._args: unknown[]) => {
    void _args;
    // Não permite criar novos agendamentos
  };

  const handleCancelAppointment = (..._args: unknown[]) => {
    void _args;
    // Não permite cancelar agendamentos
  };

  const handleRescheduleAppointment = (..._args: unknown[]) => {
    void _args;
    // Não permite remarcar agendamentos
  };

  const handleSendReminder = (appointment: ListViewAppointment) => {
    const patient = patients.find((p) => p.id === (appointment as AppointmentRow).patient_id);
    if (!patient || !patient.whatsapp_number) {
      alert("Este paciente não possui um número de WhatsApp cadastrado.");
      return;
    }

    const cleanPhoneNumber = patient.whatsapp_number.replace(/\D/g, '');
    const appointmentDate = appointment.appointment_date;
    if (!appointmentDate) return;
    const date = format(new Date(appointmentDate + "T00:00:00"), "dd/MM/yyyy", { locale: ptBR });
    const time = appointment.appointment_time;
    const patientName = (appointment.patientName || "Paciente").split(" ")[0];
    const clinicName = professional?.clinic_name || "a clínica";

    const message = `Olá, ${patientName}! Lembrete do seu agendamento na ${clinicName} para o dia ${date} às ${time}h. Confirma sua presença?`;
    const encodedMessage = encodeURIComponent(message);
    
    const url = `https://wa.me/55${cleanPhoneNumber}?text=${encodedMessage}`;
    window.open(url, '_blank');
  };

  const handleStartAttendance = (appointment: ListViewAppointment) => {
    const url = `/Atendimento?appointment_id=${appointment.id}`;
    window.location.href = url;
  };

  const getFilteredAppointments = () => {
    let filtered = appointments.enriched;

    // Filtro por clínica
    if (clinicFilter !== "all") {
      filtered = filtered.filter((apt) => apt.clinic_id === clinicFilter);
    }

    // Filtro por status
    if (statusFilter !== "all") {
      filtered = filtered.filter((apt) => apt.status === statusFilter);
    }
    
    return filtered;
  };

  // Navigation functions for calendar view
  const navigatePrevious = () => {
    if (viewType === "daily") setCurrentDate(prev => addDaysToDate(prev, -1));
    else if (viewType === "weekly") setCurrentDate(prev => subWeeks(prev, 1));
    else if (viewType === "monthly") setCurrentDate(prev => subMonths(prev, 1));
  };

  const navigateNext = () => {
    if (viewType === "daily") setCurrentDate(prev => addDaysToDate(prev, 1));
    else if (viewType === "weekly") setCurrentDate(prev => addWeeks(prev, 1));
    else if (viewType === "monthly") setCurrentDate(prev => addMonths(prev, 1));
  };

  const navigateToday = () => {
    setCurrentDate(new Date());
  };

  // Get current period text for calendar view
  const getCurrentPeriodText = () => {
    if (viewType === "daily") return format(currentDate, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR });
    if (viewType === "weekly") {
      const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
      const weekEnd = endOfWeek(currentDate, { weekStartsOn: 1 });
      return `${format(weekStart, "dd/MM", { locale: ptBR })} - ${format(weekEnd, "dd/MM/yyyy", { locale: ptBR })}`;
    }
    if (viewType === "monthly") return format(currentDate, "MMMM 'de' yyyy", { locale: ptBR });
    return "";
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  const filteredAppointments = getFilteredAppointments();

  return (
    <div className="p-8">
      <div className="max-w-full mx-auto">
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">
              Minha Agenda
            </h1>
            <p className="text-slate-600">
              Visualize seus agendamentos e inicie atendimentos
            </p>
          </div>
          
          <div className="flex items-center gap-3">
             {/* View Mode Toggle */}
            <div className="flex items-center bg-slate-100 rounded-lg p-1">
              <Button
                variant={viewMode === "calendar" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("calendar")}
                className="h-8 flex items-center gap-1"
              >
                <Grid className="w-4 h-4"/>
                Calendário
              </Button>
              <Button
                variant={viewMode === "list" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("list")}
                className="h-8 flex items-center gap-1"
              >
                <List className="w-4 h-4"/>
                Lista
              </Button>
            </div>
            
            {viewMode === 'calendar' && (
              <div className="flex items-center bg-slate-100 rounded-lg p-1">
                <Button 
                  variant={viewType === "daily" ? "default" : "ghost"} 
                  size="sm" 
                  onClick={() => setViewType("daily")} 
                  className={`h-8 transition-all duration-200 ${
                    viewType === "daily" 
                      ? "bg-purple-600 text-white shadow-md hover:bg-purple-700" 
                      : "hover:bg-slate-200"
                  }`}
                >
                  Dia
                </Button>
                <Button 
                  variant={viewType === "weekly" ? "default" : "ghost"} 
                  size="sm" 
                  onClick={() => setViewType("weekly")} 
                  className={`h-8 transition-all duration-200 ${
                    viewType === "weekly" 
                      ? "bg-purple-600 text-white shadow-md hover:bg-purple-700" 
                      : "hover:bg-slate-200"
                  }`}
                >
                  Semana
                </Button>
                <Button 
                  variant={viewType === "monthly" ? "default" : "ghost"} 
                  size="sm" 
                  onClick={() => setViewType("monthly")} 
                  className={`h-8 transition-all duration-200 ${
                    viewType === "monthly" 
                      ? "bg-purple-600 text-white shadow-md hover:bg-purple-700" 
                      : "hover:bg-slate-200"
                  }`}
                >
                  Mês
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Legenda de cores */}
        {viewMode === 'calendar' && (
          <Card className="mb-6 shadow-lg">
            <CardContent className="p-4">
              <div className="flex flex-wrap items-center gap-4">
                <span className="text-sm font-medium text-slate-600">Legenda:</span>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-slate-500 rounded"></div>
                  <span className="text-xs text-slate-600">Agendado</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-blue-500 rounded"></div>
                  <span className="text-xs text-slate-600">Confirmado</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-yellow-500 rounded"></div>
                  <span className="text-xs text-slate-600">Em Andamento</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded"></div>
                  <span className="text-xs text-slate-600">Concluído</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-red-500 rounded"></div>
                  <span className="text-xs text-slate-600">Cancelado</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-orange-500 rounded"></div>
                  <span className="text-xs text-slate-600">Faltou</span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Filters */}
        {viewMode === 'calendar' ? (
          <Card className="mb-6 shadow-lg">
            <CardContent className="p-6">
              <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={navigatePrevious}><ChevronLeft className="w-4 h-4" /></Button>
                    <div className="text-center min-w-[250px]"><h3 className="font-semibold text-lg">{getCurrentPeriodText()}</h3></div>
                    <Button variant="outline" size="sm" onClick={navigateNext}><ChevronRight className="w-4 h-4" /></Button>
                  </div>
                  <Button variant="outline" size="sm" onClick={navigateToday}>Hoje</Button>
                </div>
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-slate-500" />
                  {professional?.clinic_ids && professional.clinic_ids.length > 1 && (
                    <Select value={clinicFilter} onValueChange={setClinicFilter}>
                      <SelectTrigger className="w-48"><SelectValue placeholder="Clínica" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas as Clínicas</SelectItem>
                        {clinics.map((clinic) => (
                          <SelectItem key={clinic.id} value={String(clinic.id)}>
                            {clinic.nickname || clinic.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-48"><SelectValue placeholder="Status" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os Status</SelectItem>
                      <SelectItem value="agendado">Agendado</SelectItem>
                      <SelectItem value="confirmado">Confirmado</SelectItem>
                      <SelectItem value="em_andamento">Em Andamento</SelectItem>
                      <SelectItem value="concluido">Concluído</SelectItem>
                      <SelectItem value="cancelado">Cancelado</SelectItem>
                      <SelectItem value="faltou">Faltou</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="mb-8 shadow-lg">
            <CardHeader><CardTitle>Filtros da Lista</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
               {professional?.clinic_ids && professional.clinic_ids.length > 1 && (
                 <div>
                   <label className="block text-sm font-medium text-slate-700 mb-2">Clínica</label>
                   <Select value={clinicFilter} onValueChange={setClinicFilter}>
                     <SelectTrigger><SelectValue /></SelectTrigger>
                     <SelectContent>
                       <SelectItem value="all">Todas</SelectItem>
                       {clinics.map((clinic) => (
                         <SelectItem key={clinic.id} value={String(clinic.id)}>
                           {clinic.nickname || clinic.name}
                         </SelectItem>
                       ))}
                     </SelectContent>
                   </Select>
                 </div>
               )}
               <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Status</label>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      <SelectItem value="agendado">Agendado</SelectItem>
                      <SelectItem value="confirmado">Confirmado</SelectItem>
                      <SelectItem value="em_andamento">Em Andamento</SelectItem>
                      <SelectItem value="concluido">Concluído</SelectItem>
                      <SelectItem value="cancelado">Cancelado</SelectItem>
                      <SelectItem value="faltou">Faltou</SelectItem>
                    </SelectContent>
                  </Select>
               </div>
               <div className="flex items-end">
                 <Button
                   variant="outline"
                   onClick={() => {
                     setStatusFilter("all");
                     setClinicFilter("all");
                   }}
                   className="w-full"
                 >
                   Limpar Filtros
                 </Button>
               </div>
            </CardContent>
          </Card>
        )}

        {/* Content */}
        {viewMode === 'calendar' ? (
          <>
            {viewType === "daily" && <DailyView currentDate={currentDate} appointments={filteredAppointments} professionals={professional ? [professional] : []} onEditAppointment={handleEditAppointment} onNewAppointment={(date, time) => handleNewAppointment(date, time)} onCancelAppointment={handleCancelAppointment} onRescheduleAppointment={handleRescheduleAppointment} onSendReminder={handleSendReminder} onStartAttendance={handleStartAttendance} />}
            {viewType === "weekly" && <WeeklyView currentDate={currentDate} appointments={filteredAppointments} professionals={professional ? [professional] : []} onEditAppointment={handleEditAppointment} onNewAppointment={(date, time) => handleNewAppointment(date, time)} onCancelAppointment={handleCancelAppointment} onRescheduleAppointment={handleRescheduleAppointment} onSendReminder={handleSendReminder} onStartAttendance={handleStartAttendance} />}
            {viewType === "monthly" && <MonthlyView currentDate={currentDate} appointments={filteredAppointments} professionals={professional ? [professional] : []} onEditAppointment={handleEditAppointment} onNewAppointment={(date) => handleNewAppointment(date)} onCancelAppointment={handleCancelAppointment} onRescheduleAppointment={handleRescheduleAppointment} onSendReminder={handleSendReminder} onStartAttendance={handleStartAttendance} />}
          </>
        ) : (
          <ListView 
            appointments={filteredAppointments} 
            onEditAppointment={handleEditAppointment}
            onCancelAppointment={handleCancelAppointment} 
            onRescheduleAppointment={handleRescheduleAppointment}
            onSendReminder={handleSendReminder}
            onStartAttendance={handleStartAttendance}
          />
        )}
      </div>
    </div>
  );
}