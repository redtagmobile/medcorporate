import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Service } from "@/entities/Service";
import { Professional } from "@/entities/Professional";
import { ConvenioEmpresa } from "@/entities/ConvenioEmpresa";
import { ContaReceber } from "@/entities/ContaReceber";
import { Appointment } from "@/entities/Appointment";
import { format } from "date-fns";
import { User, Stethoscope, DollarSign, CheckCircle, CreditCard } from "lucide-react";

export default function IniciarAtendimentoModal({ open, onClose, patient, clinicId }) {
  const [services, setServices] = useState([]);
  const [professionals, setProfessionals] = useState([]);
  const [convenios, setConvenios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);

  const [selectedService, setSelectedService] = useState("");
  const [selectedProfessional, setSelectedProfessional] = useState("");
  const [tipoPreco, setTipoPreco] = useState("particular");
  const [selectedConvenio, setSelectedConvenio] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("dinheiro");

  useEffect(() => {
    if (open && clinicId) {
      loadData();
    }
  }, [open, clinicId]);

  const loadData = async () => {
    setLoading(true);
    setSuccess(false);
    setSelectedService("");
    setSelectedProfessional("");
    setTipoPreco("particular");
    setSelectedConvenio("");
    setPaymentMethod("dinheiro");

    const [servicesData, allProfessionals, conveniosData] = await Promise.all([
      Service.filter({ clinic_id: clinicId, status: "ativo" }),
      Professional.list(),
      ConvenioEmpresa.filter({ clinica_id: clinicId, status: "aprovado", ativo: true }),
    ]);

    const clinicProfessionals = allProfessionals.filter(p =>
      p.clinic_ids && p.clinic_ids.includes(clinicId) && p.status === "ativo"
    );

    setServices(servicesData);
    setProfessionals(clinicProfessionals);
    setConvenios(conveniosData);
    setLoading(false);
  };

  const getServicePrice = () => {
    const service = services.find(s => s.id === selectedService);
    if (!service) return 0;

    if (tipoPreco === "convenio" && selectedConvenio) {
      const convenio = convenios.find(c => c.id === selectedConvenio);
      if (convenio) {
        const basePrice = service.price || 0;
        if (convenio.tipo_desconto === "percentual") {
          return basePrice - (basePrice * convenio.valor_desconto / 100);
        } else {
          return Math.max(0, basePrice - convenio.valor_desconto);
        }
      }
    }

    if (tipoPreco === "med_corporate") return service.price_med_corporate || service.price || 0;
    return service.price || 0;
  };

  const formatCurrency = (val) =>
    (val || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const handleConfirmar = async () => {
    if (!selectedService || !selectedProfessional) return;
    setSaving(true);

    const service = services.find(s => s.id === selectedService);
    const professional = professionals.find(p => p.id === selectedProfessional);
    const price = getServicePrice();
    const today = format(new Date(), "yyyy-MM-dd");

    // Cria agendamento como "em_andamento"
    const appointment = await Appointment.create({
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
    });

    // Cria conta a receber automaticamente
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
      notes: tipoPreco === "convenio" && selectedConvenio
        ? `Convênio: ${convenios.find(c => c.id === selectedConvenio)?.nome_convenio || ""}`
        : `Tipo: ${tipoPreco}`,
    });

    setSaving(false);
    setSuccess(true);

    // Redireciona para atendimento após 1.5s
    setTimeout(() => {
      window.location.href = `/Atendimento?appointment_id=${appointment.id}`;
    }, 1500);
  };

  const price = getServicePrice();
  const canConfirm = selectedService && selectedProfessional && (tipoPreco !== "convenio" || selectedConvenio);

  return (
    <Dialog open={open} onOpenChange={onClose}>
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
            <p className="text-lg font-semibold text-slate-800">Pagamento confirmado!</p>
            <p className="text-sm text-slate-500">Redirecionando para o atendimento...</p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Paciente */}
            <div className="bg-slate-50 rounded-xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                <User className="w-5 h-5 text-green-700" />
              </div>
              <div>
                <p className="font-semibold text-slate-800">{patient?.full_name}</p>
                <p className="text-xs text-slate-500">{patient?.cpf} · {patient?.phone}</p>
              </div>
            </div>

            {/* Serviço */}
            <div>
              <Label className="mb-1 block">Serviço / Procedimento *</Label>
              <Select value={selectedService} onValueChange={setSelectedService}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o serviço..." />
                </SelectTrigger>
                <SelectContent>
                  {services.map(s => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} — {formatCurrency(s.price)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Profissional */}
            <div>
              <Label className="mb-1 block">Profissional *</Label>
              <Select value={selectedProfessional} onValueChange={setSelectedProfessional}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o profissional..." />
                </SelectTrigger>
                <SelectContent>
                  {professionals.map(p => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.full_name} — {p.specialty}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Tipo de Preço */}
            <div>
              <Label className="mb-1 block">Tipo de Pagamento *</Label>
              <Select value={tipoPreco} onValueChange={setTipoPreco}>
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

            {/* Convênio (se selecionado) */}
            {tipoPreco === "convenio" && (
              <div>
                <Label className="mb-1 block">Convênio *</Label>
                <Select value={selectedConvenio} onValueChange={setSelectedConvenio}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o convênio..." />
                  </SelectTrigger>
                  <SelectContent>
                    {convenios.map(c => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.nome_convenio} — {c.nome_empresa} ({c.tipo_desconto === "percentual" ? `${c.valor_desconto}% desc.` : `R$ ${c.valor_desconto} desc.`})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Forma de Pagamento */}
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

            {/* Valor Total */}
            {selectedService && (
              <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-5 h-5 text-green-600" />
                  <span className="font-medium text-green-800">Valor a cobrar</span>
                </div>
                <span className="text-2xl font-bold text-green-700">{formatCurrency(price)}</span>
              </div>
            )}

            {/* Botões */}
            <div className="flex gap-3 pt-2">
              <Button variant="outline" onClick={onClose} className="flex-1">
                Cancelar
              </Button>
              <Button
                onClick={handleConfirmar}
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