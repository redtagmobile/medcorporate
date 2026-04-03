import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Appointment } from "@/entities/Appointment";
import { Receita } from "@/entities/Receita";
import { Atestado } from "@/entities/Atestado";
import { Service } from "@/entities/Service";
import { Professional } from "@/entities/Professional";
import { Badge } from "@/components/ui/badge";
import { Calendar, Pill, FileCheck, Phone, Mail, User } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type PatientSummary = {
  id: string;
  full_name?: string;
  birth_date?: string;
  gender?: string;
  cpf?: string;
  phone?: string;
  email?: string;
};

type AppointmentRow = {
  id: string;
  appointment_date?: string;
  appointment_time?: string;
  service_id?: string;
  professional_id?: string;
  status?: string;
};

type ReceitaRow = {
  id: string;
  prescription_date?: string;
  status?: string;
  medications?: { name?: string; dosage?: string; frequency?: string }[];
  diagnosis?: string;
};

type AtestadoRow = {
  id: string;
  issue_date?: string;
  attest_type?: string;
  rest_days?: string | number;
  status?: string;
};

type ServiceRow = { id: string; name?: string };
type ProfessionalRow = { id: string; full_name?: string };

function parseSortDate(d?: string) {
  if (!d) return 0;
  const t = new Date(d.includes("T") ? d : d + "T00:00:00").getTime();
  return Number.isNaN(t) ? 0 : t;
}

type PatientDetailModalProps = {
  open: boolean;
  onClose: (open: boolean) => void;
  patient: PatientSummary | null;
  clinicId: string;
};

