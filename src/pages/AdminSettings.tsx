import { useState, useEffect } from "react";
import { User } from "@/entities/User";
import { Clinic } from "@/entities/Clinic";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Users, Building2, Mail, Shield, RefreshCw } from "lucide-react";

export default function AdminSettings() {
  const [stats, setStats] = useState({
    totalClinics: 0,
    activeClinics: 0,
    totalUsers: 0,
    pendingInvites: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const [clinics, users] = await Promise.all([
        Clinic.list(),
        User.list()
      ]);

      setStats({
        totalClinics: clinics.length,
        activeClinics: (clinics as { status?: string }[]).filter((c) => c.status === "active").length,
        totalUsers: users.length,
        pendingInvites: 0 // Seria calculado baseado nos convites pendentes
      });
    } catch (error: unknown) {
      console.error("Erro ao carregar estatísticas:", error);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">
            Configurações do Sistema
          </h1>
          <p className="text-slate-600">
            Configurações gerais e estatísticas do sistema
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-blue-700">
                  Total de Clínicas
                </CardTitle>
                <Building2 className="w-5 h-5 text-blue-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-900">{stats.totalClinics}</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-green-700">
                  Clínicas Ativas
                </CardTitle>
                <RefreshCw className="w-5 h-5 text-green-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-900">{stats.activeClinics}</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-purple-700">
                  Total de Usuários
                </CardTitle>
                <Users className="w-5 h-5 text-purple-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-900">{stats.totalUsers}</div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-orange-700">
                  Convites Pendentes
                </CardTitle>
                <Mail className="w-5 h-5 text-orange-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-orange-900">{stats.pendingInvites}</div>
            </CardContent>
          </Card>
        </div>

        {/* Configuration Cards */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Configurações de Sistema
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="system_name">Nome do Sistema</Label>
                <Input
                  id="system_name"
                  value="MediAdmin"
                  disabled
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="admin_email">Email do Super Admin</Label>
                <Input
                  id="admin_email"
                  value="admin@mediadmin.com"
                  disabled
                  className="mt-1"
                />
              </div>
              <Button variant="outline" className="w-full" disabled>
                Configurações Avançadas
              </Button>
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="w-5 h-5" />
                Gestão de Convites
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center py-8 text-slate-500">
                <Mail className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <p className="text-sm">
                  Os convites são enviados automaticamente quando você cria uma nova clínica.
                </p>
                <p className="text-sm mt-2">
                  O administrador da clínica receberá as credenciais por email.
                </p>
              </div>
              <div className="bg-blue-50 rounded-lg p-4">
                <h4 className="font-semibold text-blue-800 mb-2">Como funciona:</h4>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• Cadastre uma nova clínica</li>
                  <li>• Defina email e senha do administrador</li>
                  <li>• O sistema cria o acesso automaticamente</li>
                  <li>• A clínica pode fazer login imediatamente</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card className="mt-6 shadow-lg">
          <CardHeader>
            <CardTitle>Atividade Recente</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium">Sistema iniciado</p>
                    <p className="text-sm text-slate-500">MediAdmin está funcionando corretamente</p>
                  </div>
                </div>
                <Badge className="bg-green-100 text-green-800">Ativo</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}