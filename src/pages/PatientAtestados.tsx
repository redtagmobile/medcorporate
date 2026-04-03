import { useState, useEffect } from "react";
import { Atestado } from "@/entities/Atestado";
import { Professional } from "@/entities/Professional";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FileCheck, Download } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import AtestadoViewer from "../components/clinic/AtestadoViewer";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type PatientSession = {
  id?: string;
  clinic_id?: string;
  full_name?: string;
  clinic_name?: string;
} & Record<string, unknown>;

type ProfessionalRow = {
  id?: string;
  full_name?: string;
  crm?: string;
} & Record<string, unknown>;

type AtestadoRow = {
  id?: string;
  professional_id?: string;
  issue_date?: string;
  attest_type?: string;
  professionalName?: string;
} & Record<string, unknown>;

export default function PatientAtestados() {
  const [atestados, setAtestados] = useState<AtestadoRow[]>([]);
  const [patient, setPatient] = useState<PatientSession | null>(null);
  const [professionals, setProfessionals] = useState<ProfessionalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewingAtestado, setViewingAtestado] = useState<AtestadoRow | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const raw = sessionStorage.getItem("patient_user");
        const sessionUser = raw ? (JSON.parse(raw) as PatientSession) : null;
        setPatient(sessionUser);
        if (sessionUser?.id && sessionUser?.clinic_id) {
          const [atestadosData, professionalsData] = await Promise.all([
            Atestado.filter({ patient_id: sessionUser.id, status: "assinado" }, "-issue_date"),
            Professional.filter({ clinic_id: sessionUser.clinic_id }),
          ]);

          const enrichedAtestados = (atestadosData as AtestadoRow[]).map((atestado) => ({
            ...atestado,
            professionalName:
              (professionalsData as ProfessionalRow[]).find((p) => p.id === atestado.professional_id)
                ?.full_name || "N/A",
          }));
          setAtestados(enrichedAtestados);
          setProfessionals(professionalsData as ProfessionalRow[]);
        }
      } catch (error: unknown) {
        console.error("Erro ao carregar atestados:", error);
      }
      setLoading(false);
    };
    loadData();
  }, []);

  const handleViewAtestado = (atestado: AtestadoRow) => {
    const professional = professionals.find((p) => p.id === atestado.professional_id);
    const fullAtestadoData = {
        ...atestado,
        patientName: patient?.full_name || "Paciente",
        professionalName: professional?.full_name || "Profissional",
        professionalCrm: professional?.crm || "N/A"
    };
    setViewingAtestado(fullAtestadoData);
  };

  const getTypeName = (type: string | undefined) => {
    const types = { comparecimento: "Comparecimento", afastamento: "Afastamento", acompanhamento: "Acompanhamento" };
    if (!type) return "N/A";
    return types[type as keyof typeof types] || type;
  };

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-4xl font-bold text-slate-800 mb-8">Meus Atestados</h1>
        {loading ? <p>Carregando...</p> : atestados.length > 0 ? (
          <div className="space-y-4">
            {atestados.map(atestado => (
              <Card key={atestado.id} className="shadow-md">
                <CardContent className="p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <p className="font-bold text-lg text-slate-800">{getTypeName(atestado.attest_type)}</p>
                    <p className="text-slate-600">Emitido por: {atestado.professionalName}</p>
                    <p className="text-sm text-slate-500">
                      Data: {format(new Date(atestado.issue_date + 'T00:00:00'), "dd/MM/yyyy", { locale: ptBR })}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => handleViewAtestado(atestado)}>
                    <Download className="w-4 h-4 mr-2" />
                    Visualizar/Baixar
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-slate-50 rounded-lg">
            <FileCheck className="w-16 h-16 mx-auto text-slate-400 mb-4" />
            <h3 className="text-xl font-semibold text-slate-700">Nenhum atestado encontrado</h3>
            <p className="text-slate-500 mt-2">Você não possui atestados assinados.</p>
          </div>
        )}
      </div>
      <Dialog open={!!viewingAtestado} onOpenChange={() => setViewingAtestado(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Visualizar Atestado</DialogTitle>
          </DialogHeader>
          <AtestadoViewer 
            atestado={viewingAtestado} 
            clinic={{name: patient?.clinic_name}} 
            onClose={() => setViewingAtestado(null)} 
            readOnly={true}
            userType="patient"
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}