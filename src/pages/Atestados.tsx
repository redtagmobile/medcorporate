import { useState, useEffect } from "react";
import { Atestado } from "@/entities/Atestado";
import { Patient } from "@/entities/Patient";
import { Professional } from "@/entities/Professional";
import { Clinic } from "@/entities/Clinic";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Filter, Eye, ClipboardCheck } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

import AtestadoViewer from "../components/clinic/AtestadoViewer";
import EditReasonDialog from "../components/clinic/EditReasonDialog";
import TablePagination from "../components/ui/TablePagination";

type ClinicUser = { full_name?: string; email?: string };
type ClinicRow = { id: string; name?: string };
type PatientRow = { id: string; full_name?: string };
type ProfessionalRow = { id: string; full_name?: string };
type AtestadoRow = {
  id: string;
  patient_id?: string;
  professional_id?: string;
  issue_date?: string;
  status?: string;
  attest_type?: string;
  edit_history?: unknown[];
  patientName?: string;
  professionalName?: string;
  professionalCrm?: string;
};

export default function AtestadosPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [atestados, setAtestados] = useState<AtestadoRow[]>([]);
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalRow[]>([]);
  const [clinic, setClinic] = useState<ClinicRow | null>(null);
  const [user, setUser] = useState<ClinicUser | null>(null);
  const [loading, setLoading] = useState(true);

  const [showViewer, setShowViewer] = useState(false);
  const [viewingAtestado, setViewingAtestado] = useState<AtestadoRow | null>(null);

  const [showEditReasonDialog, setShowEditReasonDialog] = useState(false);
  const [pendingEdit, setPendingEdit] = useState<{
    atestado: AtestadoRow;
    data: Record<string, unknown>;
  } | null>(null);

  const [filters, setFilters] = useState({
    patientId: "all",
    professionalId: "all",
    status: "all",
    type: "all",
    startDate: "",
    endDate: ""
  });

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      let sessionUser: (ClinicUser & { clinic_id?: string }) | null = null;
      try {
        const raw = sessionStorage.getItem("clinic_user");
        if (raw) sessionUser = JSON.parse(raw) as ClinicUser & { clinic_id?: string };
      } catch {
        sessionUser = null;
      }
      setUser(sessionUser);
      if (sessionUser?.clinic_id) {
        const cid = sessionUser.clinic_id;
        const [atestadosData, patientsData, professionalsData, clinicData] = await Promise.all([
          Atestado.filter({ clinic_id: cid }, "-created_date"),
          Patient.filter({ clinic_id: cid }),
          Professional.filter({ clinic_id: cid }),
          Clinic.filter({ id: cid }),
        ]);
        const patientsTyped = patientsData as PatientRow[];
        const profsTyped = professionalsData as (ProfessionalRow & { crm?: string })[];
        const enrichedAtestados: AtestadoRow[] = (atestadosData as AtestadoRow[]).map((atestado) => {
          const patient = patientsTyped.find((p) => p.id === atestado.patient_id);
          const professional = profsTyped.find((p) => p.id === atestado.professional_id);
          return {
            ...atestado,
            patientName: patient?.full_name || "Paciente não encontrado",
            professionalName: professional?.full_name || "Profissional não encontrado",
            professionalCrm: professional?.crm || "",
          };
        });
        setAtestados(enrichedAtestados);
        setPatients(patientsTyped);
        setProfessionals(profsTyped);
        setClinic((clinicData as ClinicRow[])[0] ?? null);
      }
    } catch (error) {
      console.error("Erro ao carregar atestados:", error);
    }
    setLoading(false);
  };

  // Clinic can only EDIT (no create), and must provide reason
  const handleClinicEditRequest = (
    atestado: AtestadoRow | Record<string, unknown>,
    updatedData: Record<string, unknown>
  ) => {
    setPendingEdit({ atestado: atestado as AtestadoRow, data: updatedData });
    setShowEditReasonDialog(true);
  };

  const handleEditReasonConfirm = async (reason: string) => {
    setShowEditReasonDialog(false);
    if (!pendingEdit) return;
    const { atestado, data } = pendingEdit;
    const existingHistory = (Array.isArray(atestado.edit_history) ? atestado.edit_history : []) as unknown[];
    const dataWithHistory = {
      ...data,
      edit_history: [
        ...existingHistory,
        {
          edited_by: user?.full_name || user?.email || "Clínica",
          edited_by_type: "clinica",
          edited_at: new Date().toISOString(),
          reason,
          fields_changed: "Atestado editado pela clínica",
        },
      ],
    };
    await Atestado.update(atestado.id, dataWithHistory as Record<string, unknown>);
    setPendingEdit(null);
    setShowViewer(false);
    loadData();
  };

  const getStatusColor = (status: string | undefined) => {
    switch (status) {
      case "assinado": return "bg-green-100 text-green-800 border-green-200";
      case "rascunho": return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "cancelado": return "bg-red-100 text-red-800 border-red-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getTypeColor = (type: string | undefined) => {
    switch (type) {
      case "comparecimento": return "bg-blue-100 text-blue-800 border-blue-200";
      case "afastamento": return "bg-orange-100 text-orange-800 border-orange-200";
      case "acompanhamento": return "bg-purple-100 text-purple-800 border-purple-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getTypeName = (type: string | undefined) => {
    const names: Record<string, string> = {
      comparecimento: "Comparecimento",
      afastamento: "Afastamento",
      acompanhamento: "Acompanhamento",
    };
    return (type && names[type]) || type || "—";
  };

  const filteredAtestados = atestados.filter(atestado => {
    if (filters.patientId !== "all" && atestado.patient_id !== filters.patientId) return false;
    if (filters.professionalId !== "all" && atestado.professional_id !== filters.professionalId) return false;
    if (filters.status !== "all" && atestado.status !== filters.status) return false;
    if (filters.type !== "all" && atestado.attest_type !== filters.type) return false;
    if (filters.startDate && atestado.issue_date && atestado.issue_date < filters.startDate) return false;
    if (filters.endDate && atestado.issue_date && atestado.issue_date > filters.endDate) return false;
    return true;
  });

  if (loading) {
    return <div className="p-8 flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div></div>;
  }

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">Atestados Médicos</h1>
            <p className="text-slate-600">Visualize e gerencie os atestados emitidos pelos profissionais</p>
          </div>
        </div>

        {/* Filtros */}
        <Card className="mb-8 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Filter className="w-5 h-5" />Filtros</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-6 gap-4">
            <div>
              <Label>Paciente</Label>
              <Select value={filters.patientId} onValueChange={(v) => setFilters(p => ({ ...p, patientId: v }))}>
                <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os pacientes</SelectItem>
                  {patients.map(p => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Profissional</Label>
              <Select value={filters.professionalId} onValueChange={(v) => setFilters(p => ({ ...p, professionalId: v }))}>
                <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {professionals.map(p => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={filters.status} onValueChange={(v) => setFilters(p => ({ ...p, status: v }))}>
                <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="rascunho">Rascunho</SelectItem>
                  <SelectItem value="assinado">Assinado</SelectItem>
                  <SelectItem value="cancelado">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Tipo</Label>
              <Select value={filters.type} onValueChange={(v) => setFilters(p => ({ ...p, type: v }))}>
                <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os tipos</SelectItem>
                  <SelectItem value="comparecimento">Comparecimento</SelectItem>
                  <SelectItem value="afastamento">Afastamento</SelectItem>
                  <SelectItem value="acompanhamento">Acompanhamento</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Data Início</Label>
              <Input type="date" value={filters.startDate} onChange={(e) => setFilters(p => ({ ...p, startDate: e.target.value }))} />
            </div>
            <div>
              <Label>Data Fim</Label>
              <Input type="date" value={filters.endDate} onChange={(e) => setFilters(p => ({ ...p, endDate: e.target.value }))} />
            </div>
          </CardContent>
        </Card>

        {/* Tabela */}
        <Card className="shadow-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Paciente</TableHead>
                <TableHead>Médico</TableHead>
                <TableHead>Data</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-center">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAtestados.length > 0 ? filteredAtestados.slice((currentPage - 1) * pageSize, currentPage * pageSize).map(atestado => (
                <TableRow key={atestado.id}>
                  <TableCell className="font-medium">{atestado.patientName}</TableCell>
                  <TableCell>{atestado.professionalName}</TableCell>
                  <TableCell>{format(new Date(atestado.issue_date + 'T00:00:00'), "dd/MM/yyyy", { locale: ptBR })}</TableCell>
                  <TableCell>
                    <Badge className={getTypeColor(atestado.attest_type)}>{getTypeName(atestado.attest_type)}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={getStatusColor(atestado.status)}>{atestado.status}</Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Button variant="ghost" size="sm" onClick={() => { setViewingAtestado(atestado); setShowViewer(true); }} className="text-blue-600 hover:text-blue-700" title="Visualizar">
                      <Eye className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              )) : (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8">
                    <ClipboardCheck className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-500">Nenhum atestado encontrado</p>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <TablePagination total={filteredAtestados.length} pageSize={pageSize} currentPage={currentPage} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />
        </Card>

        {/* Viewer Dialog */}
        <Dialog open={showViewer} onOpenChange={setShowViewer}>
          <DialogContent className="max-w-4xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle>Visualizar Atestado</DialogTitle>
            </DialogHeader>
            {viewingAtestado && (
              <AtestadoViewer
                atestado={viewingAtestado}
                clinic={clinic}
                onClose={() => setShowViewer(false)}
                onUpdate={loadData}
                userType="clinica"
                onClinicEdit={(atestado, data) => handleClinicEditRequest(atestado, data)}
              />
            )}
          </DialogContent>
        </Dialog>

        {/* Edit Reason Dialog */}
        <EditReasonDialog
          open={showEditReasonDialog}
          onConfirm={handleEditReasonConfirm}
          onCancel={() => { setShowEditReasonDialog(false); setPendingEdit(null); }}
        />
      </div>
    </div>
  );
}