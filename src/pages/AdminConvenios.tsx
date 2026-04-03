import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Edit, Trash2, Building2, X, Check } from "lucide-react";
import { Clinic } from "@/entities/Clinic";
import { ConvenioEmpresa } from "@/entities/ConvenioEmpresa";

type ClinicRow = { id: string; name?: string };

type ConvenioFormState = {
  nome_empresa: string;
  cnpj_empresa: string;
  contato_empresa: string;
  clinica_ids: string[];
  descricao: string;
  regras: string;
};

type ConvenioRow = {
  id: string;
  nome_empresa?: string;
  clinica_ids?: string[];
  clinica_id?: string;
  cnpj_empresa?: string;
  contato_empresa?: string;
  descricao?: string;
  regras?: string;
};

const emptyForm: ConvenioFormState = {
  nome_empresa: "",
  cnpj_empresa: "",
  contato_empresa: "",
  clinica_ids: [],
  descricao: "",
  regras: "",
};

export default function AdminConvenios() {
  const [convenios, setConvenios] = useState<ConvenioRow[]>([]);
  const [clinicas, setClinicas] = useState<ClinicRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterClinica, setFilterClinica] = useState("todas");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<ConvenioFormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [clinicasList, conveniosList] = await Promise.all([
        Clinic.list(),
        ConvenioEmpresa.list(),
      ]);
      setClinicas(clinicasList as ClinicRow[]);
      setConvenios(conveniosList as ConvenioRow[]);
    } catch (error: unknown) {
      console.error("Erro ao carregar dados:", error);
    } finally {
      setLoading(false);
    }
  };

  const getClinicName = (id: string) => clinicas.find((c) => c.id === id)?.name || "—";

  const toggleClinica = (id: string) => {
    setFormData((prev) => {
      const ids = prev.clinica_ids || [];
      if (ids.includes(id)) {
        return { ...prev, clinica_ids: ids.filter((i: string) => i !== id) };
      } else {
        return { ...prev, clinica_ids: [...ids, id] };
      }
    });
  };

  const resetForm = () => {
    setFormData(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (conv: ConvenioRow) => {
    setFormData({
      nome_empresa: conv.nome_empresa || "",
      cnpj_empresa: conv.cnpj_empresa || "",
      contato_empresa: conv.contato_empresa || "",
      clinica_ids: conv.clinica_ids || (conv.clinica_id ? [conv.clinica_id] : []),
      descricao: conv.descricao || "",
      regras: conv.regras || "",
    });
    setEditingId(conv.id);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!formData.nome_empresa || !formData.clinica_ids || formData.clinica_ids.length === 0) {
      alert("Preencha os campos obrigatórios: Nome da Empresa e ao menos uma Clínica.");
      return;
    }
    setSaving(true);
    try {
      const data = {
        ...formData,
        clinica_id: formData.clinica_ids[0], // mantém compatibilidade
        data_solicitacao: new Date().toISOString().split('T')[0],
        status: "aprovado",
        ativo: true,
      };
      if (editingId) {
        await ConvenioEmpresa.update(editingId, data);
      } else {
        await ConvenioEmpresa.create(data);
      }
      await loadData();
      resetForm();
    } catch (error: unknown) {
      console.error("Erro ao salvar convênio:", error);
      alert("Erro ao salvar o convênio.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja deletar este convênio?")) return;
    await ConvenioEmpresa.delete(id);
    setConvenios((prev) => prev.filter((c) => c.id !== id));
  };

  const filtered = convenios.filter((c) => {
    const ids = c.clinica_ids || (c.clinica_id ? [c.clinica_id] : []);
    const matchSearch =
      c.nome_empresa?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ids.some((id: string) => getClinicName(id).toLowerCase().includes(searchTerm.toLowerCase()));
    const matchClinica = filterClinica === "todas" || ids.includes(filterClinica);
    return matchSearch && matchClinica;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#007066]"></div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Convênios com Empresas</h1>
          <p className="text-slate-600 mt-1">Cadastre e gerencie convênios das clínicas com empresas parceiras</p>
        </div>
        <Button onClick={() => {setFormData(emptyForm); setEditingId(null); setShowForm(true);}} className="bg-[#007066] hover:bg-[#005a52]">
          <Plus className="w-4 h-4 mr-2" /> Novo Convênio
        </Button>
      </div>

      {/* Formulário */}
      {showForm && (
        <Card className="mb-6 border-[#007066]">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>{editingId ? "Editar Convênio" : "Novo Convênio"}</CardTitle>
            <Button variant="ghost" size="icon" onClick={resetForm}><X className="w-4 h-4" /></Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Nome da Empresa *</Label>
              <Input value={formData.nome_empresa} onChange={e => setFormData({...formData, nome_empresa: e.target.value})} placeholder="Nome da empresa" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>CNPJ da Empresa</Label>
                <Input value={formData.cnpj_empresa} onChange={e => setFormData({...formData, cnpj_empresa: e.target.value})} placeholder="00.000.000/0000-00" />
              </div>
              <div>
                <Label>Contato</Label>
                <Input value={formData.contato_empresa} onChange={e => setFormData({...formData, contato_empresa: e.target.value})} placeholder="Telefone ou email" />
              </div>
            </div>

            <div>
              <Label>Clínicas Parceiras *</Label>
              <div className="border rounded-md p-2 space-y-1 max-h-48 overflow-y-auto mt-1">
                {clinicas.map(c => {
                  const selected = (formData.clinica_ids || []).includes(c.id);
                  return (
                    <div
                      key={c.id}
                      onClick={() => toggleClinica(c.id)}
                      className={`flex items-center justify-between px-3 py-2 rounded cursor-pointer transition-colors ${selected ? "bg-[#007066]/10 text-[#007066]" : "hover:bg-slate-50"}`}
                    >
                      <span className="text-sm">{c.name}</span>
                      {selected && <Check className="w-4 h-4 text-[#007066]" />}
                    </div>
                  );
                })}
              </div>
              {(formData.clinica_ids || []).length > 0 && (
                <p className="text-xs text-slate-500 mt-1">{formData.clinica_ids.length} clínica(s) selecionada(s)</p>
              )}
            </div>

            <div>
              <Label>Descrição</Label>
              <Textarea value={formData.descricao} onChange={e => setFormData({...formData, descricao: e.target.value})} placeholder="Descreva os benefícios do convênio" rows={3} />
            </div>

            <div>
              <Label>Regras e Condições</Label>
              <Textarea value={formData.regras} onChange={e => setFormData({...formData, regras: e.target.value})} placeholder="Regras e condições de uso" rows={3} />
            </div>

            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={resetForm}>Cancelar</Button>
              <Button onClick={handleSave} disabled={saving} className="bg-[#007066] hover:bg-[#005a52]">
                {saving ? "Salvando..." : editingId ? "Atualizar" : "Salvar Convênio"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filtros */}
      <div className="mb-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Buscar por convênio, empresa ou clínica..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={filterClinica} onValueChange={setFilterClinica}>
          <SelectTrigger>
            <SelectValue placeholder="Filtrar por clínica" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todas">Todas as Clínicas</SelectItem>
            {clinicas.map(c => (
              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Lista */}
      <div className="grid gap-4">
        {filtered.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Building2 className="w-12 h-12 text-slate-400 mb-4" />
              <p className="text-slate-600 text-center">
                {searchTerm || filterClinica !== "todas" ? "Nenhum convênio encontrado" : "Nenhum convênio cadastrado"}
              </p>
            </CardContent>
          </Card>
        ) : (
          filtered.map((conv) => (
            <Card key={conv.id} className="hover:shadow-lg transition-shadow">
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-xl font-semibold text-slate-900">{conv.nome_empresa}</h3>
                          <Badge className="bg-green-100 text-green-800">Ativo</Badge>
                          {(() => { const ids = conv.clinica_ids || (conv.clinica_id ? [conv.clinica_id] : []); return ids.length > 0 ? <Badge className="bg-blue-100 text-blue-800 border border-blue-200 font-semibold">{ids.length} Clínica{ids.length > 1 ? 's' : ''}</Badge> : null; })()}
                        </div>
                    <div className="space-y-1 text-sm text-slate-600">
                     <p><span className="font-medium">Empresa:</span> {conv.nome_empresa}</p>
                      {conv.cnpj_empresa && <p><span className="font-medium">CNPJ:</span> {conv.cnpj_empresa}</p>}
                      {conv.contato_empresa && <p><span className="font-medium">Contato:</span> {conv.contato_empresa}</p>}
                      {conv.descricao && <p><span className="font-medium">Descrição:</span> {conv.descricao}</p>}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="icon" onClick={() => handleEdit(conv)} className="hover:bg-blue-50">
                      <Edit className="w-4 h-4 text-blue-600" />
                    </Button>
                    <Button variant="outline" size="icon" onClick={() => handleDelete(conv.id)} className="hover:bg-red-50">
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}