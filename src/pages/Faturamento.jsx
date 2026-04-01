import { useState, useEffect, useMemo } from "react";
import TablePagination from "../components/ui/TablePagination";
import { Appointment } from "@/entities/Appointment";
import { Patient } from "@/entities/Patient";
import { Professional } from "@/entities/Professional";
import { Service } from "@/entities/Service";
import { ConvenioEmpresa } from "@/entities/ConvenioEmpresa";
import { ConvenioServico } from "@/entities/ConvenioServico";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  DollarSign, 
  CheckCircle, 
  Filter,
  UserCheck,
  Building2,
  FileDown,
  Calendar
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import jsPDF from "jspdf";

export default function FaturamentoPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [appointments, setAppointments] = useState([]);
  const [professionals, setProfessionals] = useState([]);
  const [services, setServices] = useState([]);
  const [convenios, setConvenios] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [searchInvoiceNumber, setSearchInvoiceNumber] = useState('');
  const [selectedApts, setSelectedApts] = useState(new Set());
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    professionalId: 'all',
    serviceId: 'all',
    paymentStatus: 'all',
    convenioId: 'all',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const sessionUser = JSON.parse(sessionStorage.getItem('clinic_user'));
      setUser(sessionUser);
      
      if (sessionUser?.clinic_id) {
        const [appointmentsData, patientsData, professionalsData, servicesData, conveniosData, convenioServicosData] = await Promise.all([
          Appointment.filter({ clinic_id: sessionUser.clinic_id }, "-appointment_date"),
          Patient.filter({ clinic_id: sessionUser.clinic_id }),
          Professional.list(),
          Service.filter({ clinic_id: sessionUser.clinic_id }),
          ConvenioEmpresa.filter({ clinica_id: sessionUser.clinic_id }),
          ConvenioServico.filter({ clinica_id: sessionUser.clinic_id })
        ]);

        const enrichedAppointments = appointmentsData.map(apt => {
          const patient = patientsData.find(p => p.id === apt.patient_id);
          const professional = professionalsData.find(p => p.id === apt.professional_id);
          const service = servicesData.find(s => s.id === apt.service_id);
          
          const isConvenio = apt.payment_method === 'convenio' || !!apt.convenio_id;
          const convenioRecord = apt.convenio_id
            ? conveniosData.find(c => c.id === apt.convenio_id)
            : null;
          const convenioName = convenioRecord?.nome_empresa || null;

          const productsTotal = (apt.products || []).reduce((sum, p) => sum + ((p.unit_price || 0) * (p.quantity || 0)), 0);

          let valorClinica = 0;
          let valorProfissional = 0;

          let totalCalc = 0;

          if (isConvenio && apt.convenio_id && apt.service_id) {
            const convServico = convenioServicosData.find(
              cs => cs.convenio_id === apt.convenio_id && cs.service_id === apt.service_id
            );
            if (convServico) {
              valorClinica = convServico.valor_clinica || 0;
              valorProfissional = convServico.valor_prestador || 0;
            }
            totalCalc = valorClinica + valorProfissional + productsTotal;
          } else {
            // Particular: valorClinica e valorProfissional ficam zerados, total = valor do serviço
            valorClinica = 0;
            valorProfissional = 0;
            totalCalc = (apt.total_price || 0) + productsTotal;
          }

          return {
            ...apt,
            patientName: patient?.full_name || "N/A",
            professionalName: professional?.full_name || "N/A",
            serviceName: service?.name || "N/A",
            isConvenio,
            convenioName,
            productsTotal,
            valorClinica,
            valorProfissional,
            totalCalc,
          };
        });

        setAppointments(enrichedAppointments);
        setProfessionals(professionalsData);
        setServices(servicesData);
        setConvenios(conveniosData);
      }
    } catch (error) {
      console.error("Erro ao carregar dados financeiros:", error);
    }
    setLoading(false);
  };

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };
  
  const handlePaymentStatusChange = async (appointmentId, newStatus) => {
    try {
      await Appointment.update(appointmentId, { payment_status: newStatus });
      setAppointments(prev => prev.map(apt => 
        apt.id === appointmentId ? { ...apt, payment_status: newStatus } : apt
      ));
      setFilters(prev => ({ ...prev }));
    } catch (error) {
      console.error("Erro ao atualizar status de pagamento:", error);
      alert("Falha ao atualizar status. Tente novamente.");
    }
  };

  const filteredAppointments = useMemo(() => {
    return appointments.filter(apt => {
      const aptDate = new Date(apt.appointment_date + 'T00:00:00');
      if (filters.startDate && aptDate < new Date(filters.startDate)) return false;
      if (filters.endDate && aptDate > new Date(filters.endDate + 'T23:59:59')) return false;
      if (filters.professionalId !== 'all' && apt.professional_id !== filters.professionalId) return false;
      if (filters.serviceId !== 'all' && apt.service_id !== filters.serviceId) return false;
      if (filters.paymentStatus !== 'all' && apt.payment_status !== filters.paymentStatus) return false;
      if (filters.convenioId !== 'all' && apt.convenio_id !== filters.convenioId) return false;
      if (searchInvoiceNumber && !apt.id.substring(0, 8).toUpperCase().includes(searchInvoiceNumber.toUpperCase())) return false;
      return true;
    });
  }, [appointments, filters, searchInvoiceNumber]);

  const stats = useMemo(() => {
    return filteredAppointments.reduce((acc, apt) => {
      const total = apt.totalCalc || 0;
      acc.total += total;
      if (apt.payment_status === 'pago') {
        acc.received += total;
        acc.total_clinica += apt.valorClinica || 0;
        acc.total_profissional += apt.valorProfissional || 0;
      } else if (apt.payment_status === 'pendente') {
        acc.pending += total;
      }
      return acc;
    }, { total: 0, received: 0, pending: 0, total_clinica: 0, total_profissional: 0 });
  }, [filteredAppointments]);
  
  const formatCurrency = (value) => {
    return (value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };
  
  const getStatusColor = (status) => {
    switch (status) {
      case 'pago': return 'bg-green-100 text-green-800 border-green-200';
      case 'pendente': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'cancelado': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const generatePDF = (aptsToExport, startDateStr, endDateStr, fileName) => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageHeight = doc.internal.pageSize.getHeight();
    const pageWidth = doc.internal.pageSize.getWidth();
    let y = 18;

    doc.setFontSize(16);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('Relatório Financeiro', pageWidth / 2, y, { align: 'center' });
    y += 8;

    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(100, 100, 100);
    doc.text(`Período: ${startDateStr} a ${endDateStr}`, pageWidth / 2, y, { align: 'center' });
    y += 10;

    // Header
    const cols = [
      { text: 'Nº Fatura', x: 12, w: 20 },
      { text: 'Procedimento', x: 33, w: 28 },
      { text: 'Convênio', x: 62, w: 22 },
      { text: 'Prestador', x: 85, w: 24 },
      { text: 'Cliente', x: 110, w: 28 },
      { text: 'Vl. Clínica', x: 140, w: 20 },
      { text: 'Vl. Prof.', x: 162, w: 20 },
      { text: 'Total', x: 185, w: 20 },
    ];

    const drawHeader = (yPos) => {
      doc.setFillColor(0, 112, 102);
      doc.rect(10, yPos, pageWidth - 20, 8, 'F');
      doc.setFontSize(7.5);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(255, 255, 255);
      cols.forEach(c => doc.text(c.text, c.x, yPos + 5.5));
      return yPos + 11;
    };

    y = drawHeader(y);

    doc.setFontSize(8);
    doc.setFont(undefined, 'normal');

    let recordsOnPage = 0;
    aptsToExport.forEach((apt, idx) => {
      const rowHeight = 12;
      
      // Quebra de texto para células longas
      const serviceLines = doc.splitTextToSize((apt.serviceName || 'N/A'), 20);
      const convenioLines = doc.splitTextToSize((apt.convenioName || '-'), 15);
      const profLines = doc.splitTextToSize((apt.professionalName || 'N/A'), 16);
      const patientLines = doc.splitTextToSize((apt.patientName || 'N/A'), 18);
      
      const maxLines = Math.max(serviceLines.length, convenioLines.length, profLines.length, patientLines.length);
      const totalRowHeight = maxLines > 1 ? rowHeight * maxLines : rowHeight;

      if (recordsOnPage >= 10 || y + totalRowHeight > pageHeight - 30) {
        doc.addPage();
        y = 18;
        y = drawHeader(y);
        recordsOnPage = 0;
      }

      if (idx % 2 === 0) {
        doc.setFillColor(248, 250, 252);
        doc.rect(10, y - 4, pageWidth - 20, totalRowHeight, 'F');
      }

      doc.setTextColor(30, 30, 30);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(0, 112, 102);
      doc.text(apt.id.substring(0, 8).toUpperCase(), 12, y + 4);
      
      doc.setFont(undefined, 'normal');
      doc.setTextColor(30, 30, 30);
      doc.text(serviceLines, 33, y + 4);
      doc.text(convenioLines, 62, y + 4);
      doc.text(profLines, 85, y + 4);
      doc.text(patientLines, 110, y + 4);
      doc.text(formatCurrency(apt.valorClinica), 140, y + 4);
      doc.text(formatCurrency(apt.valorProfissional), 162, y + 4);

      doc.setFont(undefined, 'bold');
      doc.text(formatCurrency(apt.totalCalc), 185, y + 4);
      doc.setFont(undefined, 'normal');

      doc.setDrawColor(230, 230, 230);
      doc.line(10, y + totalRowHeight, pageWidth - 10, y + totalRowHeight);
      y += totalRowHeight;
      recordsOnPage++;
    });

    // Totals
    y += 4;
    doc.setDrawColor(0, 112, 102);
    doc.line(10, y, pageWidth - 10, y);
    y += 6;
    doc.setFontSize(9);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(0, 0, 0);

    const totClinica = aptsToExport.reduce((s, a) => s + (a.valorClinica || 0), 0);
    const totProf = aptsToExport.reduce((s, a) => s + (a.valorProfissional || 0), 0);
    const totGeral = aptsToExport.reduce((s, a) => s + (a.totalCalc || 0), 0);

    doc.text(`Registros: ${aptsToExport.length}`, 12, y);
    doc.text(`Vl. Clínica: ${formatCurrency(totClinica)}`, 90, y);
    doc.text(`Vl. Profiss.: ${formatCurrency(totProf)}`, 160, y);
    doc.text(`Total: ${formatCurrency(totGeral)}`, pageWidth - 12, y, { align: 'right' });

    doc.save(`${fileName}_${format(new Date(), 'ddMMyyyy_HHmm')}.pdf`);
  };

  const handleSelectApt = (aptId) => {
    const newSelected = new Set(selectedApts);
    if (newSelected.has(aptId)) {
      newSelected.delete(aptId);
    } else {
      newSelected.add(aptId);
    }
    setSelectedApts(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedApts.size === filteredAppointments.length) {
      setSelectedApts(new Set());
    } else {
      setSelectedApts(new Set(filteredAppointments.map(apt => apt.id)));
    }
  };

  const handleDownload = () => {
    const aptsToDownload = selectedApts.size > 0 
      ? filteredAppointments.filter(apt => selectedApts.has(apt.id))
      : filteredAppointments;

    if (aptsToDownload.length === 0) {
      alert('Selecione pelo menos um registro para baixar.');
      return;
    }

    const startDateStr = filters.startDate ? format(new Date(filters.startDate + 'T00:00:00'), 'dd/MM/yyyy') : '01/01/2024';
    const endDateStr = filters.endDate ? format(new Date(filters.endDate + 'T00:00:00'), 'dd/MM/yyyy') : format(new Date(), 'dd/MM/yyyy');
    generatePDF(aptsToDownload, startDateStr, endDateStr, 'Relatorio_Financeiro');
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
        {/* Header */}
        <div className="flex flex-col gap-6 mb-8">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">Faturamento</h1>
            <p className="text-slate-600">Acompanhe a saúde financeira da sua clínica.</p>
          </div>

          <div className="flex gap-3">
            <Button onClick={handleDownload} className="bg-gradient-to-r from-[#007066] to-[#005a52] hover:from-[#005a52] hover:to-[#004a44] shadow-lg text-white">
              <FileDown className="w-5 h-5 mr-2" />
              Baixar PDF
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-blue-700">Receita Total</CardTitle>
              <DollarSign className="w-5 h-5 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-900">{formatCurrency(stats.total)}</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-green-700">Total Clínica</CardTitle>
              <CheckCircle className="w-5 h-5 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-900">{formatCurrency(stats.total_clinica)}</div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-purple-700">Total Profissional</CardTitle>
              <UserCheck className="w-5 h-5 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-900">{formatCurrency(stats.total_profissional)}</div>
            </CardContent>
          </Card>
        </div>

        {/* Search Invoice Number */}
        <Card className="mb-6 shadow-lg bg-gradient-to-r from-emerald-50 to-slate-50 border-emerald-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <Input 
                placeholder="Pesquise pelo número da fatura (ex: a1b2c3d4)..." 
                value={searchInvoiceNumber}
                onChange={e => setSearchInvoiceNumber(e.target.value)}
                className="flex-1"
              />
              {searchInvoiceNumber && (
                <button 
                  onClick={() => setSearchInvoiceNumber('')}
                  className="text-sm text-slate-600 hover:text-slate-900 font-medium"
                >
                  Limpar
                </button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Filters */}
        <Card className="mb-8 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Filter className="w-5 h-5" />Filtros</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-6 gap-4">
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
            <div>
              <Label>Procedimento</Label>
              <Select value={filters.serviceId} onValueChange={val => handleFilterChange('serviceId', val)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {services.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Convênio</Label>
              <Select value={filters.convenioId} onValueChange={val => handleFilterChange('convenioId', val)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {convenios.map(c => <SelectItem key={c.id} value={c.id}>{c.nome_convenio}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Status Pag.</Label>
              <Select value={filters.paymentStatus} onValueChange={val => handleFilterChange('paymentStatus', val)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="pago">Pago</SelectItem>
                  <SelectItem value="pendente">Pendente</SelectItem>
                  <SelectItem value="cancelado">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card className="shadow-lg">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-gradient-to-r from-teal-700 to-teal-600">
                  <TableHead className="text-white font-semibold w-12">
                    <input 
                      type="checkbox"
                      checked={selectedApts.size === filteredAppointments.length && filteredAppointments.length > 0}
                      onChange={handleSelectAll}
                      className="w-4 h-4 cursor-pointer"
                    />
                  </TableHead>
                  <TableHead className="text-white font-semibold">Nº Fatura</TableHead>
                  <TableHead className="text-white font-semibold">Procedimento</TableHead>
                  <TableHead className="text-white font-semibold">Convênio</TableHead>
                  <TableHead className="text-white font-semibold">Prestador</TableHead>
                  <TableHead className="text-white font-semibold">Cliente</TableHead>
                  <TableHead className="text-white font-semibold text-right">Vl. Clínica</TableHead>
                  <TableHead className="text-white font-semibold text-right">Vl. Prestador</TableHead>
                  <TableHead className="text-white font-semibold text-right">Total</TableHead>
                  <TableHead className="text-white font-semibold text-center">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAppointments.length > 0 ? filteredAppointments.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((apt, idx) => (
                    <TableRow key={apt.id} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                      <TableCell className="w-12">
                        <input 
                          type="checkbox"
                          checked={selectedApts.has(apt.id)}
                          onChange={() => handleSelectApt(apt.id)}
                          className="w-4 h-4 cursor-pointer"
                        />
                      </TableCell>
                      <TableCell className="font-bold text-sm text-teal-700">#{apt.id.substring(0, 8).toUpperCase()}</TableCell>
                    <TableCell className="text-sm max-w-xs truncate" title={apt.serviceName}>{apt.serviceName?.length > 15 ? apt.serviceName.substring(0, 12) + '...' : apt.serviceName}</TableCell>
                    <TableCell className="text-sm max-w-xs truncate" title={apt.convenioName || 'Particular'}>{apt.convenioName ? (apt.convenioName.length > 15 ? apt.convenioName.substring(0, 12) + '...' : apt.convenioName) : <span className="text-orange-600 font-medium">Particular</span>}</TableCell>
                    <TableCell className="text-sm max-w-xs truncate" title={apt.professionalName}>{apt.professionalName?.length > 15 ? apt.professionalName.substring(0, 12) + '...' : apt.professionalName}</TableCell>
                    <TableCell className="font-medium text-sm max-w-xs truncate" title={apt.patientName}>{apt.patientName?.length > 15 ? apt.patientName.substring(0, 12) + '...' : apt.patientName}</TableCell>
                    <TableCell className="text-right text-sm">{apt.valorClinica > 0 ? formatCurrency(apt.valorClinica) : <span className="text-slate-400">-</span>}</TableCell>
                    <TableCell className="text-right text-sm">{apt.valorProfissional > 0 ? formatCurrency(apt.valorProfissional) : <span className="text-slate-400">-</span>}</TableCell>
                    <TableCell className="text-right font-bold text-sm text-teal-700">{formatCurrency(apt.totalCalc)}</TableCell>
                    <TableCell className="text-center">
                      <Select value={apt.payment_status} onValueChange={val => handlePaymentStatusChange(apt.id, val)}>
                        <SelectTrigger className={`capitalize text-xs ${getStatusColor(apt.payment_status)}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pendente">Pendente</SelectItem>
                          <SelectItem value="pago">Pago</SelectItem>
                          <SelectItem value="cancelado">Cancelado</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                  </TableRow>
                )) : (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center h-24 text-slate-500">Nenhum registro encontrado.</TableCell>
                  </TableRow>
                )}
                {filteredAppointments.length > 0 && (
                  <TableRow className="bg-teal-700 font-bold text-white">
                    <TableCell className="text-white font-bold">{selectedApts.size > 0 ? `(${selectedApts.size})` : ''}</TableCell>
                    <TableCell colSpan={3} className="text-white font-bold">Total ({filteredAppointments.length} registros)</TableCell>
                    <TableCell className="text-right text-white">{formatCurrency(filteredAppointments.reduce((s, a) => s + (a.valorClinica || 0), 0))}</TableCell>
                    <TableCell className="text-right text-white">{formatCurrency(filteredAppointments.reduce((s, a) => s + (a.valorProfissional || 0), 0))}</TableCell>
                    <TableCell className="text-right text-white">{formatCurrency(filteredAppointments.reduce((s, a) => s + (a.totalCalc || 0), 0))}</TableCell>
                    <TableCell />
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <TablePagination total={filteredAppointments.length} pageSize={pageSize} currentPage={currentPage} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />
        </Card>

        {/* Summary */}
        <Card className="shadow-lg mt-8">
          <CardContent className="p-6 bg-gradient-to-r from-teal-50 to-slate-50">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-center">
              <div>
                <p className="text-xs text-slate-500 mb-1">Total Registros</p>
                <p className="text-2xl font-bold text-slate-800">{filteredAppointments.length}</p>
              </div>
              <div>
                <p className="text-xs text-green-600 mb-1">Total Clínica</p>
                <p className="text-2xl font-bold text-green-700">{formatCurrency(filteredAppointments.reduce((s, a) => s + (a.valorClinica || 0), 0))}</p>
              </div>
              <div>
                <p className="text-xs text-teal-600 mb-1">Total Geral</p>
                <p className="text-2xl font-bold text-teal-700">{formatCurrency(filteredAppointments.reduce((s, a) => s + (a.totalCalc || 0), 0))}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}