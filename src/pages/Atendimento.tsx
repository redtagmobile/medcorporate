import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Appointment } from "@/entities/Appointment";
import { Patient } from "@/entities/Patient";
import { Professional } from "@/entities/Professional";
import { Service } from "@/entities/Service";
import { Atendimento as AtendimentoEntity } from "@/entities/Atendimento";
import { AnamneseModel } from "@/entities/AnamneseModel";
import { PacotePaciente } from "@/entities/PacotePaciente";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Stethoscope,
  User,
  Clock,
  HeartPulse,
  ClipboardList,
  FileQuestion,
  Save,
  ArrowLeft,
  ChevronsRight,
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type SessionUser = {
  clinic_id?: string;
  clinic_ids?: string[];
  user_type?: string;
};

type QuestionDef = {
  id: string;
  type?: string;
  placeholder?: string;
  options?: string[];
  question?: string;
  required?: boolean;
};

type DynamicQuestionProps = {
  question: QuestionDef;
  answer: string;
  onChange: (value: string) => void;
};

const DynamicQuestion = ({ question, answer, onChange }: DynamicQuestionProps) => {
  switch (question.type) {
    case "textarea":
      return <Textarea value={answer} onChange={(e) => onChange(e.target.value)} placeholder={question.placeholder} className="h-24 bg-white"/>;
    case "select":
      return (
        <Select value={answer} onValueChange={onChange}>
          <SelectTrigger className="bg-white"><SelectValue placeholder={question.placeholder || "Selecione..."} /></SelectTrigger>
          <SelectContent>
            {(question.options ?? []).map((opt, i) => (
              <SelectItem key={i} value={opt}>
                {opt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    case "radio":
      return (
        <RadioGroup value={answer} onValueChange={onChange} className="space-y-2">
          {(question.options ?? []).map((opt, i) => (
            <div key={i} className="flex items-center space-x-2">
              <RadioGroupItem value={opt} id={`${question.id}_${i}`} />
              <Label htmlFor={`${question.id}_${i}`}>{opt}</Label>
            </div>
          ))}
        </RadioGroup>
      );
    case "checkbox": {
      const currentValues = answer ? answer.split(", ") : [];
      const handleCheckboxChange = (option: string, checked: boolean | "indeterminate") => {
        const isOn = checked === true;
        const newValues = isOn
          ? [...currentValues, option]
          : currentValues.filter((v) => v !== option);
        onChange(newValues.join(", "));
      };
      return (
        <div className="space-y-2">
          {(question.options ?? []).map((opt, i) => (
            <div key={i} className="flex items-center space-x-2">
              <Checkbox
                id={`${question.id}_${i}`}
                checked={currentValues.includes(opt)}
                onCheckedChange={(checked) => handleCheckboxChange(opt, checked)}
              />
              <Label htmlFor={`${question.id}_${i}`}>{opt}</Label>
            </div>
          ))}
        </div>
      );
    }
    case "number":
       return <Input type="number" value={answer} onChange={(e) => onChange(e.target.value)} placeholder={question.placeholder} className="bg-white" />;
    case "date":
       return <Input type="date" value={answer} onChange={(e) => onChange(e.target.value)} className="bg-white" />;
    default: // text
      return <Input value={answer} onChange={(e) => onChange(e.target.value)} placeholder={question.placeholder} className="bg-white"/>;
  }
};

type AppointmentRow = {
  id: string;
  patient_id?: string;
  professional_id?: string;
  service_id?: string;
  pacote_paciente_id?: string | null;
};

type PatientRow = { id: string; full_name?: string };
type ProfessionalRow = { id: string; full_name?: string; specialty?: string };
type ServiceRow = { id: string; duration_minutes?: number };

type AnamneseSection = {
  title?: string;
  questions: QuestionDef[];
};

type AnamneseModelRow = {
  id: string;
  name?: string;
  specialty?: string;
  description?: string;
  sections: AnamneseSection[];
};

type AtendimentoFormData = {
  chief_complaint: string;
  symptoms: string;
  physical_examination: string;
  diagnosis: string;
  treatment: string;
  recommendations: string;
  next_appointment: string;
  duration_minutes: number | string;
  notes: string;
};

export default function AtendimentoPage() {
  const [appointment, setAppointment] = useState<AppointmentRow | null>(null);
  const [patient, setPatient] = useState<PatientRow | null>(null);
  const [professional, setProfessional] = useState<ProfessionalRow | null>(null);
  const [service, setService] = useState<ServiceRow | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [currentStep, setCurrentStep] = useState<"select_model" | "form">("select_model");

  const [anamneseModels, setAnamneseModels] = useState<AnamneseModelRow[]>([]);
  const [selectedModel, setSelectedModel] = useState<AnamneseModelRow | null>(null);
  const [anamneseAnswers, setAnamneseAnswers] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState<AtendimentoFormData>({
    chief_complaint: "",
    symptoms: "",
    physical_examination: "",
    diagnosis: "",
    treatment: "",
    recommendations: "",
    next_appointment: "",
    duration_minutes: 0,
    notes: "",
  });

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const raw =
        sessionStorage.getItem("clinic_user") || sessionStorage.getItem("professional_user");
      if (!raw) {
        setLoading(false);
        return;
      }

      const sessionUser = JSON.parse(raw) as SessionUser;
      setUser(sessionUser);

      const params = new URLSearchParams(location.search);
      const appointmentId = params.get("appointment_id");

      const clinicId = sessionUser.clinic_id ?? sessionUser.clinic_ids?.[0];
      if (!appointmentId || !clinicId) {
        console.log("Appointment ID ou clinic ID ausente:", { appointmentId, clinicId });
        setLoading(false);
        return;
      }

      const aptList = await Appointment.filter({ id: appointmentId });
      const aptData = (aptList[0] ?? null) as AppointmentRow | null;

      if (!aptData) {
        console.log("Agendamento não encontrado:", appointmentId);
        setLoading(false);
        return;
      }

      const [patientData, professionalData, serviceData, modelsData] = await Promise.all([
        Patient.filter({ id: aptData.patient_id }),
        Professional.filter({ id: aptData.professional_id }),
        Service.filter({ id: aptData.service_id }),
        AnamneseModel.filter({ clinic_id: clinicId, is_active: true }),
      ]);

      const pat = (patientData[0] ?? null) as PatientRow | null;
      const prof = (professionalData[0] ?? null) as ProfessionalRow | null;
      const svc = (serviceData[0] ?? null) as ServiceRow | null;
      const models = modelsData as AnamneseModelRow[];

      setAppointment(aptData);
      setPatient(pat);
      setProfessional(prof);
      setService(svc);

      const suggestedModels = models.filter(
        (m) => m.specialty?.toLowerCase() === prof?.specialty?.toLowerCase()
      );
      setAnamneseModels(suggestedModels.length > 0 ? suggestedModels : models);

      setFormData((prev) => ({
        ...prev,
        duration_minutes: svc?.duration_minutes ?? 30,
      }));

      console.log("Dados carregados com sucesso:", {
        appointment: aptData,
        patient: pat,
        professional: prof,
        service: svc,
        modelsCount: models.length,
        suggestedCount: suggestedModels.length,
      });
    } catch (error: unknown) {
      console.error("Erro ao carregar dados do atendimento:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: keyof AtendimentoFormData, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleAnamneseAnswerChange = (questionId: string, value: string) => {
    setAnamneseAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleSelectModel = (model: AnamneseModelRow | null) => {
    setSelectedModel(model);

    if (model) {
      const initialAnswers: Record<string, string> = {};
      model.sections.forEach((section) => {
        section.questions.forEach((q) => {
          initialAnswers[q.id] = "";
        });
      });
      setAnamneseAnswers(initialAnswers);
    }

    setCurrentStep("form");
  };

  const handleSaveAtendimento = async (status: string) => {
    if (!appointment || !patient || !professional || !service || !user) return;

    const clinicId = user.clinic_id ?? user.clinic_ids?.[0];
    if (!clinicId) {
      alert("Clínica não identificada na sessão.");
      return;
    }

    setIsSaving(true);
    try {
      const atendimentoData: Record<string, unknown> = {
        ...formData,
        status,
        clinic_id: clinicId,
        appointment_id: appointment.id,
        patient_id: patient.id,
        professional_id: professional.id,
        service_id: service.id,
        attendance_date: new Date().toISOString(),
      };

      if (selectedModel) {
        atendimentoData.anamnese_model_id = selectedModel.id;
        atendimentoData.custom_questions = selectedModel.sections.flatMap((section) =>
          section.questions.map((q) => ({
            question: q.question,
            answer: anamneseAnswers[q.id] || "",
          }))
        );
      }

      await AtendimentoEntity.create(atendimentoData);

      await Appointment.update(appointment.id, { status });

      if (status === "concluido" && appointment.pacote_paciente_id) {
        const pacoteList = await PacotePaciente.filter({ id: appointment.pacote_paciente_id });
        const pacoteDoPaciente = pacoteList[0] as
          | { id: string; used_sessions?: number; total_sessions?: number }
          | undefined;
        if (pacoteDoPaciente) {
          const newUsedSessions = (pacoteDoPaciente.used_sessions || 0) + 1;
          const updatePayload: { used_sessions: number; status?: string } = {
            used_sessions: newUsedSessions,
          };

          if (
            pacoteDoPaciente.total_sessions != null &&
            newUsedSessions >= pacoteDoPaciente.total_sessions
          ) {
            updatePayload.status = "concluido";
          }

          await PacotePaciente.update(pacoteDoPaciente.id, updatePayload);
        }
      }

      alert(`Atendimento ${status === "concluido" ? "concluído" : "salvo"} com sucesso!`);

      if (user.user_type === "professional") {
        navigate(createPageUrl("ProfessionalAtendimentos"));
      } else {
        navigate(createPageUrl("Atendimentos"));
      }
    } catch (error: unknown) {
      console.error("Erro ao salvar atendimento:", error);
      alert("Ocorreu um erro ao salvar. Tente novamente.");
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-2xl font-semibold text-red-600">Agendamento não encontrado</h2>
        <p className="text-slate-500">Verifique se o ID do agendamento está correto na URL.</p>
        <Button onClick={() => navigate(createPageUrl("Appointments"))} className="mt-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Voltar para Agenda
        </Button>
      </div>
    );
  }

  // Tela de Seleção de Modelo
  if (currentStep === 'select_model') {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Iniciar Atendimento</h1>
          <p className="text-slate-600">
            Paciente: <span className="font-semibold">{patient?.full_name}</span> |
            Profissional: <span className="font-semibold">{professional?.full_name} ({professional?.specialty})</span>
          </p>
        </div>

        <Card className="mb-8">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileQuestion className="w-5 h-5 text-blue-600"/>
                  Escolha um Modelo de Anamnese
                </CardTitle>
                <CardDescription>Selecione um modelo pré-definido para a especialidade ou inicie um atendimento em branco.</CardDescription>
            </CardHeader>
            <CardContent>
                {anamneseModels.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {anamneseModels.map(model => (
                            <Card key={model.id} className="hover:shadow-lg hover:border-blue-500 transition-all cursor-pointer" onClick={() => handleSelectModel(model)}>
                                <CardHeader>
                                    <CardTitle className="text-lg">{model.name}</CardTitle>
                                    <Badge variant="outline">{model.specialty}</Badge>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-sm text-slate-500 line-clamp-2">{model.description}</p>
                                    <div className="flex justify-end mt-4">
                                      <Button variant="ghost" size="sm" className="text-blue-600">
                                        Usar este modelo <ChevronsRight className="w-4 h-4 ml-2"/>
                                      </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-8 text-slate-500">
                        <p>Nenhum modelo de anamnese encontrado para a especialidade "{professional?.specialty}".</p>
                        <p className="text-sm mt-2">Você pode criar modelos na seção "Modelos de Anamnese".</p>
                    </div>
                )}

                 <div className="text-center mt-6 pt-6 border-t">
                    <Button onClick={() => handleSelectModel(null)} variant="secondary" size="lg">
                        Iniciar Atendimento sem Modelo
                    </Button>
                </div>
            </CardContent>
        </Card>
      </div>
    );
  }

  // Formulário de Atendimento
  return (
    <div className="p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">
              Registro de Atendimento
            </h1>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-slate-600">
              <span className="flex items-center gap-2"><User className="w-4 h-4"/>{patient?.full_name}</span>
              <span className="flex items-center gap-2"><Stethoscope className="w-4 h-4"/>{professional?.full_name}</span>
              <span className="flex items-center gap-2"><Clock className="w-4 h-4"/>{format(new Date(), "dd/MM/yyyy HH:mm", { locale: ptBR })}</span>
            </div>
          </div>
           <Button variant="outline" onClick={() => setCurrentStep('select_model')}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Trocar Modelo
            </Button>
        </div>

        {/* Formulário de Anamnese Padrão */}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><HeartPulse className="w-5 h-5 text-red-500"/>Anamnese Padrão</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2 space-y-2">
              <Label htmlFor="chief_complaint">Queixa Principal</Label>
              <Textarea id="chief_complaint" value={formData.chief_complaint} onChange={(e) => handleInputChange("chief_complaint", e.target.value)} className="h-24"/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="symptoms">Sintomas</Label>
              <Textarea id="symptoms" value={formData.symptoms} onChange={(e) => handleInputChange("symptoms", e.target.value)} className="h-24"/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="physical_examination">Exame Físico</Label>
              <Textarea id="physical_examination" value={formData.physical_examination} onChange={(e) => handleInputChange("physical_examination", e.target.value)} className="h-24"/>
            </div>
          </CardContent>
        </Card>

        {/* Anamnese do Modelo Selecionado */}
        {selectedModel && (
          <Card className="border-blue-500 border-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><ClipboardList className="w-5 h-5 text-blue-600"/>Anamnese: {selectedModel.name}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {selectedModel.sections.map((section, sIndex) => (
                <div key={sIndex} className="space-y-4 p-4 border rounded-lg bg-slate-50">
                  <h3 className="font-semibold text-lg text-slate-800">{section.title}</h3>
                  {section.questions.map((q, qIndex) => (
                    <div key={qIndex} className="space-y-2">
                      <Label htmlFor={q.id}>
                        {q.question}
                        {q.required && <span className="text-red-500 ml-1">*</span>}
                      </Label>
                      <DynamicQuestion
                        question={q}
                        answer={anamneseAnswers[q.id] || ''}
                        onChange={(value) => handleAnamneseAnswerChange(q.id, value)}
                      />
                    </div>
                  ))}
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Diagnóstico e Tratamento */}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Stethoscope className="w-5 h-5 text-green-500"/>Diagnóstico e Tratamento</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="diagnosis">Diagnóstico / HD</Label>
              <Textarea id="diagnosis" value={formData.diagnosis} onChange={(e) => handleInputChange("diagnosis", e.target.value)} className="h-24"/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="treatment">Tratamento / Conduta</Label>
              <Textarea id="treatment" value={formData.treatment} onChange={(e) => handleInputChange("treatment", e.target.value)} className="h-24"/>
            </div>
          </CardContent>
        </Card>

        {/* Orientações e Observações */}
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><ClipboardList className="w-5 h-5 text-purple-500"/>Orientações e Observações</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="recommendations">Recomendações</Label>
              <Textarea id="recommendations" value={formData.recommendations} onChange={(e) => handleInputChange("recommendations", e.target.value)} className="h-24"/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Observações Internas</Label>
              <Textarea id="notes" value={formData.notes} onChange={(e) => handleInputChange("notes", e.target.value)} className="h-24"/>
            </div>
            <div className="space-y-2">
              <Label htmlFor="next_appointment">Próxima Consulta Sugerida</Label>
              <Input id="next_appointment" type="date" value={formData.next_appointment} onChange={(e) => handleInputChange("next_appointment", e.target.value)}/>
            </div>
             <div className="space-y-2">
              <Label htmlFor="duration_minutes">Duração do Atendimento (minutos)</Label>
              <Input id="duration_minutes" type="number" value={formData.duration_minutes} onChange={(e) => handleInputChange("duration_minutes", e.target.value)}/>
            </div>
          </CardContent>
        </Card>

        {/* Ações */}
        <div className="flex justify-end gap-3 pt-6 border-t">
          <Button onClick={() => handleSaveAtendimento('em_andamento')} variant="outline" disabled={isSaving}>
            <Save className="w-4 h-4 mr-2" />
            {isSaving ? "Salvando..." : "Salvar Rascunho"}
          </Button>
          <Button onClick={() => handleSaveAtendimento('concluido')} disabled={isSaving} className="bg-gradient-to-r from-green-600 to-green-700">
            <Save className="w-4 h-4 mr-2" />
            {isSaving ? "Finalizando..." : "Finalizar Atendimento"}
          </Button>
        </div>
      </div>
    </div>
  );
}
