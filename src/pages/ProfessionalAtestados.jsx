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

export default function ProfessionalAtestados() {
  const [atestados, setAtestados] = useState([]);
  const [patients, setPatients] = useState([]);
  const [professional, setProfessional] = useState(null);
  const [clinic, setClinic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showViewer, setShowViewer] = useState(false);
  const [viewingAtestado, setViewingAtestado] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingAtestado, setEditingAtestado] = useState(null);
  const [pendingEditData, setPendingEditData] = useState(null);
  const [showEditReasonDialog, setShowEditReasonDialog] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const sessionUser = JSON.parse(sessionStorage.getItem('professional_user'));
      setProfessional(sessionUser);
      if (sessionUser?.id) {
        // Verifica se o profissional está cadastrado em alguma clínica
        if (!sessionUser?.clinic_ids || sessionUser.clinic_ids.length === 0) {
          setAtestados([]);
          setPatients([]);
          setClinic(null);
          setLoading(false);
          return;
        }

        const [atestadosData, patientsData, clinicData] = await Promise.all([
          Atestado.filter({ professional_id: sessionUser.id }, "-created_date"),
          Patient.list(),
          Clinic.filter({ id: sessionUser.clinic_ids[0] })
        ]);

        // Filtra pacientes apenas das clínicas do profissional
        const filteredPatients = patientsData.filter(p => 
          sessionUser.clinic_ids.includes(p.clinic_id)
        );

        // Filtra atestados apenas de pacientes das clínicas do profissional
        const enrichedAtestados = atestadosData
          .filter(atestado => filteredPatients.some(p => p.id === atestado.patient_id))
          .map(atestado => ({
            ...atestado,
            patientName: filteredPatients.find(p => p.id === atestado.patient_id)?.full_name || "Paciente não encontrado"
          }));

        setAtestados(enrichedAtestados);
        setPatients(filteredPatients);
        setClinic(clinicData[0]);
      }
    } catch (error) {
      console.error("Erro ao carregar atestados:", error);
    }
    setLoading(false);
  };

  // Professional requests save — if editing, ask reason first
  const handleSaveRequest = (atestadoData) => {
    if (editingAtestado) {
      setPendingEditData(atestadoData);
      setShowEditReasonDialog(true);
    } else {
      doSave(atestadoData, null);
    }
  };

  const doSave = async (atestadoData, editReason) => {
    try {
      if (!professional?.id || !professional?.clinic_ids?.length) {
        alert("Erro: Você não está cadastrado em nenhuma clínica. Contate a administração.");
        setShowForm(false);
        return;
      }

      const dataWithClinic = {
        ...atestadoData,
        clinic_id: professional.clinic_ids[0],
        professional_id: professional.id
      };
      if (editingAtestado) {
        const existingHistory = editingAtestado.edit_history || [];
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
        await Atestado.update(editingAtestado.id, dataWithClinic);
      } else {
        await Atestado.create(dataWithClinic);
      }
      setShowForm(false);
      setEditingAtestado(null);
      setPendingEditData(null);
      loadData();
    } catch (error) {
      console.error("Erro ao salvar atestado:", error);
      alert("Erro ao salvar atestado. Tente novamente.");
    }
  };

  const handleEditReasonConfirm = (reason) => {
    setShowEditReasonDialog(false);
    doSave(pendingEditData, reason);
  };

  const handleEditAtestado = (atestado) => {
    setEditingAtestado(atestado);
    setShowViewer(false);
    setShowForm(true);
  };

  const handleSignAtestado = async (atestado) => {
    const signatureText = `${professional.full_name} - CRM ${professional.crm}`;
    try {
      await Atestado.update(atestado.id, {
        status: "assinado",
        is_signed: true,
        signature_data: signatureText,
        signed_at: new Date().toISOString()
      });
      setShowViewer(false);
      loadData();
    } catch (error) {
      console.error("Erro ao assinar atestado:", error);
      alert("Erro ao assinar atestado. Tente novamente.");
    }
  };

  const handleCancelAtestado = async (atestado) => {
    if (!confirm("Tem certeza que deseja cancelar este atestado?")) return;
    try {
      await Atestado.update(atestado.id, { status: "cancelado" });
      setShowViewer(false);
      loadData();
    } catch (error) {
      console.error("Erro ao cancelar atestado:", error);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "assinado": return "bg-green-100 text-green-800 border-green-200";
      case "rascunho": return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "cancelado": return "bg-red-100 text-red-800 border-red-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getTypeLabel = (type) => {
    const labels = { comparecimento: "Comparecimento", afastamento: "Afastamento", acompanhamento: "Acompanhamento" };
    return labels[type] || type;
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
                {atestados.length > 0 ? atestados.map(atestado => (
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
              patients={patients}
               professionals={[professional]}
               onSave={handleSaveRequest}
               onCancel={() => { setShowForm(false); setEditingAtestado(null); }}
               isProfessionalView={true}
               clinicId={professional?.clinic_ids?.[0]}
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
                onEdit={handleEditAtestado}
                onSign={handleSignAtestado}
                onCancelAtestado={handleCancelAtestado}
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