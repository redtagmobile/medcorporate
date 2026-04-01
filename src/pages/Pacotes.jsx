import { useState, useEffect } from "react";
import { Pacote } from "@/entities/Pacote";
import { PacotePaciente } from "@/entities/PacotePaciente";
import { Patient } from "@/entities/Patient";
import { Service } from "@/entities/Service";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PackagePlus, Edit, Users } from "lucide-react";
import { format } from "date-fns";

// Mock Forms - serão criados em arquivos separados
import ModeloPacoteForm from "../components/clinic/ModeloPacoteForm";
import VendaPacoteForm from "../components/clinic/VendaPacoteForm";
import TablePagination from "../components/ui/TablePagination";

export default function PacotesPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [modelos, setModelos] = useState([]);
  const [pacientesPacotes, setPacientesPacotes] = useState([]);
  const [patients, setPatients] = useState([]);
  const [services, setServices] = useState([]);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const [showModeloForm, setShowModeloForm] = useState(false);
  const [editingModelo, setEditingModelo] = useState(null);

  const [showVendaForm, setShowVendaForm] = useState(false);
  
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const sessionUser = JSON.parse(sessionStorage.getItem('clinic_user'));
      setUser(sessionUser);

      if (sessionUser?.clinic_id) {
        const [modelosData, pacientesPacotesData, patientsData, servicesData] = await Promise.all([
          Pacote.filter({ clinic_id: sessionUser.clinic_id }),
          PacotePaciente.filter({ clinic_id: sessionUser.clinic_id }, "-purchase_date"),
          Patient.filter({ clinic_id: sessionUser.clinic_id }),
          Service.filter({ clinic_id: sessionUser.clinic_id })
        ]);
        
        const enrichedPacientesPacotes = pacientesPacotesData.map(pp => ({
            ...pp,
            patientName: patientsData.find(p => p.id === pp.patient_id)?.full_name || "N/A",
            pacoteName: modelosData.find(m => m.id === pp.pacote_id)?.name || "N/A"
        }));

        setModelos(modelosData);
        setPacientesPacotes(enrichedPacientesPacotes);
        setPatients(patientsData);
        setServices(servicesData);
      }
    } catch (error) {
      console.error("Erro ao carregar dados de pacotes:", error);
    }
    setLoading(false);
  };
  
  const handleSaveModelo = async (data) => {
    const dataWithClinic = { ...data, clinic_id: user.clinic_id };
    if (editingModelo) {
        await Pacote.update(editingModelo.id, dataWithClinic);
    } else {
        await Pacote.create(dataWithClinic);
    }
    setShowModeloForm(false);
    setEditingModelo(null);
    loadData();
  }

  const handleEditModelo = (modelo) => {
    setEditingModelo(modelo);
    setShowModeloForm(true);
  }

  const handleSaveVenda = async (data) => {
    const dataWithClinic = { ...data, clinic_id: user.clinic_id };
    await PacotePaciente.create(dataWithClinic);
    setShowVendaForm(false);
    loadData();
  }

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
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">Controle de Pacotes</h1>
            <p className="text-slate-600">Gerencie modelos de pacotes e vendas para pacientes.</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setShowVendaForm(true)} className="bg-gradient-to-r from-green-600 to-green-700">
                <Users className="w-4 h-4 mr-2"/> Vender Pacote
            </Button>
            <Button onClick={() => { setEditingModelo(null); setShowModeloForm(true); }} variant="outline">
                <PackagePlus className="w-4 h-4 mr-2"/> Criar Modelo
            </Button>
          </div>
        </div>

        <Tabs defaultValue="vendidos">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="vendidos">Pacotes Vendidos</TabsTrigger>
            <TabsTrigger value="modelos">Modelos de Pacotes</TabsTrigger>
          </TabsList>
          
          <TabsContent value="vendidos">
            <Card className="mt-4">
              <CardHeader><CardTitle>Vendas Realizadas</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Paciente</TableHead>
                      <TableHead>Pacote</TableHead>
                      <TableHead>Sessões</TableHead>
                      <TableHead>Validade</TableHead>
                      <TableHead>Status Pag.</TableHead>
                      <TableHead>Status Pacote</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                     {pacientesPacotes.slice((currentPage - 1) * pageSize, currentPage * pageSize).map(pp => (
                      <TableRow key={pp.id}>
                        <TableCell className="font-medium">{pp.patientName}</TableCell>
                        <TableCell>{pp.pacoteName}</TableCell>
                        <TableCell>
                            <Badge variant="secondary">{pp.used_sessions} / {pp.total_sessions}</Badge>
                        </TableCell>
                        <TableCell>{format(new Date(pp.expiration_date + 'T00:00:00'), 'dd/MM/yyyy')}</TableCell>
                        <TableCell>
                            <Badge className={pp.payment_status === 'pago' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                                {pp.payment_status}
                            </Badge>
                        </TableCell>
                        <TableCell>
                            <Badge className={pp.status === 'ativo' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}>
                                {pp.status}
                            </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <TablePagination total={pacientesPacotes.length} pageSize={pageSize} currentPage={currentPage} onPageChange={setCurrentPage} onPageSizeChange={setPageSize} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="modelos">
             <Card className="mt-4">
              <CardHeader><CardTitle>Modelos Cadastrados</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {modelos.map(modelo => (
                    <Card key={modelo.id}>
                        <CardHeader>
                            <CardTitle className="flex justify-between items-start">
                                {modelo.name}
                                <Button variant="ghost" size="sm" onClick={() => handleEditModelo(modelo)}>
                                    <Edit className="w-4 h-4"/>
                                </Button>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <p className="text-sm text-slate-500">{modelo.description}</p>
                            <Badge variant="outline">{modelo.sessions_count} sessões</Badge>
                            <Badge variant="outline">{services.find(s => s.id === modelo.service_id)?.name}</Badge>
                            <div className="font-bold text-lg pt-2">R$ {modelo.price.toFixed(2)}</div>
                        </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
        
        {/* Forms in Dialogs */}
        <Dialog open={showModeloForm} onOpenChange={setShowModeloForm}>
            <DialogContent>
                <DialogHeader><DialogTitle>{editingModelo ? 'Editar' : 'Criar'} Modelo de Pacote</DialogTitle></DialogHeader>
                <ModeloPacoteForm
                    modelo={editingModelo}
                    services={services}
                    onSave={handleSaveModelo}
                    onCancel={() => { setShowModeloForm(false); setEditingModelo(null); }}
                />
            </DialogContent>
        </Dialog>

        <Dialog open={showVendaForm} onOpenChange={setShowVendaForm}>
            <DialogContent>
                <DialogHeader><DialogTitle>Vender Pacote para Paciente</DialogTitle></DialogHeader>
                <VendaPacoteForm
                    patients={patients}
                    modelos={modelos}
                    onSave={handleSaveVenda}
                    onCancel={() => setShowVendaForm(false)}
                />
            </DialogContent>
        </Dialog>

      </div>
    </div>
  );
}