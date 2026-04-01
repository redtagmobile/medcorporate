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

export default function AtestadosPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [atestados, setAtestados] = useState([]);
  const [patients, setPatients] = useState([]);
  const [professionals, setProfessionals] = useState([]);
  const [clinic, setClinic] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const [showViewer, setShowViewer] = useState(false);
  const [viewingAtestado, setViewingAtestado] = useState(null);

  // Edit reason dialog state
  const [showEditReasonDialog, setShowEditReasonDialog] = useState(false);
  const [pendingEdit, setPendingEdit] = useState(null); // { atestado, data }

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
      const sessionUser = JSON.parse(sessionStorage.getItem('clinic_user'));
      setUser(sessionUser);
      if (sessionUser?.clinic_id) {
        const [atestadosData, patientsData, professionalsData, clinicData] = await Promise.all([
          Atestado.filter({ clinic_id: sessionUser.clinic_id }, "-created_date"),
          Patient.filter({ clinic_id: sessionUser.clinic_id }),
          Professional.filter({ clinic_id: sessionUser.clinic_id }),
          Clinic.filter({ id: sessionUser.clinic_id })
        ]);
        const enrichedAtestados = atestadosData.map(atestado => {
          const patient = patientsData.find(p => p.id === atestado.patient_id);
          const professional = professionalsData.find(p => p.id === atestado.professional_id);
          return {
            ...atestado,
            patientName: patient?.full_name || "Paciente não encontrado",
            professionalName: professional?.full_name || "Profissional não encontrado",
            professionalCrm: professional?.crm || ""
          };
        });
        setAtestados(enrichedAtestados);
        setPatients(patientsData);
        setProfessionals(professionalsData);
        setClinic(clinicData[0]);
      }
    } catch (error) {
      console.error("Erro ao carregar atestados:", error);
    }
    setLoading(false);
  };

  // Clinic can only EDIT (no create), and must provide reason
  const handleClinicEditRequest = (atestado, updatedData) => {
    setPendingEdit({ atestado, data: updatedData });
    setShowEditReasonDialog(true);
  };

  const handleEditReasonConfirm = async (reason) => {
    setShowEditReasonDialog(false);
    const { atestado, data } = pendingEdit;
    const existingHistory = atestado.edit_history || [];
    const dataWithHistory = {
      ...data,
      edit_history: [
        ...existingHistory,
        {
          edited_by: user.full_name || user.email,
          edited_by_type: "clinica",
          edited_at: new Date().toISOString(),
          reason,
          fields_changed: "Atestado editado pela clínica"
        }
      ]
    };
    await Atestado.update(atestado.id, dataWithHistory);
    setPendingEdit(null);
    setShowViewer(false);
    loadData();
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "assinado": return "bg-green-100 text-green-800 border-green-200";
      case "rascunho": return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "cancelado": return "bg-red-100 text-red-800 border-red-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case "comparecimento": return "bg-blue-100 text-blue-800 border-blue-200";
      case "afastamento": return "bg-orange-100 text-orange-800 border-orange-200";
      case "acompanhamento": return "bg-purple-100 text-purple-800 border-purple-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getTypeName = (type) => {
    const names = { comparecimento: "Comparecimento", afastamento: "Afastamento", acompanhamento: "Acompanhamento" };
    return names[type] || type;
  };

  const filteredAtestados = atestados.filter(atestado => {
    if (filters.patientId !== "all" && atestado.patient_id !== filters.patientId) return false;
    if (filters.professionalId !== "all" && atestado.professional_id !== filters.professionalId) return false;
    if (filters.status !== "all" && atestado.status !== filters.status) return false;
    if (filters.type !== "all" && atestado.attest_type !== filters.type) return false;
    if (filters.startDate && atestado.issue_date < filters.startDate) return false;
    if (filters.endDate && atestado.issue_date > filters.endDate) return false;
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