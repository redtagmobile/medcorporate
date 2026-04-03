import { useState, useEffect, type ComponentProps } from "react";
import { AnamneseModel } from "@/entities/AnamneseModel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  FileText, 
  Plus, 
  Edit, 
  Eye, 
  Copy,
  Trash2,
  Search,
  Filter
} from "lucide-react";

import ModeloAnamneseForm from "../components/clinic/ModeloAnamneseForm";
import ModeloAnamneseViewer, { type ModeloAnamneseData } from "../components/clinic/ModeloAnamneseViewer";

type ClinicUser = { id?: string; clinic_id?: string };
type AnamneseModelo = { id: string } & ModeloAnamneseData;
type ModeloFormProp = ComponentProps<typeof ModeloAnamneseForm>["modelo"];

export default function ModelosAnamnese() {
  const [modelos, setModelos] = useState<AnamneseModelo[]>([]);
  const [user, setUser] = useState<ClinicUser | null>(null);
  const [loading, setLoading] = useState(true);

  const [showForm, setShowForm] = useState(false);
  const [editingModelo, setEditingModelo] = useState<AnamneseModelo | null>(null);
  const [showViewer, setShowViewer] = useState(false);
  const [viewingModelo, setViewingModelo] = useState<AnamneseModelo | null>(null);
  
  // Filtros
  const [searchTerm, setSearchTerm] = useState("");
  const [specialtyFilter, setSpecialtyFilter] = useState("all");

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
        const modelosData = (await AnamneseModel.filter(
          { clinic_id: sessionUser.clinic_id },
          "-created_date"
        )) as AnamneseModelo[];
        setModelos(modelosData);
      }
    } catch (error) {
      console.error("Erro ao carregar modelos:", error);
    }
    setLoading(false);
  };

  const handleSaveModelo = async (modeloData: Record<string, unknown>) => {
    try {
      if (!user?.clinic_id) return;
      const dataWithClinic = {
        ...modeloData,
        clinic_id: user.clinic_id,
        created_by: user.id,
      };

      if (editingModelo) {
        await AnamneseModel.update(editingModelo.id, dataWithClinic);
      } else {
        await AnamneseModel.create(dataWithClinic);
      }
      
      setShowForm(false);
      setEditingModelo(null);
      loadData();
    } catch (error) {
      console.error("Erro ao salvar modelo:", error);
    }
  };

  const handleEditModelo = (modelo: AnamneseModelo) => {
    setEditingModelo(modelo);
    setShowForm(true);
  };

  const handleViewModelo = (modelo: AnamneseModelo) => {
    setViewingModelo(modelo);
    setShowViewer(true);
  };

  const handleDuplicateModelo = async (modelo: AnamneseModelo) => {
    const duplicatedModelo = {
      ...modelo,
      name: `${modelo.name} - Cópia`,
      id: undefined,
      created_date: undefined,
      updated_date: undefined,
    };

    try {
      if (!user?.clinic_id) return;
      await AnamneseModel.create({
        ...duplicatedModelo,
        clinic_id: user.clinic_id,
        created_by: user.id,
      } as Record<string, unknown>);
      loadData();
    } catch (error) {
      console.error("Erro ao duplicar modelo:", error);
    }
  };

  const handleDeleteModelo = async (modeloId: string) => {
    if (confirm("Tem certeza que deseja excluir este modelo? Esta ação não pode ser desfeita.")) {
      try {
        await AnamneseModel.delete(modeloId);
        loadData();
      } catch (error) {
        console.error("Erro ao excluir modelo:", error);
      }
    }
  };

  const filteredModelos = modelos.filter((modelo) => {
    const matchesSearch =
      (modelo.name ?? "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (modelo.specialty ?? "").toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSpecialty = specialtyFilter === "all" || modelo.specialty === specialtyFilter;
    return matchesSearch && matchesSpecialty;
  });

  const specialties = [...new Set(modelos.map((m) => m.specialty).filter((s): s is string => Boolean(s)))];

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
              Modelos de Anamnese
            </h1>
            <p className="text-slate-600">
              Crie e gerencie modelos de anamnese por especialidade
            </p>
          </div>
          <Button
            onClick={() => {
              setEditingModelo(null);
              setShowForm(true);
            }}
            className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg"
          >
            <Plus className="w-5 h-5 mr-2" />
            Novo Modelo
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
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label>Buscar</Label>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Nome do modelo ou especialidade..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div>
              <Label>Especialidade</Label>
              <Select value={specialtyFilter} onValueChange={setSpecialtyFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Todas as especialidades" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as especialidades</SelectItem>
                  {specialties.map(specialty => (
                    <SelectItem key={specialty} value={specialty}>
                      {specialty}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Grid de Modelos */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredModelos.map((modelo) => (
            <Card key={modelo.id} className="shadow-lg hover:shadow-xl transition-all duration-300">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{modelo.name}</CardTitle>
                    <Badge className="mt-2 bg-blue-100 text-blue-800">
                      {modelo.specialty}
                    </Badge>
                  </div>
                  <Badge className={modelo.is_active ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                    {modelo.is_active ? "Ativo" : "Inativo"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {modelo.description && (
                  <p className="text-sm text-slate-600 line-clamp-2">{modelo.description}</p>
                )}
                
                <div className="text-sm text-slate-500">
                  <p>{modelo.sections?.length || 0} seções</p>
                  <p>
                    {modelo.sections?.reduce(
                      (total, section) => total + (section.questions?.length || 0),
                      0
                    ) || 0}{" "}
                    perguntas
                  </p>
                </div>

                <div className="flex justify-between items-center pt-4 border-t">
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleViewModelo(modelo)}
                      className="text-blue-600 hover:text-blue-700"
                      title="Visualizar"
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditModelo(modelo)}
                      className="text-orange-600 hover:text-orange-700"
                      title="Editar"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDuplicateModelo(modelo)}
                      className="text-green-600 hover:text-green-700"
                      title="Duplicar"
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteModelo(modelo.id)}
                      className="text-red-600 hover:text-red-700"
                      title="Excluir"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredModelos.length === 0 && (
          <div className="text-center py-12">
            <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-600 mb-2">
              Nenhum modelo encontrado
            </h3>
            <p className="text-slate-500">
              {searchTerm || specialtyFilter !== "all"
                ? "Tente ajustar os filtros de busca"
                : "Crie seu primeiro modelo de anamnese"
              }
            </p>
          </div>
        )}

        {/* Form Dialog */}
        <Dialog open={showForm} onOpenChange={setShowForm}>
          <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingModelo ? "Editar Modelo" : "Novo Modelo de Anamnese"}
              </DialogTitle>
            </DialogHeader>
            <ModeloAnamneseForm
              modelo={editingModelo as ModeloFormProp}
              onSave={handleSaveModelo}
              onCancel={() => {
                setShowForm(false);
                setEditingModelo(null);
              }}
            />
          </DialogContent>
        </Dialog>

        {/* Viewer Dialog */}
        <Dialog open={showViewer} onOpenChange={setShowViewer}>
          <DialogContent className="max-w-4xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle>Visualizar Modelo</DialogTitle>
            </DialogHeader>
            {viewingModelo && (
              <ModeloAnamneseViewer
                modelo={viewingModelo}
                onClose={() => setShowViewer(false)}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}