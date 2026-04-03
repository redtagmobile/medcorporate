import React, { useState, useEffect } from "react";
import { Clinic } from "@/entities/Clinic";
import { createPageUrl } from "@/utils";
import { Link, useNavigate } from "react-router-dom";
import { 
  Building2, 
  TrendingUp, 
  Settings,
  Plus,
  DollarSign // Added DollarSign icon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge"; // Added Badge component
import { format } from "date-fns";

type AdminSessionUser = {
  user_type: "super_admin" | "admin_viewer" | string;
  full_name?: string;
} & Record<string, unknown>;

type ClinicListRow = {
  id?: string;
  name?: string;
  email?: string;
  status?: string;
  subscription_end_date?: string;
  monthly_price?: number;
  subscription_plan?: string;
};

type ExpirationBuckets = {
  expired: ClinicListRow[];
  expiring7Days: ClinicListRow[];
  expiring30Days: ClinicListRow[];
  totalRevenue: number;
};

export default function Dashboard() {
  const [, setUser] = useState<AdminSessionUser | null>(null);
  const [clinics, setClinics] = useState<ClinicListRow[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 100);
    return () => clearTimeout(timer);
  }, [navigate]);

  const loadData = async () => {
    setLoading(true);
    
    // Verifica se é super admin pelo sessionStorage
    const isSuperAdmin = sessionStorage.getItem('super_admin_authenticated') === 'true';
    const adminUser = sessionStorage.getItem('admin_user');
    
    if (!isSuperAdmin && !adminUser) {
      // Se não for admin, redireciona para o acesso admin
      setLoading(false);
      navigate(createPageUrl("AcessoAdmin"));
      return;
    }
    
    try {
      // Define o usuário baseado no tipo de admin
      if (isSuperAdmin) {
        setUser({ user_type: 'super_admin', full_name: 'Super Admin' });
      } else if (adminUser) {
        const adminData = JSON.parse(adminUser);
        setUser({ ...adminData, user_type: 'admin_viewer' });
      }
      
      const clinicsData = (await Clinic.list("-created_date").catch(() => [])) as ClinicListRow[];
      setClinics(clinicsData || []);
    } catch (error: unknown) {
      console.error("Erro ao carregar clinics:", error);
      setClinics([]);
    }
    
    setLoading(false);
  };

  // Calcular estatísticas de vencimento
  const getExpirationStats = () => {
    const today = new Date();
    // Set hours, minutes, seconds, milliseconds to 0 for accurate date comparison
    today.setHours(0, 0, 0, 0); 
    
    const next7Days = new Date(today);
    next7Days.setDate(today.getDate() + 7);
    next7Days.setHours(23, 59, 59, 999); // End of the 7th day

    const next30Days = new Date(today);
    next30Days.setDate(today.getDate() + 30);
    next30Days.setHours(23, 59, 59, 999); // End of the 30th day

    return clinics.reduce<ExpirationBuckets>((stats, clinic) => {
      if (!clinic.subscription_end_date) return stats;
      
      // Parse date string. Append 'T00:00:00' to ensure UTC interpretation and avoid timezone issues
      // if the date string is 'YYYY-MM-DD'
      const endDate = new Date(clinic.subscription_end_date + 'T00:00:00'); 
      endDate.setHours(0, 0, 0, 0); // Set time to start of day for comparison

      if (endDate < today) {
        stats.expired.push(clinic);
      } else if (endDate <= next7Days) { // Check if endDate is today or within the next 7 days
        stats.expiring7Days.push(clinic);
      } else if (endDate <= next30Days) { // Check if endDate is within the next 30 days
        stats.expiring30Days.push(clinic);
      }
      
      // Add monthly_price to totalRevenue, default to 0 if null/undefined
      stats.totalRevenue += clinic.monthly_price || 0;
      
      return stats;
    }, {
      expired: [],
      expiring7Days: [],
      expiring30Days: [],
      totalRevenue: 0,
    });
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const expirationStats = getExpirationStats();

  // Este conteúdo só será exibido para o Super Admin
  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">
              Dashboard Administrativo
            </h1>
            <p className="text-slate-600">
              Gerencie todas as clínicas do sistema
            </p>
          </div>
          <Link to={createPageUrl("AdminClinics")}>
            <Button className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-lg">
              <Plus className="w-5 h-5 mr-2" />
              Nova Clínica
            </Button>
          </Link>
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
              <div className="text-3xl font-bold text-blue-900">{clinics.length}</div>
              <p className="text-xs text-blue-600 mt-1">Clínicas cadastradas</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-green-700">
                  Receita Mensal
                </CardTitle>
                <DollarSign className="w-5 h-5 text-green-600" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-900">
                R$ {expirationStats.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <p className="text-xs text-green-600 mt-1">Receita recorrente</p>    
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-red-700">
                  Vencidas
                </CardTitle>
                <TrendingUp className="w-5 h-5 text-red-600" /> {/* Reused icon from outline */}
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-900">
                {expirationStats.expired.length}
              </div>
              <p className="text-xs text-red-600 mt-1">Necessitam renovação</p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium text-yellow-700">
                  Vencem em 7 dias
                </CardTitle>
                <Settings className="w-5 h-5 text-yellow-600" /> {/* Reused icon from outline */}
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-900">
                {expirationStats.expiring7Days.length}
              </div>
              <p className="text-xs text-yellow-600 mt-1">Atenção necessária</p>
            </CardContent>
          </Card>
        </div>

        {/* Alertas de Vencimento */}
        {(expirationStats.expired.length > 0 || expirationStats.expiring7Days.length > 0) && (
          <div className="grid lg:grid-cols-2 gap-6 mb-8">
            {/* Clínicas Vencidas */}
            {expirationStats.expired.length > 0 && (
              <Card className="border-red-200 bg-red-50">
                <CardHeader>
                  <CardTitle className="text-red-800 flex items-center gap-2">
                    🚨 Clínicas Vencidas ({expirationStats.expired.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {expirationStats.expired.slice(0, 5).map((clinic) => (
                      <div key={clinic.id} className="flex justify-between items-center p-3 bg-white rounded-lg border border-red-200">
                        <div>
                          <p className="font-semibold text-slate-900">{clinic.name}</p>
                          <p className="text-sm text-slate-500">
                            Venceu em: {format(new Date(clinic.subscription_end_date + 'T00:00:00'), 'dd/MM/yyyy')}
                          </p>
                        </div>
                        <Badge className="bg-red-100 text-red-800">Vencida</Badge>
                      </div>
                    ))}
                    {expirationStats.expired.length > 5 && (
                      <p className="text-sm text-slate-500 text-center">
                        +{expirationStats.expired.length - 5} clínicas vencidas
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Clínicas Vencendo em 7 dias */}
            {expirationStats.expiring7Days.length > 0 && (
              <Card className="border-yellow-200 bg-yellow-50">
                <CardHeader>
                  <CardTitle className="text-yellow-800 flex items-center gap-2">
                    ⚠️ Vencem em 7 dias ({expirationStats.expiring7Days.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {expirationStats.expiring7Days.slice(0, 5).map((clinic) => (
                      <div key={clinic.id} className="flex justify-between items-center p-3 bg-white rounded-lg border border-yellow-200">
                        <div>
                          <p className="font-semibold text-slate-900">{clinic.name}</p>
                          <p className="text-sm text-slate-500">
                            Vence em: {format(new Date(clinic.subscription_end_date + 'T00:00:00'), 'dd/MM/yyyy')}
                          </p>
                        </div>
                        <Badge className="bg-yellow-100 text-yellow-800">Urgente</Badge>
                      </div>
                    ))}
                    {expirationStats.expiring7Days.length > 5 && (
                      <p className="text-sm text-slate-500 text-center">
                        +{expirationStats.expiring7Days.length - 5} clínicas vencendo
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Recent Clinics */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5" />
              Clínicas Recentes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {clinics.slice(0, 5).map((clinic) => {
                const today = new Date();
                today.setHours(0,0,0,0); // Normalize today's date

                const clinicEndDate = clinic.subscription_end_date 
                  ? new Date(clinic.subscription_end_date + 'T00:00:00') 
                  : null;
                if(clinicEndDate) clinicEndDate.setHours(0,0,0,0); // Normalize clinic end date

                const isExpired = clinicEndDate && clinicEndDate < today;
                const next7DaysFromToday = new Date(today);
                next7DaysFromToday.setDate(today.getDate() + 7);
                next7DaysFromToday.setHours(23, 59, 59, 999); // End of 7th day

                const isExpiringSoon = clinicEndDate && clinicEndDate >= today && clinicEndDate <= next7DaysFromToday;
                
                return (
                  <div 
                    key={clinic.id} 
                    className="flex items-center justify-between p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors"
                  >
                    <div>
                      <h3 className="font-semibold text-slate-900">{clinic.name}</h3>
                      <p className="text-sm text-slate-500">{clinic.email}</p>
                      {clinic.subscription_end_date && (
                        <p className="text-xs text-slate-400">
                          Vence: {format(new Date(clinic.subscription_end_date + 'T00:00:00'), 'dd/MM/yyyy')}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      {isExpired ? (
                        <Badge className="bg-red-100 text-red-800">Vencida</Badge>
                      ) : isExpiringSoon ? (
                        <Badge className="bg-yellow-100 text-yellow-800">Vence em breve</Badge>
                      ) : (
                        <Badge className={
                          clinic.status === "active" 
                            ? "bg-green-100 text-green-800" 
                            : "bg-gray-100 text-gray-800" // Changed inactive to gray for better contrast with alerts
                        }>
                          {clinic.status === "active" ? "Ativa" : "Inativa"}
                        </Badge>
                      )}
                      <span className="text-xs text-slate-400">
                        {clinic.subscription_plan}
                      </span>
                    </div>
                  </div>
                );
              })}
              {clinics.length === 0 && (
                <div className="text-center py-8 text-slate-500">
                  Nenhuma clínica cadastrada ainda
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}