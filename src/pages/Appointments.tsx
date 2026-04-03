import { useState, useEffect } from "react";
import { Appointment } from "@/entities/Appointment";
import { Patient } from "@/entities/Patient";
import { Professional } from "@/entities/Professional";
import { Service } from "@/entities/Service";
import { Clinic } from "@/entities/Clinic";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, ChevronLeft, ChevronRight, Users, Grid, List, Search } from "lucide-react";
import { Produto } from "@/entities/Produto";
import { format, startOfWeek, endOfWeek, addWeeks, subWeeks, addMonths, subMonths, addDays as addDaysToDate } from "date-fns";
import { ptBR } from "date-fns/locale";

import AppointmentForm, {
  type AppointmentFormState,
  type ExistingAppointmentRow,
} from "../components/clinic/AppointmentForm";
import DailyView from "../components/clinic/DailyView";
import WeeklyView from "../components/clinic/WeeklyView";
import MonthlyView from "../components/clinic/MonthlyView";
import ListView, { type ListViewAppointment } from "../components/clinic/ListView";
import type { CalendarProfessionalRef } from "../components/clinic/calendarViewTypes";

type SessionClinicUser = {
  clinic_id?: string;
  user_category?: string;
};

type AgendaAppointmentRaw = {
  id?: string;
  patient_id?: string;
  professional_id?: string;
  service_id?: string;
  appointment_date?: string;
  appointment_time?: string;
  status?: string;
  payment_status?: string;
  products?: Array<{ product_id: string; quantity: number }>;
};

type PatientForAgenda = {
  id: string;
  full_name?: string;
  whatsapp_number?: string;
};

type ServiceForAgenda = { id: string; name?: string };

type ProfessionalForAgenda = CalendarProfessionalRef & {
  id: string;
  full_name?: string;
};

type ClinicSummary = { name?: string };

type ProdutoStockRow = { stock_quantity?: number };

// Helper function to create page URLs
// This assumes `Atendimento` is a route accessible at /Atendimento
const createPageUrl = (path: string) => {
  // In a real application using a routing library like Next.js or React Router,
  // you would use the router's push method (e.g., router.push(path))
  // For a direct window navigation, ensure the path is correct relative to your application's base URL.
  // If `Atendimento` is a top-level route, `/Atendimento` is appropriate.
  return `/${path}`;
};


