import React, { useState, useEffect } from "react";
import { Atestado } from "@/entities/Atestado";
import { Patient } from "@/entities/Patient";
import { Professional } from "@/entities/Professional";
import { Clinic } from "@/entities/Clinic";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Filter, Eye, ClipboardCheck } from "lucide-react";
import { format, isValid } from "date-fns";
import { ptBR } from "date-fns/locale";

import AtestadoViewer from "../components/clinic/AtestadoViewer";
import TablePagination from "../components/ui/TablePagination";
import EditReasonDialog from "../components/clinic/EditReasonDialog";

type ClinicRow = { id: string; name?: string };
type PatientRow = { id: string; full_name?: string };
type ProfessionalRow = { id: string; full_name?: string; crm?: string };
type AtestadoRow = {
  id: string;
  patient_id?: string;
  professional_id?: string;
  clinic_id?: string;
  issue_date?: string;
  status?: string;
  attest_type?: string;
  edit_history?: unknown[];
  patientName?: string;
  professionalName?: string;
  professionalCrm?: string;
  clinicName?: string;
};

export default function AdminAtestados() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [hasMore, setHasMore] = useState(false);
  const [atestados, setAtestados] = useState<AtestadoRow[]>([]);
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalRow[]>([]);
  const [clinics, setClinics] = useState<ClinicRow[]>([]);
  const [loading, setLoading] = useState(true);

  const [showViewer, setShowViewer] = useState(false);
  const [viewingAtestado, setViewingAtestado] = useState<AtestadoRow | null>(null);
  const [viewingClinic, setViewingClinic] = useState<ClinicRow | null>(null);

  const [showEditReasonDialog, setShowEditReasonDialog] = useState(false);
  const [pendingEdit, setPendingEdit] = useState<{ atestado: AtestadoRow; data: Record<string, unknown> } | null>(null);

  const [filters, setFilters] = useState({ clinicId: "all", patientId: "all", professionalId: "all", status: "all" });

  const isSuperAdmin = sessionStorage.getItem("super_admin_authenticated") === "true";
  let adminUser: { full_name?: string } | null = null;
  try {
    const raw = sessionStorage.getItem("admin_user");
    if (raw) adminUser = JSON.parse(raw) as { full_name?: string };
  } catch {
    adminUser = null;
  }
  const currentAdminName = isSuperAdmin ? "Super Admin" : (adminUser?.full_name || "Administrador");
  const currentUserType = isSuperAdmin ? "superadmin" : "admin";

  useEffect(() => { loadDropdowns(); }, []);

  useEffect(() => {
    if (!loading) fetchAtestados();
  }, [currentPage, pageSize, filters.clinicId, filters.patientId, filters.professionalId, filters.status, loading]);

  const loadDropdowns = async () => {
    try {
      const [clinicsData, patientsData, professionalsData] = await Promise.all([
        Clinic.list("-created_date", 500),
        Patient.list("-created_date", 500),
        Professional.list("-created_date", 200),
      ]);
      setClinics(clinicsData as ClinicRow[]);
      setPatients(patientsData as PatientRow[]);
      setProfessionals(professionalsData as ProfessionalRow[]);
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    }
    setLoading(false);
  };

  const fetchAtestados = async () => {
    try {
      const query: Record<string, string> = {};
      if (filters.clinicId !== "all") query.clinic_id = filters.clinicId;
      if (filters.patientId !== "all") query.patient_id = filters.patientId;
      if (filters.professionalId !== "all") query.professional_id = filters.professionalId;
      if (filters.status !== "all") query.status = filters.status;
      const skip = (currentPage - 1) * pageSize;
      const data = (await Atestado.filter(query, "-created_date", pageSize + 1, skip)) as AtestadoRow[];
      const more = data.length > pageSize;
      const slice = data.slice(0, pageSize).map((a) => ({
        ...a,
        patientName: patients.find(p => p.id === a.patient_id)?.full_name || "N/A",
        professionalName: professionals.find(p => p.id === a.professional_id)?.full_name || "N/A",
        professionalCrm: professionals.find(p => p.id === a.professional_id)?.crm || "",
        clinicName: clinics.find(c => c.id === a.clinic_id)?.name || "N/A",
      }));
      setAtestados(slice);
      setHasMore(more);
    } catch (error) {
      console.error("Erro ao carregar atestados:", error);
    }
  };

  const handleViewAtestado = (atestado: AtestadoRow) => {
    setViewingAtestado(atestado);
    const clinic = clinics.find((c) => c.id === atestado.clinic_id);
    setViewingClinic(clinic ?? null);
    setShowViewer(true);
  };

  const handleAdminEditRequest = (atestado: AtestadoRow | Record<string, unknown>, data: Record<string, unknown>) => {
    setPendingEdit({ atestado: atestado as AtestadoRow, data });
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
          edited_by: currentAdminName,
          edited_by_type: currentUserType,
          edited_at: new Date().toISOString(),
          reason,
          fields_changed: "Atestado editado pelo administrador"
        }
      ]
    };
    await Atestado.update(atestado.id, dataWithHistory as Record<string, unknown>);
    setPendingEdit(null);
    setShowViewer(false);
    fetchAtestados();
  };

  const getStatusColor = (status: string | undefined) => {
    switch (status) {
      case "assinado": return "bg-green-100 text-green-800";
      case "rascunho": return "bg-yellow-100 text-yellow-800";
      case "cancelado": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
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

  const handleFilterChange = (key: keyof typeof filters, val: string) => {
    setFilters(p => ({ ...p, [key]: val }));
    setCurrentPage(1);
  };

  if (loading) {
    return <div className="p-8 flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div></div>;
  }

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Atestados Médicos</h1>
          <p className="text-slate-600">Visualize, edite e gerencie todos os atestados do sistema</p>
        </div>

        {/* Filtros */}
        <Card className="mb-8 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Filter className="w-5 h-5" />Filtros</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label>Clínica</Label>
              <Select value={filters.clinicId} onValueChange={(v) => handleFilterChange("clinicId", v)}>
                <SelectTrigger><SelectValue placeholder="Todas" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as Clínicas</SelectItem>
                  {clinics.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Paciente</Label>
              <Select value={filters.patientId} onValueChange={(v) => handleFilterChange("patientId", v)}>
                <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {patients.map(p => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Profissional</Label>
              <Select value={filters.professionalId} onValueChange={(v) => handleFilterChange("professionalId", v)}>
                <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {professionals.map(p => <SelectItem key={p.id} value={p.id}>{p.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={filters.status} onValueChange={(v) => handleFilterChange("status", v)}>
                <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="rascunho">Rascunho</SelectItem>
                  <SelectItem value="assinado">Assinado</SelectItem>
                  <SelectItem value="cancelado">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Tabela */}
        <Card className="shadow-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Paciente</TableHead>
                <TableHead>Profissional</TableHead>
                <TableHead>Clínica</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Data</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-center">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {atestados.length > 0 ? atestados.map(atestado => (
                <TableRow key={atestado.id}>
                  <TableCell className="font-medium">{atestado.patientName}</TableCell>
                  <TableCell>{atestado.professionalName}</TableCell>
                  <TableCell className="text-sm text-slate-500">{atestado.clinicName}</TableCell>
                  <TableCell className="text-sm">{getTypeName(atestado.attest_type)}</TableCell>
                  <TableCell>{(() => { try { const d = new Date(atestado.issue_date + 'T00:00:00'); return isValid(d) ? format(d, 'dd/MM/yyyy', { locale: ptBR }) : '-'; } catch { return '-'; } })()}</TableCell>
                  <TableCell>
                    <Badge className={getStatusColor(atestado.status)}>{atestado.status}</Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Button variant="ghost" size="sm" onClick={() => handleViewAtestado(atestado)} className="text-blue-600 hover:text-blue-700" title="Visualizar">
                      <Eye className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              )) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    <ClipboardCheck className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-500">Nenhum atestado encontrado</p>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <TablePagination hasMore={hasMore} pageSize={pageSize} currentPage={currentPage} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />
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
                clinic={viewingClinic}
                onClose={() => setShowViewer(false)}
                onUpdate={fetchAtestados}
                userType={currentUserType}
                onClinicEdit={(atestado, data) => handleAdminEditRequest(atestado, data)}
              />
            )}
          </DialogContent>
        </Dialog>

        {/* Edit Reason Dialog */}
        <EditReasonDialog
          open={showEditReasonDialog}
          onConfirm={handleEditReasonConfirm}
          onCancel={() => { setShowEditReasonDialog(false); setPendingEdit(null); }}
          title="Motivo da Edição (Administrador)"
        />
      </div>
    </div>
  );
}