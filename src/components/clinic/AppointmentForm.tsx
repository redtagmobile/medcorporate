import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Calendar, Save, X, DollarSign } from "lucide-react";
import { Pacote } from "@/entities/Pacote";
import { PacotePaciente } from "@/entities/PacotePaciente";
import { ConvenioEmpresa } from "@/entities/ConvenioEmpresa";
import { ConvenioServico } from "@/entities/ConvenioServico";

const NO_CONVENIO = "__none__";
const NO_PACOTE = "__none__";

type PatientRow = { id: string; full_name?: string };
type ProfessionalRow = {
  id: string;
  full_name?: string;
  user_category?: string;
  services?: string[];
  work_hours?: Record<string, { active?: boolean; periods?: { start: string; end: string }[] }>;
  max_patients_per_day?: number;
  compartilhado_de?: string;
};
type ServiceRow = {
  id: string;
  name?: string;
  duration_minutes?: number;
  price?: number;
  categoria?: string;
  compartilhado_de?: string;
  clinic_id?: string;
};
export type ExistingAppointmentRow = {
  id?: string;
  professional_id?: string;
  appointment_date?: string;
  appointment_time?: string;
  status?: string;
};
type ConvenioRow = { id: string; nome_empresa?: string; nome_convenio?: string };
type ConvenioServicoRow = { convenio_id?: string; service_id?: string; valor_total?: number };

type EnrichedPatientPackage = {
  id: string;
  pacoteName: string;
  service_id: string;
  total_sessions: number;
  used_sessions: number;
  pacote_id?: string;
  patient_id?: string;
  status?: string;
};

type AppointmentRecord = {
  _isReschedule?: boolean;
  id?: string;
  patient_id?: string;
  professional_id?: string;
  service_id?: string;
  categoria?: string;
  appointment_date?: string;
  appointment_time?: string;
  status?: string;
  notes?: string;
  price_type?: string;
  total_price?: number | string | null;
  payment_status?: string;
  payment_method?: string;
  pacote_paciente_id?: string | null;
  products?: unknown[];
  convenio_id?: string;
};

export type AppointmentFormState = {
  patient_id: string;
  professional_id: string;
  service_id: string;
  categoria: string;
  appointment_date: string;
  appointment_time: string;
  status: string;
  notes: string;
  price_type: string;
  total_price: string | number;
  payment_status: string;
  payment_method: string;
  pacote_paciente_id: string | null;
  products: unknown[];
  convenio_id: string;
};

type AppointmentFormProps = {
  appointment?: AppointmentRecord | null;
  patients?: PatientRow[];
  professionals?: ProfessionalRow[];
  services?: ServiceRow[];
  existingAppointments?: ExistingAppointmentRow[];
  onSave: (data: AppointmentFormState & { categoria: string; total_price: number }) => void;
  onCancel: () => void;
  isPatientView?: boolean;
};

