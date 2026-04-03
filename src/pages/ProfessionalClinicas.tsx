import { useState, useEffect } from "react";
import { Professional } from "@/entities/Professional";
import { Clinic } from "@/entities/Clinic";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Building2, MapPin, Phone, Mail, Globe } from "lucide-react";

type ClinicCard = {
  id: string;
  name?: string;
  nickname?: string;
  photo_url?: string;
  city?: string;
  state_abbr?: string;
  phone?: string;
  email?: string;
  website_url?: string;
  status?: string;
};

export default function ProfessionalClinicas() {
  const [clinics, setClinics] = useState<ClinicCard[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      let sessionUser: { id?: string } | null = null;
      try {
        const raw = sessionStorage.getItem("professional_user");
        if (raw) sessionUser = JSON.parse(raw) as { id?: string };
      } catch {
        sessionUser = null;
      }
      if (!sessionUser?.id) return;

      const profList = await Professional.filter({ id: sessionUser.id });
      const profData = profList[0] as { clinic_ids?: string[] } | undefined;
      if (profData?.clinic_ids && profData.clinic_ids.length > 0) {
        const clinicsData = await Promise.all(
          profData.clinic_ids.map((id) => Clinic.filter({ id }))
        );
        setClinics(
          clinicsData.map((r) => r[0]).filter((c): c is ClinicCard => Boolean(c))
        );
      }
    } catch (error) {
      console.error("Erro ao carregar clínicas:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#007066]"></div>
      </div>
    );
  }

  return (
    <div className="p-8 bg-slate-50 min-h-full">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Minhas Clínicas</h1>
          <p className="text-slate-600">Clínicas onde você está cadastrado como profissional</p>
        </div>

        {clinics.length === 0 ? (
          <div className="text-center py-16">
            <Building2 className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-600 mb-2">Nenhuma clínica encontrada</h3>
            <p className="text-slate-500">Você ainda não está vinculado a nenhuma clínica.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {clinics.map(clinic => (
              <Card key={clinic.id} className="shadow-lg border-0 bg-white hover:shadow-xl transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    {clinic.photo_url ? (
                      <img src={clinic.photo_url} alt={clinic.name} className="w-12 h-12 rounded-xl object-contain border border-slate-100" />
                    ) : (
                      <div className="w-12 h-12 bg-gradient-to-r from-[#007066] to-[#005a52] rounded-xl flex items-center justify-center">
                        <Building2 className="w-6 h-6 text-white" />
                      </div>
                    )}
                    <div>
                      <CardTitle className="text-base">{clinic.nickname || clinic.name}</CardTitle>
                      {clinic.nickname && <p className="text-xs text-slate-500">{clinic.name}</p>}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-slate-600">
                  {(clinic.city || clinic.state_abbr) && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <span>{[clinic.city, clinic.state_abbr].filter(Boolean).join(" - ")}</span>
                    </div>
                  )}
                  {clinic.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <span>{clinic.phone}</span>
                    </div>
                  )}
                  {clinic.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <span>{clinic.email}</span>
                    </div>
                  )}
                  {clinic.website_url && (
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4 text-slate-400 flex-shrink-0" />
                      <a href={clinic.website_url} target="_blank" rel="noreferrer" className="text-[#007066] hover:underline truncate">
                        {clinic.website_url}
                      </a>
                    </div>
                  )}
                  <div className="pt-2">
                    <Badge className={clinic.status === "active" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>
                      {clinic.status === "active" ? "Ativa" : "Inativa"}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}