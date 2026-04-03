import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Service } from "@/entities/Service";
import { Professional } from "@/entities/Professional";
import { ConvenioEmpresa } from "@/entities/ConvenioEmpresa";
import { ContaReceber } from "@/entities/ContaReceber";
import { Appointment } from "@/entities/Appointment";
import { format } from "date-fns";
import { User, DollarSign, CheckCircle, CreditCard } from "lucide-react";

type TipoPreco = "particular" | "med_corporate" | "convenio";

type ServiceRow = {
  id: string;
  name?: string;
  price?: number;
  price_med_corporate?: number;
};

type ProfessionalRow = {
  id: string;
  full_name?: string;
  specialty?: string;
  clinic_ids?: string[];
  status?: string;
};

type ConvenioRow = {
  id: string;
  nome_convenio?: string;
  nome_empresa?: string;
  tipo_desconto?: string;
  valor_desconto?: number;
};

type PatientRef = {
  id: string;
  full_name?: string;
  cpf?: string;
  phone?: string;
};

export type IniciarAtendimentoModalProps = {
  open: boolean;
  onClose: () => void;
  patient: PatientRef | null | undefined;
  clinicId: string;
};

export default function IniciarAtendimentoModal({
  open,
  onClose,
  patient,
  clinicId,
}: IniciarAtendimentoModalProps) {
  const [services, setServices] = useState<ServiceRow[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalRow[]>([]);
  const [convenios, setConvenios] = useState<ConvenioRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  const [selectedService, setSelectedService] = useState("");
  const [selectedProfessional, setSelectedProfessional] = useState("");
  const [tipoPreco, setTipoPreco] = useState<TipoPreco>("particular");
  const [selectedConvenio, setSelectedConvenio] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("dinheiro");

  const loadData = async () => {
    setLoading(true);
    setSuccess(false);
    setSelectedService("");
    setSelectedProfessional("");
    setTipoPreco("particular");
    setSelectedConvenio("");
    setPaymentMethod("dinheiro");

    const [servicesData, allProfessionals, conveniosData] = await Promise.all([
      Service.filter({ clinic_id: clinicId, status: "ativo" }) as Promise<
        ServiceRow[]
      >,
      Professional.list() as Promise<ProfessionalRow[]>,
      ConvenioEmpresa.filter({
        clinica_id: clinicId,
        status: "aprovado",
        ativo: true,
      }) as Promise<ConvenioRow[]>,
    ]);

    const clinicProfessionals = allProfessionals.filter(
      (p) =>
        p.clinic_ids &&
        p.clinic_ids.includes(clinicId) &&
        p.status === "ativo"
    );

    setServices(servicesData);
    setProfessionals(clinicProfessionals);
    setConvenios(conveniosData);
    setLoading(false);
  };

  useEffect(() => {
    if (open && clinicId) void loadData();
  }, [open, clinicId]);

  const getServicePrice = () => {
    const service = services.find((s) => s.id === selectedService);
    if (!service) return 0;

    if (tipoPreco === "convenio" && selectedConvenio) {
      const convenio = convenios.find((c) => c.id === selectedConvenio);
      if (convenio) {
        const basePrice = service.price || 0;
        if (convenio.tipo_desconto === "percentual") {
          return (
            basePrice -
            (basePrice * (convenio.valor_desconto ?? 0)) / 100
          );
        }
        return Math.max(0, basePrice - (convenio.valor_desconto ?? 0));
      }
    }

    if (tipoPreco === "med_corporate")
      return service.price_med_corporate || service.price || 0;
    return service.price || 0;
  };

  const formatCurrency = (val: number | undefined | null) =>
    (val || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const handleConfirmar = async () => {
    if (!patient?.id || !selectedService || !selectedProfessional) return;
    setSaving(true);

    const service = services.find((s) => s.id === selectedService);
    const price = getServicePrice();
    const today = format(new Date(), "yyyy-MM-dd");

    const appointment = (await Appointment.create({
      clinic_id: clinicId,
      patient_id: patient.id,
      professional_id: selectedProfessional,
      service_id: selectedService,
      appointment_date: today,
      appointment_time: format(new Date(), "HH:mm"),
      status: "em_andamento",
      price_type: tipoPreco === "convenio" ? "particular" : tipoPreco,
      total_price: price,
      payment_status: "pago",
      payment_method: paymentMethod,
    })) as { id: string };

    await ContaReceber.create({
      clinic_id: clinicId,
      patient_id: patient.id,
      appointment_id: appointment.id,
      description: `${service?.name || "Serviço"} - ${patient.full_name}`,
      category: "consulta",
      amount: price,
      due_date: today,
      payment_date: today,
      payment_method: paymentMethod,
      status: "recebido",
      notes:
        tipoPreco === "convenio" && selectedConvenio
          ? `Convênio: ${convenios.find((c) => c.id === selectedConvenio)?.nome_convenio || ""}`
          : `Tipo: ${tipoPreco}`,
    });

    setSaving(false);
    setSuccess(true);

    setTimeout(() => {
      window.location.href = `/Atendimento?appointment_id=${appointment.id}`;
    }, 1500);
  };

  const price = getServicePrice();
  const canConfirm =
    Boolean(selectedService && selectedProfessional) &&
    (tipoPreco !== "convenio" || Boolean(selectedConvenio));

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-green-600" />
            Iniciar Atendimento
          </DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
          </div>
        ) : success ? (
          <div className="flex flex-col items-center py-10 gap-3">
            <CheckCircle className="w-14 h-14 text-green-500" />
            <p className="text-lg font-semibold text-slate-800">
              Pagamento confirmado!
            </p>
            <p className="text-sm text-slate-500">
              Redirecionando para o atendimento...
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="bg-slate-50 rounded-xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                <User className="w-5 h-5 text-green-700" />
              </div>
              <div>
                <p className="font-semibold text-slate-800">
                  {patient?.full_name}
                </p>
                <p className="text-xs text-slate-500">
                  {patient?.cpf} · {patient?.phone}
                </p>
              </div>
            </div>

            <div>
              <Label className="mb-1 block">Serviço / Procedimento *</Label>
              <Select value={selectedService} onValueChange={setSelectedService}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o serviço..." />
                </SelectTrigger>
                <SelectContent>
                  {services.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} — {formatCurrency(s.price)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="mb-1 block">Profissional *</Label>
              <Select
                value={selectedProfessional}
                onValueChange={setSelectedProfessional}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o profissional..." />
                </SelectTrigger>
                <SelectContent>
                  {professionals.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.full_name} — {p.specialty}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="mb-1 block">Tipo de Pagamento *</Label>
              <Select
                value={tipoPreco}
                onValueChange={(v) => setTipoPreco(v as TipoPreco)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="particular">Particular</SelectItem>
                  <SelectItem value="med_corporate">MED Corporate</SelectItem>
                  {convenios.length > 0 && (
                    <SelectItem value="convenio">Convênio Empresa</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            {tipoPreco === "convenio" && (
              <div>
                <Label className="mb-1 block">Convênio *</Label>
                <Select
                  value={selectedConvenio}
                  onValueChange={setSelectedConvenio}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o convênio..." />
                  </SelectTrigger>
                  <SelectContent>
                    {convenios.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.nome_convenio} — {c.nome_empresa} (
                        {c.tipo_desconto === "percentual"
                          ? `${c.valor_desconto}% desc.`
                          : `R$ ${c.valor_desconto} desc.`}
                        )
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div>
              <Label className="mb-1 block">Forma de Pagamento</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dinheiro">Dinheiro</SelectItem>
                  <SelectItem value="cartao">Cartão</SelectItem>
                  <SelectItem value="pix">PIX</SelectItem>
                  <SelectItem value="transferencia">Transferência</SelectItem>
                  <SelectItem value="convenio">Convênio</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {selectedService ? (
              <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-green-600" />
                  <span className="font-medium text-green-800">
                    Valor a cobrar
                  </span>
                </div>
                <span className="text-2xl font-bold text-green-700">
                  {formatCurrency(price)}
                </span>
              </div>
            ) : null}

            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={onClose} className="flex-1">
                Cancelar
              </Button>
              <Button
                onClick={() => void handleConfirmar()}
                disabled={!canConfirm || saving}
                className="flex-1 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800"
              >
                {saving ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                ) : (
                  <CreditCard className="w-4 h-4 mr-2" />
                )}
                Confirmar Pagamento e Iniciar
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
