import { useState, useEffect } from "react";
import { Professional } from "@/entities/Professional";
import { ProfissionalComissao } from "@/entities/ProfissionalComissao";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Edit, Trash2, DollarSign } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type ClinicUser = { clinic_id?: string };

type ProfessionalRow = {
  id: string;
  full_name?: string;
  clinic_ids?: string[];
};

type ComissaoRow = {
  id: string;
  professional_id: string;
  tipo_comissao: string;
  valor_comissao: number;
  data_inicio: string;
  data_fim?: string | null;
  observacoes?: string | null;
  ativo?: boolean;
};

type ComissaoFormState = {
  professional_id: string;
  tipo_comissao: string;
  valor_comissao: string;
  data_inicio: string;
  data_fim: string;
  observacoes: string;
};

export default function ProfissionalComissoesPage() {
  const [comissoes, setComissoes] = useState<ComissaoRow[]>([]);
  const [professionals, setProfessionals] = useState<ProfessionalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<ClinicUser | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingComissao, setEditingComissao] = useState<ComissaoRow | null>(null);
  const [formData, setFormData] = useState<ComissaoFormState>({
    professional_id: "",
    tipo_comissao: "por_atendimento",
    valor_comissao: "",
    data_inicio: format(new Date(), "yyyy-MM-dd"),
    data_fim: "",
    observacoes: "",
  });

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
        const [profsData, comissoesData] = await Promise.all([
          Professional.filter({
            status: "ativo",
            user_category: "profissional_medico",
          }),
          ProfissionalComissao.filter({ clinic_id: sessionUser.clinic_id }),
        ]);

        const cid = sessionUser.clinic_id;
        const profsComCadastro = (profsData as ProfessionalRow[]).filter(
          (prof) => prof.clinic_ids?.includes(cid)
        );

        setProfessionals(profsComCadastro);
        setComissoes(comissoesData as ComissaoRow[]);
      }
    } catch (error: unknown) {
      console.error("Erro ao carregar dados:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenForm = (comissao: ComissaoRow | null = null) => {
    if (comissao) {
      setEditingComissao(comissao);
      setFormData({
        professional_id: comissao.professional_id,
        tipo_comissao: comissao.tipo_comissao,
        valor_comissao: String(comissao.valor_comissao),
        data_inicio: comissao.data_inicio,
        data_fim: comissao.data_fim || "",
        observacoes: comissao.observacoes || ""
      });
    } else {
      setEditingComissao(null);
      setFormData({
        professional_id: "",
        tipo_comissao: "por_atendimento",
        valor_comissao: "",
        data_inicio: format(new Date(), "yyyy-MM-dd"),
        data_fim: "",
        observacoes: ""
      });
    }
    setShowForm(true);
  };

  const handleSaveComissao = async () => {
    if (!formData.professional_id || !formData.valor_comissao) {
      alert("Preencha todos os campos obrigatórios");
      return;
    }

    try {
      const clinicId = user?.clinic_id;
      if (!clinicId) {
        alert("Sessão da clínica inválida");
        return;
      }

      const dataWithClinic = {
        ...formData,
        clinic_id: clinicId,
        valor_comissao: parseFloat(formData.valor_comissao),
        ativo: true,
      };

      if (editingComissao) {
        await ProfissionalComissao.update(editingComissao.id, dataWithClinic);
      } else {
        await ProfissionalComissao.create(dataWithClinic);
      }

      setShowForm(false);
      loadData();
    } catch (error: unknown) {
      console.error("Erro ao salvar comissão:", error);
      alert("Erro ao salvar a comissão");
    }
  };

  const handleDeleteComissao = async (id: string) => {
    if (confirm("Tem certeza que deseja deletar esta comissão?")) {
      try {
        await ProfissionalComissao.delete(id);
        loadData();
      } catch (error: unknown) {
        console.error("Erro ao deletar comissão:", error);
      }
    }
  };

  const getProfessionalName = (profId: string) => {
    const prof = professionals.find((p) => p.id === profId);
    return prof?.full_name || "Profissional não encontrado";
  };

  const getTipoComissaoLabel = (tipo: string) => {
    return tipo === "por_atendimento" ? "Por Atendimento" : "Por Mês";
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
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">Comissões de Profissionais</h1>
            <p className="text-slate-600">Defina os valores de comissão por atendimento ou salário mensal</p>
          </div>
          <Button 
            onClick={() => handleOpenForm()}
            className="bg-gradient-to-r from-blue-600 to-blue-700"
          >
            <Plus className="w-5 h-5 mr-2" />
            Nova Comissão
          </Button>
        </div>

        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Profissional</TableHead>
                <TableHead>Tipo de Comissão</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Data Início</TableHead>
                <TableHead>Data Fim</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-center">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {comissoes.length > 0 ? comissoes.map(comissao => (
                <TableRow key={comissao.id}>
                  <TableCell className="font-medium">{getProfessionalName(comissao.professional_id)}</TableCell>
                  <TableCell>{getTipoComissaoLabel(comissao.tipo_comissao)}</TableCell>
                  <TableCell className="font-semibold text-green-600">
                    R$ {comissao.valor_comissao.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    {comissao.tipo_comissao === "por_atendimento" && " / atendimento"}
                    {comissao.tipo_comissao === "por_mes" && " / mês"}
                  </TableCell>
                  <TableCell>{format(new Date(comissao.data_inicio), "dd/MM/yyyy", { locale: ptBR })}</TableCell>
                  <TableCell>{comissao.data_fim ? format(new Date(comissao.data_fim), "dd/MM/yyyy", { locale: ptBR }) : "—"}</TableCell>
                  <TableCell>
                    <Badge className={comissao.ativo ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                      {comissao.ativo ? "Ativa" : "Inativa"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-2">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleOpenForm(comissao)}
                        className="text-blue-600"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => handleDeleteComissao(comissao.id)}
                        className="text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              )) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    <DollarSign className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-500">Nenhuma comissão configurada</p>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>

        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingComissao ? "Editar Comissão" : "Nova Comissão"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Profissional *</Label>
                <Select 
                  value={formData.professional_id}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, professional_id: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um profissional" />
                  </SelectTrigger>
                  <SelectContent>
                    {professionals.map(prof => (
                      <SelectItem key={prof.id} value={prof.id}>
                        {prof.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Tipo de Comissão *</Label>
                <Select 
                  value={formData.tipo_comissao}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, tipo_comissao: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="por_atendimento">Por Atendimento</SelectItem>
                    <SelectItem value="por_mes">Por Mês (Salário)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Valor *</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.valor_comissao}
                  onChange={(e) => setFormData(prev => ({ ...prev, valor_comissao: e.target.value }))}
                />
                <p className="text-xs text-slate-500 mt-1">
                  {formData.tipo_comissao === "por_atendimento" ? "Valor por atendimento" : "Valor mensal fixo"}
                </p>
              </div>

              <div>
                <Label>Data Início *</Label>
                <Input
                  type="date"
                  value={formData.data_inicio}
                  onChange={(e) => setFormData(prev => ({ ...prev, data_inicio: e.target.value }))}
                />
              </div>

              <div>
                <Label>Data Fim (opcional)</Label>
                <Input
                  type="date"
                  value={formData.data_fim}
                  onChange={(e) => setFormData(prev => ({ ...prev, data_fim: e.target.value }))}
                />
              </div>

              <div>
                <Label>Observações</Label>
                <Textarea
                  placeholder="Motivo da comissão, ajustes, etc..."
                  value={formData.observacoes}
                  onChange={(e) => setFormData(prev => ({ ...prev, observacoes: e.target.value }))}
                  className="h-20"
                />
              </div>

              <div className="flex gap-2 pt-4">
                <Button variant="outline" onClick={() => setShowForm(false)} className="flex-1">
                  Cancelar
                </Button>
                <Button onClick={handleSaveComissao} className="flex-1 bg-blue-600">
                  Salvar
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}