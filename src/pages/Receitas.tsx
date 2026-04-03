import { useState, useEffect } from "react";
import { Receita } from "@/entities/Receita";
import { Patient } from "@/entities/Patient";
import { Professional } from "@/entities/Professional";
import { Clinic } from "@/entities/Clinic";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  FileText, 
  Plus, 
  Filter,
  Download,
  Edit,
  Signature,
  Eye
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

import ReceitaForm, {
  type MedicationRow,
  type ReceitaFormState,
} from "../components/clinic/ReceitaForm";
import ReceitaViewer, { type ReceitaViewRecord } from "../components/clinic/ReceitaViewer";
import TablePagination from "../components/ui/TablePagination";

type ClinicUser = { clinic_id?: string };

type ClinicRow = {
  name?: string;
  phone?: string;
  email?: string;
  address?: { street?: string; number?: string; city?: string; state?: string };
};

type PatientRow = { id: string; full_name?: string };
type ProfessionalRow = {
  id: string;
  full_name?: string;
  crm?: string;
  clinic_ids?: string[];
  user_category?: string;
  signature_url?: string;
};

type ReceitaEnriched = ReceitaViewRecord & {
  id: string;
  patient_id?: string;
  professional_id?: string;
  prescription_date: string;
  medications?: MedicationRow[];
  status?: string;
  patientName: string;
  professionalName: string;
  professionalCrm: string;
};

type FilterState = {
  patientId: string;
  professionalId: string;
  status: string;
  startDate: string;
  endDate: string;
};

