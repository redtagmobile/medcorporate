import { useState, type FormEvent } from "react";
import { Professional } from "@/entities/Professional";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Search,
  UserCheck,
  Building2,
  Phone,
  Mail,
  CheckCircle,
} from "lucide-react";

export type VincularProfissionalFound = {
  id: string;
  cpf?: string;
  full_name?: string;
  specialty?: string;
  conselho_profissional?: string;
  crm?: string;
  phone?: string;
  email?: string;
  photo_url?: string | null;
  clinic_ids?: string[];
  user_category?: string;
  registration_status?: string;
};

export type VincularProfissionalFormProps = {
  clinicId: string;
  onSuccess: (p: VincularProfissionalFound) => void;
  onCancel: () => void;
};

export default function VincularProfissionalForm({
  clinicId,
  onSuccess,
  onCancel,
}: VincularProfissionalFormProps) {
  const [busca, setBusca] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [found, setFound] = useState<VincularProfissionalFound | null>(null);
  const [linking, setLinking] = useState(false);

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setFound(null);
    if (!busca.trim()) return;
    setLoading(true);

    const all = (await Professional.list()) as VincularProfissionalFound[];
    const match = all.find(
      (p) =>
        p.cpf?.replace(/\D/g, "") === busca.trim().replace(/\D/g, "") ||
        p.crm?.toLowerCase() === busca.trim().toLowerCase()
    );

    if (!match) {
      setError(
        "Nenhum profissional encontrado com esse CPF ou número de carteira."
      );
    } else if (match.user_category === "recepcao") {
      setError(
        "Este cadastro é de recepção. Use 'Novo Profissional' para cadastrar recepcionistas."
      );
    } else if (match.registration_status === "pendente") {
      setError(
        "Este profissional ainda está aguardando aprovação da administração."
      );
    } else if (match.registration_status === "rejeitado") {
      setError("Este profissional foi rejeitado pelo sistema.");
    } else {
      setFound(match);
    }
    setLoading(false);
  };

  const handleVincular = async () => {
    if (!found) return;
    setLinking(true);
    const currentClinicIds = found.clinic_ids || [];
    if (currentClinicIds.includes(clinicId)) {
      setError("Este profissional já está vinculado à sua clínica.");
      setLinking(false);
      return;
    }
    await Professional.update(found.id, {
      clinic_ids: [...currentClinicIds, clinicId],
      status: "ativo",
    });
    onSuccess(found);
    setLinking(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-slate-600 mb-4">
          Busque o profissional médico pelo <strong>CPF</strong> ou número da
          carteira profissional (CRM, CRO, CRP, etc.) para vinculá-lo à sua
          clínica.
        </p>
        <form onSubmit={(e) => void handleSearch(e)} className="flex gap-2">
          <div className="flex-1">
            <Label>CPF ou Número da Carteira Profissional</Label>
            <Input
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setError("");
                setFound(null);
              }}
              placeholder="Ex: 000.000.000-00 ou 12345/SP"
              className="mt-1"
            />
          </div>
          <div className="flex items-end">
            <Button
              type="submit"
              disabled={loading || !busca.trim()}
              className="bg-gradient-to-r from-[#007066] to-[#005a52] hover:from-[#005a52] hover:to-[#004a44]"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
              ) : (
                <Search className="w-4 h-4 mr-1" />
              )}
              Buscar
            </Button>
          </div>
        </form>
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {found ? (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-3">
            {found.photo_url ? (
              <img
                src={found.photo_url}
                alt={found.full_name}
                className="w-14 h-14 rounded-full object-cover border-2 border-emerald-200"
              />
            ) : (
              <div className="w-14 h-14 bg-gradient-to-r from-[#007066] to-[#005a52] rounded-full flex items-center justify-center">
                <UserCheck className="w-7 h-7 text-white" />
              </div>
            )}
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {found.full_name}
              </h3>
              <p className="text-sm text-[#007066]">{found.specialty}</p>
              <p className="text-xs text-slate-500">
                {found.conselho_profissional}: {found.crm}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="flex items-center gap-2 text-slate-600">
              <Phone className="w-4 h-4 text-slate-400" /> {found.phone || "-"}
            </div>
            <div className="flex items-center gap-2 text-slate-600">
              <Mail className="w-4 h-4 text-slate-400" /> {found.email || "-"}
            </div>
            {found.clinic_ids && found.clinic_ids.length > 0 ? (
              <div className="col-span-2 flex items-center gap-2 text-slate-600">
                <Building2 className="w-4 h-4 text-slate-400" />
                Já atende em {found.clinic_ids.length} clínica(s)
              </div>
            ) : null}
          </div>

          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={onCancel} className="flex-1">
              Cancelar
            </Button>
            <Button
              onClick={() => void handleVincular()}
              disabled={linking}
              className="flex-1 bg-gradient-to-r from-[#007066] to-[#005a52] hover:from-[#005a52] hover:to-[#004a44] text-white"
            >
              {linking ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
              ) : (
                <CheckCircle className="w-4 h-4 mr-2" />
              )}
              Vincular à Clínica
            </Button>
          </div>
        </div>
      ) : null}

      {!found && !error ? (
        <div className="flex justify-end">
          <Button variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
        </div>
      ) : null}
    </div>
  );
}
