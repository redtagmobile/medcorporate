import { useState, useEffect } from "react";
import { Appointment } from "@/entities/Appointment";
import { Patient } from "@/entities/Patient";
import { Professional } from "@/entities/Professional";
import { Service } from "@/entities/Service";
import { Produto } from "@/entities/Produto";
import { Clinic } from "@/entities/Clinic";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar, Plus, DollarSign, Package, Stethoscope, CheckCircle, Clock, Search } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

import AppointmentForm from "../components/clinic/AppointmentForm";

export default function RecepcaoPage() {
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [professionals, setProfessionals] = useState([]);
  const [services, setServices] = useState([]);
  const [produtos, setProdutos] = useState([]);
  const [clinic, setClinic] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState(null);
  const [dateFilter, setDateFilter] = useState(format(new Date(), "yyyy-MM-dd"));
  const [searchTerm, setSearchTerm] = useState("");
  const [clinicName, setClinicName] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const sessionUser = JSON.parse(sessionStorage.getItem('clinic_user'));
      setUser(sessionUser);

      if (sessionUser?.clinic_id) {
        const [aptsData, patientsData, clinicData, produtosData] = await Promise.all([
          Appointment.filter({ clinic_id: sessionUser.clinic_id }, "-appointment_date"),
          Patient.filter({ clinic_id: sessionUser.clinic_id }),
          Clinic.filter({ id: sessionUser.clinic_id }),
          Produto.filter({ clinic_id: sessionUser.clinic_id, status: "ativo" })
        ]);

        const allProfessionals = await Professional.list();
        const professionalsData = allProfessionals.filter(p =>
          p.clinic_ids && p.clinic_ids.includes(sessionUser.clinic_id)
        );
        const servicesData = await Service.filter({ clinic_id: sessionUser.clinic_id, status: "ativo" });

        const enriched = aptsData.map(apt => ({
          ...apt,
          patientName: patientsData.find(p => p.id === apt.patient_id)?.full_name || "N/A",
          professionalName: professionalsData.find(p => p.id === apt.professional_id)?.full_name || "N/A",
          serviceName: servicesData.find(s => s.id === apt.service_id)?.name || "N/A",
        }));

        setAppointments(enriched);
        setPatients(patientsData);
        setProfessionals(professionalsData);
        setServices(servicesData);
        setProdutos(produtosData);
        setClinic(clinicData[0]);
        setClinicName(clinicData[0]?.name || "");
        sessionStorage.setItem('recepcao_clinic_name', clinicData[0]?.name || "");
      }
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    }
    setLoading(false);
  };

  const handleSaveAppointment = async (data) => {
    const dataWithClinic = { ...data, clinic_id: user.clinic_id };
    if (editingAppointment) {
      await Appointment.update(editingAppointment.id, dataWithClinic);
    } else {
      await Appointment.create(dataWithClinic);
    }
    setShowForm(false);
    setEditingAppointment(null);
    loadData();
  };

  const handlePaymentStatusChange = async (appointmentId, newStatus) => {
    await Appointment.update(appointmentId, { payment_status: newStatus });
    setAppointments(prev => prev.map(a =>
      a.id === appointmentId ? { ...a, payment_status: newStatus } : a
    ));
  };

  const getPaymentBadge = (status) => {
    switch (status) {
      case 'pago': return 'bg-green-100 text-green-800';
      case 'pendente': return 'bg-yellow-100 text-yellow-800';
      case 'cancelado': return 'bg-red-100 text-red-800';
      case 'pacote': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusBadge = (status) => {
    const map = {
      agendado: 'bg-slate-100 text-slate-700',
      confirmado: 'bg-blue-100 text-blue-700',
      em_andamento: 'bg-yellow-100 text-yellow-700',
      concluido: 'bg-green-100 text-green-700',
      cancelado: 'bg-red-100 text-red-700',
      faltou: 'bg-orange-100 text-orange-700',
    };
    return map[status] || 'bg-gray-100 text-gray-700';
  };

  const formatCurrency = (value) => (value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

  const filteredAppointments = appointments.filter(apt => {
    const matchDate = !dateFilter || apt.appointment_date === dateFilter;
    const matchSearch = !searchTerm ||
      apt.patientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      apt.professionalName.toLowerCase().includes(searchTerm.toLowerCase());
    return matchDate && matchSearch;
  });

  const todayStats = appointments.filter(a => a.appointment_date === format(new Date(), "yyyy-MM-dd"));
  const pendingPayments = appointments.filter(a => a.payment_status === "pendente" && a.status === "concluido").length;

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#007066]"></div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Recepção</h1>
            <p className="text-slate-500 text-sm mt-1">{clinic?.name}</p>
          </div>
          <Button
            onClick={() => { setEditingAppointment(null); setShowForm(true); }}
            className="bg-gradient-to-r from-[#007066] to-[#005a52] hover:from-[#005a52] hover:to-[#004a44] shadow-lg"
          >
            <Plus className="w-4 h-4 mr-2" />
            Novo Agendamento
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-200">
            <CardContent className="p-4 flex items-center gap-3">
              <Calendar className="w-8 h-8 text-[#007066]" />
              <div>
                <p className="text-xs text-emerald-700 font-medium">Hoje</p>
                <p className="text-2xl font-bold text-emerald-900">{todayStats.length}</p>
                <p className="text-xs text-emerald-600">agendamentos</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200">
            <CardContent className="p-4 flex items-center gap-3">
              <Clock className="w-8 h-8 text-yellow-600" />
              <div>
                <p className="text-xs text-yellow-700 font-medium">Pagamentos Pendentes</p>
                <p className="text-2xl font-bold text-yellow-900">{pendingPayments}</p>
                <p className="text-xs text-yellow-600">a receber</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardContent className="p-4 flex items-center gap-3">
              <CheckCircle className="w-8 h-8 text-blue-600" />
              <div>
                <p className="text-xs text-blue-700 font-medium">Concluídos Hoje</p>
                <p className="text-2xl font-bold text-blue-900">
                  {todayStats.filter(a => a.status === "concluido").length}
                </p>
                <p className="text-xs text-blue-600">atendimentos</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Agendamentos */}
        <Card>
              <CardHeader>
                <div className="flex flex-col md:flex-row gap-3 items-start md:items-center justify-between">
                  <CardTitle>Agendamentos</CardTitle>
                  <div className="flex gap-3">
                    <div className="relative">
                      <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                      <Input
                        placeholder="Buscar paciente..."
                        className="pl-8 w-48"
                        value={searchTerm}
                        onChange={e => setSearchTerm(e.target.value)}
                      />
                    </div>
                    <Input
                      type="date"
                      value={dateFilter}
                      onChange={e => setDateFilter(e.target.value)}
                      className="w-40"
                    />
                    <Button variant="outline" size="sm" onClick={() => setDateFilter("")}>
                      Todos
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Paciente</TableHead>
                      <TableHead>Profissional</TableHead>
                      <TableHead>Procedimento</TableHead>
                      <TableHead>Data/Hora</TableHead>
                      <TableHead className="text-right">Valor</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead className="text-center">Pagamento</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAppointments.map(apt => (
                      <TableRow key={apt.id}>
                        <TableCell className="font-medium">{apt.patientName}</TableCell>
                        <TableCell>{apt.professionalName}</TableCell>
                        <TableCell>{apt.serviceName}</TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <p>{apt.appointment_date ? format(new Date(apt.appointment_date + 'T00:00:00'), "dd/MM/yyyy") : "-"}</p>
                            <p className="text-slate-500">{apt.appointment_time}</p>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          {formatCurrency(apt.total_price)}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge className={getStatusBadge(apt.status)}>
                            {apt.status?.replace("_", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Select
                            value={apt.payment_status}
                            onValueChange={val => handlePaymentStatusChange(apt.id, val)}
                          >
                            <SelectTrigger className={`w-28 h-7 text-xs capitalize ${getPaymentBadge(apt.payment_status)}`}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pendente">Pendente</SelectItem>
                              <SelectItem value="pago">Pago</SelectItem>
                              <SelectItem value="cancelado">Cancelado</SelectItem>
                              <SelectItem value="pacote">Pacote</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => { setEditingAppointment(apt); setShowForm(true); }}
                          >
                            Editar
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredAppointments.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center h-24 text-slate-500">
                          Nenhum agendamento encontrado
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {/* Form Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingAppointment ? "Editar Agendamento" : "Novo Agendamento"}</DialogTitle>
            </DialogHeader>
            <AppointmentForm
              appointment={editingAppointment}
              patients={patients}
              professionals={professionals}
              services={services}
              existingAppointments={appointments}
              onSave={handleSaveAppointment}
              onCancel={() => { setShowForm(false); setEditingAppointment(null); }}
            />
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}