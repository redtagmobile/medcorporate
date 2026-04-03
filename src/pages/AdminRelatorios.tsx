import { useState, useEffect } from "react";
import { Appointment } from "@/entities/Appointment";
import { Patient } from "@/entities/Patient";
import { Professional } from "@/entities/Professional";
import { Service } from "@/entities/Service";
import { ConvenioEmpresa } from "@/entities/ConvenioEmpresa";
import { ConvenioServico } from "@/entities/ConvenioServico";
import { Clinic } from "@/entities/Clinic";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, Calendar, TrendingUp, FileDown, MapPin, Building2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";
import jsPDF from "jspdf";

type PatientRef = { id: string; full_name?: string };
type ProfessionalRef = { id: string; full_name?: string; valor_prestador?: number };
type ServiceRef = { id: string; name?: string };
type ReportClinicRow = {
  id: string;
  name?: string;
  state_name?: string;
  state_abbr?: string;
  city?: string;
};
type ReportConvenioRow = { id: string; nome_convenio?: string };
type ConvenioServicoRef = {
  convenio_id?: string;
  service_id?: string;
  clinica_id?: string;
  valor_prestador?: number;
  valor_clinica?: number;
};
type AptProductLine = { unit_price?: number; quantity?: number };
type AptRow = {
  id: string;
  patient_id?: string;
  professional_id?: string;
  service_id?: string;
  clinic_id?: string;
  convenio_id?: string;
  appointment_date: string;
  total_price?: number;
  products?: AptProductLine[];
};
type EnrichedAppointmentReport = AptRow & {
  patientName: string;
  professionalName: string;
  serviceName: string;
  clinicName: string;
  convenioName: string | null;
  convenioId?: string;
  productsTotal: number;
  convenioPrice: number;
  clinicValue: number;
  professionalValue: number;
  totalValue: number;
};

