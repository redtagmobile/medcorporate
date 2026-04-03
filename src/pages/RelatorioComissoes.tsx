import { useState, useEffect, useMemo } from "react";
import { Appointment } from "@/entities/Appointment";
import { Professional } from "@/entities/Professional";
import { ProfissionalComissao } from "@/entities/ProfissionalComissao";
import { Clinic } from "@/entities/Clinic";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  DollarSign, 
  Eye,
  Download,
  Filter,
  FileText,
  TrendingUp
} from "lucide-react";
import TablePagination from "../components/ui/TablePagination";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type ClinicUser = { clinic_id?: string; id?: string };

type ClinicRow = { id?: string; name?: string };

type AppointmentRow = {
  id: string;
  professional_id?: string;
  appointment_date: string;
  total_price?: number;
};

type ProfessionalRow = {
  id: string;
  full_name?: string;
  specialty?: string;
  clinic_ids?: string[];
};

type ComissaoRow = {
  professional_id: string;
  ativo?: boolean;
  tipo_comissao?: string;
  valor_comissao?: number;
};

type FilterState = {
  startDate: string;
  endDate: string;
  professionalId: string;
};

type CommissionGroup = {
  id: string;
  name: string;
  specialty: string;
  totalAtendimentos: number;
  totalValor: number;
  totalComissao: number;
  tipoComissao: string;
  valorComissao: number;
  appointments: (AppointmentRow & { comissaoValue: number })[];
};

