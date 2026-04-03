import { useState, useEffect } from "react";
import { Appointment } from "@/entities/Appointment";
import { Professional } from "@/entities/Professional";
import { Service } from "@/entities/Service";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Calendar, AlertCircle, X, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

import AppointmentForm from "../components/clinic/AppointmentForm";
import CancelReasonDialog from "../components/patient/CancelReasonDialog";

type PatientSession = {
  id?: string;
  clinic_id?: string;
  full_name?: string;
} & Record<string, unknown>;

type ProfessionalRow = {
  id?: string;
  full_name?: string;
} & Record<string, unknown>;

type ServiceRow = {
  id?: string;
  name?: string;
} & Record<string, unknown>;

type FormPatientRow = { id: string; full_name?: string };
type FormProfessionalRow = {
  id: string;
  full_name?: string;
  user_category?: string;
  services?: string[];
  work_hours?: Record<string, { active?: boolean; periods?: { start: string; end: string }[] }>;
  max_patients_per_day?: number;
  compartilhado_de?: string;
};
type FormServiceRow = {
  id: string;
  name?: string;
  duration_minutes?: number;
  price?: number;
  categoria?: string;
  compartilhado_de?: string;
  clinic_id?: string;
};

type AppointmentRow = {
  id?: string;
  clinic_id?: string;
  patient_id?: string;
  professional_id?: string;
  service_id?: string;
  appointment_date?: string;
  appointment_time?: string;
  status?: string;
  categoria?: string;
  total_price?: number;
  serviceName?: string;
  professionalName?: string;
} & Record<string, unknown>;

