import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Mail, Lock, LogIn, AlertCircle } from "lucide-react";
import { Professional } from "@/entities/Professional";
import { AccessLog } from "@/entities/AccessLog";
import { createPageUrl } from "@/utils";

type ProfessionalLoginForm = { email: string; password: string };

export default function AcessoProfissionalPage() {
  const [formData, setFormData] = useState<ProfessionalLoginForm>({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleInputChange = (field: keyof ProfessionalLoginForm, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setError("");
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (!formData.email || !formData.password) {
      setError("Por favor, preencha todos os campos");
      setLoading(false);
      return;
    }

    try {
      // LOGIN DE PROFISSIONAL - busca em Professional
      const allProfessionals = await Professional.list();
      const professionalsByEmail = allProfessionals.filter(p => p.email === formData.email);

      if (professionalsByEmail.length === 0) {
        setError("Email de profissional não encontrado no sistema");
        setLoading(false);
        return;
      }

      const professionalExists = professionalsByEmail[0];

      if (professionalExists.password !== formData.password) {
        setError("Senha incorreta");
        setLoading(false);
        return;
      }

      // Recepcionista não pode acessar via página de profissional
      if (professionalExists.user_category === "profissional_recepcao") {
        setError("Este usuário é recepcionista e deve acessar pelo painel de Recepção.");
        setLoading(false);
        return;
      }

      if (professionalExists.registration_status === "pendente") {
        setError("Seu cadastro está aguardando aprovação da equipe administrativa.");
        setLoading(false);
        return;
      }

      if (professionalExists.registration_status === "rejeitado") {
        setError("Seu cadastro foi rejeitado. Entre em contato com a administração.");
        setLoading(false);
        return;
      }

      const validProfessional = professionalsByEmail.find(p =>
        p.password === formData.password && p.status === "ativo"
      );

      if (!validProfessional) {
        setError(`Seu acesso está inativo (Status: ${professionalExists.status}). Fale com a clínica.`);
        setLoading(false);
        return;
      }

      console.log("Login de profissional bem-sucedido para:", validProfessional.full_name);

      // Atualiza último login
      await Professional.update(validProfessional.id, { 
        last_login: new Date().toISOString() 
      });

      // Registra no histórico de acesso
      try {
        await AccessLog.create({
          clinica_id: validProfessional.clinic_ids?.[0] || "",
          usuario_id: validProfessional.email,
          tipo_recurso: "profissional",
          recurso_id: validProfessional.id,
          acao: "login",
          status: "sucesso",
          timestamp: new Date().toISOString()
        });
      } catch (logError) {
        console.error("Erro ao registrar acesso:", logError);
      }

      // Salva na sessão
      const sessionData = {
        ...validProfessional,
        user_type: 'professional'
      };
      sessionStorage.setItem('professional_user', JSON.stringify(sessionData));

      // Redireciona para dashboard do profissional
      navigate(createPageUrl('ProfessionalDashboard'));

    } catch (err: unknown) {
      console.error("Erro no login do profissional:", err);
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
              Acesso do Profissional
            </p>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="seu@email.com"
                    value={formData.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                    className="pl-10 h-12 text-base"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="Sua senha"
                    value={formData.password}
                    onChange={(e) => handleInputChange("password", e.target.value)}
                    className="pl-10 h-12 text-base"
                    required
                  />
                </div>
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

            <div className="mt-6 p-4 rounded-lg bg-emerald-50">
              <p className="text-sm mb-2 text-[#007066]">
                👨‍⚕️ Acesso para Profissionais
              </p>
              <p className="text-xs text-[#007066]">
                Use o email e senha cadastrados para acessar seus agendamentos e atendimentos.
              </p>
            </div>

            <div className="mt-4 space-y-3">
              <p className="text-center text-sm text-slate-600">Você é recepcionista?</p>
              <Button
                type="button"
                onClick={() => navigate(createPageUrl('AcessoRecepcao'))}
                className="w-full bg-orange-600 hover:bg-orange-700 text-white"
              >
                📞 Acessar Recepção
              </Button>

              <p className="text-center text-sm text-slate-600">Novo profissional?</p>
              <Button
                type="button"
                onClick={() => navigate(createPageUrl('CadastroProfissionalSaude'))}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                ✍️ Cadastrar como Profissional
              </Button>
            </div>

          </CardContent>
        </Card>
      </div>
    </div>
  );
}