export default function AdminRelatorios() {
  const [appointments, setAppointments] = useState<EnrichedAppointmentReport[]>([]);
  const [clinics, setClinics] = useState<ReportClinicRow[]>([]);
  const [convenios, setConvenios] = useState<ReportConvenioRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [filterType, setFilterType] = useState("todos");
  const [selectedEntity, setSelectedEntity] = useState("todos");
  const [searchInvoiceNumber, setSearchInvoiceNumber] = useState("");
  const [selectedApts, setSelectedApts] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadAppointments();
  }, []);

  const loadAppointments = async () => {
    try {
      const data = await Appointment.list("-appointment_date");
      const conveniosData = await ConvenioEmpresa.list();
      const clinicsData = await Clinic.list();
      const convenioServicosData = await ConvenioServico.list();
      
      // Carrega dados relacionados
      const patients = await Patient.list();
      const professionals = await Professional.list();
      const services = await Service.list();
      
      // Mapeia dados
       const enrichedData = (data as AptRow[]).map((apt) => {
         const patient = (patients as PatientRef[]).find((p) => p.id === apt.patient_id);
         const professional = (professionals as ProfessionalRef[]).find((p) => p.id === apt.professional_id);
         const service = (services as ServiceRef[]).find((s) => s.id === apt.service_id);
         const clinic = (clinicsData as ReportClinicRow[]).find((c) => c.id === apt.clinic_id);
         const convenio = (conveniosData as ReportConvenioRow[]).find((c) => c.id === apt.convenio_id);

         const productsTotal = (apt.products || []).reduce(
           (sum, p) => sum + ((p.unit_price ?? 0) * (p.quantity ?? 0)),
           0
         );

         // Calcula valores conforme ConvenioServico
         let convenioPrice = 0;
         let clinicValue = 0;
         let professionalValue = 0;

         if (apt.convenio_id && service) {
           // Buscar ConvenioServico
           const convServico = (convenioServicosData as ConvenioServicoRef[]).find((cs) => 
             cs.convenio_id === apt.convenio_id && 
             cs.service_id === apt.service_id &&
             cs.clinica_id === apt.clinic_id
           );

           if (convServico) {
             // Valores do ConvenioServico
             convenioPrice = convServico.valor_prestador || 0;
             clinicValue = convServico.valor_clinica || 0;

             // Valor prestador (profissional) é o valor fixo do ConvenioServico
             professionalValue = convServico.valor_prestador || 0;
           }
         } else {
           // Se não é convênio, usa o total_price como particular
           convenioPrice = 0;
           clinicValue = apt.total_price || 0;
           professionalValue = professional?.valor_prestador || 0;
         }

         const totalValue = convenioPrice + clinicValue + professionalValue + productsTotal;

         return {
           ...apt,
           patientName: patient?.full_name || "N/A",
           professionalName: professional?.full_name || "N/A",
           serviceName: service?.name || "N/A",
           clinicName: clinic?.name || "N/A",
           convenioName: convenio?.nome_convenio || null,
           convenioId: apt.convenio_id,
           productsTotal,
           convenioPrice,
           clinicValue,
           professionalValue,
           totalValue
         };
       });
      
      setAppointments(enrichedData);
      setClinics(clinicsData as ReportClinicRow[]);
      setConvenios(conveniosData as ReportConvenioRow[]);
    } catch (error: unknown) {
      console.error("Erro ao carregar faturamentos:", error);
    }
    setLoading(false);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL"
    }).format(value || 0);
  };

  const formatNumber = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(value || 0);
  };

  const getFilteredData = () => {
    return appointments.filter((apt) => {
      const aptDate = new Date(apt.appointment_date + 'T00:00:00');
      
      let dateMatch = true;
      if (startDate && endDate) {
        const start = new Date(startDate + 'T00:00:00');
        const end = new Date(endDate + 'T23:59:59');
        dateMatch = aptDate >= start && aptDate <= end;
      } else if (startDate) {
        const start = new Date(startDate + 'T00:00:00');
        dateMatch = aptDate >= start;
      }

      let entityMatch = true;
      if (filterType === "clinica" && selectedEntity !== "todos") {
        entityMatch = apt.clinic_id === selectedEntity;
      } else if (filterType === "convenio" && selectedEntity !== "todos") {
        entityMatch = apt.convenio_id === selectedEntity;
      }

      let invoiceMatch = true;
      if (searchInvoiceNumber) {
        invoiceMatch = apt.id.substring(0, 8).toUpperCase().includes(searchInvoiceNumber.toUpperCase());
      }

      return dateMatch && entityMatch && invoiceMatch;
    });
  };

  const filteredData = getFilteredData();
  const totalRevenue = filteredData.reduce((sum, apt) => sum + apt.totalValue, 0);
  const totalConvenios = filteredData.reduce((sum, apt) => sum + apt.convenioPrice, 0);
  const totalClinica = filteredData.reduce((sum, apt) => sum + apt.clinicValue, 0);
  const totalProfissional = filteredData.reduce((sum, apt) => sum + apt.professionalValue, 0);

  const generatePDF = (aptsToExport: EnrichedAppointmentReport[], fileName: string) => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const marginLeft = 5;
    const marginRight = 5;
    const contentWidth = pageWidth - marginLeft - marginRight;
    let yPosition = 12;
    let recordsOnPage = 0;

    // Title with blue background
    doc.setFillColor(0, 112, 102);
    doc.rect(marginLeft, yPosition - 4, contentWidth, 14, 'F');
    doc.setFontSize(20);
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.text('Relatório Financeiro', pageWidth / 2, yPosition + 2, { align: 'center' });
    yPosition += 14;

    // Period
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    if (startDate && endDate) {
      doc.text(`De ${format(new Date(startDate + 'T00:00:00'), 'dd/MM/yyyy')} até ${format(new Date(endDate + 'T00:00:00'), 'dd/MM/yyyy')}`, pageWidth / 2, yPosition + 2, { align: 'center' });
    }
    yPosition += 8;

    // Definição das colunas sem Data - ajustadas para usar todo o espaço
    const cols = [
      { text: 'Nº Fatura',       x: marginLeft + 2,  maxChars: 10 },
      { text: 'Procedimento',    x: marginLeft + 20, maxChars: 12 },
      { text: 'Convênio',        x: marginLeft + 55, maxChars: 12 },
      { text: 'Prestador',       x: marginLeft + 85, maxChars: 12 },
      { text: 'Cliente',         x: marginLeft + 115, maxChars: 12 },
      { text: 'V. Clínica',      x: marginLeft + 155, maxChars: 12 },
      { text: 'V. Prestador',    x: marginLeft + 190, maxChars: 12 },
      { text: 'Total',           x: marginLeft + 225, maxChars: 12 }
    ];

    const drawHeader = (y: number) => {
      doc.setFillColor(0, 112, 102);
      doc.rect(marginLeft, y, contentWidth, 9, 'F');
      doc.setDrawColor(0, 80, 72);
      doc.line(marginLeft, y, pageWidth - marginRight, y);
      doc.line(marginLeft, y + 9, pageWidth - marginRight, y + 9);
      doc.setFontSize(8);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(255, 255, 255);
      cols.forEach((c) => doc.text(c.text, c.x, y + 6));
    };

    drawHeader(yPosition);
    yPosition += 10;

    // Table data - 10 por página
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(0, 0, 0);
    
    aptsToExport.forEach((apt, idx) => {
      if (recordsOnPage >= 10) {
        doc.addPage();
        yPosition = 12;
        drawHeader(yPosition);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(0, 0, 0);
        yPosition += 10;
        recordsOnPage = 0;
      }

      if (idx % 2 === 0) {
        doc.setFillColor(248, 248, 252);
        doc.rect(marginLeft, yPosition - 0.5, contentWidth, 7, 'F');
      }

      doc.setFontSize(7.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(0, 0, 0);

      const truncate = (text: string | null | undefined, max: number) => (text || 'N/A').length > max ? (text || 'N/A').substring(0, max - 1) + '…' : (text || 'N/A');

      doc.setFont("helvetica", "bold");
      doc.setTextColor(0, 112, 102);
      doc.text(apt.id.substring(0, 8).toUpperCase(), marginLeft + 2, yPosition + 4.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(0, 0, 0);
      doc.text(truncate(apt.serviceName, 12),       marginLeft + 20, yPosition + 4.5);
      doc.text(truncate(apt.convenioName, 12),      marginLeft + 55, yPosition + 4.5);
      doc.text(truncate(apt.professionalName, 12),  marginLeft + 85, yPosition + 4.5);
      doc.text(truncate(apt.patientName, 12),       marginLeft + 115, yPosition + 4.5);
      doc.text(formatNumber(apt.clinicValue),       marginLeft + 155, yPosition + 4.5);
      doc.text(formatNumber(apt.professionalValue), marginLeft + 190, yPosition + 4.5);
      doc.text(formatNumber(apt.totalValue),        marginLeft + 225, yPosition + 4.5);

      // Row separator
      doc.setDrawColor(230, 230, 230);
      doc.line(marginLeft, yPosition + 6.5, pageWidth - marginRight, yPosition + 6.5);

      yPosition += 8;
      recordsOnPage++;
    });

    // Total line
    yPosition += 2;
    doc.setDrawColor(150, 150, 150);
    doc.line(marginLeft, yPosition, pageWidth - marginRight, yPosition);
    yPosition += 5;
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    const totClinica = aptsToExport.reduce((s, a) => s + (a.clinicValue || 0), 0);
    const totProf = aptsToExport.reduce((s, a) => s + (a.professionalValue || 0), 0);
    const totGeral = aptsToExport.reduce((s, a) => s + (a.totalValue || 0), 0);

    doc.text(`Registros: ${aptsToExport.length}`, marginLeft + 2, yPosition);
    doc.text(`Vl. Clínica: R$ ${formatNumber(totClinica)}`, marginLeft + 100, yPosition);
    doc.text(`Vl. Prof: R$ ${formatNumber(totProf)}`, marginLeft + 170, yPosition);
    doc.text(`Total: R$ ${formatNumber(totGeral)}`, marginLeft + 225, yPosition);

    doc.save(`${fileName}_${format(new Date(), 'ddMMyyyy_HHmm')}.pdf`);
  };

  const handleSelectApt = (id: string) => {
    const newSelected = new Set(selectedApts);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedApts(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedApts.size === filteredData.length && filteredData.length > 0) {
      setSelectedApts(new Set());
    } else {
      setSelectedApts(new Set(filteredData.map((apt) => apt.id)));
    }
  };

  const handleExportPDF = () => {
    const aptsToExport = selectedApts.size > 0 
      ? filteredData.filter(apt => selectedApts.has(apt.id))
      : filteredData;

    if (aptsToExport.length === 0) {
      alert('Selecione pelo menos um registro para exportar');
      return;
    }

    let fileName = 'Relatorio_Financeiro';
    if (startDate && endDate) {
      fileName += `_${format(new Date(startDate + 'T00:00:00'), 'ddMMyyyy')}_a_${format(new Date(endDate + 'T00:00:00'), 'ddMMyyyy')}`;
    }
    
    generatePDF(aptsToExport, fileName);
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
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div className="flex-1">
            <h1 className="text-4xl font-bold text-slate-900 mb-2">Relatório Financeiro</h1>
            <p className="text-slate-600">Acompanhe todos os faturamentos da plataforma.</p>
          </div>
          <Button
            onClick={handleExportPDF}
            className="bg-gradient-to-r from-[#007066] to-[#005a52] hover:from-[#005a52] hover:to-[#004a44] shadow-lg"
          >
            <FileDown className="w-5 h-5 mr-2" />
            Exportar PDF
          </Button>
        </div>

        {/* Search Invoice Number */}
        <Card className="shadow-lg mb-6 bg-gradient-to-r from-emerald-50 to-slate-50 border-emerald-200">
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



        {/* Filtros */}
        <Card className="shadow-lg mb-8 border-0 bg-gradient-to-r from-blue-50 to-slate-50">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Data Início</label>
                <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Data Fim</label>
                <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Filtrar por</label>
                <select 
                  value={filterType} 
                  onChange={(e) => {
                    setFilterType(e.target.value);
                    setSelectedEntity("todos");
                  }}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg bg-white text-slate-900 font-medium"
                >
                  <option value="todos">Todos</option>
                  <option value="clinica">Clínica</option>
                  <option value="convenio">Convênio</option>
                </select>
              </div>
              {filterType === "clinica" && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Clínica</label>
                  <select 
                    value={selectedEntity} 
                    onChange={(e) => setSelectedEntity(e.target.value)}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg bg-white text-slate-900 font-medium"
                  >
                    <option value="todos">Todas as Clínicas</option>
                    {clinics.map((clinic) => (
                      <option key={clinic.id} value={clinic.id}>{clinic.name}</option>
                    ))}
                  </select>
                </div>
              )}
              {filterType === "convenio" && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Convênio</label>
                  <select 
                    value={selectedEntity} 
                    onChange={(e) => setSelectedEntity(e.target.value)}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg bg-white text-slate-900 font-medium"
                  >
                    <option value="todos">Todos os Convênios</option>
                    {convenios.map((conv) => (
                      <option key={conv.id} value={conv.id}>{conv.nome_convenio}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="shadow-lg border-0 bg-gradient-to-br from-blue-600 to-blue-700">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
                  <DollarSign className="w-7 h-7 text-white" />
                </div>
                <div>
                  <p className="text-white/80 text-sm">Total Receita</p>
                  <p className="text-2xl font-bold text-white">{formatCurrency(totalRevenue)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-0 bg-gradient-to-br from-orange-600 to-orange-700">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
                  <Calendar className="w-7 h-7 text-white" />
                </div>
                <div>
                  <p className="text-white/80 text-sm">Total Convênios</p>
                  <p className="text-2xl font-bold text-white">{formatCurrency(totalConvenios)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-0 bg-gradient-to-br from-teal-600 to-teal-700">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-7 h-7 text-white" />
                </div>
                <div>
                  <p className="text-white/80 text-sm">Total Clínica</p>
                  <p className="text-2xl font-bold text-white">{formatCurrency(totalClinica)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-lg border-0 bg-gradient-to-br from-green-600 to-green-700">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
                  <DollarSign className="w-7 h-7 text-white" />
                </div>
                <div>
                  <p className="text-white/80 text-sm">Total Profissionais</p>
                  <p className="text-2xl font-bold text-white">{formatCurrency(totalProfissional)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Clínicas por Estado e por Cidade */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Por Estado */}
          <Card className="shadow-lg">
            <CardHeader className="bg-gradient-to-r from-teal-700 to-teal-600 rounded-t-lg">
              <CardTitle className="flex items-center gap-2 text-white text-lg">
                <MapPin className="w-5 h-5" />
                Clínicas por Estado
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="font-semibold text-slate-700">Estado</TableHead>
                    <TableHead className="font-semibold text-slate-700 text-right">Qtd. Clínicas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Object.entries(
                    clinics.reduce((acc: Record<string, number>, c: ReportClinicRow) => {
                      const state = c.state_name || c.state_abbr || "Não informado";
                      acc[state] = (acc[state] || 0) + 1;
                      return acc;
                    }, {})
                  ).sort((a, b) => Number(b[1]) - Number(a[1])).map(([state, count], idx) => (
                    <TableRow key={state} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                      <TableCell className="font-medium text-slate-800">{state}</TableCell>
                      <TableCell className="text-right">
                        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-teal-100 text-teal-700 font-bold text-sm">{count}</span>
                      </TableCell>
                    </TableRow>
                  ))}
                  {clinics.length === 0 && (
                    <TableRow><TableCell colSpan={2} className="text-center text-slate-500 py-6">Nenhuma clínica cadastrada.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Por Cidade */}
          <Card className="shadow-lg">
            <CardHeader className="bg-gradient-to-r from-blue-700 to-blue-600 rounded-t-lg">
              <CardTitle className="flex items-center gap-2 text-white text-lg">
                <Building2 className="w-5 h-5" />
                Clínicas por Cidade
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="font-semibold text-slate-700">Cidade</TableHead>
                    <TableHead className="font-semibold text-slate-700">Estado</TableHead>
                    <TableHead className="font-semibold text-slate-700 text-right">Qtd. Clínicas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Object.entries(
                    clinics.reduce((acc: Record<string, number>, c: ReportClinicRow) => {
                      const city = c.city || "Não informado";
                      const state = c.state_abbr || "";
                      const key = `${city}||${state}`;
                      acc[key] = (acc[key] || 0) + 1;
                      return acc;
                    }, {})
                  ).sort((a, b) => Number(b[1]) - Number(a[1])).map(([key, count], idx) => {
                    const [city, state] = key.split("||");
                    return (
                      <TableRow key={key} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                        <TableCell className="font-medium text-slate-800">{city}</TableCell>
                        <TableCell className="text-slate-500 text-sm">{state}</TableCell>
                        <TableCell className="text-right">
                          <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold text-sm">{count}</span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {clinics.length === 0 && (
                    <TableRow><TableCell colSpan={3} className="text-center text-slate-500 py-6">Nenhuma clínica cadastrada.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        {/* Tabela de Faturamentos */}
         <Card className="shadow-lg">
           <div className="overflow-x-auto">
             <Table>
               <TableHeader>
                 <TableRow className="bg-gradient-to-r from-teal-700 to-teal-600">
                   <TableHead className="text-white font-semibold w-12 px-4 py-4">
                     <input 
                       type="checkbox"
                       checked={selectedApts.size === filteredData.length && filteredData.length > 0}
                       onChange={handleSelectAll}
                       className="w-4 h-4 cursor-pointer"
                     />
                   </TableHead>
                   <TableHead className="text-white font-semibold px-6 py-4">Nº Fatura</TableHead>
                   <TableHead className="text-white font-semibold px-6 py-4">Procedimento</TableHead>
                   <TableHead className="text-white font-semibold px-6 py-4">Convênio</TableHead>
                   <TableHead className="text-white font-semibold px-6 py-4">Prestador</TableHead>
                   <TableHead className="text-white font-semibold px-6 py-4">Cliente</TableHead>
                   <TableHead className="text-white font-semibold text-right px-6 py-4">V. Clínica</TableHead>
                   <TableHead className="text-white font-semibold text-right px-6 py-4">V. Prestador</TableHead>
                   <TableHead className="text-white font-semibold text-right px-6 py-4">Total</TableHead>
                 </TableRow>
               </TableHeader>
               <TableBody>
                 {filteredData.length > 0 ? filteredData.map((apt, idx: number) => (
                   <TableRow key={apt.id} className={idx % 2 === 0 ? "bg-white" : "bg-slate-50"}>
                     <TableCell className="w-12 px-4 py-4">
                       <input 
                         type="checkbox"
                         checked={selectedApts.has(apt.id)}
                         onChange={() => handleSelectApt(apt.id)}
                         className="w-4 h-4 cursor-pointer"
                       />
                     </TableCell>
                     <TableCell className="font-bold text-sm text-teal-700 px-6 py-4">#{apt.id.substring(0, 8).toUpperCase()}</TableCell>
                     <TableCell className="text-sm px-6 py-4 max-w-xs truncate" title={apt.serviceName}>{apt.serviceName?.length > 15 ? apt.serviceName.substring(0, 12) + '...' : apt.serviceName}</TableCell>
                     <TableCell className="text-sm px-6 py-4 max-w-xs truncate" title={apt.convenioName ?? undefined}>{apt.convenioName ? (apt.convenioName.length > 15 ? apt.convenioName.substring(0, 12) + '...' : apt.convenioName) : '-'}</TableCell>
                     <TableCell className="text-sm px-6 py-4 max-w-xs truncate" title={apt.professionalName}>{apt.professionalName?.length > 15 ? apt.professionalName.substring(0, 12) + '...' : apt.professionalName}</TableCell>
                     <TableCell className="font-medium text-sm px-6 py-4 max-w-xs truncate" title={apt.patientName}>{apt.patientName?.length > 15 ? apt.patientName.substring(0, 12) + '...' : apt.patientName}</TableCell>
                     <TableCell className="text-right text-sm px-6 py-4">{formatCurrency(apt.clinicValue)}</TableCell>
                     <TableCell className="text-right text-sm px-6 py-4">{formatCurrency(apt.professionalValue)}</TableCell>
                     <TableCell className="text-right font-bold text-sm text-teal-700 px-6 py-4">{formatCurrency(apt.totalValue)}</TableCell>
                   </TableRow>
                 )) : (
                   <TableRow>
                     <TableCell colSpan={9} className="text-center h-24 text-slate-500">Nenhum registro encontrado.</TableCell>
                   </TableRow>
                 )}
                 {filteredData.length > 0 && (
                   <TableRow className="bg-teal-700 font-bold text-white">
                     <TableCell className="px-4 py-4">{selectedApts.size > 0 ? `(${selectedApts.size})` : ''}</TableCell>
                     <TableCell colSpan={4} className="text-white font-bold px-6 py-4">Total ({filteredData.length} registros)</TableCell>
                     <TableCell className="text-right text-white px-6 py-4">{formatCurrency(totalClinica)}</TableCell>
                     <TableCell className="text-right text-white px-6 py-4">{formatCurrency(totalProfissional)}</TableCell>
                     <TableCell className="text-right text-white px-6 py-4">{formatCurrency(totalRevenue)}</TableCell>
                   </TableRow>
                 )}
               </TableBody>
             </Table>
           </div>
         </Card>
      </div>
    </div>
  );
}