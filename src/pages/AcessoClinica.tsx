import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Mail, Lock, LogIn, AlertCircle } from "lucide-react";
import { ClinicUser } from "@/entities/ClinicUser";
import { base44 } from "@/api/base44Client";
import { createPageUrl } from "@/utils";

type ClinicLoginForm = { email: string; password: string };

export default function AcessoClinicaPage() {
  const [formData, setFormData] = useState<ClinicLoginForm>({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [debugInfo, setDebugInfo] = useState("");
  const navigate = useNavigate();

  const handleInputChange = (field: keyof ClinicLoginForm, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setError("");
    setDebugInfo("");
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setDebugInfo("");

    if (!formData.email || !formData.password) {
      setError("Por favor, preencha todos os campos");
      setLoading(false);
      return;
    }

    try {
      console.log("=== INÍCIO DO LOGIN ===");
      console.log("Email digitado:", formData.email);
      console.log("Senha digitada:", formData.password);

      // Busca todos os usuários primeiro
      const allUsers = await ClinicUser.list();
      console.log("Total de usuários no sistema:", allUsers.length);
      console.log("Todos os usuários:", allUsers);

      // Filtra por email
      const usersByEmail = allUsers.filter(u => u.email === formData.email);
      console.log("Usuários com este email:", usersByEmail);
      setDebugInfo(`Encontrados ${usersByEmail.length} usuários com este email`);

      if (usersByEmail.length === 0) {
        console.log("Nenhum usuário encontrado com este email");
        setError("Email não encontrado no sistema");
        setLoading(false);
        return;
      }

      // Verifica senha e status
      const validUser = usersByEmail.find(u => {
        console.log(`Comparando senhas - Digitada: "${formData.password}" vs Salva: "${u.password}"`);
        console.log(`Status do usuário: ${u.status}`);
        return u.password === formData.password && u.status === "active";
      });

      console.log("Usuário válido encontrado:", validUser);

      if (validUser) {
        console.log("Login bem-sucedido!");
        
        // Atualiza último login
        await ClinicUser.update(validUser.id, { 
          last_login: new Date().toISOString() 
        });
        
        // Registra no histórico de acesso para clínica admin (não para recepção)
        if (!validUser.user_category || validUser.user_category !== 'recepcao') {
          try {
            await base44.entities.AccessLog.create({
              clinica_id: validUser.clinic_id,
              usuario_id: validUser.email,
              tipo_recurso: "clinica",
              recurso_id: validUser.clinic_id,
              acao: "login",
              status: "sucesso",
              timestamp: new Date().toISOString()
            });
          } catch (logError) {
            console.error("Erro ao registrar acesso:", logError);
          }
        }
        
        // Salva na sessão
        sessionStorage.setItem('clinic_user', JSON.stringify(validUser));
        
        // Redireciona conforme categoria
        if (validUser.user_category === 'recepcao') {
          navigate(createPageUrl('AcessoRecepcao'));
        } else {
          navigate(createPageUrl('ClinicDashboard'));
        }
      } else {
        const user = usersByEmail[0];
        if (user.status !== "active") {
          setError(`Usuário inativo. Status: ${user.status}`);
        } else {
          setError("Senha incorreta");
        }
      }
    } catch (err: unknown) {
      console.error("Erro no login:", err);
      const msg = err instanceof Error ? err.message : String(err);
      setError(`Erro no sistema: ${msg}`);
    }

    setLoading(false);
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
              Acesso ao Painel da Clínica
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

              {debugInfo && (
                <Alert>
                  <AlertDescription className="text-blue-600">{debugInfo}</AlertDescription>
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

            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-2">Para testar o sistema:</p>
              <p className="text-xs text-gray-500">
                1. Primeiro, crie uma clínica no painel de admin<br/>
                2. Use o email e senha que você definiu para o administrador
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}