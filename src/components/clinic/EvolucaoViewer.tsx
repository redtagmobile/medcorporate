import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Pencil, X, User, Calendar, FileText } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export type EvolucaoViewerData = {
  title?: string;
  status?: string;
  patientName?: string;
  professionalName?: string;
  evolution_date: string;
  content?: string;
};

export type EvolucaoViewerProps = {
  evolucao: EvolucaoViewerData;
  onEdit: () => void;
  onClose: () => void;
};

export default function EvolucaoViewer({
  evolucao,
  onEdit,
  onClose,
}: EvolucaoViewerProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">
            {evolucao.title || "Evolução sem título"}
          </h2>
          <Badge
            className={
              evolucao.status === "finalizado"
                ? "bg-green-100 text-green-800"
                : "bg-yellow-100 text-yellow-800"
            }
          >
            {evolucao.status === "finalizado" ? "Finalizado" : "Rascunho"}
          </Badge>
        </div>
      </div>

      <Separator />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Informações</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2 text-slate-700">
            <User className="w-4 h-4 text-slate-500" />
            <span className="font-medium">Paciente:</span>
            <span>{evolucao.patientName}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-700">
            <User className="w-4 h-4 text-slate-500" />
            <span className="font-medium">Profissional:</span>
            <span>{evolucao.professionalName}</span>
          </div>
          <div className="flex items-center gap-2 text-slate-700">
            <Calendar className="w-4 h-4 text-slate-500" />
            <span className="font-medium">Data:</span>
            <span>
              {format(
                new Date(evolucao.evolution_date),
                "dd/MM/yyyy 'às' HH:mm",
                { locale: ptBR }
              )}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Conteúdo da Evolução
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-slate-50 rounded-lg p-4 whitespace-pre-wrap text-slate-700">
            {evolucao.content}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button variant="outline" onClick={onClose}>
          <X className="w-4 h-4 mr-2" />
          Fechar
        </Button>
        <Button
          onClick={onEdit}
          className="bg-gradient-to-r from-blue-600 to-blue-700"
        >
          <Pencil className="w-4 h-4 mr-2" />
          Editar
        </Button>
      </div>
    </div>
  );
}