export default function Appointments() {
  const [appointments, setAppointments] = useState<{
    enriched: ListViewAppointment[];
    raw: ExistingAppointmentRow[];
  }>({ enriched: [], raw: [] });
  const [patients, setPatients] = useState<PatientForAgenda[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalForAgenda[]>([]);
  const [services, setServices] = useState<ServiceForAgenda[]>([]);
  const [clinic, setClinic] = useState<ClinicSummary | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<ListViewAppointment | null>(null);
  const [user, setUser] = useState<SessionClinicUser | null>(null);
  const [loading, setLoading] = useState(true);
  
  // View states
  const [viewMode, setViewMode] = useState("calendar"); // "calendar" ou "list"
  const [viewType, setViewType] = useState("weekly"); // "daily", "weekly", "monthly"
  const [currentDate, setCurrentDate] = useState(new Date());
  
  // Filter states
  const [selectedProfessional, setSelectedProfessional] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");


  useEffect(() => {
    loadData();
  }, []);

  const isRecepcao = (() => {
    try {
      const raw = sessionStorage.getItem("clinic_user");
      const u = raw ? JSON.parse(raw) : null;
      return u?.user_category === 'recepcao';
    } catch { return false; }
  })();

  const loadData = async () => {
    try {
      const raw = sessionStorage.getItem("clinic_user");
      const sessionUser = raw ? JSON.parse(raw) : null;
      setUser(sessionUser);
      
      if (sessionUser?.clinic_id) {
        const [appointmentsData, patientsData, clinicData] = await Promise.all([
          Appointment.filter({ clinic_id: sessionUser.clinic_id }, "-appointment_date"),
          Patient.filter({ clinic_id: sessionUser.clinic_id }),
          Clinic.filter({ id: sessionUser.clinic_id })
        ]);

        console.log("Clinic ID:", sessionUser.clinic_id);
        console.log("Pacientes carregados:", patientsData.length);

        // Busca profissionais e serviços da clínica
         let professionalsData: ProfessionalForAgenda[] = [];
         let servicesData: ServiceForAgenda[] = [];

         try {
           // Busca profissionais que trabalham nesta clínica (clinic_ids contém clinic_id)
           const allProfessionals = (await Professional.list()) as ProfessionalForAgenda[];
           professionalsData = allProfessionals.filter(
             (p) => p.clinic_ids && sessionUser.clinic_id && p.clinic_ids.includes(sessionUser.clinic_id)
           );
           console.log("Profissionais carregados:", professionalsData.length);
         } catch (err) {
           console.error("Erro ao buscar profissionais:", err);
           professionalsData = [];
         }

        try {
           // Busca serviços da clínica
           servicesData = (await Service.filter({ clinic_id: sessionUser.clinic_id })) as ServiceForAgenda[];
           console.log("Serviços carregados:", servicesData.length);
         } catch (err) {
           console.error("Erro ao buscar serviços:", err);
           servicesData = [];
         }

        const rawList = appointmentsData as AgendaAppointmentRaw[];
        const rawAppointments: ExistingAppointmentRow[] = rawList.map((apt) => ({
          id: apt.id != null ? String(apt.id) : undefined,
          professional_id: apt.professional_id,
          appointment_date: apt.appointment_date,
          appointment_time: apt.appointment_time,
          status: apt.status,
        }));

        const patientRows = patientsData as PatientForAgenda[];

        const enrichedAppointments: ListViewAppointment[] = rawList.map((apt) => {
          const patient = patientRows.find((p) => p.id === apt.patient_id);
          const professional = professionalsData.find((p) => p.id === apt.professional_id);
          const service = servicesData.find((s) => s.id === apt.service_id);

          return {
            ...apt,
            patientName: patient?.full_name || "Paciente não encontrado",
            professionalName: professional?.full_name || "Profissional não encontrado",
            serviceName: service?.name || "Serviço não encontrado",
            professionalColor: getStatusColor(apt.status, apt.appointment_date, apt.appointment_time),
            status: apt.status || "agendado",
            id: String(apt.id ?? `${apt.appointment_date ?? "date"}-${apt.appointment_time ?? "time"}`),
          };
        });

        setAppointments({ enriched: enrichedAppointments, raw: rawAppointments });
        setPatients(patientRows);
        setProfessionals(professionalsData);
        setServices(servicesData);
        setClinic((clinicData[0] as ClinicSummary) ?? null);
        
        console.log("Estado final - Pacientes:", patientsData.length, "Profissionais:", professionalsData.length, "Serviços:", servicesData.length);
      }
    } catch (error: unknown) {
      console.error("Erro ao carregar dados:", error);
    }
    setLoading(false);
  };

  // Define cor baseada no status e se está atrasado (24h+ sem atualização)
  const getStatusColor = (status: string | undefined, appointmentDate?: string, appointmentTime?: string) => {
    // Concluído, cancelado, faltou e em_andamento não precisam de alerta
    if (status === "concluido") return "bg-green-500";
    if (status === "cancelado") return "bg-red-500";
    if (status === "faltou") return "bg-orange-500";
    if (status === "em_andamento") return "bg-yellow-500";

    // Para agendado/confirmado, verifica se passou 24h sem atualização
    if ((status === "agendado" || status === "confirmado") && appointmentDate && appointmentTime) {
      const [hours, minutes] = appointmentTime.split(':').map(Number);
      const aptDateTime = new Date(appointmentDate + 'T00:00:00');
      aptDateTime.setHours(hours, minutes, 0, 0);
      const now = new Date();
      if (now.getTime() - aptDateTime.getTime() >= 24 * 60 * 60 * 1000) {
        return "bg-orange-500"; // Laranja = alerta, precisa atualizar
      }
    }

    if (status === "confirmado") return "bg-blue-500";
    return "bg-slate-500"; // agendado normal
  };

  const handleSaveAppointment = async (
    appointmentData: AppointmentFormState & { categoria: string; total_price: number }
  ) => {
    if (!user?.clinic_id) return;
    try {
      const dataWithClinic = {
        ...appointmentData,
        clinic_id: user.clinic_id,
        _isReschedule: undefined,
      };

      const previousAppointment = editingAppointment;

      const productLines = appointmentData.products as Array<{ product_id: string; quantity: number }>;

      if (editingAppointment?.id) {
        await Appointment.update(editingAppointment.id, dataWithClinic);

        // Se o pagamento acabou de ser marcado como "pago", subtrai estoque dos produtos
        const wasPaid =
          previousAppointment?.payment_status !== "pago" && appointmentData.payment_status === "pago";
        if (wasPaid && productLines.length > 0) {
          for (const sp of productLines) {
            const prod = (await Produto.filter({ id: sp.product_id })) as ProdutoStockRow[];
            if (prod.length > 0) {
              const newStock = Math.max(0, (prod[0].stock_quantity || 0) - sp.quantity);
              await Produto.update(sp.product_id, { stock_quantity: newStock });
            }
          }
        }
      } else {
        await Appointment.create(dataWithClinic);

        // Se já foi criado como pago, subtrai estoque
        if (appointmentData.payment_status === "pago" && productLines.length > 0) {
          for (const sp of productLines) {
            const prod = (await Produto.filter({ id: sp.product_id })) as ProdutoStockRow[];
            if (prod.length > 0) {
              const newStock = Math.max(0, (prod[0].stock_quantity || 0) - sp.quantity);
              await Produto.update(sp.product_id, { stock_quantity: newStock });
            }
          }
        }
      }
      
      setShowForm(false);
      setEditingAppointment(null);
      loadData();
    } catch (error: unknown) {
      console.error("Erro ao salvar agendamento:", error);
    }
  };

  const handleEditAppointment = (appointment: ListViewAppointment) => {
    setEditingAppointment(appointment);
    setShowForm(true);
  };

  const handleNewAppointment = (_date?: Date, _time?: string) => {
    void _date;
    void _time;
    setEditingAppointment(null);
    setShowForm(true);
  };

  const handleCancelAppointment = async (appointment: ListViewAppointment) => {
    if (window.confirm(`Tem certeza que deseja cancelar o agendamento de ${appointment.patientName || "paciente"}?`)) {
      try {
        if (!appointment.id) return;
        await Appointment.update(appointment.id, { status: "cancelado" });
        loadData();
      } catch (error: unknown) {
        console.error("Erro ao cancelar agendamento:", error);
        alert("Erro ao cancelar o agendamento. Tente novamente.");
      }
    }
  };

  const handleDeleteAppointment = async (appointment: ListViewAppointment) => {
    if (window.confirm(`Tem certeza que deseja REMOVER definitivamente o agendamento de ${appointment.patientName}? Esta ação não pode ser desfeita.`)) {
      try {
        if (!appointment.id) return;
        await Appointment.delete(appointment.id);
        loadData();
      } catch (error: unknown) {
        console.error("Erro ao remover agendamento:", error);
        alert("Erro ao remover o agendamento. Tente novamente.");
      }
    }
  };

  const handleRescheduleAppointment = (appointment: ListViewAppointment) => {
    setEditingAppointment({
      ...appointment,
      _isReschedule: true
    });
    setShowForm(true);
  };

  const handleSendReminder = (appointment: ListViewAppointment) => {
    const patient = patients.find((p) => p.id === appointment.patient_id);
    if (!patient || !patient.whatsapp_number) {
      alert("Este paciente não possui um número de WhatsApp cadastrado.");
      return;
    }

    const cleanPhoneNumber = patient.whatsapp_number.replace(/\D/g, '');
    if (!appointment.appointment_date) return;
    const date = format(new Date(appointment.appointment_date + "T00:00:00"), "dd/MM/yyyy", { locale: ptBR });
    const time = appointment.appointment_time;
    const patientName = (appointment.patientName || "Paciente").split(" ")[0];
    const clinicName = clinic?.name || "a clínica";

    const message = `Olá, ${patientName}! Lembrete do seu agendamento na ${clinicName} para o dia ${date} às ${time}h. Confirma sua presença?`;
    const encodedMessage = encodeURIComponent(message);
    
    const url = `https://wa.me/55${cleanPhoneNumber}?text=${encodedMessage}`;
    window.open(url, '_blank');
  };

  const handleStartAttendance = (appointment: ListViewAppointment) => {
    const url = createPageUrl(`Atendimento?appointment_id=${appointment.id}`);
    window.location.href = url;
  };

  const getFilteredAppointments = () => {
    let filtered = appointments.enriched;

    // Filtro por profissional (para ambas as visualizações)
    if (selectedProfessional !== "all") {
      filtered = filtered.filter((apt) => apt.professional_id === selectedProfessional);
    }

    // Filtros específicos da visualização em lista
    if (viewMode === 'list') {
        if (searchTerm) {
            filtered = filtered.filter(
              (apt) =>
                (apt.patientName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
                (apt.professionalName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
                (apt.serviceName || "").toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        if (statusFilter !== "all") {
            filtered = filtered.filter((apt) => apt.status === statusFilter);
        }

        if (dateFilter) {
            filtered = filtered.filter((apt) => apt.appointment_date === dateFilter);
        }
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
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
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
              Agenda
            </h1>
            <p className="text-slate-600">
              Visualização e gerenciamento de agendamentos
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
                      ? "bg-blue-600 text-white shadow-md hover:bg-blue-700" 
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
                      ? "bg-blue-600 text-white shadow-md hover:bg-blue-700" 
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
                      ? "bg-blue-600 text-white shadow-md hover:bg-blue-700" 
                      : "hover:bg-slate-200"
                  }`}
                >
                  Mês
                </Button>
              </div>
            )}
            
            {!isRecepcao && (
              <Button
                onClick={() => handleNewAppointment()}
                className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg"
              >
                <Plus className="w-5 h-5 mr-2" />
                Novo Agendamento
              </Button>
            )}
          </div>
        </div>

        {/* Legenda de cores (adicionada) */}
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
                  <Users className="w-4 h-4 text-slate-500" />
                  <Select value={selectedProfessional} onValueChange={setSelectedProfessional}>
                    <SelectTrigger className="w-48"><SelectValue placeholder="Todos" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os profissionais</SelectItem>
                      {professionals.map((prof) => (<SelectItem key={prof.id} value={String(prof.id)}>{prof.full_name}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="mb-8 shadow-lg">
            <CardHeader><CardTitle>Filtros da Lista</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-4">
               <div>
                  <Label>Buscar</Label>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Nome, profissional..." className="pl-8" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                  </div>
               </div>
               <div>
                  <Label>Status</Label>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos</SelectItem>
                      <SelectItem value="agendado">Agendado</SelectItem>
                      <SelectItem value="confirmado">Confirmado</SelectItem>
                      <SelectItem value="em_andamento">Em Andamento</SelectItem>
                      <SelectItem value="concluido">Concluido</SelectItem>
                      <SelectItem value="cancelado">Cancelado</SelectItem>
                      <SelectItem value="faltou">Faltou</SelectItem>
                    </SelectContent>
                  </Select>
               </div>
               <div>
                <Label>Profissional</Label>
                <Select value={selectedProfessional} onValueChange={setSelectedProfessional}>
                    <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os profissionais</SelectItem>
                      {professionals.map((prof) => (<SelectItem key={prof.id} value={String(prof.id)}>{prof.full_name}</SelectItem>))}
                    </SelectContent>
                </Select>
               </div>
               <div>
                 <Label>Data</Label>
                 <Input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)} />
               </div>
            </CardContent>
          </Card>
        )}

        {/* Content */}
        {viewMode === 'calendar' ? (
          <>
            {viewType === "daily" && (
              <DailyView
                currentDate={currentDate}
                appointments={filteredAppointments}
                professionals={professionals}
                onEditAppointment={handleEditAppointment}
                onNewAppointment={handleNewAppointment}
                onCancelAppointment={handleCancelAppointment}
                onRescheduleAppointment={handleRescheduleAppointment}
                onSendReminder={handleSendReminder}
                onStartAttendance={handleStartAttendance}
                onDeleteAppointment={handleDeleteAppointment}
              />
            )}
            {viewType === "weekly" && (
              <WeeklyView
                currentDate={currentDate}
                appointments={filteredAppointments}
                professionals={professionals}
                onEditAppointment={handleEditAppointment}
                onNewAppointment={handleNewAppointment}
                onCancelAppointment={handleCancelAppointment}
                onRescheduleAppointment={handleRescheduleAppointment}
                onSendReminder={handleSendReminder}
                onStartAttendance={handleStartAttendance}
                onDeleteAppointment={handleDeleteAppointment}
              />
            )}
            {viewType === "monthly" && (
              <MonthlyView
                currentDate={currentDate}
                appointments={filteredAppointments}
                professionals={professionals}
                onEditAppointment={handleEditAppointment}
                onNewAppointment={(d) => handleNewAppointment(d)}
                onCancelAppointment={handleCancelAppointment}
                onRescheduleAppointment={handleRescheduleAppointment}
                onSendReminder={handleSendReminder}
                onStartAttendance={handleStartAttendance}
                onDeleteAppointment={handleDeleteAppointment}
              />
            )}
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

        {/* Appointment Form Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingAppointment?._isReschedule ? "Remarcar Agendamento" : editingAppointment ? "Editar Agendamento" : "Novo Agendamento"}</DialogTitle>
            </DialogHeader>
            <AppointmentForm
              appointment={editingAppointment}
              patients={patients}
              professionals={professionals}
              services={services}
              existingAppointments={appointments.raw || []}
              onSave={handleSaveAppointment}
              onCancel={() => { setShowForm(false); setEditingAppointment(null); }}
            />
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}