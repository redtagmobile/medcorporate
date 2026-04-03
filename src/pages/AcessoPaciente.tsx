import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { User, LogIn, AlertCircle, UserPlus } from "lucide-react";
import { Patient } from "@/entities/Patient";
import { Clinic } from "@/entities/Clinic";
import { createPageUrl } from "@/utils";

type PatientLoginForm = { cpf: string };

export default function AcessoPacientePage() {
  const [formData, setFormData] = useState<PatientLoginForm>({ cpf: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleInputChange = (field: keyof PatientLoginForm, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setError("");
  };

  const cleanCPF = (cpf: string) => {
    return cpf.replace(/\D/g, ''); // Remove tudo que não é dígito
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (!formData.cpf) {
      setError("Por favor, preencha o campo CPF");
      setLoading(false);
      return;
    }

    try {
      const cleanedInputCPF = cleanCPF(formData.cpf);
      const allPatients = await Patient.list();
      const patientsByCPF = allPatients.filter(p => cleanCPF(p.cpf || '') === cleanedInputCPF);

      if (patientsByCPF.length === 0) {
        setError("CPF não encontrado no sistema. Verifique se está digitado corretamente ou se foi cadastrado pela clínica.");
        setLoading(false);
        return;
      }

      // Encontra o primeiro paciente ativo com o CPF
      const validPatient = patientsByCPF.find(p => p.status === "ativo");

      if (!validPatient) {
        setError(`Seu acesso está inativo. Entre em contato com a clínica.`);
        setLoading(false);
        return;
      }

      // Verifica se a clínica está ativa
      const clinics = await Clinic.filter({ id: validPatient.clinic_id });
      if (clinics.length === 0 || clinics[0].status !== 'active') {
        setError("A clínica associada não está ativa. Contate o suporte.");
        setLoading(false);
        return;
      }

      const clinic = clinics[0];

      // Salva na sessão
      const sessionData = {
        ...validPatient,
        clinic_name: clinic.name,
        user_type: 'patient'
      };
      sessionStorage.setItem('patient_user', JSON.stringify(sessionData));

      navigate(createPageUrl('PatientDashboard'));

    } catch (err: unknown) {
      console.error("Erro no login do paciente:", err);
      const msg = err instanceof Error ? err.message : String(err);
      setError(`Ocorreu um erro inesperado: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="shadow-2xl border-0 bg-white/95 backdrop-blur">
          <CardHeader className="text-center pb-8">
            <img 
              src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692d8e32fd87168d02aa0b4d/99c649482_Medcorporate.png" 
              alt="MED Corporate" 
              className="w-24 h-24 object-contain mx-auto mb-6"
            />
            <CardTitle className="text-3xl font-bold text-gray-900 mb-2">
              MED Corporate
            </CardTitle>
            <p className="text-gray-500">
              Acesse seus agendamentos e documentos
            </p>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="cpf">CPF</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <Input
                    id="cpf"
                    type="text"
                    placeholder="Digite seu CPF"
                    value={formData.cpf}
                    onChange={(e) => handleInputChange("cpf", e.target.value)}
                    className="pl-10 h-12 text-base"
                    required
                  />
                </div>
                <p className="text-xs text-gray-500">
                  Digite apenas números ou com formatação (000.000.000-00)
                </p>
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button
                type="submit"
                className="w-full h-12 bg-gradient-to-r from-[#007066] to-[#005a52] hover:from-[#005a52] hover:to-[#004a44] text-white font-medium shadow-lg hover:shadow-xl transition-all duration-300"
                disabled={loading}
              >
                {loading ? (
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2" />
                ) : (
                  <LogIn className="w-5 h-5 mr-2" />
                )}
                {loading ? "Entrando..." : "Entrar"}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-gray-600 mb-3">Ainda não tem cadastro?</p>
              <Link to={createPageUrl("CadastroPaciente")}>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-12 border-[#007066] text-[#007066] hover:bg-emerald-50"
                >
                  <UserPlus className="w-5 h-5 mr-2" />
                  Criar minha conta
                </Button>
              </Link>
            </div>

            <div className="mt-6 p-4 bg-emerald-50 rounded-lg">
              <p className="text-sm text-[#007066] mb-2">👤 Para Pacientes</p>
              <p className="text-xs text-[#007066]">
                Use seu CPF para acessar seus agendamentos, receitas e atestados.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}