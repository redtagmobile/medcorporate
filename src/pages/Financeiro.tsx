import { useState, useEffect } from "react";
import { ContaPagar } from "@/entities/ContaPagar";
import { ContaReceber } from "@/entities/ContaReceber";
import { Patient } from "@/entities/Patient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  TrendingDown, 
  TrendingUp, 
  Plus,
  Edit,
  DollarSign,
  AlertCircle
} from "lucide-react";
import { format } from "date-fns";

import ContaPagarForm, { type ContaPagarFormState } from "../components/clinic/ContaPagarForm";
import ContaReceberForm, { type ContaReceberFormState } from "../components/clinic/ContaReceberForm";
import TablePagination from "../components/ui/TablePagination";

type ClinicUser = { clinic_id?: string };

type ContaPagarRow = {
  id: string;
  description?: string;
  supplier?: string;
  category?: string;
  due_date: string;
  amount?: number;
  status?: string;
};

type ContaReceberRow = ContaReceberFormState & {
  id: string;
  patient_id?: string;
  due_date: string;
  patientName?: string;
};

type PatientOption = { id: string; full_name?: string };

export default function FinanceiroPage() {
  const [pageReceber, setPageReceber] = useState(1);
  const [pagePagar, setPagePagar] = useState(1);
  const [pageSizeReceber, setPageSizeReceber] = useState(20);
  const [pageSizePagar, setPageSizePagar] = useState(20);
  const [contasPagar, setContasPagar] = useState<ContaPagarRow[]>([]);
  const [contasReceber, setContasReceber] = useState<ContaReceberRow[]>([]);
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [user, setUser] = useState<ClinicUser | null>(null);
  const [loading, setLoading] = useState(true);

  const [showPagarForm, setShowPagarForm] = useState(false);
  const [editingPagar, setEditingPagar] = useState<ContaPagarRow | null>(null);

  const [showReceberForm, setShowReceberForm] = useState(false);
  const [editingReceber, setEditingReceber] = useState<ContaReceberRow | null>(null);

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
        const [pagarData, receberData, patientsData] = await Promise.all([
          ContaPagar.filter({ clinic_id: cid }, "-due_date"),
          ContaReceber.filter({ clinic_id: cid }, "-due_date"),
          Patient.filter({ clinic_id: cid }),
        ]);

        const pats = patientsData as PatientOption[];

        const enrichedReceber: ContaReceberRow[] = (receberData as ContaReceberRow[]).map((conta) => ({
          ...conta,
          patientName: conta.patient_id
            ? pats.find((p) => p.id === conta.patient_id)?.full_name || "N/A"
            : "N/A",
        }));

        setContasPagar(pagarData as ContaPagarRow[]);
        setContasReceber(enrichedReceber);
        setPatients(pats);
      }
    } catch (error: unknown) {
      console.error("Erro ao carregar dados financeiros:", error);
    }
    setLoading(false);
  };

  const handleSavePagar = async (data: ContaPagarFormState) => {
    const clinicId = user?.clinic_id;
    if (!clinicId) return;

    const dataWithClinic = { ...data, clinic_id: clinicId };
    if (editingPagar) {
      await ContaPagar.update(editingPagar.id, dataWithClinic);
    } else {
      await ContaPagar.create(dataWithClinic);
    }
    setShowPagarForm(false);
    setEditingPagar(null);
    loadData();
  };

  const handleSaveReceber = async (data: ContaReceberFormState) => {
    const clinicId = user?.clinic_id;
    if (!clinicId) return;

    const dataWithClinic = { ...data, clinic_id: clinicId };
    if (editingReceber) {
      await ContaReceber.update(editingReceber.id, dataWithClinic);
    } else {
      await ContaReceber.create(dataWithClinic);
    }
    setShowReceberForm(false);
    setEditingReceber(null);
    loadData();
  };

  const calculateStats = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const pagarPendente = contasPagar
      .filter((c) => c.status === "pendente" || c.status === "atrasado")
      .reduce((sum, c) => sum + Number(c.amount ?? 0), 0);

    const receberPendente = contasReceber
      .filter((c) => c.status === "pendente" || c.status === "atrasado")
      .reduce((sum, c) => sum + Number(c.amount ?? 0), 0);

    const pagarVencidas = contasPagar.filter((c) => {
      if (c.status !== "pendente") return false;
      const dueDate = new Date(`${c.due_date}T00:00:00`);
      return dueDate < today;
    }).length;

    const receberVencidas = contasReceber.filter((c) => {
      if (c.status !== "pendente") return false;
      const dueDate = new Date(`${c.due_date}T00:00:00`);
      return dueDate < today;
    }).length;

    return { pagarPendente, receberPendente, pagarVencidas, receberVencidas };
  };

  const stats = calculateStats();

  const formatCurrency = (value: number | string | undefined) => {
    const n = typeof value === "string" ? parseFloat(value) : value ?? 0;
    const num = typeof n === "number" && !Number.isNaN(n) ? n : 0;
    return num.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  };

  const getStatusColor = (status: string | undefined) => {
    switch (status) {
      case 'pago':
      case 'recebido': return 'bg-green-100 text-green-800 border-green-200';
      case 'pendente': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'atrasado': return 'bg-red-100 text-red-800 border-red-200';
      case 'cancelado': return 'bg-gray-100 text-gray-800 border-gray-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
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
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Financeiro</h1>
          <p className="text-slate-600">Gestão completa de contas a pagar e receber</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-red-700">A Pagar (Pendente)</CardTitle>
              <TrendingDown className="w-5 h-5 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-900">{formatCurrency(stats.pagarPendente)}</div>
              {stats.pagarVencidas > 0 && (
                <p className="text-xs text-red-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {stats.pagarVencidas} vencida{stats.pagarVencidas > 1 ? 's' : ''}
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-green-700">A Receber (Pendente)</CardTitle>
              <TrendingUp className="w-5 h-5 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-900">{formatCurrency(stats.receberPendente)}</div>
              {stats.receberVencidas > 0 && (
                <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {stats.receberVencidas} vencida{stats.receberVencidas > 1 ? 's' : ''}
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-blue-700">Saldo Previsto</CardTitle>
              <DollarSign className="w-5 h-5 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-900">
                {formatCurrency(stats.receberPendente - stats.pagarPendente)}
              </div>
              <p className="text-xs text-blue-600 mt-1">Contas pendentes</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-purple-700">Total de Contas</CardTitle>
              <DollarSign className="w-5 h-5 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-900">
                {contasPagar.length + contasReceber.length}
              </div>
              <p className="text-xs text-purple-600 mt-1">
                {contasPagar.length} a pagar | {contasReceber.length} a receber
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="receber" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="receber">Contas a Receber</TabsTrigger>
            <TabsTrigger value="pagar">Contas a Pagar</TabsTrigger>
          </TabsList>

          <TabsContent value="receber">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Contas a Receber</CardTitle>
                <Button onClick={() => { setEditingReceber(null); setShowReceberForm(true); }} className="bg-gradient-to-r from-green-600 to-green-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Nova Conta
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Descrição</TableHead>
                      <TableHead>Paciente</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Vencimento</TableHead>
                      <TableHead className="text-right">Valor</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                     {contasReceber.slice((pageReceber - 1) * pageSizeReceber, pageReceber * pageSizeReceber).map(conta => (
                      <TableRow key={conta.id}>
                        <TableCell className="font-medium">{conta.description}</TableCell>
                        <TableCell>{conta.patientName}</TableCell>
                        <TableCell className="capitalize">{conta.category}</TableCell>
                        <TableCell>{format(new Date(conta.due_date + 'T00:00:00'), 'dd/MM/yyyy')}</TableCell>
                        <TableCell className="text-right font-semibold">{formatCurrency(conta.amount)}</TableCell>
                        <TableCell className="text-center">
                          <Badge className={getStatusColor(conta.status)}>
                            {conta.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={() => { setEditingReceber(conta); setShowReceberForm(true); }}>
                            <Edit className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {contasReceber.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center h-24 text-slate-500">
                          Nenhuma conta a receber cadastrada
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
                <TablePagination total={contasReceber.length} pageSize={pageSizeReceber} currentPage={pageReceber} onPageChange={setPageReceber} onPageSizeChange={setPageSizeReceber} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pagar">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Contas a Pagar</CardTitle>
                <Button onClick={() => { setEditingPagar(null); setShowPagarForm(true); }} className="bg-gradient-to-r from-red-600 to-red-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Nova Conta
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Descrição</TableHead>
                      <TableHead>Fornecedor</TableHead>
                      <TableHead>Categoria</TableHead>
                      <TableHead>Vencimento</TableHead>
                      <TableHead className="text-right">Valor</TableHead>
                      <TableHead className="text-center">Status</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                     {contasPagar.slice((pagePagar - 1) * pageSizePagar, pagePagar * pageSizePagar).map(conta => (
                      <TableRow key={conta.id}>
                        <TableCell className="font-medium">{conta.description}</TableCell>
                        <TableCell>{conta.supplier || "N/A"}</TableCell>
                        <TableCell className="capitalize">{conta.category}</TableCell>
                        <TableCell>{format(new Date(conta.due_date + 'T00:00:00'), 'dd/MM/yyyy')}</TableCell>
                        <TableCell className="text-right font-semibold">{formatCurrency(conta.amount)}</TableCell>
                        <TableCell className="text-center">
                          <Badge className={getStatusColor(conta.status)}>
                            {conta.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={() => { setEditingPagar(conta); setShowPagarForm(true); }}>
                            <Edit className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {contasPagar.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={7} className="text-center h-24 text-slate-500">
                          Nenhuma conta a pagar cadastrada
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
                <TablePagination total={contasPagar.length} pageSize={pageSizePagar} currentPage={pagePagar} onPageChange={setPagePagar} onPageSizeChange={setPageSizePagar} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Dialogs */}
        <Dialog open={showPagarForm} onOpenChange={setShowPagarForm}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingPagar ? "Editar" : "Nova"} Conta a Pagar</DialogTitle>
            </DialogHeader>
            <ContaPagarForm
              conta={editingPagar}
              onSave={handleSavePagar}
              onCancel={() => { setShowPagarForm(false); setEditingPagar(null); }}
            />
          </DialogContent>
        </Dialog>

        <Dialog open={showReceberForm} onOpenChange={setShowReceberForm}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingReceber ? "Editar" : "Nova"} Conta a Receber</DialogTitle>
            </DialogHeader>
            <ContaReceberForm
              conta={editingReceber}
              patients={patients}
              onSave={handleSaveReceber}
              onCancel={() => { setShowReceberForm(false); setEditingReceber(null); }}
            />
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}