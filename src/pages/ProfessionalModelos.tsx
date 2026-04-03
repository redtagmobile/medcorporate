import { useState, useEffect } from "react";
import { AnamneseModel } from "@/entities/AnamneseModel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { 
  ClipboardList, 
  Eye
} from "lucide-react";

import ModeloAnamneseViewer, { type ModeloAnamneseData } from "../components/clinic/ModeloAnamneseViewer";

type ProfSession = { clinic_id?: string; id?: string };
type ModeloRow = { id: string; name?: string; specialty?: string; description?: string; sections?: { questions?: unknown[] }[] };

export default function ProfessionalModelos() {
  const [modelos, setModelos] = useState<ModeloRow[]>([]);
  const [, setProfessional] = useState<ProfSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [showViewer, setShowViewer] = useState(false);
  const [viewingModelo, setViewingModelo] = useState<ModeloAnamneseData | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      let sessionUser: ProfSession | null = null;
      try {
        const raw = sessionStorage.getItem("professional_user");
        if (raw) sessionUser = JSON.parse(raw) as ProfSession;
      } catch {
        sessionUser = null;
      }
      setProfessional(sessionUser);

      if (sessionUser?.clinic_id) {
        const modelosData = await AnamneseModel.filter(
          {
            clinic_id: sessionUser.clinic_id,
            is_active: true,
          },
          "-created_date"
        );

        setModelos(modelosData as ModeloRow[]);
      }
    } catch (error: unknown) {
      console.error("Erro ao carregar modelos:", error);
    }
    setLoading(false);
  };

  const handleViewModelo = (modelo: ModeloRow) => {
    setViewingModelo(modelo as ModeloAnamneseData);
    setShowViewer(true);
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">
            Modelos de Anamnese
          </h1>
          <p className="text-slate-600">
            Visualize os modelos disponíveis na sua clínica
          </p>
        </div>

        {/* Grid de Modelos */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {modelos.map((modelo) => (
            <Card key={modelo.id} className="shadow-lg hover:shadow-xl transition-all duration-300">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{modelo.name}</CardTitle>
                    <Badge className="mt-2 bg-purple-100 text-purple-800">
                      {modelo.specialty}
                    </Badge>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {modelo.description && (
                  <p className="text-sm text-slate-600 line-clamp-2">{modelo.description}</p>
                )}
                
                <div className="text-sm text-slate-500">
                  <p>{modelo.sections?.length || 0} seções</p>
                  <p>{modelo.sections?.reduce((total, section) => total + (section.questions?.length || 0), 0) || 0} perguntas</p>
                </div>

                <div className="flex justify-center pt-4 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleViewModelo(modelo)}
                    className="text-purple-600 hover:text-purple-700 border-purple-200 hover:bg-purple-50"
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    Visualizar Modelo
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {modelos.length === 0 && (
          <div className="text-center py-12">
            <ClipboardList className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-600 mb-2">
              Nenhum modelo encontrado
            </h3>
            <p className="text-slate-500">
              Não há modelos de anamnese ativos na sua clínica
            </p>
          </div>
        )}

        {/* Viewer Dialog */}
        <Dialog open={showViewer} onOpenChange={setShowViewer}>
          <DialogContent className="max-w-4xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle>Visualizar Modelo</DialogTitle>
            </DialogHeader>
            {viewingModelo && (
              <ModeloAnamneseViewer modelo={viewingModelo} onClose={() => setShowViewer(false)} />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}