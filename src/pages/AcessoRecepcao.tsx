import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Mail, Lock, AlertCircle } from "lucide-react";
import { createPageUrl } from "@/utils";
import { ClinicUser } from "@/entities/ClinicUser";
import { Clinic } from "@/entities/Clinic";
import { Professional } from "@/entities/Professional";

export default function AcessoRecepcao() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (!email || !password) {
      setError("Por favor, preencha todos os campos");
      setLoading(false);
      return;
    }

    try {
      // Primeiro tenta buscar em ClinicUser
      const allClinicUsers = await ClinicUser.list();
      const clinicUser = allClinicUsers.find(u => u.email?.toLowerCase() === email?.toLowerCase());

      if (clinicUser) {
        if (clinicUser.user_category !== "recepcao") {
          setError("Este usuário não tem acesso à recepção");
          setLoading(false);
          return;
        }

        if (clinicUser.password !== password) {
          setError("Senha incorreta");
          setLoading(false);
          return;
        }

        if (clinicUser.status !== "active") {
          setError("Usuário inativo");
          setLoading(false);
          return;
        }

        // Buscar dados da clínica
        const clinics = await Clinic.filter({ id: clinicUser.clinic_id });
        const clinic = clinics[0];

        // Salva dados de sessão e redireciona
        sessionStorage.setItem('clinic_user', JSON.stringify({
          ...clinicUser,
          clinic_name: clinic?.name,
          user_category: "recepcao"
        }));

        navigate(createPageUrl('Recepcao'));
        return;
      }

      // Se não encontrou em ClinicUser, tenta em Professional com user_category = 'profissional_recepcao'
      const allProfessionals = await Professional.list();
      const professional = allProfessionals.find(p => 
        p.email?.toLowerCase() === email?.toLowerCase() && p.user_category === 'profissional_recepcao'
      );

      if (!professional) {
        setError("Email não encontrado");
        setLoading(false);
        return;
      }

      if (professional.password !== password) {
        setError("Senha incorreta");
        setLoading(false);
        return;
      }

      if (professional.status !== "ativo") {
        setError("Usuário inativo");
        setLoading(false);
        return;
      }

      // Buscar a clínica do profissional (primeira clínica da lista)
      let clinic: Awaited<ReturnType<typeof Clinic.filter>>[0] | undefined;
      if (professional.clinic_ids && professional.clinic_ids.length > 0) {
        const clinics = await Clinic.filter({ id: professional.clinic_ids[0] });
        clinic = clinics[0];
      }

      // Salva dados de sessão e redireciona
      sessionStorage.setItem('clinic_user', JSON.stringify({
        id: professional.id,
        email: professional.email,
        full_name: professional.full_name,
        clinic_id: professional.clinic_ids?.[0] || "",
        clinic_name: clinic?.name,
        user_category: "recepcao",
        status: "active"
      }));

      navigate(createPageUrl('Recepcao'));
    } catch (err: unknown) {
      console.error("Erro:", err);
      setError("Erro ao fazer login");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="shadow-2xl border-0 bg-white/95">
          <CardHeader className="text-center pb-8">
            <img 
              src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692d8e32fd87168d02aa0b4d/99c649482_Medcorporate.png" 
              alt="MED Corporate" 
              className="w-24 h-24 object-contain mx-auto mb-6"
            />
            <CardTitle className="text-3xl font-bold text-gray-900 mb-2">
              MED Corporate
            </CardTitle>
            <p className="text-gray-500">Acesso da Recepção</p>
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
                    placeholder="Digite seu email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 h-12"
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
                    placeholder="Digite sua senha"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 h-12"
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
                className="w-full h-12 bg-orange-600 hover:bg-orange-700 text-white font-medium"
                disabled={loading}
              >
                {loading ? "Entrando..." : "Entrar"}
              </Button>
            </form>

            <div className="mt-4">
              <Button
                type="button"
                onClick={() => navigate(createPageUrl('AcessoProfissional'))}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                👨‍⚕️ Acessar como Profissional
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}