export default function ReceitasPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [receitas, setReceitas] = useState<ReceitaEnriched[]>([]);
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalRow[]>([]);
  const [clinic, setClinic] = useState<ClinicRow | null>(null);
  const [user, setUser] = useState<ClinicUser | null>(null);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editingReceita, setEditingReceita] = useState<ReceitaEnriched | null>(null);
  const [showViewer, setShowViewer] = useState(false);
  const [viewingReceita, setViewingReceita] = useState<ReceitaEnriched | null>(null);

  const [showSignatureDialog, setShowSignatureDialog] = useState(false);
  const [signingReceita, setSigningReceita] = useState<ReceitaEnriched | null>(null);
  const [signatureText, setSignatureText] = useState("");
  const [isSigning, setIsSigning] = useState(false);
  const [professional, setProfessional] = useState<ProfessionalRow | null>(null);

  const [filters, setFilters] = useState<FilterState>({
    patientId: "all",
    professionalId: "all",
    status: "all",
    startDate: "",
    endDate: "",
  });

  useEffect(() => {
    loadData();
    loadProfessional();
  }, []);

  const loadProfessional = async () => {
    try {
      const professionals = await Professional.filter({}, "-updated_date", 1);
      if (professionals.length > 0) {
        setProfessional(professionals[0] as ProfessionalRow);
      }
    } catch (error: unknown) {
      console.error("Erro ao carregar profissional:", error);
    }
  };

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
        const [receitasData, patientsData, professionalsData, clinicData] = await Promise.all([
          Receita.filter({ clinic_id: cid }, "-created_date"),
          Patient.filter({ clinic_id: cid }),
          Professional.list(),
          Clinic.filter({ id: cid }),
        ]);

        const profs = professionalsData as ProfessionalRow[];
        const pats = patientsData as PatientRow[];

        const filteredProfessionals = profs.filter(
          (prof) =>
            prof.clinic_ids?.includes(cid) && prof.user_category !== "profissional_recepcao"
        );

        const enrichedReceitas: ReceitaEnriched[] = (receitasData as ReceitaEnriched[]).map(
          (receita) => {
            const patient = pats.find((p) => p.id === receita.patient_id);
            const prof = profs.find((p) => p.id === receita.professional_id);

            return {
              ...receita,
              prescription_date: receita.prescription_date ?? "",
              patientName: patient?.full_name || "Paciente não encontrado",
              professionalName: prof?.full_name || "Profissional não encontrado",
              professionalCrm: prof?.crm || "",
            };
          }
        );

        setReceitas(enrichedReceitas);
        setPatients(pats);
        setProfessionals(filteredProfessionals);
        setClinic((clinicData as ClinicRow[])[0] ?? null);
      }
    } catch (error: unknown) {
      console.error("Erro ao carregar receitas:", error);
    }
    setLoading(false);
  };

  const handleSaveReceita = async (receitaData: ReceitaFormState & { medications: MedicationRow[] }) => {
    try {
      const clinicId = user?.clinic_id;
      if (!clinicId) return;

      const dataWithClinic = {
        ...receitaData,
        clinic_id: clinicId,
      };

      if (editingReceita) {
        await Receita.update(editingReceita.id, dataWithClinic);
      } else {
        await Receita.create(dataWithClinic);
      }

      setShowForm(false);
      setEditingReceita(null);
      loadData();
    } catch (error: unknown) {
      console.error("Erro ao salvar receita:", error);
    }
  };

  const handleEditReceita = (receita: ReceitaEnriched) => {
    setEditingReceita(receita);
    setShowForm(true);
  };

  const handleViewReceita = (receita: ReceitaEnriched) => {
    setViewingReceita(receita);
    setShowViewer(true);
  };

  const handleOpenSignatureDialog = (receita: ReceitaEnriched) => {
    setSignatureText(`${receita.professionalName} - CRM ${receita.professionalCrm}`);
    setSigningReceita(receita);
    setShowSignatureDialog(true);
  };

  const handleConfirmSignature = async () => {
    if (!signatureText.trim()) {
      alert("A assinatura não pode estar em branco.");
      return;
    }
    if (!signingReceita?.id) return;

    setIsSigning(true);
    try {
      const signedReceita = {
        status: "assinada",
        is_signed: true,
        signature_data: signatureText,
        signed_at: new Date().toISOString()
      };

      await Receita.update(signingReceita.id, signedReceita);

      // Atualiza o viewingReceita com os dados assinados para exibir o botão de download
      const updatedReceita = { ...signingReceita, ...signedReceita };
      setViewingReceita(updatedReceita);

      setShowSignatureDialog(false);
      setSigningReceita(null);
      setSignatureText("");
      loadData();
    } catch (error: unknown) {
      console.error("Erro ao assinar receita:", error);
      alert("Ocorreu um erro ao assinar a receita.");
    } finally {
      setIsSigning(false);
    }
  };

  const handlePrintReceita = (receita: ReceitaEnriched) => {
    const generatePrintContent = () => {
      const escapeHtml = (unsafe: unknown) => {
        if (typeof unsafe !== "string") return String(unsafe ?? "");
        return unsafe
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#039;");
      };

      const clinicName = escapeHtml(clinic?.name || 'Clínica Médica');
      const clinicPhone = escapeHtml(clinic?.phone || '');
      const clinicEmail = escapeHtml(clinic?.email || '');
      const clinicAddressStreet = escapeHtml(clinic?.address?.street || '');
      const clinicAddressNumber = escapeHtml(clinic?.address?.number || '');
      const clinicAddressCity = escapeHtml(clinic?.address?.city || '');
      const clinicAddressState = escapeHtml(clinic?.address?.state || '');

      const patientName = escapeHtml(receita.patientName);
      const prescriptionDate = format(
        new Date(`${receita.prescription_date}T00:00:00`),
        "dd/MM/yyyy",
        { locale: ptBR }
      );
      const diagnosis = receita.diagnosis ? `<p><strong>Diagnóstico:</strong> ${escapeHtml(receita.diagnosis)}</p>` : '';

      const professionalName = escapeHtml(receita.professionalName);
      const professionalCrm = escapeHtml(receita.professionalCrm);
      const signedAt = receita.is_signed && receita.signed_at ? format(new Date(receita.signed_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR }) : '';
      const signatureData = receita.is_signed ? `<p style="font-size: 18px; font-weight: bold; text-align: center;">${escapeHtml(receita.signature_data)}</p>` : '';
      const generalInstructions = receita.general_instructions ? escapeHtml(receita.general_instructions).replace(/\n/g, '<br>') : '';
      const currentDate = format(new Date(), "dd/MM/yyyy", { locale: ptBR });

      return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Receita Médica - ${patientName}</title>
  <style>
    body { 
      font-family: Arial, sans-serif; 
      margin: 0; 
      padding: 20px; 
      line-height: 1.6; 
      color: #333;
    }
    .header { 
      text-align: center; 
      border-bottom: 2px solid #333; 
      padding-bottom: 20px; 
      margin-bottom: 30px; 
    }
    .clinic-name { 
      font-size: 28px; 
      font-weight: bold; 
      color: #2563eb; 
      margin-bottom: 5px;
    }
    .clinic-info { 
      font-size: 14px; 
      color: #666; 
      margin-top: 5px; 
    }
    .patient-info { 
      background: #f8fafc; 
      padding: 20px; 
      border-radius: 8px; 
      margin-bottom: 30px; 
      border: 1px solid #e2e8f0;
    }
    .patient-info h3 {
      margin-top: 0;
      color: #1e40af;
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 10px;
    }
    .medications { 
      margin-bottom: 30px; 
    }
    .medications h3 {
      color: #1e40af;
      border-bottom: 2px solid #3b82f6;
      padding-bottom: 10px;
    }
    .medication { 
      border: 1px solid #e2e8f0; 
      margin-bottom: 15px; 
      padding: 20px; 
      border-radius: 8px; 
      background: #fafafa;
    }
    .medication-name { 
      font-weight: bold; 
      font-size: 18px; 
      color: #1e40af; 
      margin-bottom: 10px;
    }
    .medication-details p {
      margin: 5px 0;
      padding-left: 10px;
    }
    .general-instructions {
      background: #f0f9ff;
      padding: 20px;
      border-radius: 8px;
      border-left: 4px solid #3b82f6;
      margin-bottom: 30px;
    }
    .general-instructions h3 {
      margin-top: 0;
      color: #1e40af;
    }
    .signature-area { 
      margin-top: 50px; 
      text-align: center; 
      page-break-inside: avoid;
    }
    .signature-line { 
      border-bottom: 2px solid #333; 
      width: 300px; 
      margin: 30px auto 15px auto; 
      display: block;
    }
    .signature-info {
      text-align: center;
      margin-top: 15px;
      font-weight: bold;
    }
    .date { 
      text-align: right; 
      margin-top: 30px; 
      font-weight: bold;
    }
    
    @media print {
      @page {
        size: A4;
        margin: 1cm;
      }
      body { 
        margin: 0; 
        padding: 0;
        font-size: 10pt;
        line-height: 1.3;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .header {
        padding-bottom: 10px;
        margin-bottom: 20px;
      }
      .clinic-name {
        font-size: 22pt;
      }
      .clinic-info {
        font-size: 9pt;
      }
      .patient-info, .medications, .general-instructions {
        margin-bottom: 15px;
        padding: 12px;
        background: #fff !important;
      }
      h3 {
        font-size: 13pt;
        padding-bottom: 6px;
      }
      .medication {
        padding: 8px 12px;
        margin-bottom: 8px;
        page-break-inside: avoid;
      }
      .medication-name {
        font-size: 11pt;
        margin-bottom: 4px;
      }
      .medication-details p {
        margin: 2px 0;
      }
      .general-instructions {
        border: 1px solid #ccc;
      }
      .signature-area {
        margin-top: 30px;
        text-align: center;
      }
      .signature-line {
        width: 250px;
        margin: 20px auto 10px auto;
      }
      .date {
        margin-top: 20px;
      }
      .signature-info p, .signature-area p {
          margin: 2px 0;
      }
      .signature-area p small {
          font-size: 8pt;
      }
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="clinic-name">${clinicName}</div>
    <div class="clinic-info">
      ${clinicPhone ? `Tel: ${clinicPhone}` : ''} ${clinicEmail ? `| Email: ${clinicEmail}` : ''}
      ${clinicAddressStreet && clinicAddressNumber && clinicAddressCity ? `<br>${clinicAddressStreet}, ${clinicAddressNumber} - ${clinicAddressCity}${clinicAddressState ? `, ${clinicAddressState}` : ''}` : ''}
    </div>
  </div>

  <div class="patient-info">
    <h3>📋 Dados do Paciente</h3>
    <p><strong>Nome:</strong> ${patientName}</p>
    <p><strong>Data da Prescrição:</strong> ${prescriptionDate}</p>
    ${diagnosis}
  </div>

  <div class="medications">
    <h3>💊 Medicamentos Prescritos</h3>
    ${(receita.medications ?? []).length > 0 ? (receita.medications ?? []).map((med, index) => `
      <div class="medication">
        <div class="medication-name">${index + 1}. ${escapeHtml(med.name)}</div>
        <div class="medication-details">
          ${med.dosage ? `<p><strong>Dosagem:</strong> ${escapeHtml(med.dosage)}</p>` : ''}
          ${med.frequency ? `<p><strong>Frequência:</strong> ${escapeHtml(med.frequency)}</p>` : ''}
          ${med.duration ? `<p><strong>Duração:</strong> ${escapeHtml(med.duration)}</p>` : ''}
          ${med.instructions ? `<p><strong>Instruções:</strong> ${escapeHtml(med.instructions)}</p>` : ''}
        </div>
      </div>
    `).join('') : '<p style="text-align: center; color: #666;">Nenhum medicamento prescrito</p>'}
  </div>

  ${receita.general_instructions ? `
    <div class="general-instructions">
      <h3>📝 Orientações Gerais</h3>
      <p>${generalInstructions}</p>
    </div>
  ` : ''}

  <div class="signature-area">
    ${receita.is_signed ? `
      <p><strong>✅ Assinado digitalmente por:</strong></p>
      ${signatureData}
      <p><small>Assinado em: ${signedAt}</small></p>
    ` : `
      <div class="signature-line"></div>
      <div class="signature-info">
        <p>${professionalName}</p>
        <p>CRM ${professionalCrm}</p>
      </div>
    `}
  </div>

  <div class="date">
    <p>${currentDate}</p>
  </div>

  <script>
    // Auto-focus on print when the page loads
    window.onload = function() {
      setTimeout(function() {
        window.print();
        window.close(); // Close the print window after printing
      }, 500);
    }
  </script>
</body>
</html>
      `;
    };

    // Open a new window with the prescription content
    const printContent = generatePrintContent();
    const printWindow = window.open('', '_blank', 'width=800,height=900,scrollbars=yes');
    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();
    } else {
      alert("Pop-ups bloqueados! Por favor, permita pop-ups para imprimir a receita.");
    }
  };

  const getStatusColor = (status: string | undefined) => {
    switch (status) {
      case "assinada": return "bg-green-100 text-green-800 border-green-200";
      case "rascunho": return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "cancelada": return "bg-red-100 text-red-800 border-red-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const filteredReceitas = receitas.filter((receita) => {
    if (filters.patientId !== "all" && receita.patient_id !== filters.patientId) return false;
    if (filters.professionalId !== "all" && receita.professional_id !== filters.professionalId)
      return false;
    if (filters.status !== "all" && receita.status !== filters.status) return false;
    const pd = receita.prescription_date ?? "";
    if (filters.startDate && pd < filters.startDate) return false;
    if (filters.endDate && pd > filters.endDate) return false;
    return true;
  });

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
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">
              Receitas Médicas
            </h1>
            <p className="text-slate-600">
              Crie e gerencie receitas médicas digitais
            </p>
          </div>
          <Button
            onClick={() => {
              setEditingReceita(null);
              setShowForm(true);
            }}
            className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg"
          >
            <Plus className="w-5 h-5 mr-2" />
            Nova Receita
          </Button>
        </div>

        {/* Filtros */}
        <Card className="mb-8 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="w-5 h-5" />
              Filtros
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div>
              <Label>Paciente</Label>
              <Select value={filters.patientId} onValueChange={(value) => setFilters(prev => ({ ...prev, patientId: value }))}>
                <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os pacientes</SelectItem>
                  {patients.map(patient => (
                    <SelectItem key={patient.id} value={patient.id}>{patient.full_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Profissional</Label>
              <Select value={filters.professionalId} onValueChange={(value) => setFilters(prev => ({ ...prev, professionalId: value }))}>
                <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {professionals.map(prof => (
                    <SelectItem key={prof.id} value={prof.id}>{prof.full_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={filters.status} onValueChange={(value) => setFilters(prev => ({ ...prev, status: value }))}>
                <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="rascunho">Rascunho</SelectItem>
                  <SelectItem value="assinada">Assinada</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Data Início</Label>
              <Input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
              />
            </div>
            <div>
              <Label>Data Fim</Label>
              <Input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
              />
            </div>
          </CardContent>
        </Card>

        {/* Tabela de Receitas */}
        <Card className="shadow-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Paciente</TableHead>
                <TableHead>Médico</TableHead>
                <TableHead>Data</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Medicamentos</TableHead>
                <TableHead className="text-center">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredReceitas.length > 0 ? filteredReceitas.slice((currentPage - 1) * pageSize, currentPage * pageSize).map(receita => (
                <TableRow key={receita.id}>
                  <TableCell className="font-medium">{receita.patientName}</TableCell>
                  <TableCell>{receita.professionalName}</TableCell>
                  <TableCell>
                    {format(new Date(`${receita.prescription_date}T00:00:00`), "dd/MM/yyyy", {
                      locale: ptBR,
                    })}
                  </TableCell>
                  <TableCell>
                    <Badge className={getStatusColor(receita.status)}>
                      {receita.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {receita.medications?.length || 0} item(s)
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewReceita(receita)}
                        className="text-blue-600 hover:text-blue-700"
                        title="Visualizar"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      {receita.status === "rascunho" && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditReceita(receita)}
                            className="text-orange-600 hover:text-orange-700"
                            title="Editar"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenSignatureDialog(receita)}
                            className="text-purple-600 hover:text-purple-700"
                            title="Assinar"
                          >
                            <Signature className="w-4 h-4" />
                          </Button>
                        </>
                      )}
                      {receita.status === "assinada" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handlePrintReceita(receita)}
                          className="text-green-600 hover:text-green-700"
                          title="Imprimir Receita"
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              )) : (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    <FileText className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-500">Nenhuma receita encontrada</p>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <TablePagination total={filteredReceitas.length} pageSize={pageSize} currentPage={currentPage} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />
        </Card>

        {/* Form Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingReceita ? "Editar Receita" : "Nova Receita"}
              </DialogTitle>
            </DialogHeader>
            <ReceitaForm
              receita={editingReceita ?? undefined}
              patients={patients}
              professionals={professionals}
              onSave={handleSaveReceita}
              onCancel={() => {
                setShowForm(false);
                setEditingReceita(null);
              }}
            />
          </DialogContent>
        </Dialog>

        {/* Viewer Dialog */}
        <Dialog open={showViewer} onOpenChange={setShowViewer}>
          <DialogContent className="max-w-4xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle>Visualizar Receita</DialogTitle>
            </DialogHeader>
            {viewingReceita && (
              <ReceitaViewer
                receita={viewingReceita as ReceitaViewRecord}
                clinic={clinic}
                professional={professional ?? undefined}
                onClose={() => setShowViewer(false)}
                onUpdate={loadData}
                onEdit={(r) => handleEditReceita(r as ReceitaEnriched)}
                onSign={(r) => handleOpenSignatureDialog(r as ReceitaEnriched)}
                onCancelReceita={() => {
                  setShowViewer(false);
                  loadData();
                }}
              />
            )}
          </DialogContent>
        </Dialog>

        {/* Signature Dialog */}
        <Dialog open={showSignatureDialog} onOpenChange={setShowSignatureDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Assinar Receita Digitalmente</DialogTitle>
              <DialogDescription>
                Digite sua assinatura digital. Isso irá finalizar a receita e não poderá ser desfeito.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4 space-y-2">
              <Label htmlFor="signature">Assinatura Digital</Label>
              <Input
                id="signature"
                value={signatureText}
                onChange={(e) => setSignatureText(e.target.value)}
                placeholder="Ex: Dr. João Silva - CRM 12345/SP"
              />
              <p className="text-xs text-slate-500">
                Paciente: {signingReceita?.patientName}
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowSignatureDialog(false)}>
                Cancelar
              </Button>
              <Button onClick={handleConfirmSignature} disabled={isSigning}>
                {isSigning ? "Assinando..." : "Confirmar e Assinar"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}