export default function PatientDetailModal({ open, onClose, patient, clinicId }: PatientDetailModalProps) {
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [receitas, setReceitas] = useState<ReceitaRow[]>([]);
  const [atestados, setAtestados] = useState<AtestadoRow[]>([]);
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (open && patient) {
      loadData();
    }
  }, [open, patient]);

  const loadData = async () => {
    if (!patient) return;
    setLoading(true);
    try {
      const [aptsData, receitasData, atestadosData, servicesData, profsData] = await Promise.all([
        Appointment.filter({ clinic_id: clinicId, patient_id: patient.id }),
        Receita.filter({ clinic_id: clinicId, patient_id: patient.id }),
        Atestado.filter({ clinic_id: clinicId, patient_id: patient.id }),
        Service.filter({ clinic_id: clinicId }),
        Professional.list(),
      ]);
      const apts = aptsData as AppointmentRow[];
      const recs = receitasData as ReceitaRow[];
      const ats = atestadosData as AtestadoRow[];
      setAppointments(
        [...apts].sort((a, b) => parseSortDate(b.appointment_date) - parseSortDate(a.appointment_date))
      );
      setReceitas(
        recs
          .filter((r) => r.status !== "cancelada")
          .sort((a, b) => parseSortDate(b.prescription_date) - parseSortDate(a.prescription_date))
      );
      setAtestados(
        ats
          .filter((a) => a.status !== "cancelado")
          .sort((a, b) => parseSortDate(b.issue_date) - parseSortDate(a.issue_date))
      );
      setServices(servicesData as ServiceRow[]);
      setProfessionals(profsData as ProfessionalRow[]);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const getServiceName = (id: string) => services.find((s) => s.id === id)?.name || "-";
  const getProfName = (id: string) => professionals.find((p) => p.id === id)?.full_name || "-";

  const statusColors = {
    agendado: "bg-slate-100 text-slate-700",
    confirmado: "bg-blue-100 text-blue-700",
    em_andamento: "bg-yellow-100 text-yellow-700",
    concluido: "bg-green-100 text-green-700",
    cancelado: "bg-red-100 text-red-700",
    faltou: "bg-orange-100 text-orange-700"
  };

  const calculateAge = (birthDate: string | undefined) => {
    if (!birthDate) return null;
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };

  if (!patient) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-green-600" />
            {patient.full_name}
          </DialogTitle>
        </DialogHeader>

        {/* Info do paciente */}
        <div className="bg-gradient-to-r from-green-600 to-green-700 text-white p-4 rounded-lg">
          <p className="font-bold text-lg">{patient.full_name}</p>
          <div className="flex flex-wrap gap-3 mt-2 text-sm text-green-100">
            {patient.birth_date && <span>{calculateAge(patient.birth_date)} anos</span>}
            {patient.gender && <span className="capitalize">{patient.gender}</span>}
            {patient.cpf && <span>CPF: {patient.cpf}</span>}
          </div>
          <div className="flex flex-wrap gap-3 mt-1 text-sm text-green-100">
            {patient.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{patient.phone}</span>}
            {patient.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{patient.email}</span>}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
          </div>
        ) : (
          <div className="space-y-5 mt-2">
            {/* Agendamentos */}
            <div>
              <h4 className="font-semibold text-slate-700 flex items-center gap-2 mb-3">
                <Calendar className="w-4 h-4 text-blue-600" />
                Agendamentos ({appointments.length})
              </h4>
              {appointments.length === 0 ? (
                <p className="text-sm text-slate-400 italic">Nenhum agendamento encontrado.</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {appointments.map(apt => (
                    <div key={apt.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg text-sm">
                      <div>
                        <p className="font-medium text-slate-800">
                          {apt.appointment_date
                            ? format(new Date(apt.appointment_date + "T00:00:00"), "dd/MM/yyyy", { locale: ptBR })
                            : "-"}{" "}
                          às {apt.appointment_time ?? "-"}
                        </p>
                        <p className="text-slate-500">
                          {getServiceName(apt.service_id ?? "")} • {getProfName(apt.professional_id ?? "")}
                        </p>
                      </div>
                      <Badge
                        className={
                          (apt.status && statusColors[apt.status as keyof typeof statusColors]) ||
                          "bg-slate-100 text-slate-700"
                        }
                      >
                        {apt.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Receitas / Remédios */}
            <div>
              <h4 className="font-semibold text-slate-700 flex items-center gap-2 mb-3">
                <Pill className="w-4 h-4 text-purple-600" />
                Prescrições ({receitas.length})
              </h4>
              {receitas.length === 0 ? (
                <p className="text-sm text-slate-400 italic">Nenhuma prescrição encontrada.</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {receitas.map(rec => (
                    <div key={rec.id} className="p-3 bg-purple-50 rounded-lg text-sm">
                      <div className="flex items-center justify-between mb-1">
                        <p className="font-medium text-slate-800">
                          {rec.prescription_date ? format(new Date(rec.prescription_date + 'T00:00:00'), "dd/MM/yyyy", { locale: ptBR }) : '-'}
                        </p>
                        <Badge className={rec.status === 'assinada' ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}>
                          {rec.status}
                        </Badge>
                      </div>
                      {(rec.medications?.length ?? 0) > 0 && (
                        <ul className="list-disc list-inside text-slate-600 space-y-1">
                          {(rec.medications ?? []).map((med, i) => (
                            <li key={i}>{med.name} {med.dosage && `- ${med.dosage}`} {med.frequency && `(${med.frequency})`}</li>
                          ))}
                        </ul>
                      )}
                      {rec.diagnosis && <p className="text-slate-500 mt-1">Diagnóstico: {rec.diagnosis}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Atestados */}
            <div>
              <h4 className="font-semibold text-slate-700 flex items-center gap-2 mb-3">
                <FileCheck className="w-4 h-4 text-orange-600" />
                Atestados ({atestados.length})
              </h4>
              {atestados.length === 0 ? (
                <p className="text-sm text-slate-400 italic">Nenhum atestado encontrado.</p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {atestados.map(at => (
                    <div key={at.id} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg text-sm">
                      <div>
                        <p className="font-medium text-slate-800">
                          {at.issue_date ? format(new Date(at.issue_date + 'T00:00:00'), "dd/MM/yyyy", { locale: ptBR }) : '-'}
                        </p>
                        <p className="text-slate-500 capitalize">
                          {at.attest_type?.replace('_', ' ')}
                          {at.rest_days ? ` • ${at.rest_days} dia(s)` : ''}
                        </p>
                      </div>
                      <Badge className={at.status === 'assinado' ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}>
                        {at.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}