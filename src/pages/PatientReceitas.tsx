import { useState, useEffect } from "react";
import { Receita } from "@/entities/Receita";
import { Professional } from "@/entities/Professional";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Pill, Download } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import ReceitaViewer from "../components/clinic/ReceitaViewer";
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

type ReceitaRow = {
  id?: string;
  professional_id?: string;
  prescription_date?: string;
  professionalName?: string;
} & Record<string, unknown>;

export default function PatientReceitas() {
  const [receitas, setReceitas] = useState<ReceitaRow[]>([]);
  const [patient, setPatient] = useState<PatientSession | null>(null);
  const [professionals, setProfessionals] = useState<ProfessionalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewingReceita, setViewingReceita] = useState<ReceitaRow | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const raw = sessionStorage.getItem("patient_user");
        const sessionUser = raw ? (JSON.parse(raw) as PatientSession) : null;
        setPatient(sessionUser);
        if (sessionUser?.id && sessionUser?.clinic_id) {
          const [receitasData, professionalsData] = await Promise.all([
            Receita.filter({ patient_id: sessionUser.id, status: "assinada" }, "-prescription_date"),
            Professional.filter({ clinic_id: sessionUser.clinic_id }),
          ]);

          const enrichedReceitas = (receitasData as ReceitaRow[]).map((receita) => ({
            ...receita,
            professionalName:
              (professionalsData as ProfessionalRow[]).find((p) => p.id === receita.professional_id)
                ?.full_name || "N/A",
          }));
          setReceitas(enrichedReceitas);
          setProfessionals(professionalsData as ProfessionalRow[]);
        }
      } catch (error: unknown) {
        console.error("Erro ao carregar receitas:", error);
      }
      setLoading(false);
    };
    loadData();
  }, []);

  const handleViewReceita = (receita: ReceitaRow) => {
    const professional = professionals.find((p) => p.id === receita.professional_id);
    const fullReceitaData = {
      ...receita,
      patientName: patient?.full_name || "Paciente",
      professionalName: professional?.full_name || "Profissional",
      professionalCrm: professional?.crm || "N/A"
    };
    setViewingReceita(fullReceitaData);
  };

  return (
    <div className="p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-4xl font-bold text-slate-800 mb-8">Minhas Receitas</h1>
        {loading ? <p>Carregando...</p> : receitas.length > 0 ? (
          <div className="space-y-4">
            {receitas.map(receita => (
              <Card key={receita.id} className="shadow-md">
                <CardContent className="p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <p className="font-bold text-lg text-slate-800">
                      Receita de {format(new Date(receita.prescription_date + 'T00:00:00'), "dd/MM/yyyy", { locale: ptBR })}
                    </p>
                    <p className="text-slate-600">Prescrita por: {receita.professionalName}</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => handleViewReceita(receita)}>
                    <Download className="w-4 h-4 mr-2" />
                    Visualizar/Baixar
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-slate-50 rounded-lg">
            <Pill className="w-16 h-16 mx-auto text-slate-400 mb-4" />
            <h3 className="text-xl font-semibold text-slate-700">Nenhuma receita encontrada</h3>
            <p className="text-slate-500 mt-2">Você não possui receitas assinadas.</p>
          </div>
        )}
      </div>
       <Dialog open={!!viewingReceita} onOpenChange={() => setViewingReceita(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Visualizar Receita</DialogTitle>
          </DialogHeader>
          <ReceitaViewer 
            receita={viewingReceita} 
            clinic={{name: patient?.clinic_name}} 
            onClose={() => setViewingReceita(null)} 
            readOnly={true} 
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
