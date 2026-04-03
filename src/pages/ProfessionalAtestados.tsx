import { useState, useEffect } from "react";
import { Atestado } from "@/entities/Atestado";
import { Patient } from "@/entities/Patient";
import { Clinic } from "@/entities/Clinic";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileCheck, Eye, Plus } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

import AtestadoForm from "../components/clinic/AtestadoForm";
import AtestadoViewer from "../components/clinic/AtestadoViewer";
import EditReasonDialog from "../components/clinic/EditReasonDialog";
import type { AtestadoSavePayload } from "../components/clinic/AtestadoForm";

type ProfessionalSession = {
  id?: string;
  full_name?: string;
  crm?: string;
  clinic_ids?: string[];
} & Record<string, unknown>;

type PatientRow = {
  id?: string;
  full_name?: string;
  clinic_id?: string;
} & Record<string, unknown>;

type ClinicRow = {
  id?: string;
  name?: string;
} & Record<string, unknown>;

type AtestadoRow = {
  id?: string;
  patient_id?: string;
  issue_date?: string;
  status?: string;
  attest_type?: string;
  edit_history?: unknown;
  patientName?: string;
} & Record<string, unknown>;

export default function ProfessionalAtestados() {
  const [atestados, setAtestados] = useState<AtestadoRow[]>([]);
  const [patients, setPatients] = useState<PatientRow[]>([]);
  const [professional, setProfessional] = useState<ProfessionalSession | null>(null);
  const [clinic, setClinic] = useState<ClinicRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [showViewer, setShowViewer] = useState(false);
  const [viewingAtestado, setViewingAtestado] = useState<AtestadoRow | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingAtestado, setEditingAtestado] = useState<AtestadoRow | null>(null);
  const [pendingEditData, setPendingEditData] = useState<AtestadoSavePayload | null>(null);
  const [showEditReasonDialog, setShowEditReasonDialog] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const raw = sessionStorage.getItem("professional_user");
      const sessionUser = raw ? (JSON.parse(raw) as ProfessionalSession) : null;
      setProfessional(sessionUser);
      if (sessionUser?.id) {
        const clinicIds = sessionUser.clinic_ids ?? [];
        // Verifica se o profissional está cadastrado em alguma clínica
        if (clinicIds.length === 0) {
          setAtestados([]);
          setPatients([]);
          setClinic(null);
          setLoading(false);
          return;
        }

        const [atestadosData, patientsData, clinicData] = await Promise.all([
          Atestado.filter({ professional_id: sessionUser.id }, "-created_date"),
          Patient.list(),
          Clinic.filter({ id: clinicIds[0] }),
        ]);

        // Filtra pacientes apenas das clínicas do profissional
        const filteredPatients = (patientsData as PatientRow[]).filter((p) =>
          p.clinic_id ? clinicIds.includes(p.clinic_id) : false,
        );

        // Filtra atestados apenas de pacientes das clínicas do profissional
        const enrichedAtestados = (atestadosData as AtestadoRow[])
          .filter((atestado) => filteredPatients.some((p) => p.id === atestado.patient_id))
          .map((atestado) => ({
            ...atestado,
            patientName:
              filteredPatients.find((p) => p.id === atestado.patient_id)?.full_name ||
              "Paciente não encontrado",
          }));

        setAtestados(enrichedAtestados);
        setPatients(filteredPatients);
        setClinic(((clinicData as ClinicRow[])[0] as ClinicRow | undefined) ?? null);
      }
    } catch (error: unknown) {
      console.error("Erro ao carregar atestados:", error);
    }
    setLoading(false);
  };

  // Professional requests save — if editing, ask reason first
  const handleSaveRequest = (atestadoData: AtestadoSavePayload) => {
    if (editingAtestado) {
      setPendingEditData(atestadoData);
      setShowEditReasonDialog(true);
    } else {
      doSave(atestadoData, null);
    }
  };

  const doSave = async (atestadoData: AtestadoSavePayload, editReason: string | null) => {
    try {
      if (!professional?.id || !professional?.clinic_ids?.length) {
        alert("Erro: Você não está cadastrado em nenhuma clínica. Contate a administração.");
        setShowForm(false);
        return;
      }

      const dataWithClinic: Record<string, unknown> = {
        ...atestadoData,
        clinic_id: professional.clinic_ids[0],
        professional_id: professional.id,
      };
      if (editingAtestado) {
        const existingHistory = (editingAtestado.edit_history as unknown[]) || [];
        dataWithClinic.edit_history = [
          ...existingHistory,
          {
            edited_by: professional.full_name,
            edited_by_type: "profissional",
            edited_at: new Date().toISOString(),
            reason: editReason,
            fields_changed: "Atestado editado pelo profissional"
          }
        ];
        if (!editingAtestado.id) return;
        await Atestado.update(editingAtestado.id, dataWithClinic);
      } else {
        await Atestado.create(dataWithClinic);
      }
      setShowForm(false);
      setEditingAtestado(null);
      setPendingEditData(null);
      loadData();
    } catch (error: unknown) {
      console.error("Erro ao salvar atestado:", error);
      alert("Erro ao salvar atestado. Tente novamente.");
    }
  };

  const handleEditReasonConfirm = (reason: string) => {
    setShowEditReasonDialog(false);
    if (!pendingEditData) return;
    doSave(pendingEditData, reason);
  };

  const handleEditAtestado = (atestado: AtestadoRow) => {
    setEditingAtestado(atestado);
    setShowViewer(false);
    setShowForm(true);
  };

  const handleSignAtestado = async (atestado: AtestadoRow) => {
    if (!atestado.id) return;
    if (!professional) return;
    const signatureText = `${professional.full_name || "Profissional"} - CRM ${professional.crm || ""}`;
    try {
      await Atestado.update(atestado.id, {
        status: "assinado",
        is_signed: true,
        signature_data: signatureText,
        signed_at: new Date().toISOString()
      });
      setShowViewer(false);
      loadData();
    } catch (error: unknown) {
      console.error("Erro ao assinar atestado:", error);
      alert("Erro ao assinar atestado. Tente novamente.");
    }
  };

  const handleCancelAtestado = async (atestado: AtestadoRow) => {
    if (!atestado.id) return;
    if (!confirm("Tem certeza que deseja cancelar este atestado?")) return;
    try {
      await Atestado.update(atestado.id, { status: "cancelado" });
      setShowViewer(false);
      loadData();
    } catch (error: unknown) {
      console.error("Erro ao cancelar atestado:", error);
    }
  };

  const getStatusColor = (status: string | undefined) => {
    switch (status) {
      case "assinado": return "bg-green-100 text-green-800 border-green-200";
      case "rascunho": return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "cancelado": return "bg-red-100 text-red-800 border-red-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getTypeLabel = (type: string | undefined) => {
    const labels = { comparecimento: "Comparecimento", afastamento: "Afastamento", acompanhamento: "Acompanhamento" };
    if (!type) return "N/A";
    return labels[type as keyof typeof labels] || type;
  };

  if (loading) {
    return <div className="p-8 flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div></div>;
  }

  const isClinicLinked = professional?.clinic_ids && professional.clinic_ids.length > 0;

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">Meus Atestados</h1>
            <p className="text-slate-600">Crie e visualize os atestados que você emitiu</p>
          </div>
          <Button
            onClick={() => { setEditingAtestado(null); setShowForm(true); }}
            disabled={!isClinicLinked}
            title={!isClinicLinked ? "Você precisa estar vinculado a uma clínica para criar atestados" : ""}
            className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-5 h-5 mr-2" />
            Novo Atestado
          </Button>
        </div>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileCheck className="w-5 h-5" />
              Atestados Emitidos
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Paciente</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-center">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {atestados.length > 0 ? atestados.map((atestado) => (
                  <TableRow key={atestado.id}>
                    <TableCell className="font-medium">{atestado.patientName}</TableCell>
                    <TableCell>{getTypeLabel(atestado.attest_type)}</TableCell>
                    <TableCell>{format(new Date(atestado.issue_date + 'T00:00:00'), "dd/MM/yyyy", { locale: ptBR })}</TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(atestado.status)}>{atestado.status}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Button variant="ghost" size="sm" onClick={() => { setViewingAtestado(atestado); setShowViewer(true); }} className="text-purple-600 hover:text-purple-700">
                        <Eye className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                )) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8">
                      <FileCheck className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                      <p className="text-slate-500">Você ainda não emitiu nenhum atestado</p>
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
              <DialogTitle>{editingAtestado ? "Editar Atestado" : "Novo Atestado"}</DialogTitle>
            </DialogHeader>
            <AtestadoForm
              atestado={editingAtestado}
              patients={patients.filter((p): p is { id: string; full_name?: string } => typeof p.id === "string")}
               professionals={professional?.id ? [{ id: professional.id, full_name: professional.full_name, crm: professional.crm }] : []}
               onSave={handleSaveRequest}
               onCancel={() => { setShowForm(false); setEditingAtestado(null); }}
               isProfessionalView={true}
               clinicId={professional?.clinic_ids?.[0] || ""}
            />
          </DialogContent>
        </Dialog>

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
                onEdit={(a) => handleEditAtestado(a as AtestadoRow)}
                onSign={(a) => void handleSignAtestado(a as AtestadoRow)}
                onCancelAtestado={(a) => void handleCancelAtestado(a as AtestadoRow)}
                userType="profissional"
              />
            )}
          </DialogContent>
        </Dialog>

        {/* Edit Reason Dialog */}
        <EditReasonDialog
          open={showEditReasonDialog}
          onConfirm={handleEditReasonConfirm}
          onCancel={() => { setShowEditReasonDialog(false); setPendingEditData(null); }}
        />
      </div>
    </div>
  );
}