export default function RelatorioComissoesPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [appointments, setAppointments] = useState<AppointmentRow[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalRow[]>([]);
  const [comissoes, setComissoes] = useState<ComissaoRow[]>([]);
  const [clinic, setClinic] = useState<ClinicRow | null>(null);
  const [, setUser] = useState<ClinicUser | null>(null);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState<FilterState>({
    startDate: "",
    endDate: "",
    professionalId: "all",
  });

  const [viewingProfessional, setViewingProfessional] = useState<CommissionGroup | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      let sessionUser: ClinicUser | null = null;
      try {
        const raw = sessionStorage.getItem("clinic_user");
        if (raw) sessionUser = JSON.parse(raw) as ClinicUser;
      } catch {
        sessionUser = null;
      }
      setUser(sessionUser);

      if (sessionUser?.clinic_id) {
        const cid = sessionUser.clinic_id;
        const [appointmentsData, professionalsData, comissoesData, clinicData] = await Promise.all([
          Appointment.filter(
            {
              clinic_id: cid,
              status: "concluido",
              payment_status: "pago",
            },
            "-appointment_date"
          ),
          Professional.list(),
          ProfissionalComissao.filter({ clinic_id: cid }),
          Clinic.filter({ id: cid }),
        ]);

        const filteredProfessionals = (professionalsData as ProfessionalRow[]).filter(
          (prof) => prof.clinic_ids?.includes(cid)
        );

        setAppointments(appointmentsData as AppointmentRow[]);
        setProfessionals(filteredProfessionals);
        setComissoes(comissoesData as ComissaoRow[]);
        setClinic((clinicData as ClinicRow[])[0] ?? null);
      }
    } catch (error: unknown) {
      console.error("Erro ao carregar dados de comissões:", error);
    }
    setLoading(false);
  };

  const handleFilterChange = (field: keyof FilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const filteredAppointments = useMemo(() => {
    return appointments.filter(apt => {
      const aptDate = new Date(apt.appointment_date + 'T00:00:00');
      if (filters.startDate && aptDate < new Date(filters.startDate)) return false;
      if (filters.endDate && aptDate > new Date(filters.endDate + 'T23:59:59')) return false;
      if (filters.professionalId !== 'all' && apt.professional_id !== filters.professionalId) return false;
      return true;
    });
  }, [appointments, filters]);

  // Agrupa comissões por profissional
  const professionalsWithCommission = useMemo(() => {
    const grouped: Record<string, CommissionGroup> = {};

    filteredAppointments.forEach((apt) => {
      const profId = apt.professional_id ?? "";
      if (!profId) return;

      if (!grouped[profId]) {
        const prof = professionals.find((p) => p.id === profId);
        const profComissao = comissoes.find((c) => c.professional_id === profId && c.ativo);

        grouped[profId] = {
          id: profId,
          name: prof?.full_name || "N/A",
          specialty: prof?.specialty || "N/A",
          totalAtendimentos: 0,
          totalValor: 0,
          totalComissao: 0,
          tipoComissao: profComissao?.tipo_comissao || "por_atendimento",
          valorComissao: profComissao?.valor_comissao ?? 0,
          appointments: [],
        };
      }

      grouped[profId].totalAtendimentos += 1;
      grouped[profId].totalValor += apt.total_price ?? 0;

      const comissaoConfig = comissoes.find((c) => c.professional_id === profId && c.ativo);
      let comissaoValue = 0;

      if (comissaoConfig && comissaoConfig.tipo_comissao === "por_atendimento") {
        comissaoValue = comissaoConfig.valor_comissao ?? 0;
      }

      grouped[profId].totalComissao += comissaoValue;
      grouped[profId].appointments.push({
        ...apt,
        comissaoValue,
      });
    });

    Object.values(grouped).forEach((prof) => {
      const profComissao = comissoes.find((c) => c.professional_id === prof.id && c.ativo);
      if (profComissao?.tipo_comissao === "por_mes") {
        prof.totalComissao = profComissao.valor_comissao ?? 0;
      }
    });

    return Object.values(grouped);
  }, [filteredAppointments, professionals, comissoes]);

  const totalGeralComissoes = useMemo(() => {
    return professionalsWithCommission.reduce((sum, prof) => sum + prof.totalComissao, 0);
  }, [professionalsWithCommission]);

  const formatCurrency = (value: number | undefined) => {
    return (value ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  };

  const handleViewDetails = (professional: CommissionGroup) => {
    setViewingProfessional(professional);
    setShowDetailModal(true);
  };

  const handleDownloadPDF = (professional: CommissionGroup) => {
    const generatePDFContent = () => {
      const escapeHtml = (unsafe: unknown) => {
        if (typeof unsafe !== "string") return String(unsafe ?? "");
        return unsafe
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#039;");
      };

      const clinicName = escapeHtml(clinic?.name || 'Clínica');
      const profName = escapeHtml(professional.name);
      const profSpecialty = escapeHtml(professional.specialty);
      const periodText = filters.startDate && filters.endDate
        ? `${format(new Date(filters.startDate), "dd/MM/yyyy")} a ${format(new Date(filters.endDate), "dd/MM/yyyy")}`
        : "Todos os períodos";

      const appointmentsRows = professional.appointments.map((apt, index) => `
        <tr>
          <td style="border: 1px solid #e2e8f0; padding: 8px;">${index + 1}</td>
          <td style="border: 1px solid #e2e8f0; padding: 8px;">${format(new Date(apt.appointment_date + 'T00:00:00'), "dd/MM/yyyy")}</td>
          <td style="border: 1px solid #e2e8f0; padding: 8px;">${formatCurrency(apt.total_price)}</td>
          <td style="border: 1px solid #e2e8f0; padding: 8px;">${formatCurrency(apt.comissaoValue)}</td>
        </tr>
      `).join('');

      return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Relatório de Comissões - ${profName}</title>
  <style>
    body { 
      font-family: Arial, sans-serif; 
      padding: 40px; 
      color: #333;
    }
    .header { 
      text-align: center; 
      border-bottom: 3px solid #3b82f6; 
      padding-bottom: 20px; 
      margin-bottom: 30px; 
    }
    .clinic-name { 
      font-size: 24px; 
      font-weight: bold; 
      color: #2563eb; 
      margin-bottom: 10px;
    }
    .report-title { 
      font-size: 20px; 
      font-weight: bold; 
      color: #1e40af;
      margin-top: 10px;
    }
    .info-section { 
      background: #f8fafc; 
      padding: 20px; 
      border-radius: 8px; 
      margin-bottom: 30px; 
      border: 1px solid #e2e8f0;
    }
    .info-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 10px;
      padding-bottom: 10px;
      border-bottom: 1px solid #e2e8f0;
    }
    .info-row:last-child {
      border-bottom: none;
    }
    .info-label { 
      font-weight: bold; 
      color: #475569;
    }
    .info-value { 
      color: #1e293b;
    }
    table { 
      width: 100%; 
      border-collapse: collapse; 
      margin-top: 20px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    }
    th { 
      background: #3b82f6; 
      color: white; 
      padding: 12px; 
      text-align: left;
      border: 1px solid #2563eb;
    }
    td { 
      padding: 10px;
      border: 1px solid #e2e8f0;
    }
    tr:nth-child(even) {
      background: #f8fafc;
    }
    .total-section {
      margin-top: 30px;
      padding: 20px;
      background: #dbeafe;
      border-radius: 8px;
      border: 2px solid #3b82f6;
    }
    .total-label {
      font-size: 18px;
      font-weight: bold;
      color: #1e40af;
    }
    .total-value {
      font-size: 24px;
      font-weight: bold;
      color: #1e3a8a;
      text-align: right;
    }
    .footer {
      margin-top: 50px;
      padding-top: 20px;
      border-top: 1px solid #e2e8f0;
      text-align: center;
      color: #64748b;
      font-size: 12px;
    }
    @media print {
      body { padding: 20px; }
      .info-section { background: #fff; }
      @page { margin: 1cm; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="clinic-name">${clinicName}</div>
    <div class="report-title">Relatório de Comissões</div>
    <p style="color: #64748b; margin-top: 10px;">Período: ${periodText}</p>
  </div>

  <div class="info-section">
    <div class="info-row">
      <span class="info-label">Profissional:</span>
      <span class="info-value">${profName}</span>
    </div>
    <div class="info-row">
      <span class="info-label">Especialidade:</span>
      <span class="info-value">${profSpecialty}</span>
    </div>
    <div class="info-row">
      <span class="info-label">Tipo de Comissão:</span>
      <span class="info-value">${professional.tipoComissao === "por_atendimento" ? "Por Atendimento" : "Mensal Fixa"}</span>
    </div>
    <div class="info-row">
      <span class="info-label">Valor Configurado:</span>
      <span class="info-value">${formatCurrency(professional.valorComissao)}</span>
    </div>
    <div class="info-row">
      <span class="info-label">Total de Atendimentos:</span>
      <span class="info-value">${professional.totalAtendimentos}</span>
    </div>
    <div class="info-row">
      <span class="info-label">Valor Total dos Atendimentos:</span>
      <span class="info-value">${formatCurrency(professional.totalValor)}</span>
    </div>
  </div>

  ${professional.tipoComissao === "por_atendimento" ? `
    <h3 style="color: #1e40af; border-bottom: 2px solid #3b82f6; padding-bottom: 10px;">Detalhamento dos Atendimentos</h3>
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>Data</th>
          <th>Valor Atendimento</th>
          <th>Comissão</th>
        </tr>
      </thead>
      <tbody>
        ${appointmentsRows}
      </tbody>
    </table>
  ` : `
    <p style="padding: 20px; background: #fef3c7; border-left: 4px solid #f59e0b; border-radius: 4px;">
      <strong>⚠️ Comissão Mensal Fixa:</strong> Este profissional recebe uma comissão mensal fixa de <strong>${formatCurrency(professional.valorComissao)}</strong>, 
      independentemente do número de atendimentos realizados.
    </p>
  `}

  <div class="total-section">
    <div style="display: flex; justify-content: space-between; align-items: center;">
      <span class="total-label">Total de Comissão ${professional.tipoComissao === "por_atendimento" ? "no Período" : "Mensal"}:</span>
      <span class="total-value">${formatCurrency(professional.totalComissao)}</span>
    </div>
  </div>

  <div class="footer">
    <p>Relatório gerado em ${format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}</p>
    <p>${clinicName} - Sistema de Gestão MED Corporate</p>
  </div>

  <script>
    window.onload = function() {
      setTimeout(function() {
        window.print();
        window.close();
      }, 500);
    }
  </script>
</body>
</html>
      `;
    };

    const printWindow = window.open('', '_blank', 'width=900,height=900,scrollbars=yes');
    if (printWindow) {
      printWindow.document.write(generatePDFContent());
      printWindow.document.close();
    } else {
      alert("Pop-ups bloqueados! Por favor, permita pop-ups para baixar o PDF.");
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Relatório de Comissões</h1>
          <p className="text-slate-600">Acompanhe as comissões de cada profissional</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-purple-700">Total de Comissões</CardTitle>
              <DollarSign className="w-5 h-5 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-900">{formatCurrency(totalGeralComissoes)}</div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-blue-700">Profissionais</CardTitle>
              <TrendingUp className="w-5 h-5 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-900">{professionalsWithCommission.length}</div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-emerald-700">Atendimentos</CardTitle>
              <FileText className="w-5 h-5 text-emerald-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-emerald-900">
                {professionalsWithCommission.reduce((sum, p) => sum + p.totalAtendimentos, 0)}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card className="mb-8 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="w-5 h-5" />
              Filtros
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label>Data Início</Label>
              <Input type="date" value={filters.startDate} onChange={e => handleFilterChange('startDate', e.target.value)} />
            </div>
            <div>
              <Label>Data Fim</Label>
              <Input type="date" value={filters.endDate} onChange={e => handleFilterChange('endDate', e.target.value)} />
            </div>
            <div>
              <Label>Profissional</Label>
              <Select value={filters.professionalId} onValueChange={val => handleFilterChange('professionalId', val)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {professionals.map(p => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Professionals Table */}
        <Card className="shadow-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Profissional</TableHead>
                <TableHead>Especialidade</TableHead>
                <TableHead>Tipo Comissão</TableHead>
                <TableHead className="text-right">Atendimentos</TableHead>
                <TableHead className="text-right">Total Atendimentos</TableHead>
                <TableHead className="text-right">Total Comissão</TableHead>
                <TableHead className="text-center">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {professionalsWithCommission.length > 0 ? professionalsWithCommission.slice((currentPage - 1) * pageSize, currentPage * pageSize).map(prof => (
                <TableRow key={prof.id}>
                  <TableCell className="font-medium">{prof.name}</TableCell>
                  <TableCell>{prof.specialty}</TableCell>
                  <TableCell>
                    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                      prof.tipoComissao === "por_atendimento" 
                        ? "bg-blue-100 text-blue-800" 
                        : "bg-purple-100 text-purple-800"
                    }`}>
                      {prof.tipoComissao === "por_atendimento" ? "Por Atendimento" : "Mensal"}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">{prof.totalAtendimentos}</TableCell>
                  <TableCell className="text-right">{formatCurrency(prof.totalValor)}</TableCell>
                  <TableCell className="text-right font-bold text-green-600">
                    {formatCurrency(prof.totalComissao)}
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewDetails(prof)}
                        className="text-blue-600 hover:text-blue-700"
                        title="Ver Detalhes"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDownloadPDF(prof)}
                        className="text-green-600 hover:text-green-700"
                        title="Baixar PDF"
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center h-24">
                    Nenhum registro encontrado.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <TablePagination total={professionalsWithCommission.length} pageSize={pageSize} currentPage={currentPage} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />
        </Card>

        {/* Detail Modal */}
        <Dialog open={showDetailModal} onOpenChange={setShowDetailModal}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Detalhes de Comissão - {viewingProfessional?.name}</DialogTitle>
            </DialogHeader>
            {viewingProfessional && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Informações do Profissional</CardTitle>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-slate-500">Especialidade</p>
                      <p className="font-semibold">{viewingProfessional.specialty}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">Tipo de Comissão</p>
                      <p className="font-semibold">
                        {viewingProfessional.tipoComissao === "por_atendimento" ? "Por Atendimento" : "Mensal Fixa"}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">Valor Configurado</p>
                      <p className="font-semibold text-blue-600">{formatCurrency(viewingProfessional.valorComissao)}</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">Total de Comissão</p>
                      <p className="font-semibold text-green-600 text-xl">{formatCurrency(viewingProfessional.totalComissao)}</p>
                    </div>
                  </CardContent>
                </Card>

                {viewingProfessional.tipoComissao === "por_atendimento" && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Histórico de Atendimentos</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Data</TableHead>
                            <TableHead className="text-right">Valor Atendimento</TableHead>
                            <TableHead className="text-right">Comissão</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {viewingProfessional.appointments.map((apt, index) => (
                            <TableRow key={index}>
                              <TableCell>
                                {format(new Date(apt.appointment_date + 'T00:00:00'), "dd/MM/yyyy")}
                              </TableCell>
                              <TableCell className="text-right">{formatCurrency(apt.total_price)}</TableCell>
                              <TableCell className="text-right text-green-600 font-semibold">
                                {formatCurrency(apt.comissaoValue)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                )}

                {viewingProfessional.tipoComissao === "por_mes" && (
                  <Card className="bg-yellow-50 border-yellow-200">
                    <CardContent className="pt-6">
                      <p className="text-sm text-slate-700">
                        <strong>Comissão Mensal Fixa:</strong> Este profissional recebe uma comissão mensal fixa de{" "}
                        <strong className="text-blue-600">{formatCurrency(viewingProfessional.valorComissao)}</strong>,
                        independentemente do número de atendimentos realizados no período.
                      </p>
                      <p className="text-sm text-slate-600 mt-2">
                        Total de atendimentos no período: <strong>{viewingProfessional.totalAtendimentos}</strong>
                      </p>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}