import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Admin } from "@/entities/Admin";
import { isSupabaseBackend } from "@/lib/dataBackend";
import { authenticateAdminByTable } from "@/lib/adminSupabaseAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Lock, LogIn, AlertCircle, Shield, Mail } from "lucide-react";
import { createPageUrl } from "@/utils";

const SUPER_ADMIN_PASSWORD = "1234";

export default function AcessoAdminPage() {
  const [loginType, setLoginType] = useState("super"); // "super" or "admin"
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (loginType === "super") {
      if (!password) {
        setError("Por favor, digite a senha");
        setLoading(false);
        return;
      }

      if (password === SUPER_ADMIN_PASSWORD) {
        sessionStorage.setItem('super_admin_authenticated', 'true');
        sessionStorage.removeItem('admin_user');
        navigate(createPageUrl('Dashboard'));
      } else {
        setError("Senha incorreta");
      }
    } else {
      // Login como administrador
      if (!email || !password) {
        setError("Por favor, preencha email e senha");
        setLoading(false);
        return;
      }

      try {
        if (isSupabaseBackend()) {
          const result = await authenticateAdminByTable(email, password);
          if (!result.ok) {
            if (result.code === "not_found") {
              setError("Administrador não encontrado");
            } else if (result.code === "inactive") {
              setError("Administrador inativo");
            } else if (result.code === "bad_password") {
              setError("Senha incorreta");
            } else if (result.code === "config") {
              setError("Supabase não configurado. Verifique VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.");
            } else {
              setError("Erro ao conectar ao banco. Tente novamente.");
            }
            setLoading(false);
            return;
          }

          sessionStorage.setItem("admin_user", JSON.stringify(result.admin));
          sessionStorage.removeItem("super_admin_authenticated");
          navigate(createPageUrl("Dashboard"));
        } else {
          const allAdmins = await Admin.list().catch(() => []);
          const admin = allAdmins.find(
            (a) => String(a.email || "").toLowerCase() === email.trim().toLowerCase()
          );

          if (!admin) {
            setError("Administrador não encontrado");
            setLoading(false);
            return;
          }

          if (admin.status !== "active") {
            setError("Administrador inativo");
            setLoading(false);
            return;
          }

          if (admin.password !== password) {
            setError("Senha incorreta");
            setLoading(false);
            return;
          }

          await Admin.update(admin.id, {
            last_login: new Date().toISOString(),
          }).catch(() => {});

          const safeAdmin = { ...admin };
          delete safeAdmin.password;
          sessionStorage.setItem("admin_user", JSON.stringify(safeAdmin));
          sessionStorage.removeItem("super_admin_authenticated");
          navigate(createPageUrl("Dashboard"));
        }
      } catch (error: unknown) {
        console.error("Erro ao fazer login:", error);
        setError("Erro ao fazer login. Tente novamente.");
      }
    }
    
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card className="shadow-2xl border-0 bg-white/95 backdrop-blur">
          <CardHeader className="text-center pb-4">
            <img 
              src="https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/692d8e32fd87168d02aa0b4d/99c649482_Medcorporate.png" 
              alt="MED Corporate" 
              className="w-24 h-24 object-contain mx-auto mb-6"
            />
            <CardTitle className="text-3xl font-bold text-gray-900 mb-2">
              MED CORPORATE
            </CardTitle>
            <p className="text-gray-500 flex items-center justify-center gap-2">
              <Shield className="w-4 h-4" />
              Acesso Administrativo
            </p>
          </CardHeader>

          <CardContent>
            {/* Toggle Login Type */}
            <div className="flex gap-2 mb-6">
              <Button
                type="button"
                variant={loginType === "super" ? "default" : "outline"}
                className={`flex-1 ${loginType === "super" ? "bg-[#007066] hover:bg-[#005a52]" : ""}`}
                onClick={() => {
                  setLoginType("super");
                  setError("");
                  setEmail("");
                  setPassword("");
                }}
              >
                Super Admin
              </Button>
              <Button
                type="button"
                variant={loginType === "admin" ? "default" : "outline"}
                className={`flex-1 ${loginType === "admin" ? "bg-[#007066] hover:bg-[#005a52]" : ""}`}
                onClick={() => {
                  setLoginType("admin");
                  setError("");
                  setPassword("");
                }}
              >
                Administrador
              </Button>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              {loginType === "admin" && (
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="Digite seu email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setError("");
                      }}
                      className="pl-10 h-12 text-base"
                      required
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <Input
                    id="password"
                    type="password"
                    placeholder={loginType === "super" ? "Digite a senha de super admin" : "Digite sua senha"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError("");
                    }}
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

            <div className="mt-6 p-4 bg-emerald-50 rounded-lg">
              <p className="text-sm text-[#007066] mb-2">🔐 Acesso Restrito</p>
              <p className="text-xs text-[#007066]">
                {loginType === "super" 
                  ? "Super Admin tem acesso total ao sistema."
                  : "Administradores têm acesso somente para visualização."
                }
              </p>
            </div>

            <div className="mt-6 text-center">
              <p className="text-sm text-gray-600 mb-3">É profissional?</p>
              <Link to={createPageUrl("AcessoProfissional")}>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-12 border-[#007066] text-[#007066] hover:bg-emerald-50"
                >
                  Acessar como Profissional
                </Button>
              </Link>
            </div>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}