export default function AppointmentForm({
  appointment,
  patients = [],
  professionals = [],
  services = [],
  existingAppointments = [],
  onSave,
  onCancel,
  isPatientView = false,
}: AppointmentFormProps) {
  const [formData, setFormData] = useState<AppointmentFormState>({
    patient_id:
      isPatientView && patients?.length === 1 ? patients[0].id : appointment?.patient_id || "",
    professional_id: appointment?.professional_id || "",
    service_id: appointment?.service_id || "",
    categoria: appointment?.categoria || "",
    appointment_date: appointment?.appointment_date || "",
    appointment_time: appointment?.appointment_time || "",
    status: appointment?.status || "agendado",
    notes: appointment?.notes || "",
    price_type: appointment?.price_type || "particular",
    total_price: appointment?.total_price || "",
    payment_status: appointment?.payment_status || "pendente",
    payment_method: appointment?.payment_method || "",
    pacote_paciente_id: appointment?.pacote_paciente_id ?? null,
    products: appointment?.products || [],
    convenio_id: appointment?.convenio_id || "",
  });

  const [availableTimes, setAvailableTimes] = useState<string[]>([]);
  const [isLoadingTimes, setIsLoadingTimes] = useState(false);
  const [datePopover, setDatePopover] = useState(false);

  const [patientPackages, setPatientPackages] = useState<EnrichedPatientPackage[]>([]);
  const [isPackageAppointment, setIsPackageAppointment] = useState(!!appointment?.pacote_paciente_id);
  const [availableServices, setAvailableServices] = useState<ServiceRow[]>([]);
  const [convenios, setConvenios] = useState<ConvenioRow[]>([]);
  const [convenioServicos, setConvenioServicos] = useState<ConvenioServicoRow[]>([]);

  // Carrega convênios e tabela de preços da clínica
  useEffect(() => {
    const clinicSession = sessionStorage.getItem('clinic_user');
    if (!clinicSession) return;
    const userData = JSON.parse(clinicSession) as { clinic_id?: string };
    const clinicId = userData.clinic_id;
    if (!clinicId) {
      console.warn("Clinic ID não encontrado no sessionStorage");
      return;
    }
    
    Promise.all([
      ConvenioEmpresa.filter({ clinica_id: clinicId }),
      ConvenioServico.filter({ clinica_id: clinicId }),
    ]).then(([allConvenios, allCs]) => {
      console.log("Convênios carregados:", allConvenios);
      const list = allConvenios as ConvenioRow[];
      const csList = allCs as ConvenioServicoRow[];
      setConvenios(list.filter((c) => c.nome_convenio?.toLowerCase() !== "particular"));
      setConvenioServicos(csList);
    }).catch((error) => {
      console.error("Erro ao carregar convênios:", error);
    });
  }, []);



  // Debug: Log dos dados recebidos
  useEffect(() => {
    console.log("=== AppointmentForm Debug ===");
    console.log("Patients recebidos:", patients?.length || 0);
    console.log("Professionals recebidos:", professionals?.length || 0);
    console.log("Services recebidos:", services?.length || 0);
    console.log("Services data:", services);
    console.log("===============================");
  }, [patients, professionals, services]);



  // Atualiza serviços disponíveis baseado no profissional e convênio
  useEffect(() => {
   console.log("=== Atualizando serviços disponíveis ===");
   console.log("Professional ID selecionado:", formData.professional_id);
   console.log("Convênio selecionado:", formData.convenio_id);

   // Se convênio está selecionado, filtra apenas serviços deste convênio
   if (formData.convenio_id) {
     const convenioServices = convenioServicos
       .filter((cs) => cs.convenio_id === formData.convenio_id)
       .map((cs) => services.find((s) => s.id === cs.service_id))
       .filter((s): s is ServiceRow => s != null);
     setAvailableServices(convenioServices);

     return;
   }

   // Se não há profissional selecionado, não mostra nenhum serviço
   if (!formData.professional_id) {
     console.log("Nenhum profissional selecionado, não mostrando serviços");
     setAvailableServices([]);
     return;
     }

     const selectedProfessional = professionals?.find(p => p.id === formData.professional_id);
   console.log("Profissional encontrado:", selectedProfessional);
   console.log("Serviços do profissional:", selectedProfessional?.services);

   // Se o profissional não tem serviços definidos, não mostra nenhum serviço
   if (!selectedProfessional || !selectedProfessional.services || selectedProfessional.services.length === 0) {
     console.log("Profissional não tem serviços definidos, não mostrando serviços");
     setAvailableServices([]);
     return;
   }

   // Filtra serviços baseado nos IDs que o profissional pode realizar
   const profServiceIds = selectedProfessional.services ?? [];
   const filteredServices =
     services?.filter((service) => profServiceIds.includes(service.id)) || [];

   console.log("Serviços filtrados:", filteredServices);
   setAvailableServices(filteredServices);

   // Se o serviço atual não está mais disponível, limpa a seleção
   if (formData.service_id && !filteredServices.find(s => s.id === formData.service_id)) {
     console.log("Serviço atual não disponível para este profissional, limpando seleção");
     setFormData(prev => ({ ...prev, service_id: "", total_price: "" }));
   }

  }, [formData.professional_id, formData.service_id, formData.convenio_id, professionals, services, convenioServicos]);
  
  useEffect(() => {
    const fetchPatientPackages = async () => {
      if (!formData.patient_id) {
        setPatientPackages([]);
        return;
      }
      try {
        const packageModels = await Pacote.list();
        const activePackages = await PacotePaciente.filter({
          patient_id: formData.patient_id,
          status: "ativo"
        });
        const enrichedPackages = activePackages
          .map((pp): EnrichedPatientPackage | null => {
            const model = packageModels.find((m) => m.id === pp.pacote_id);
            if (!model || pp.used_sessions >= pp.total_sessions) return null;
            return {
              ...(pp as EnrichedPatientPackage),
              pacoteName: String(model.name),
              service_id: String(model.service_id),
            };
          })
          .filter((p): p is EnrichedPatientPackage => p !== null);
        setPatientPackages(enrichedPackages);

        if (appointment?.pacote_paciente_id && enrichedPackages.some(p => p.id === appointment.pacote_paciente_id)) {
          setIsPackageAppointment(true);
        } else if (appointment?.pacote_paciente_id && !enrichedPackages.some(p => p.id === appointment.pacote_paciente_id)) {
           setFormData(prev => ({ ...prev, pacote_paciente_id: null }));
           setIsPackageAppointment(false);
        }

      } catch (error) {
        console.error("Erro ao buscar pacotes do paciente:", error);
        setPatientPackages([]);
      }
    };
    fetchPatientPackages();
  }, [formData.patient_id, appointment]);

  // Função para verificar se uma data é válida para o profissional
  const isDateAllowed = (dateString: string, professional?: ProfessionalRow) => {
    if (!professional?.work_hours) return false;
    const date = new Date(dateString + "T00:00:00");
    const dayIndex = date.getDay();
    const dayName = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][dayIndex];
    return professional.work_hours[dayName]?.active || false;
  };
  
  useEffect(() => {
    const generateAvailableTimes = () => {
      if (!formData.professional_id || !formData.appointment_date || !formData.service_id) {
        setAvailableTimes([]);
        return;
      }
      
      setIsLoadingTimes(true);

      const professional = professionals.find((p) => p.id === formData.professional_id);
      if (!professional || !isDateAllowed(formData.appointment_date, professional)) {
        setAvailableTimes([]);
        setIsLoadingTimes(false);
        return;
      }

      const dayIndex = new Date(formData.appointment_date + "T00:00:00").getDay();
      const dayName = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][dayIndex];
      const daySchedule = professional.work_hours?.[dayName];
      
      if (!daySchedule || !daySchedule.active) {
        setAvailableTimes([]);
        setIsLoadingTimes(false);
        return;
      }

      const bookedTimes = existingAppointments
        .filter(
          (apt) =>
            apt.professional_id === formData.professional_id &&
            apt.appointment_date === formData.appointment_date &&
            apt.status !== "cancelado" &&
            apt.status !== "faltou"
        )
        .map((apt) => apt.appointment_time)
        .filter((t): t is string => !!t);

      const timeSlots: string[] = [];
      const service = availableServices.find((s) => s.id === formData.service_id);
      const duration = service?.duration_minutes || 30;

      daySchedule.periods?.forEach((period) => {
        const currentTime = new Date(`${formData.appointment_date}T${period.start}`);
        const endTime = new Date(`${formData.appointment_date}T${period.end}`);

        while (currentTime < endTime) {
          const timeString = currentTime.toTimeString().substring(0, 5);
          const slotEndTime = new Date(currentTime.getTime() + duration * 60000);
          if (slotEndTime > endTime) break;

          if (!bookedTimes.includes(timeString)) {
            timeSlots.push(timeString);
          }
          currentTime.setMinutes(currentTime.getMinutes() + 15);
        }
      });
      
      if (
        appointment &&
        appointment.appointment_date === formData.appointment_date &&
        appointment.professional_id === formData.professional_id &&
        appointment.appointment_time
      ) {
        if (!timeSlots.includes(appointment.appointment_time)) {
          timeSlots.push(appointment.appointment_time);
          timeSlots.sort();
        }
      }

      setAvailableTimes(timeSlots);
      setIsLoadingTimes(false);
    };

    generateAvailableTimes();
  }, [formData.professional_id, formData.appointment_date, formData.service_id, professionals, availableServices, existingAppointments, appointment]);

  // Calcula o preço total com base nos valores atuais
  const calcTotalPrice = (serviceId: string, convenioId: string) => {
    if (convenioId && serviceId) {
      const cs = convenioServicos.find(
        (x) => x.convenio_id === convenioId && x.service_id === serviceId
      );
      if (cs) {
        // valor_total já é a soma de valor_prestador + valor_clinica
        return (cs.valor_total || 0).toFixed(2);
      }
    }

    if (!convenioId && serviceId && !isPackageAppointment) {
      const selectedService = availableServices.find((s) => s.id === serviceId);
      if (selectedService) {
        return (selectedService.price || 0).toFixed(2);
      }
    }

    return "0.00";
  };

  // Recalcula o total sempre que serviço, convênio, profissional ou lista de serviços mudar
  const isInitialLoad = useRef(true);
  useEffect(() => {
    if (appointment && isInitialLoad.current && availableServices.length > 0) {
      isInitialLoad.current = false;
      return;
    }
    isInitialLoad.current = false;

    if (formData.service_id) {
      const total = calcTotalPrice(formData.service_id, formData.convenio_id);
      setFormData(prev => ({ ...prev, total_price: total }));
    }
  }, [formData.service_id, formData.convenio_id, formData.professional_id, availableServices, isPackageAppointment, convenioServicos, professionals]);





  const handleInputChange = <K extends keyof AppointmentFormState>(field: K, value: AppointmentFormState[K]) => {
    console.log(`Alterando campo ${field} para:`, value);
    setFormData((prev) => ({ ...prev, [field]: value }));

    if (field === "patient_id") {
      setFormData((prev) => ({
        ...prev,
        professional_id: "",
        appointment_date: "",
        appointment_time: "",
        service_id: "",
        pacote_paciente_id: null,
        total_price: "",
        payment_status: "pendente",
        payment_method: "",
      }));
      setIsPackageAppointment(false);
    }

    if (field === "professional_id") {
      setFormData((prev) => ({
        ...prev,
        appointment_time: "",
        appointment_date: "",
        total_price: "",
      }));
    }

    if (field === "appointment_date") {
      setFormData((prev) => ({ ...prev, appointment_time: "" }));
    }
  };

  const handlePackageChange = (pacotePacienteId: string) => {
    if (!pacotePacienteId || pacotePacienteId === NO_PACOTE) {
      setIsPackageAppointment(false);
      setFormData(prev => ({
        ...prev,
        pacote_paciente_id: null,
        payment_status: "pendente",
      }));
    } else {
      const selectedPackage = patientPackages.find(p => p.id === pacotePacienteId);
      if (selectedPackage) {
        setIsPackageAppointment(true);
        setFormData(prev => ({
          ...prev,
          pacote_paciente_id: selectedPackage.id,
          service_id: selectedPackage.service_id,
          payment_status: "pacote",
        }));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.patient_id || !formData.professional_id || !formData.service_id || !formData.appointment_date) {
      alert("Por favor, preencha todos os campos obrigatórios.");
      return;
    }

    if (!formData.appointment_time) {
      alert("Por favor, selecione um horário para o agendamento.");
      return;
    }

    const selectedService = availableServices.find((s) => s.id === formData.service_id);
    const finalFormData = {
      ...formData,
      categoria: selectedService?.categoria || formData.categoria || "",
      total_price: parseFloat(String(formData.total_price)) || 0,
    };

    onSave(finalFormData);
  };

  const disabledCalendarDays = (date: Date) => {
    const professional = professionals.find((p) => p.id === formData.professional_id);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (date < today) return true;
    if (!professional) return true;
    
    const dayIndex = date.getDay();
    const dayName = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][dayIndex];
    
    return !professional.work_hours?.[dayName]?.active;
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Dados Básicos */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            {appointment?._isReschedule ? "Remarcar Agendamento" : appointment ? "Editar Agendamento" : "Novo Agendamento"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Convênio - Se houver, mostrar como filtro principal */}
            {!isPatientView && (
              <div>
                <Label>Convênio (opcional)</Label>
                <Select
                  value={formData.convenio_id ? formData.convenio_id : NO_CONVENIO}
                  onValueChange={(val) => {
                    if (val === NO_CONVENIO) {
                      setFormData((prev) => ({ ...prev, convenio_id: "", service_id: "", total_price: "" }));
                      return;
                    }
                    setFormData((prev) => ({ ...prev, convenio_id: val, service_id: "", total_price: "" }));
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sem convênio" />
                  </SelectTrigger>
                  <SelectContent className="max-h-64 overflow-y-auto">
                    <SelectItem value={NO_CONVENIO}>Sem convênio</SelectItem>
                    {convenios?.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.nome_empresa}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {!isPatientView && (
              <div>
                <Label>Paciente *</Label>
                <Select value={formData.patient_id} onValueChange={(val) => handleInputChange("patient_id", val)} required>
                  <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                  <SelectContent>
                    {patients?.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {patientPackages.length > 0 && (
              <div>
                <Label>Vincular Pacote</Label>
                <Select
                  value={formData.pacote_paciente_id ?? NO_PACOTE}
                  onValueChange={handlePackageChange}
                  disabled={!!appointment}
                >
                  <SelectTrigger className="bg-blue-50 border-blue-200">
                    <SelectValue placeholder="Agendamento Avulso" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_PACOTE}>Agendamento Avulso</SelectItem>
                    {patientPackages.map((pkg) => (
                      <SelectItem key={pkg.id} value={pkg.id}>
                        {pkg.pacoteName} ({pkg.total_sessions - pkg.used_sessions} sessões restantes)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div>
              <Label>Data do Agendamento *</Label>
              <Popover open={datePopover} onOpenChange={setDatePopover}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal" disabled={!formData.professional_id && false}>
                    <Calendar className="mr-2 h-4 w-4" />
                    {formData.appointment_date
                      ? format(new Date(formData.appointment_date + 'T00:00:00'), "dd/MM/yyyy", { locale: ptBR })
                      : "Selecione uma data"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <CalendarComponent
                    mode="single"
                    selected={formData.appointment_date ? new Date(formData.appointment_date + 'T00:00:00') : undefined}
                    onSelect={(date) => {
                      if (date) {
                        handleInputChange("appointment_date", format(date, 'yyyy-MM-dd'));
                        setDatePopover(false);
                      }
                    }}
                    disabled={disabledCalendarDays}
                    locale={ptBR}
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div>
              <Label>Prestador *</Label>
              <Select value={formData.professional_id} onValueChange={(val) => handleInputChange("professional_id", val)} required>
                <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  {(() => {
                    const filtered = professionals?.filter(p => p.user_category !== 'profissional_recepcao') || [];
                    return filtered.map((p) => {
                      // Verifica se o profissional trabalha nesta data
                      if (formData.appointment_date) {
                        const dayIndex = new Date(formData.appointment_date + 'T00:00:00').getDay();
                        const dayName = ["sunday","monday","tuesday","wednesday","thursday","friday","saturday"][dayIndex];
                        if (p.work_hours && !p.work_hours[dayName]?.active) return null;
                        
                        // Verifica limite de pacientes por dia
                        if (p.max_patients_per_day && p.max_patients_per_day > 0) {
                          const bookedCount = existingAppointments.filter(apt =>
                            apt.professional_id === p.id &&
                            apt.appointment_date === formData.appointment_date &&
                            apt.status !== "cancelado" &&
                            apt.status !== "faltou" &&
                            (!appointment || apt.id !== appointment.id)
                          ).length;
                          if (bookedCount >= p.max_patients_per_day) return null;
                        }
                      }
                      return (
                        <SelectItem key={p.id} value={p.id}>
                          {p.full_name} {p.compartilhado_de ? `(${p.compartilhado_de})` : ''}
                        </SelectItem>
                      );
                    });
                  })()}
                </SelectContent>
              </Select>
              {formData.appointment_date && (
                <p className="text-xs text-slate-500 mt-1">
                  Exibindo apenas profissionais disponíveis na data selecionada e com vagas.
                </p>
              )}
            </div>
            <div>
               <Label>Serviço *</Label>
               <Select 
                 value={formData.service_id} 
                 onValueChange={(val) => {
                   handleInputChange("service_id", val);
                 }} 
                 required 
                 disabled={isPackageAppointment || (!formData.professional_id && !formData.convenio_id)}
               >
                 <SelectTrigger disabled={isPackageAppointment || (!formData.professional_id && !formData.convenio_id)}>
                   <SelectValue placeholder={
                     !formData.professional_id && !formData.convenio_id ? "Selecione um profissional ou convênio primeiro" : 
                     availableServices?.length === 0 ? "Nenhum serviço disponível" :
                     "Selecione um serviço..."
                   } />
                 </SelectTrigger>
                 <SelectContent>
                   {!formData.professional_id && !formData.convenio_id ? (
                     <SelectItem value="no-professional" disabled>
                       Selecione um profissional ou convênio primeiro
                     </SelectItem>
                   ) : availableServices?.length > 0 ? (
                     availableServices.map((s) => {
                       const convenioServ = formData.convenio_id ? convenioServicos.find(x => x.convenio_id === formData.convenio_id && x.service_id === s.id) : null;
                       const displayPrice = convenioServ 
                         ? convenioServ.valor_total?.toFixed(2).replace('.', ',') 
                         : '';
                       return (
                         <SelectItem key={s.id} value={s.id}>
                           {s.name} {convenioServ ? `— R$ ${displayPrice}` : ''} {s.compartilhado_de ? `(${s.compartilhado_de})` : ''}
                         </SelectItem>
                       );
                     })
                   ) : (
                     <SelectItem value="no-services" disabled>
                       Nenhum serviço disponível
                     </SelectItem>
                   )}
                 </SelectContent>
               </Select>
               {!formData.professional_id && !formData.convenio_id && (
                 <p className="text-xs text-slate-500 mt-1">
                   Selecione um profissional ou convênio para ver os serviços disponíveis
                 </p>
               )}
             </div>
            <div>
              <Label>Horário</Label>
              <Select 
                value={formData.appointment_time} 
                onValueChange={(val) => handleInputChange("appointment_time", val)}
                disabled={!formData.professional_id || !formData.appointment_date || !formData.service_id || isLoadingTimes}
              >
                <SelectTrigger>
                  <SelectValue placeholder={
                    isLoadingTimes ? "Carregando horários..." :
                    !formData.appointment_date ? "Selecione uma data primeiro" :
                    !formData.professional_id ? "Selecione um profissional primeiro" :
                    !formData.service_id ? "Selecione um serviço primeiro" :
                    availableTimes.length === 0 ? "Sem horários disponíveis" :
                    "Selecione um horário"
                  } />
                </SelectTrigger>
                <SelectContent>
                  {availableTimes.map(time => (
                    <SelectItem key={time} value={time}>
                      {time}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>


          </div>



          {!isPatientView && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <Label>Status</Label>
                <Select value={formData.status} onValueChange={(val) => handleInputChange("status", val)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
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
          )}
        </CardContent>
      </Card>





      {/* Status do Pagamento */}
      {!isPatientView && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="w-5 h-5" />
              Status de Pagamento
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <Button
                type="button"
                variant={formData.payment_status === "pendente" ? "default" : "outline"}
                onClick={() => handleInputChange("payment_status", "pendente")}
                className={formData.payment_status === "pendente" ? "bg-yellow-600 hover:bg-yellow-700" : ""}
              >
                Pendente
              </Button>
              <Button
                type="button"
                variant={formData.payment_status === "pago" ? "default" : "outline"}
                onClick={() => handleInputChange("payment_status", "pago")}
                className={formData.payment_status === "pago" ? "bg-green-600 hover:bg-green-700" : ""}
              >
                Realizado
              </Button>
              <Button
                type="button"
                variant={formData.payment_status === "cancelado" ? "default" : "outline"}
                onClick={() => handleInputChange("payment_status", "cancelado")}
                className={formData.payment_status === "cancelado" ? "bg-red-600 hover:bg-red-700" : ""}
              >
                Cancelado
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Total */}
       {!isPatientView && (
         <Card>
           <CardHeader><CardTitle>Observações</CardTitle></CardHeader>
           <CardContent className="space-y-4">
             <Textarea value={formData.notes} onChange={(e) => handleInputChange("notes", e.target.value)} placeholder="Observações sobre o agendamento..." className="h-24" />
             <div className="pt-3 border-t flex items-center justify-between">
               <span className="text-sm text-slate-500">Total</span>
               <span className="text-lg font-bold text-slate-900">
                 R$ {parseFloat(String(formData.total_price || 0)).toLocaleString("pt-BR", {
                   minimumFractionDigits: 2,
                 })}
               </span>
             </div>
           </CardContent>
         </Card>
       )}

      {/* Observações (Apenas Paciente) */}
      {isPatientView && (
        <Card>
          <CardHeader><CardTitle>Observações</CardTitle></CardHeader>
          <CardContent>
            <Textarea value={formData.notes} onChange={(e) => handleInputChange("notes", e.target.value)} placeholder="Observações sobre o agendamento..." className="h-24" />
          </CardContent>
        </Card>
      )}

      {/* Buttons */}
      <div className="flex justify-end gap-3 pt-6 border-t">
        <Button type="button" variant="outline" onClick={onCancel}><X className="w-4 h-4 mr-2" />Cancelar</Button>
        <Button type="submit" className="bg-gradient-to-r from-blue-600 to-blue-700">
          <Save className="w-4 h-4 mr-2" />
          {appointment ? "Atualizar" : "Salvar"} Agendamento
        </Button>
      </div>
    </form>
  );
}