export default function PatientAppointments() {
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalRow[]>([]);
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [patient, setPatient] = useState<PatientSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [clinicId, setClinicId] = useState<string | null>(null);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [appointmentToCancel, setAppointmentToCancel] = useState<AppointmentRow | null>(null);
  const formPatient: FormPatientRow[] = patient?.id ? [{ id: patient.id, full_name: patient.full_name }] : [];
  const formProfessionals: FormProfessionalRow[] = professionals.filter(
    (p): p is FormProfessionalRow => typeof p.id === "string",
  );
  const formServices: FormServiceRow[] = services.filter((s): s is FormServiceRow => typeof s.id === "string");
  
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      const raw = sessionStorage.getItem("patient_user");
      const sessionUser = raw ? (JSON.parse(raw) as PatientSession) : null;
      if (sessionUser?.id && sessionUser?.clinic_id) {
        setPatient(sessionUser);
        setClinicId(sessionUser.clinic_id);
        
        const appointmentsData = (await Appointment.filter(
          { clinic_id: sessionUser.clinic_id, patient_id: sessionUser.id },
          "-appointment_date",
        )) as AppointmentRow[];

        // Busca profissionais e serviços compartilhados com convênio
        let allProfessionals: ProfessionalRow[] = [];
        let allServices: ServiceRow[] = [];

        try {
          const professionalsResponse = await fetch('/getProfissionaisCompartilhados', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ clinicaId: sessionUser.clinic_id })
          }).then(res => res.json());

          console.log("Resposta de profissionais:", professionalsResponse);
          allProfessionals = [
            ...(professionalsResponse?.profissionaisProprios || []),
            ...(professionalsResponse?.profissionaisCompartilhados || [])
          ];
          console.log("Profissionais carregados:", allProfessionals);
        } catch (err: unknown) {
          console.error("Erro ao buscar profissionais:", err);
          // Fallback: buscar apenas profissionais próprios
          const ownProfessionals = (await Professional.filter({
            clinica_origem_id: sessionUser.clinic_id,
          })) as ProfessionalRow[];
          console.log("Profissionais (fallback):", ownProfessionals);
          allProfessionals = ownProfessionals;
        }

        try {
          const servicesResponse = await fetch('/getServicosCompartilhados', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ clinicaId: sessionUser.clinic_id })
          }).then(res => res.json());

          allServices = [
            ...(servicesResponse?.servicosProprios || []),
            ...(servicesResponse?.servicosCompartilhados || [])
          ];
        } catch (err: unknown) {
          console.error("Erro ao buscar serviços:", err);
          // Fallback: buscar apenas serviços próprios
          const ownServices = (await Service.filter({ clinic_id: sessionUser.clinic_id })) as ServiceRow[];
          allServices = ownServices;
        }
        
        const enrichedAppointments = appointmentsData.map((apt) => ({
          ...apt,
          professionalName: allProfessionals.find((p) => p.id === apt.professional_id)?.full_name || "N/A",
          serviceName: allServices.find((s) => s.id === apt.service_id)?.name || "N/A",
        }));
        
        setAppointments(enrichedAppointments);
        setProfessionals(allProfessionals);
        setServices(allServices);
      }
    } catch (error: unknown) {
      console.error("Erro ao carregar dados:", error);
    }
    setLoading(false);
  };
  
  const handleSaveAppointment = async (formData: Record<string, unknown>) => {
    if (!clinicId || !patient?.id) return;
    try {
      const dataToSave = { ...formData, clinic_id: clinicId, patient_id: patient.id };
      await Appointment.create(dataToSave);
      setShowForm(false);
      loadInitialData();
    } catch (error: unknown) {
      console.error("Erro ao salvar agendamento:", error);
      alert("Falha ao salvar agendamento.");
    }
  };

  const handleOpenCancelDialog = (appointment: AppointmentRow) => {
    setAppointmentToCancel(appointment);
    setShowCancelDialog(true);
  };

  const handleConfirmCancel = async (reason: string) => {
    if (!appointmentToCancel) return;
    if (!appointmentToCancel.id) return;
    
    try {
      const cancelData = {
        status: "cancelado",
        notes: reason
      };
      
      await Appointment.update(appointmentToCancel.id, cancelData);
      
      // Notifica recepção e clínica (não notifica profissional de saúde)
      try {
        await fetch('/notifyCancelledAppointment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            appointmentId: appointmentToCancel.id,
            clinicId: appointmentToCancel.clinic_id,
            reason: reason,
            patientName: patient?.full_name || "Paciente",
            serviceName: appointmentToCancel.serviceName,
            appointmentDate: appointmentToCancel.appointment_date,
            appointmentTime: appointmentToCancel.appointment_time
          })
        });
      } catch (notifyError: unknown) {
        console.error("Erro ao notificar cancelamento:", notifyError);
      }
      
      setShowCancelDialog(false);
      setAppointmentToCancel(null);
      loadInitialData();
    } catch (error: unknown) {
      console.error("Erro ao cancelar agendamento:", error);
      alert("Falha ao cancelar agendamento.");
    }
  };

  const getStatusColor = (status: string | undefined) => {
    switch (status) {
      case "agendado": return "bg-blue-100 text-blue-800";
      case "confirmado": return "bg-green-100 text-green-800";
      case "concluido": return "bg-emerald-100 text-emerald-800";
      case "cancelado": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-teal-50 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col gap-4 mb-6">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-slate-800">Meus Agendamentos</h1>
            <p className="text-slate-600 mt-2">Veja seus agendamentos passados e futuros.</p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
          </div>
        ) : appointments.length > 0 ? (
          <div className="space-y-4">
            {appointments.map((apt) => (
              <Card key={apt.id} className="shadow-md border-l-4 border-teal-500 hover:shadow-lg transition-shadow">
                <CardContent className="p-4">
                  <div className="flex flex-col gap-3">
                    <div className="flex justify-between items-start gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-lg text-slate-800">{apt.serviceName}</p>
                        <p className="text-slate-600 text-sm">Com: {apt.professionalName}</p>
                        {apt.categoria && (
                          <p className="text-xs text-slate-500 mt-1">Categoria: {apt.categoria}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={getStatusColor(apt.status)}>{apt.status}</Badge>
                        {apt.status !== "cancelado" && apt.status !== "concluido" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenCancelDialog(apt)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            title="Cancelar agendamento"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="text-sm text-slate-500 flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {format(new Date(apt.appointment_date + 'T00:00:00'), "EEEE, dd/MM/yyyy", { locale: ptBR })} às {apt.appointment_time}
                      </p>
                      {typeof apt.total_price === "number" && (
                        <p className="text-sm font-semibold text-teal-700">
                          Valor: R$ {apt.total_price.toFixed(2)}
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-white rounded-xl shadow-md">
            <Calendar className="w-16 h-16 mx-auto text-slate-400 mb-4" />
            <h3 className="text-xl font-semibold text-slate-700">Nenhum agendamento encontrado</h3>
            <p className="text-slate-500 mt-2 px-4">Clique em "Novo Agendamento" para marcar sua primeira consulta.</p>
          </div>
        )}

        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="w-[95vw] max-w-4xl h-[90vh] max-h-[90vh] p-0 gap-0 flex flex-col">
            <DialogHeader className="px-4 md:px-6 py-4 border-b shrink-0">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-xl md:text-2xl">Novo Agendamento</DialogTitle>
                  <DialogDescription className="text-sm mt-1">Preencha os dados abaixo para marcar sua consulta.</DialogDescription>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowForm(false)}
                  className="shrink-0 md:hidden"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </DialogHeader>
            
            <div className="flex-1 overflow-y-auto px-4 md:px-6 py-4">
              <Alert variant="default" className="bg-teal-50 border-teal-200 text-teal-800 mb-4">
                <AlertCircle className="h-4 w-4 !text-teal-800" />
                <AlertDescription>
                  Você está agendando uma consulta para: <strong>{patient?.full_name}</strong>
                </AlertDescription>
              </Alert>
              
              <AppointmentForm 
                patients={formPatient}
                professionals={formProfessionals}
                services={formServices}
                existingAppointments={appointments}
                onSave={handleSaveAppointment}
                onCancel={() => setShowForm(false)}
                appointment={{ patient_id: patient?.id }}
                isPatientView={true}
              />
            </div>
          </DialogContent>
        </Dialog>

        <CancelReasonDialog
          open={showCancelDialog}
          onOpenChange={setShowCancelDialog}
          onConfirm={handleConfirmCancel}
          appointmentService={appointmentToCancel?.serviceName}
        />
      </div>
    </div>
  );
}